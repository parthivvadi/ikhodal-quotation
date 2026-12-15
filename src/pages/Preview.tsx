import { ArrowLeft, Download, Loader2, Pencil, Share2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, cx, Segmented, toast, useT } from '../components/ui';
import { QuoteDocument } from '../doc/QuoteDocument';
import { money } from '../lib/format';
import { LANG_SHORT, LANG_LABEL } from '../lib/i18n';
import { buildPdf, downloadBlob, pdfFileName, StalePagesError } from '../lib/pdf';
import { calculate } from '../lib/pricing';
import { go } from '../lib/router';
import { saveQuote, useQuotes, useSettings } from '../lib/store';
import { LANGS, STATUSES, type DocData, type Lang, type Quote, type Status } from '../lib/types';

/** True where the browser can hand a PDF file to the phone's share sheet. */
function canSharePdf() {
  try {
    return typeof navigator !== 'undefined' && !!navigator.canShare && navigator.canShare({ files: [new File([''], 'x.pdf', { type: 'application/pdf' })] });
  } catch {
    return false;
  }
}

export function Preview({ id }: { id: string }) {
  const { t } = useT();
  const settings = useSettings();
  const quote = useQuotes().find((q) => q.id === id);
  const stackRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const canShare = useMemo(canSharePdf, []);

  const data: DocData | null = useMemo(() => (quote ? { quote, studio: settings.studio, terms: settings.terms[quote.docLang] ?? '' } : null), [quote, settings.studio, settings.terms]);

  // The PDF for the current version of the quotation. Phones only allow sharing straight after a tap,
  // so on phones it is prepared in advance and the tap shares it at once.
  const version = quote ? `${quote.updatedAt}|${quote.docLang}|${JSON.stringify(settings.studio)}|${settings.terms[quote.docLang] ?? ''}` : '';
  const ready = useRef<{ version: string; blob: Blob } | null>(null);
  const latest = useRef(version);
  latest.current = version;
  const making = useRef<{ version: string; job: Promise<Blob | null> } | null>(null);

  const make = (): Promise<Blob | null> => {
    if (ready.current?.version === version) return Promise.resolve(ready.current.blob);
    if (making.current?.version === version) return making.current.job;
    const v = version;
    const job = (async () => {
      if (!stackRef.current) return null;
      try {
        const blob = await buildPdf(stackRef.current);
        ready.current = { version: v, blob };
        return blob;
      } catch (e) {
        // Pages replaced mid-way (language changed): not an error, the next attempt uses the new pages.
        if (!(e instanceof StalePagesError)) console.error(e);
        return null;
      } finally {
        if (making.current?.version === v) making.current = null;
      }
    })();
    making.current = { version: v, job };
    return job;
  };

  useEffect(() => {
    if (!canShare || !quote) return;
    // Let the pages and fonts settle, then prepare the PDF quietly.
    const timer = window.setTimeout(() => void make(), 1500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, canShare]);

  if (!quote || !data) {
    return (
      <div className="page">
        <p className="muted center pad">{t('notFound')}</p>
      </div>
    );
  }

  const c = calculate(quote);
  const fileName = pdfFileName(quote.number, quote.client.couple || quote.client.name);
  const update = (patch: Partial<Quote>) => saveQuote({ ...quote, ...patch });

  const onPdf = async () => {
    const instant = ready.current?.version === version ? ready.current.blob : null;
    if (!instant) setBusy(true);
    let blob = instant ?? (await make());
    // If the quotation changed while its PDF was being made, make it again from the current pages.
    if (!blob || ready.current?.version !== latest.current) {
      await new Promise((r) => setTimeout(r, 250));
      blob = ready.current?.version === latest.current ? ready.current.blob : await make();
    }
    setBusy(false);
    if (!blob) {
      toast(t('pv.pdfFail'));
      return;
    }
    if (!canShare) {
      downloadBlob(blob, fileName);
      return;
    }
    try {
      await navigator.share({ files: [new File([blob], fileName, { type: 'application/pdf' })], title: `${settings.studio.name} · ${quote.number}` });
      if (quote.status === 'draft') update({ status: 'sent' });
    } catch (e) {
      const name = (e as DOMException)?.name;
      // Too long after the tap for the phone to allow sharing: the PDF is ready now, so one more tap works.
      if (name === 'NotAllowedError') toast(t('pv.tapAgain'));
      else if (name !== 'AbortError') downloadBlob(blob, fileName);
    }
  };

  return (
    <div className="page preview">
      <div className="pv-bar no-print">
        <div className="pv-left">
          <button className="backlink" onClick={() => go('/')} aria-label={t('nav.quotes')}>
            <ArrowLeft size={17} /> <span className="hide-sm">{t('nav.quotes')}</span>
          </button>
          <div className="ed-id">
            <span className="ed-no">{quote.number}</span>
            <span className="ed-name">{quote.client.couple || quote.client.name || t('dash.unnamed')}</span>
          </div>
        </div>
        <div className="pv-right">
          <Segmented<Lang> size="sm" label={t('f.docLang')} value={quote.docLang} onChange={(v) => update({ docLang: v })} options={LANGS.map((l) => ({ value: l, label: <span title={LANG_LABEL[l]}>{LANG_SHORT[l]}</span> }))} />
          <select className={cx('input', 'status-select', `st-${quote.status}`)} aria-label={t('pv.status')} value={quote.status} onChange={(e) => update({ status: e.target.value as Status })}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </select>
          <Button variant="outline" size="sm" icon={<Pencil size={15} />} aria-label={t('pv.backToEdit')} title={t('pv.backToEdit')} onClick={() => go(`/q/${quote.id}?step=4`)}>
            {t('pv.backToEdit')}
          </Button>
        </div>
      </div>

      <div className="pv-layout">
        <div className="pv-doc">
          <QuoteDocument data={data} stackRef={stackRef} />
        </div>
        <aside className="pv-actions no-print">
          <div className="pv-total">
            <span>{t('sum.total')}</span>
            <b>{money(c.total)}</b>
            {c.received > 0 ? (
              <small>
                {t('sum.balance')} · {money(c.balance)}
              </small>
            ) : (
              c.advance > 0 &&
              quote.pricing.schedule.length > 1 && (
                <small>
                  {t('sum.advance')} · {money(c.advance)}
                </small>
              )
            )}
          </div>
          <Button variant="primary" size="lg" className="pv-pdf" icon={busy ? <Loader2 className="spin" size={18} /> : canShare ? <Share2 size={18} /> : <Download size={18} />} onClick={onPdf} disabled={busy}>
            {busy ? t('pv.generating') : canShare ? t('pv.sharePdf') : t('pv.download')}
          </Button>
        </aside>
      </div>
    </div>
  );
}
