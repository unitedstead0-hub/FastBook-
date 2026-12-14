import React from 'react';
import {
  CheckCircle2,
  Coins,
  Gift,
  Megaphone,
  Send,
  ThumbsUp,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { Language } from '../types';

interface WelcomeNoticeModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
  onJoinCommunity: () => void;
}

export const WelcomeNoticeModal: React.FC<WelcomeNoticeModalProps> = ({
  open,
  lang,
  onClose,
  onJoinCommunity,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bn' ? 'স্বাগতম নোটিফিকেশন' : 'Welcome Notification'}
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-[28px] w-full max-w-[390px] p-4 shadow-2xl border border-white/40 animate-[fadeIn_180ms_ease-out]">
        {/* Promotional Graphic Banner */}
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#16A34A] via-[#0E8A3E] to-[#065F46] text-white p-3.5 shadow-md">
          {/* Close (×) Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
            className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-slate-900/55 hover:bg-slate-900/75 text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Top Row: Megaphone + Good News Ribbon */}
          <div className="flex items-center gap-2 pr-8">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5 text-red-200 -rotate-12" />
            </div>
            <div className="min-w-0">
              <span className="inline-block bg-red-600 text-white text-[13px] font-extrabold px-3 py-0.5 rounded-full shadow-xs border border-amber-300/60">
                {lang === 'bn' ? 'সুখবর' : 'GOOD NEWS'}
              </span>
              <p className="mt-1 text-[13px] font-extrabold text-amber-300 leading-tight drop-shadow-xs">
                {lang === 'bn'
                  ? 'মনিটাইজেশন চালু করা হয়েছে'
                  : 'Monetization is Now Active!'}
              </p>
            </div>
          </div>

          {/* Middle Row: Referral Commission Highlight */}
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4 text-sky-200" />
              </div>
              <p className="text-[11px] font-semibold text-white/95 leading-snug">
                {lang === 'bn'
                  ? 'আপনার রেফার এ কেউ মনিটাইজেশন চালু করলে আপনি পাবেন'
                  : 'When your referral enables monetization, you earn'}
              </p>
            </div>

            <div className="shrink-0 bg-red-600 border-2 border-dashed border-amber-300 rounded-xl px-2.5 py-1.5 text-center shadow-sm">
              <p className="text-[14px] font-extrabold text-amber-300 leading-none">
                {lang === 'bn' ? '৫০ টাকা' : '50 BDT'}
              </p>
              <p className="text-[10px] font-semibold text-white mt-0.5">
                {lang === 'bn' ? 'রেফার কমিশন' : 'Refer Bonus'}
              </p>
            </div>
          </div>

          {/* Daily Income Strip */}
          <div className="mt-2.5 flex items-center justify-between gap-2 bg-[#043927]/85 rounded-xl px-3 py-2 border border-emerald-400/25">
            <div className="flex items-center gap-1.5">
              <Coins className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <p className="text-[10px] text-emerald-200 leading-none">
                  {lang === 'bn' ? 'প্রতিদিন ইনকাম' : 'Daily Income'}
                </p>
                <p className="text-[16px] font-extrabold text-amber-300 leading-tight font-mono-num">
                  {lang === 'bn' ? '৫০/১২৫০ টাকা' : '50/1250 BDT'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              <Gift className="w-5 h-5 text-rose-300" />
            </div>
          </div>

          {/* Bottom Strip */}
          <div className="mt-2 bg-amber-400 text-slate-950 rounded-lg px-2.5 py-1 flex items-center justify-center gap-1.5 text-[11px] font-extrabold">
            <ThumbsUp className="w-3.5 h-3.5 text-blue-700 fill-blue-700" />
            <span>
              {lang === 'bn'
                ? 'লাইক পোস্ট করে আনলিমিটেড ইনকাম করুন'
                : 'Earn unlimited by completing daily social tasks'}
            </span>
          </div>
        </div>

        {/* Welcome Message Body */}
        <p className="mt-4 px-1 text-center text-[13.5px] leading-[1.65] text-slate-600 font-medium">
          {lang === 'bn'
            ? 'আসসালামু আলাইকুম, FastBook meta তে আপনাকে Welcome। একাউন্ট একটিভ সম্পূর্ণ ফ্রি এবং আপনি প্রতি মনিটাইজেশন রেফারে পাবেন ৫০ টাকা করে বোনাস। ১০ টা রেফার করতে পারলে প্রতিদিন সেলারি পাবেন ৫০০ টাকা করে, বেশি বেশি রেফার করুন। রেফার কমিশন ১০%'
            : 'Assalamu Alaikum, Welcome to FastBook meta. Account activation is completely free and you earn a 50 BDT bonus per monetized referral. Complete 10 referrals to unlock 500 BDT daily salary rewards. Referral commission 10%.'}
        </p>

        {/* Official Community Info Card */}
        <div className="mt-4 rounded-2xl bg-[#F6F8FB] border border-slate-100 p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-500 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 fill-current" />
          </div>
          <p className="text-[12.5px] text-slate-600 leading-relaxed font-medium">
            {lang === 'bn'
              ? 'সবচেয়ে দ্রুত পেমেন্ট এবং সকল অফার এবং আপডেট পেতে, সবার আগে পেতে আমাদের অফিশিয়াল কমিউনিটিতে এখনই যুক্ত হোন।'
              : 'Join our official community now to get the fastest payouts, exclusive offers, and instant updates first.'}
          </p>
        </div>

        {/* Bottom Action Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <a
            href="https://t.me/FastBook_Group"
            target="_blank"
            rel="noopener noreferrer"
            onClick={onJoinCommunity}
            className="w-full py-3 rounded-xl bg-[#0EA5E9] hover:bg-[#0284C7] active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition min-h-[46px]"
          >
            <Send className="w-4 h-4" />
            <span>{lang === 'bn' ? 'টেলিগ্রাম গ্রুপ' : 'Telegram Group'}</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] active:scale-[0.98] text-slate-800 font-semibold text-sm transition min-h-[46px]"
          >
            {lang === 'bn' ? 'ঠিক আছে' : 'Okay'}
          </button>
        </div>
      </div>
    </div>
  );
};
