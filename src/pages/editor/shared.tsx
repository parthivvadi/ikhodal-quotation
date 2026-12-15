import { Check, Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, cx, MoneyInput, Stepper, useT } from '../../components/ui';
import { money, uid } from '../../lib/format';
import { pick } from '../../lib/i18n';
import { lineFromRate } from '../../lib/store';
import { lineTotal } from '../../lib/pricing';
import type { Category, LineItem, Quote, RateItem, Settings } from '../../lib/types';

export type Mut = (fn: (d: Quote) => void) => void;
export interface StepProps {
  q: Quote;
  mut: Mut;
  settings: Settings;
  goStep: (n: number) => void;
}

export function StepHead({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="step-head">
      <div>
        <h2 className="step-title">{title}</h2>
        {sub && <p className="step-sub">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** One selectable service with quantity and editable price. */
export function ServiceTile({ rate, item, unit, onToggle, onChange }: { rate: Pick<RateItem, 'name' | 'price' | 'delivery'>; item?: LineItem; unit: 'day' | 'item'; onToggle: () => void; onChange: (patch: Partial<LineItem>) => void }) {
  const { t, lang } = useT();
  const on = !!item;
  const delivery = rate.delivery === undefined ? null : rate.delivery === 0 ? t('dl.sameDay') : t('dl.in', { n: rate.delivery });
  return (
    <div className={cx('svc', on && 'on')}>
      <button type="button" className="svc-toggle" onClick={onToggle} aria-pressed={on}>
        <span className="svc-check">{on && <Check size={14} strokeWidth={3} />}</span>
        <span className="svc-text">
          <span className="svc-name">{pick(rate.name, lang)}</span>
          <span className="svc-rate">
            {rate.price ? (
              <>
                {money(rate.price)} <small>{t(unit === 'day' ? 'unit.day' : 'unit.item')}</small>
              </>
            ) : (
              <span className="svc-incl">{t('included')}</span>
            )}
            {delivery && <small className="svc-deliv"> · {delivery}</small>}
          </span>
        </span>
      </button>
      {item && (
        <div className="svc-ctrl">
          <Stepper value={item.qty} onChange={(qty) => onChange({ qty })} label={pick(rate.name, lang)} />
          <MoneyInput className="money-sm" value={item.price} onChange={(price) => onChange({ price })} aria-label={t('st.price')} />
          <span className="svc-line">{item.price ? money(lineTotal(item)) : t('included')}</span>
        </div>
      )}
    </div>
  );
}

/** Rate-card services of some categories, toggled into/out of a list of line items. */
export function ServiceGroups({ categories, settings, items, setItems, unit }: { categories: Category[]; settings: Settings; items: LineItem[]; setItems: (fn: (items: LineItem[]) => LineItem[]) => void; unit: 'day' | 'item' }) {
  const { t } = useT();
  return (
    <>
      {categories.map((cat) => {
        const rates = settings.rates.filter((r) => r.category === cat && r.active);
        // Items from services that were since removed from the rate card stay visible.
        const orphans = items.filter((i) => i.category === cat && i.rateId && !rates.some((r) => r.id === i.rateId));
        if (!rates.length && !orphans.length) return null;
        const count = items.filter((i) => i.category === cat).length;
        return (
          <div className="svc-group" key={cat}>
            <div className="svc-group-head">
              <span>{t(`cat.${cat}`)}</span>
              {count > 0 && <span className="svc-count">{t('ev.selected', { n: count })}</span>}
            </div>
            <div className="svc-grid">
              {rates.map((r) => {
                const item = items.find((i) => i.rateId === r.id);
                return (
                  <ServiceTile
                    key={r.id}
                    rate={r}
                    item={item}
                    unit={unit}
                    onToggle={() => setItems((list) => (item ? list.filter((i) => i.uid !== item.uid) : [...list, lineFromRate(r)]))}
                    onChange={(patch) => setItems((list) => list.map((i) => (i.uid === item!.uid ? { ...i, ...patch } : i)))}
                  />
                );
              })}
              {orphans.map((o) => (
                <ServiceTile
                  key={o.uid}
                  rate={o}
                  item={o}
                  unit={unit}
                  onToggle={() => setItems((list) => list.filter((i) => i.uid !== o.uid))}
                  onChange={(patch) => setItems((list) => list.map((i) => (i.uid === o.uid ? { ...i, ...patch } : i)))}
                />
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** Free-form items: name, qty, price. */
export function CustomItems({ items, setItems, title, addLabel, withQty = true, placeholder }: { items: LineItem[]; setItems: (fn: (items: LineItem[]) => LineItem[]) => void; title?: string; addLabel: string; withQty?: boolean; placeholder?: string }) {
  const { t, lang } = useT();
  const custom = items.filter((i) => !i.rateId);
  return (
    <div className="svc-group">
      {title && custom.length > 0 && (
        <div className="svc-group-head">
          <span>{title}</span>
        </div>
      )}
      {custom.map((it) => (
        <div className="custom-row" key={it.uid}>
          <input
            className="input"
            value={pick(it.name, lang)}
            placeholder={placeholder ?? t('ev.itemName')}
            aria-label={t('ev.itemName')}
            onChange={(e) => {
              const v = e.target.value;
              setItems((list) => list.map((i) => (i.uid === it.uid ? { ...i, name: { en: v } } : i)));
            }}
          />
          {withQty && <Stepper value={it.qty} onChange={(qty) => setItems((list) => list.map((i) => (i.uid === it.uid ? { ...i, qty } : i)))} />}
          <MoneyInput className="money-sm" value={it.price} aria-label={t('st.price')} onChange={(price) => setItems((list) => list.map((i) => (i.uid === it.uid ? { ...i, price } : i)))} />
          <Button variant="ghost" size="sm" iconOnly className="danger-hover" aria-label={t('act.remove')} title={t('act.remove')} icon={<Trash2 size={16} />} onClick={() => setItems((list) => list.filter((i) => i.uid !== it.uid))} />
        </div>
      ))}
      <Button variant="ghost" size="sm" className="add-link" icon={<Plus size={16} />} onClick={() => setItems((list) => [...list, { uid: uid('li'), name: { en: '' }, qty: 1, price: 0 }])}>
        {addLabel}
      </Button>
    </div>
  );
}
