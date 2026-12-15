import type { LineItem, Quote } from './types';

export const lineTotal = (it: LineItem) => Math.max(0, it.qty) * Math.max(0, it.price);
export const sumLines = (items: LineItem[]) => items.reduce((s, it) => s + lineTotal(it), 0);

export interface Calc {
  dayTotals: number[];
  coverage: number;
  deliverables: number;
  extras: number;
  travel: number;
  subtotal: number;
  discount: number;
  taxable: number;
  gst: number;
  roundOff: number;
  total: number;
  stages: { uid: string; pct: number; amount: number }[];
  advance: number;
  scheduleSum: number;
  itemCount: number;
  /** True when the total is a typed package price. */
  isPackage: boolean;
  received: number;
  balance: number;
}

export function calculate(q: Quote): Calc {
  const p = q.pricing;
  const dayTotals = q.days.map((d) => sumLines(d.items));
  const coverage = dayTotals.reduce((a, b) => a + b, 0);
  const deliverables = sumLines(q.deliverables);
  const extras = sumLines(q.extras);
  const travel = Math.max(0, p.travel || 0);
  const isPackage = p.mode === 'package';
  // A package price is the whole amount: no discount, tax or rounding on top.
  const subtotal = isPackage ? Math.max(0, Math.round(p.packagePrice || 0)) : coverage + deliverables + extras + travel;
  const gstRate = p.gst && !isPackage ? Math.max(0, p.gstRate) / 100 : 0;

  let discount = 0;
  if (isPackage) discount = 0;
  else if (p.discountMode === 'pct') discount = (subtotal * Math.min(100, Math.max(0, p.discountValue))) / 100;
  else if (p.discountMode === 'flat') discount = Math.max(0, p.discountValue);
  else if (p.discountMode === 'final' && p.discountValue > 0) {
    // The agreed final price includes GST; work backwards to the discount.
    const taxableTarget = p.discountValue / (1 + gstRate);
    discount = subtotal - taxableTarget;
  }
  discount = Math.round(Math.min(subtotal, Math.max(0, discount)));

  const taxable = subtotal - discount;
  const gst = Math.round(taxable * gstRate);
  const raw = taxable + gst;
  let total: number;
  if (isPackage) total = subtotal;
  else if (p.discountMode === 'final' && p.discountValue > 0 && p.discountValue <= subtotal * (1 + gstRate)) total = Math.round(p.discountValue);
  else if (p.roundTo > 0) total = Math.round(raw / p.roundTo) * p.roundTo;
  else total = Math.round(raw);
  const roundOff = total - raw;

  const scheduleSum = p.schedule.reduce((s, st) => s + (st.pct || 0), 0);
  let allocated = 0;
  const stages = p.schedule.map((st, i) => {
    const isLast = i === p.schedule.length - 1;
    const amount = isLast && scheduleSum === 100 ? total - allocated : Math.round((total * (st.pct || 0)) / 100);
    allocated += amount;
    return { uid: st.uid, pct: st.pct, amount };
  });

  const received = Math.max(0, Math.round(p.received || 0));
  const itemCount =
    q.days.reduce((s, d) => s + d.items.length, 0) + q.deliverables.length + q.extras.length;

  return {
    dayTotals,
    coverage,
    deliverables,
    extras,
    travel,
    subtotal,
    discount,
    taxable,
    gst,
    roundOff,
    total,
    stages,
    advance: stages[0]?.amount ?? 0,
    scheduleSum,
    itemCount,
    isPackage,
    received,
    balance: Math.max(0, total - received),
  };
}
