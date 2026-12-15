import { Minimize2, ZoomIn } from 'lucide-react';
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { EVENT_TYPES } from '../lib/defaults';
import { fmtDate, fmtWeekday, igHandle, inWords, money, num, waNumber } from '../lib/format';
import { pick, tr, type Key } from '../lib/i18n';
import { useT } from '../components/ui';
import { calculate, lineTotal, type Calc } from '../lib/pricing';
import type { DocData, LineItem } from '../lib/types';

const MM = 96 / 25.4; // px per mm
const PAGE_W = 210;
const PAGE_H = 297;
// Keep in sync with doc.css
const HEAD_FIRST = 66;
const HEAD_NEXT = 20;
const FOOT = 17;
const PAD_Y = 8 + 6;
const GAP = 5;
const CAP_FIRST = (PAGE_H - HEAD_FIRST - FOOT - PAD_Y) * MM;
const CAP_NEXT = (PAGE_H - HEAD_NEXT - FOOT - PAD_Y) * MM;
const ROWS_PER_CHUNK = 14;

/** Short months read oddly in Gujarati/Hindi ("દિસે॰"), so use full month names there. */
const dateOpts = (lang: string): Intl.DateTimeFormatOptions => ({ day: 'numeric', month: lang === 'en' ? 'short' : 'long', year: 'numeric' });

const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`;

interface Block {
  key: string;
  node: ReactNode;
}

function paginate(keys: string[], heights: Record<string, number>): string[][] {
  const pages: string[][] = [[]];
  let used = 0;
  let cap = CAP_FIRST;
  for (const k of keys) {
    const h = (heights[k] ?? 0) + GAP * MM;
    const page = pages[pages.length - 1];
    if (page.length && used + h > cap + 1) {
      pages.push([k]);
      cap = CAP_NEXT;
      used = h;
    } else {
      page.push(k);
      used += h;
    }
  }
  return pages;
}

function chunk<T>(arr: T[], n: number): T[][] {
  if (!arr.length) return [[]];
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

// ---------- tiny inline icons (kept as SVG so they survive PDF capture) ----------
const ico = {
  phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />,
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </>
  ),
  insta: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r=".6" fill="currentColor" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
    </>
  ),
};
function Ico({ k }: { k: keyof typeof ico }) {
  return (
    <svg className="d-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ico[k]}
    </svg>
  );
}

export function QuoteDocument({ data, stackRef, fit = true }: { data: DocData; stackRef?: Ref<HTMLDivElement>; fit?: boolean }) {
  const { quote: q, studio } = data;
  const lang = q.docLang;
  const t = (k: Key, v?: Record<string, string | number>) => tr(lang, k, v);
  const calc = useMemo(() => calculate(q), [q]);
  const blocks = useMemo(() => buildBlocks(data, calc), [data, calc]);
  const blockMap = useMemo(() => Object.fromEntries(blocks.map((b) => [b.key, b.node])), [blocks]);

  const measureRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<string[][] | null>(null);
  const [fitScale, setFitScale] = useState(1);
  // On small screens the A4 page is shrunk to fit; "Zoom in" shows it at full size, scrollable sideways.
  const [zoomed, setZoomed] = useState(false);
  const canZoom = fit && fitScale < 0.75;
  const scale = zoomed && canZoom ? 1 : fitScale;
  const ui = useT();

  useLayoutEffect(() => {
    let alive = true;
    const run = () => {
      const root = measureRef.current;
      if (!alive || !root) return;
      const h: Record<string, number> = {};
      root.querySelectorAll<HTMLElement>('[data-blk]').forEach((el) => {
        h[el.dataset.blk!] = el.getBoundingClientRect().height;
      });
      const next = paginate(
        blocks.map((b) => b.key),
        h,
      );
      setPages((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    run();
    document.fonts?.ready.then(run).catch(() => {});
    const timer = window.setTimeout(run, 700);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [blocks]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !fit) return;
    const ro = new ResizeObserver(([e]) => setFitScale(Math.min(1, e.contentRect.width / (PAGE_W * MM))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  const total = pages?.length ?? 1;
  const title = q.client.couple || q.client.name;
  const eventType = pick(EVENT_TYPES.find((e) => e.id === q.eventType)?.name, lang);

  return (
    <div className="doc-root" ref={wrapRef} lang={lang}>
      <div className="doc doc-measure" ref={measureRef} aria-hidden>
        {blocks.map((b) => (
          <div key={b.key} data-blk={b.key}>
            {b.node}
          </div>
        ))}
      </div>

      {!pages ? (
        <div className="doc-loading">
          <span className="spinner" />
        </div>
      ) : (
        <>
        {canZoom && (
          <div className="doc-tools no-print">
            <button type="button" className="doc-zoom" aria-pressed={zoomed} onClick={() => setZoomed((z) => !z)}>
              {zoomed ? <Minimize2 size={16} /> : <ZoomIn size={16} />}
              {zoomed ? ui.t('pv.fit') : ui.t('pv.zoomIn')}
            </button>
          </div>
        )}
        <div className={zoomed && canZoom ? 'doc-scroll is-zoomed' : 'doc-scroll'}>
        <div className="doc-stack" ref={stackRef}>
          {pages.map((keys, i) => (
            <div className="page-frame" key={i} style={{ width: `${PAGE_W * scale}mm`, height: `${PAGE_H * scale}mm` }}>
              <div className="page-scaler" style={{ transform: `scale(${scale})` }}>
                <div className={`doc doc-page ${i === 0 ? 'is-first' : 'is-next'}`}>
                  {i === 0 ? (
                    <header className="d-head1">
                      <div className="d-head1-glow" />
                      <img className="d-logo" src={asset('brand/logo-white.png')} alt={studio.name} />
                      <div className="d-head1-meta">
                        <div className="d-eyebrow">{t('doc.quotation')}</div>
                        {title && <div className="d-title">{title}</div>}
                        <div className="d-subtitle">
                          {eventType ? `${eventType} · ` : ''}
                          {t('doc.subtitle')}
                        </div>
                        <dl className="d-metagrid">
                          <div>
                            <dt>{t('doc.no')}</dt>
                            <dd>{q.number}</dd>
                          </div>
                          {q.quoteDate && (
                            <div>
                              <dt>{t('doc.date')}</dt>
                              <dd>{fmtDate(q.quoteDate, lang, dateOpts(lang))}</dd>
                            </div>
                          )}
                          {q.validUntil && (
                            <div>
                              <dt>{t('doc.valid')}</dt>
                              <dd>{fmtDate(q.validUntil, lang, dateOpts(lang))}</dd>
                            </div>
                          )}
                        </dl>
                      </div>
                    </header>
                  ) : (
                    <header className="d-head2">
                      <img className="d-mark" src={asset('brand/mark-ink.png')} alt="" />
                      <span className="d-head2-name">{studio.name}</span>
                      <span className="d-head2-right">
                        {t('doc.quotation')} {q.number}
                        {title ? ` · ${title}` : ''}
                      </span>
                    </header>
                  )}
                  <main className="d-content">
                    {keys.map((k) => (blockMap[k] !== undefined ? <Fragment key={k}>{blockMap[k]}</Fragment> : null))}
                  </main>
                  {i > 0 && <img className="d-watermark" src={asset('brand/mark-ink.png')} alt="" />}
                  <footer className="d-foot">
                    <div className="d-foot-contacts">
                      {studio.phone && (
                        <a href={`https://wa.me/${waNumber(studio.phone)}`}>
                          <Ico k="phone" />
                          {studio.owner ? `${studio.owner} · ` : ''}
                          {studio.phone}
                        </a>
                      )}
                      {studio.phone2 && (
                        <a href={`tel:${studio.phone2.replace(/\s/g, '')}`}>
                          <Ico k="phone" />
                          {studio.phone2}
                        </a>
                      )}
                      {studio.email && (
                        <a href={`mailto:${studio.email}`}>
                          <Ico k="mail" />
                          {studio.email}
                        </a>
                      )}
                      {igHandle(studio.instagram) && (
                        <a href={`https://www.instagram.com/${igHandle(studio.instagram)}`}>
                          <Ico k="insta" />@{igHandle(studio.instagram)}
                        </a>
                      )}
                      {studio.website && (
                        <a href={studio.website.startsWith('http') ? studio.website : `https://${studio.website}`}>
                          <Ico k="globe" />
                          {studio.website.replace(/^https?:\/\//, '')}
                        </a>
                      )}
                    </div>
                    <div className="d-foot-row">
                      {studio.address ? (
                        studio.mapLink ? (
                          <a className="d-foot-addr" href={studio.mapLink}>
                            <Ico k="pin" />
                            {studio.address}
                          </a>
                        ) : (
                          <span className="d-foot-addr">
                            <Ico k="pin" />
                            {studio.address}
                          </span>
                        )
                      ) : (
                        <span className="d-foot-addr">{studio.name}</span>
                      )}
                      <span className="d-foot-page">{t('doc.page', { n: i + 1, t: total })}</span>
                    </div>
                  </footer>
                </div>
              </div>
            </div>
          ))}
        </div>
        </div>
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------------
// Content blocks
// ------------------------------------------------------------------
function buildBlocks(data: DocData, c: Calc): Block[] {
  const { quote: q, studio, terms } = data;
  const lang = q.docLang;
  const t = (k: Key, v?: Record<string, string | number>) => tr(lang, k, v);
  // A typed package price replaces item prices and per-day totals.
  const showPrices = q.pricing.showItemPrices && !c.isPackage;
  const out: Block[] = [];
  const amount = (it: LineItem) => (it.price === 0 ? <span className="d-incl">{t('included')}</span> : num(lineTotal(it)));
  const delivery = (it: LineItem) => (it.delivery === undefined ? '—' : it.delivery === 0 ? t('dl.sameDay') : t('doc.days', { n: it.delivery }));

  // --- Client & overview
  const dated = q.days.map((d) => d.date).filter(Boolean).sort();
  const dateRange = dated.length
    ? dated[0] === dated[dated.length - 1]
      ? fmtDate(dated[0], lang, { day: 'numeric', month: 'long', year: 'numeric' })
      : `${fmtDate(dated[0], lang, { day: 'numeric', month: lang === 'en' ? 'short' : 'long' })} – ${fmtDate(dated[dated.length - 1], lang, dateOpts(lang))}`
    : t('ev.dateTba');
  const place = [q.client.address, q.client.city].filter(Boolean).join(', ');
  out.push({
    key: 'client',
    node: (
      <section className="d-client">
        <div className="d-client-card">
          <div className="d-label">{t('doc.preparedFor')}</div>
          <div className="d-client-name">{q.client.name || q.client.couple || '—'}</div>
          {q.client.couple && q.client.name && q.client.couple !== q.client.name && <div className="d-client-line">{q.client.couple}</div>}
          {q.client.phone && <div className="d-client-line">{q.client.phone}</div>}
          {q.client.email && <div className="d-client-line">{q.client.email}</div>}
          {place && <div className="d-client-line">{place}</div>}
        </div>
        <div className="d-glance">
          <div className="d-label">{t('doc.overview')}</div>
          <div className="d-glance-grid">
            <div>
              <b>{q.days.length}</b>
              <span>{t('doc.events')}</span>
            </div>
            <div>
              <b>{q.deliverables.length}</b>
              <span>{t('doc.deliverables')}</span>
            </div>
            <div className="wide">
              <b className="d-glance-date">{dateRange}</b>
              <span>{t('doc.dates')}</span>
            </div>
          </div>
        </div>
      </section>
    ),
  });

  // --- Event days
  q.days.forEach((d, di) => {
    const parts = chunk(d.items, ROWS_PER_CHUNK);
    parts.forEach((rows, ci) => {
      const last = ci === parts.length - 1;
      const meta = [d.date ? `${fmtWeekday(d.date, lang)}, ${fmtDate(d.date, lang, { day: 'numeric', month: 'long', year: 'numeric' })}` : t('ev.dateTba'), t(`slot.${d.slot}` as Key), d.venue].filter(Boolean);
      out.push({
        key: `day-${d.uid}-${ci}`,
        node: (
          <section className="d-day">
            <div className="d-day-head">
              <div className="d-day-no">{String(di + 1).padStart(2, '0')}</div>
              <div className="d-day-titles">
                <div className="d-day-name">
                  {pick(d.name, lang)}
                  {ci > 0 && <span className="d-cont"> ({t('doc.continued')})</span>}
                </div>
                <div className="d-day-meta">{meta.join('  ·  ')}</div>
              </div>
            </div>
            <table className="d-table">
              <thead>
                <tr>
                  <th>{t('doc.team')}</th>
                  <th className="n">{t('doc.qty')}</th>
                  {showPrices && <th className="n">{t('doc.rate')}</th>}
                  {showPrices && <th className="n">{t('doc.amount')}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td className="d-muted" colSpan={showPrices ? 4 : 2}>
                      {t('ev.noTeam')}
                    </td>
                  </tr>
                )}
                {rows.map((it) => (
                  <tr key={it.uid}>
                    <td>{pick(it.name, lang)}</td>
                    <td className="n">{it.qty}</td>
                    {showPrices && <td className="n">{it.price ? num(it.price) : '—'}</td>}
                    {showPrices && <td className="n">{amount(it)}</td>}
                  </tr>
                ))}
              </tbody>
              {last && !c.isPackage && (
                <tfoot>
                  <tr>
                    <td colSpan={showPrices ? 3 : 1}>{t('doc.dayTotal')}</td>
                    <td className="n">{money(c.dayTotals[di] ?? 0)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </section>
        ),
      });
    });
  });

  // --- Deliverables
  if (q.deliverables.length) {
    const parts = chunk(q.deliverables, ROWS_PER_CHUNK + 2);
    parts.forEach((rows, ci) => {
      const last = ci === parts.length - 1;
      out.push({
        key: `deliv-${ci}`,
        node: (
          <section className="d-section">
            <h3 className="d-h">
              {t('doc.deliverables')}
              {ci > 0 && <span className="d-cont"> ({t('doc.continued')})</span>}
            </h3>
            <table className="d-table">
              <thead>
                <tr>
                  <th>{t('doc.service')}</th>
                  <th className="n">{t('doc.qty')}</th>
                  <th className="n">{t('doc.delivery')}</th>
                  {showPrices && <th className="n">{t('doc.amount')}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((it) => (
                  <tr key={it.uid}>
                    <td>{pick(it.name, lang)}</td>
                    <td className="n">{it.qty}</td>
                    <td className="n d-muted">{delivery(it)}</td>
                    {showPrices && <td className="n">{amount(it)}</td>}
                  </tr>
                ))}
              </tbody>
              {last && !c.isPackage && (
                <tfoot>
                  <tr>
                    <td colSpan={showPrices ? 3 : 2}>{t('doc.deliverables')}</td>
                    <td className="n">{money(c.deliverables)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </section>
        ),
      });
    });
  }

  // --- Extra charges
  if (q.extras.length) {
    out.push({
      key: 'extras',
      node: (
        <section className="d-section">
          <h3 className="d-h">{t('doc.extras')}</h3>
          <table className="d-table">
            <tbody>
              {q.extras.map((it) => (
                <tr key={it.uid}>
                  <td>{pick(it.name, lang)}</td>
                  <td className="n">{c.isPackage ? <span className="d-incl">{t('included')}</span> : amount(it)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ),
    });
  }

  // --- Summary
  const row = (label: string, value: string, cls = '') => (
    <div className={`d-sum-row ${cls}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
  const discountLabel = q.pricing.discountMode === 'pct' ? `${t('sum.discount')} (${q.pricing.discountValue}%)` : t('sum.discount');
  out.push({
    key: 'summary',
    node: (
      <section className="d-summary">
        <div className="d-summary-left">
          <h3 className="d-h">{t('doc.summary')}</h3>
          {c.received > 0 ? (
            <div className="d-reserve">
              <div className="d-label">{t('doc.received')}</div>
              <div className="d-reserve-amt">{money(c.received)}</div>
              {c.total > 0 && <div className="d-reserve-sub">{t('doc.balance', { v: money(c.balance) })}</div>}
            </div>
          ) : c.total > 0 && q.pricing.schedule.length > 1 && c.advance > 0 && (
            <div className="d-reserve">
              <div className="d-label">{t('doc.reserve')}</div>
              <div className="d-reserve-amt">{money(c.advance)}</div>
              <div className="d-reserve-sub">{t('doc.reserveSub', { p: q.pricing.schedule[0].pct })}</div>
            </div>
          )}
          {q.validUntil && <p className="d-valid">{t('doc.validNote', { d: fmtDate(q.validUntil, lang, { day: 'numeric', month: 'long', year: 'numeric' }) })}</p>}
          {q.notes.trim() && (
            <div className="d-notes">
              <div className="d-label">{t('doc.notes')}</div>
              {q.notes
                .trim()
                .split('\n')
                .map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
            </div>
          )}
        </div>
        <div className="d-sum">
          {c.isPackage ? (
            <div className="d-total d-total-pkg">
              <span>
                {t('doc.packageCost')}
                <small>{t('doc.packageSub')}</small>
              </span>
              <strong>{money(c.total)}</strong>
            </div>
          ) : (
            <>
          {q.days.length > 0 && q.days.length <= 8
            ? q.days.map((d, i) => (
                <div className="d-sum-row" key={d.uid}>
                  <span>
                    <span className="d-sum-no">{String(i + 1).padStart(2, '0')}</span>
                    {pick(d.name, lang)}
                  </span>
                  <span>{money(c.dayTotals[i] ?? 0)}</span>
                </div>
              ))
            : q.days.length > 0 && row(t('doc.coverageTotal'), money(c.coverage))}
          {q.deliverables.length > 0 && row(t('doc.deliverables'), money(c.deliverables))}
          {c.extras > 0 && row(t('doc.extras'), money(c.extras))}
          {c.travel > 0 && row(t('pr.travel'), money(c.travel))}
          {(c.discount > 0 || c.gst > 0 || Math.abs(c.roundOff) >= 1) && row(t('sum.subtotal'), money(c.subtotal), 'is-sub')}
          {c.discount > 0 && row(discountLabel, `− ${money(c.discount)}`, 'is-discount')}
          {c.gst > 0 && row(t('sum.gst', { n: q.pricing.gstRate }), money(c.gst))}
          {Math.abs(c.roundOff) >= 1 && row(t('sum.roundOff'), `${c.roundOff < 0 ? '− ' : '+ '}${money(Math.abs(c.roundOff))}`)}
          <div className="d-total">
            <span>{t('sum.total')}</span>
            <strong>{money(c.total)}</strong>
          </div>
            </>
          )}
          {lang === 'en' && <div className="d-words">{inWords(c.total)}</div>}
          {q.pricing.hardDisk && (
            <div className="d-hdd">
              <span className="d-tick">✓</span>
              {t('pr.hdd')}
            </div>
          )}
        </div>
      </section>
    ),
  });

  // --- Payment
  const payDetails = [
    studio.upi && { k: t('st.upi'), v: studio.upi },
    studio.bank && { k: t('st.bank'), v: studio.bank },
    studio.gstin && { k: t('doc.gstin'), v: studio.gstin },
  ].filter(Boolean) as { k: string; v: string }[];
  if (q.pricing.schedule.length || payDetails.length) {
    out.push({
      key: 'payment',
      node: (
        <section className={`d-payment ${payDetails.length ? '' : 'solo'}`}>
          {q.pricing.schedule.length > 0 && (
            <div>
              <h3 className="d-h">{t('doc.payment')}</h3>
              <div className="d-stages">
                {q.pricing.schedule.map((st, i) => (
                  <div className="d-stage" key={st.uid}>
                    <span className="d-stage-no">{i + 1}</span>
                    <span className="d-stage-label">{pick(st.label, lang)}</span>
                    <span className="d-stage-pct">{st.pct}%</span>
                    <span className="d-stage-amt">{money(c.stages[i]?.amount ?? 0)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {payDetails.length > 0 && (
            <div className="d-paybox">
              <h3 className="d-h">{t('doc.payTo')}</h3>
              {payDetails.map((p) => (
                <div className="d-payline" key={p.k}>
                  <span>{p.k}</span>
                  <b>{p.v}</b>
                </div>
              ))}
            </div>
          )}
        </section>
      ),
    });
  }

  // --- Terms (split so they can flow across pages)
  const lines = terms
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length) {
    const groups = chunk(lines, 3);
    let n = 0;
    groups.forEach((g, gi) => {
      out.push({
        key: `terms-${gi}`,
        node: (
          <section className={gi === 0 ? 'd-terms' : 'd-terms d-terms-cont'}>
            {gi === 0 && <h3 className="d-h">{t('doc.terms')}</h3>}
            <ol start={n + 1}>
              {g.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ol>
          </section>
        ),
      });
      n += g.length;
    });
  }

  // --- Closing
  out.push({
    key: 'closing',
    node: (
      <section className="d-closing">
        <div className="d-thanks">
          <span className="d-orn" />
          <p>{t('doc.thanks')}</p>
          <span className="d-orn" />
        </div>
        <div className="d-signs">
          <div>
            <div className="d-sign-line" />
            <b>{t('doc.for', { s: studio.name })}</b>
            {studio.owner && <span>{studio.owner}</span>}
          </div>
          <div>
            <div className="d-sign-line" />
            <b>{t('doc.accept')}</b>
            <span>{q.client.name || q.client.couple}</span>
          </div>
        </div>
      </section>
    ),
  });

  return out;
}
