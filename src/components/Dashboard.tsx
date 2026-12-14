import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Briefcase,
  CalendarCheck,
  Check,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Gift,
  Home,
  Info,
  Menu,
  MessageCircle,
  MonitorPlay,
  Play,
  Plus,
  Search,
  Send,
  Target,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { copy } from '../i18n';
import { apiRequest } from '../lib/api';
import type {
  ChatMessage,
  DashboardData,
  Language,
  UserProfile,
  VideoTask,
} from '../types';
import { AppInstallModal } from './AppInstallModal';
import { type ActiveModal, DashboardModals } from './DashboardModals';
import { ReferralAndDownloadCards } from './ReferralAndDownloadCards';
import { SocialPostFeed } from './SocialPostFeed';
import { WalletView } from './WalletView';
import { WelcomeNoticeModal } from './WelcomeNoticeModal';

interface DashboardProps {
  user: UserProfile;
  lang: Language;
  onToggleLang: () => void;
  onUserUpdate: (user: UserProfile) => void;
  onLogout: () => Promise<void>;
}

type NavTab = 'home' | 'referrals' | 'chat' | 'watch' | 'notifications' | 'wallet';

export const Dashboard: React.FC<DashboardProps> = ({
  user,
  lang,
  onToggleLang,
  onUserUpdate,
  onLogout,
}) => {
  const t = copy[lang];
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [modal, setModal] = useState<ActiveModal>(null);
  const [selectedDepMethod, setSelectedDepMethod] = useState<'bKash' | 'Nagad' | 'Rocket' | 'USDT'>('bKash');
  const [taskCategory, setTaskCategory] = useState<'all' | 'free' | 'special' | 'premium' | 'meta'>('all');
  const [heroSlide, setHeroSlide] = useState(0);
  const [showWelcomeNotice, setShowWelcomeNotice] = useState(true);
  const [showAppInstallModal, setShowAppInstallModal] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [toast, setToast] = useState<string | null>(null);
  const [data, setData] = useState<DashboardData>({
    tasks: [],
    videos: [],
    packages: [],
    referrals: [],
    messages: [],
    notifications: [],
    transactions: [],
    leaderboard: [],
    posts: [],
  });

  // Chat input
  const [chatText, setChatText] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  // Video watch state
  const [watchingVideoId, setWatchingVideoId] = useState<string | null>(null);
  const [watchSecondsLeft, setWatchSecondsLeft] = useState(0);

  // Referral copy feedback
  const [copiedRef, setCopiedRef] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      const res = await apiRequest<DashboardData>('/api/dashboard/data');
      setData(res);
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Carousel auto-advance
  useEffect(() => {
    const timer = setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % 3);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  // Video watch countdown
  useEffect(() => {
    if (!watchingVideoId || watchSecondsLeft <= 0) return;
    const timer = setTimeout(() => {
      setWatchSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [watchingVideoId, watchSecondsLeft]);

  const handleToggleMonetization = async () => {
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/user/monetization', {
        method: 'POST',
        body: JSON.stringify({ enabled: !user.monetizationEnabled }),
      });
      onUserUpdate(res.user);
      await fetchDashboardData();
      showToast(
        res.user.monetizationEnabled
          ? lang === 'bn'
            ? 'অ্যাকাউন্ট মনিটাইজেশন চালু হয়েছে'
            : 'Monetization enabled'
          : lang === 'bn'
          ? 'অ্যাকাউন্ট মনিটাইজেশন বন্ধ করা হয়েছে'
          : 'Monetization paused'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleClaimVideo = async (video: VideoTask) => {
    try {
      const res = await apiRequest<{ user: UserProfile; reward: number }>('/api/tasks/complete', {
        method: 'POST',
        body: JSON.stringify({ taskId: video.id, kind: 'video' }),
      });
      onUserUpdate(res.user);
      setWatchingVideoId(null);
      await fetchDashboardData();
      showToast(
        lang === 'bn'
          ? `ভিডিও পুরস্কার +${res.reward.toFixed(2)} ৳ যোগ হয়েছে!`
          : `Video reward +${res.reward.toFixed(2)} BDT credited!`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    setSendingChat(true);
    try {
      const res = await apiRequest<{ messages: ChatMessage[] }>('/api/chat/send', {
        method: 'POST',
        body: JSON.stringify({ text: chatText }),
      });
      setData((prev) => ({ ...prev, messages: res.messages }));
      setChatText('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setSendingChat(false);
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      await apiRequest('/api/notifications/read', { method: 'POST' });
      setData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      }));
    } catch {
      // ignore
    }
  };

  const unreadCount = data.notifications.filter((n) => !n.read).length;

  const slides = [
    {
      tag: t.dailyIncomeTag,
      titleWhite: t.dailyIncomeTitleWhite,
      titleGold: t.dailyIncomeTitleGold,
      subtitle: t.dailyIncomeSubtitle,
      onClick: () => setModal('packages'),
    },
    {
      tag: lang === 'bn' ? 'পার্টনার বোনাস' : 'Partner Bonus',
      titleWhite: lang === 'bn' ? 'প্রতি রেফারে আয়' : 'Earn Per Referral',
      titleGold: lang === 'bn' ? '২৫ টাকা ইনস্ট্যান্ট' : '25 BDT Instant',
      subtitle:
        lang === 'bn'
          ? 'বন্ধুদের আমন্ত্রণ জানিয়ে আজীবন কমিশন পান'
          : 'Invite friends and earn lifetime commissions',
      onClick: () => setActiveTab('referrals'),
    },
    {
      tag: lang === 'bn' ? 'মাইক্রো-জব' : 'Micro Tasks',
      titleWhite: lang === 'bn' ? 'সহজ টাস্ক সম্পন্ন' : 'Quick Daily Tasks',
      titleGold: lang === 'bn' ? 'প্রতিদিন নিশ্চিত পেমেন্ট' : 'Guaranteed Daily Payout',
      subtitle:
        lang === 'bn'
          ? 'bKash, Nagad ও Rocket-এ দ্রুত উত্তোলন সুবিধা'
          : 'Fast withdrawals via bKash, Nagad, and Rocket',
      onClick: () => {
        setTaskCategory('all');
        setModal('tasks');
      },
    },
  ];

  const currentSlide = slides[heroSlide];

  return (
    <div className="min-h-screen bg-[#EEF2F6] pb-24">
      {/* Top Emerald App Bar + Sub-Navigation Tabs */}
      <header className="bg-gradient-to-b from-[#0A5B49] to-[#0D6753] text-white shadow-sm sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 h-[52px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setModal('drawer')}
              aria-label="Open menu"
              className="p-2 -ml-1.5 rounded-xl hover:bg-white/10 active:scale-95 transition min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <Menu className="w-6 h-6 text-white" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="text-[22px] font-bold tracking-tight text-emerald-950/85 sm:text-white/95 bg-transparent focus:outline-none"
              style={{ textShadow: '0 1px 0 rgba(255,255,255,0.12)' }}
            >
              <span className="text-white/95">FastBook</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {!isInstalled && (
              <button
                type="button"
                onClick={async () => {
                  if (isInstallable) {
                    const accepted = await install();
                    if (accepted) {
                      showToast(
                        lang === 'bn'
                          ? 'FastBook অ্যাপ ডাউনলোড ও ইনস্টল হচ্ছে!'
                          : 'Installing FastBook app!'
                      );
                    }
                    return;
                  }
                  setShowAppInstallModal(true);
                }}
                aria-label={lang === 'bn' ? 'অ্যাপস ডাউনলোড' : 'Download App'}
                title={lang === 'bn' ? 'অ্যাপস ডাউনলোড' : 'Download App'}
                className="w-9 h-9 rounded-full bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/45 flex items-center justify-center transition"
              >
                <Download className="w-[18px] h-[18px] text-amber-200" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setModal('deposit')}
              aria-label={t.deposit}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center transition"
            >
              <Plus className="w-5 h-5 text-white" />
            </button>
            <button
              type="button"
              onClick={() => setModal('search')}
              aria-label="Search"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center transition"
            >
              <Search className="w-[18px] h-[18px] text-white" />
            </button>
            <button
              type="button"
              onClick={() => setModal('leaderboard')}
              aria-label={t.leaderboard}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center transition"
            >
              <Trophy className="w-[18px] h-[18px] text-white" />
            </button>
          </div>
        </div>

        {/* 6-Icon Sub-Navigation Tab Bar */}
        <nav className="max-w-5xl mx-auto grid grid-cols-6 border-t border-white/10">
          {(
            [
              { id: 'home', icon: Home, label: t.homeTab },
              { id: 'referrals', icon: Users, label: t.referTab },
              { id: 'chat', icon: MessageCircle, label: t.chatTab },
              { id: 'watch', icon: MonitorPlay, label: t.watchTab },
              { id: 'notifications', icon: Bell, label: t.notifTab, badge: unreadCount },
              { id: 'wallet', icon: Wallet, label: t.walletTab },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-label={tab.label}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === 'notifications' && unreadCount > 0) {
                    handleMarkNotificationsRead();
                  }
                }}
                className={`relative h-[46px] flex items-center justify-center transition ${
                  isActive
                    ? 'text-white border-b-[3px] border-white'
                    : 'text-white/75 hover:text-white border-b-[3px] border-transparent'
                }`}
              >
                <Icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.4 : 2} />
                {'badge' in tab && tab.badge && tab.badge > 0 ? (
                  <span className="absolute top-1.5 right-1/4 translate-x-2 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold flex items-center justify-center font-mono-num">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-3.5 space-y-3.5">
        {activeTab === 'home' && (
          <>
            {/* Row 1: 4 Stat Summary Cards */}
            <section className="grid grid-cols-4 gap-2 sm:gap-3">
              <div className="bg-white rounded-2xl p-2.5 sm:p-3.5 text-center shadow-[0_2px_10px_rgba(15,23,42,0.04)] border border-slate-200/50">
                <p className="text-[11px] sm:text-xs text-slate-500 truncate">{t.idLevel}</p>
                <p className="mt-1 text-[15px] sm:text-lg font-bold text-slate-900 font-mono-num">
                  {user.level}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('referrals')}
                className="bg-white rounded-2xl p-2.5 sm:p-3.5 text-center shadow-[0_2px_10px_rgba(15,23,42,0.04)] border border-slate-200/50 hover:border-[#0D6753]/30 transition"
              >
                <p className="text-[11px] sm:text-xs text-slate-500 truncate">{t.totalRefer}</p>
                <p className="mt-1 text-[15px] sm:text-lg font-bold text-slate-900 font-mono-num">
                  {user.totalReferrals} {t.personUnit}
                </p>
              </button>
              <div className="bg-white rounded-2xl p-2.5 sm:p-3.5 text-center shadow-[0_2px_10px_rgba(15,23,42,0.04)] border border-slate-200/50">
                <p className="text-[11px] sm:text-xs text-slate-500 truncate">{t.account}</p>
                <p className="mt-1 text-[15px] sm:text-lg font-bold text-[#10B981]">
                  {user.accountStatus === 'active' ? t.active : t.pending}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-2.5 sm:p-3.5 text-center shadow-[0_2px_10px_rgba(15,23,42,0.04)] border border-slate-200/50">
                <p className="text-[11px] sm:text-xs text-slate-500 truncate">{t.validity}</p>
                <p className="mt-1 text-[14px] sm:text-lg font-bold text-slate-900 truncate">
                  {t.lifetime}
                </p>
              </div>
            </section>

            {/* Row 2: 4 Quick Action Cards */}
            <section className="grid grid-cols-4 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('referrals')}
                className="bg-white rounded-2xl py-3 px-1.5 sm:px-3 flex flex-col items-center justify-center gap-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] border border-slate-200/50 hover:bg-slate-50 active:scale-[0.98] transition"
              >
                <UserPlus className="w-6 h-6 text-[#0D6753]" />
                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 leading-tight text-center">
                  {t.partnerProgram}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setModal('salary')}
                className="bg-white rounded-2xl py-3 px-1.5 sm:px-3 flex flex-col items-center justify-center gap-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] border border-slate-200/50 hover:bg-slate-50 active:scale-[0.98] transition"
              >
                <CalendarCheck className="w-6 h-6 text-amber-500" />
                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 leading-tight text-center">
                  {t.monthlySalary}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setModal('gift')}
                className="bg-white rounded-2xl py-3 px-1.5 sm:px-3 flex flex-col items-center justify-center gap-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] border border-slate-200/50 hover:bg-slate-50 active:scale-[0.98] transition"
              >
                <Gift className="w-6 h-6 text-rose-500" />
                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 leading-tight text-center">
                  {t.weeklyGift}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setModal('rules')}
                className="bg-white rounded-2xl py-3 px-1.5 sm:px-3 flex flex-col items-center justify-center gap-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] border border-slate-200/50 hover:bg-slate-50 active:scale-[0.98] transition"
              >
                <div className="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center">
                  <Info className="w-4 h-4" />
                </div>
                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 leading-tight text-center">
                  {t.workRules}
                </span>
              </button>
            </section>

            {/* Row 3: Monetization Status Strip */}
            <section className="flex items-center justify-between gap-2 px-1 py-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <Zap className="w-4 h-4 text-[#10B981] fill-[#10B981] shrink-0" />
                <span className="text-[14px] sm:text-[15px] font-bold text-slate-800 truncate">
                  {t.monetizationBanner}
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleMonetization}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition min-h-[34px] ${
                  user.monetizationEnabled
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-slate-100 border-slate-300 text-slate-600'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    user.monetizationEnabled ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                <span>{user.monetizationEnabled ? t.enabled : t.paused}</span>
              </button>
            </section>

            {/* Row 4 & 5: Hero Daily Income Carousel + Play Games Banner */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch">
              {/* Hero Daily Income Card */}
              <div className="rounded-3xl bg-gradient-to-br from-[#064A39] via-[#0B624B] to-[#117A5E] text-white p-5 shadow-md flex flex-col justify-between relative overflow-hidden">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-400/45 bg-amber-400/10 text-amber-300 text-xs font-semibold">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>{currentSlide.tag}</span>
                    </div>

                    <h2 className="mt-3 text-[20px] sm:text-[22px] font-bold leading-snug text-balance">
                      <span className="text-white">{currentSlide.titleWhite} </span>
                      <span className="text-[#FBBF24]">{currentSlide.titleGold}</span>
                    </h2>

                    <p className="mt-2 text-[13px] sm:text-sm text-emerald-100/90 leading-relaxed">
                      {currentSlide.subtitle}
                    </p>
                  </div>

                  {/* Right Chart Graphic & Circular Gold Action Button */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center">
                      <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
                        <rect x="8" y="28" width="6" height="12" rx="2" fill="#22C55E" />
                        <rect x="19" y="22" width="6" height="18" rx="2" fill="#FBBF24" />
                        <rect x="30" y="16" width="6" height="24" rx="2" fill="#38BDF8" />
                        <path
                          d="M9 22 L20 15 L33 10"
                          fill="none"
                          stroke="#E2E8F0"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        <circle cx="34" cy="10" r="2.8" fill="#FBBF24" />
                      </svg>
                    </div>
                    <button
                      type="button"
                      onClick={currentSlide.onClick}
                      aria-label={currentSlide.tag}
                      className="w-10 h-10 rounded-full bg-[#F5B014] hover:bg-[#E09E0B] text-slate-950 flex items-center justify-center shadow-md active:scale-95 transition"
                    >
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* 5 Daily Income Deposit Tiers */}
                <div className="mt-3.5 grid grid-cols-2 gap-2">
                  {[
                    { id: 'pkg-200', deposit: 200, daily: 50 },
                    { id: 'pkg-500', deposit: 500, daily: 100 },
                    { id: 'pkg-1000', deposit: 1000, daily: 250 },
                    { id: 'pkg-2000', deposit: 2000, daily: 500 },
                    { id: 'pkg-5000', deposit: 5000, daily: 1250 },
                  ].map((tier, index) => {
                    const isActiveTier = user.activePackageId === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setModal('packages')}
                        className={`${
                          index === 4
                            ? 'col-span-2 flex items-center justify-between'
                            : 'flex flex-col sm:flex-row sm:items-center justify-between'
                        } gap-0.5 sm:gap-2 rounded-xl px-3 py-2.5 text-left transition border min-h-[44px] ${
                          isActiveTier
                            ? 'bg-amber-400/20 border-amber-300 text-white'
                            : 'bg-white/10 hover:bg-white/15 border-white/15 text-white'
                        }`}
                      >
                        <span className="text-[11px] sm:text-xs font-semibold text-emerald-50 font-mono-num whitespace-nowrap">
                          {tier.deposit} ৳ {lang === 'bn' ? 'ডিপোজিট' : 'Deposit'}
                        </span>
                        <span className="text-[12px] sm:text-xs font-bold text-[#FBBF24] font-mono-num whitespace-nowrap">
                          {tier.daily} ৳ {lang === 'bn' ? 'দৈনিক ইনকাম' : 'Daily'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Carousel Dots */}
                <div className="mt-3.5 flex items-center justify-center gap-2">
                  {[0, 1, 2].map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setHeroSlide(idx)}
                      className={`h-2 rounded-full transition-all ${
                        heroSlide === idx ? 'w-6 bg-[#FBBF24]' : 'w-2 bg-white/35 hover:bg-white/55'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Play Games Banner */}
              <div
                onClick={() => setModal('games')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setModal('games');
                }}
                className="relative rounded-3xl overflow-hidden shadow-md min-h-[124px] bg-[#06382E] cursor-pointer group flex items-center justify-between px-6 py-5"
              >
                <img
                  src="/src/assets/images/reebook_games_banner_1797186670408.jpg"
                  alt={t.playGames}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-[1.02] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#05332A]/95 via-[#074236]/75 to-transparent" />

                <div className="relative z-10 flex items-center gap-3">
                  <h2 className="text-[28px] sm:text-[30px] font-extrabold text-white tracking-tight">
                    {t.playGames}
                  </h2>
                  <span className="w-7 h-7 rounded-full bg-white text-[#073B31] flex items-center justify-center shadow">
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </span>
                </div>

                <div className="relative z-10 w-12 h-12 rounded-full bg-white/95 text-[#0D6753] flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                  <Play className="w-6 h-6 fill-current ml-0.5" />
                </div>
              </div>
            </section>

            {/* Row 5.5: Referral Link & App Download */}
            <ReferralAndDownloadCards
              referralCode={user.referralCode}
              lang={lang}
              onToast={showToast}
            />

            {/* Row 6: 6 Wallet / Balance Cards */}
            <section className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              {/* 1. Free Job Wallet */}
              <button
                type="button"
                onClick={() => setModal('deposit')}
                className="bg-white rounded-2xl p-4 flex items-center gap-3.5 text-left shadow-[0_2px_12px_rgba(15,23,42,0.04)] border border-slate-200/60 hover:border-[#0D6753]/35 active:scale-[0.99] transition"
              >
                <div className="w-11 h-11 rounded-2xl bg-teal-50 text-[#0D6753] flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 font-medium truncate">{t.freeJobWallet}</p>
                  <p className="mt-0.5 text-[18px] font-bold text-slate-900 font-mono-num">
                    {user.wallets.freeJobWallet.toFixed(2)} {t.currency}
                  </p>
                </div>
              </button>

              {/* 2. Free Job Income */}
              <button
                type="button"
                onClick={() => {
                  setTaskCategory('free');
                  setModal('tasks');
                }}
                className="bg-white rounded-2xl p-4 flex items-center gap-3.5 text-left shadow-[0_2px_12px_rgba(15,23,42,0.04)] border border-slate-200/60 hover:border-amber-400/50 active:scale-[0.99] transition"
              >
                <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 font-medium truncate">{t.freeJobIncome}</p>
                  <p className="mt-0.5 text-[18px] font-bold text-slate-900 font-mono-num">
                    {user.wallets.freeJobIncome.toFixed(2)} {t.currency}
                  </p>
                </div>
              </button>

              {/* 3. Special Job */}
              <button
                type="button"
                onClick={() => {
                  setTaskCategory('special');
                  setModal('tasks');
                }}
                className="bg-white rounded-2xl p-4 flex items-center gap-3.5 text-left shadow-[0_2px_12px_rgba(15,23,42,0.04)] border border-slate-200/60 hover:border-rose-300 active:scale-[0.99] transition"
              >
                <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5 fill-current" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 font-medium truncate">{t.specialJob}</p>
                  <p className="mt-0.5 text-[18px] font-bold text-slate-900 font-mono-num">
                    {user.wallets.specialJob.toFixed(2)} {t.currency}
                  </p>
                </div>
              </button>

              {/* 4. Premium Job */}
              <button
                type="button"
                onClick={() => {
                  setTaskCategory('premium');
                  setModal('tasks');
                }}
                className="bg-white rounded-2xl p-4 flex items-center gap-3.5 text-left shadow-[0_2px_12px_rgba(15,23,42,0.04)] border border-slate-200/60 hover:border-emerald-400/50 active:scale-[0.99] transition"
              >
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Crown className="w-5 h-5 fill-current" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 font-medium truncate">{t.premiumJob}</p>
                  <p className="mt-0.5 text-[18px] font-bold text-slate-900 font-mono-num">
                    {user.wallets.premiumJob.toFixed(2)} {t.currency}
                  </p>
                </div>
              </button>

              {/* 5. Meta Income */}
              <button
                type="button"
                onClick={() => {
                  setTaskCategory('meta');
                  setModal('tasks');
                }}
                className="bg-white rounded-2xl p-4 flex items-center gap-3.5 text-left shadow-[0_2px_12px_rgba(15,23,42,0.04)] border border-slate-200/60 hover:border-cyan-400/50 active:scale-[0.99] transition"
              >
                <div className="w-11 h-11 rounded-2xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 font-medium truncate">{t.metaIncome}</p>
                  <p className="mt-0.5 text-[18px] font-bold text-slate-900 font-mono-num">
                    {user.wallets.metaIncome.toFixed(2)} {t.currency}
                  </p>
                </div>
              </button>

              {/* 6. Salary Balance */}
              <button
                type="button"
                onClick={() => setModal('salary')}
                className="bg-white rounded-2xl p-4 flex items-center gap-3.5 text-left shadow-[0_2px_12px_rgba(15,23,42,0.04)] border border-slate-200/60 hover:border-purple-400/50 active:scale-[0.99] transition"
              >
                <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 font-medium truncate">{t.salaryBalance}</p>
                  <p className="mt-0.5 text-[18px] font-bold text-slate-900 font-mono-num">
                    {user.wallets.salaryBalance.toFixed(2)} {t.currency}
                  </p>
                </div>
              </button>
            </section>

            {/* Row 7: Social Logo/Photo Posts below Meta Income & Salary Balance */}
            <SocialPostFeed
              user={user}
              posts={data.posts}
              lang={lang}
              onUserUpdate={onUserUpdate}
              onPostsUpdate={(posts) => setData((prev) => ({ ...prev, posts }))}
              onToast={showToast}
            />
          </>
        )}

        {/* Tab 2: Referrals & Partner Program */}
        {activeTab === 'referrals' && (
          <section className="space-y-4">
            <div className="bg-gradient-to-br from-[#0A5A49] to-[#127962] text-white rounded-3xl p-5 shadow-md">
              <p className="text-xs text-emerald-100">
                {lang === 'bn' ? 'আপনার পার্টনার রেফারেল কোড' : 'Your Partner Referral Code'}
              </p>
              <div className="mt-2 flex items-center justify-between gap-3 bg-white/10 rounded-2xl px-4 py-3">
                <span className="font-mono-num text-xl font-bold tracking-wide">
                  {user.referralCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(user.referralCode).catch(() => {});
                    setCopiedRef(true);
                    setTimeout(() => setCopiedRef(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 bg-white text-[#0D6753] font-bold text-xs px-3.5 py-2 rounded-xl"
                >
                  {copiedRef ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedRef ? t.copied : t.copyCode}</span>
                </button>
              </div>
              <p className="mt-3 text-xs text-emerald-100">
                {lang === 'bn'
                  ? 'প্রতি সফল রেফারে ২৫.০০ ৳ ইনস্ট্যান্ট বোনাস ও আজীবন কমিশন!'
                  : 'Get 25.00 BDT instant bonus + lifetime commission on every signup!'}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/70">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'bn' ? 'রেফারেল তালিকা' : 'Referral Network'}
                </h3>
                <span className="text-xs font-mono-num font-semibold text-[#0D6753]">
                  {user.totalReferrals} {t.personUnit}
                </span>
              </div>
              {data.referrals.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  {lang === 'bn'
                    ? 'এখনো কোনো রেফারেল যুক্ত হয়নি। আপনার কোড শেয়ার করে আয় শুরু করুন!'
                    : 'No referrals yet. Share your code to start earning!'}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.referrals.map((ref) => (
                    <div key={ref.id} className="py-3 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{ref.name}</p>
                        <p className="text-xs text-slate-500">
                          {ref.level} · {ref.joinedAt}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono-num text-sm font-bold text-[#0D6753]">
                          +{ref.commissionEarned.toFixed(2)} ৳
                        </p>
                        <p className="text-xs text-slate-500">
                          {ref.status === 'active' ? t.active : t.pending}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Tab 3: Messenger / Support Chat */}
        {activeTab === 'chat' && (
          <section className="bg-white rounded-3xl border border-slate-200/70 shadow-sm overflow-hidden flex flex-col h-[70vh]">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-11 h-11 rounded-full overflow-hidden bg-[#141414] ring-2 ring-emerald-500/40 shadow-xs">
                    <img
                      src="/assets/aistudio/Screenshot_20261214-012937_fa3579d0.png"
                      alt="FastBook Community & Support"
                      className="w-full h-full object-cover object-[50%_38%] scale-[1.18]"
                    />
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {lang === 'bn' ? 'FastBook কমিউনিটি ও সাপোর্ট' : 'FastBook Community & Support'}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold text-emerald-600">Online</span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-500 truncate">@FastBook_Admin</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Direct Telegram Support Card */}
            <a
              href="https://t.me/FastBook_Admin"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-3 bg-gradient-to-r from-sky-50 to-emerald-50/70 hover:from-sky-100/80 hover:to-emerald-50 border-b border-sky-200/70 flex items-center justify-between gap-3 transition"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'সরাসরি টেলিগ্রামে এডমিনের সাথে কথা বলুন'
                    : 'Chat directly with FastBook Admin on Telegram'}
                </p>
                <p className="text-[11px] font-medium text-sky-700 truncate mt-0.5">
                  https://t.me/FastBook_Admin
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-xs font-bold shadow-xs">
                <Send className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'টেলিগ্রাম' : 'Telegram'}</span>
                <ExternalLink className="w-3 h-3" />
              </span>
            </a>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {data.messages.map((msg) => {
                const isMine = msg.senderId === user.id;
                return (
                  <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-1.5 mb-1 px-1">
                      {!isMine && msg.isSupport && (
                        <div className="w-5 h-5 rounded-full overflow-hidden bg-[#141414] shrink-0">
                          <img
                            src="/assets/aistudio/Screenshot_20261214-012937_fa3579d0.png"
                            alt="Admin"
                            className="w-full h-full object-cover object-[50%_38%] scale-[1.18]"
                          />
                        </div>
                      )}
                      <span className="text-[11px] text-slate-500">{msg.senderName}</span>
                    </div>
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        isMine
                          ? 'bg-[#0D6753] text-white'
                          : msg.isSupport
                          ? 'bg-emerald-50 border border-emerald-200 text-slate-800'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}
            </div>
            <form onSubmit={handleSendChat} className="p-3 border-t border-slate-100 flex items-center gap-2">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder={lang === 'bn' ? 'আপনার মেসেজ লিখুন...' : 'Type your message...'}
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0D6753]"
              />
              <button
                type="submit"
                disabled={sendingChat}
                className="w-11 h-11 rounded-xl bg-[#0D6753] hover:bg-[#095041] text-white flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </section>
        )}

        {/* Tab 4: Watch & Earn */}
        {activeTab === 'watch' && (
          <section className="space-y-3">
            {data.videos.map((vid) => {
              const watched = user.watchedVideoIds.includes(vid.id);
              const isWatching = watchingVideoId === vid.id;
              return (
                <div
                  key={vid.id}
                  className="bg-white rounded-2xl border border-slate-200/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: vid.accentColor }}
                    >
                      <MonitorPlay className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {lang === 'bn' ? vid.titleBn : vid.titleEn}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {lang === 'bn' ? vid.channelBn : vid.channelEn} · {vid.duration} · {vid.views}
                      </p>
                      <p className="text-xs font-mono-num font-bold text-[#0D6753] mt-1">
                        +{vid.reward.toFixed(2)} ৳
                      </p>
                    </div>
                  </div>

                  {watched ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3.5 py-2 rounded-xl self-start sm:self-center">
                      <Check className="w-4 h-4" />
                      {lang === 'bn' ? 'সংগ্রহ হয়েছে' : 'Claimed'}
                    </span>
                  ) : isWatching ? (
                    watchSecondsLeft > 0 ? (
                      <span className="text-xs font-mono-num font-bold text-amber-700 bg-amber-50 px-4 py-2 rounded-xl">
                        {lang === 'bn' ? `অপেক্ষা করুন ${watchSecondsLeft}s...` : `Watching ${watchSecondsLeft}s...`}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleClaimVideo(vid)}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs"
                      >
                        {lang === 'bn' ? 'বোনাস ক্লেইম করুন' : 'Claim Reward'}
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setWatchingVideoId(vid.id);
                        setWatchSecondsLeft(3);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0D6753] hover:bg-[#095041] text-white font-semibold text-xs self-start sm:self-center"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{lang === 'bn' ? 'ভিডিও দেখুন' : 'Watch Video'}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {/* Tab 5: Notifications */}
        {activeTab === 'notifications' && (
          <section className="bg-white rounded-2xl border border-slate-200/70 divide-y divide-slate-100">
            {data.notifications.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                {lang === 'bn' ? 'কোনো নতুন নোটিফিকেশন নেই' : 'No notifications'}
              </p>
            ) : (
              data.notifications.map((item) => (
                <div key={item.id} className="p-4">
                  <p className="text-sm font-bold text-slate-900">
                    {lang === 'bn' ? item.titleBn : item.titleEn}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    {lang === 'bn' ? item.bodyBn : item.bodyEn}
                  </p>
                </div>
              ))
            )}
          </section>
        )}

        {/* Tab 6: Wallet Center */}
        {activeTab === 'wallet' && (
          <WalletView
            user={user}
            transactions={data.transactions}
            lang={lang}
            onBackHome={() => setActiveTab('home')}
            onOpenDeposit={(method) => {
              if (method) setSelectedDepMethod(method);
              setModal('deposit');
            }}
            onOpenWithdraw={() => setModal('withdraw')}
            onOpenSalary={() => setModal('salary')}
            onOpenPackages={() => setModal('packages')}
            onToast={showToast}
          />
        )}
      </main>

      {/* Floating Golden Support Chat Button (matches Screenshot 2) */}
      <button
        type="button"
        onClick={() => setActiveTab('chat')}
        aria-label="Support Chat"
        className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-[#D99B16] hover:bg-[#C0860C] text-slate-950 shadow-[0_8px_24px_rgba(217,155,22,0.45)] flex items-center justify-center active:scale-95 transition"
      >
        <MessageCircle className="w-6 h-6 fill-slate-950" />
      </button>

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}

      {/* Modals & Drawer */}
      <DashboardModals
        modal={modal}
        selectedTaskCategory={taskCategory}
        user={user}
        data={data}
        lang={lang}
        onClose={() => setModal(null)}
        onUserUpdate={onUserUpdate}
        onRefreshData={fetchDashboardData}
        onNavigateTab={setActiveTab}
        onToggleLang={onToggleLang}
        onOpenAppDownload={async () => {
          if (isInstallable) {
            const accepted = await install();
            if (accepted) {
              showToast(
                lang === 'bn'
                  ? 'FastBook অ্যাপ ডাউনলোড ও ইনস্টল হচ্ছে!'
                  : 'Installing FastBook app!'
              );
            }
            return;
          }
          setShowAppInstallModal(true);
        }}
        onLogout={onLogout}
        onToast={showToast}
        initialDepositMethod={selectedDepMethod}
      />
      {/* Startup Welcome Notification Modal */}
      <WelcomeNoticeModal
        open={showWelcomeNotice}
        lang={lang}
        onClose={() => setShowWelcomeNotice(false)}
        onJoinCommunity={() => {
          setShowWelcomeNotice(false);
          setActiveTab('chat');
          showToast(
            lang === 'bn'
              ? 'FastBook অফিশিয়াল কমিউনিটিতে স্বাগতম!'
              : 'Welcome to the FastBook Official Community!'
          );
        }}
      />

      {/* App Install Guide Modal */}
      <AppInstallModal
        open={showAppInstallModal}
        isIOS={isIOS}
        isInstallable={isInstallable}
        lang={lang}
        onClose={() => setShowAppInstallModal(false)}
        onTriggerNativeInstall={async () => {
          const accepted = await install();
          if (accepted) {
            setShowAppInstallModal(false);
            showToast(
              lang === 'bn'
                ? 'FastBook অ্যাপ ডাউনলোড ও ইনস্টল হচ্ছে!'
                : 'Installing FastBook app!'
            );
          }
        }}
        onCopySuccess={() =>
          showToast(lang === 'bn' ? 'অ্যাপ লিংক কপি হয়েছে!' : 'App URL copied!')
        }
      />
    </div>
  );
};
