/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AuthViews } from './components/AuthViews';
import { Dashboard } from './components/Dashboard';
import { apiRequest } from './lib/api';
import type { Language, UserProfile } from './types';

export default function App() {
  const [lang, setLang] = useState<Language>('bn');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let mounted = true;
    apiRequest<{ user: UserProfile | null }>('/api/auth/me')
      .then((res) => {
        if (mounted) {
          setUser(res.user);
        }
      })
      .catch(() => {
        if (mounted) {
          setUser(null);
        }
      })
      .finally(() => {
        if (mounted) {
          setCheckingSession(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const toggleLanguage = () => {
    setLang((prev) => (prev === 'bn' ? 'en' : 'bn'));
  };

  const handleLogout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#F3F6FA] flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-2xl border-2 border-[#1A73E8] flex items-center justify-center bg-white shadow-sm animate-pulse">
          <span className="text-2xl font-extrabold text-[#1A73E8]">F</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthViews
        lang={lang}
        onToggleLang={toggleLanguage}
        onAuthenticated={(loggedInUser) => setUser(loggedInUser)}
      />
    );
  }

  return (
    <Dashboard
      user={user}
      lang={lang}
      onToggleLang={toggleLanguage}
      onUserUpdate={(updated) => setUser(updated)}
      onLogout={handleLogout}
    />
  );
}
