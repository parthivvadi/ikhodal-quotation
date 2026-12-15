import { CalendarDays, Copy, Eye, FileText, Pencil, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { confirmAsk, Button, cx, Empty, toast, useT } from '../components/ui';
import { EVENT_TYPES } from '../lib/defaults';
import { fmtDate, money } from '../lib/format';
import { pick } from '../lib/i18n';
import { calculate } from '../lib/pricing';
import { go } from '../lib/router';
import { createQuote, createSampleQuote, deleteQuote, duplicateQuote, useQuotes } from '../lib/store';
import { STATUSES, type Quote, type Status } from '../lib/types';

const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`;

export function Dashboard() {
  const { t, lang } = useT();
  const quotes = useQuotes();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<Status | 'all'>('all');

  const rows = useMemo(
    () =>
      [...quotes]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map((q) => ({ q, c: calculate(q) })),
    [quotes],
  );

  const stats = useMemo(() => {
    const value = rows.reduce((s, r) => s + (r.q.status === 'declined' ? 0 : r.c.total), 0);
    const confirmed = rows.filter((r) => r.q.status === 'confirmed').reduce((s, r) => s + r.c.total, 0);
    return { count: rows.length, value, confirmed };
  }, [rows]);

  const filtered = rows.filter(({ q }) => {
    if (status !== 'all' && q.status !== status) return false;
    const s = query.trim().toLowerCase();
    if (!s) return true;
    return [q.client.name, q.client.couple, q.client.phone, q.number, q.client.city].some((v) => v?.toLowerCase().includes(s));
  });

  const counts = useMemo(() => {
    const m: Record<string, number> = { all: rows.length };
    for (const r of rows) m[r.q.status] = (m[r.q.status] || 0) + 1;
    return m;
  }, [rows]);

  const newQuote = () => go(`/q/${createQuote().id}`);

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-glow" />
        <div className="hero-in">
          <div className="hero-copy">
            <div className="eyebrow eyebrow-gold">{t('dash.kicker')}</div>
            <h1 className="hero-title">{t('dash.title')}</h1>
            <p className="hero-sub">{t('dash.sub')}</p>
            <div className="hero-actions">
              <Button variant="gold" size="lg" icon={<Plus size={19} />} onClick={newQuote}>
                {t('nav.new')}
              </Button>
              {quotes.length === 0 && (
                <Button
                  variant="dark-ghost"
                  size="lg"
                  icon={<Sparkles size={18} />}
                  onClick={() => {
                    const q = createSampleQuote();
                    go(`/q/${q.id}/preview`);
                  }}
                >
                  {t('dash.sample')}
                </Button>
              )}
            </div>
          </div>
          <img className="hero-logo" src={asset('brand/logo-white.png')} alt="iKhodal Creation" />
        </div>
        <div className="hero-stats">
          <div>
            <b>{stats.count}</b>
            <span>{t('dash.total')}</span>
          </div>
          <div>
            <b>{money(stats.value)}</b>
            <span>{t('dash.value')}</span>
          </div>
          <div>
            <b>{money(stats.confirmed)}</b>
            <span>{t('dash.confirmed')}</span>
          </div>
        </div>
      </section>

      {quotes.length > 0 && (
        <div className="listbar">
          <label className="search">
            <Search size={17} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('dash.search')} aria-label={t('dash.search')} />
          </label>
          <div className="filters" role="tablist">
            {(['all', ...STATUSES] as const).map((s) => (
              <button key={s} role="tab" aria-selected={status === s} className={cx('filter', status === s && 'on')} onClick={() => setStatus(s)}>
                {s === 'all' ? t('dash.all') : t(`status.${s}`)}
                <span className="filter-n">{counts[s] || 0}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {quotes.length === 0 ? (
        <Empty
          icon={<FileText size={26} />}
          title={t('dash.empty')}
          sub={t('dash.emptySub')}
          action={
            <Button variant="primary" icon={<Plus size={18} />} onClick={newQuote}>
              {t('nav.new')}
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <p className="muted center pad">{t('dash.noMatch')}</p>
      ) : (
        <div className="qgrid">
          {filtered.map(({ q, c }) => (
            <QuoteCard key={q.id} q={q} total={c.total} lang={lang} />
          ))}
        </div>
      )}
    </div>
  );
}

function QuoteCard({ q, total, lang }: { q: Quote; total: number; lang: 'en' | 'gu' | 'hi' }) {
  const { t } = useT();
  const dates = q.days.map((d) => d.date).filter(Boolean).sort();
  const eventType = pick(EVENT_TYPES.find((e) => e.id === q.eventType)?.name, lang);
  const title = q.client.couple || q.client.name || t('dash.unnamed');
  return (
    <article className="qcard">
      <button className="qcard-main" onClick={() => go(`/q/${q.id}/preview`)}>
        <div className="qcard-top">
          <span className="qcard-no">{q.number}</span>
          <span className={cx('pill', `pill-${q.status}`)}>{t(`status.${q.status}`)}</span>
        </div>
        <div className="qcard-title">{title}</div>
        <div className="qcard-meta">
          <span>{eventType}</span>
          <span className="dot" />
          <span>{t('pkg.events', { n: q.days.length })}</span>
        </div>
        <div className="qcard-date">
          <CalendarDays size={15} />
          {dates.length ? (dates.length > 1 ? `${fmtDate(dates[0], lang)} – ${fmtDate(dates[dates.length - 1], lang)}` : fmtDate(dates[0], lang)) : t('dash.noDate')}
        </div>
        <div className="qcard-total">{money(total)}</div>
      </button>
      <div className="qcard-actions">
        <Button variant="ghost" size="sm" icon={<Pencil size={15} />} onClick={() => go(`/q/${q.id}`)}>
          {t('act.edit')}
        </Button>
        <Button variant="ghost" size="sm" icon={<Eye size={15} />} onClick={() => go(`/q/${q.id}/preview`)}>
          {t('act.preview')}
        </Button>
        <span className="grow" />
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          title={t('act.duplicate')}
          aria-label={t('act.duplicate')}
          icon={<Copy size={15} />}
          onClick={() => {
            const c = duplicateQuote(q.id);
            if (c) toast(`${t('toast.duplicated')} · ${c.number}`);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          className="danger-hover"
          title={t('act.delete')}
          aria-label={t('act.delete')}
          icon={<Trash2 size={15} />}
          onClick={async () => {
            if (await confirmAsk(t('confirm.delete', { n: q.number }), true)) {
              deleteQuote(q.id);
              toast(t('toast.deleted'));
            }
          }}
        />
      </div>
    </article>
  );
}
