import { describe, expect, it } from "vitest";
import { buildPdf } from "../src/core/pdf";

const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 0xff, 0xd9]);

function text(bytes: Uint8Array): string {
  return new TextDecoder("latin1").decode(bytes);
}

function indexOfBytes(hay: Uint8Array, needle: Uint8Array): number {
  outer: for (let i = 0; i + needle.length <= hay.length; i++) {
    for (let j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer;
    return i;
  }
  return -1;
}

const A4 = { width: 595.28, height: 841.89 };

describe("PDF 写出器", () => {
  it("结构完整：有 header / 五对象 / xref / trailer", () => {
    const pdf = text(buildPdf(fakeJpeg, 2000, 2800, A4));
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
    for (const obj of ["1 0 obj", "2 0 obj", "3 0 obj", "4 0 obj", "5 0 obj"]) {
      expect(pdf).toContain(obj);
    }
    expect(pdf.match(/endobj/g)?.length).toBe(5);
    expect(pdf).toContain("/Filter /DCTDecode");
    expect(pdf).toContain("/Type /Catalog");
    expect(pdf).toContain("/Count 1");
  });

  it("startxref 指向真正的 xref 表", () => {
    const pdf = text(buildPdf(fakeJpeg, 1000, 1000, A4));
    const at = Number(/startxref\s+(\d+)/.exec(pdf)?.[1]);
    expect(Number.isFinite(at)).toBe(true);
    expect(pdf.slice(at, at + 4)).toBe("xref");
  });

  it("xref 里每个对象的偏移量都落在 'N 0 obj' 上", () => {
    const bytes = buildPdf(fakeJpeg, 1200, 1600, A4);
    const pdf = text(bytes);
    const table = /xref\n0 6\n([\s\S]*?)trailer/.exec(pdf)?.[1] ?? "";
    const rows = table.trim().split("\n");
    expect(rows).toHaveLength(6);
    for (let i = 1; i <= 5; i++) {
      const offset = Number(rows[i].slice(0, 10));
      expect(pdf.slice(offset, offset + String(i).length + 6)).toBe(`${i} 0 obj`);
    }
  });

  it("页面尺寸写进 MediaBox，图片按比例居中", () => {
    const pdf = text(buildPdf(fakeJpeg, 2000, 1000, A4));
    expect(pdf).toContain("/MediaBox [0 0 595.28 841.89]");
    // 2:1 的图放进 A4：宽度铺满 595.28，高度 297.64，垂直居中 → y ≈ 272.12
    const cm = /([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm/.exec(pdf);
    expect(cm).toBeTruthy();
    expect(Number(cm![1])).toBeCloseTo(595.28, 1);
    expect(Number(cm![2])).toBeCloseTo(297.64, 1);
  });

  it("图片字节被原样嵌入", () => {
    const bytes = buildPdf(fakeJpeg, 300, 300, A4);
    expect(indexOfBytes(bytes, fakeJpeg)).toBeGreaterThan(0);
  });
});
