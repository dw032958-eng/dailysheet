import type { Painter } from "../core/render";
import { FONT_BODY, FONT_DISPLAY } from "../core/draw";
import { clamp, splitLines } from "../core/layout";

/** 模板 D：纯文字一页（没照片也能出东西，适合当会议纪要 / 心得 / 清单） */
export function noteBody(p: Painter, y0: number, y1: number): void {
  const { pal, M, W } = p;
  const innerW = W - M * 2;
  const lines = splitLines(p.doc.bullets, 12);
  const fields = p.doc.fields.filter((f) => f.label.trim() || f.value.trim());

  if (!lines.length) {
    // 没有要点就把字段列成清单，避免整页空白
    if (fields.length) {
      let y = y0 + 10;
      for (const f of fields) {
        p.text(f.label.trim() || "—", M, y, { size: 15, weight: 500, color: pal.muted, track: 1 });
        const end = p.para(f.value.trim() || "—", M, y + 34, innerW, {
          size: 26,
          weight: 600,
          color: pal.ink,
          lineH: 42,
          maxLines: 3,
        });
        y = end + 30;
        p.ruleAt(M, y, innerW, 1);
        y += 24;
        if (y > y1) break;
      }
      return;
    }
    p.text("写几句要记录的事", W / 2, (y0 + y1) / 2, {
      size: 24,
      weight: 500,
      color: pal.muted,
      align: "center",
    });
    return;
  }

  // 行数越多字号越小，保证不溢出
  const n = lines.length;
  const size = clamp(Math.round(((y1 - y0) / n) * 0.34), 18, 44);
  const lineH = size * 1.55;
  const numW = size * 1.4;
  let y = y0 + size;
  lines.forEach((ln, i) => {
    const num = String(i + 1).padStart(2, "0");
    p.text(num, M, y, { size: size * 0.5, family: FONT_DISPLAY, weight: 700, color: pal.accent });
    const end = p.para(ln, M + numW, y, innerW - numW, {
      size,
      weight: 500,
      family: FONT_BODY,
      color: pal.ink,
      lineH,
      maxLines: 3,
    });
    y = end + Math.round(lineH * 0.42);
    if (y > y1 - lineH) return;
  });
}
