import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  Phone,
  Play,
  User,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { copy } from '../i18n';
import { apiRequest } from '../lib/api';
import type { Language, UserProfile } from '../types';
import { AppInstallModal } from './AppInstallModal';
import { ReebookLogo } from './ReebookLogo';

interface AuthViewsProps {
  lang: Language;
  onToggleLang: () => void;
  onAuthenticated: (user: UserProfile) => void;
}

export const AuthViews: React.FC<AuthViewsProps> = ({ lang, onToggleLang, onAuthenticated }) => {
  const t = copy[lang];
  const initialRef =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('ref')?.trim() || ''
      : '';
  const [mode, setMode] = useState<'login' | 'register'>(initialRef ? 'register' : 'login');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Register state
  const [referralCode, setReferralCode] = useState(initialRef);
  const [fullName, setFullName] = useState('');
  const [countryCode, setCountryCode] = useState('+880');
  const [phone, setPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegConfirmPass, setShowRegConfirmPass] = useState(false);

  // Feedback & helper modals
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showAppModal, setShowAppModal] = useState(false);
  const [appCopyToast, setAppCopyToast] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword, rememberMe }),
      });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/demo', {
        method: 'POST',
      });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          referralCode,
          fullName,
          countryCode,
          phone,
          email: regEmail,
          password: regPassword,
          confirmPassword,
          agreedToTerms,
        }),
      });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotMsg(null);
    try {
      const res = await apiRequest<{ messageBn: string; messageEn: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail }),
      });
      setForgotMsg(lang === 'bn' ? res.messageBn : res.messageEn);
    } catch (err) {
      setForgotMsg(err instanceof Error ? err.message : 'Error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F6FA] flex flex-col items-center justify-center px-5 py-8">
      <div className="w-full max-w-[420px] flex flex-col items-center">
        {/* Brand Logo */}
        <ReebookLogo variant="auth" />

        {/* Language Toggle Pill */}
        <button
          type="button"
          onClick={onToggleLang}
          className="mt-5 inline-flex items-center gap-2.5 bg-white border border-slate-200/80 rounded-2xl px-6 py-2.5 text-[15px] font-medium text-slate-700 shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:bg-slate-50 active:scale-[0.98] transition min-h-[44px]"
        >
          <Globe className="w-[18px] h-[18px] text-slate-500" />
          <span>{t.langName}</span>
        </button>

        {mode === 'login' ? (
          <div className="w-full mt-5">
            <div className="text-center">
              <h1 className="text-[28px] font-bold text-[#111827] tracking-tight leading-snug">
                {t.welcome}
              </h1>
              <p className="mt-1 text-[15px] text-[#6B7280]">{t.loginSubtitle}</p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 text-center"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-6 space-y-3.5">
              {/* Email Input */}
              <div className="relative flex items-center bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.03)] focus-within:border-[#1A73E8] focus-within:ring-2 focus-within:ring-[#1A73E8]/15 transition">
                <Mail className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  aria-label={t.emailPlaceholder}
                  className="w-full bg-transparent px-3.5 py-4 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              {/* Password Input */}
              <div className="relative flex items-center bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.03)] focus-within:border-[#1A73E8] focus-within:ring-2 focus-within:ring-[#1A73E8]/15 transition">
                <Lock className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
                <input
                  type={showLoginPass ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder={t.passwordPlaceholder}
                  aria-label={t.passwordPlaceholder}
                  className="w-full bg-transparent px-3.5 py-4 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPass((v) => !v)}
                  aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                  className="mr-3 p-2 text-slate-400 hover:text-slate-600 min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                  {showLoginPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              {/* Remember me & Forgot password */}
              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-h-[44px]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-[18px] h-[18px] rounded border-slate-300 text-[#1A73E8] focus:ring-[#1A73E8]"
                  />
                  <span className="text-[14px] text-slate-600">{t.rememberMe}</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(loginEmail);
                    setForgotMsg(null);
                    setShowForgotModal(true);
                  }}
                  className="text-[14px] font-semibold text-[#1A73E8] hover:underline min-h-[44px] px-1"
                >
                  {t.forgotPassword}
                </button>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#156AE3] hover:bg-[#125BC4] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-[16px] py-4 rounded-2xl shadow-[0_8px_20px_rgba(21,106,227,0.28)] flex items-center justify-center gap-3 transition min-h-[54px]"
              >
                <span>{t.loginBtn}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-4 my-5">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[13px] font-medium text-slate-400">{t.orText}</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* Create New Account Button */}
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode('register');
              }}
              className="w-full bg-white hover:bg-slate-50 active:scale-[0.99] text-[#1A73E8] font-semibold text-[15px] py-3.5 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition min-h-[52px]"
            >
              {t.createNewAccount}
            </button>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={loading}
                className="text-[13px] font-medium text-slate-500 hover:text-[#0D6753] underline underline-offset-4 min-h-[40px] px-3"
              >
                {t.demoQuickLogin}
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full mt-5">
            <div className="text-center">
              <h1 className="text-[24px] font-bold text-[#111827] tracking-tight leading-snug">
                {t.registerTitle}
              </h1>
              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                className="mt-2 inline-flex items-center gap-2 text-[14px] font-semibold text-[#1A73E8] hover:underline min-h-[40px]"
              >
                <span className="w-7 h-7 rounded-full bg-[#1A73E8] text-white flex items-center justify-center shadow-sm">
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </span>
                <span>{t.howToCreate}</span>
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-3 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 text-center"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} className="mt-4 space-y-3">
              {/* Referral Code */}
              <div className="flex items-center bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.03)] focus-within:border-[#1A73E8] transition">
                <User className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  placeholder={t.referralOptional}
                  aria-label={t.referralOptional}
                  className="w-full bg-transparent px-3.5 py-3.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              {/* Full Name */}
              <div className="flex items-center bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.03)] focus-within:border-[#1A73E8] transition">
                <User className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.fullName}
                  aria-label={t.fullName}
                  className="w-full bg-transparent px-3.5 py-3.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              {/* Country Code + Phone */}
              <div className="flex items-center gap-2.5">
                <div className="relative bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.03)] shrink-0">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    aria-label="Country code"
                    className="appearance-none bg-transparent pl-4 pr-9 py-3.5 text-[15px] font-medium text-slate-800 focus:outline-none cursor-pointer"
                  >
                    <option value="+880">+880</option>
                    <option value="+91">+91</option>
                    <option value="+971">+971</option>
                    <option value="+44">+44</option>
                    <option value="+1">+1</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <div className="flex-1 flex items-center bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.03)] focus-within:border-[#1A73E8] transition">
                  <Phone className="w-[18px] h-[18px] text-slate-400 ml-3.5 shrink-0" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder={t.phoneNumber}
                    aria-label={t.phoneNumber}
                    className="w-full bg-transparent px-3 py-3.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="flex items-center bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.03)] focus-within:border-[#1A73E8] transition">
                <Mail className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  aria-label={t.emailPlaceholder}
                  className="w-full bg-transparent px-3.5 py-3.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              {/* Password */}
              <div className="flex items-center bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.03)] focus-within:border-[#1A73E8] transition">
                <Lock className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
                <input
                  type={showRegPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder={t.passwordPlaceholder}
                  aria-label={t.passwordPlaceholder}
                  className="w-full bg-transparent px-3.5 py-3.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPass((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="mr-2 p-2 text-slate-400 hover:text-slate-600 min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                  {showRegPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              {/* Confirm Password */}
              <div className="flex items-center bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(15,23,42,0.03)] focus-within:border-[#1A73E8] transition">
                <Lock className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
                <input
                  type={showRegConfirmPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t.confirmPasswordPlaceholder}
                  aria-label={t.confirmPasswordPlaceholder}
                  className="w-full bg-transparent px-3.5 py-3.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowRegConfirmPass((v) => !v)}
                  aria-label="Toggle confirm password visibility"
                  className="mr-2 p-2 text-slate-400 hover:text-slate-600 min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                  {showRegConfirmPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              {/* Terms Checkbox */}
              <div className="flex items-center gap-2.5 pt-1">
                <input
                  id="agree-terms"
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="w-[18px] h-[18px] rounded border-slate-300 text-[#1A73E8] focus:ring-[#1A73E8] shrink-0"
                />
                <label htmlFor="agree-terms" className="text-[13px] text-slate-600 leading-snug cursor-pointer">
                  {t.agreeTerms}{' '}
                  <button
                    type="button"
                    onClick={() => setShowTermsModal(true)}
                    className="text-[#1A73E8] font-medium hover:underline"
                  >
                    ({lang === 'bn' ? 'পড়ুন' : 'Read'})
                  </button>
                </label>
              </div>

              {/* Register Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#156AE3] hover:bg-[#125BC4] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-[16px] py-4 rounded-2xl shadow-[0_8px_20px_rgba(21,106,227,0.28)] flex items-center justify-center gap-3 transition min-h-[54px]"
              >
                <span>{t.registerBtn}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>

            <div className="mt-5 text-center text-[14px] text-slate-600">
              <span>{t.alreadyMember} </span>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode('login');
                }}
                className="font-semibold text-[#1A73E8] hover:underline min-h-[40px] px-1"
              >
                {t.loginNow}
              </button>
            </div>
          </div>
        )}

        {/* Footer + App Download Icon Button */}
        <div className="w-full mt-7 pt-5 border-t border-slate-200/80 flex flex-col items-center gap-3 text-center">
          {!isInstalled && (
            <button
              type="button"
              onClick={async () => {
                if (isInstallable) {
                  await install();
                  return;
                }
                setShowAppModal(true);
              }}
              className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200/80 rounded-2xl px-4 py-2.5 text-xs font-bold text-[#0D6753] shadow-xs transition min-h-[42px]"
            >
              <Download className="w-4 h-4" />
              <span>{lang === 'bn' ? 'FastBook অ্যাপ ডাউনলোড' : 'Download FastBook App'}</span>
            </button>
          )}
          <p className="text-[13px] text-slate-500">{t.copyright}</p>
        </div>
      </div>

      <AppInstallModal
        open={showAppModal}
        isIOS={isIOS}
        isInstallable={isInstallable}
        lang={lang}
        onClose={() => setShowAppModal(false)}
        onTriggerNativeInstall={async () => {
          const accepted = await install();
          if (accepted) setShowAppModal(false);
        }}
        onCopySuccess={() => {
          setAppCopyToast(true);
          setTimeout(() => setAppCopyToast(false), 2000);
        }}
      />
      {appCopyToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg">
          {lang === 'bn' ? 'অ্যাপ লিংক কপি হয়েছে!' : 'App URL copied!'}
        </div>
      )}

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{t.forgotPassword}</h2>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-1.5 text-sm text-slate-600">
              {lang === 'bn'
                ? 'আপনার রেজিস্টার্ড ইমেইল লিখুন, পাসওয়ার্ড রিসেট লিংক পাঠানো হবে।'
                : 'Enter your registered email to receive password reset instructions.'}
            </p>
            <form onSubmit={handleForgotSubmit} className="mt-4 space-y-3">
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm focus:outline-none focus:border-[#1A73E8]"
              />
              {forgotMsg && (
                <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  {forgotMsg}
                </p>
              )}
              <button
                type="submit"
                className="w-full rounded-xl bg-[#156AE3] text-white font-semibold py-3 text-sm hover:bg-[#125BC4]"
              >
                {lang === 'bn' ? 'রিসেট লিংক পাঠান' : 'Send Reset Link'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* How to Create Account Guide Modal */}
      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{t.howToCreate}</h2>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ol className="mt-4 space-y-3 text-sm text-slate-700 list-decimal pl-5">
              <li>
                {lang === 'bn'
                  ? 'যদি আপনার কোনো বন্ধুর রেফারেল কোড থাকে, তবে প্রথম ঘরে লিখুন (না থাকলে খালি রাখুন)।'
                  : 'Enter a friend’s referral code if you have one (optional).'}
              </li>
              <li>
                {lang === 'bn'
                  ? 'আপনার সঠিক পুরো নাম, +880 সহ মোবাইল নম্বর এবং সক্রিয় ইমেইল অ্যাড্রেস দিন।'
                  : 'Provide your full name, active mobile number, and email address.'}
              </li>
              <li>
                {lang === 'bn'
                  ? 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিয়ে শর্তাবলীতে টিক দিন এবং "রেজিস্ট্রেশন করুন" চাপুন।'
                  : 'Set a 6+ character password, accept terms, and tap Register.'}
              </li>
              <li>
                {lang === 'bn'
                  ? 'রেজিস্ট্রেশনের পর আপনার সকল ব্যালেন্স ০.০০ ৳ থাকবে। ডিপোজিট করে দৈনিক ইনকাম প্যাকেজ চালু করলে প্রতিদিন নির্ধারিত ইনকাম পাবেন!'
                  : 'New accounts start at 0.00 BDT. Deposit and activate a Daily Income Package to earn daily payouts!'}
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-5 w-full rounded-xl bg-[#0D6753] text-white font-semibold py-3 text-sm"
            >
              {lang === 'bn' ? 'বুঝেছি' : 'Got it'}
            </button>
          </div>
        </div>
      )}

      {/* Terms Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {lang === 'bn' ? 'শর্তাবলী ও গোপনীয়তা নীতি' : 'Terms & Privacy Policy'}
              </h2>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              {lang === 'bn'
                ? 'FastBook প্ল্যাটফর্মে প্রতিটি ব্যবহারকারী কেবল একটি সক্রিয় অ্যাকাউন্ট পরিচালনা করতে পারবেন। নিয়মিত টাস্ক সম্পন্ন, ভিডিও দেখা এবং বৈধ রেফারেলের মাধ্যমে অর্জিত আয় bKash/Nagad/Rocket এর মাধ্যমে উত্তোলনযোগ্য।'
                : 'Each FastBook user may maintain one active account. Earnings from completed tasks, video views, and verified referrals can be withdrawn via bKash, Nagad, or Rocket.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setAgreedToTerms(true);
                setShowTermsModal(false);
              }}
              className="mt-5 w-full rounded-xl bg-[#156AE3] text-white font-semibold py-3 text-sm"
            >
              {lang === 'bn' ? 'সম্মত হচ্ছি' : 'Accept & Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
