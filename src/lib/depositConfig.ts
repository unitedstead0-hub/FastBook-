export interface DepositMethodConfig {
  key: 'bKash' | 'Nagad' | 'Rocket' | 'USDT';
  name: string;
  nameBn: string;
  number: string;
  rawNumber: string;
  typeBn: string;
  typeEn: string;
  brandColor: string;
  brandBg: string;
  brandText: string;
  lightBg: string;
  borderClass: string;
  activeRing: string;
  logoUrl: string;
  fallbackLogoUrl: string;
  instructionsBn: string;
  instructionsEn: string;
}

export const OFFICIAL_DEPOSIT_METHODS: DepositMethodConfig[] = [
  {
    key: 'bKash',
    name: 'bKash',
    nameBn: 'বিকাশ',
    number: '01302269074',
    rawNumber: '01302269074',
    typeBn: 'Personal',
    typeEn: 'Personal',
    brandColor: '#E2136E',
    brandBg: 'bg-[#E2136E]',
    brandText: 'text-[#E2136E]',
    lightBg: 'bg-[#FDF2F7]',
    borderClass: 'border-[#FBCFE8]',
    activeRing: 'ring-2 ring-[#E2136E] border-[#E2136E] bg-[#E2136E]',
    logoUrl: '/assets/logos/bkash_logo.png',
    fallbackLogoUrl: '/assets/aistudio/Screenshot_20261213-174101_027dd641.png',
    instructionsBn: 'আপনার bKash অ্যাপ থেকে উপরের পার্সোনাল নম্বরে "Send Money" করুন এবং TrxID দিন।',
    instructionsEn: 'Send Money from your bKash app to the personal number above and enter your TrxID.',
  },
  {
    key: 'Nagad',
    name: 'Nagad',
    nameBn: 'নগদ',
    number: '01302269074',
    rawNumber: '01302269074',
    typeBn: 'Personal',
    typeEn: 'Personal',
    brandColor: '#EA580C',
    brandBg: 'bg-[#EA580C]',
    brandText: 'text-[#EA580C]',
    lightBg: 'bg-[#FFF7ED]',
    borderClass: 'border-[#FED7AA]',
    activeRing: 'ring-2 ring-[#EA580C] border-[#EA580C] bg-[#EA580C]',
    logoUrl: '/assets/logos/nagad_logo.png',
    fallbackLogoUrl: '/assets/aistudio/Screenshot_20261213-174042_e137b913.png',
    instructionsBn: 'আপনার Nagad অ্যাপ থেকে উপরের পার্সোনাল নম্বরে "Send Money" করুন এবং TrxID দিন।',
    instructionsEn: 'Send Money from your Nagad app to the personal number above and enter your TrxID.',
  },
  {
    key: 'Rocket',
    name: 'Rocket',
    nameBn: 'রকেট',
    number: '01302269074',
    rawNumber: '01302269074',
    typeBn: 'Personal',
    typeEn: 'Personal',
    brandColor: '#8C3494',
    brandBg: 'bg-[#8B5CF6]',
    brandText: 'text-[#8B5CF6]',
    lightBg: 'bg-[#FAF5FF]',
    borderClass: 'border-[#E9D5FF]',
    activeRing: 'ring-2 ring-[#8B5CF6] border-[#8B5CF6] bg-[#8B5CF6]',
    logoUrl: '/assets/logos/rocket_logo.svg',
    fallbackLogoUrl: '/assets/logos/rocket_logo.svg',
    instructionsBn: 'আপনার Rocket অ্যাপ থেকে উপরের পার্সোনাল নম্বরে "Send Money" করুন এবং TrxID দিন।',
    instructionsEn: 'Send Money from your Rocket app to the personal number above and enter your TrxID.',
  },
  {
    key: 'USDT',
    name: 'USDT',
    nameBn: 'USDT',
    number: 'TYDzsXDv5wG79o97g41D8zD5qXbN4jL',
    rawNumber: 'TYDzsXDv5wG79o97g41D8zD5qXbN4jL',
    typeBn: 'TRC20',
    typeEn: 'TRC20',
    brandColor: '#26A17B',
    brandBg: 'bg-[#26A17B]',
    brandText: 'text-[#26A17B]',
    lightBg: 'bg-[#ECFDF5]',
    borderClass: 'border-[#A7F3D0]',
    activeRing: 'ring-2 ring-[#26A17B] border-[#26A17B] bg-[#26A17B]',
    logoUrl: '/assets/logos/usdt_logo.svg',
    fallbackLogoUrl: '/assets/logos/usdt_logo.svg',
    instructionsBn: 'আপনার Binance বা Trust Wallet থেকে TRC20 নেটওয়ার্কে USDT পাঠান এবং TxID দিন।',
    instructionsEn: 'Send USDT on TRC20 network from your Binance/Trust Wallet and submit TxID.',
  },
];

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback to document.execCommand
  }

  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    textArea.style.top = '0';
    textArea.setAttribute('readonly', '');
    document.body.appendChild(textArea);
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch {
    return false;
  }
}
