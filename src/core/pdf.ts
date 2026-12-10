/**
 * 极简 PDF 写出器：把一张 canvas（JPEG）包成单页 A4 / 指定页面尺寸的 PDF。
 *
 * 为什么不引 jsPDF：我们只需要「一张图铺一页」这一件事，
 * 而 jsPDF 会给单文件版多塞 300KB+。这里手写 PDF 结构大约 100 行，
 * 用 DCTDecode 直接塞 JPEG 字节，浏览器和打印店都能正常打开。
 *
 * 结构（PDF 1.4）：
 *   1 Catalog → 2 Pages → 3 Page → 4 XObject(Image, DCTDecode) + 5 Contents
 */

const enc = new TextEncoder();

function ascii(s: string): Uint8Array {
  const a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 0xff;
  return a;
}

function num(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

export interface PdfPage {
  /** 页面尺寸，单位 pt（1pt = 1/72 inch）。A4 = 595.28 × 841.89 */
  width: number;
  height: number;
  /** 图片在页面上的留白（pt），默认 0（铺满） */
  margin?: number;
}

/**
 * 把 JPEG 字节包成单页 PDF。
 * 纯函数，不碰 DOM —— 方便单测。
 */
export function buildPdf(jpeg: Uint8Array, imgW: number, imgH: number, page: PdfPage): Uint8Array {
  const margin = page.margin ?? 0;
  const availW = Math.max(1, page.width - margin * 2);
  const availH = Math.max(1, page.height - margin * 2);
  const fit = Math.min(availW / imgW, availH / imgH);
  const w = imgW * fit;
  const h = imgH * fit;
  const x = (page.width - w) / 2;
  const y = (page.height - h) / 2;

  const content = `q\n${num(w)} 0 0 ${num(h)} ${num(x)} ${num(y)} cm\n/Im0 Do\nQ\n`;

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let cursor = 0;
  const push = (part: Uint8Array | string): void => {
    const bytes = typeof part === "string" ? ascii(part) : part;
    chunks.push(bytes);
    cursor += bytes.length;
  };
  const beginObj = (n: number): void => {
    offsets[n] = cursor;
    push(`${n} 0 obj\n`);
  };

  push("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");

  beginObj(1);
  push("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  beginObj(2);
  push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  beginObj(3);
  push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(page.width)} ${num(page.height)}] ` +
      `/Resources << /XObject << /Im0 4 0 R >> /ProcSet [/PDF /ImageC] >> /Contents 5 0 R >>\nendobj\n`,
  );

  beginObj(4);
  push(
    `<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
  );
  push(jpeg);
  push("\nendstream\nendobj\n");

  beginObj(5);
  const contentBytes = enc.encode(content) as Uint8Array;
  push(`<< /Length ${contentBytes.length} >>\nstream\n`);
  push(contentBytes);
  push("\nendstream\nendobj\n");

  const xrefAt = cursor;
  let xref = "xref\n0 6\n0000000000 65535 f \n";
  for (let i = 1; i <= 5; i++) xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  push(xref);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);

  const out = new Uint8Array(cursor);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

/** 从 canvas 直接生成 PDF Blob（默认 A4 满页） */
export async function pdfFromCanvas(
  canvas: HTMLCanvasElement,
  page: PdfPage = { width: 595.28, height: 841.89, margin: 0 },
  quality = 0.92,
): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error("canvas.toBlob failed");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const pdf = buildPdf(bytes, canvas.width, canvas.height, page);
  return new Blob([pdf as unknown as BlobPart], { type: "application/pdf" });
}
