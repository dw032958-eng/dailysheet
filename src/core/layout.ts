/**
 * 纯布局计算：不碰 DOM、不碰 canvas，方便单测。
 */

export interface PhotoRatio {
  w: number;
  h: number;
}

export function ratiosOf(items: PhotoRatio[]): number[] {
  return items.map((p) => p.w / Math.max(1, p.h)).filter((v) => Number.isFinite(v) && v > 0);
}

/** 素材的平均形状 → 单个格子应该多高（高/宽）。
 *  照片以竖幅为主时给竖格，截图以横幅为主时给横格，避免「一律 4:3」把人裁掉半张。 */
export function cellAspectOf(ratios: number[], fallback = 1.33): number {
  if (!ratios.length) return fallback;
  const sorted = [...ratios].sort((a, b) => a - b);
  const med = sorted[Math.floor(sorted.length / 2)];
  return clamp(1 / med, 0.55, 1.5);
}

export interface GridPlan {
  cols: number;
  rows: number;
  cw: number;
  ch: number;
  /** 最后一排空出来的格子数（0 表示刚好填满） */
  holes: number;
}

/**
 * 选列数：把 1–4 列都算一遍，按「单格面积 × 形状贴合度 − 空格惩罚」打分取最高。
 * 空格惩罚必须够重，否则 6 张竖照会被判成「4 列留 2 个空」，看起来像排版坏了。
 */
export function planGrid(
  n: number,
  innerW: number,
  availH: number,
  gap: number,
  captionH: number,
  cellAspect: number,
): GridPlan {
  if (n <= 0) return { cols: 1, rows: 1, cw: innerW, ch: Math.min(400, availH), holes: 0 };
  // 1–3 张一律排一行：三张排成「两大一小 + 一个空格」比排三个观感差得多
  if (n <= 3) {
    const cw = (innerW - gap * (n - 1)) / n;
    return { cols: n, rows: 1, cw, ch: Math.min(cw * cellAspect, availH - captionH), holes: 0 };
  }

  let best: GridPlan = { cols: 3, rows: Math.ceil(n / 3), cw: (innerW - gap * 2) / 3, ch: 0, holes: 0 };
  let bestScore = -1;

  for (const cols of [1, 2, 3, 4]) {
    const rows = Math.ceil(n / cols);
    if (rows > 4) continue;
    const cw = (innerW - gap * (cols - 1)) / cols;
    const ch = (availH - (rows - 1) * gap - rows * captionH) / rows;
    if (ch < 60) continue;
    const shape = ch / cw;
    if (shape < 0.32 || shape > 2.1) continue;
    const fit = 1 / (1 + 1.9 * Math.abs(Math.log(shape / cellAspect)));
    const holes = cols * rows - n;
    const score = cw * ch * fit * (1 - 1.1 * (holes / (cols * rows)));
    if (score > bestScore) {
      bestScore = score;
      best = { cols, rows, cw, ch: Math.min(ch, cw * cellAspect * 1.35), holes };
    }
  }
  return best;
}

export interface DayGroup<T> {
  /** yyyy-mm-dd；没有拍摄时间的归到 undated */
  date: string;
  items: T[];
}

/** 按拍摄日期分组，组内按时间升序，组间按日期升序；同一天内没有时间的排在当天最后 */
export function groupByDay<T extends { takenAt: Date | null }>(items: T[], isoDate: (d: Date) => string): DayGroup<T>[] {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const key = it.takenAt ? isoDate(it.takenAt) : "undated";
    const arr = map.get(key) ?? [];
    arr.push(it);
    map.set(key, arr);
  }
  const groups = [...map.entries()].map(([date, arr]) => ({
    date,
    items: [...arr].sort((a, b) => time(a) - time(b)),
  }));
  groups.sort((a, b) => {
    if (a.date === "undated") return 1;
    if (b.date === "undated") return -1;
    return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
  });
  return groups;
}

function time(x: { takenAt: Date | null }): number {
  return x.takenAt ? x.takenAt.getTime() : Number.MAX_SAFE_INTEGER;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** 把一段文字切成「每行一条」，去掉空行与行首的点/短横 */
export function splitLines(text: string, max = 8): string[] {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((s) => s.replace(/^\s*[-•·*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, max);
}
