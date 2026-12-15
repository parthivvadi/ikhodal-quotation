import { useT } from '../../components/ui';
import { DELIV_CATEGORIES, type LineItem } from '../../lib/types';
import { CustomItems, ServiceGroups, StepHead, type StepProps } from './shared';

export function StepDeliverables({ q, mut, settings }: StepProps) {
  const { t } = useT();
  const setItems = (fn: (items: LineItem[]) => LineItem[]) =>
    mut((d) => {
      d.deliverables = fn(d.deliverables);
    });
  return (
    <div className="step">
      <StepHead title={t('dl.title')} sub={t('dl.sub')} />
      <div className="card">
        <ServiceGroups categories={DELIV_CATEGORIES} settings={settings} items={q.deliverables} setItems={setItems} unit="item" />
        <CustomItems items={q.deliverables} setItems={setItems} title={t('ev.customItems')} addLabel={t('ev.customItem')} />
      </div>
    </div>
  );
}
