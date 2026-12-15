import { BookmarkPlus, Check, Crown, Gem, Package, PenLine, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, confirmAsk, cx, Field, Modal, toast, useT } from '../../components/ui';
import { money } from '../../lib/format';
import { pick } from '../../lib/i18n';
import { calculate } from '../../lib/pricing';
import { buildFromPackage, packageFromQuote, updateSettings } from '../../lib/store';
import type { PackageTemplate, Tier } from '../../lib/types';
import { StepHead, type StepProps } from './shared';

const TIER_ICON: Record<Tier, typeof Star> = { silver: Star, gold: Crown, royal: Gem, custom: Package };

export function StepPackage({ q, mut, settings, goStep }: StepProps) {
  const { t, lang } = useT();
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const hasContent = q.days.length > 0 || q.deliverables.length > 0;

  const priced = useMemo(
    () =>
      settings.packages.map((p) => {
        const built = buildFromPackage(p, settings);
        const c = calculate({ ...q, ...built, extras: [], pricing: { ...q.pricing, mode: 'auto', discountMode: 'none', travel: 0 } });
        return { p, total: c.total, days: built.days.length, deliverables: built.deliverables.length };
      }),
    // Re-price when the rate card or tax settings change, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.packages, settings.rates, q.pricing.gst, q.pricing.gstRate, q.pricing.roundTo],
  );

  const apply = async (p: PackageTemplate) => {
    if (hasContent && q.packageId !== p.id && !(await confirmAsk(t('pkg.replace', { p: pick(p.name, lang) })))) return;
    if (q.packageId !== p.id || !hasContent) {
      const built = buildFromPackage(p, settings);
      mut((d) => {
        d.packageId = p.id;
        d.days = built.days;
        d.deliverables = built.deliverables;
        if (p.eventType) d.eventType = p.eventType;
      });
      toast(t('pkg.applied', { p: pick(p.name, lang) }));
    }
    goStep(2);
  };

  const scratch = async () => {
    if (hasContent && q.packageId && !(await confirmAsk(t('pkg.clear')))) return;
    if (q.packageId) {
      mut((d) => {
        d.packageId = undefined;
        d.days = [];
        d.deliverables = [];
      });
    }
    goStep(2);
  };

  const builtIn = priced.filter((x) => x.p.tier !== 'custom');
  const mine = priced.filter((x) => x.p.tier === 'custom');

  const card = ({ p, total, days, deliverables }: (typeof priced)[number]) => {
    const Icon = TIER_ICON[p.tier];
    const on = q.packageId === p.id;
    return (
      <button key={p.id} type="button" className={cx('pkg', `pkg-${p.tier}`, on && 'on')} onClick={() => apply(p)} aria-pressed={on}>
        <span className="pkg-badge">
          <Icon size={18} />
        </span>
        {on && (
          <span className="pkg-selected">
            <Check size={13} strokeWidth={3} /> {t('pkg.selected')}
          </span>
        )}
        <span className="pkg-name">{pick(p.name, lang)}</span>
        <span className="pkg-tag">{pick(p.tagline, lang)}</span>
        <span className="pkg-facts">
          <span>{t('pkg.events', { n: days })}</span>
          <span className="dot" />
          <span>{t('pkg.deliverables', { n: deliverables })}</span>
        </span>
        <span className="pkg-price">
          <small>{t('pkg.approx')}</small> {money(total)}
        </span>
        <span className="pkg-cta">{on ? t('act.next') : t('pkg.choose')} →</span>
      </button>
    );
  };

  return (
    <div className="step">
      <StepHead title={t('pkg.title')} sub={t('pkg.sub')} />
      <div className="pkg-grid">
        {builtIn.map(card)}
        <button type="button" className={cx('pkg', 'pkg-scratch', !q.packageId && hasContent && 'on')} onClick={scratch}>
          <span className="pkg-badge">
            <PenLine size={18} />
          </span>
          <span className="pkg-name">{t('pkg.scratch')}</span>
          <span className="pkg-tag">{t('pkg.scratchSub')}</span>
          <span className="pkg-cta">{t('pkg.choose')} →</span>
        </button>
      </div>

      {mine.length > 0 && (
        <>
          <h3 className="sub-title">{t('pkg.yours')}</h3>
          <div className="pkg-grid">{mine.map(card)}</div>
        </>
      )}

      {hasContent && (
        <div className="save-pkg">
          <Button
            variant="outline"
            icon={<BookmarkPlus size={17} />}
            onClick={() => {
              setName(q.client.couple || '');
              setTagline('');
              setSaveOpen(true);
            }}
          >
            {t('pkg.saveAs')}
          </Button>
        </div>
      )}

      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title={t('pkg.saveAs')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSaveOpen(false)}>
              {t('act.cancel')}
            </Button>
            <Button
              variant="primary"
              disabled={!name.trim()}
              onClick={() => {
                const p = packageFromQuote(q, name.trim(), tagline.trim());
                updateSettings((s) => ({ ...s, packages: [...s.packages, p] }));
                mut((d) => {
                  d.packageId = p.id;
                });
                setSaveOpen(false);
                toast(t('pkg.saved'));
              }}
            >
              {t('act.save')}
            </Button>
          </>
        }
      >
        <div className="stack">
          <Field label={t('pkg.saveName')}>{(id) => <input id={id} className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Gold + Pre-wedding" />}</Field>
          <Field label={t('pkg.saveTagline')} optional>
            {(id) => <input id={id} className="input" value={tagline} onChange={(e) => setTagline(e.target.value)} />}
          </Field>
        </div>
      </Modal>
    </div>
  );
}
