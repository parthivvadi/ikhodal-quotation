import { Field, Segmented, cx, useT } from '../../components/ui';
import { EVENT_TYPES } from '../../lib/defaults';
import { isValidPhone } from '../../lib/format';
import { LANG_LABEL, pick, tr } from '../../lib/i18n';
import { LANGS, type Lang, type Quote } from '../../lib/types';
import { StepHead, type StepProps } from './shared';

export function clientErrors(q: Quote, lang: Lang) {
  const e: Partial<Record<'name' | 'phone' | 'email', string>> = {};
  if (!q.client.name.trim() && !q.client.couple.trim()) e.name = tr(lang, 'err.name');
  if (!isValidPhone(q.client.phone)) e.phone = tr(lang, 'err.phone');
  if (q.client.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(q.client.email.trim())) e.email = tr(lang, 'err.email');
  return e;
}

export function StepClient({ q, mut, showErrors }: StepProps & { showErrors: boolean }) {
  const { t, lang } = useT();
  const errs = showErrors ? clientErrors(q, lang) : {};
  const set = (k: keyof Quote['client']) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    mut((d) => {
      d.client[k] = v;
    });
  };

  return (
    <div className="step">
      <StepHead title={t('cl.title')} sub={t('cl.sub')} />

      <div className="card">
        <div className="field">
          <span className="field-label">{t('f.eventType')}</span>
          <div className="chips" role="radiogroup" aria-label={t('f.eventType')}>
            {EVENT_TYPES.map((et) => (
              <button
                key={et.id}
                type="button"
                role="radio"
                aria-checked={q.eventType === et.id}
                className={cx('chip', q.eventType === et.id && 'on')}
                onClick={() =>
                  mut((d) => {
                    d.eventType = et.id;
                  })
                }
              >
                {pick(et.name, lang)}
              </button>
            ))}
          </div>
        </div>

        <div className="form-grid">
          <Field label={t('f.clientName')} error={errs.name}>
            {(id) => <input id={id} className="input" value={q.client.name} onChange={set('name')} autoComplete="off" placeholder="Rahul Patel" />}
          </Field>
          <Field label={t('f.couple')} hint={t('f.coupleHint')} optional>
            {(id) => <input id={id} className="input" value={q.client.couple} onChange={set('couple')} autoComplete="off" placeholder="Rahul & Priya" />}
          </Field>
          <Field label={t('f.phone')} error={errs.phone}>
            {(id) => <input id={id} className="input" type="tel" inputMode="tel" value={q.client.phone} onChange={set('phone')} placeholder="98765 43210" />}
          </Field>
          <Field label={t('f.email')} optional error={errs.email}>
            {(id) => <input id={id} className="input" type="email" inputMode="email" value={q.client.email} onChange={set('email')} placeholder="name@example.com" />}
          </Field>
          <Field label={t('f.city')} optional>
            {(id) => <input id={id} className="input" value={q.client.city} onChange={set('city')} placeholder="Rajkot" />}
          </Field>
          <Field label={t('f.address')} optional>
            {(id) => <input id={id} className="input" value={q.client.address} onChange={set('address')} />}
          </Field>
        </div>
      </div>

      <div className="card">
        <div className="form-grid form-grid-3">
          <Field label={t('f.quoteDate')}>
            {(id) => (
              <input
                id={id}
                type="date"
                className="input"
                value={q.quoteDate}
                onChange={(e) =>
                  mut((d) => {
                    d.quoteDate = e.target.value;
                  })
                }
              />
            )}
          </Field>
          <Field label={t('f.validUntil')}>
            {(id) => (
              <input
                id={id}
                type="date"
                className="input"
                value={q.validUntil}
                min={q.quoteDate}
                onChange={(e) =>
                  mut((d) => {
                    d.validUntil = e.target.value;
                  })
                }
              />
            )}
          </Field>
          <div className="field">
            <span className="field-label">{t('f.docLang')}</span>
            <Segmented<Lang>
              label={t('f.docLang')}
              value={q.docLang}
              onChange={(v) =>
                mut((d) => {
                  d.docLang = v;
                })
              }
              options={LANGS.map((l) => ({ value: l, label: LANG_LABEL[l] }))}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
