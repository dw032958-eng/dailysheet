import type { Painter } from "../core/render";
import { clipText, FONT_BODY } from "../core/draw";
import { clamp } from "../core/layout";
import { emptyHint } from "./grid";

/** 模板 B：主图焦点（一张大图讲清楚，下面一排缩略图） */
export function heroBody(p: Painter, y0: number, y1: number): void {
  const { pal, M, W } = p;
  const photos = p.doc.photos;
  const innerW = W - M * 2;
  const gap = Math.round(M * 0.3);

  if (!photos.length) {
    emptyHint(p, y0, y1, "把照片拖进来", "第一张当作主图，其余排在下面");
    return;
  }

  const thumbs = photos.slice(1, 5);
  const thumbH = thumbs.length ? clamp(Math.round((y1 - y0) * 0.2), 96, 190) : 0;
  // 一排四张缩略图时不再写字幕：那是索引，不是正文；三张以内才给说明
  const thumbCapH = thumbs.length <= 3 && thumbH >= 128 && thumbs.some((t) => t.caption.trim()) ? 26 : 0;
  const heroH = y1 - y0 - (thumbs.length ? thumbH + thumbCapH + gap * 2 : 0);
  const heroW = innerW;
  const heroY = y0;

  const main = photos[0];
  p.img(M, heroY, heroW, heroH, main.img, 3);

  // 底部压一层渐变，保证说明文字在任何照片上都读得清
  const ctx = p.ctx;
  const grad = ctx.createLinearGradient(0, heroY + heroH - heroH * 0.45, 0, heroY + heroH);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.72)");
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(M, heroY + heroH - heroH * 0.45, heroW, heroH * 0.45);
  ctx.restore();

  p.box(M + 24, heroY + 24, 46, 24, pal.accent, 0);
  p.text("01", M + 33, heroY + 41, { size: 12, weight: 700, color: pal.onAccent, track: 1 });

  const cap = main.caption.trim();
  const capSize = clamp(Math.round(heroH * 0.055), 20, 34);
  if (cap) {
    p.text(clipText(ctx, cap, heroW - 48, capSize, 600, FONT_BODY), M + 24, heroY + heroH - 30, {
      size: capSize,
      weight: 600,
      color: "#ffffff",
    });
  }

  if (!thumbs.length) return;

  const rowY = heroY + heroH + gap * 2;
  const tw = (innerW - gap * (thumbs.length - 1)) / thumbs.length;
  const th = Math.min(thumbH, tw * 1.5);
  thumbs.forEach((ph, i) => {
    const x = M + i * (tw + gap);
    p.img(x, rowY, tw, th, ph.img, 2);
    p.box(x, rowY, 38, 20, pal.ink, 0);
    p.text(String(i + 2).padStart(2, "0"), x + 8, rowY + 14, { size: 10, weight: 600, color: pal.paper, track: 1 });
    if (thumbCapH && ph.caption.trim()) {
      p.text(clipText(ctx, ph.caption.trim(), tw - 2, 13, 400, FONT_BODY), x, rowY + th + 20, {
        size: 13,
        weight: 400,
        color: pal.muted,
      });
    }
  });
}
