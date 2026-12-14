import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Crown,
  Handshake,
  Layers,
  QrCode,
  Target,
  Wallet,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { copy } from '../i18n';
import type { Language, TransactionItem, UserProfile } from '../types';

interface WalletViewProps {
  user: UserProfile;
  transactions: TransactionItem[];
  lang: Language;
  onBackHome: () => void;
  onOpenDeposit: (method?: 'bKash' | 'Nagad' | 'Rocket' | 'USDT') => void;
  onOpenWithdraw: () => void;
  onOpenSalary: () => void;
  onOpenPackages: () => void;
  onToast?: (msg: string) => void;
}

export const WalletView: React.FC<WalletViewProps> = ({
  user,
  transactions,
  lang,
  onBackHome,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenSalary,
  onOpenPackages,
  onToast,
}) => {
  const t = copy[lang];
  const [showQrModal, setShowQrModal] = useState(false);

  const totalPortfolio = useMemo(() => {
    const w = user.wallets;
    return (
      w.freeJobWallet +
      w.freeJobIncome +
      w.specialJob +
      w.premiumJob +
      w.metaIncome +
      w.salaryBalance
    );
  }, [user.wallets]);

  const cardNumber = useMemo(() => {
    // Deterministic 16-digit visual card number from user id
    let hash = 0;
    for (let i = 0; i < user.id.length; i += 1) {
      hash = (hash * 31 + user.id.charCodeAt(i)) % 10000;
    }
    const last4 = String(hash).padStart(4, '0');
    return `5090  2144  1555  ${last4}`;
  }, [user.id]);

  const formatMoney = (val: number) =>
    val.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

  const walletCards = [
    {
      id: 'freeJobWallet',
      title: lang === 'bn' ? 'FREE JOB ওয়ালেট' : 'FREE JOB WALLET',
      subtitle: lang === 'bn' ? 'ফ্রি API প্রজেক্ট ইনকাম' : 'Free API Project Balance',
      amount: user.wallets.freeJobWallet,
      iconBg: 'bg-amber-50 text-amber-500',
      Icon: Crown,
      onClick: () => onOpenDeposit(),
    },
    {
      id: 'freeJobIncome',
      title: lang === 'bn' ? 'FREE JOB ইনকাম' : 'FREE JOB INCOME',
      subtitle: lang === 'bn' ? 'ফ্রি ইনকাম জব · স্পিন ইনকাম' : 'Free Job · Spin & Game Income',
      amount: user.wallets.freeJobIncome,
      iconBg: 'bg-lime-50 text-lime-600',
      Icon: Briefcase,
      onClick: onOpenWithdraw,
    },
    {
      id: 'salaryBalance',
      title: lang === 'bn' ? 'ডেইলি স্যালারি' : 'DAILY SALARY',
      subtitle: 'Daily Leader Salary',
      amount: user.wallets.salaryBalance,
      iconBg: 'bg-orange-50 text-orange-500',
      Icon: Wallet,
      onClick: onOpenSalary,
    },
    {
      id: 'premiumJob',
      title: lang === 'bn' ? 'পার্টনার প্রোগ্রাম' : 'PARTNER PROGRAM',
      subtitle: lang === 'bn' ? 'প্যাকেজ ও প্রিমিয়াম ইনকাম' : 'Daily Package & Partner Earnings',
      amount: user.wallets.premiumJob,
      iconBg: 'bg-purple-50 text-purple-600',
      Icon: Handshake,
      onClick: onOpenPackages,
    },
    {
      id: 'specialJob',
      title: 'SPECIAL JOB',
      subtitle: lang === 'bn' ? 'স্পেশাল ক্যাম্পেইন ইনকাম' : 'Special Campaign Earnings',
      amount: user.wallets.specialJob,
      iconBg: 'bg-rose-50 text-rose-500',
      Icon: Zap,
      onClick: onOpenWithdraw,
    },
    {
      id: 'metaIncome',
      title: 'META INCOME',
      subtitle: lang === 'bn' ? 'মেটা সোশ্যাল এনগেজমেন্ট' : 'Meta Social Engagement',
      amount: user.wallets.metaIncome,
      iconBg: 'bg-cyan-50 text-cyan-600',
      Icon: Target,
      onClick: onOpenWithdraw,
    },
  ];

  return (
    <section className="space-y-4">
      {/* Top Wallet Dashboard Header */}
      <div className="flex items-center gap-3.5 pt-1">
        <button
          type="button"
          onClick={onBackHome}
          aria-label={lang === 'bn' ? 'হোমে ফিরুন' : 'Back to Home'}
          className="w-11 h-11 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-[22px] font-extrabold text-slate-900 leading-tight">
            {lang === 'bn' ? 'আমার ওয়ালেট' : 'My Wallet'}
          </h1>
          <p className="text-xs text-slate-500 font-medium">Wallet Dashboard</p>
        </div>
      </div>

      {/* Meta Wallet Card + Floating QR Scanner Button */}
      <div className="relative pb-5">
        <div className="rounded-[26px] bg-gradient-to-br from-[#0F172A] via-[#0B1E38] to-[#081325] text-white p-5 shadow-xl relative overflow-hidden">
          {/* Decorative concentric arcs on right */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-14 w-64 h-64 rounded-full border border-white/5"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -top-6 w-44 h-44 rounded-full border border-white/5"
          />

          {/* Top Row: Meta Wallet + Name + EMV Chip */}
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] tracking-[0.16em] font-semibold text-slate-400">
                META WALLET
              </p>
              <div className="mt-1 flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-white truncate">
                  {user.fullName}
                </h2>
                <span className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {/* EMV Gold Chip */}
              <div className="w-11 h-8 rounded-md bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 p-1 grid grid-cols-3 gap-px border border-amber-200/60 shadow-inner">
                <span className="border border-amber-800/30 rounded-xs" />
                <span className="border border-amber-800/30 rounded-xs" />
                <span className="border border-amber-800/30 rounded-xs" />
                <span className="border border-amber-800/30 rounded-xs" />
                <span className="border border-amber-800/30 rounded-xs" />
                <span className="border border-amber-800/30 rounded-xs" />
              </div>
              <Wifi className="w-5 h-5 text-slate-400 rotate-90" />
            </div>
          </div>

          {/* Middle Row: Total Portfolio Value + QR Code */}
          <div className="relative z-10 mt-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] tracking-[0.12em] text-slate-400 font-semibold">
                TOTAL PORTFOLIO VALUE
              </p>
              <p className="mt-1 text-[28px] sm:text-[32px] font-extrabold tracking-tight text-white font-mono-num leading-none">
                ৳ {formatMoney(totalPortfolio)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              aria-label="Scan QR"
              className="flex flex-col items-center shrink-0 group"
            >
              <div className="w-14 h-14 rounded-xl bg-white p-1.5 shadow-md group-hover:scale-105 transition">
                <QrCode className="w-full h-full text-slate-900" />
              </div>
              <span className="mt-1 text-[9px] tracking-[0.18em] text-slate-400 font-semibold">
                SCAN
              </span>
            </button>
          </div>

          {/* Card Number */}
          <p className="relative z-10 mt-3 text-[13px] sm:text-sm tracking-[0.16em] text-slate-200 font-mono-num">
            {cardNumber}
          </p>

          {/* Bottom Row: Validity, Holder, Brand */}
          <div className="relative z-10 mt-3.5 flex items-end justify-between gap-2">
            <div>
              <p className="text-[9px] tracking-[0.14em] text-slate-400">
                VALID THRU <span className="text-slate-200 ml-1.5 font-semibold">LIFETIME</span>
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-6 h-4 rounded-xs bg-[#006A4E]"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F42A41]" />
                </span>
                <div>
                  <p className="text-[9px] tracking-wider text-slate-400 leading-none">
                    CARD HOLDER
                  </p>
                  <p className="text-xs font-bold text-white tracking-wide mt-0.5 uppercase">
                    {user.fullName}
                  </p>
                </div>
              </div>
            </div>

            <div className="text-right">
              <p className="text-sm font-extrabold italic text-white leading-none">FastBook</p>
              <p className="text-[8px] tracking-[0.18em] text-slate-400 mt-1">
                PAYMENT CARD
              </p>
            </div>
          </div>
        </div>

        {/* Floating QR Pill Button */}
        <button
          type="button"
          onClick={() => setShowQrModal(true)}
          className="absolute right-2 bottom-0 z-20 inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/80 rounded-full px-4 py-2 text-xs font-bold shadow-md active:scale-95 transition min-h-[38px]"
        >
          <QrCode className="w-4 h-4 text-[#1A73E8]" />
          <span>{lang === 'bn' ? 'QR স্ক্যান করে ব্যালেন্স দেখুন' : 'Scan QR to View Balance'}</span>
        </button>
      </div>

      {/* Section Heading: ইনকাম ওয়ালেট সমূহ */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-blue-50 text-[#1A73E8] flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </span>
          <h2 className="text-base font-bold text-slate-900">
            {lang === 'bn' ? 'ইনকাম ওয়ালেট সমূহ' : 'Income Wallets'}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenDeposit()}
            className="px-3 py-1.5 rounded-xl bg-[#0D6753] hover:bg-[#095041] text-white text-xs font-bold transition"
          >
            + {t.deposit}
          </button>
          <button
            type="button"
            onClick={onOpenWithdraw}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold transition"
          >
            {t.withdraw}
          </button>
        </div>
      </div>

      {/* Stacked Income Wallet Cards */}
      <div className="space-y-3">
        {walletCards.map((item) => {
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="w-full bg-white rounded-[22px] p-4 border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:border-[#0D6753]/35 active:scale-[0.99] transition flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-14 h-14 rounded-2xl ${item.iconBg} flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-wide text-slate-500 truncate">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[21px] font-extrabold text-slate-900 font-mono-num leading-tight">
                    ৳ {formatMoney(item.amount)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400 truncate">{item.subtitle}</p>
                </div>
              </div>

              <span className="w-10 h-10 rounded-full border border-slate-200/80 bg-slate-50/70 flex items-center justify-center text-slate-500 shrink-0">
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          );
        })}
      </div>

      {/* Transaction History */}
      <div className="bg-white rounded-[22px] border border-slate-200/70 p-4 mt-2">
        <h3 className="text-sm font-bold text-slate-900 mb-2">
          {lang === 'bn' ? 'লেনদেনের ইতিহাস' : 'Transaction History'}
        </h3>
        {transactions.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            {lang === 'bn' ? 'কোনো লেনদেন এখনো হয়নি' : 'No transactions yet'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {transactions.map((tx) => (
              <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {lang === 'bn' ? tx.titleBn : tx.titleEn}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {new Date(tx.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US')}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`font-mono-num text-xs font-bold ${
                      tx.amount >= 0 ? 'text-[#0D6753]' : 'text-rose-600'
                    }`}
                  >
                    {tx.amount >= 0 ? '+' : ''}
                    {tx.amount.toFixed(2)} ৳
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {tx.status === 'completed'
                      ? lang === 'bn'
                        ? 'সম্পন্ন'
                        : 'Completed'
                      : t.pending}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* QR Balance Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 shadow-2xl text-center">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'bn' ? 'FastBook QR ওয়ালেট' : 'FastBook QR Wallet'}
              </h3>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 w-44 h-44 mx-auto rounded-2xl border border-slate-200 p-3 bg-slate-50">
              <QrCode className="w-full h-full text-slate-900" />
            </div>
            <p className="mt-3 text-xs text-slate-500">{user.fullName}</p>
            <p className="mt-1 text-xl font-extrabold font-mono-num text-[#0D6753]">
              ৳ {formatMoney(totalPortfolio)}
            </p>
            <p className="mt-1 text-xs font-mono-num text-slate-400">{user.referralCode}</p>
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="mt-4 w-full py-3 rounded-xl bg-[#0D6753] text-white font-semibold text-sm"
            >
              {lang === 'bn' ? 'ঠিক আছে' : 'Done'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
