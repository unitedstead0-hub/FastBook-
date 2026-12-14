import React, { useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Crown,
  Download,
  Gift,
  Info,
  LogOut,
  Search,
  Smartphone,
  Sparkles,
  Trophy,
  Wallet,
  X,
} from 'lucide-react';
import { copy } from '../i18n';
import { apiRequest } from '../lib/api';
import { OFFICIAL_DEPOSIT_METHODS, copyTextSafely } from '../lib/depositConfig';
import type {
  DashboardData,
  JobTask,
  Language,
  PackagePlan,
  UserProfile,
  WalletKey,
} from '../types';
import { WinGo30sGame } from './WinGo30sGame';

export type ActiveModal =
  | null
  | 'packages'
  | 'tasks'
  | 'games'
  | 'deposit'
  | 'withdraw'
  | 'leaderboard'
  | 'search'
  | 'salary'
  | 'gift'
  | 'rules'
  | 'drawer';

interface DashboardModalsProps {
  modal: ActiveModal;
  selectedTaskCategory: 'all' | 'free' | 'special' | 'premium' | 'meta';
  user: UserProfile;
  data: DashboardData;
  lang: Language;
  onClose: () => void;
  onUserUpdate: (user: UserProfile) => void;
  onRefreshData: () => Promise<void>;
  onNavigateTab: (tab: 'home' | 'referrals' | 'chat' | 'watch' | 'notifications' | 'wallet') => void;
  onToggleLang: () => void;
  onOpenAppDownload?: () => void;
  onLogout: () => Promise<void>;
  onToast: (msg: string) => void;
  initialDepositMethod?: 'bKash' | 'Nagad' | 'Rocket' | 'USDT';
}

export const DashboardModals: React.FC<DashboardModalsProps> = ({
  modal,
  selectedTaskCategory,
  user,
  data,
  lang,
  onClose,
  onUserUpdate,
  onRefreshData,
  onNavigateTab,
  onToggleLang,
  onOpenAppDownload,
  onLogout,
  onToast,
  initialDepositMethod,
}) => {
  const t = copy[lang];
  const [busy, setBusy] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Deposit state
  const [depAmount, setDepAmount] = useState('200');
  const [depMethod, setDepMethod] = useState<'bKash' | 'Nagad' | 'Rocket' | 'USDT'>(
    initialDepositMethod || 'bKash'
  );
  const [depTrxId, setDepTrxId] = useState('');
  const [copiedDepMethod, setCopiedDepMethod] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialDepositMethod) {
      setDepMethod(initialDepositMethod);
    }
  }, [initialDepositMethod]);

  const handleCopyDepositNumber = async (
    methodKey: string,
    rawNumber: string,
    displayName: string
  ) => {
    const success = await copyTextSafely(rawNumber);
    if (success) {
      setCopiedDepMethod(methodKey);
      setDepMethod(methodKey as 'bKash' | 'Nagad' | 'Rocket');
      onToast(
        lang === 'bn'
          ? `${displayName} নম্বর (${rawNumber}) কপি করা হয়েছে!`
          : `${displayName} number (${rawNumber}) copied!`
      );
      setTimeout(() => {
        setCopiedDepMethod(null);
      }, 2500);
    } else {
      onToast(lang === 'bn' ? 'নম্বর কপি করা যায়নি' : 'Failed to copy number');
    }
  };

  const handlePasteTrxId = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setDepTrxId(text.trim().toUpperCase());
          onToast(lang === 'bn' ? 'TrxID পেস্ট করা হয়েছে!' : 'TrxID pasted!');
          return;
        }
      }
    } catch {
      // ignore clipboard permission rejection
    }
  };

  // Withdraw state
  const [wdWallet, setWdWallet] = useState<WalletKey>('freeJobIncome');
  const [wdAmount, setWdAmount] = useState('50');
  const [wdMethod, setWdMethod] = useState('bKash');
  const [wdNumber, setWdNumber] = useState(`0${user.phone}`);

  const [copiedCode, setCopiedCode] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      onToast(lang === 'bn' ? 'শুধু JPG, PNG বা WebP ছবি দিন' : 'Please pick JPG, PNG, or WebP');
      return;
    }
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const img = new Image();
        img.onload = async () => {
          const maxDim = 320;
          let width = img.width;
          let height = img.height;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);

          setBusy(true);
          try {
            const res = await apiRequest<{ user: UserProfile }>('/api/user/avatar', {
              method: 'POST',
              body: JSON.stringify({ avatarUrl: dataUrl }),
            });
            onUserUpdate(res.user);
            await onRefreshData();
            onToast(lang === 'bn' ? 'প্রোফাইল ছবি সফলভাবে আপডেট হয়েছে!' : 'Profile photo updated successfully!');
          } catch (err) {
            onToast(err instanceof Error ? err.message : 'Error');
          } finally {
            setBusy(false);
          }
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    } catch {
      onToast(lang === 'bn' ? 'ছবি প্রসেস করা যায়নি' : 'Failed to process image');
    }
  };

  if (!modal) return null;

  const handleActivatePackage = async (pkg: PackagePlan) => {
    setBusy(true);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/packages/activate', {
        method: 'POST',
        body: JSON.stringify({ packageId: pkg.id }),
      });
      onUserUpdate(res.user);
      await onRefreshData();
      onToast(
        lang === 'bn' ? `${pkg.nameBn} সফলভাবে চালু হয়েছে!` : `${pkg.nameEn} activated!`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimDailyPackage = async () => {
    setBusy(true);
    try {
      const res = await apiRequest<{ user: UserProfile; reward: number }>('/api/packages/claim-daily', {
        method: 'POST',
      });
      onUserUpdate(res.user);
      await onRefreshData();
      onToast(
        lang === 'bn'
          ? `আজকের দৈনিক ইনকাম +${res.reward} ৳ Premium Job-এ যোগ হয়েছে!`
          : `Today's daily income +${res.reward} BDT credited to Premium Job!`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteTask = async (task: JobTask) => {
    setBusy(true);
    try {
      const res = await apiRequest<{ user: UserProfile; reward: number }>('/api/tasks/complete', {
        method: 'POST',
        body: JSON.stringify({ taskId: task.id, kind: 'task' }),
      });
      onUserUpdate(res.user);
      await onRefreshData();
      onToast(
        lang === 'bn'
          ? `টাস্ক সম্পন্ন! +${res.reward.toFixed(2)} ৳ যোগ হয়েছে`
          : `Task completed! +${res.reward.toFixed(2)} BDT credited`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/wallet/deposit', {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(depAmount),
          method: depMethod,
          trxId: depTrxId,
        }),
      });
      onUserUpdate(res.user);
      await onRefreshData();
      onToast(lang === 'bn' ? 'ডিপোজিট সফলভাবে যোগ হয়েছে!' : 'Deposit added successfully!');
      setDepTrxId('');
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/wallet/withdraw', {
        method: 'POST',
        body: JSON.stringify({
          walletKey: wdWallet,
          amount: Number(wdAmount),
          method: wdMethod,
          accountNumber: wdNumber,
        }),
      });
      onUserUpdate(res.user);
      await onRefreshData();
      onToast(lang === 'bn' ? 'উত্তোলন রিকোয়েস্ট পাঠানো হয়েছে!' : 'Withdrawal requested!');
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimGift = async () => {
    setBusy(true);
    try {
      const res = await apiRequest<{ user: UserProfile; giftAmount: number }>('/api/gifts/claim', {
        method: 'POST',
      });
      onUserUpdate(res.user);
      await onRefreshData();
      onToast(
        lang === 'bn'
          ? `সাপ্তাহিক গিফট +${res.giftAmount.toFixed(2)} ৳ Salary Balance-এ যোগ হয়েছে!`
          : `Weekly gift +${res.giftAmount.toFixed(2)} BDT added!`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const copyRefCode = () => {
    navigator.clipboard?.writeText(user.referralCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  // Slide-out Side Drawer
  if (modal === 'drawer') {
    return (
      <div className="fixed inset-0 z-50 flex">
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={onClose} />
        <aside className="relative z-10 w-[300px] max-w-[85vw] bg-white h-full flex flex-col shadow-2xl">
          <div className="bg-gradient-to-br from-[#0A5A49] to-[#127962] text-white p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative group">
                  <div className="w-13 h-13 rounded-full overflow-hidden bg-white/20 border-2 border-white/40 flex items-center justify-center font-bold text-base shadow-sm">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
                    ) : (
                      user.fullName.slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleUploadAvatar}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label="Change photo"
                    className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow hover:bg-amber-300 transition"
                  >
                    <Camera className="w-3 h-3" />
                  </button>
                </div>
                <div>
                  <span className="text-xl font-bold tracking-tight">FastBook</span>
                  <p className="text-[11px] text-emerald-100">
                    {lang === 'bn' ? 'প্রোফাইল সেটিংস' : 'Profile Settings'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full bg-white/15 hover:bg-white/25 min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4">
              <p className="text-base font-bold">{user.fullName}</p>
              <p className="text-xs text-emerald-100 mt-0.5">{user.email}</p>
              <div className="mt-3 flex items-center justify-between bg-white/10 rounded-xl px-3 py-2 text-xs">
                <span>
                  {t.idLevel}: <strong>{user.level}</strong>
                </span>
                <span>
                  {user.accountStatus === 'active' ? t.active : t.pending}
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 flex-1 overflow-y-auto space-y-2">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
              <p className="text-xs text-slate-500">
                {lang === 'bn' ? 'আপনার রেফারেল কোড' : 'Your Referral Code'}
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="font-mono-num text-sm font-bold text-[#0D6753]">
                  {user.referralCode}
                </span>
                <button
                  type="button"
                  onClick={copyRefCode}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#156AE3] px-2.5 py-1.5 rounded-lg bg-white border border-slate-200"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedCode ? t.copied : t.copyCode}</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onNavigateTab('wallet');
                onClose();
              }}
              className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <Wallet className="w-4 h-4 text-[#0D6753]" />
              <span>{t.walletTab}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                window.open(`${window.location.origin}/admin`, '_blank');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200"
            >
              <div className="flex items-center gap-3">
                <Crown className="w-4 h-4 text-amber-600" />
                <span>{lang === 'bn' ? 'এডমিন প্যানেল (Admin Panel)' : 'Admin Panel'}</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-200 text-amber-900 font-bold">ADMIN</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigateTab('referrals');
                onClose();
              }}
              className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <Award className="w-4 h-4 text-[#0D6753]" />
              <span>{t.partnerProgram}</span>
            </button>

            {onOpenAppDownload && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAppDownload();
                }}
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <Download className="w-4 h-4 text-[#0D6753]" />
                <span>{lang === 'bn' ? 'অ্যাপস ডাউনলোড' : 'Download App'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleLang}
              className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <span>{lang === 'bn' ? 'ভাষা পরিবর্তন (English)' : 'Switch Language (বাংলা)'}</span>
              <span className="text-xs font-semibold text-[#0D6753]">{t.langName}</span>
            </button>
          </div>

          <div className="p-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold py-3 text-sm"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.logout}</span>
            </button>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {modal === 'packages' && (lang === 'bn' ? 'দৈনিক ইনকাম প্যাকেজসমূহ' : 'Daily Income Packages')}
            {modal === 'tasks' && (lang === 'bn' ? 'উপলব্ধ কাজ (Tasks)' : 'Available Tasks')}
            {modal === 'games' &&
              (lang === 'bn' ? 'WinGo 30s — গেম খেলুন ও জিতুন' : 'WinGo 30s — Play & Win')}
            {modal === 'deposit' && (lang === 'bn' ? 'ওয়ালেট ডিপোজিট করুন' : 'Deposit to Wallet')}
            {modal === 'withdraw' && (lang === 'bn' ? 'টাকা উত্তোলন করুন' : 'Withdraw Earnings')}
            {modal === 'leaderboard' && t.leaderboard}
            {modal === 'search' && (lang === 'bn' ? 'খুঁজুন' : 'Search FastBook')}
            {modal === 'salary' && t.monthlySalary}
            {modal === 'gift' && t.weeklyGift}
            {modal === 'rules' && t.workRules}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {modal === 'packages' && (
            <>
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200/70 p-3.5 text-xs text-emerald-900 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="block text-[11px] text-emerald-700 font-semibold">
                      {lang === 'bn' ? 'ডিপোজিট ব্যালেন্স (Free Job Wallet):' : 'Deposit Balance (Free Job Wallet):'}
                    </span>
                    <strong className="font-mono-num text-sm">
                      {user.wallets.freeJobWallet.toFixed(2)} ৳
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateTab('wallet');
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#0D6753] text-white font-semibold text-xs shrink-0"
                  >
                    + {t.deposit}
                  </button>
                </div>
                <p className="text-[11px] text-emerald-800 border-t border-emerald-200/60 pt-2 font-medium">
                  {lang === 'bn'
                    ? '⚠️ শুধুমাত্র ডিপোজিট ব্যালেন্স দিয়ে মনিটাইজেশন প্যাকেজ কিনতে হবে। অন্য কোনো ওয়ালেট ব্যালেন্স দিয়ে প্যাকেজ কেনা যাবে না।'
                    : '⚠️ Monetization packages must be purchased using Deposit balance only. Other wallet balances cannot be used.'}
                </p>
              </div>
              <div className="space-y-3">
                {data.packages.map((pkg) => {
                  const isActive = user.activePackageId === pkg.id;
                  const today = new Date().toISOString().slice(0, 10);
                  const claimedToday = isActive && user.lastPackageClaimDate === today;
                  const dailyText =
                    pkg.dailyMin === pkg.dailyMax
                      ? `${pkg.dailyMin}`
                      : `${pkg.dailyMin}–${pkg.dailyMax}`;

                  return (
                    <div
                      key={pkg.id}
                      className={`rounded-2xl border p-4 transition ${
                        isActive ? 'border-[#0D6753] bg-emerald-50/40' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#0D6753]">
                            {lang === 'bn' ? pkg.badgeBn : pkg.badgeEn}
                          </p>
                          <h3 className="text-base font-bold text-slate-900 mt-0.5">
                            {lang === 'bn' ? pkg.nameBn : pkg.nameEn}
                          </h3>
                        </div>
                        <div className="text-right">
                          <span className="block text-[11px] text-slate-500">
                            {lang === 'bn' ? 'ডিপোজিট' : 'Deposit'}
                          </span>
                          <span className="font-mono-num text-lg font-bold text-slate-900">
                            {pkg.price} ৳
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                        <span className="font-semibold text-[#0D6753]">
                          {lang === 'bn'
                            ? `দৈনিক ইনকাম: ${dailyText} ৳`
                            : `Daily Income: ${dailyText} BDT`}
                        </span>
                        <span className="text-slate-500">
                          {lang === 'bn'
                            ? `মেয়াদ: ${pkg.validityDays} দিন`
                            : `${pkg.validityDays} days`}
                        </span>
                      </div>

                      {isActive ? (
                        <button
                          type="button"
                          disabled={busy || claimedToday}
                          onClick={handleClaimDailyPackage}
                          className={`mt-3 w-full py-2.5 rounded-xl text-sm font-semibold transition ${
                            claimedToday
                              ? 'bg-emerald-100 text-emerald-800 cursor-default'
                              : 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                          }`}
                        >
                          {claimedToday
                            ? lang === 'bn'
                              ? 'আজকের ইনকাম সংগ্রহ হয়েছে'
                              : 'Claimed for Today'
                            : lang === 'bn'
                            ? `আজকের দৈনিক ইনকাম নিন (+${dailyText} ৳)`
                            : `Claim Today's Income (+${dailyText} BDT)`}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleActivatePackage(pkg)}
                          className="mt-3 w-full py-2.5 rounded-xl text-sm font-semibold transition bg-[#0D6753] hover:bg-[#095041] text-white"
                        >
                          {lang === 'bn' ? 'প্যাকেজ চালু করুন' : 'Activate Package'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {modal === 'tasks' && (
            <div className="space-y-3">
              {data.tasks
                .filter((task) =>
                  selectedTaskCategory === 'all' ? true : task.category === selectedTaskCategory
                )
                .map((task) => {
                  const done = user.completedTaskIds.includes(task.id);
                  return (
                    <div
                      key={task.id}
                      className="rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Briefcase className="w-3.5 h-3.5 text-[#0D6753]" />
                          <span className="font-mono-num font-bold text-[#0D6753]">
                            +{task.reward.toFixed(2)} ৳
                          </span>
                          {task.requiresPackage && (
                            <span>· {lang === 'bn' ? 'প্যাকেজ প্রযোজ্য' : 'Package Required'}</span>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 mt-1">
                          {lang === 'bn' ? task.titleBn : task.titleEn}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {lang === 'bn' ? task.descBn : task.descEn}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busy || done}
                        onClick={() => handleCompleteTask(task)}
                        className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-semibold transition min-h-[40px] ${
                          done
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-[#0D6753] hover:bg-[#095041] text-white'
                        }`}
                      >
                        {done
                          ? lang === 'bn'
                            ? 'সম্পন্ন'
                            : 'Done'
                          : lang === 'bn'
                          ? 'কাজ করুন'
                          : 'Complete'}
                      </button>
                    </div>
                  );
                })}
            </div>
          )}

          {modal === 'games' && (
            <WinGo30sGame
              user={user}
              lang={lang}
              onUserUpdate={onUserUpdate}
              onRefreshData={onRefreshData}
              onToast={onToast}
            />
          )}

          {modal === 'deposit' && (
            <div className="space-y-4">
              {/* Wallet Info Header */}
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200/80 p-3.5 flex items-center justify-between text-xs text-emerald-900">
                <div>
                  <span className="block text-[11px] text-emerald-700 font-semibold">
                    {lang === 'bn' ? 'ডিপোজিট ব্যালেন্স (Free Job Wallet)' : 'Deposit Wallet Balance'}
                  </span>
                  <span className="font-mono-num text-base font-bold text-slate-900">
                    {user.wallets.freeJobWallet.toFixed(2)} ৳
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-200/70 text-emerald-900 text-[11px] font-bold">
                  {lang === 'bn' ? 'স্বয়ংক্রিয় যুক্ত' : 'Instant Add'}
                </span>
              </div>

              {/* 3 Separate Deposit Options with Real Logos */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-[#0D6753]" />
                    <span>{lang === 'bn' ? 'ডিপোজিট মাধ্যম বেছে নিন (আলাদা অপশন):' : 'Select Deposit Option:'}</span>
                  </label>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {lang === 'bn' ? 'যেকোনো একটি বেছে নিন' : 'Choose One'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {OFFICIAL_DEPOSIT_METHODS.map((m) => {
                    const isSelected = depMethod === m.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setDepMethod(m.key)}
                        className={`flex flex-col items-center justify-center p-2.5 sm:p-3 rounded-2xl border-2 transition-all relative ${
                          isSelected
                            ? `${m.borderClass} ${m.lightBg} shadow-sm ring-2 ring-offset-1`
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                        }`}
                        style={isSelected ? { borderColor: m.brandColor } : undefined}
                      >
                        {isSelected && (
                          <span
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full text-white flex items-center justify-center shadow-xs"
                            style={{ backgroundColor: m.brandColor }}
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-white p-1 border border-slate-100 shadow-2xs flex items-center justify-center">
                          <img
                            src={m.logoUrl}
                            alt={m.name}
                            onError={(e) => {
                              e.currentTarget.src = m.fallbackLogoUrl;
                            }}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <span className="mt-2 text-xs font-extrabold text-slate-900 leading-tight">
                          {lang === 'bn' ? m.nameBn : m.name}
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium mt-0.5">
                          {lang === 'bn' ? 'পার্সোনাল' : 'Personal'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dedicated View for the Selected Provider */}
              {(() => {
                const activeCfg =
                  OFFICIAL_DEPOSIT_METHODS.find((m) => m.key === depMethod) || OFFICIAL_DEPOSIT_METHODS[0];
                const isCopied = copiedDepMethod === activeCfg.key;

                return (
                  <div
                    className={`rounded-2xl border-2 p-3.5 sm:p-4 space-y-3.5 transition-all ${activeCfg.lightBg} ${activeCfg.borderClass}`}
                  >
                    {/* Provider Brand Header with Official Logo */}
                    <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-200/70">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-white p-1 border border-slate-200 shadow-xs flex items-center justify-center shrink-0">
                          <img
                            src={activeCfg.logoUrl}
                            alt={activeCfg.name}
                            onError={(e) => {
                              e.currentTarget.src = activeCfg.fallbackLogoUrl;
                            }}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div>
                          <h4 className="text-base font-extrabold text-slate-900 leading-tight flex items-center gap-2">
                            <span>{lang === 'bn' ? `${activeCfg.nameBn} ডিপোজিট` : `${activeCfg.name} Deposit`}</span>
                          </h4>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded-md text-white shadow-2xs"
                              style={{ backgroundColor: activeCfg.brandColor }}
                            >
                              {lang === 'bn' ? activeCfg.typeBn : activeCfg.typeEn}
                            </span>
                            <span className="text-[11px] text-slate-600 font-medium">
                              Send Money
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Dedicated Number & Large Copy Button */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-slate-800">
                          {lang === 'bn'
                            ? `আমাদের ${activeCfg.nameBn} পার্সোনাল নম্বর:`
                            : `Our ${activeCfg.name} Personal Number:`}
                        </span>
                        <span className="text-[11px] text-slate-500 font-semibold">
                          {lang === 'bn' ? 'ক্লিক করলেই কপি হবে' : 'Click to copy'}
                        </span>
                      </div>

                      <div className="bg-white rounded-2xl border-2 border-slate-200 p-3 sm:p-3.5 flex items-center justify-between gap-3 shadow-xs">
                        <div className="min-w-0">
                          <p className="font-mono-num text-lg sm:text-xl font-black text-slate-900 tracking-wider">
                            {activeCfg.number}
                          </p>
                          <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                            {lang === 'bn' ? 'Send Money করে TrxID সংগ্রহ করুন' : 'Send Money to this number'}
                          </p>
                        </div>

                        {/* High Prominence Copy Button */}
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyDepositNumber(
                              activeCfg.key,
                              activeCfg.rawNumber,
                              lang === 'bn' ? activeCfg.nameBn : activeCfg.name
                            )
                          }
                          aria-label={`Copy ${activeCfg.name} number`}
                          className={`shrink-0 inline-flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition shadow-sm active:scale-95 ${
                            isCopied
                              ? 'bg-emerald-600 text-white ring-2 ring-emerald-400'
                              : 'text-white hover:opacity-90'
                          }`}
                          style={!isCopied ? { backgroundColor: activeCfg.brandColor } : undefined}
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-4 h-4 stroke-[3]" />
                              <span>{lang === 'bn' ? 'কপি হয়েছে!' : 'Copied!'}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4" />
                              <span>{lang === 'bn' ? 'নম্বর কপি করুন' : 'Copy Number'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Step-by-Step Instructions */}
                    <div className="bg-white/90 rounded-xl p-3 text-xs text-slate-800 space-y-1.5 border border-slate-200/70">
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>
                          {lang === 'bn'
                            ? `${activeCfg.nameBn} টাকা পাঠানোর ধাপসমূহ:`
                            : `${activeCfg.name} Step-by-step Guide:`}
                        </span>
                      </p>
                      <ol className="text-[11px] text-slate-700 space-y-1 list-decimal list-inside pl-0.5">
                        <li>
                          {lang === 'bn'
                            ? `উপরে থাকা ${activeCfg.nameBn} নম্বরটি (${activeCfg.number}) "নম্বর কপি করুন" বাটনে চাপ দিয়ে কপি করুন।`
                            : `Copy our ${activeCfg.name} number (${activeCfg.number}) using the copy button.`}
                        </li>
                        <li>
                          {lang === 'bn'
                            ? `আপনার ${activeCfg.nameBn} অ্যাপে গিয়ে "Send Money" করুন (৫০৳ থেকে ৫০,০০০৳)।`
                            : `Go to your ${activeCfg.name} app and Send Money (50 to 50,000 BDT).`}
                        </li>
                        <li>
                          {lang === 'bn'
                            ? `টাকা পাঠানো সফল হলে SMS বা অ্যাপ থেকে TrxID কপি করে নিচের বক্সে বসিয়ে নিশ্চিত করুন।`
                            : `After payment, copy the TrxID and enter it below.`}
                        </li>
                      </ol>
                    </div>

                    {/* Deposit Form for This Method */}
                    <form onSubmit={handleDeposit} className="space-y-3.5 pt-1">
                      <div>
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-slate-700">
                            {lang === 'bn' ? 'ডিপোজিটের পরিমাণ (৳)' : 'Deposit Amount (BDT)'}
                          </label>
                          <span className="text-[11px] text-slate-500">
                            {lang === 'bn' ? '৫০ ৳ থেকে ৫০,০০০ ৳' : '50 to 50,000 BDT'}
                          </span>
                        </div>

                        {/* Quick Amount Chips */}
                        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 mt-1.5">
                          {['50', '100', '200', '500', '1000', '2000', '5000'].map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => setDepAmount(chip)}
                              className={`py-1.5 rounded-lg text-xs font-mono-num font-semibold border transition ${
                                depAmount === chip
                                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {chip}৳
                            </button>
                          ))}
                        </div>

                        <input
                          type="number"
                          min={50}
                          max={50000}
                          required
                          value={depAmount}
                          onChange={(e) => setDepAmount(e.target.value)}
                          placeholder="200"
                          className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-mono-num focus:outline-none focus:border-[#0D6753]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-slate-700">
                            {lang === 'bn'
                              ? `${activeCfg.nameBn} ট্রানজেকশন আইডি (TrxID)`
                              : `${activeCfg.name} Transaction ID (TrxID)`}
                          </label>
                          <button
                            type="button"
                            onClick={handlePasteTrxId}
                            className="inline-flex items-center gap-1 text-[11px] text-[#0D6753] font-semibold hover:underline"
                          >
                            <ClipboardPaste className="w-3 h-3" />
                            <span>{lang === 'bn' ? 'পেস্ট করুন' : 'Paste'}</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          required
                          value={depTrxId}
                          onChange={(e) => setDepTrxId(e.target.value)}
                          placeholder="e.g. 9K8M2P1Q"
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm uppercase font-mono-num focus:outline-none focus:border-[#0D6753]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full py-3.5 rounded-xl text-white font-bold text-sm shadow-md transition disabled:opacity-60 active:scale-[0.99] flex items-center justify-center gap-2"
                        style={{ backgroundColor: activeCfg.brandColor }}
                      >
                        {busy ? (
                          <span>{lang === 'bn' ? 'যাচাই করা হচ্ছে...' : 'Verifying...'}</span>
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              {lang === 'bn'
                                ? `${activeCfg.nameBn} দিয়ে ডিপোজিট নিশ্চিত করুন`
                                : `Confirm ${activeCfg.name} Deposit`}
                            </span>
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                );
              })()}
            </div>
          )}

          {modal === 'withdraw' && (
            <form onSubmit={handleWithdraw} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  {lang === 'bn' ? 'ওয়ালেট নির্বাচন করুন' : 'Select Income Wallet'}
                </label>
                <select
                  value={wdWallet}
                  onChange={(e) => setWdWallet(e.target.value as WalletKey)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm bg-white focus:outline-none focus:border-[#0D6753]"
                >
                  <option value="freeJobIncome">
                    {t.freeJobIncome} ({user.wallets.freeJobIncome.toFixed(2)} ৳)
                  </option>
                  <option value="specialJob">
                    {t.specialJob} ({user.wallets.specialJob.toFixed(2)} ৳)
                  </option>
                  <option value="premiumJob">
                    {t.premiumJob} ({user.wallets.premiumJob.toFixed(2)} ৳)
                  </option>
                  <option value="metaIncome">
                    {t.metaIncome} ({user.wallets.metaIncome.toFixed(2)} ৳)
                  </option>
                  <option value="salaryBalance">
                    {t.salaryBalance} ({user.wallets.salaryBalance.toFixed(2)} ৳)
                  </option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {['bKash', 'Nagad', 'Rocket'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setWdMethod(m)}
                    className={`py-2.5 rounded-xl text-sm font-semibold border ${
                      wdMethod === m
                        ? 'border-[#0D6753] bg-emerald-50 text-[#0D6753]'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  {lang === 'bn' ? 'রিসিভার নম্বর' : 'Account Number'}
                </label>
                <input
                  type="tel"
                  required
                  value={wdNumber}
                  onChange={(e) => setWdNumber(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-mono-num focus:outline-none focus:border-[#0D6753]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  {lang === 'bn'
                    ? wdWallet === 'premiumJob'
                      ? 'পরিমাণ (সর্বনিম্ন ৫০ ৳)'
                      : 'পরিমাণ (সর্বনিম্ন ৫০০ ৳)'
                    : wdWallet === 'premiumJob'
                    ? 'Amount (Min 50 BDT)'
                    : 'Amount (Min 500 BDT)'}
                </label>
                <input
                  type="number"
                  min={wdWallet === 'premiumJob' ? 50 : 500}
                  step="0.01"
                  required
                  value={wdAmount}
                  onChange={(e) => setWdAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-mono-num focus:outline-none focus:border-[#0D6753]"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-xl bg-[#0D6753] hover:bg-[#095041] text-white font-semibold text-sm"
              >
                {lang === 'bn' ? 'উত্তোলন রিকোয়েস্ট পাঠান' : 'Submit Withdrawal'}
              </button>
            </form>
          )}

          {modal === 'leaderboard' && (
            <div className="space-y-2.5">
              {data.leaderboard.map((entry) => (
                <div
                  key={entry.rank}
                  className="flex items-center justify-between rounded-2xl border border-slate-200/80 p-3.5 bg-slate-50/50"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-mono-num text-xs font-bold ${
                        entry.rank === 1
                          ? 'bg-amber-100 text-amber-800'
                          : entry.rank === 2
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-emerald-50 text-[#0D6753]'
                      }`}
                    >
                      #{entry.rank}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{entry.name}</p>
                      <p className="text-xs text-slate-500">
                        {entry.level} · {entry.referrals} {t.personUnit}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono-num text-sm font-bold text-[#0D6753]">
                      {entry.totalEarned.toLocaleString()} ৳
                    </p>
                    <Trophy className="w-3.5 h-3.5 text-amber-500 ml-auto mt-0.5" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {modal === 'search' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 bg-slate-50">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </div>
              <div className="space-y-2">
                {data.tasks
                  .filter((task) =>
                    `${task.titleBn} ${task.titleEn}`.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {lang === 'bn' ? task.titleBn : task.titleEn}
                        </p>
                        <p className="text-xs text-[#0D6753] font-mono-num">
                          +{task.reward.toFixed(2)} ৳
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCompleteTask(task)}
                        disabled={busy || user.completedTaskIds.includes(task.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#0D6753] text-white text-xs font-semibold disabled:opacity-50"
                      >
                        {user.completedTaskIds.includes(task.id)
                          ? lang === 'bn'
                            ? 'সম্পন্ন'
                            : 'Done'
                          : lang === 'bn'
                          ? 'শুরু করুন'
                          : 'Start'}
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {modal === 'salary' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
                <p className="text-xs text-amber-800 font-semibold">{t.salaryBalance}</p>
                <p className="text-2xl font-bold font-mono-num text-slate-900 mt-1">
                  {user.wallets.salaryBalance.toFixed(2)} ৳
                </p>
              </div>
              <div className="space-y-2 text-sm text-slate-700">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span>LV-05 (১০+ রেফার)</span>
                  <strong className="font-mono-num">৫০০ ৳ / মাস</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span>LV-10 (৪০+ রেফার)</span>
                  <strong className="font-mono-num text-[#0D6753]">২,৫০০ ৳ / মাস</strong>
                </div>
                <div className="flex justify-between py-2">
                  <span>LV-15 (১০০+ রেফার)</span>
                  <strong className="font-mono-num">৮,০০০ ৳ / মাস</strong>
                </div>
              </div>
            </div>
          )}

          {modal === 'gift' && (
            <div className="text-center space-y-4 py-2">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
                <Gift className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'bn' ? 'সাপ্তাহিক অ্যাক্টিভ মেম্বার গিফট' : 'Weekly Active Member Gift'}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {lang === 'bn'
                    ? 'প্রতি সপ্তাহে একবার ১৫.০০ ৳ ফ্রি স্যালারি বোনাস সংগ্রহ করুন।'
                    : 'Claim 15.00 BDT free salary bonus once every week.'}
                </p>
              </div>
              {user.weeklyGiftClaimedAt ? (
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 bg-emerald-50 px-4 py-2.5 rounded-xl">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {lang === 'bn' ? 'এই সপ্তাহের গিফট সংগ্রহ হয়েছে' : 'Weekly gift already claimed'}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleClaimGift}
                  className="w-full py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm"
                >
                  {lang === 'bn' ? '১৫.০০ ৳ গিফট ক্লেইম করুন' : 'Claim 15.00 BDT Gift'}
                </button>
              )}
            </div>
          )}

          {modal === 'rules' && (
            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-start gap-2.5">
                <Info className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                <p>
                  {lang === 'bn'
                    ? '১. প্রতিদিন ড্যাশবোর্ডের Free Job, Special Job এবং Video টাস্ক সম্পন্ন করে আয় করুন।'
                    : '1. Complete daily Free Job, Special Job, and Watch tasks to earn rewards.'}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Crown className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <p>
                  {lang === 'bn'
                    ? '২. দৈনিক ইনকাম প্যাকেজ চালু করলে প্রতিদিন ৫০ ৳ থেকে ১২৫০ ৳ পর্যন্ত প্রিমিয়াম টাস্ক পাবেন।'
                    : '2. Activate a Daily Income Package to unlock 50 to 1250 BDT daily premium tasks.'}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <p>
                  {lang === 'bn'
                    ? '৩. প্রতিটি সফল রেফারে ২৫.০০ ৳ ইনস্ট্যান্ট বোনাস এবং মাসিক স্যালারি লেভেল আপ পাবেন।'
                    : '3. Earn 25.00 BDT instant bonus per referral plus Monthly Salary rank progression.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
