export type Lang = 'en' | 'gu' | 'hi';
export const LANGS: Lang[] = ['en', 'gu', 'hi'];

/** Text in up to three languages; English is the fallback. */
export type L10n = { en: string; gu?: string; hi?: string };

/** Per-day team & setup (priced per person / unit per day). */
export type DayCategory = 'photo' | 'video' | 'aerial' | 'live';
/** Booking-wide deliverables (priced per item). */
export type DelivCategory = 'films' | 'prints' | 'data';
export type Category = DayCategory | DelivCategory;

export const DAY_CATEGORIES: DayCategory[] = ['photo', 'video', 'aerial', 'live'];
export const DELIV_CATEGORIES: DelivCategory[] = ['films', 'prints', 'data'];

export interface RateItem {
  id: string;
  category: Category;
  name: L10n;
  price: number;
  /** Delivery time in days (deliverables only). 0 = same day. */
  delivery?: number;
  active: boolean;
}

export interface EventPreset {
  id: string;
  name: L10n;
}

export type Tier = 'silver' | 'gold' | 'royal' | 'custom';

export interface PackageTemplate {
  id: string;
  tier: Tier;
  name: L10n;
  tagline: L10n;
  eventType?: string;
  days: { presetId?: string; name?: L10n; items: { id: string; qty: number }[] }[];
  deliverables: { id: string; qty: number }[];
  /** Custom (non rate-card) items, stored as full line items. */
  customDays?: (LineItem[] | undefined)[];
  customDeliverables?: LineItem[];
}

export interface LineItem {
  uid: string;
  rateId?: string;
  category?: Category;
  name: L10n;
  qty: number;
  price: number;
  delivery?: number;
}

export type Slot = 'full' | 'morning' | 'afternoon' | 'evening' | 'night';
export const SLOTS: Slot[] = ['full', 'morning', 'afternoon', 'evening', 'night'];

export interface EventDay {
  uid: string;
  presetId?: string;
  name: L10n;
  date: string; // yyyy-mm-dd
  slot: Slot;
  venue: string;
  items: LineItem[];
}

export interface Stage {
  uid: string;
  label: L10n;
  pct: number;
}

export type DiscountMode = 'none' | 'pct' | 'flat' | 'final';
/** 'auto' = total worked out from service prices; 'package' = staff type the total by hand. */
export type PriceMode = 'auto' | 'package';

export interface Pricing {
  discountMode: DiscountMode;
  discountValue: number;
  gst: boolean;
  gstRate: number;
  travel: number;
  roundTo: number; // 0 = exact rupee
  schedule: Stage[];
  showItemPrices: boolean;
  /** Older quotations have no mode: they are 'auto'. */
  mode?: PriceMode;
  /** The typed total, used when mode is 'package'. */
  packagePrice?: number;
  /** Booking amount already received from the client. */
  received?: number;
  /** Show a "Hard disk included" tick on the quotation. */
  hardDisk?: boolean;
}

export type Status = 'draft' | 'sent' | 'confirmed' | 'declined';
export const STATUSES: Status[] = ['draft', 'sent', 'confirmed', 'declined'];

export interface Client {
  name: string;
  couple: string;
  phone: string;
  email: string;
  city: string;
  address: string;
}

export interface Quote {
  id: string;
  number: string;
  status: Status;
  createdAt: number;
  updatedAt: number;
  docLang: Lang;
  eventType: string;
  client: Client;
  packageId?: string;
  days: EventDay[];
  deliverables: LineItem[];
  extras: LineItem[];
  pricing: Pricing;
  quoteDate: string;
  validUntil: string;
  notes: string;
}

export interface Studio {
  name: string;
  owner: string;
  phone: string;
  phone2: string;
  email: string;
  address: string;
  mapLink: string;
  instagram: string;
  website: string;
  gstin: string;
  upi: string;
  bank: string;
}

export interface Settings {
  version: 1;
  /** Settings data revision, for one-time updates of untouched defaults. */
  rev?: number;
  uiLang: Lang;
  studio: Studio;
  rates: RateItem[];
  presets: EventPreset[];
  packages: PackageTemplate[];
  terms: Record<Lang, string>;
  schedule: Stage[];
  gstRate: number;
  gstDefault: boolean;
  validityDays: number;
  prefix: string;
  nextSeq: number;
}

/** Everything the quotation document needs — also what a share link carries. */
export interface DocData {
  quote: Quote;
  studio: Studio;
  terms: string;
}
