import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Link2,
  Share2,
  Smartphone,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Language } from '../types';
import { AppInstallModal } from './AppInstallModal';

interface ReferralAndDownloadCardsProps {
  referralCode: string;
  lang: Language;
  onToast: (msg: string) => void;
}

export const ReferralAndDownloadCards: React.FC<ReferralAndDownloadCardsProps> = ({
  referralCode,
  lang,
  onToast,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [copiedLink, setCopiedLink] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const referralUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://fastbook.app';
    return `${origin}/?ref=${encodeURIComponent(referralCode)}`;
  }, [referralCode]);

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(referralUrl).catch(() => {});
    setCopiedLink(true);
    onToast(lang === 'bn' ? 'রেফার লিংক কপি হয়েছে!' : 'Referral link copied!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShareLink = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'FastBook',
          text:
            lang === 'bn'
              ? `আমার রেফার কোড (${referralCode}) ব্যবহার করে FastBook-এ যোগ দিন এবং আয় শুরু করুন!`
              : `Join FastBook using my referral code (${referralCode}) and start earning!`,
          url: referralUrl,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    handleCopyLink();
  };

  const handleAppDownload = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onToast(
          lang === 'bn'
            ? 'FastBook অ্যাপ ডাউনলোড ও ইনস্টল হচ্ছে!'
            : 'Installing FastBook app!'
        );
      }
      return;
    }
    setShowInstallModal(true);
  };

  return (
    <>
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Card 1: Referral Link Setup */}
        <div className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)] border border-slate-200/70 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#156AE3] flex items-center justify-center shrink-0">
                <Link2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold text-slate-900">
                  {lang === 'bn' ? 'আপনার রেফার লিংক' : 'Your Referral Link'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'bn'
                    ? 'প্রতি রেফারে ৫০ ৳ বোনাস ও ১০% কমিশন'
                    : '50 BDT bonus + 10% commission per referral'}
                </p>
              </div>
            </div>
            <span className="font-mono-num text-xs font-bold text-[#0D6753] bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-lg shrink-0">
              {referralCode}
            </span>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-xl p-1.5 pl-3">
            <input
              type="text"
              readOnly
              value={referralUrl}
              aria-label={lang === 'bn' ? 'রেফার লিংক' : 'Referral link'}
              onClick={(e) => (e.target as HTMLInputElement).select()}
              className="w-full bg-transparent text-xs font-mono-num text-slate-700 focus:outline-none truncate"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#156AE3] hover:bg-[#125BC4] text-white text-xs font-semibold shrink-0 transition min-h-[36px]"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : (lang === 'bn' ? 'কপি' : 'Copy')}</span>
            </button>
            <button
              type="button"
              onClick={handleShareLink}
              aria-label={lang === 'bn' ? 'শেয়ার করুন' : 'Share'}
              className="p-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 shrink-0 transition min-w-[36px] min-h-[36px] flex items-center justify-center"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card 2: FastBook App Download / PWA Install */}
        <div className="bg-gradient-to-br from-[#0B5D4B] to-[#0E745E] text-white rounded-2xl p-4 shadow-md flex items-center justify-between gap-3.5">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="FastBook App Icon"
              className="w-12 h-12 rounded-2xl shadow-sm shrink-0 border-2 border-white/75 object-cover"
            />
            <div className="min-w-0">
              <h3 className="text-[15px] font-bold text-white flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="truncate">
                  {lang === 'bn' ? 'FastBook অফিসিয়াল অ্যাপস' : 'FastBook Mobile App'}
                </span>
              </h3>
              <p className="text-xs text-emerald-100 mt-0.5 leading-snug">
                {isInstalled
                  ? lang === 'bn'
                    ? 'অ্যাপটি আপনার ডিভাইসে ইনস্টল করা আছে'
                    : 'App is installed on your device'
                  : lang === 'bn'
                  ? 'ফোনে অ্যাপ ডাউনলোড করে দ্রুত ও সহজে ব্যবহার করুন'
                  : 'Install on your phone for fast app access'}
              </p>
            </div>
          </div>

          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-bold shrink-0">
              <Check className="w-4 h-4 text-emerald-300" />
              <span>{lang === 'bn' ? 'ইনস্টলড' : 'Installed'}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleAppDownload}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5B014] hover:bg-[#E09E0B] active:scale-[0.98] text-slate-950 font-bold text-xs sm:text-sm shadow-md shrink-0 transition min-h-[44px]"
            >
              <Download className="w-4 h-4" />
              <span>{lang === 'bn' ? 'অ্যাপ ডাউনলোড' : 'Download App'}</span>
            </button>
          )}
        </div>
      </section>

      <AppInstallModal
        open={showInstallModal}
        isIOS={isIOS}
        isInstallable={isInstallable}
        lang={lang}
        onClose={() => setShowInstallModal(false)}
        onTriggerNativeInstall={async () => {
          const accepted = await install();
          if (accepted) {
            setShowInstallModal(false);
            onToast(
              lang === 'bn'
                ? 'FastBook অ্যাপ ডাউনলোড ও ইনস্টল হচ্ছে!'
                : 'Installing FastBook app!'
            );
          }
        }}
        onCopySuccess={() =>
          onToast(lang === 'bn' ? 'অ্যাপ লিংক কপি হয়েছে!' : 'App URL copied!')
        }
      />
    </>
  );
};
