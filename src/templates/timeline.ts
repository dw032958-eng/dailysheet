import type { Painter } from "../core/render";
import { clipText, FONT_BODY, FONT_DISPLAY, pickDate } from "../core/draw";
import { cellAspectOf, clamp, groupByDay, ratiosOf } from "../core/layout";
import { isoDate } from "../core/doc";
import { emptyHint } from "./grid";

/**
 * 模板 C：按天时间轴（一周/一段时间的现场纪事）。
 * 左边一列放日期，右边按天铺照片；张数多时整体等比缩小，缩到看不清就截断并提示还有几天没放。
 */
export function timelineBody(p: Painter, y0: number, y1: number): void {
  const { pal, M, W } = p;
  const photos = p.doc.photos;
  const innerW = W - M * 2;
  if (!photos.length) {
    emptyHint(p, y0, y1, "把照片拖进来", "有拍摄时间的会按天自动分组");
    return;
  }

  const gap = Math.round(M * 0.3);
  const dateW = Math.round(M * 2.0);
  const photoX = M + dateW + gap;
  const photoW = W - M - photoX;

  const AR = cellAspectOf(ratiosOf(photos.map((x) => ({ w: x.img.naturalWidth, h: x.img.naturalHeight }))));
  const anyCaption = photos.some((x) => x.caption.trim());
  // 每行张数跟着「最大一天」走，否则 3 张的日子会在第 4 格留个洞
  const groupsRaw = groupByDay(photos, isoDate);
  const maxPerDay = groupsRaw.reduce((m, g) => Math.max(m, g.items.length), 1);
  const perRow = clamp(Math.min(maxPerDay, Math.floor((photoW + gap) / (150 + gap))), 2, 4);
  const tw = (photoW - gap * (perRow - 1)) / perRow;
  const th0 = tw * AR;
  const capH0 = anyCaption ? 30 : 0;

  let groups = groupsRaw;
  const groupGap = Math.round(M * 0.55);

  // 先算「原尺寸下需要多高」，再决定是否等比缩、缩到多小为止
  const measure = () => {
    let total = 0;
    groups.forEach((g, gi) => {
      const rows = Math.ceil(g.items.length / perRow);
      total += rows * (th0 + capH0) + (rows - 1) * gap;
      if (gi > 0) total += groupGap;
    });
    return total;
  };

  const avail = y1 - y0;
  // 有空就放大（最多 1.25 倍），没空才缩；缩到看不清就截断天数
  let scale = Math.min(1.25, avail / Math.max(1, measure()));
  if (scale < 0.42) {
    // 太多天了：只保留放得下的前几天，剩下的用一行字说明
    scale = 1;
    let keep = 0;
    let used = 0;
    for (const g of groups) {
      const rows = Math.ceil(g.items.length / perRow);
      const need = rows * (th0 + capH0) + (rows - 1) * gap + (keep ? groupGap : 0);
      if (used + need > avail) break;
      used += need;
      keep += 1;
    }
    groups = groups.slice(0, Math.max(1, keep));
  }

  const th = th0 * scale;
  const capH = capH0 * scale;
  const gGap = gap * Math.min(1, scale);
  const gg = groupGap * Math.min(1, scale);

  // 内容整体垂直居中，避免底部空一大块
  const used = groups.reduce((sum, g, gi) => {
    const rows = Math.ceil(g.items.length / perRow);
    return sum + rows * (th + capH) + (rows - 1) * gGap + (gi > 0 ? gg : 0);
  }, 0);
  let y = y0 + Math.max(0, (avail - used) / 2);
  groups.forEach((g, gi) => {
    if (gi > 0) y += gg;
    const rows = Math.ceil(g.items.length / perRow);
    const d = g.date === "undated" ? null : pickDate(g.date);
    const blockH = rows * (th + capH) + (rows - 1) * gGap;

    // 日期块（与整组同高，垂直居中一点，视觉上像一栏）
    if (d) {
      const ds = clamp(Math.round(th * 0.34), 22, 46);
      p.text(`${d.m}.${String(d.d).padStart(2, "0")}`, M, y + ds, {
        size: ds,
        family: FONT_DISPLAY,
        weight: 700,
        color: pal.ink,
      });
      p.text(`周${d.dow} · ${g.items.length} 张`, M, y + ds + Math.round(ds * 0.62), {
        size: clamp(Math.round(ds * 0.34), 11, 15),
        weight: 400,
        color: pal.muted,
      });
      p.ruleAt(M, y + ds + Math.round(ds * 1.1), Math.round(dateW * 0.6), 2);
    } else {
      p.text("无时间", M, y + 22, { size: 14, weight: 400, color: pal.muted });
    }

    g.items.forEach((ph, i) => {
      const c = i % perRow;
      const r = Math.floor(i / perRow);
      const x = photoX + c * (tw + gGap);
      const yy = y + r * (th + capH + gGap);
      p.img(x, yy, tw, th, ph.img, 2);
      if (capH > 12 && ph.caption.trim()) {
        p.text(clipText(p.ctx, ph.caption.trim(), tw - 2, 12 * scale + 1, 400, FONT_BODY), x, yy + th + 18 * scale, {
          size: 12 * scale + 1,
          weight: 400,
          color: pal.muted,
        });
      }
    });
    void blockH;
    y += blockH;
  });

  const shown = groups.reduce((n, g) => n + g.items.length, 0);
  if (shown < photos.length) {
    p.text(`另有 ${photos.length - shown} 张放不下，已省略`, W - M, y1, {
      size: 13,
      weight: 400,
      color: pal.muted,
      align: "right",
    });
  }
  void innerW;
}
