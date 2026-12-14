export type Language = 'bn' | 'en';

export type WalletKey =
  | 'freeJobWallet'
  | 'freeJobIncome'
  | 'specialJob'
  | 'premiumJob'
  | 'metaIncome'
  | 'salaryBalance';

export interface UserWallets {
  freeJobWallet: number;
  freeJobIncome: number;
  specialJob: number;
  premiumJob: number;
  metaIncome: number;
  salaryBalance: number;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  countryCode: string;
  referralCode: string;
  referredBy?: string;
  level: string;
  totalReferrals: number;
  accountStatus: 'active' | 'pending';
  validity: 'lifetime' | '365d';
  monetizationEnabled: boolean;
  activePackageId: string | null;
  packageActivatedAt?: string | null;
  lastPackageClaimDate?: string | null;
  weeklyGiftClaimedAt: string | null;
  wallets: UserWallets;
  completedTaskIds: string[];
  watchedVideoIds: string[];
  createdAt: string;
  isDemo?: boolean;
  referralRewarded?: boolean;
  avatarUrl?: string;
}

export interface JobTask {
  id: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  category: 'free' | 'special' | 'premium' | 'meta';
  walletKey: WalletKey;
  reward: number;
  durationSec: number;
  requiresPackage?: boolean;
}

export interface VideoTask {
  id: string;
  titleBn: string;
  titleEn: string;
  channelBn: string;
  channelEn: string;
  duration: string;
  reward: number;
  views: string;
  accentColor: string;
}

export interface PackagePlan {
  id: string;
  nameBn: string;
  nameEn: string;
  price: number;
  dailyMin: number;
  dailyMax: number;
  validityDays: number;
  dailyTasks: number;
  badgeBn: string;
  badgeEn: string;
}

export interface ReferralMember {
  id: string;
  name: string;
  level: string;
  joinedAt: string;
  status: 'active' | 'pending';
  commissionEarned: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  isSupport: boolean;
  text: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  type: 'earning' | 'referral' | 'system' | 'gift';
  read: boolean;
  createdAt: string;
}

export interface TransactionItem {
  id: string;
  type: 'earning' | 'deposit' | 'withdraw' | 'package' | 'gift' | 'game';
  titleBn: string;
  titleEn: string;
  amount: number;
  walletKey: WalletKey;
  method?: string;
  status: 'completed' | 'pending';
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  level: string;
  referrals: number;
  totalEarned: number;
}

export interface SocialComment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string;
  text: string;
  createdAt: string;
}

export interface SocialPost {
  id: string;
  authorId: string;
  authorName: string;
  authorLevel: string;
  authorAvatarUrl?: string;
  text: string;
  imageUrl?: string;
  lovedBy: string[];
  comments: SocialComment[];
  shareCount: number;
  createdAt: string;
}

export interface DashboardData {
  tasks: JobTask[];
  videos: VideoTask[];
  packages: PackagePlan[];
  referrals: ReferralMember[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  transactions: TransactionItem[];
  leaderboard: LeaderboardEntry[];
  posts: SocialPost[];
}
