import type { SheetDoc } from "./doc";
import { SIZES, palette, type Palette } from "./doc";
import {
  cover,
  clipText,
  drawText,
  fillRect,
  font,
  paperNoise,
  pickDate,
  roundRectPath,
  rule,
  wrap,
  FONT_BODY,
  FONT_DISPLAY,
} from "./draw";
import { clamp, splitLines } from "./layout";
import type { SheetTemplate } from "../templates";

const MON_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Painter：管一张纸的「页眉 / 字段条 / 底部块 / 页脚」这些固定件，
 * 中间那块正文交给模板自己画。所有单位都是逻辑像素（画布宽 1080）。
 */
export class Painter {
  readonly ctx: CanvasRenderingContext2D;
  readonly W: number;
  readonly H: number;
  readonly M: number;
  readonly pal: Palette;
  readonly doc: SheetDoc;
  /** 日期/占位文案跟着界面语言走 */
  readonly lang: "zh" | "en";
  /** 页眉色块下沿 y */
  bandH = 0;
  private readonly accentH = 8;

  constructor(ctx: CanvasRenderingContext2D, doc: SheetDoc, lang: "zh" | "en" = "zh") {
    this.ctx = ctx;
    this.doc = doc;
    this.lang = lang;
    this.pal = palette(doc.palette);
    this.W = SIZES[doc.size].w;
    this.H = SIZES[doc.size].h;
    this.M = Math.round(this.W * 0.052);
    this.bandH = clamp(Math.round(this.H * 0.135), 136, 250);
  }

  /** 可画正文的上下边界（须在 drawFields 之后调用） */
  bodyBand(): { y0: number; y1: number } {
    const fieldsBottom = this.fieldsBottom || this.bandH + this.accentH + Math.round(this.M * 0.42) + this.fieldsHeight();
    const lines = splitLines(this.doc.bullets);
    const bottomH = lines.length ? this.bottomHeight() : 0;
    const footerH = Math.round(this.M * 1.0);
    const y0 = fieldsBottom + Math.round(this.M * 0.42);
    const y1 = this.H - this.M - footerH - bottomH;
    return { y0, y1: Math.max(y0 + 160, y1) };
  }

  private fieldsHeight(): number {
    return Math.round(this.M * 1.45);
  }

  private bottomHeight(): number {
    return clamp(Math.round(this.H * 0.19), 150, 240);
  }

  // ---------- 固定件 ----------

  paintPaper(): void {
    const { ctx, W, H, pal } = this;
    fillRect(ctx, 0, 0, W, H, pal.paper);
    const noise = paperNoise(ctx);
    if (noise) {
      ctx.save();
      ctx.globalAlpha = 0.05;
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = noise;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  drawHeader(): void {
    const { ctx, W, pal, doc, M, bandH } = this;
    fillRect(ctx, 0, 0, W, bandH, pal.band);
    fillRect(ctx, 0, bandH, W, this.accentH, pal.accent);

    const d = pickDate(doc.date);
    drawText(ctx, doc.kicker || (this.lang === "en" ? "DAILY / SHEET" : "日报 / DAILY"), M, bandH - Math.round(bandH * 0.5), {
      size: 15,
      family: FONT_BODY,
      weight: 500,
      color: pal.onBand,
      alpha: 0.7,
      track: 4,
    });

    // 标题：太长自动缩字号，最多两行
    const titleMax = W - M * 2 - 260;
    let tSize = Math.round(clamp(bandH * 0.3, 38, 62));
    let lines: string[] = [];
    for (const s of [tSize, tSize - 6, tSize - 12]) {
      lines = wrap(ctx, doc.title || (this.lang === "en" ? "Untitled" : "未填标题"), titleMax, s, 700, FONT_BODY, 2);
      if (lines.length <= 1) {
        tSize = s;
        break;
      }
    }
    const baseY = bandH - Math.round(bandH * 0.16);
    lines.forEach((ln, i) => {
      drawText(ctx, ln, M, baseY - (lines.length - 1 - i) * tSize * 1.16, {
        size: tSize,
        weight: 700,
        color: pal.onBand,
      });
    });

    if (d) {
      const right = W - M;
      const stamp =
        this.lang === "en" ? `${MON_EN[Number(d.m) - 1]} ${d.y} · ${d.dowEn}` : `${d.y} 年 · ${d.m} 月 · 周${d.dow}`;
      drawText(ctx, stamp, right, bandH - Math.round(bandH * 0.6), {
        size: 15,
        weight: 500,
        color: pal.onBand,
        alpha: 0.7,
        align: "right",
        track: 2,
      });
      const bigSize = Math.round(clamp(bandH * 0.46, 56, 108));
      drawText(ctx, `${d.d}`, right, bandH - Math.round(bandH * 0.12), {
        size: bigSize,
        family: FONT_DISPLAY,
        weight: 700,
        color: pal.onBand,
        align: "right",
      });
    }
  }

  private fieldList(): { label: string; value: string }[] {
    return this.doc.fields.filter((f) => f.label.trim() || f.value.trim()).slice(0, 4);
  }

  drawFields(): void {
    const { ctx, doc, pal, M, W } = this;
    const fields = this.fieldList();
    const y = this.bandH + this.accentH + Math.round(M * 0.42);
    if (!fields.length) {
      rule(ctx, M, y, W - M * 2, pal.line, 1);
      this.markFieldsBottom(y);
      return;
    }
    const innerW = W - M * 2;
    const gap = Math.round(M * 0.5);
    const cw = (innerW - gap * (fields.length - 1)) / fields.length;
    fields.forEach((f, i) => {
      const x = M + i * (cw + gap);
      const label = clipText(ctx, f.label.trim() || "—", cw - 2, 13, 400, FONT_BODY);
      const value = clipText(ctx, f.value.trim() || "—", cw - 2, 22, 600, FONT_BODY);
      drawText(ctx, label, x, y + 14, { size: 13, weight: 400, color: pal.muted, track: 1.5 });
      drawText(ctx, value, x, y + 45, { size: 22, weight: 600, color: pal.ink });
      if (i > 0) fillRect(ctx, x - gap / 2, y + 2, 1, 40, pal.line);
    });
    const bottom = y + this.fieldsHeight();
    rule(ctx, M, bottom, innerW, pal.line, 1);
    this.markFieldsBottom(bottom);
  }

  private fieldsBottom = 0;
  private markFieldsBottom(y: number): void {
    this.fieldsBottom = y;
  }

  drawBottom(): void {
    const { ctx, doc, pal, M, W, H } = this;
    const lines = splitLines(doc.bullets);
    if (!lines.length) return;
    const h = this.bottomHeight();
    const top = H - this.M - Math.round(this.M) - h;
    const innerW = W - M * 2;
    const hasProgress = doc.progress !== null && doc.progress !== undefined;
    const textW = hasProgress ? innerW * 0.58 : innerW;

    rule(ctx, M, top, innerW, pal.line, 1);
    drawText(ctx, doc.bottomLabel || "做了什么 / DONE", M, top + 30, { size: 12, weight: 500, color: pal.muted, track: 2 });

    const size = clamp(Math.round(h * 0.115), 17, 24);
    let y = top + 64;
    for (const ln of lines.slice(0, 4)) {
      fillRect(ctx, M, y - size * 0.42, 6, 6, pal.accent);
      const parts = wrap(ctx, ln, textW - 26, size, 400, FONT_BODY, 1);
      drawText(ctx, parts[0] ?? ln, M + 22, y, { size, weight: 400, color: pal.ink });
      y += size * 1.75;
      if (y > top + h) break;
    }

    if (hasProgress) {
      const px = M + innerW * 0.6;
      const pw = innerW * 0.4;
      drawText(ctx, "进度 / PROGRESS", px, top + 30, { size: 12, weight: 500, color: pal.muted, track: 2 });
      const v = clamp(Math.round(doc.progress ?? 0), 0, 100);
      const big = Math.round(clamp(h * 0.42, 54, 96));
      drawText(ctx, `${v}%`, px, top + 30 + big * 0.78, {
        size: big,
        family: FONT_DISPLAY,
        weight: 700,
        color: pal.ink,
      });
      const barY = top + 30 + big * 0.98;
      fillRect(ctx, px, barY, pw, 6, pal.line);
      fillRect(ctx, px, barY, (pw * v) / 100, 6, pal.accent);
      drawText(ctx, `已到 ${v}% · 还有 ${100 - v}%`, px, barY + 26, {
        size: 13,
        weight: 400,
        color: pal.muted,
      });
    }
  }

  drawFooter(): void {
    const { ctx, doc, pal, M, W, H } = this;
    const y = H - this.M;
    rule(ctx, M, y - 34, W - M * 2, pal.line, 1);
    if (doc.footer.trim()) {
      fillRect(ctx, M, y - 18, 8, 8, pal.accent);
      drawText(ctx, clipText(ctx, doc.footer.trim(), W - M * 2 - 200, 15, 400, FONT_BODY), M + 18, y - 6, {
        size: 15,
        weight: 400,
        color: pal.ink,
      });
    }
    drawText(ctx, "一页 · dailysheet", W - M, y - 6, {
      size: 13,
      weight: 400,
      color: pal.muted,
      align: "right",
      track: 0.5,
    });
  }

  // ---------- 模板用的画图助手 ----------

  text(s: string, x: number, y: number, o: Parameters<typeof drawText>[4] = {}): void {
    drawText(this.ctx, s, x, y, o);
  }

  para(s: string, x: number, y: number, maxW: number, o: Parameters<typeof drawText>[4] & { lineH?: number; maxLines?: number } = {}): number {
    const size = o.size ?? 18;
    const lineH = o.lineH ?? size * 1.7;
    const lines = wrap(this.ctx, s, maxW, size, o.weight ?? 400, o.family ?? FONT_BODY, o.maxLines ?? 12);
    lines.forEach((ln, i) => drawText(this.ctx, ln, x, y + i * lineH, { ...o, size }));
    return y + lines.length * lineH;
  }

  img(x: number, y: number, w: number, h: number, src: CanvasImageSource, r = 2): void {
    cover(this.ctx, src as HTMLImageElement, x, y, w, h, r);
  }

  box(x: number, y: number, w: number, h: number, color: string, r = 2): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = color;
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.restore();
  }

  ruleAt(x: number, y: number, w: number, h = 1): void {
    rule(this.ctx, x, y, w, this.pal.line, h);
  }

  measure(s: string, size: number, weight: number | string = 400, family = FONT_BODY): number {
    this.ctx.font = font(size, weight, family);
    return this.ctx.measureText(s).width;
  }
}

/** 渲染整页；返回 canvas（逻辑尺寸 × scale） */
export function renderSheet(doc: SheetDoc, template: SheetTemplate, scale = 2, lang: "zh" | "en" = "zh"): HTMLCanvasElement {
  const { w, h } = SIZES[doc.size];
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d context 不可用");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const p = new Painter(ctx, doc, lang);
  p.paintPaper();
  p.drawHeader();
  p.drawFields();
  const { y0, y1 } = p.bodyBand();
  template.body(p, y0, y1);
  p.drawBottom();
  p.drawFooter();
  return canvas;
}
