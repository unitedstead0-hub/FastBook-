import React from 'react';
import { Download, X } from 'lucide-react';
import type { Language } from '../types';

interface AppInstallModalProps {
  open: boolean;
  isIOS: boolean;
  isInstallable: boolean;
  lang: Language;
  onClose: () => void;
  onTriggerNativeInstall: () => void;
  onCopySuccess: () => void;
}

export const AppInstallModal: React.FC<AppInstallModalProps> = ({
  open,
  isIOS,
  isInstallable,
  lang,
  onClose,
  onTriggerNativeInstall,
  onCopySuccess,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="FastBook App Icon"
              className="w-10 h-10 rounded-xl shadow-sm object-cover"
            />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'bn' ? 'FastBook অ্যাপ ইনস্টল' : 'Install FastBook App'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'bn' ? 'সরাসরি হোম স্ক্রিনে যোগ করুন' : 'Add directly to your home screen'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isInstallable && (
          <button
            type="button"
            onClick={onTriggerNativeInstall}
            className="w-full py-3.5 rounded-2xl bg-[#0D6753] hover:bg-[#095041] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>{lang === 'bn' ? 'এখনই ইনস্টল করুন' : 'Install Now'}</span>
          </button>
        )}

        {isIOS ? (
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-sm text-slate-700 space-y-2">
            <p className="font-bold text-slate-900">
              {lang === 'bn' ? 'iPhone / iPad (Safari):' : 'iPhone / iPad (Safari):'}
            </p>
            <p>
              {lang === 'bn'
                ? '১. নিচের Safari টুলবার থেকে Share আইকনে ট্যাপ করুন।'
                : '1. Tap the Share button in the Safari toolbar.'}
            </p>
            <p>
              {lang === 'bn'
                ? '২. নিচে স্ক্রল করে "Add to Home Screen" সিলেক্ট করুন।'
                : '2. Scroll down and tap "Add to Home Screen".'}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-sm text-slate-700 space-y-2">
            <p className="font-bold text-slate-900">
              {lang === 'bn' ? 'Android / Chrome ব্রাউজার:' : 'Android / Chrome Browser:'}
            </p>
            <p>
              {lang === 'bn'
                ? '১. ব্রাউজারের উপরের ডানদিকে (⋮) মেনু বা অ্যাড্রেস বারে ইনস্টল আইকনে ট্যাপ করুন।'
                : '1. Tap the browser menu (⋮) or install icon in the address bar.'}
            </p>
            <p>
              {lang === 'bn'
                ? '২. "Install App" অথবা "Add to Home screen" সিলেক্ট করে ইনস্টল নিশ্চিত করুন।'
                : '2. Select "Install App" or "Add to Home screen" to finish.'}
            </p>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
              navigator.clipboard?.writeText(appUrl).catch(() => {});
              onCopySuccess();
            }}
            className="flex-1 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold"
          >
            {lang === 'bn' ? 'অ্যাপ লিংক কপি করুন' : 'Copy App Link'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
          >
            {lang === 'bn' ? 'ঠিক আছে' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
};
