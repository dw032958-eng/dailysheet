import type { Painter } from "../core/render";
import { clamp, groupByDay } from "../core/layout";
import { isoDate } from "../core/doc";
import { clipText, FONT_BODY } from "../core/draw";
import { emptyHint } from "./grid";

const WEEKDAY = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const WEEKDAY_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * 模板 E：周报（7 天 × 每天一条）
 * 左边是「日 / 星期 / 张数」，右边是当天最多 3 张缩略图。
 * 比时间轴更适合「一周里每天都有东西要交代」的场合：行高固定，扫一眼就知道哪天干了什么。
 */
export function weekBody(p: Painter, y0: number, y1: number): void {
  const { pal, pal: _p, M, W } = p;
  const photos = p.doc.photos;
  if (!photos.length) {
    emptyHint(p, y0, y1, "一周的照片都放进来", "有拍摄时间的会按天各占一行");
    return;
  }

  const gap = Math.round(M * 0.34);
  const groups = groupByDay(photos, isoDate).slice(-7);
  const rows = groups.length;
  const dateW = Math.round(M * 1.9);
  const photoX = M + dateW + gap;
  const photoW = W - M - photoX;

  const rowH = clamp((y1 - y0 - gap * (rows - 1)) / Math.max(rows, 1), 96, 300);
  const usedH = rows * rowH + gap * (rows - 1);
  let y = y0 + Math.max(0, (y1 - y0 - usedH) / 2);

  groups.forEach((g, r) => {
    const d = new Date(`${g.date}T09:00:00`);
    const dd = g.date.slice(8, 10);
    const mm = g.date.slice(5, 7).replace(/^0/, "");
    const col = pal.ink;

    // 左侧：日 + 月/星期/张数
    p.text(dd, M, y + Math.round(rowH * 0.44), { size: clamp(Math.round(rowH * 0.32), 24, 40), weight: 700, color: col, track: -1 });
    const en = p.lang === "en";
    const wd = Number.isNaN(d.getTime()) ? "" : (en ? WEEKDAY_EN : WEEKDAY)[d.getDay()];
    const meta = en ? `${MON_EN[Number(mm) - 1]} · ${wd}` : `${mm} 月 · ${wd}`;
    p.text(meta, M, y + Math.round(rowH * 0.44) + 20, { size: 13, weight: 500, color: pal.muted });
    p.text(en ? `${g.items.length} photos` : `${g.items.length} 张`, M, y + Math.round(rowH * 0.44) + 40, { size: 13, weight: 500, color: pal.muted });

    // 右侧：最多 3 张缩略图，高度跟行高走
    const maxThumbs = 3;
    const items = g.items.slice(0, maxThumbs);
    const tg = Math.round(M * 0.22);
    const thumbH = Math.min(rowH * 0.78, 300);
    const thumbW = Math.min((photoW - tg * (items.length - 1)) / items.length, thumbH * 1.5);
    const ty = y + Math.round((rowH - thumbH) / 2);
    items.forEach((ph, i) => {
      const x = photoX + i * (thumbW + tg);
      p.img(x, ty, thumbW, thumbH, ph.img, 2);
    });

    if (r < rows - 1) p.box(M, y + rowH + Math.round(gap / 2), W - M * 2, 1, pal.line, 0);
    y += rowH + gap;
  });
}
