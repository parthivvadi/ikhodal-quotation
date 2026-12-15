import { LOCALE } from './i18n';
import type { Lang } from './types';

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** ₹1,85,000 — always Latin digits with Indian grouping. */
export const money = (n: number) => `₹${inr.format(Math.round(n))}`;
export const num = (n: number) => inr.format(Math.round(n));

export function uid(prefix = 'x') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function todayISO() {
  const d = new Date();
  return toISO(d);
}
export function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDays(iso: string, n: number) {
  const d = iso ? new Date(iso + 'T00:00:00') : new Date();
  d.setDate(d.getDate() + n);
  return toISO(d);
}

function parse(iso: string) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = new Date(iso + 'T00:00:00');
  return isNaN(d.getTime()) ? null : d;
}

/** 15 Dec 2026 */
export function fmtDate(iso: string, lang: Lang, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const d = parse(iso);
  if (!d) return '';
  return new Intl.DateTimeFormat(LOCALE[lang], { ...opts, numberingSystem: 'latn' }).format(d);
}

/** Saturday */
export function fmtWeekday(iso: string, lang: Lang) {
  const d = parse(iso);
  if (!d) return '';
  return new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'long' }).format(d);
}

/** Parse money/number typed by a person ("1,50,000" → 150000). */
export function parseAmount(s: string) {
  const n = Number(String(s).replace(/[^\d.]/g, ''));
  return isFinite(n) ? n : 0;
}

/** Indian 10-digit mobile, with or without +91 / 0. */
export function phoneDigits(s: string) {
  let d = (s || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d;
}
/** Empty is allowed. Indian mobiles must be 10 digits starting 6–9; '+' numbers may be international. */
export function isValidPhone(s: string) {
  const raw = (s || '').replace(/\D/g, '');
  if (!raw) return true;
  const d = phoneDigits(s);
  if (d.length === 10) return /^[6-9]/.test(d);
  return s.trim().startsWith('+') && raw.length >= 11 && raw.length <= 15;
}
/** Digits for wa.me — adds India's 91 to 10-digit numbers. */
export function waNumber(s: string) {
  const raw = (s || '').replace(/\D/g, '');
  const d = phoneDigits(s);
  if (d.length === 10) return '91' + d;
  return raw;
}

// ---------- Amount in words (Indian numbering, English) ----------
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function two(n: number) {
  return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`;
}
function three(n: number) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${ONES[h]} Hundred` : '', r ? two(r) : ''].filter(Boolean).join(' ');
}
export function inWords(amount: number) {
  let n = Math.round(Math.abs(amount));
  if (n === 0) return 'Rupees Zero Only';
  const crore = Math.floor(n / 1e7);
  n %= 1e7;
  const lakh = Math.floor(n / 1e5);
  n %= 1e5;
  const thousand = Math.floor(n / 1e3);
  n %= 1e3;
  const parts = [
    crore ? `${crore >= 100 ? three(crore) : two(crore)} Crore` : '',
    lakh ? `${two(lakh)} Lakh` : '',
    thousand ? `${two(thousand)} Thousand` : '',
    n ? three(n) : '',
  ].filter(Boolean);
  return `Rupees ${parts.join(' ')} Only`;
}

/** "https://www.instagram.com/frames_by_parthiv/?hl=en" or "@frames_by_parthiv" → "frames_by_parthiv" */
export function igHandle(s: string) {
  return (s || '')
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .split(/[/?#]/)[0];
}
