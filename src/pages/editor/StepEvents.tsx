import { ArrowDown, ArrowUp, CalendarPlus, ChevronDown, Copy, MapPin, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, confirmAsk, cx, Empty, Field, Modal, useT } from '../../components/ui';
import { addDays, fmtDate, money, uid } from '../../lib/format';
import { pick } from '../../lib/i18n';
import { sumLines } from '../../lib/pricing';
import { dayFromPreset } from '../../lib/store';
import { DAY_CATEGORIES, SLOTS, type EventDay, type LineItem } from '../../lib/types';
import { CustomItems, ServiceGroups, StepHead, type StepProps } from './shared';

export function StepEvents({ q, mut, settings }: StepProps) {
  const { t, lang } = useT();
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState('');
  const [open, setOpen] = useState<string | null>(() => (q.days.length === 1 ? q.days[0].uid : null));

  const addDay = (presetId?: string, name?: string) => {
    const preset = presetId ? settings.presets.find((p) => p.id === presetId) : undefined;
    const day = dayFromPreset(preset, name);
    const last = q.days[q.days.length - 1];
    if (last?.date) day.date = addDays(last.date, 1);
    mut((d) => {
      d.days.push(day);
    });
    setOpen(day.uid);
    setAdding(false);
    setCustom('');
    setTimeout(() => document.getElementById(`day-${day.uid}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  const patchDay = (id: string, fn: (d: EventDay) => void) =>
    mut((d) => {
      const day = d.days.find((x) => x.uid === id);
      if (day) fn(day);
    });

  return (
    <div className="step">
      <StepHead
        title={t('ev.title')}
        sub={t('ev.sub')}
        action={
          q.days.length > 0 && (
            <Button variant="primary" icon={<Plus size={18} />} onClick={() => setAdding(true)}>
              {t('ev.add')}
            </Button>
          )
        }
      />

      {q.days.length === 0 ? (
        <Empty
          icon={<CalendarPlus size={26} />}
          title={t('ev.empty')}
          sub={t('ev.emptySub')}
          action={
            <Button variant="primary" icon={<Plus size={18} />} onClick={() => setAdding(true)}>
              {t('ev.add')}
            </Button>
          }
        />
      ) : (
        <div className="days">
          {q.days.map((day, i) => {
            const isOpen = open === day.uid;
            const total = sumLines(day.items);
            const setItems = (fn: (items: LineItem[]) => LineItem[]) =>
              patchDay(day.uid, (d) => {
                d.items = fn(d.items);
              });
            return (
              <section className={cx('day', isOpen && 'open')} key={day.uid} id={`day-${day.uid}`}>
                <button type="button" className="day-head" onClick={() => setOpen(isOpen ? null : day.uid)} aria-expanded={isOpen}>
                  <span className="day-no">{String(i + 1).padStart(2, '0')}</span>
                  <span className="day-titles">
                    <span className="day-name">{pick(day.name, lang) || t('ev.day', { n: i + 1 })}</span>
                    <span className="day-meta">
                      {day.date ? fmtDate(day.date, lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : t('ev.dateTba')}
                      {' · '}
                      {t(`slot.${day.slot}`)}
                      {day.venue && (
                        <>
                          {' · '}
                          <MapPin size={12} className="inline-ico" />
                          {day.venue}
                        </>
                      )}
                    </span>
                    <span className="day-team">{day.items.length ? day.items.map((it) => `${pick(it.name, lang)}${it.qty > 1 ? ` ×${it.qty}` : ''}`).join(', ') : t('ev.noTeam')}</span>
                  </span>
                  <span className="day-total">{money(total)}</span>
                  <ChevronDown className="day-chev" size={20} />
                </button>

                {isOpen && (
                  <div className="day-body">
                    <div className="form-grid form-grid-4">
                      <Field label={t('ev.name')}>
                        {(id) => (
                          <input
                            id={id}
                            className="input"
                            value={pick(day.name, lang)}
                            onChange={(e) => {
                              const v = e.target.value;
                              patchDay(day.uid, (d) => {
                                d.name = { en: v, gu: v, hi: v };
                                d.presetId = undefined;
                              });
                            }}
                          />
                        )}
                      </Field>
                      <Field label={t('ev.date')}>
                        {(id) => (
                          <input
                            id={id}
                            type="date"
                            className="input"
                            value={day.date}
                            onChange={(e) => {
                              const v = e.target.value;
                              patchDay(day.uid, (d) => {
                                d.date = v;
                              });
                            }}
                          />
                        )}
                      </Field>
                      <Field label={t('ev.slot')}>
                        {(id) => (
                          <select
                            id={id}
                            className="input"
                            value={day.slot}
                            onChange={(e) => {
                              const v = e.target.value as EventDay['slot'];
                              patchDay(day.uid, (d) => {
                                d.slot = v;
                              });
                            }}
                          >
                            {SLOTS.map((s) => (
                              <option key={s} value={s}>
                                {t(`slot.${s}`)}
                              </option>
                            ))}
                          </select>
                        )}
                      </Field>
                      <Field label={t('ev.venue')} optional>
                        {(id) => (
                          <input
                            id={id}
                            className="input"
                            value={day.venue}
                            placeholder={t('ev.venuePh')}
                            onChange={(e) => {
                              const v = e.target.value;
                              patchDay(day.uid, (d) => {
                                d.venue = v;
                              });
                            }}
                          />
                        )}
                      </Field>
                    </div>

                    <ServiceGroups categories={DAY_CATEGORIES} settings={settings} items={day.items} setItems={setItems} unit="day" />
                    <CustomItems items={day.items} setItems={setItems} title={t('ev.customItems')} addLabel={t('ev.customItem')} />

                    <div className="day-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Copy size={15} />}
                        onClick={() => {
                          const copy: EventDay = { ...structuredClone(day), uid: uid('d'), date: day.date ? addDays(day.date, 1) : '' };
                          copy.items = copy.items.map((it) => ({ ...it, uid: uid('li') }));
                          mut((d) => {
                            d.days.splice(i + 1, 0, copy);
                          });
                          setOpen(copy.uid);
                        }}
                      >
                        {t('ev.dup')}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        iconOnly
                        aria-label={t('act.moveUp')}
                        title={t('act.moveUp')}
                        disabled={i === 0}
                        icon={<ArrowUp size={15} />}
                        onClick={() =>
                          mut((d) => {
                            [d.days[i - 1], d.days[i]] = [d.days[i], d.days[i - 1]];
                          })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        iconOnly
                        aria-label={t('act.moveDown')}
                        title={t('act.moveDown')}
                        disabled={i === q.days.length - 1}
                        icon={<ArrowDown size={15} />}
                        onClick={() =>
                          mut((d) => {
                            [d.days[i + 1], d.days[i]] = [d.days[i], d.days[i + 1]];
                          })
                        }
                      />
                      <span className="grow" />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="danger-hover"
                        icon={<Trash2 size={15} />}
                        onClick={async () => {
                          if (day.items.length && !(await confirmAsk(t('ev.confirmRemove', { n: pick(day.name, lang) }), true))) return;
                          mut((d) => {
                            d.days = d.days.filter((x) => x.uid !== day.uid);
                          });
                        }}
                      >
                        {t('ev.removeDay')}
                      </Button>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
          <button type="button" className="add-day" onClick={() => setAdding(true)}>
            <Plus size={18} /> {t('ev.add')}
          </button>
        </div>
      )}

      <Modal open={adding} onClose={() => setAdding(false)} title={t('ev.addTitle')} wide>
        <div className="preset-grid">
          {settings.presets.map((p) => (
            <button key={p.id} type="button" className="preset" onClick={() => addDay(p.id)}>
              {pick(p.name, lang)}
            </button>
          ))}
        </div>
        <form
          className="custom-event"
          onSubmit={(e) => {
            e.preventDefault();
            if (custom.trim()) addDay(undefined, custom.trim());
          }}
        >
          <Field label={t('ev.custom')}>
            {(id) => (
              <div className="inline-form">
                <input id={id} className="input" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={t('ev.customPh')} />
                <Button type="submit" variant="primary" disabled={!custom.trim()} icon={<Plus size={17} />}>
                  {t('act.add')}
                </Button>
              </div>
            )}
          </Field>
        </form>
      </Modal>
    </div>
  );
}
