/**
 * canvas 绘制小工具。所有坐标都是「逻辑像素」（1080 宽的画布），
 * 导出时整体 setTransform(scale)，所以文字不会模糊。
 */

export const FONT_DISPLAY =
  '"DIN Alternate", "Bebas Neue", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
export const FONT_BODY =
  '"HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';

export interface TextOpts {
  size?: number;
  family?: string;
  weight?: number | string;
  color?: string;
  align?: CanvasTextAlign;
  /** 字距（px），用于小号大写标题；不给则按 0 处理 */
  track?: number;
  alpha?: number;
}

export function font(size: number, weight: number | string, family: string): string {
  return `${weight} ${size}px ${family}`;
}

export function measure(ctx: CanvasRenderingContext2D, s: string, size: number, weight: number | string, family = FONT_BODY): number {
  ctx.font = font(size, weight, family);
  return ctx.measureText(s).width;
}

/** 按宽度断行；maxLines 超出不再断，最后一行由调用方决定是否加省略号 */
export function wrap(
  ctx: CanvasRenderingContext2D,
  str: string,
  maxW: number,
  size: number,
  weight: number | string = 400,
  family = FONT_BODY,
  maxLines = 10,
): string[] {
  ctx.font = font(size, weight, family);
  const out: string[] = [];
  let line = "";
  const chars = String(str ?? "").split("");
  for (const ch of chars) {
    if (ch === "\n") {
      out.push(line);
      line = "";
      if (out.length >= maxLines) return out;
      continue;
    }
    const test = line + ch;
    if (ctx.measureText(test).width > maxW && line) {
      out.push(line);
      line = ch;
      if (out.length >= maxLines) return out;
    } else {
      line = test;
    }
  }
  if (line || !out.length) out.push(line);
  return out.slice(0, maxLines);
}

/** 单行截断加省略号 */
export function clipText(
  ctx: CanvasRenderingContext2D,
  str: string,
  maxW: number,
  size: number,
  weight: number | string = 400,
  family = FONT_BODY,
): string {
  const s = String(str ?? "");
  ctx.font = font(size, weight, family);
  if (ctx.measureText(s).width <= maxW) return s;
  let cut = s;
  while (cut.length > 1 && ctx.measureText(cut + "…").width > maxW) cut = cut.slice(0, -1);
  return cut + "…";
}

function trackedWidth(ctx: CanvasRenderingContext2D, s: string, track: number): number {
  let w = 0;
  for (const ch of s) w += ctx.measureText(ch).width + track;
  return w - (s.length ? track : 0);
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  opts: TextOpts = {},
): void {
  const {
    size = 16,
    family = FONT_BODY,
    weight = 400,
    color = "#000",
    align = "left",
    track = 0,
    alpha = 1,
  } = opts;
  const s = String(str ?? "");
  if (!s) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = font(size, weight, family);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  if (!track) {
    const w = ctx.measureText(s).width;
    let dx = x;
    if (align === "center") dx = x - w / 2;
    else if (align === "right") dx = x - w;
    ctx.fillText(s, dx, y);
  } else {
    const w = trackedWidth(ctx, s, track);
    let dx = x;
    if (align === "center") dx = x - w / 2;
    else if (align === "right") dx = x - w;
    for (const ch of s) {
      ctx.fillText(ch, dx, y);
      dx += ctx.measureText(ch).width + track;
    }
  }
  ctx.restore();
}

export function fillRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function rule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color: string, h = 1): void {
  fillRect(ctx, x, y, w, h, color);
}

/** 圆角矩形路径（r=0 时退化为直角） */
export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

/** 把图片裁切成「填满」矩形并居中（相当于 CSS object-fit: cover） */
export function cover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource & { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number },
  x: number,
  y: number,
  w: number,
  h: number,
  r = 0,
): void {
  const iw = (img as HTMLImageElement).naturalWidth || (img as HTMLImageElement).width || 1;
  const ih = (img as HTMLImageElement).naturalHeight || (img as HTMLImageElement).height || 1;
  const s = Math.max(w / iw, h / ih);
  const dw = iw * s;
  const dh = ih * s;
  ctx.save();
  if (r > 0) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

let noiseCache: CanvasPattern | null = null;
/** 纸张颗粒：160px 平铺噪声，alpha 0.05 叠在纸面上，避免纯色发空 */
export function paperNoise(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (noiseCache) return noiseCache;
  const c = document.createElement("canvas");
  c.width = c.height = 160;
  const g = c.getContext("2d");
  if (!g) return null;
  const d = g.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 120 + Math.random() * 90;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  noiseCache = ctx.createPattern(c, "repeat");
  return noiseCache;
}

export function pickDate(iso: string): { y: number; m: number; d: number; dow: string; dowEn: string } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const da = Number(m[3]);
  if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
  const dt = new Date(y, mo - 1, da);
  const dow = "日一二三四五六"[dt.getDay()];
  const dowEn = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dt.getDay()];
  return { y, m: mo, d: da, dow, dowEn };
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}
