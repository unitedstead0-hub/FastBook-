import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import type {
  ChatMessage,
  JobTask,
  LeaderboardEntry,
  NotificationItem,
  PackagePlan,
  ReferralMember,
  SocialPost,
  TransactionItem,
  UserProfile,
  VideoTask,
  WalletKey,
} from './src/types.ts';

interface StoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
}

interface UserWorkspaceData {
  referrals: ReferralMember[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  transactions: TransactionItem[];
}

interface StoreSchema {
  users: Record<string, StoredUser>;
  workspaces: Record<string, UserWorkspaceData>;
  posts: SocialPost[];
  packages: PackagePlan[];
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'reebook-store.json');
const SESSION_COOKIE_NAME = 'reebook_sid';

// Read signing key from env or generate an ephemeral runtime secret (never hardcode literals)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DEFAULT_TASKS: JobTask[] = [
  {
    id: 'task-free-1',
    titleBn: 'বিজ্ঞাপন ভিজিট ও রিভিউ',
    titleEn: 'Ad Visit & Quick Review',
    descBn: 'পার্টনার ওয়েবসাইট ১৫ সেকেন্ড ভিজিট করে কনফার্ম করুন।',
    descEn: 'Visit the partner page for 15 seconds and confirm.',
    category: 'free',
    walletKey: 'freeJobIncome',
    reward: 5.5,
    durationSec: 5,
  },
  {
    id: 'task-free-2',
    titleBn: 'ডেইলি চেক-ইন ও কনটেন্ট শেয়ার',
    titleEn: 'Daily Check-in & Content Share',
    descBn: 'দৈনিক সক্রিয়তা নিশ্চিত করে ইনস্ট্যান্ট বোনাস সংগ্রহ করুন।',
    descEn: 'Confirm daily check-in and claim your instant bonus.',
    category: 'free',
    walletKey: 'freeJobIncome',
    reward: 8.25,
    durationSec: 4,
  },
  {
    id: 'task-free-3',
    titleBn: 'সার্ভে এবং প্রোডাক্ট রেটিং',
    titleEn: 'Survey & Product Rating',
    descBn: 'নতুন অ্যাপ ফিচার সম্পর্কে আপনার মতামত দিন।',
    descEn: 'Rate the latest app experience in one quick step.',
    category: 'free',
    walletKey: 'freeJobIncome',
    reward: 12.0,
    durationSec: 6,
  },
  {
    id: 'task-special-1',
    titleBn: 'স্পেশাল ব্র্যান্ড প্রমোশন',
    titleEn: 'Special Brand Promotion',
    descBn: 'মনিটাইজড অ্যাকাউন্টের জন্য স্পেশাল ক্যাম্পেইন টাস্ক।',
    descEn: 'Special brand campaign task for active accounts.',
    category: 'special',
    walletKey: 'specialJob',
    reward: 25.0,
    durationSec: 6,
  },
  {
    id: 'task-premium-1',
    titleBn: 'প্রিমিয়াম প্যাকেজ টাস্ক',
    titleEn: 'Premium Package Task',
    descBn: 'দৈনিক ৫০ টাকা থেকে ১২৫০ টাকা আয়ের প্রিমিয়াম টাস্ক।',
    descEn: 'High-yield task for active daily income package holders.',
    category: 'premium',
    walletKey: 'premiumJob',
    reward: 55.0,
    durationSec: 8,
    requiresPackage: true,
  },
  {
    id: 'task-meta-1',
    titleBn: 'মেটা সোশ্যাল এনগেজমেন্ট',
    titleEn: 'Meta Social Engagement',
    descBn: 'সোশ্যাল মিডিয়া পেজ ভিজিট ও ফিডব্যাক টাস্ক।',
    descEn: 'Social media page engagement and verification task.',
    category: 'meta',
    walletKey: 'metaIncome',
    reward: 18.0,
    durationSec: 5,
  },
];

const DEFAULT_VIDEOS: VideoTask[] = [
  {
    id: 'vid-1',
    titleBn: 'কিভাবে FastBook থেকে প্রতিদিন ৫০০৳ আয় করবেন',
    titleEn: 'How to Earn 500 BDT Daily on FastBook',
    channelBn: 'FastBook অফিসিয়াল গাইড',
    channelEn: 'FastBook Official Guide',
    duration: '03:20',
    reward: 6.5,
    views: '14.2K',
    accentColor: '#0D6753',
  },
  {
    id: 'vid-2',
    titleBn: 'পার্টনার প্রোগ্রাম ও রেফারেল বোনাস টিউটোরিয়াল',
    titleEn: 'Partner Program & Referral Bonus Guide',
    channelBn: 'FastBook টিম',
    channelEn: 'FastBook Team',
    duration: '04:15',
    reward: 8.0,
    views: '9.8K',
    accentColor: '#1877F2',
  },
  {
    id: 'vid-3',
    titleBn: 'অ্যাকাউন্ট মনিটাইজেশন এবং মাসিক স্যালারি নিয়ম',
    titleEn: 'Account Monetization & Monthly Salary Rules',
    channelBn: 'FastBook একাডেমি',
    channelEn: 'FastBook Academy',
    duration: '02:45',
    reward: 5.0,
    views: '21.5K',
    accentColor: '#D97706',
  },
];

const DEFAULT_PACKAGES: PackagePlan[] = [
  {
    id: 'pkg-200',
    nameBn: 'প্যাকেজ ১ (২০০ ৳)',
    nameEn: 'Package 1 (200 BDT)',
    price: 200,
    dailyMin: 50,
    dailyMax: 50,
    validityDays: 30,
    dailyTasks: 5,
    badgeBn: 'স্টার্টার',
    badgeEn: 'Starter',
  },
  {
    id: 'pkg-500',
    nameBn: 'প্যাকেজ ২ (৫০০ ৳)',
    nameEn: 'Package 2 (500 BDT)',
    price: 500,
    dailyMin: 100,
    dailyMax: 100,
    validityDays: 45,
    dailyTasks: 8,
    badgeBn: 'জনপ্রিয়',
    badgeEn: 'Popular',
  },
  {
    id: 'pkg-1000',
    nameBn: 'প্যাকেজ ৩ (১০০০ ৳)',
    nameEn: 'Package 3 (1000 BDT)',
    price: 1000,
    dailyMin: 250,
    dailyMax: 250,
    validityDays: 60,
    dailyTasks: 12,
    badgeBn: 'বেস্ট ভ্যালু',
    badgeEn: 'Best Value',
  },
  {
    id: 'pkg-2000',
    nameBn: 'প্যাকেজ ৪ (২০০০ ৳)',
    nameEn: 'Package 4 (2000 BDT)',
    price: 2000,
    dailyMin: 500,
    dailyMax: 500,
    validityDays: 90,
    dailyTasks: 18,
    badgeBn: 'প্রো প্যাক',
    badgeEn: 'Pro Pack',
  },
  {
    id: 'pkg-5000',
    nameBn: 'প্যাকেজ ৫ (৫০০০ ৳)',
    nameEn: 'Package 5 (5000 BDT)',
    price: 5000,
    dailyMin: 1250,
    dailyMax: 1250,
    validityDays: 180,
    dailyTasks: 25,
    badgeBn: 'সর্বোচ্চ আয়',
    badgeEn: 'VIP Max',
  },
];

const BASE_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, name: 'তানভীর আহমেদ', level: 'LV-14', referrals: 128, totalEarned: 28450 },
  { rank: 2, name: 'নুসরাত জাহান', level: 'LV-12', referrals: 94, totalEarned: 19320 },
  { rank: 3, name: 'রাফিউজ্জামান সাকিব', level: 'LV-11', referrals: 71, totalEarned: 14800 },
  { rank: 4, name: 'মেহেদী হাসান', level: 'LV-10', referrals: 42, totalEarned: 8650 },
  { rank: 5, name: 'সুমাইয়া আক্তার', level: 'LV-09', referrals: 35, totalEarned: 6420 },
];

const DEFAULT_POSTS: SocialPost[] = [
  {
    id: 'post-seed-1',
    authorId: 'support',
    authorName: 'FastBook Official',
    authorLevel: 'ADMIN',
    text: 'স্বাগতম FastBook মেটা ফিডে! এখানে লোগো বা ছবি পোস্ট করুন এবং অন্যদের পোস্টে Love ❣️ রিয়াকশন দিয়ে প্রতিটি লাভ রিয়াকশনে ০.২০ ৳ আয় করুন।',
    imageUrl: '/assets/aistudio/Screenshot_20261214-012937_fa3579d0.png',
    lovedBy: [],
    comments: [
      {
        id: 'cmt-seed-1',
        authorId: 'community-1',
        authorName: 'তানভীর আহমেদ',
        text: 'খুবই সুন্দর ফিচার! লাভ রিয়াকশন দিয়ে সাথে সাথে ০.২০৳ পেলাম ❣️',
        createdAt: '2026-12-13T10:00:00.000Z',
      },
    ],
    shareCount: 14,
    createdAt: '2026-12-13T09:30:00.000Z',
  },
  {
    id: 'post-seed-2',
    authorId: 'community-2',
    authorName: 'নুসরাত জাহান',
    authorLevel: 'LV-12',
    text: 'আজকের ডেইলি ইনকাম প্যাকেজ ও WinGo 30s থেকে দারুণ বোনাস পেলাম! সবাই FastBook-এ অ্যাক্টিভ থাকুন।',
    lovedBy: [],
    comments: [],
    shareCount: 8,
    createdAt: '2026-12-13T08:45:00.000Z',
  },
];

function ensureStoreLoaded(): StoreSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial: StoreSchema = { users: {}, workspaces: {}, posts: [...DEFAULT_POSTS], packages: [...DEFAULT_PACKAGES] };
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    const rawPosts = Array.isArray(parsed.posts) && parsed.posts.length > 0 ? parsed.posts : [...DEFAULT_POSTS];
    const existingPosts = rawPosts.map((p) => ({
      ...p,
      lovedBy: Array.isArray(p.lovedBy) ? p.lovedBy : (Array.isArray((p as any).likedBy) ? (p as any).likedBy : []),
      comments: Array.isArray(p.comments) ? p.comments : [],
      shareCount: typeof p.shareCount === 'number' ? p.shareCount : 0,
    }));
    const pkgs = Array.isArray(parsed.packages) && parsed.packages.length > 0 ? parsed.packages : [...DEFAULT_PACKAGES];
    return {
      users: parsed.users ?? {},
      workspaces: parsed.workspaces ?? {},
      posts: existingPosts,
      packages: pkgs,
    };
  } catch {
    return { users: {}, workspaces: {}, posts: [...DEFAULT_POSTS], packages: [...DEFAULT_PACKAGES] };
  }
}

let store: StoreSchema = ensureStoreLoaded();

function persistStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, storedBuf);
}

function signToken(userId: string, expMs: number): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: expMs }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { uid: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      exp?: number;
    };
    if (!decoded.uid || !decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    return { uid: decoded.uid, exp: decoded.exp };
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      out[key] = decodeURIComponent(val);
    }
  }
  return out;
}

function setSessionCookie(res: Response, token: string, rememberMe: boolean): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Secure',
    'SameSite=None',
    'Partitioned',
  ];
  if (rememberMe) {
    parts.push(`Max-Age=${30 * 24 * 60 * 60}`);
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function sanitizeUser(user: StoredUser): UserProfile {
  const { passwordHash: _ph, passwordSalt: _ps, ...publicProfile } = user;
  return publicProfile;
}

function generateReferralCode(name: string): string {
  const prefix = name
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'R');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `RB-${prefix}${suffix}`;
}

function createInitialWorkspace(user: StoredUser, isDemoSeed = false): UserWorkspaceData {
  const nowIso = new Date().toISOString();
  if (isDemoSeed) {
    return {
      referrals: [
        { id: 'ref-1', name: 'আরিফুল ইসলাম', level: 'LV-08', joinedAt: '2026-12-08', status: 'active', commissionEarned: 120 },
        { id: 'ref-2', name: 'ফারজানা মিম', level: 'LV-06', joinedAt: '2026-12-10', status: 'active', commissionEarned: 85 },
        { id: 'ref-3', name: 'সাব্বির হোসেন', level: 'LV-04', joinedAt: '2026-12-12', status: 'active', commissionEarned: 50 },
        { id: 'ref-4', name: 'তাসনিম তাবাসসুম', level: 'LV-02', joinedAt: '2026-12-13', status: 'pending', commissionEarned: 0 },
      ],
      messages: [
        {
          id: 'msg-1',
          senderId: 'support',
          senderName: 'FastBook সাপোর্ট',
          isSupport: true,
          text: 'স্বাগতম! আপনার FastBook অ্যাকাউন্ট মনিটাইজেশন চালু রয়েছে। যেকোনো সহায়তার জন্য এখানে মেসেজ করুন।',
          timestamp: nowIso,
        },
        {
          id: 'msg-2',
          senderId: 'community-1',
          senderName: 'তানভীর আহমেদ',
          isSupport: false,
          text: 'আজকের Free Job এবং ডেইলি প্যাকেজ টাস্ক সম্পন্ন করে ৬৯.৮৫৳ বোনাস পেয়েছি!',
          timestamp: nowIso,
        },
      ],
      notifications: [
        {
          id: 'notif-1',
          titleBn: 'অ্যাকাউন্ট মনিটাইজেশন সচল',
          titleEn: 'Account Monetization Active',
          bodyBn: 'আপনার অ্যাকাউন্ট LV-10 এ উন্নীত হয়েছে এবং মনিটাইজেশন চালু আছে।',
          bodyEn: 'Your account reached LV-10 and monetization is enabled.',
          type: 'system',
          read: false,
          createdAt: nowIso,
        },
        {
          id: 'notif-2',
          titleBn: 'স্যালারি ব্যালেন্স আপডেট',
          titleEn: 'Salary Balance Updated',
          bodyBn: 'আপনার মাসিক স্যালারি ওয়ালেটে ২৫.০০ ৳ যোগ করা হয়েছে।',
          bodyEn: '25.00 BDT has been added to your Salary Balance.',
          type: 'earning',
          read: false,
          createdAt: nowIso,
        },
      ],
      transactions: [
        {
          id: 'tx-1',
          type: 'deposit',
          titleBn: 'ওয়েলকাম ওয়ালেট ব্যালেন্স',
          titleEn: 'Welcome Wallet Balance',
          amount: 200,
          walletKey: 'freeJobWallet',
          method: 'System',
          status: 'completed',
          createdAt: nowIso,
        },
        {
          id: 'tx-2',
          type: 'earning',
          titleBn: 'Free Job টাস্ক ইনকাম',
          titleEn: 'Free Job Task Earnings',
          amount: 69.85,
          walletKey: 'freeJobIncome',
          status: 'completed',
          createdAt: nowIso,
        },
        {
          id: 'tx-3',
          type: 'gift',
          titleBn: 'মাসিক স্যালারি বোনাস',
          titleEn: 'Monthly Salary Bonus',
          amount: 25,
          walletKey: 'salaryBalance',
          status: 'completed',
          createdAt: nowIso,
        },
      ],
    };
  }

  return {
    referrals: [],
    messages: [
      {
        id: `msg-${crypto.randomUUID()}`,
        senderId: 'support',
        senderName: 'FastBook সাপোর্ট',
        isSupport: true,
        text: `স্বাগতম ${user.fullName}! আপনার FastBook অ্যাকাউন্ট তৈরি হয়েছে। ডিপোজিট করে পছন্দের দৈনিক ইনকাম প্যাকেজ কিনলে প্রতিদিন নির্ধারিত ইনকাম যুক্ত হবে।`,
        timestamp: nowIso,
      },
    ],
    notifications: [
      {
        id: `notif-${crypto.randomUUID()}`,
        titleBn: 'স্বাগতম FastBook-এ!',
        titleEn: 'Welcome to FastBook!',
        bodyBn: 'অ্যাকাউন্ট তৈরি সফল হয়েছে। প্যাকেজ চালু করে প্রতিদিন ইনকাম শুরু করুন।',
        bodyEn: 'Account created successfully. Activate a package to start earning daily.',
        type: 'system',
        read: false,
        createdAt: nowIso,
      },
    ],
    transactions: [],
  };
}

function syncDailyPackageEarnings(user: StoredUser): boolean {
  if (!user.activePackageId || !user.monetizationEnabled) return false;
  const pkg = DEFAULT_PACKAGES.find((p) => p.id === user.activePackageId);
  if (!pkg) return false;

  const todayStr = new Date().toISOString().slice(0, 10);
  const anchorStr = user.lastPackageClaimDate || user.packageActivatedAt;
  if (!anchorStr || anchorStr >= todayStr) return false;

  const anchorMs = Date.parse(`${anchorStr}T00:00:00Z`);
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  if (!Number.isFinite(anchorMs) || !Number.isFinite(todayMs)) return false;

  const daysElapsed = Math.min(
    pkg.validityDays,
    Math.floor((todayMs - anchorMs) / (24 * 60 * 60 * 1000))
  );
  if (daysElapsed <= 0) return false;

  const totalCredit = roundMoney(pkg.dailyMin * daysElapsed);
  user.lastPackageClaimDate = todayStr;
  user.wallets.premiumJob = roundMoney(user.wallets.premiumJob + totalCredit);

  const ws = store.workspaces[user.id];
  if (ws) {
    ws.transactions.unshift({
      id: `tx-${crypto.randomUUID()}`,
      type: 'earning',
      titleBn: `দৈনিক প্যাকেজ ইনকাম (${pkg.nameBn} × ${daysElapsed} দিন)`,
      titleEn: `Daily Package Income (${pkg.nameEn} × ${daysElapsed}d)`,
      amount: totalCredit,
      walletKey: 'premiumJob',
      status: 'completed',
      createdAt: new Date().toISOString(),
    });
    ws.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      titleBn: `দৈনিক প্যাকেজ ইনকাম +${totalCredit} ৳`,
      titleEn: `Daily Package Income +${totalCredit} BDT`,
      bodyBn: `${pkg.nameBn} থেকে ${daysElapsed} দিনের মোট ${totalCredit} ৳ Premium Job-এ যোগ হয়েছে।`,
      bodyEn: `${daysElapsed} day(s) income (${totalCredit} BDT) from ${pkg.nameEn} added to Premium Job.`,
      type: 'earning',
      read: false,
      createdAt: new Date().toISOString(),
    });
  }
  return true;
}

function getAuthenticatedUser(req: Request): StoredUser | null {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;
  const verified = verifyToken(rawToken);
  if (!verified) return null;
  return store.users[verified.uid] ?? null;
}

function verifySameOriginOrHeader(req: Request, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }
  const hasCustomHeader = req.get('X-Requested-With') === 'XMLHttpRequest';
  const origin = req.get('Origin');
  const host = req.get('X-Forwarded-Host') || req.get('Host');

  if (hasCustomHeader) {
    next();
    return;
  }
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
    } catch {
      // Invalid Origin header
    }
  }
  res.status(403).json({ error: 'Invalid request origin' });
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'অনুগ্রহ করে লগ ইন করুন' });
    return;
  }
  (req as Request & { currentUser: StoredUser }).currentUser = user;
  next();
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function isValidWalletKey(key: unknown): key is WalletKey {
  return (
    key === 'freeJobWallet' ||
    key === 'freeJobIncome' ||
    key === 'specialJob' ||
    key === 'premiumJob' ||
    key === 'metaIncome' ||
    key === 'salaryBalance'
  );
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));
  app.use('/api', verifySameOriginOrHeader);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ user: null });
      return;
    }
    if (syncDailyPackageEarnings(user)) {
      persistStore();
    }
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/register', (req, res) => {
    const {
      referralCode,
      fullName,
      countryCode,
      phone,
      email,
      password,
      confirmPassword,
      agreedToTerms,
    } = req.body as Record<string, unknown>;

    if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 80) {
      res.status(400).json({ error: 'সঠিক পুরো নাম লিখুন' });
      return;
    }
    if (typeof phone !== 'string' || !/^[0-9]{6,15}$/.test(phone.trim())) {
      res.status(400).json({ error: 'সঠিক ফোন নম্বর লিখুন' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'সঠিক ইমেইল অ্যাড্রেস লিখুন' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'পাসওয়ার্ড এবং নিশ্চিত পাসওয়ার্ড মেলেনি' });
      return;
    }
    if (agreedToTerms !== true) {
      res.status(400).json({ error: 'শর্তাবলী ও গোপনীয়তা নীতিতে সম্মত হতে হবে' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = Object.values(store.users).find((u) => u.email.toLowerCase() === normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট রয়েছে' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    const id = `usr-${crypto.randomUUID()}`;
    const refInput = typeof referralCode === 'string' ? referralCode.trim().toUpperCase() : '';
    const codeStr = typeof countryCode === 'string' && countryCode.startsWith('+') ? countryCode : '+880';

    const newUser: StoredUser = {
      id,
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      countryCode: codeStr,
      referralCode: generateReferralCode(fullName.trim()),
      referredBy: refInput || undefined,
      level: 'LV-01',
      totalReferrals: 0,
      accountStatus: 'active',
      validity: 'lifetime',
      monetizationEnabled: true,
      activePackageId: null,
      packageActivatedAt: null,
      lastPackageClaimDate: null,
      weeklyGiftClaimedAt: null,
      wallets: {
        freeJobWallet: 0.0,
        freeJobIncome: 0.0,
        specialJob: 0.0,
        premiumJob: 0.0,
        metaIncome: 0.0,
        salaryBalance: 0.0,
      },
      completedTaskIds: [],
      watchedVideoIds: [],
      createdAt: new Date().toISOString(),
      passwordSalt: salt,
      passwordHash: hash,
    };

    store.users[id] = newUser;
    store.workspaces[id] = createInitialWorkspace(newUser, false);

    // Register referral as pending until package is purchased
    if (refInput) {
      const referrer = Object.values(store.users).find((u) => u.referralCode.toUpperCase() === refInput);
      if (referrer) {
        const refWorkspace = store.workspaces[referrer.id];
        if (refWorkspace) {
          refWorkspace.referrals.unshift({
            id: `ref-${crypto.randomUUID()}`,
            name: newUser.fullName,
            level: newUser.level,
            joinedAt: new Date().toISOString().slice(0, 10),
            status: 'pending',
            commissionEarned: 0,
          });
          refWorkspace.notifications.unshift({
            id: `notif-${crypto.randomUUID()}`,
            titleBn: 'নতুন রেফারেল যুক্ত হয়েছে (পেন্ডিং)',
            titleEn: 'New Referral Joined (Pending)',
            bodyBn: `${newUser.fullName} আপনার কোডে যুক্ত হয়েছেন। প্যাকেজ কিনলে রেফারেল বোনাস ও ১ রেফার কমপ্লিট হবে।`,
            bodyEn: `${newUser.fullName} joined with your code. Referral bonus will complete upon package purchase.`,
            type: 'referral',
            read: false,
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    persistStore();
    const token = signToken(newUser.id, Date.now() + 30 * 24 * 60 * 60 * 1000);
    setSessionCookie(res, token, true);
    res.status(201).json({ user: sanitizeUser(newUser) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password, rememberMe } = req.body as Record<string, unknown>;
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'ইমেইল এবং পাসওয়ার্ড দিন' });
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    const user = Object.values(store.users).find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়' });
      return;
    }

    if (syncDailyPackageEarnings(user)) {
      persistStore();
    }

    const remember = rememberMe === true;
    const ttl = remember ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
    const token = signToken(user.id, Date.now() + ttl);
    setSessionCookie(res, token, remember);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/demo', (_req, res) => {
    const demoId = 'demo-member-fastbook';
    let demoUser = store.users[demoId];
    if (!demoUser) {
      const salt = crypto.randomBytes(16).toString('hex');
      const ephemeralPass = crypto.randomBytes(24).toString('hex');
      demoUser = {
        id: demoId,
        fullName: 'মেহেদী হাসান',
        email: 'member@fastbook.app',
        phone: '1712345678',
        countryCode: '+880',
        referralCode: 'RB-MH1042',
        level: 'LV-10',
        totalReferrals: 42,
        accountStatus: 'active',
        validity: 'lifetime',
        monetizationEnabled: true,
        activePackageId: null,
        weeklyGiftClaimedAt: null,
        wallets: {
          freeJobWallet: 200.0,
          freeJobIncome: 69.85,
          specialJob: 0.0,
          premiumJob: 0.0,
          metaIncome: 0.0,
          salaryBalance: 25.0,
        },
        completedTaskIds: [],
        watchedVideoIds: [],
        createdAt: new Date().toISOString(),
        isDemo: true,
        passwordSalt: salt,
        passwordHash: hashPassword(ephemeralPass, salt),
      };
      store.users[demoId] = demoUser;
      store.workspaces[demoId] = createInitialWorkspace(demoUser, true);
      persistStore();
    }

    const token = signToken(demoUser.id, Date.now() + 24 * 60 * 60 * 1000);
    setSessionCookie(res, token, true);
    res.json({ user: sanitizeUser(demoUser) });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const { email } = req.body as Record<string, unknown>;
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'সঠিক ইমেইল অ্যাড্রেস লিখুন' });
      return;
    }
    res.json({
      ok: true,
      messageBn: 'আপনার ইমেইলে পাসওয়ার্ড রিসেট নির্দেশনা পাঠানো হয়েছে।',
      messageEn: 'Password reset instructions have been sent to your email.',
    });
  });

  app.get('/api/dashboard/data', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    if (!store.workspaces[user.id]) {
      store.workspaces[user.id] = createInitialWorkspace(user, Boolean(user.isDemo));
      persistStore();
    }
    const ws = store.workspaces[user.id];
    const totalEarned = roundMoney(
      user.wallets.freeJobIncome +
        user.wallets.specialJob +
        user.wallets.premiumJob +
        user.wallets.metaIncome +
        user.wallets.salaryBalance
    );

    const leaderboard: LeaderboardEntry[] = BASE_LEADERBOARD.map((entry) =>
      entry.name === user.fullName
        ? { ...entry, level: user.level, referrals: user.totalReferrals, totalEarned: Math.max(entry.totalEarned, totalEarned) }
        : entry
    );

    res.json({
      tasks: DEFAULT_TASKS,
      videos: DEFAULT_VIDEOS,
      packages: DEFAULT_PACKAGES,
      referrals: ws.referrals,
      messages: ws.messages,
      notifications: ws.notifications,
      transactions: ws.transactions,
      leaderboard,
      posts: store.posts,
    });
  });

  app.post('/api/user/monetization', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const { enabled } = req.body as Record<string, unknown>;
    user.monetizationEnabled = typeof enabled === 'boolean' ? enabled : !user.monetizationEnabled;
    const ws = store.workspaces[user.id];
    if (ws) {
      ws.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        titleBn: user.monetizationEnabled ? 'মনিটাইজেশন চালু করা হয়েছে' : 'মনিটাইজেশন বিরতি',
        titleEn: user.monetizationEnabled ? 'Monetization Enabled' : 'Monetization Paused',
        bodyBn: user.monetizationEnabled
          ? 'এখন থেকে সকল টাস্ক এবং ভিডিও ইনকাম আপনার ওয়ালেটে যুক্ত হবে।'
          : 'মনিটাইজেশন সাময়িকভাবে বন্ধ রাখা হয়েছে।',
        bodyEn: user.monetizationEnabled
          ? 'All tasks and video rewards will now credit directly to your wallets.'
          : 'Account monetization has been paused.',
        type: 'system',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }
    persistStore();
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/user/avatar', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const { avatarUrl } = req.body as Record<string, unknown>;
    if (typeof avatarUrl !== 'string' || avatarUrl.trim().length === 0) {
      res.status(400).json({ error: 'সঠিক প্রোফাইল ছবি দিন' });
      return;
    }
    const trimmed = avatarUrl.trim();
    if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) || trimmed.length > 400_000) {
      res.status(400).json({ error: 'ছবির সাইজ খুব বড় (সর্বোচ্চ ৩০০ KB) অথবা ফরম্যাট সঠিক নয়' });
      return;
    }
    user.avatarUrl = trimmed;
    persistStore();
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/packages/activate', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const { packageId } = req.body as Record<string, unknown>;
    const pkg = DEFAULT_PACKAGES.find((p) => p.id === packageId);
    if (!pkg) {
      res.status(404).json({ error: 'প্যাকেজ পাওয়া যায়নি' });
      return;
    }
    if (user.wallets.freeJobWallet < pkg.price) {
      res.status(400).json({ error: 'শুধুমাত্র ডিপোজিট ব্যালেন্স (Free Job Wallet) দিয়ে প্যাকেজ কিনতে হবে। পর্যাপ্ত ডিপোজিট ব্যালেন্স নেই। অনুগ্রহ করে ডিপোজিট করুন।' });
      return;
    }

    user.wallets.freeJobWallet = roundMoney(user.wallets.freeJobWallet - pkg.price);
    user.activePackageId = pkg.id;
    user.packageActivatedAt = new Date().toISOString().slice(0, 10);
    user.lastPackageClaimDate = null;
    user.level =
      pkg.price >= 5000
        ? 'LV-14'
        : pkg.price >= 2000
        ? 'LV-12'
        : pkg.price >= 1000
        ? 'LV-11'
        : user.level;

    const ws = store.workspaces[user.id];
    if (ws) {
      ws.transactions.unshift({
        id: `tx-${crypto.randomUUID()}`,
        type: 'package',
        titleBn: `${pkg.nameBn} অ্যাক্টিভেশন`,
        titleEn: `${pkg.nameEn} Activation`,
        amount: -pkg.price,
        walletKey: 'freeJobWallet',
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
      ws.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        titleBn: `${pkg.nameBn} চালু হয়েছে!`,
        titleEn: `${pkg.nameEn} Activated!`,
        bodyBn: `এখন থেকে প্রতিদিন ${pkg.dailyMin} ৳ করে দৈনিক ইনকাম সংগ্রহ করতে পারবেন।`,
        bodyEn: `You can now claim ${pkg.dailyMin} BDT daily package income.`,
        type: 'system',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    // Complete referral bonus on package purchase if referred
    if (!user.referralRewarded && user.referredBy) {
      const referrer = Object.values(store.users).find((u) => u.referralCode.toUpperCase() === user.referredBy!.toUpperCase());
      if (referrer) {
        referrer.totalReferrals += 1;
        const refBonus = 50.0;
        referrer.wallets.metaIncome = roundMoney(referrer.wallets.metaIncome + refBonus);
        user.referralRewarded = true;

        const refWorkspace = store.workspaces[referrer.id];
        if (refWorkspace) {
          const existingRef = refWorkspace.referrals.find((r) => r.name === user.fullName);
          if (existingRef) {
            existingRef.status = 'active';
            existingRef.commissionEarned = refBonus;
          } else {
            refWorkspace.referrals.unshift({
              id: `ref-${crypto.randomUUID()}`,
              name: user.fullName,
              level: user.level,
              joinedAt: new Date().toISOString().slice(0, 10),
              status: 'active',
              commissionEarned: refBonus,
            });
          }

          refWorkspace.transactions.unshift({
            id: `tx-${crypto.randomUUID()}`,
            type: 'earning',
            titleBn: `রেফারেল কমিশন (${user.fullName} প্যাকেজ ক্রয়)`,
            titleEn: `Referral Commission (${user.fullName} Package Purchase)`,
            amount: refBonus,
            walletKey: 'metaIncome',
            status: 'completed',
            createdAt: new Date().toISOString(),
          });

          refWorkspace.notifications.unshift({
            id: `notif-${crypto.randomUUID()}`,
            titleBn: 'রেফারেল বোনাস সম্পন্ন!',
            titleEn: 'Referral Bonus Completed!',
            bodyBn: `${user.fullName} প্যাকেজ কেনায় আপনার ১ রেফারেল বোনাস সফল হয়েছে (+৫০.০০ ৳)।`,
            bodyEn: `${user.fullName} purchased a package. Referral bonus completed (+50.00 BDT).`,
            type: 'referral',
            read: false,
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    persistStore();
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/packages/claim-daily', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    if (!user.monetizationEnabled) {
      res.status(400).json({ error: 'ইনকাম সংগ্রহ করতে প্রথমে অ্যাকাউন্ট মনিটাইজেশন চালু করুন' });
      return;
    }
    const pkg = DEFAULT_PACKAGES.find((p) => p.id === user.activePackageId);
    if (!pkg) {
      res.status(400).json({ error: 'কোনো সক্রিয় ডেইলি ইনকাম প্যাকেজ নেই' });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (user.lastPackageClaimDate === today) {
      res.status(400).json({ error: 'আজকের দৈনিক প্যাকেজ ইনকাম ইতিমধ্যে সংগ্রহ করা হয়েছে' });
      return;
    }

    const reward = pkg.dailyMin;
    user.lastPackageClaimDate = today;
    user.wallets.premiumJob = roundMoney(user.wallets.premiumJob + reward);

    const ws = store.workspaces[user.id];
    if (ws) {
      ws.transactions.unshift({
        id: `tx-${crypto.randomUUID()}`,
        type: 'earning',
        titleBn: `দৈনিক প্যাকেজ ইনকাম (${pkg.nameBn})`,
        titleEn: `Daily Package Income (${pkg.nameEn})`,
        amount: reward,
        walletKey: 'premiumJob',
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
      ws.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        titleBn: `দৈনিক ইনকাম +${reward} ৳ যুক্ত হয়েছে`,
        titleEn: `Daily Income +${reward} BDT Credited`,
        bodyBn: `${pkg.nameBn} থেকে আজকের ${reward} ৳ Premium Job ওয়ালেটে যোগ হয়েছে।`,
        bodyEn: `Today's ${reward} BDT from ${pkg.nameEn} has been added to Premium Job.`,
        type: 'earning',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }
    persistStore();
    res.json({ user: sanitizeUser(user), reward });
  });

  app.post('/api/tasks/complete', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const { taskId, kind } = req.body as Record<string, unknown>;

    if (!user.monetizationEnabled) {
      res.status(400).json({ error: 'ইনকাম করতে প্রথমে অ্যাকাউন্ট মনিটাইজেশন চালু করুন' });
      return;
    }

    if (kind === 'video') {
      const video = DEFAULT_VIDEOS.find((v) => v.id === taskId);
      if (!video) {
        res.status(404).json({ error: 'ভিডিও পাওয়া যায়নি' });
        return;
      }
      if (user.watchedVideoIds.includes(video.id)) {
        res.status(400).json({ error: 'এই ভিডিওর বোনাস ইতিমধ্যে সংগ্রহ করা হয়েছে' });
        return;
      }
      user.watchedVideoIds.push(video.id);
      user.wallets.freeJobIncome = roundMoney(user.wallets.freeJobIncome + video.reward);

      const ws = store.workspaces[user.id];
      if (ws) {
        ws.transactions.unshift({
          id: `tx-${crypto.randomUUID()}`,
          type: 'earning',
          titleBn: `ভিডিও ওয়াচ: ${video.titleBn}`,
          titleEn: `Video Watch: ${video.titleEn}`,
          amount: video.reward,
          walletKey: 'freeJobIncome',
          status: 'completed',
          createdAt: new Date().toISOString(),
        });
      }
      persistStore();
      res.json({ user: sanitizeUser(user), reward: video.reward });
      return;
    }

    const task = DEFAULT_TASKS.find((t) => t.id === taskId);
    if (!task) {
      res.status(404).json({ error: 'টাস্ক পাওয়া যায়নি' });
      return;
    }
    if (task.requiresPackage && !user.activePackageId) {
      res.status(400).json({ error: 'এই প্রিমিয়াম টাস্কের জন্য ডেইলি ইনকাম প্যাকেজ অ্যাক্টিভ করুন' });
      return;
    }
    if (user.completedTaskIds.includes(task.id)) {
      res.status(400).json({ error: 'আজকের এই টাস্কটি ইতিমধ্যে সম্পন্ন হয়েছে' });
      return;
    }

    user.completedTaskIds.push(task.id);
    user.wallets[task.walletKey] = roundMoney(user.wallets[task.walletKey] + task.reward);

    const ws = store.workspaces[user.id];
    if (ws) {
      ws.transactions.unshift({
        id: `tx-${crypto.randomUUID()}`,
        type: 'earning',
        titleBn: task.titleBn,
        titleEn: task.titleEn,
        amount: task.reward,
        walletKey: task.walletKey,
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
    }
    persistStore();
    res.json({ user: sanitizeUser(user), reward: task.reward });
  });

  app.post('/api/games/play', requireAuth, (_req, res) => {
    res.status(410).json({ error: 'লাকি ডাইস গেমটি বন্ধ করা হয়েছে। অনুগ্রহ করে WinGo 30s খেলুন।' });
  });

  app.post('/api/games/wingo', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const { betType, betValue, stake, periodId } = req.body as Record<string, unknown>;

    const validStake = Number(stake);
    if (!Number.isFinite(validStake) || validStake < 10 || validStake > 500) {
      res.status(400).json({ error: '১০ থেকে ৫০০ টাকার মধ্যে এন্ট্রি পরিমাণ দিন' });
      return;
    }

    if (user.wallets.freeJobWallet < validStake) {
      res.status(400).json({ error: 'WinGo খেলার জন্য Free Job ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই' });
      return;
    }

    const isColor =
      betType === 'color' &&
      (betValue === 'green' || betValue === 'violet' || betValue === 'red');
    const isSize = betType === 'size' && (betValue === 'big' || betValue === 'small');
    const numVal = Number(betValue);
    const isNumber =
      betType === 'number' && Number.isInteger(numVal) && numVal >= 0 && numVal <= 9;

    if (!isColor && !isSize && !isNumber) {
      res.status(400).json({ error: 'সঠিক কালার, নাম্বার অথবা Big/Small নির্বাচন করুন' });
      return;
    }

    user.wallets.freeJobWallet = roundMoney(user.wallets.freeJobWallet - validStake);

    const winningNumber = crypto.randomInt(0, 10);
    const colors: Array<'green' | 'violet' | 'red'> =
      winningNumber === 0
        ? ['red', 'violet']
        : winningNumber === 5
        ? ['green', 'violet']
        : winningNumber % 2 === 1
        ? ['green']
        : ['red'];
    const size: 'big' | 'small' = winningNumber >= 5 ? 'big' : 'small';

    let multiplier = 0;
    if (isColor) {
      if (betValue === 'green' && colors.includes('green')) {
        multiplier = winningNumber === 5 ? 1.45 : 1.95;
      } else if (betValue === 'red' && colors.includes('red')) {
        multiplier = winningNumber === 0 ? 1.45 : 1.95;
      } else if (betValue === 'violet' && colors.includes('violet')) {
        multiplier = 4.5;
      }
    } else if (isSize && betValue === size) {
      multiplier = 1.95;
    } else if (isNumber && numVal === winningNumber) {
      multiplier = 9.0;
    }

    const won = multiplier > 0;
    const payout = won ? roundMoney(validStake * multiplier) : 0;

    if (won) {
      user.wallets.freeJobIncome = roundMoney(user.wallets.freeJobIncome + payout);
    }

    const cleanPeriod =
      typeof periodId === 'string' && periodId.length > 0
        ? periodId.slice(0, 24)
        : String(Math.floor(Date.now() / 30000));

    const ws = store.workspaces[user.id];
    if (ws) {
      ws.transactions.unshift({
        id: `tx-${crypto.randomUUID()}`,
        type: 'game',
        titleBn: `WinGo 30s #${cleanPeriod.slice(-4)} (${won ? 'জয়' : 'পরাজয়'})`,
        titleEn: `WinGo 30s #${cleanPeriod.slice(-4)} (${won ? 'Win' : 'Loss'})`,
        amount: won ? payout : -validStake,
        walletKey: won ? 'freeJobIncome' : 'freeJobWallet',
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
    }

    persistStore();
    res.json({
      user: sanitizeUser(user),
      periodId: cleanPeriod,
      winningNumber,
      colors,
      size,
      won,
      payout,
      stake: validStake,
    });
  });

  app.post('/api/wallet/deposit', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const { amount, method, trxId, senderNumber } = req.body as Record<string, unknown>;
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount < 50 || numAmount > 50000) {
      res.status(400).json({ error: '৫০ থেকে ৫০,০০০ টাকার মধ্যে পরিমাণ দিন' });
      return;
    }
    if (typeof trxId !== 'string' || trxId.trim().length < 4) {
      res.status(400).json({ error: 'সঠিক ট্রানজেকশন আইডি (TrxID) দিন' });
      return;
    }

    const cleanMethod = typeof method === 'string' ? method : 'bKash';
    const cleanSender = typeof senderNumber === 'string' && senderNumber.trim() ? senderNumber.trim() : '';
    user.wallets.freeJobWallet = roundMoney(user.wallets.freeJobWallet + numAmount);

    const ws = store.workspaces[user.id];
    if (ws) {
      const senderSuffix = cleanSender ? ` - ${cleanSender}` : '';
      ws.transactions.unshift({
        id: `tx-${crypto.randomUUID()}`,
        type: 'deposit',
        titleBn: `${cleanMethod} ডিপোজিট (${trxId.trim().toUpperCase()}${senderSuffix})`,
        titleEn: `${cleanMethod} Deposit (${trxId.trim().toUpperCase()}${senderSuffix})`,
        amount: numAmount,
        walletKey: 'freeJobWallet',
        method: cleanMethod,
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
      ws.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        titleBn: 'ডিপোজিট সফল হয়েছে',
        titleEn: 'Deposit Successful',
        bodyBn: `আপনার Free Job ওয়ালেটে ${numAmount.toFixed(2)} ৳ যোগ হয়েছে।`,
        bodyEn: `${numAmount.toFixed(2)} BDT added to your Free Job Wallet.`,
        type: 'earning',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }
    persistStore();
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/wallet/withdraw', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const { amount, walletKey, method, accountNumber } = req.body as Record<string, unknown>;
    const numAmount = Number(amount);

    if (!isValidWalletKey(walletKey) || walletKey === 'freeJobWallet') {
      res.status(400).json({ error: 'উত্তোলনের জন্য ইনকাম ওয়ালেট নির্বাচন করুন' });
      return;
    }
    const minWd = walletKey === 'premiumJob' ? 50 : 500;
    if (!Number.isFinite(numAmount) || numAmount < minWd) {
      res.status(400).json({
        error:
          walletKey === 'premiumJob'
            ? 'প্রিমিয়াম জব ওয়ালেটে সর্বনিম্ন উত্তোলনের পরিমাণ ৫০.০০ ৳'
            : 'সর্বনিম্ন উত্তোলনের পরিমাণ ৫০০.০০ ৳',
      });
      return;
    }
    if (typeof accountNumber !== 'string' || !/^[0-9+]{8,16}$/.test(accountNumber.trim())) {
      res.status(400).json({ error: 'সঠিক মোবাইল ব্যাংকিং নম্বর দিন' });
      return;
    }
    if (user.wallets[walletKey] < numAmount) {
      res.status(400).json({ error: 'নির্বাচিত ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই' });
      return;
    }

    const cleanMethod = typeof method === 'string' ? method : 'bKash';
    user.wallets[walletKey] = roundMoney(user.wallets[walletKey] - numAmount);

    const ws = store.workspaces[user.id];
    if (ws) {
      ws.transactions.unshift({
        id: `tx-${crypto.randomUUID()}`,
        type: 'withdraw',
        titleBn: `${cleanMethod} উত্তোলন (${accountNumber.trim()})`,
        titleEn: `${cleanMethod} Withdraw (${accountNumber.trim()})`,
        amount: -numAmount,
        walletKey,
        method: cleanMethod,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      ws.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        titleBn: 'উত্তোলন রিকোয়েস্ট গৃহীত',
        titleEn: 'Withdrawal Requested',
        bodyBn: `${cleanMethod} নম্বরে ${numAmount.toFixed(2)} ৳ প্রসেসিংয়ে রয়েছে।`,
        bodyEn: `${numAmount.toFixed(2)} BDT via ${cleanMethod} is being processed.`,
        type: 'system',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }
    persistStore();
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/gifts/claim', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    if (user.weeklyGiftClaimedAt) {
      res.status(400).json({ error: 'এই সপ্তাহের গিফট ইতিমধ্যে সংগ্রহ করা হয়েছে' });
      return;
    }
    const giftAmount = 15.0;
    user.weeklyGiftClaimedAt = new Date().toISOString();
    user.wallets.salaryBalance = roundMoney(user.wallets.salaryBalance + giftAmount);

    const ws = store.workspaces[user.id];
    if (ws) {
      ws.transactions.unshift({
        id: `tx-${crypto.randomUUID()}`,
        type: 'gift',
        titleBn: 'সাপ্তাহিক গিফট বোনাস',
        titleEn: 'Weekly Gift Bonus',
        amount: giftAmount,
        walletKey: 'salaryBalance',
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
    }
    persistStore();
    res.json({ user: sanitizeUser(user), giftAmount });
  });

  app.post('/api/chat/send', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const { text } = req.body as Record<string, unknown>;
    if (typeof text !== 'string' || text.trim().length < 1 || text.trim().length > 500) {
      res.status(400).json({ error: 'মেসেজ লিখুন (সর্বোচ্চ ৫০০ অক্ষর)' });
      return;
    }
    const ws = store.workspaces[user.id];
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }
    const msg: ChatMessage = {
      id: `msg-${crypto.randomUUID()}`,
      senderId: user.id,
      senderName: user.fullName,
      isSupport: false,
      text: text.trim(),
      timestamp: new Date().toISOString(),
    };
    ws.messages.push(msg);

    const reply: ChatMessage = {
      id: `msg-${crypto.randomUUID()}`,
      senderId: 'support',
      senderName: 'FastBook সাপোর্ট',
      isSupport: true,
      text: 'ধন্যবাদ! আপনার বার্তাটি FastBook সাপোর্ট টিম পেয়েছে। ড্যাশবোর্ড থেকে ডেইলি টাস্ক ও প্যাকেজ চালু রাখলে প্রতিদিন নিয়মিত আয় পাবেন।',
      timestamp: new Date().toISOString(),
    };
    ws.messages.push(reply);
    persistStore();
    res.json({ messages: ws.messages });
  });

  app.post('/api/notifications/read', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const ws = store.workspaces[user.id];
    if (ws) {
      ws.notifications = ws.notifications.map((n) => ({ ...n, read: true }));
      persistStore();
    }
    res.json({ ok: true });
  });

  app.post('/api/posts', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const { text, imageUrl } = req.body as Record<string, unknown>;
    const cleanText = typeof text === 'string' ? text.trim() : '';

    let cleanImage: string | undefined;
    if (typeof imageUrl === 'string' && imageUrl.trim().length > 0) {
      const trimmedImg = imageUrl.trim();
      const isSafeDataImage = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmedImg);
      if (!isSafeDataImage || trimmedImg.length > 420_000) {
        res.status(400).json({ error: 'সঠিক JPG/PNG/WebP ছবি আপলোড করুন (সর্বোচ্চ ৩০০ KB)' });
        return;
      }
      cleanImage = trimmedImg;
    }

    if (cleanText.length < 1 && !cleanImage) {
      res.status(400).json({ error: 'পোস্টের লেখা অথবা ছবি/লোগো যোগ করুন' });
      return;
    }
    if (cleanText.length > 500) {
      res.status(400).json({ error: 'পোস্টের লেখা সর্বোচ্চ ৫০০ অক্ষরের মধ্যে রাখুন' });
      return;
    }

    const newPost: SocialPost = {
      id: `post-${crypto.randomUUID()}`,
      authorId: user.id,
      authorName: user.fullName,
      authorLevel: user.level,
      authorAvatarUrl: user.avatarUrl,
      text: cleanText,
      imageUrl: cleanImage,
      lovedBy: [],
      comments: [],
      shareCount: 0,
      createdAt: new Date().toISOString(),
    };

    store.posts.unshift(newPost);
    if (store.posts.length > 60) {
      store.posts = store.posts.slice(0, 60);
    }
    persistStore();
    res.status(201).json({ post: newPost, posts: store.posts });
  });

  app.post('/api/posts/:id/love', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const post = store.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'পোস্ট পাওয়া যায়নি' });
      return;
    }
    if (post.authorId === user.id) {
      res.status(400).json({ error: 'নিজের পোস্টে লাভ রিয়াকশন দিয়ে বোনাস নেওয়া যাবে না' });
      return;
    }
    if (post.lovedBy.includes(user.id)) {
      res.status(400).json({ error: 'এই পোস্টে ইতিমধ্যে লাভ রিয়াকশন দিয়েছেন' });
      return;
    }

    const LOVE_REWARD = 0.20;
    post.lovedBy.push(user.id);
    user.wallets.metaIncome = roundMoney(user.wallets.metaIncome + LOVE_REWARD);

    const ws = store.workspaces[user.id];
    if (ws) {
      ws.transactions.unshift({
        id: `tx-${crypto.randomUUID()}`,
        type: 'earning',
        titleBn: `পোস্ট লাভ বোনাস ❣️ (${post.authorName})`,
        titleEn: `Post Love Bonus ❣️ (${post.authorName})`,
        amount: LOVE_REWARD,
        walletKey: 'metaIncome',
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
    }

    persistStore();
    res.json({
      user: sanitizeUser(user),
      post,
      reward: LOVE_REWARD,
    });
  });

  app.post('/api/posts/:id/comment', requireAuth, (req, res) => {
    const user = (req as Request & { currentUser: StoredUser }).currentUser;
    const post = store.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'পোস্ট পাওয়া যায়নি' });
      return;
    }
    const { text } = req.body as Record<string, unknown>;
    const cleanText = typeof text === 'string' ? text.trim() : '';
    if (cleanText.length < 1 || cleanText.length > 250) {
      res.status(400).json({ error: 'কমেন্ট লিখুন (সর্বোচ্চ ২৫০ অক্ষর)' });
      return;
    }

    post.comments.push({
      id: `cmt-${crypto.randomUUID()}`,
      authorId: user.id,
      authorName: user.fullName,
      authorAvatarUrl: user.avatarUrl,
      text: cleanText,
      createdAt: new Date().toISOString(),
    });

    persistStore();
    res.json({ post });
  });

  // Admin API routes
  app.get('/api/admin/users', (_req, res) => {
    const list = Object.entries(store.users).map(([uid, u]) => ({
      id: uid,
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      level: u.level,
      monetizationEnabled: u.monetizationEnabled,
      activePackageId: u.activePackageId,
      wallets: u.wallets,
    }));
    res.json({ users: list });
  });

  app.post('/api/admin/user/balance', (req, res) => {
    const { userId, walletKey, delta } = req.body as Record<string, unknown>;
    const u = store.users[String(userId)];
    if (!u) {
      res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি' });
      return;
    }
    const wKey = walletKey as WalletKey;
    const amount = Number(delta);
    if (!u.wallets[wKey] && u.wallets[wKey] !== 0) {
      res.status(400).json({ error: 'অবৈধ ওয়ালেট কী' });
      return;
    }
    u.wallets[wKey] = roundMoney(u.wallets[wKey] + amount);
    persistStore();
    res.json({ user: sanitizeUser(u) });
  });

  app.post('/api/admin/deposit/action', (req, res) => {
    const { userId, txId, action } = req.body as Record<string, unknown>;
    const ws = store.workspaces[String(userId)];
    if (!ws) {
      res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি' });
      return;
    }
    const tx = ws.transactions.find((t) => t.id === String(txId));
    if (tx) {
      tx.status = action === 'approve' ? 'completed' : 'pending';
    }
    persistStore();
    res.json({ success: true });
  });

  app.post('/api/admin/packages/create', (req, res) => {
    const { nameBn, nameEn, price, dailyMin, dailyMax, validityDays, badgeBn, badgeEn } = req.body as Record<string, unknown>;
    const newPkg: PackagePlan = {
      id: `pkg-${Date.now()}`,
      nameBn: String(nameBn || 'নতুন প্যাকেজ'),
      nameEn: String(nameEn || 'New Package'),
      price: Number(price) || 200,
      dailyMin: Number(dailyMin) || 50,
      dailyMax: Number(dailyMax) || 50,
      validityDays: Number(validityDays) || 30,
      dailyTasks: 5,
      badgeBn: String(badgeBn || 'স্পেশাল'),
      badgeEn: String(badgeEn || 'Special'),
    };
    store.packages.push(newPkg);
    persistStore();
    res.json({ package: newPkg, packages: store.packages });
  });

  app.post('/api/admin/user/monetization', (req, res) => {
    const { userId, enabled } = req.body as Record<string, unknown>;
    const u = store.users[String(userId)];
    if (!u) {
      res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি' });
      return;
    }
    u.monetizationEnabled = Boolean(enabled);
    persistStore();
    res.json({ user: sanitizeUser(u) });
  });

  app.get('/admin', (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>FastBook — Super Admin Control Panel</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&family=JetBrains+Mono:wght@600;700&display=swap" rel="stylesheet">
  <style>body { font-family: 'Hind Siliguri', sans-serif; }</style>
</head>
<body class="bg-slate-900 text-slate-100 min-h-screen flex items-center justify-center p-4">
  <div id="login-modal" class="bg-slate-800 border border-slate-700/80 p-6 sm:p-8 rounded-3xl shadow-2xl w-full max-w-sm text-center space-y-5">
    <div class="w-14 h-14 bg-amber-500/10 text-amber-500 rounded-2xl mx-auto flex items-center justify-center text-2xl font-black">
      🔐
    </div>
    <div>
      <h2 class="text-xl font-bold text-white">অ্যাডমিন প্যানেল লগইন</h2>
      <p class="text-xs text-slate-400 mt-1">পাসওয়ার্ড দিন (25664377)</p>
    </div>
    <form id="login-form" class="space-y-3.5">
      <input
        type="password"
        id="pin-input"
        required
        maxlength="12"
        placeholder="পাসওয়ার্ড দিন..."
        class="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-center text-lg font-mono tracking-widest text-white focus:outline-none focus:border-amber-500"
      />
      <button
        type="submit"
        class="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm shadow-md transition"
      >
        লগইন করুন
      </button>
    </form>
    <p id="error-msg" class="text-xs text-rose-500 font-semibold hidden">ভুল পাসওয়ার্ড! আবার চেষ্টা করুন।</p>
    <div class="pt-2 border-t border-slate-700/60">
      <a href="/" class="text-xs text-slate-400 hover:text-white font-medium">← অ্যাপে ফিরে যান</a>
    </div>
  </div>

  <div id="admin-panel" class="hidden max-w-5xl mx-auto space-y-6 w-full p-4 sm:p-8">
    <div class="flex items-center justify-between bg-slate-800/80 border border-slate-700/80 p-5 rounded-2xl shadow-xl backdrop-blur-md">
      <div>
        <span class="text-xs uppercase tracking-wider text-emerald-400 font-bold">FastBook System</span>
        <h1 class="text-2xl font-black text-white mt-0.5">👑 Super Admin Control Panel</h1>
      </div>
      <button onclick="logoutAdmin()" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md transition">
        লগআউট
      </button>
    </div>

    <!-- Stats Row -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="bg-slate-800 border border-slate-700/80 p-5 rounded-2xl shadow-lg">
        <p class="text-xs text-slate-400 font-semibold">Total Registered Users</p>
        <p id="stat-users" class="text-3xl font-black text-emerald-400 font-mono mt-1">1</p>
      </div>
      <div class="bg-slate-800 border border-slate-700/80 p-5 rounded-2xl shadow-lg">
        <p class="text-xs text-slate-400 font-semibold">Active Gateways</p>
        <p class="text-3xl font-black text-amber-400 font-mono mt-1">4 (bKash/Nagad/Rocket/USDT)</p>
      </div>
      <div class="bg-slate-800 border border-slate-700/80 p-5 rounded-2xl shadow-lg">
        <p class="text-xs text-slate-400 font-semibold">Security Pin</p>
        <p class="text-3xl font-black text-purple-400 font-mono mt-1">25664377</p>
      </div>
    </div>

    <!-- User Balance & Account Management -->
    <div class="bg-slate-800 border border-slate-700/80 p-5 rounded-2xl shadow-lg space-y-4">
      <div class="flex items-center justify-between border-b border-slate-700 pb-3">
        <h2 class="text-lg font-bold text-white">👥 User & Balance Management</h2>
        <button onclick="loadUsers()" class="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold transition">
          🔄 Refresh Users
        </button>
      </div>
      <div id="users-container" class="space-y-3">
        <p class="text-xs text-slate-400">Loading users...</p>
      </div>
    </div>

    <!-- Create Package Creator -->
    <div class="bg-slate-800 border border-slate-700/80 p-5 rounded-2xl shadow-lg space-y-4">
      <h2 class="text-lg font-bold text-white border-b border-slate-700 pb-3">📦 Create Monetization Package</h2>
      <form id="package-form" class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label class="text-slate-400 font-semibold">Package Name (BN)</label>
          <input type="text" id="pkg-nameBn" required value="প্যাকেজ নতুন (৫০০ ৳)" class="mt-1 w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        </div>
        <div>
          <label class="text-slate-400 font-semibold">Price (BDT)</label>
          <input type="number" id="pkg-price" required value="500" class="mt-1 w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono" />
        </div>
        <div>
          <label class="text-slate-400 font-semibold">Daily Income (BDT)</label>
          <input type="number" id="pkg-daily" required value="125" class="mt-1 w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono" />
        </div>
        <div>
          <label class="text-slate-400 font-semibold">Validity (Days)</label>
          <input type="number" id="pkg-days" required value="30" class="mt-1 w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono" />
        </div>
        <div>
          <label class="text-slate-400 font-semibold">Badge Title (BN)</label>
          <input type="text" id="pkg-badge" required value="ভিআইপি" class="mt-1 w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        </div>
        <div class="flex items-end">
          <button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition">
            + নতুন প্যাকেজ তৈরি করুন
          </button>
        </div>
      </form>
    </div>

    <!-- Quick Links -->
    <div class="bg-slate-800 border border-slate-700/80 p-5 rounded-2xl shadow-lg space-y-3">
      <h2 class="text-lg font-bold text-white">🔗 Quick Navigation</h2>
      <div class="flex flex-wrap gap-3">
        <a href="/" class="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold text-xs transition">
          🚀 Open Main App Home
        </a>
        <a href="/?tab=wallet" class="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold text-xs transition">
          💳 Wallet & Deposit Center
        </a>
      </div>
    </div>
  </div>

  <script>
    const CORRECT_PIN = '25664377';
    if (localStorage.getItem('fastbook_admin_auth') === 'true') {
      showPanel();
    }

    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('pin-input').value.trim();
      if (val === CORRECT_PIN) {
        localStorage.setItem('fastbook_admin_auth', 'true');
        showPanel();
      } else {
        const err = document.getElementById('error-msg');
        err.classList.remove('hidden');
        document.getElementById('pin-input').value = '';
      }
    });

    function showPanel() {
      document.getElementById('login-modal').classList.add('hidden');
      const panel = document.getElementById('admin-panel');
      panel.classList.remove('hidden');
      document.body.className = "bg-slate-900 text-slate-100 min-h-screen p-4 sm:p-8";
      loadUsers();
    }

    function logoutAdmin() {
      localStorage.removeItem('fastbook_admin_auth');
      window.location.reload();
    }

    function loadUsers() {
      fetch('/api/admin/users').then(r => r.json()).then(data => {
        const container = document.getElementById('users-container');
        if (!data.users || data.users.length === 0) {
          container.innerHTML = '<p class="text-xs text-slate-400">কোনো ইউজার পাওয়া যায়নি।</p>';
          return;
        }
        container.innerHTML = data.users.map(u => \`
          <div class="bg-slate-900/90 border border-slate-700 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p class="text-sm font-bold text-white">\${u.fullName} (\${u.phone || u.email})</p>
              <p class="text-xs text-slate-400 mt-0.5">ID: \${u.id} · Level: \${u.level} · Monetization: \${u.monetizationEnabled ? 'Active' : 'Off'}</p>
              <div class="flex flex-wrap gap-2 mt-2 font-mono text-[11px]">
                <span class="px-2 py-1 bg-slate-800 rounded text-amber-400">Deposit: ৳\${u.wallets.freeJobWallet.toFixed(2)}</span>
                <span class="px-2 py-1 bg-slate-800 rounded text-emerald-400">Free Earn: ৳\${u.wallets.freeJobIncome.toFixed(2)}</span>
                <span class="px-2 py-1 bg-slate-800 rounded text-purple-400">Partner: ৳\${u.wallets.premiumJob.toFixed(2)}</span>
              </div>
            </div>
            <div class="flex flex-wrap gap-2 shrink-0">
              <button onclick="modifyBalance('\${u.id}', 'freeJobWallet', 100)" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">
                +100 ৳ Add
              </button>
              <button onclick="modifyBalance('\${u.id}', 'freeJobWallet', -100)" class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold">
                -100 ৳ Minus
              </button>
              <button onclick="toggleMonetiz('\${u.id}', \${!u.monetizationEnabled})" class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold">
                \${u.monetizationEnabled ? 'Disable Monetization' : 'Enable Monetization'}
              </button>
            </div>
          </div>
        \`).join('');
      }).catch(() => {
        document.getElementById('users-container').innerHTML = '<p class="text-xs text-rose-400">ইউজার লোড করতে সমস্যা হয়েছে।</p>';
      });
    }

    function modifyBalance(userId, walletKey, delta) {
      fetch('/api/admin/user/balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, walletKey, delta })
      }).then(r => r.json()).then(res => {
        alert('ব্যালেন্স সফলভাবে আপডেট হয়েছে!');
        loadUsers();
      }).catch(() => alert('ব্যালেন্স আপডেট করা যায়নি'));
    }

    function toggleMonetiz(userId, enabled) {
      fetch('/api/admin/user/monetization', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, enabled })
      }).then(r => r.json()).then(() => {
        alert('মনিটাইজেশন স্ট্যাটাস আপডেট হয়েছে!');
        loadUsers();
      }).catch(() => alert('আপডেট ব্যর্থ হয়েছে'));
    }

    document.getElementById('package-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const body = {
        nameBn: document.getElementById('pkg-nameBn').value,
        nameEn: 'Custom Package',
        price: Number(document.getElementById('pkg-price').value),
        dailyMin: Number(document.getElementById('pkg-daily').value),
        dailyMax: Number(document.getElementById('pkg-daily').value),
        validityDays: Number(document.getElementById('pkg-days').value),
        badgeBn: document.getElementById('pkg-badge').value,
        badgeEn: 'VIP',
      };
      fetch('/api/admin/packages/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }).then(r => r.json()).then(() => {
        alert('নতুন প্যাকেজ সফলভাবে তৈরি হয়েছে!');
      }).catch(() => alert('প্যাকেজ তৈরি করা যায়নি'));
    });
  </script>
</body>
</html>`);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FastBook server running on http://localhost:${PORT}`);
  });
}

startServer();
