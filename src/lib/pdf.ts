/**
 * Builds an A4 PDF from the rendered quotation pages.
 *
 * Pages are rendered by the browser (so Gujarati and Hindi shape correctly),
 * captured at high resolution and placed one per A4 page. Links (phone,
 * WhatsApp, Instagram, map) stay clickable in the PDF.
 */
/** Thrown when the pages changed (e.g. language switched) while the PDF was being made. */
export class StalePagesError extends Error {
  constructor() {
    super('The quotation pages changed while the PDF was being made');
    this.name = 'StalePagesError';
  }
}

export async function buildPdf(container: HTMLElement): Promise<Blob> {
  const [{ toJpeg, getFontEmbedCSS }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
  await document.fonts.ready;

  const pages = Array.from(container.querySelectorAll<HTMLElement>('.doc-page'));
  if (!pages.length) throw new Error('No pages to export');

  const fontEmbedCSS = await getFontEmbedCSS(container);
  const opts = { pixelRatio: 2.5, quality: 0.9, backgroundColor: '#ffffff', fontEmbedCSS, cacheBust: false };

  // Safari sometimes paints images/fonts only on the second capture.
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  if (isSafari) await toJpeg(pages[0], opts);

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  const W = 210;
  const H = 297;
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    if (!page.isConnected) throw new StalePagesError();
    const img = await toJpeg(page, opts);
    if (i > 0) pdf.addPage();
    pdf.addImage(img, 'JPEG', 0, 0, W, H, undefined, 'FAST');

    // Re-create clickable links on top of the image.
    const box = page.getBoundingClientRect();
    if (!page.isConnected || box.width <= 0 || box.height <= 0) throw new StalePagesError();
    page.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      const r = a.getBoundingClientRect();
      const rect = [((r.left - box.left) / box.width) * W, ((r.top - box.top) / box.height) * H, (r.width / box.width) * W, (r.height / box.height) * H];
      if (rect.every(Number.isFinite) && rect[2] > 0 && rect[3] > 0) pdf.link(rect[0], rect[1], rect[2], rect[3], { url: href });
    });
  }
  return pdf.output('blob');
}

export function pdfFileName(number: string, client: string) {
  const who = client.trim().replace(/[^\p{L}\p{N}\s&-]/gu, '').replace(/\s+/g, '-');
  return `${number}${who ? '-' + who : ''}.pdf`;
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
