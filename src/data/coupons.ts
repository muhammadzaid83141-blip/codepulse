import type { Coupon, CouponCategory, PaymentInstrument } from '../types/coupon';

export const CATEGORIES: Array<'All' | CouponCategory> = [
  'All',
  'Shopping',
  'Food',
  'Quick Commerce',
  'Travel',
  'Fashion',
  'Tech & SaaS',
  'Entertainment',
  'Gaming',
];

export const PAYMENT_INSTRUMENTS: PaymentInstrument[] = [
  {
    id: 'HDFC Credit',
    label: 'HDFC Credit',
    shortLabel: 'HDFC CC',
    kind: 'card',
    issuer: 'HDFC Bank',
    accent: '#2563EB',
    typicalPerk: 'Filter offers requiring HDFC Credit Card',
  },
  {
    id: 'ICICI Credit',
    label: 'ICICI Credit',
    shortLabel: 'ICICI CC',
    kind: 'card',
    issuer: 'ICICI Bank',
    accent: '#EA580C',
    typicalPerk: 'Filter offers requiring ICICI Credit Card',
  },
  {
    id: 'SBI Credit',
    label: 'SBI Credit',
    shortLabel: 'SBI CC',
    kind: 'card',
    issuer: 'SBI Card',
    accent: '#0284C7',
    typicalPerk: 'Filter offers requiring SBI Credit Card',
  },
  {
    id: 'Axis Credit',
    label: 'Axis Credit',
    shortLabel: 'Axis CC',
    kind: 'card',
    issuer: 'Axis Bank',
    accent: '#BE123C',
    typicalPerk: 'Filter offers requiring Axis Credit Card',
  },
  {
    id: 'Kotak Debit',
    label: 'Kotak Debit',
    shortLabel: 'Kotak DC',
    kind: 'card',
    issuer: 'Kotak Mahindra Bank',
    accent: '#DC2626',
    typicalPerk: 'Filter offers requiring Kotak Debit/Card',
  },
  {
    id: 'OneCard',
    label: 'OneCard',
    shortLabel: 'OneCard',
    kind: 'card',
    issuer: 'FPL / Metal',
    accent: '#52525B',
    typicalPerk: 'Filter offers requiring OneCard',
  },
  {
    id: 'PhonePe',
    label: 'PhonePe',
    shortLabel: 'PhonePe',
    kind: 'upi',
    issuer: 'UPI',
    accent: '#4F46E5',
    typicalPerk: 'Filter offers requiring PhonePe UPI',
  },
  {
    id: 'Google Pay',
    label: 'Google Pay',
    shortLabel: 'GPay',
    kind: 'upi',
    issuer: 'UPI',
    accent: '#059669',
    typicalPerk: 'Filter offers requiring Google Pay UPI',
  },
  {
    id: 'Paytm UPI',
    label: 'Paytm UPI',
    shortLabel: 'Paytm',
    kind: 'upi',
    issuer: 'UPI',
    accent: '#0EA5E9',
    typicalPerk: 'Filter offers requiring Paytm UPI',
  },
  {
    id: 'Amazon Pay Balance',
    label: 'Amazon Pay Balance',
    shortLabel: 'Amazon Pay',
    kind: 'upi',
    issuer: 'Wallet',
    accent: '#D97706',
    typicalPerk: 'Filter offers requiring Amazon Pay Balance',
  },
  {
    id: 'CRED Pay',
    label: 'CRED Pay',
    shortLabel: 'CRED',
    kind: 'upi',
    issuer: 'UPI / Pay',
    accent: '#3F3F46',
    typicalPerk: 'Filter offers requiring CRED Pay',
  },
];

export const DEFAULT_WALLET_IDS = ['HDFC Credit', 'PhonePe', 'Google Pay'] as const;

export interface PlatformDirectoryEntry {
  platform: string;
  domain: string;
  brandInitials: string;
  brandColor: string;
  category: CouponCategory;
  aliases: string[];
}

/**
 * Pure merchant directory metadata (name, domain, category, brand badge).
 * Contains NO coupon codes, NO discount claims, and NO fake cashback rates.
 */
export const PLATFORM_DIRECTORY: PlatformDirectoryEntry[] = [
  { platform: 'Amazon India', domain: 'amazon.in', brandInitials: 'AZ', brandColor: '#F59E0B', category: 'Shopping', aliases: ['amazon', 'amzn', 'amazon.in'] },
  { platform: 'Flipkart', domain: 'flipkart.com', brandInitials: 'FK', brandColor: '#2563EB', category: 'Shopping', aliases: ['flipkart', 'fkrt', 'flipkart.com'] },
  { platform: 'Swiggy', domain: 'swiggy.com', brandInitials: 'SW', brandColor: '#F97316', category: 'Food', aliases: ['swiggy', 'instamart', 'swiggy.com'] },
  { platform: 'Zomato', domain: 'zomato.com', brandInitials: 'ZM', brandColor: '#EF4444', category: 'Food', aliases: ['zomato', 'zomato.com'] },
  { platform: 'Myntra', domain: 'myntra.com', brandInitials: 'MY', brandColor: '#EC4899', category: 'Fashion', aliases: ['myntra', 'myntra.com'] },
  { platform: 'Zepto', domain: 'zeptonow.com', brandInitials: 'ZP', brandColor: '#0D9488', category: 'Quick Commerce', aliases: ['zepto', 'zeptonow', 'zeptonow.com'] },
  { platform: 'Blinkit', domain: 'blinkit.com', brandInitials: 'BK', brandColor: '#EAB308', category: 'Quick Commerce', aliases: ['blinkit', 'grofers', 'blinkit.com'] },
  { platform: 'MakeMyTrip', domain: 'makemytrip.com', brandInitials: 'MT', brandColor: '#DC2626', category: 'Travel', aliases: ['makemytrip', 'mmt', 'makemytrip.com'] },
  { platform: 'BookMyShow', domain: 'bookmyshow.com', brandInitials: 'BM', brandColor: '#E11D48', category: 'Entertainment', aliases: ['bookmyshow', 'bms', 'bookmyshow.com'] },
  { platform: 'Ajio', domain: 'ajio.com', brandInitials: 'AJ', brandColor: '#1E293B', category: 'Fashion', aliases: ['ajio', 'ajio.com'] },
  { platform: 'Nykaa', domain: 'nykaa.com', brandInitials: 'NY', brandColor: '#DB2777', category: 'Fashion', aliases: ['nykaa', 'nykaafashion', 'nykaa.com'] },
  { platform: 'Uber', domain: 'uber.com', brandInitials: 'UB', brandColor: '#18181B', category: 'Travel', aliases: ['uber', 'm.uber.com', 'uber.com'] },
  { platform: 'Steam', domain: 'steampowered.com', brandInitials: 'ST', brandColor: '#0F172A', category: 'Gaming', aliases: ['steam', 'steampowered', 'store.steampowered.com'] },
  { platform: 'Notion', domain: 'notion.so', brandInitials: 'NT', brandColor: '#27272A', category: 'Tech & SaaS', aliases: ['notion', 'notion.so', 'notion.site'] },
  { platform: 'Adobe', domain: 'adobe.com', brandInitials: 'AD', brandColor: '#B91C1C', category: 'Tech & SaaS', aliases: ['adobe', 'creativecloud', 'adobe.com'] },
  { platform: 'Spotify India', domain: 'spotify.com', brandInitials: 'SP', brandColor: '#16A34A', category: 'Entertainment', aliases: ['spotify', 'open.spotify.com', 'spotify.com'] },
  { platform: 'BigBasket', domain: 'bigbasket.com', brandInitials: 'BB', brandColor: '#65A30D', category: 'Quick Commerce', aliases: ['bigbasket', 'bbnow', 'bigbasket.com'] },
  { platform: 'District', domain: 'district.in', brandInitials: 'DT', brandColor: '#7C3AED', category: 'Entertainment', aliases: ['district', 'district.in', 'zomatodistrict'] },
  { platform: 'Meesho', domain: 'meesho.com', brandInitials: 'MS', brandColor: '#C026D3', category: 'Shopping', aliases: ['meesho', 'meesho.com'] },
  { platform: 'Croma', domain: 'croma.com', brandInitials: 'CR', brandColor: '#0F766E', category: 'Shopping', aliases: ['croma', 'croma.com'] },
  { platform: 'Tata CLiQ', domain: 'tatacliq.com', brandInitials: 'TC', brandColor: '#9F1239', category: 'Fashion', aliases: ['tatacliq', 'cliq', 'tatacliq.com'] },
  { platform: 'Cleartrip', domain: 'cleartrip.com', brandInitials: 'CT', brandColor: '#EA580C', category: 'Travel', aliases: ['cleartrip', 'cleartrip.com'] },
  { platform: 'Goibibo', domain: 'goibibo.com', brandInitials: 'GI', brandColor: '#2563EB', category: 'Travel', aliases: ['goibibo', 'goibibo.com'] },
  { platform: 'Rapido', domain: 'rapido.bike', brandInitials: 'RP', brandColor: '#CA8A04', category: 'Travel', aliases: ['rapido', 'rapido.bike'] },
  { platform: "Domino's India", domain: 'dominos.co.in', brandInitials: 'DM', brandColor: '#0284C7', category: 'Food', aliases: ['dominos', 'domino', 'dominos.co.in'] },
  { platform: 'KFC India', domain: 'online.kfc.co.in', brandInitials: 'KF', brandColor: '#DC2626', category: 'Food', aliases: ['kfc', 'kfc.co.in', 'online.kfc.co.in'] },
  { platform: 'Lenskart', domain: 'lenskart.com', brandInitials: 'LK', brandColor: '#0E7490', category: 'Fashion', aliases: ['lenskart', 'lenskart.com'] },
  { platform: 'JioMart', domain: 'jiomart.com', brandInitials: 'JM', brandColor: '#1D4ED8', category: 'Quick Commerce', aliases: ['jiomart', 'jiomart.com'] },
  { platform: 'Canva', domain: 'canva.com', brandInitials: 'CV', brandColor: '#0891B2', category: 'Tech & SaaS', aliases: ['canva', 'canva.com'] },
  { platform: 'JioHotstar', domain: 'hotstar.com', brandInitials: 'JH', brandColor: '#0369A1', category: 'Entertainment', aliases: ['jiohotstar', 'hotstar', 'hotstar.com'] },
  { platform: 'PhonePe', domain: 'phonepe.com', brandInitials: 'PP', brandColor: '#5B21B6', category: 'Shopping', aliases: ['phonepe', 'phonepe.com'] },
  { platform: 'CRED', domain: 'cred.club', brandInitials: 'CD', brandColor: '#18181B', category: 'Shopping', aliases: ['cred', 'cred.club'] },
  { platform: 'Cult.fit', domain: 'cult.fit', brandInitials: 'CF', brandColor: '#111827', category: 'Entertainment', aliases: ['cultfit', 'cult.fit', 'curefit'] },
  { platform: 'Urban Company', domain: 'urbancompany.com', brandInitials: 'UC', brandColor: '#0F172A', category: 'Shopping', aliases: ['urbancompany', 'urbanclap', 'urbancompany.com'] },
  { platform: 'FirstCry', domain: 'firstcry.com', brandInitials: 'FC', brandColor: '#F59E0B', category: 'Fashion', aliases: ['firstcry', 'firstcry.com'] },
  { platform: 'Purplle', domain: 'purplle.com', brandInitials: 'PR', brandColor: '#BE185D', category: 'Fashion', aliases: ['purplle', 'purplle.com'] },
  { platform: 'PharmEasy', domain: 'pharmeasy.in', brandInitials: 'PE', brandColor: '#0D9488', category: 'Quick Commerce', aliases: ['pharmeasy', 'pharmeasy.in'] },
  { platform: 'Tata 1mg', domain: '1mg.com', brandInitials: '1M', brandColor: '#E11D48', category: 'Quick Commerce', aliases: ['1mg', 'tata1mg', '1mg.com'] },
  { platform: 'SonyLIV', domain: 'sonyliv.com', brandInitials: 'SL', brandColor: '#1D4ED8', category: 'Entertainment', aliases: ['sonyliv', 'sonyliv.com'] },
  { platform: 'ZEE5', domain: 'zee5.com', brandInitials: 'Z5', brandColor: '#4338CA', category: 'Entertainment', aliases: ['zee5', 'zee5.com'] },
  { platform: 'redBus', domain: 'redbus.in', brandInitials: 'RB', brandColor: '#DC2626', category: 'Travel', aliases: ['redbus', 'redbus.in'] },
  { platform: 'ixigo', domain: 'ixigo.com', brandInitials: 'IX', brandColor: '#EA580C', category: 'Travel', aliases: ['ixigo', 'ixigo.com'] },
  { platform: 'EaseMyTrip', domain: 'easemytrip.com', brandInitials: 'ET', brandColor: '#2563EB', category: 'Travel', aliases: ['easemytrip', 'emt', 'easemytrip.com'] },
  { platform: 'Ferns N Petals', domain: 'fnp.com', brandInitials: 'FP', brandColor: '#65A30D', category: 'Shopping', aliases: ['fnp', 'ferns n petals', 'fernsnpetals', 'fnp.com'] },
  { platform: 'IGP', domain: 'igp.com', brandInitials: 'IG', brandColor: '#DC2626', category: 'Shopping', aliases: ['igp', 'indiangiftsportal', 'igp.com'] },
  { platform: 'AbhiBus', domain: 'abhibus.com', brandInitials: 'AB', brandColor: '#DC2626', category: 'Travel', aliases: ['abhibus', 'abhi bus', 'abhibus.com'] },
  { platform: 'Yatra', domain: 'yatra.com', brandInitials: 'YT', brandColor: '#E11D48', category: 'Travel', aliases: ['yatra', 'yatra.com'] },
];

export const OFFICIAL_OFFER_URLS: Record<string, string> = {
  'amazon.in': 'https://www.amazon.in/coupons',
  'flipkart.com': 'https://www.flipkart.com/offers-store',
  'swiggy.com': 'https://www.swiggy.com/',
  'zomato.com': 'https://www.zomato.com/',
  'myntra.com': 'https://www.myntra.com/myntra-coupons',
  'zeptonow.com': 'https://www.zeptonow.com/',
  'blinkit.com': 'https://blinkit.com/',
  'makemytrip.com': 'https://www.makemytrip.com/flights/domestic-flight-offer.html',
  'bookmyshow.com': 'https://in.bookmyshow.com/offers',
  'ajio.com': 'https://www.ajio.com/',
  'nykaa.com': 'https://www.nykaa.com/coupons-offers',
  'uber.com': 'https://www.uber.com/in/en/',
  'steampowered.com': 'https://store.steampowered.com/specials/',
  'notion.so': 'https://www.notion.com/pricing',
  'adobe.com': 'https://www.adobe.com/in/creativecloud/plans.html',
  'spotify.com': 'https://www.spotify.com/in-en/premium/',
  'bigbasket.com': 'https://www.bigbasket.com/',
  'district.in': 'https://www.district.in/',
  'meesho.com': 'https://www.meesho.com/',
  'croma.com': 'https://www.croma.com/',
  'tatacliq.com': 'https://www.tatacliq.com/',
  'cleartrip.com': 'https://www.cleartrip.com/offers/india',
  'goibibo.com': 'https://www.goibibo.com/offers/',
  'rapido.bike': 'https://www.rapido.bike/',
  'dominos.co.in': 'https://www.dominos.co.in/great-deals/online-pizza-coupons',
  'online.kfc.co.in': 'https://online.kfc.co.in/menu/deals',
  'lenskart.com': 'https://www.lenskart.com/',
  'jiomart.com': 'https://www.jiomart.com/',
  'canva.com': 'https://www.canva.com/pricing/',
  'hotstar.com': 'https://www.hotstar.com/',
  'phonepe.com': 'https://www.phonepe.com/',
  'cred.club': 'https://cred.club/',
  'cult.fit': 'https://www.cult.fit/',
  'urbancompany.com': 'https://www.urbancompany.com/',
  'firstcry.com': 'https://www.firstcry.com/offers/the-big-sale',
  'purplle.com': 'https://www.purplle.com/',
  'pharmeasy.in': 'https://pharmeasy.in/offers',
  '1mg.com': 'https://www.1mg.com/offers',
  'sonyliv.com': 'https://www.sonyliv.com/',
  'zee5.com': 'https://www.zee5.com/',
  'redbus.in': 'https://www.redbus.in/offers',
  'ixigo.com': 'https://www.ixigo.com/offers',
  'easemytrip.com': 'https://www.easemytrip.com/offers/',
  'fnp.com': 'https://www.fnp.com/offers/coupons-and-deals',
  'igp.com': 'https://www.igp.com/offers-coupons-deals',
  'abhibus.com': 'https://www.abhibus.com/bus-offers',
  'yatra.com': 'https://www.yatra.com/offer/dom/listing/domestic-flight-deals',
};

/**
 * Intentionally EMPTY.
 * All offers must come from authorized affiliate network APIs (Cuelinks / Admitad)
 * or explicit admin manual additions with source + expiry + terms.
 * Zero fake, invented, placeholder, or competitor-copied coupon codes.
 */
export const SEED_COUPONS: Coupon[] = [];
