import { Eye, Plus, Trash2 } from 'lucide-react';
import { Button, cx, Field, MoneyInput, NumberInput, Segmented, Switch, useT } from '../../components/ui';
import { money, uid } from '../../lib/format';
import { pick } from '../../lib/i18n';
import { calculate } from '../../lib/pricing';
import { go } from '../../lib/router';
import type { DiscountMode, LineItem, PriceMode } from '../../lib/types';
import { CustomItems, StepHead, type StepProps } from './shared';

export function StepPricing({ q, mut }: StepProps) {
  const { t } = useT();
  const c = calculate(q);
  const p = q.pricing;
  const set = (fn: (pr: typeof p) => void) =>
    mut((d) => {
      fn(d.pricing);
    });

  const isPkg = p.mode === 'package';
  // What the picked services add up to at rate-card prices, shown as a guide for a package price.
  const byRates = isPkg ? calculate({ ...q, pricing: { ...p, mode: 'auto' } }) : c;
  const finalTooHigh = p.discountMode === 'final' && p.discountValue > c.subtotal * (1 + (p.gst ? p.gstRate / 100 : 0));

  return (
    <div className="step">
      <StepHead title={t('pr.title')} sub={t('pr.sub')} />

      <div className="card">
        <h3 className="card-title">{t('pr.method')}</h3>
        <Segmented<PriceMode>
          label={t('pr.method')}
          value={p.mode ?? 'auto'}
          onChange={(v) =>
            set((pr) => {
              pr.mode = v;
              if (v === 'package' && !pr.packagePrice) pr.packagePrice = c.total;
            })
          }
          options={[
            { value: 'auto', label: t('pr.auto') },
            { value: 'package', label: t('pr.package') },
          ]}
        />
        <p className="help">{isPkg ? t('pr.packageHint') : t('pr.autoHint')}</p>
        {isPkg && (
          <div className="form-grid">
            <Field label={t('pr.packagePrice')} hint={byRates.total > 0 ? t('pr.servicesWorth', { v: money(byRates.total) }) : undefined}>
              {(id) => (
                <MoneyInput
                  id={id}
                  value={p.packagePrice ?? 0}
                  placeholder="2,50,000"
                  onChange={(n) =>
                    set((pr) => {
                      pr.packagePrice = n;
                    })
                  }
                />
              )}
            </Field>
          </div>
        )}
      </div>

      {!isPkg && (
      <>
      <div className="card">
        <h3 className="card-title">{t('pr.discount')}</h3>
        <Segmented<DiscountMode>
          label={t('pr.discount')}
          value={p.discountMode}
          onChange={(v) =>
            set((pr) => {
              pr.discountMode = v;
              pr.discountValue = v === 'final' ? c.total : 0;
            })
          }
          options={[
            { value: 'none', label: t('pr.none') },
            { value: 'pct', label: t('pr.pct') },
            { value: 'flat', label: t('pr.flat') },
            { value: 'final', label: t('pr.final') },
          ]}
        />
        {p.discountMode !== 'none' && (
          <div className="discount-row">
            {p.discountMode === 'pct' ? (
              <NumberInput
                aria-label={t('pr.pct')}
                value={p.discountValue}
                max={100}
                suffix="%"
                onChange={(n) =>
                  set((pr) => {
                    pr.discountValue = n;
                  })
                }
              />
            ) : (
              <MoneyInput
                aria-label={t('pr.flat')}
                value={p.discountValue}
                onChange={(n) =>
                  set((pr) => {
                    pr.discountValue = n;
                  })
                }
              />
            )}
            <div className="discount-out">
              <span>{t('sum.discount')}</span>
              <b>− {money(c.discount)}</b>
            </div>
          </div>
        )}
        {p.discountMode === 'final' && <p className={cx('help', finalTooHigh && 'warn')}>{finalTooHigh ? t('pr.finalHigh') : t('pr.finalHint')}</p>}
      </div>

      <div className="card">
        <h3 className="card-title">{t('pr.charges')}</h3>
        <div className="form-grid">
          <Field label={t('pr.travel')} optional>
            {(id) => (
              <MoneyInput
                id={id}
                value={p.travel}
                onChange={(n) =>
                  set((pr) => {
                    pr.travel = n;
                  })
                }
              />
            )}
          </Field>
        </div>
        <CustomItems
          items={q.extras}
          withQty={false}
          placeholder={t('pr.chargePh')}
          addLabel={t('pr.addCharge')}
          setItems={(fn: (items: LineItem[]) => LineItem[]) =>
            mut((d) => {
              d.extras = fn(d.extras);
            })
          }
        />
      </div>

      <div className="card">
        <h3 className="card-title">{t('pr.tax')}</h3>
        <div className="tax-row">
          <Switch
            checked={p.gst}
            onChange={(v) =>
              set((pr) => {
                pr.gst = v;
              })
            }
            label={t('pr.gst')}
          />
          {p.gst && (
            <NumberInput
              className="numin-sm"
              aria-label="GST %"
              value={p.gstRate}
              max={28}
              suffix="%"
              onChange={(n) =>
                set((pr) => {
                  pr.gstRate = n;
                })
              }
            />
          )}
        </div>
        <div className="field">
          <span className="field-label">{t('pr.round')}</span>
          <Segmented<number>
            size="sm"
            label={t('pr.round')}
            value={p.roundTo}
            onChange={(v) =>
              set((pr) => {
                pr.roundTo = v;
              })
            }
            options={[
              { value: 0, label: t('pr.exact') },
              { value: 100, label: '₹100' },
              { value: 500, label: '₹500' },
              { value: 1000, label: '₹1,000' },
            ]}
          />
        </div>
      </div>
      </>
      )}

      <div className="card">
        <h3 className="card-title">{t('pr.schedule')}</h3>
        <div className="stages">
          {p.schedule.map((st, i) => (
            <div className="stage-row" key={st.uid}>
              <span className="stage-no">{i + 1}</span>
              <input
                className="input"
                value={pick(st.label, q.docLang)}
                placeholder={t('pr.stagePh')}
                aria-label={t('pr.stagePh')}
                onChange={(e) => {
                  const v = e.target.value;
                  set((pr) => {
                    pr.schedule[i].label = { ...pr.schedule[i].label, [q.docLang]: v };
                  });
                }}
              />
              <NumberInput
                className="numin-sm"
                aria-label="%"
                value={st.pct}
                max={100}
                suffix="%"
                onChange={(n) =>
                  set((pr) => {
                    pr.schedule[i].pct = n;
                  })
                }
              />
              <span className="stage-amt">{money(c.stages[i]?.amount ?? 0)}</span>
              <Button
                variant="ghost"
                size="sm"
                iconOnly
                className="danger-hover"
                aria-label={t('act.remove')}
                icon={<Trash2 size={16} />}
                onClick={() =>
                  set((pr) => {
                    pr.schedule.splice(i, 1);
                  })
                }
              />
            </div>
          ))}
        </div>
        {c.scheduleSum !== 100 && p.schedule.length > 0 && <p className="help warn">{t('pr.scheduleWarn', { n: c.scheduleSum })}</p>}
        <Button
          variant="ghost"
          size="sm"
          className="add-link"
          icon={<Plus size={16} />}
          onClick={() =>
            set((pr) => {
              pr.schedule.push({ uid: uid('st'), label: { en: '' }, pct: Math.max(0, 100 - c.scheduleSum) });
            })
          }
        >
          {t('pr.addStage')}
        </Button>
      </div>

      <div className="card">
        <h3 className="card-title">{t('pr.booking')}</h3>
        <div className="form-grid">
          <Field label={t('pr.received')} optional hint={c.received > 0 ? `${t('sum.balance')}: ${money(c.balance)}` : t('pr.receivedHint')}>
            {(id) => (
              <MoneyInput
                id={id}
                value={p.received ?? 0}
                placeholder="50,000"
                onChange={(n) =>
                  set((pr) => {
                    pr.received = n;
                  })
                }
              />
            )}
          </Field>
        </div>
        <Switch
          checked={!!p.hardDisk}
          onChange={(v) =>
            set((pr) => {
              pr.hardDisk = v;
            })
          }
          label={t('pr.hdd')}
          hint={t('pr.hddHint')}
        />
      </div>

      <div className="card">
        <h3 className="card-title">{t('pr.display')}</h3>
        {!isPkg && (
          <Switch
            checked={p.showItemPrices}
            onChange={(v) =>
              set((pr) => {
                pr.showItemPrices = v;
              })
            }
            label={t('pr.showPrices')}
            hint={t('pr.showPricesHint')}
          />
        )}
        <Field label={t('pr.notes')} optional>
          {(id) => (
            <textarea
              id={id}
              className="input textarea"
              rows={3}
              value={q.notes}
              placeholder={t('pr.notesPh')}
              onChange={(e) => {
                const v = e.target.value;
                mut((d) => {
                  d.notes = v;
                });
              }}
            />
          )}
        </Field>
      </div>

      <div className="final-cta">
        <div>
          <span>{t('sum.total')}</span>
          <b>{money(c.total)}</b>
        </div>
        <Button variant="gold" size="lg" icon={<Eye size={19} />} onClick={() => go(`/q/${q.id}/preview`)}>
          {t('pr.previewBtn')}
        </Button>
      </div>
    </div>
  );
}
