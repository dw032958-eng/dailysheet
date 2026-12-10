import type { Painter } from "../core/render";
import { cellAspectOf, planGrid, ratiosOf, clamp } from "../core/layout";
import { clipText, FONT_BODY } from "../core/draw";

/** 模板 A：照片网格（最常用，6–9 张一页） */
export function gridBody(p: Painter, y0: number, y1: number): void {
  const { pal, M, W } = p;
  const photos = p.doc.photos;
  const innerW = W - M * 2;
  const gap = Math.round(M * 0.3);

  if (!photos.length) {
    emptyHint(p, y0, y1, "把照片拖进来", "支持 JPG / PNG / WebP / HEIC，照片不出这台电脑");
    return;
  }

  const ratios = ratiosOf(photos.map((x) => ({ w: x.img.naturalWidth, h: x.img.naturalHeight })));
  const AR = cellAspectOf(ratios);
  const anyCaption = photos.some((x) => x.caption.trim());
  const capH = anyCaption ? 34 : 0;
  const plan = planGrid(photos.length, innerW, y1 - y0, gap, capH, AR);

  // 整体垂直居中，避免上方留一大块空
  const usedH = plan.rows * (plan.ch + capH) + (plan.rows - 1) * gap;
  let y = y0 + Math.max(0, (y1 - y0 - usedH) / 2);

  photos.forEach((ph, i) => {
    const c = i % plan.cols;
    const r = Math.floor(i / plan.cols);
    const x = M + c * (plan.cw + gap);
    const yy = y + r * (plan.ch + capH + gap);
    p.img(x, yy, plan.cw, plan.ch, ph.img, 2);
    p.box(x, yy, 44, 22, pal.ink, 0);
    p.text(String(i + 1).padStart(2, "0"), x + 9, yy + 16, { size: 11, weight: 600, color: pal.paper, track: 1 });
    if (capH && plan.cw >= 120 && ph.caption.trim()) {
      p.text(clipText(p.ctx, ph.caption.trim(), plan.cw - 2, 14, 400, FONT_BODY), x, yy + plan.ch + 22, {
        size: 14,
        weight: 400,
        color: pal.muted,
      });
    }
  });
}

export function emptyHint(p: Painter, y0: number, y1: number, zh: string, en: string): void {
  const { pal, M, W } = p;
  const w = W - M * 2;
  const h = clamp(y1 - y0, 320, 640);
  const y = y0 + Math.max(0, (y1 - y0 - h) / 2);
  p.box(M, y, w, h, "rgba(0,0,0,0.035)", 4);
  p.ctx.save();
  p.ctx.strokeStyle = pal.line;
  p.ctx.setLineDash([8, 8]);
  p.ctx.strokeRect(M + 1, y + 1, w - 2, h - 2);
  p.ctx.restore();
  p.text(zh, W / 2, y + h / 2 - 6, { size: 26, weight: 600, color: pal.ink, align: "center" });
  p.text(en, W / 2, y + h / 2 + 30, { size: 14, weight: 400, color: pal.muted, align: "center" });
}
