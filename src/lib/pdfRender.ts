import jsPDF from "jspdf";

/** Shared look for every PDF the app exports. */
export const PDF_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;600;700&display=swap');
  * { font-family: 'Noto Sans Arabic', 'Segoe UI', Tahoma, sans-serif !important; box-sizing: border-box; }
  .head { display: flex; align-items: center; justify-content: space-between; padding-bottom: 14px; border-bottom: 1px solid #E7E1D8; }
  .head h1 { margin: 0; font-size: 22px; font-weight: 700; line-height: 1.6; }
  .head p { margin: 2px 0 0; font-size: 12px; color: #8A8178; line-height: 1.7; }
  .chips { margin: 14px 0 0; font-size: 12px; color: #8A8178; line-height: 2.2; }
  .chip { color: #2B2420; font-weight: 600; }
  .chip + .chip::before { content: ' · '; color: #A39A90; font-weight: 400; }
  .stats { display: flex; gap: 10px; margin: 16px 0 6px; }
  .stat { flex: 1; border: 1px solid #E7E1D8; border-radius: 10px; padding: 10px 12px; }
  .stat-label { font-size: 11px; color: #8A8178; line-height: 1.7; }
  .stat-value { font-size: 17px; font-weight: 700; margin-top: 2px; line-height: 1.6; direction: ltr; text-align: right; }
  h2 { font-size: 14px; font-weight: 700; margin: 22px 0 8px; color: #2B2420; line-height: 1.6; }
  table { width: 100%; border-collapse: collapse; }
  th { font-size: 11px; font-weight: 600; color: #8A8178; text-align: right; padding: 7px 6px; border-bottom: 1px solid #D9D2C7; line-height: 1.7; }
  td { font-size: 11.5px; padding: 7px 6px; border-bottom: 1px solid #F0EBE4; vertical-align: top; line-height: 1.7; }
  td.num { text-align: left; direction: ltr; white-space: nowrap; }
  th.num { text-align: left; white-space: nowrap; }
  td.muted { color: #8A8178; white-space: nowrap; }
  tr.total td { font-weight: 700; border-top: 1px solid #D9D2C7; border-bottom: none; padding-top: 9px; }
  .bar { height: 6px; background: #F2EDE6; border-radius: 3px; overflow: hidden; }
  .bar span { display: block; height: 100%; background: #C9A15A; }
  .footer { margin-top: 24px; font-size: 10px; color: #A39A90; text-align: center; line-height: 1.7; }
`;

export const shortDate = (d: string) => {
  const x = new Date(d);
  return isNaN(x.getTime()) ? d : `${x.getDate()}/${x.getMonth() + 1}/${x.getFullYear()}`;
};

export const escapeHtml = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/**
 * Renders HTML (built with PDF_STYLES) to an A4 PDF and downloads it.
 * Pages break only between table rows / sections, so no row is ever cut in half or repeated.
 */
export async function renderHtmlToPdf(innerHtml: string, fileName: string) {
  const container = document.createElement("div");
  container.style.cssText =
    "position: fixed; left: -9999px; top: 0; width: 800px; background: #fff; padding: 36px 40px; direction: rtl; text-align: right; color: #2B2420;";
  container.innerHTML = `<style>${PDF_STYLES}</style>${innerHtml}`;
  document.body.appendChild(container);

  try {
    await document.fonts.ready;
    await Promise.all(
      Array.from(container.querySelectorAll("img")).map((img) =>
        img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = () => r(null); }),
      ),
    );
    await new Promise((r) => setTimeout(r, 300));

    // Safe places to end a page: under any row, heading or block
    const top = container.getBoundingClientRect().top;
    const breakPoints = Array.from(container.querySelectorAll("tr, h2, .head, .chips, .stats"))
      .map((el) => (el as HTMLElement).getBoundingClientRect().bottom - top)
      .sort((a, b) => a - b);

    const html2canvas = (await import("html2canvas")).default;
    const scale = 2;
    const canvas = await html2canvas(container, { scale, useCORS: true, allowTaint: true, backgroundColor: "#ffffff" });

    const pdf = new jsPDF("p", "mm", "a4");
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const pxPerMm = canvas.width / (pdfWidth - margin * 2);
    const pageImgHeight = (pdfHeight - margin * 2) * pxPerMm;
    const breaks = breakPoints.map((b) => b * scale);

    let position = 0;
    let first = true;
    while (position < canvas.height - 1) {
      let end = Math.min(position + pageImgHeight, canvas.height);
      if (end < canvas.height) {
        const fits = breaks.filter((b) => b > position + pageImgHeight * 0.4 && b <= end);
        if (fits.length) end = fits[fits.length - 1];
      }
      const sliceHeight = Math.max(1, Math.round(end - position));
      const page = document.createElement("canvas");
      page.width = canvas.width;
      page.height = sliceHeight;
      const ctx = page.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, page.width, sliceHeight);
        ctx.drawImage(canvas, 0, position, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);
      }
      if (!first) pdf.addPage();
      pdf.addImage(page.toDataURL("image/jpeg", 0.92), "JPEG", margin, margin, pdfWidth - margin * 2, sliceHeight / pxPerMm);
      first = false;
      position = end;
    }

    pdf.save(fileName);
  } finally {
    container.remove();
  }
}
