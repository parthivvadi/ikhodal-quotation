import { ArrowLeft, Check, ChevronUp, Eye } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, cx, Modal, useT } from '../../components/ui';
import { money } from '../../lib/format';
import { pick } from '../../lib/i18n';
import { calculate } from '../../lib/pricing';
import { go } from '../../lib/router';
import { getQuote, saveQuote, useSettings } from '../../lib/store';
import type { Quote } from '../../lib/types';
import { StepClient, clientErrors } from './StepClient';
import { StepDeliverables } from './StepDeliverables';
import { StepEvents } from './StepEvents';
import { StepPackage } from './StepPackage';
import { StepPricing } from './StepPricing';

const STEPS = ['step.client', 'step.package', 'step.events', 'step.deliverables', 'step.pricing'] as const;

export function Editor({ id, step }: { id: string; step: number }) {
  const { t, lang } = useT();
  const settings = useSettings();
  const [q, setQ] = useState<Quote | null>(() => getQuote(id) ?? null);
  const [showErrors, setShowErrors] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [saved, setSaved] = useState(true);

  // Autosave (debounced) + flush when leaving.
  const latest = useRef(q);
  latest.current = q;
  const first = useRef(true);
  useEffect(() => {
    if (!q) return;
    if (first.current) {
      first.current = false;
      return;
    }
    setSaved(false);
    const h = setTimeout(() => {
      saveQuote(q);
      setSaved(true);
    }, 350);
    return () => clearTimeout(h);
  }, [q]);
  useEffect(
    () => () => {
      if (latest.current) saveQuote(latest.current);
    },
    [],
  );

  const mut = useCallback((fn: (d: Quote) => void) => {
    setQ((prev) => {
      if (!prev) return prev;
      const d = structuredClone(prev);
      fn(d);
      return d;
    });
  }, []);

  const goStep = useCallback(
    (n: number) => {
      go(`/q/${id}?step=${n}`, true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [id],
  );

  if (!q) {
    return (
      <div className="page">
        <p className="muted center pad">{t('notFound')}</p>
        <div className="center">
          <Button variant="primary" onClick={() => go('/')}>
            {t('nav.quotes')}
          </Button>
        </div>
      </div>
    );
  }

  const c = calculate(q);
  const errors = clientErrors(q, lang);
  const clientOk = Object.keys(errors).length === 0;

  const next = () => {
    if (step === 0 && !clientOk) {
      setShowErrors(true);
      setTimeout(() => document.querySelector('.has-error input')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30);
      return;
    }
    if (step < STEPS.length - 1) goStep(step + 1);
    else go(`/q/${q.id}/preview`);
  };

  const props = { q, mut, settings, goStep };

  return (
    <div className="page editor">
      <div className="ed-top">
        <button className="backlink" onClick={() => go('/')}>
          <ArrowLeft size={17} /> <span className="backlink-l">{t('nav.quotes')}</span>
        </button>
        <div className="ed-id">
          <span className="ed-no">{q.number}</span>
          <span className="ed-name">{q.client.couple || q.client.name || t('dash.unnamed')}</span>
        </div>
        <span className={cx('saved', !saved && 'saving')}>
          <Check size={14} /> {t('saved')}
        </span>
        <Button variant="outline" size="sm" icon={<Eye size={16} />} onClick={() => go(`/q/${q.id}/preview`)} className="ed-preview">
          {t('act.preview')}
        </Button>
      </div>

      <ol className="steps" aria-label={t('step.of', { n: step + 1, t: STEPS.length })}>
        {STEPS.map((k, i) => (
          <li key={k}>
            <button
              className={cx('stepbtn', i === step && 'on', i < step && 'done')}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => {
                if (i > 0 && !clientOk) {
                  setShowErrors(true);
                  if (step !== 0) goStep(0);
                  return;
                }
                goStep(i);
              }}
            >
              <span className="stepbtn-n">{i < step ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
              <span className="stepbtn-l">{t(k)}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="ed-grid">
        <div className="ed-main">
          {step === 0 && <StepClient {...props} showErrors={showErrors} />}
          {step === 1 && <StepPackage {...props} />}
          {step === 2 && <StepEvents {...props} />}
          {step === 3 && <StepDeliverables {...props} />}
          {step === 4 && <StepPricing {...props} />}
        </div>
        <aside className="ed-aside">
          <Summary q={q} />
        </aside>
      </div>

      <div className="ed-bar no-print">
        <div className="ed-bar-in">
          <button className="ed-bar-total" onClick={() => setSheet(true)} aria-label={t('sum.view')}>
            <span>{t('sum.total')}</span>
            <b>{money(c.total)}</b>
            <ChevronUp size={16} />
          </button>
          <span className="ed-bar-step">{t('step.of', { n: step + 1, t: STEPS.length })}</span>
          <span className="grow" />
          {step > 0 && (
            <Button variant="ghost" onClick={() => goStep(step - 1)}>
              {t('act.back')}
            </Button>
          )}
          <Button variant={step === STEPS.length - 1 ? 'gold' : 'primary'} onClick={next} icon={step === STEPS.length - 1 ? <Eye size={18} /> : undefined}>
            {step === STEPS.length - 1 ? (
              <>
                <span className="lbl-long">{t('pr.previewBtn')}</span>
                <span className="lbl-short">{t('act.preview')}</span>
              </>
            ) : (
              <>
                {t('act.next')}
                <span className="next-step"> · {t(STEPS[step + 1])}</span>
              </>
            )}
          </Button>
        </div>
      </div>

      <Modal open={sheet} onClose={() => setSheet(false)} title={t('sum.title')}>
        <Summary q={q} bare />
      </Modal>
    </div>
  );
}

export function Summary({ q, bare }: { q: Quote; bare?: boolean }) {
  const { t, lang } = useT();
  const c = calculate(q);
  const empty = c.isPackage ? c.total === 0 && c.itemCount === 0 : c.itemCount === 0 && c.travel === 0;
  return (
    <div className={cx('sum', bare && 'sum-bare')}>
      {!bare && (
        <div className="sum-head">
          <span className="eyebrow">{t('sum.title')}</span>
          <span className="sum-no">{q.number}</span>
        </div>
      )}
      {empty ? (
        <p className="sum-empty">{t('sum.empty')}</p>
      ) : (
        <>
          {c.isPackage ? (
            <div className="sum-lines">
              <div className="sum-line">
                <span>
                  <i>✦</i>
                  {t('pr.package')}
                </span>
                <span>{money(c.total)}</span>
              </div>
            </div>
          ) : (
          <>
          <div className="sum-lines">
            {q.days.map((d, i) => (
              <div className="sum-line" key={d.uid}>
                <span>
                  <i>{String(i + 1).padStart(2, '0')}</i>
                  {pick(d.name, lang)}
                </span>
                <span>{money(c.dayTotals[i])}</span>
              </div>
            ))}
            {q.deliverables.length > 0 && (
              <div className="sum-line">
                <span>
                  <i>✦</i>
                  {t('step.deliverables')}
                </span>
                <span>{money(c.deliverables)}</span>
              </div>
            )}
            {c.extras > 0 && (
              <div className="sum-line">
                <span>
                  <i>+</i>
                  {t('pr.charges')}
                </span>
                <span>{money(c.extras)}</span>
              </div>
            )}
            {c.travel > 0 && (
              <div className="sum-line">
                <span>
                  <i>+</i>
                  {t('pr.travel')}
                </span>
                <span>{money(c.travel)}</span>
              </div>
            )}
          </div>
          <div className="sum-calc">
            <div>
              <span>{t('sum.subtotal')}</span>
              <span>{money(c.subtotal)}</span>
            </div>
            {c.discount > 0 && (
              <div className="is-discount">
                <span>{t('sum.discount')}</span>
                <span>− {money(c.discount)}</span>
              </div>
            )}
            {c.gst > 0 && (
              <div>
                <span>{t('sum.gst', { n: q.pricing.gstRate })}</span>
                <span>{money(c.gst)}</span>
              </div>
            )}
            {Math.abs(c.roundOff) >= 1 && (
              <div className="muted">
                <span>{t('sum.roundOff')}</span>
                <span>
                  {c.roundOff < 0 ? '− ' : '+ '}
                  {money(Math.abs(c.roundOff))}
                </span>
              </div>
            )}
          </div>
          </>
          )}
          <div className="sum-total">
            <span>{t('sum.total')}</span>
            <b>{money(c.total)}</b>
          </div>
          {q.pricing.schedule.length > 0 && c.total > 0 && (
            <div className="sum-adv">
              <span>
                {t('sum.advance')} · {q.pricing.schedule[0].pct}%
              </span>
              <b>{money(c.advance)}</b>
            </div>
          )}
          {c.received > 0 && (
            <>
              <div className="sum-adv">
                <span>{t('sum.received')}</span>
                <b>{money(c.received)}</b>
              </div>
              <div className="sum-adv">
                <span>{t('sum.balance')}</span>
                <b>{money(c.balance)}</b>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
