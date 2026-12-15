import { useSyncExternalStore } from 'react';
import { defaultSettings, DEFAULT_SCHEDULE, DEFAULT_TERMS, OLD_TERMS_HASH, textHash } from './defaults';
import { addDays, todayISO, uid } from './format';
import type { EventDay, EventPreset, LineItem, PackageTemplate, Quote, RateItem, Settings } from './types';

const KS = 'ikhodal.settings.v1';
const KQ = 'ikhodal.quotes.v1';

function read<T>(key: string): T | null {
  try {
    const s = localStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage full or blocked — keep working in memory */
  }
}

/** Version 2 moved to a 20 / 60 / 20 schedule with new terms: update the old defaults if they were never edited. */
function migrate(s: Partial<Settings>): Partial<Settings> {
  if ((s.rev ?? 1) >= 2) return s;
  const out = { ...s, rev: 2 };
  const pcts = s.schedule?.map((st) => st.pct).join(',');
  if (pcts === '40,40,20' && s.schedule?.[0]?.label.en === 'Booking advance') out.schedule = DEFAULT_SCHEDULE.map((st) => ({ ...st, label: { ...st.label } }));
  if (s.terms) {
    const terms = { ...s.terms };
    for (const l of ['en', 'gu', 'hi'] as const) if (terms[l] !== undefined && textHash(terms[l]) === OLD_TERMS_HASH[l]) terms[l] = DEFAULT_TERMS[l];
    out.terms = terms;
  }
  return out;
}

function hydrateSettings(raw: Partial<Settings> | null): Settings {
  const d = defaultSettings();
  if (!raw) return d;
  const s = migrate(raw);
  return {
    ...d,
    ...s,
    studio: { ...d.studio, ...(s.studio || {}) },
    terms: { ...DEFAULT_TERMS, ...(s.terms || {}) },
    rates: s.rates?.length ? s.rates : d.rates,
    presets: s.presets?.length ? s.presets : d.presets,
    packages: s.packages ?? d.packages,
    schedule: s.schedule?.length ? s.schedule : d.schedule,
  };
}

let settings: Settings = hydrateSettings(read<Settings>(KS));
let quotes: Quote[] = read<Quote[]>(KQ) ?? [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

// Keep tabs in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KS) settings = hydrateSettings(read<Settings>(KS));
    else if (e.key === KQ) quotes = read<Quote[]>(KQ) ?? [];
    else return;
    emit();
  });
}

export const useSettings = () => useSyncExternalStore(subscribe, () => settings);
export const useQuotes = () => useSyncExternalStore(subscribe, () => quotes);
export const getQuote = (id: string) => quotes.find((q) => q.id === id);

export function updateSettings(fn: (s: Settings) => Settings) {
  settings = fn(settings);
  write(KS, settings);
  emit();
}

export function saveQuote(q: Quote) {
  const next = { ...q, updatedAt: Date.now() };
  const i = quotes.findIndex((x) => x.id === q.id);
  quotes = i >= 0 ? quotes.map((x) => (x.id === q.id ? next : x)) : [next, ...quotes];
  write(KQ, quotes);
  emit();
}

export function deleteQuote(id: string) {
  quotes = quotes.filter((q) => q.id !== id);
  write(KQ, quotes);
  emit();
}

function nextNumber() {
  const s = settings;
  const n = `${s.prefix || 'Q'}-${new Date().getFullYear()}-${String(s.nextSeq).padStart(3, '0')}`;
  updateSettings((x) => ({ ...x, nextSeq: x.nextSeq + 1 }));
  return n;
}

export function blankQuote(): Quote {
  const s = settings;
  const today = todayISO();
  return {
    id: uid('q'),
    number: nextNumber(),
    status: 'draft',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    docLang: s.uiLang,
    eventType: 'wedding',
    client: { name: '', couple: '', phone: '', email: '', city: '', address: '' },
    days: [],
    deliverables: [],
    extras: [],
    pricing: {
      discountMode: 'none',
      discountValue: 0,
      gst: s.gstDefault,
      gstRate: s.gstRate,
      travel: 0,
      roundTo: 100,
      schedule: s.schedule.map((st) => ({ ...st, uid: uid('st'), label: { ...st.label } })),
      showItemPrices: true,
      mode: 'auto',
      packagePrice: 0,
      received: 0,
      hardDisk: false,
    },
    quoteDate: today,
    validUntil: addDays(today, s.validityDays),
    notes: '',
  };
}

export function createQuote(): Quote {
  const q = blankQuote();
  saveQuote(q);
  return q;
}

export function duplicateQuote(id: string): Quote | null {
  const src = getQuote(id);
  if (!src) return null;
  const today = todayISO();
  const copy: Quote = {
    ...structuredClone(src),
    id: uid('q'),
    number: nextNumber(),
    status: 'draft',
    createdAt: Date.now(),
    quoteDate: today,
    validUntil: addDays(today, settings.validityDays),
  };
  saveQuote(copy);
  return copy;
}

// ---------- building blocks ----------
export function lineFromRate(r: RateItem, qty = 1): LineItem {
  return { uid: uid('li'), rateId: r.id, category: r.category, name: { ...r.name }, qty, price: r.price, delivery: r.delivery };
}

export function dayFromPreset(p: EventPreset | undefined, name?: string): EventDay {
  return {
    uid: uid('d'),
    presetId: p?.id,
    name: p ? { ...p.name } : { en: name || 'Event' },
    date: '',
    slot: 'full',
    venue: '',
    items: [],
  };
}

/** Days + deliverables for a package, priced from the current rate card. */
export function buildFromPackage(pkg: PackageTemplate, s: Settings = settings) {
  const rate = (id: string) => s.rates.find((r) => r.id === id);
  const days: EventDay[] = pkg.days.map((d, i) => {
    const preset = d.presetId ? s.presets.find((p) => p.id === d.presetId) : undefined;
    const day = dayFromPreset(preset, d.name?.en);
    if (!preset && d.name) day.name = { ...d.name };
    day.items = d.items.flatMap((it) => {
      const r = rate(it.id);
      return r ? [lineFromRate(r, it.qty)] : [];
    });
    const custom = pkg.customDays?.[i];
    if (custom) day.items.push(...custom.map((c) => ({ ...c, uid: uid('li'), name: { ...c.name } })));
    return day;
  });
  const deliverables = pkg.deliverables.flatMap((it) => {
    const r = rate(it.id);
    return r ? [lineFromRate(r, it.qty)] : [];
  });
  if (pkg.customDeliverables) deliverables.push(...pkg.customDeliverables.map((c) => ({ ...c, uid: uid('li'), name: { ...c.name } })));
  return { days, deliverables };
}

/** Turn a quotation into a reusable package. */
export function packageFromQuote(q: Quote, name: string, tagline: string): PackageTemplate {
  return {
    id: uid('pkg'),
    tier: 'custom',
    eventType: q.eventType,
    name: { en: name },
    tagline: { en: tagline },
    days: q.days.map((d) => ({
      presetId: d.presetId,
      name: d.presetId ? undefined : { ...d.name },
      items: d.items.filter((i) => i.rateId).map((i) => ({ id: i.rateId!, qty: i.qty })),
    })),
    customDays: q.days.map((d) => d.items.filter((i) => !i.rateId)),
    deliverables: q.deliverables.filter((i) => i.rateId).map((i) => ({ id: i.rateId!, qty: i.qty })),
    customDeliverables: q.deliverables.filter((i) => !i.rateId),
  };
}

export function createSampleQuote(): Quote {
  const q = blankQuote();
  const pkg = settings.packages.find((p) => p.id === 'pkg-gold') ?? settings.packages[0];
  const base = addDays(todayISO(), 75);
  q.client = { name: 'Rahul Patel', couple: 'Rahul & Priya', phone: '98765 43210', email: '', city: 'Rajkot', address: '' };
  q.packageId = pkg?.id;
  if (pkg) {
    const built = buildFromPackage(pkg);
    q.days = built.days.map((d, i) => ({
      ...d,
      date: addDays(base, [0, 1, 2, 2][i] ?? i),
      slot: (['morning', 'evening', 'full', 'evening'] as const)[i] ?? 'full',
      venue: ['Home, Kalawad Road', 'Shree Party Plot', 'Shree Party Plot', 'The Imperial Palace'][i] ?? '',
    }));
    q.deliverables = built.deliverables;
  }
  // The same figures as the old form's sample: a ₹1,50,000 package with ₹50,000 received.
  q.pricing.mode = 'package';
  q.pricing.packagePrice = 150000;
  q.pricing.received = 50000;
  q.pricing.hardDisk = true;
  saveQuote(q);
  return q;
}

// ---------- backup ----------
export function exportBackup() {
  return JSON.stringify({ app: 'ikhodal-quotation', version: 1, exportedAt: new Date().toISOString(), settings, quotes }, null, 2);
}
export function importBackup(text: string): boolean {
  try {
    const data = JSON.parse(text);
    if (data?.app !== 'ikhodal-quotation' || !Array.isArray(data.quotes) || typeof data.settings !== 'object') return false;
    settings = hydrateSettings(data.settings);
    quotes = data.quotes;
    write(KS, settings);
    write(KQ, quotes);
    emit();
    return true;
  } catch {
    return false;
  }
}
