import { ChevronDown, Crown, Download, Gem, Package, Plus, RotateCcw, Star, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button, confirmAsk, cx, Field, MoneyInput, NumberInput, Switch, toast, useT } from '../components/ui';
import { DEFAULT_RATES, DEFAULT_TERMS } from '../lib/defaults';
import { money, uid } from '../lib/format';
import { LANG_LABEL, pick } from '../lib/i18n';
import { calculate } from '../lib/pricing';
import { go } from '../lib/router';
import { buildFromPackage, exportBackup, importBackup, updateSettings, useQuotes, useSettings } from '../lib/store';
import { DAY_CATEGORIES, DELIV_CATEGORIES, LANGS, type Category, type Lang, type RateItem, type Settings as S, type Studio } from '../lib/types';
import { downloadBlob } from '../lib/pdf';

const TABS = ['studio', 'rates', 'packages', 'terms', 'backup'] as const;
type Tab = (typeof TABS)[number];
const TAB_KEY = { studio: 'st.studio', rates: 'st.rates', packages: 'st.packages', terms: 'st.terms', backup: 'st.backup' } as const;

export function Settings({ tab }: { tab?: string }) {
  const { t } = useT();
  const s = useSettings();
  const active: Tab = (TABS as readonly string[]).includes(tab ?? '') ? (tab as Tab) : 'studio';
  return (
    <div className="page settings">
      <div className="page-head">
        <h1 className="page-title">{t('st.title')}</h1>
        <p className="page-sub">{t('st.sub')}</p>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map((k) => (
          <button key={k} role="tab" aria-selected={active === k} className={cx('tab', active === k && 'on')} onClick={() => go(`/settings/${k}`, true)}>
            {t(TAB_KEY[k])}
          </button>
        ))}
      </div>
      {active === 'studio' && <StudioTab s={s} />}
      {active === 'rates' && <RatesTab s={s} />}
      {active === 'packages' && <PackagesTab s={s} />}
      {active === 'terms' && <TermsTab s={s} />}
      {active === 'backup' && <BackupTab />}
    </div>
  );
}

function StudioTab({ s }: { s: S }) {
  const { t } = useT();
  const set = (k: keyof Studio) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const v = e.target.value;
    updateSettings((x) => ({ ...x, studio: { ...x.studio, [k]: v } }));
  };
  const f = (k: keyof Studio, label: Parameters<typeof t>[0], props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={t(label)}>{(id) => <input id={id} className="input" value={s.studio[k]} onChange={set(k)} {...props} />}</Field>
  );
  return (
    <div className="stack-lg">
      <div className="card">
        <h3 className="card-title">{t('st.contact')}</h3>
        <div className="form-grid">
          {f('name', 'st.studioName')}
          {f('owner', 'st.owner')}
          {f('phone', 'st.phone', { type: 'tel' })}
          {f('phone2', 'st.phone2', { type: 'tel' })}
          {f('email', 'st.email', { type: 'email' })}
          {f('instagram', 'st.instagram', { placeholder: 'frames_by_parthiv' })}
          {f('website', 'st.website')}
          {f('mapLink', 'st.mapLink', { type: 'url' })}
        </div>
        <Field label={t('st.address')} className="mt">
          {(id) => <textarea id={id} className="input textarea" rows={2} value={s.studio.address} onChange={set('address')} />}
        </Field>
      </div>
      <div className="card">
        <h3 className="card-title">{t('st.payment')}</h3>
        <p className="help">{t('st.studioHint')}</p>
        <div className="form-grid">
          {f('upi', 'st.upi', { placeholder: 'name@okaxis' })}
          {f('gstin', 'st.gstin')}
        </div>
        <Field label={t('st.bank')} className="mt">
          {(id) => <textarea id={id} className="input textarea" rows={2} value={s.studio.bank} onChange={set('bank')} placeholder={t('st.bankPh')} />}
        </Field>
      </div>
    </div>
  );
}

function RatesTab({ s }: { s: S }) {
  const { t, lang } = useT();
  const [openId, setOpenId] = useState<string | null>(null);
  const patch = (id: string, p: Partial<RateItem>) => updateSettings((x) => ({ ...x, rates: x.rates.map((r) => (r.id === id ? { ...r, ...p } : r)) }));
  const isSample = s.rates.every((r) => DEFAULT_RATES.find((d) => d.id === r.id)?.price === r.price);
  const cats: Category[] = [...DAY_CATEGORIES, ...DELIV_CATEGORIES];
  return (
    <div className="stack-lg">
      <div className="note-bar">
        <span>{t('st.ratesSub')}</span>
        {isSample && <b>{t('st.sampleNote')}</b>}
      </div>
      {cats.map((cat) => {
        const list = s.rates.filter((r) => r.category === cat);
        const isDeliv = (DELIV_CATEGORIES as string[]).includes(cat);
        return (
          <div className="card" key={cat}>
            <div className="card-title-row">
              <h3 className="card-title">{t(`cat.${cat}`)}</h3>
              <span className="muted small">{t(isDeliv ? 'unit.item' : 'unit.day')}</span>
            </div>
            <div className="rates">
              {list.map((r) => (
                <div className={cx('rate', !r.active && 'off')} key={r.id}>
                  <div className="rate-main">
                    <input className="input rate-name" value={r.name.en} aria-label={LANG_LABEL.en} onChange={(e) => patch(r.id, { name: { ...r.name, en: e.target.value } })} />
                    <MoneyInput className="rate-price" value={r.price} aria-label={t('st.price')} onChange={(price) => patch(r.id, { price })} />
                    {isDeliv && <NumberInput className="rate-days" aria-label={t('st.deliveryDays')} value={r.delivery ?? 0} suffix={lang === 'en' ? 'd' : ''} onChange={(delivery) => patch(r.id, { delivery })} />}
                    <button className={cx('icon-btn', openId === r.id && 'on')} aria-label={t('st.translations')} title={t('st.translations')} onClick={() => setOpenId(openId === r.id ? null : r.id)}>
                      <ChevronDown size={17} />
                    </button>
                  </div>
                  {openId === r.id && (
                    <div className="rate-more">
                      <div className="form-grid">
                        {(['gu', 'hi'] as Lang[]).map((l) => (
                          <Field key={l} label={LANG_LABEL[l]}>
                            {(id) => <input id={id} lang={l} className="input" value={r.name[l] ?? ''} onChange={(e) => patch(r.id, { name: { ...r.name, [l]: e.target.value } })} />}
                          </Field>
                        ))}
                      </div>
                      <div className="rate-more-row">
                        <Switch checked={r.active} onChange={(active) => patch(r.id, { active })} label={t('st.active')} />
                        <Button
                          variant="ghost"
                          size="sm"
                          className="danger-hover"
                          icon={<Trash2 size={15} />}
                          onClick={async () => {
                            if (await confirmAsk(`${t('act.delete')} “${pick(r.name, lang)}”?`, true)) updateSettings((x) => ({ ...x, rates: x.rates.filter((y) => y.id !== r.id) }));
                          }}
                        >
                          {t('act.delete')}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="add-link"
              icon={<Plus size={16} />}
              onClick={() => {
                const id = uid('rate');
                updateSettings((x) => ({ ...x, rates: [...x.rates, { id, category: cat, name: { en: t('st.newService') }, price: 0, delivery: isDeliv ? 30 : undefined, active: true }] }));
                setOpenId(id);
              }}
            >
              {t('st.addRate')}
            </Button>
          </div>
        );
      })}
      <div>
        <Button
          variant="outline"
          icon={<RotateCcw size={16} />}
          onClick={async () => {
            if (await confirmAsk(t('st.resetRatesConfirm'))) updateSettings((x) => ({ ...x, rates: DEFAULT_RATES.map((r) => ({ ...r, name: { ...r.name } })) }));
          }}
        >
          {t('st.resetRates')}
        </Button>
      </div>
    </div>
  );
}

const TIER_ICON = { silver: Star, gold: Crown, royal: Gem, custom: Package };

function PackagesTab({ s }: { s: S }) {
  const { t, lang } = useT();
  const base = { ...previewBase, pricing: { ...previewBase.pricing, gst: s.gstDefault, gstRate: s.gstRate } };
  return (
    <div className="stack-lg">
      <p className="help">{t('st.pkgSub')}</p>
      <div className="card">
        <div className="pkg-list">
          {s.packages.map((p) => {
            const built = buildFromPackage(p, s);
            const total = calculate({ ...base, ...built }).total;
            const Icon = TIER_ICON[p.tier];
            return (
              <div className="pkg-row" key={p.id}>
                <span className={cx('pkg-badge', `pkg-${p.tier}`)}>
                  <Icon size={17} />
                </span>
                <div className="pkg-row-main">
                  <input
                    className="input"
                    value={pick(p.name, lang)}
                    aria-label={t('pkg.saveName')}
                    onChange={(e) => {
                      const v = e.target.value;
                      updateSettings((x) => ({ ...x, packages: x.packages.map((y) => (y.id === p.id ? { ...y, name: { ...y.name, [lang]: v } } : y)) }));
                    }}
                  />
                  <span className="muted small">
                    {t('pkg.events', { n: built.days.length })} · {t('pkg.deliverables', { n: built.deliverables.length })} · {t('pkg.approx')} {money(total)}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  iconOnly
                  className="danger-hover"
                  aria-label={t('act.delete')}
                  icon={<Trash2 size={16} />}
                  onClick={async () => {
                    if (await confirmAsk(t('st.pkgDelete', { p: pick(p.name, lang) }), true)) updateSettings((x) => ({ ...x, packages: x.packages.filter((y) => y.id !== p.id) }));
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** A throwaway quote shape used only to price packages (never saved). */
const previewBase = (() => {
  return {
    id: 'preview',
    number: '',
    status: 'draft' as const,
    createdAt: 0,
    updatedAt: 0,
    docLang: 'en' as Lang,
    eventType: 'wedding',
    client: { name: '', couple: '', phone: '', email: '', city: '', address: '' },
    days: [],
    deliverables: [],
    extras: [],
    pricing: { discountMode: 'none' as const, discountValue: 0, gst: false, gstRate: 18, travel: 0, roundTo: 100, schedule: [], showItemPrices: true },
    quoteDate: '',
    validUntil: '',
    notes: '',
  };
})();

function TermsTab({ s }: { s: S }) {
  const { t, lang: uiLang } = useT();
  const [lang, setLang] = useState<Lang>(uiLang);
  return (
    <div className="stack-lg">
      <div className="card">
        <div className="card-title-row">
          <h3 className="card-title">{t('st.termsText')}</h3>
          <div className="seg seg-sm" role="radiogroup">
            {LANGS.map((l) => (
              <button key={l} role="radio" aria-checked={l === lang} className={cx(l === lang && 'on')} onClick={() => setLang(l)}>
                {LANG_LABEL[l]}
              </button>
            ))}
          </div>
        </div>
        <textarea lang={lang} className="input textarea terms-area" rows={11} value={s.terms[lang]} onChange={(e) => updateSettings((x) => ({ ...x, terms: { ...x.terms, [lang]: e.target.value } }))} />
        <Button variant="ghost" size="sm" className="add-link" icon={<RotateCcw size={15} />} onClick={() => updateSettings((x) => ({ ...x, terms: { ...x.terms, [lang]: DEFAULT_TERMS[lang] } }))}>
          {t('st.resetTerms')}
        </Button>
      </div>

      <div className="card">
        <h3 className="card-title">{t('st.defaultSchedule')}</h3>
        <div className="stages">
          {s.schedule.map((st, i) => (
            <div className="stage-row" key={st.uid}>
              <span className="stage-no">{i + 1}</span>
              <input
                className="input"
                value={pick(st.label, uiLang)}
                aria-label={t('pr.stagePh')}
                onChange={(e) => {
                  const v = e.target.value;
                  updateSettings((x) => ({ ...x, schedule: x.schedule.map((y, j) => (j === i ? { ...y, label: { ...y.label, [uiLang]: v } } : y)) }));
                }}
              />
              <NumberInput className="numin-sm" aria-label="%" value={st.pct} max={100} suffix="%" onChange={(n) => updateSettings((x) => ({ ...x, schedule: x.schedule.map((y, j) => (j === i ? { ...y, pct: n } : y)) }))} />
              <Button variant="ghost" size="sm" iconOnly className="danger-hover" aria-label={t('act.remove')} icon={<Trash2 size={16} />} onClick={() => updateSettings((x) => ({ ...x, schedule: x.schedule.filter((_, j) => j !== i) }))} />
            </div>
          ))}
        </div>
        {s.schedule.reduce((a, b) => a + b.pct, 0) !== 100 && <p className="help warn">{t('pr.scheduleWarn', { n: s.schedule.reduce((a, b) => a + b.pct, 0) })}</p>}
        <Button variant="ghost" size="sm" className="add-link" icon={<Plus size={16} />} onClick={() => updateSettings((x) => ({ ...x, schedule: [...x.schedule, { uid: uid('st'), label: { en: '' }, pct: 0 }] }))}>
          {t('pr.addStage')}
        </Button>
      </div>

      <div className="card">
        <h3 className="card-title">{t('st.defaults')}</h3>
        <div className="form-grid form-grid-4">
          <Field label={t('st.validity')}>{(id) => <NumberInput id={id} value={s.validityDays} max={365} onChange={(n) => updateSettings((x) => ({ ...x, validityDays: n }))} />}</Field>
          <Field label={t('st.gstRate')}>{(id) => <NumberInput id={id} value={s.gstRate} max={28} suffix="%" onChange={(n) => updateSettings((x) => ({ ...x, gstRate: n }))} />}</Field>
          <Field label={t('st.prefix')}>{(id) => <input id={id} className="input" value={s.prefix} onChange={(e) => updateSettings((x) => ({ ...x, prefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }))} />}</Field>
          <Field label={t('st.nextSeq')}>{(id) => <NumberInput id={id} value={s.nextSeq} min={1} onChange={(n) => updateSettings((x) => ({ ...x, nextSeq: Math.max(1, Math.floor(n)) }))} />}</Field>
        </div>
        <Switch checked={s.gstDefault} onChange={(v) => updateSettings((x) => ({ ...x, gstDefault: v }))} label={t('st.gstDefault')} />
      </div>
    </div>
  );
}

function BackupTab() {
  const { t } = useT();
  const quotes = useQuotes();
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="card">
      <p className="help">{t('st.backupSub')}</p>
      <p className="muted small">
        {quotes.length} · {t('nav.quotes')}
      </p>
      <div className="row-wrap">
        <Button
          variant="primary"
          icon={<Download size={17} />}
          onClick={() => {
            const d = new Date();
            downloadBlob(new Blob([exportBackup()], { type: 'application/json' }), `ikhodal-backup-${d.toISOString().slice(0, 10)}.json`);
          }}
        >
          {t('st.export')}
        </Button>
        <Button variant="outline" icon={<Upload size={17} />} onClick={() => fileRef.current?.click()}>
          {t('st.import')}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            if (!(await confirmAsk(t('st.importConfirm')))) return;
            toast(importBackup(await file.text()) ? t('st.restored') : t('st.invalid'));
          }}
        />
      </div>
    </div>
  );
}
