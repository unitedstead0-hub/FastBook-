import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, Sparkles, Zap } from 'lucide-react';
import { copy } from '../i18n';
import { apiRequest } from '../lib/api';
import type { Language, UserProfile } from '../types';

interface WinGo30sGameProps {
  user: UserProfile;
  lang: Language;
  onUserUpdate: (user: UserProfile) => void;
  onRefreshData: () => Promise<void>;
  onToast: (msg: string) => void;
}

type BetSelection =
  | { betType: 'color'; betValue: 'green' | 'violet' | 'red'; labelBn: string; labelEn: string }
  | { betType: 'size'; betValue: 'big' | 'small'; labelBn: string; labelEn: string }
  | { betType: 'number'; betValue: number; labelBn: string; labelEn: string };

interface RoundRecord {
  periodId: string;
  number: number;
  colors: Array<'green' | 'violet' | 'red'>;
  size: 'big' | 'small';
  myResult?: { won: boolean; payout: number; stake: number };
}

function getColorsForNumber(n: number): Array<'green' | 'violet' | 'red'> {
  if (n === 0) return ['red', 'violet'];
  if (n === 5) return ['green', 'violet'];
  return n % 2 === 1 ? ['green'] : ['red'];
}

function getPeriodFromTime(nowMs: number): { periodId: string; secondsLeft: number } {
  const bucket = Math.floor(nowMs / 30000);
  const secondsLeft = 30 - Math.floor((nowMs % 30000) / 1000);
  const d = new Date(nowMs);
  const datePart = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`;
  const seq = String(bucket % 10000).padStart(4, '0');
  return { periodId: `${datePart}${seq}`, secondsLeft };
}

export const WinGo30sGame: React.FC<WinGo30sGameProps> = ({
  user,
  lang,
  onUserUpdate,
  onRefreshData,
  onToast,
}) => {
  const t = copy[lang];
  const [clockInfo, setClockInfo] = useState(() => getPeriodFromTime(Date.now()));
  const [selection, setSelection] = useState<BetSelection>({
    betType: 'color',
    betValue: 'green',
    labelBn: 'সবুজ (Green)',
    labelEn: 'Green',
  });
  const [stake, setStake] = useState(10);
  const [pendingBet, setPendingBet] = useState<{
    periodId: string;
    selection: BetSelection;
    stake: number;
  } | null>(null);
  const [settling, setSettling] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<RoundRecord | null>(null);
  const [history, setHistory] = useState<RoundRecord[]>(() => {
    const nowBucket = Math.floor(Date.now() / 30000);
    const d = new Date();
    const datePart = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
      d.getDate()
    ).padStart(2, '0')}`;
    return [1, 2, 3, 4, 5].map((offset) => {
      const b = nowBucket - offset;
      const num = (b * 7 + 3) % 10;
      return {
        periodId: `${datePart}${String(b % 10000).padStart(4, '0')}`,
        number: num,
        colors: getColorsForNumber(num),
        size: num >= 5 ? 'big' : 'small',
      };
    });
  });

  const pendingRef = useRef(pendingBet);
  pendingRef.current = pendingBet;

  const settlePendingBet = useCallback(
    async (betToSettle: { periodId: string; selection: BetSelection; stake: number }) => {
      setSettling(true);
      try {
        const res = await apiRequest<{
          user: UserProfile;
          periodId: string;
          winningNumber: number;
          colors: Array<'green' | 'violet' | 'red'>;
          size: 'big' | 'small';
          won: boolean;
          payout: number;
          stake: number;
        }>('/api/games/wingo', {
          method: 'POST',
          body: JSON.stringify({
            betType: betToSettle.selection.betType,
            betValue: betToSettle.selection.betValue,
            stake: betToSettle.stake,
            periodId: betToSettle.periodId,
          }),
        });

        const record: RoundRecord = {
          periodId: res.periodId,
          number: res.winningNumber,
          colors: res.colors,
          size: res.size,
          myResult: { won: res.won, payout: res.payout, stake: res.stake },
        };

        setLastOutcome(record);
        setHistory((prev) => [record, ...prev.slice(0, 9)]);
        setPendingBet(null);
        onUserUpdate(res.user);
        await onRefreshData();

        if (res.won) {
          onToast(
            lang === 'bn'
              ? `WinGo জয়! +${res.payout.toFixed(2)} ৳ যোগ হয়েছে`
              : `WinGo Win! +${res.payout.toFixed(2)} BDT credited`
          );
        }
      } catch (err) {
        setPendingBet(null);
        onToast(err instanceof Error ? err.message : 'Error');
      } finally {
        setSettling(false);
      }
    },
    [lang, onRefreshData, onToast, onUserUpdate]
  );

  // 30-second countdown tick
  useEffect(() => {
    const interval = setInterval(() => {
      const next = getPeriodFromTime(Date.now());
      setClockInfo((prev) => {
        if (prev.periodId !== next.periodId) {
          // Period rolled over! Settle if there was an active bet for the finished period
          const currentPending = pendingRef.current;
          if (currentPending && currentPending.periodId === prev.periodId) {
            settlePendingBet(currentPending);
          } else {
            // Record deterministic ambient round result in history
            const prevBucket = Number(prev.periodId.slice(-4));
            const num = (prevBucket * 7 + 3) % 10;
            setHistory((h) => [
              {
                periodId: prev.periodId,
                number: num,
                colors: getColorsForNumber(num),
                size: num >= 5 ? 'big' : 'small',
              },
              ...h.slice(0, 9),
            ]);
          }
        }
        return next;
      });
    }, 500);
    return () => clearInterval(interval);
  }, [settlePendingBet]);

  const handleLockBet = () => {
    if (user.wallets.freeJobWallet < stake) {
      onToast(
        lang === 'bn'
          ? 'Free Job ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই'
          : 'Insufficient Free Job Wallet balance'
      );
      return;
    }
    setLastOutcome(null);
    setPendingBet({
      periodId: clockInfo.periodId,
      selection,
      stake,
    });
    onToast(
      lang === 'bn'
        ? `রাউন্ড #${clockInfo.periodId.slice(-4)} এ বেট সেট হয়েছে!`
        : `Bet placed for round #${clockInfo.periodId.slice(-4)}!`
    );
  };

  const getBallClasses = (n: number) => {
    if (n === 0) return 'bg-gradient-to-br from-rose-500 via-rose-500 to-purple-600 text-white';
    if (n === 5) return 'bg-gradient-to-br from-emerald-500 via-emerald-500 to-purple-600 text-white';
    if (n % 2 === 1) return 'bg-emerald-600 text-white';
    return 'bg-rose-600 text-white';
  };

  const secStr = String(clockInfo.secondsLeft).padStart(2, '0');

  return (
    <div className="space-y-4">
      {/* WinGo 30s Live Period & Countdown Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#064E3B] via-[#0B624B] to-[#0E745E] text-white p-4 shadow-md flex items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-[11px] font-bold">
            <Zap className="w-3 h-3 fill-current" />
            <span>WinGo 30s</span>
          </div>
          <p className="mt-1.5 text-[11px] text-emerald-100">
            {lang === 'bn' ? 'পিরিয়ড নম্বর' : 'Period ID'}
          </p>
          <p className="font-mono-num text-sm font-bold tracking-wider text-white">
            {clockInfo.periodId}
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px] text-emerald-100 flex items-center justify-end gap-1">
            <Clock className="w-3 h-3" />
            <span>{lang === 'bn' ? 'বাকি সময়' : 'Time Remaining'}</span>
          </p>
          <div className="mt-1 flex items-center justify-end gap-1 font-mono-num">
            <span className="px-2 py-1 rounded-lg bg-white/15 text-lg font-extrabold">00</span>
            <span className="text-lg font-extrabold text-amber-300">:</span>
            <span
              className={`px-2 py-1 rounded-lg text-lg font-extrabold ${
                clockInfo.secondsLeft <= 5 ? 'bg-rose-500 text-white' : 'bg-white text-[#064E3B]'
              }`}
            >
              {secStr}
            </span>
          </div>
        </div>
      </div>

      {/* Wallet Strip */}
      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 flex items-center justify-between">
          <span className="text-slate-500">{t.freeJobWallet}</span>
          <strong className="font-mono-num text-slate-900">
            {user.wallets.freeJobWallet.toFixed(2)} ৳
          </strong>
        </div>
        <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 px-3 py-2 flex items-center justify-between">
          <span className="text-emerald-800">{t.freeJobIncome}</span>
          <strong className="font-mono-num text-[#0D6753]">
            {user.wallets.freeJobIncome.toFixed(2)} ৳
          </strong>
        </div>
      </div>

      {/* 3 Color Buttons */}
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            {
              val: 'green',
              bn: 'সবুজ (1.95x)',
              en: 'Green (1.95x)',
              cls: 'bg-emerald-600 hover:bg-emerald-700',
            },
            {
              val: 'violet',
              bn: 'বেগুনি (4.5x)',
              en: 'Violet (4.5x)',
              cls: 'bg-purple-600 hover:bg-purple-700',
            },
            {
              val: 'red',
              bn: 'লাল (1.95x)',
              en: 'Red (1.95x)',
              cls: 'bg-rose-600 hover:bg-rose-700',
            },
          ] as const
        ).map((c) => {
          const active = selection.betType === 'color' && selection.betValue === c.val;
          return (
            <button
              key={c.val}
              type="button"
              disabled={!!pendingBet || settling}
              onClick={() =>
                setSelection({
                  betType: 'color',
                  betValue: c.val,
                  labelBn: c.bn,
                  labelEn: c.en,
                })
              }
              className={`py-2.5 px-2 rounded-xl text-white text-xs font-bold transition min-h-[42px] ${
                c.cls
              } ${active ? 'ring-2 ring-offset-2 ring-slate-900 scale-[1.02]' : 'opacity-90'}`}
            >
              {lang === 'bn' ? c.bn : c.en}
            </button>
          );
        })}
      </div>

      {/* 0-9 Number Ball Grid */}
      <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3">
        <p className="text-[11px] font-semibold text-slate-500 mb-2">
          {lang === 'bn' ? 'নাম্বার নির্বাচন করুন (9x পুরস্কার)' : 'Pick Number (9x Payout)'}
        </p>
        <div className="grid grid-cols-5 gap-2">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
            const active = selection.betType === 'number' && selection.betValue === n;
            return (
              <button
                key={n}
                type="button"
                disabled={!!pendingBet || settling}
                onClick={() =>
                  setSelection({
                    betType: 'number',
                    betValue: n,
                    labelBn: `নাম্বার ${n}`,
                    labelEn: `Number ${n}`,
                  })
                }
                className={`h-11 rounded-full font-mono-num text-base font-extrabold shadow-xs transition flex items-center justify-center ${getBallClasses(
                  n
                )} ${active ? 'ring-2 ring-offset-2 ring-slate-900 scale-105' : ''}`}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>

      {/* Big / Small Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={!!pendingBet || settling}
          onClick={() =>
            setSelection({
              betType: 'size',
              betValue: 'big',
              labelBn: 'বড় (Big 5–9)',
              labelEn: 'Big (5–9)',
            })
          }
          className={`py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs min-h-[42px] transition ${
            selection.betType === 'size' && selection.betValue === 'big'
              ? 'ring-2 ring-offset-2 ring-slate-900'
              : 'opacity-90'
          }`}
        >
          {lang === 'bn' ? 'বড় (Big 5–9)' : 'Big (5–9)'}
        </button>
        <button
          type="button"
          disabled={!!pendingBet || settling}
          onClick={() =>
            setSelection({
              betType: 'size',
              betValue: 'small',
              labelBn: 'ছোট (Small 0–4)',
              labelEn: 'Small (0–4)',
            })
          }
          className={`py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs min-h-[42px] transition ${
            selection.betType === 'size' && selection.betValue === 'small'
              ? 'ring-2 ring-offset-2 ring-slate-900'
              : 'opacity-90'
          }`}
        >
          {lang === 'bn' ? 'ছোট (Small 0–4)' : 'Small (0–4)'}
        </button>
      </div>

      {/* Stake Chips */}
      <div className="grid grid-cols-4 gap-2">
        {[10, 20, 50, 100].map((amt) => (
          <button
            key={amt}
            type="button"
            disabled={!!pendingBet || settling}
            onClick={() => setStake(amt)}
            className={`py-2 rounded-xl text-xs font-bold font-mono-num border transition ${
              stake === amt
                ? 'bg-[#0D6753] text-white border-[#0D6753]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {amt} ৳
          </button>
        ))}
      </div>

      {/* Active Pending Bet or Place Bet CTA */}
      {pendingBet ? (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-amber-900">
              {lang === 'bn'
                ? `বেট লকড: ${pendingBet.selection.labelBn} (${pendingBet.stake} ৳)`
                : `Locked: ${pendingBet.selection.labelEn} (${pendingBet.stake} BDT)`}
            </span>
            <span className="font-mono-num font-bold text-amber-700">
              {clockInfo.secondsLeft}s
            </span>
          </div>
          <button
            type="button"
            disabled={settling}
            onClick={() => settlePendingBet(pendingBet)}
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition"
          >
            {settling
              ? '...'
              : lang === 'bn'
              ? 'এখনই রেজাল্ট দেখুন (Instant Draw)'
              : 'Draw Result Now'}
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={settling}
          onClick={handleLockBet}
          className="w-full py-3.5 rounded-2xl bg-[#156AE3] hover:bg-[#125BC4] text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {lang === 'bn'
              ? `${selection.labelBn} · বেট কনফার্ম (${stake} ৳)`
              : `Confirm ${selection.labelEn} (${stake} BDT)`}
          </span>
        </button>
      )}

      {/* Last Result Banner */}
      {lastOutcome && lastOutcome.myResult && (
        <div
          className={`rounded-2xl p-3.5 border text-center ${
            lastOutcome.myResult.won
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <span
              className={`w-7 h-7 rounded-full font-mono-num text-xs font-bold flex items-center justify-center ${getBallClasses(
                lastOutcome.number
              )}`}
            >
              {lastOutcome.number}
            </span>
            <span className="text-sm font-bold">
              {lastOutcome.myResult.won
                ? lang === 'bn'
                  ? `অভিনন্দন! জিতেছেন +${lastOutcome.myResult.payout.toFixed(2)} ৳`
                  : `You Won +${lastOutcome.myResult.payout.toFixed(2)} BDT!`
                : lang === 'bn'
                ? `ফলাফল: ${lastOutcome.number} (${
                    lastOutcome.size === 'big' ? 'বড়' : 'ছোট'
                  }) — আবার চেষ্টা করুন`
                : `Result: ${lastOutcome.number} (${lastOutcome.size}) — Try again`}
            </span>
          </div>
        </div>
      )}

      {/* Recent Rounds History */}
      <div className="rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200/70 grid grid-cols-4 text-[11px] font-bold text-slate-500">
          <span>{lang === 'bn' ? 'পিরিয়ড' : 'Period'}</span>
          <span className="text-center">{lang === 'bn' ? 'নাম্বার' : 'Num'}</span>
          <span className="text-center">{lang === 'bn' ? 'সাইজ' : 'Size'}</span>
          <span className="text-right">{lang === 'bn' ? 'কালার' : 'Color'}</span>
        </div>
        <div className="divide-y divide-slate-100 bg-white">
          {history.slice(0, 5).map((row) => (
            <div
              key={row.periodId}
              className="px-3.5 py-2 grid grid-cols-4 items-center text-xs"
            >
              <span className="font-mono-num text-slate-600">#{row.periodId.slice(-4)}</span>
              <span className="text-center font-mono-num font-extrabold text-slate-900">
                {row.number}
              </span>
              <span className="text-center text-slate-600">
                {row.size === 'big'
                  ? lang === 'bn'
                    ? 'বড়'
                    : 'Big'
                  : lang === 'bn'
                  ? 'ছোট'
                  : 'Small'}
              </span>
              <span className="flex items-center justify-end gap-1">
                {row.colors.map((c) => (
                  <span
                    key={c}
                    className={`w-3 h-3 rounded-full ${
                      c === 'green'
                        ? 'bg-emerald-500'
                        : c === 'violet'
                        ? 'bg-purple-500'
                        : 'bg-rose-500'
                    }`}
                  />
                ))}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
