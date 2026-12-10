import { describe, expect, it } from "vitest";
import { cellAspectOf, clamp, groupByDay, planGrid, ratiosOf, splitLines } from "../src/core/layout";

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const boxes = (n: number, w = 800, h = 800) => Array.from({ length: n }, () => ({ w, h }));

describe("ratiosOf", () => {
  it("丢掉未加载（0 宽高）的图", () => {
    expect(ratiosOf([])).toEqual([]);
    expect(ratiosOf([{ w: 0, h: 0 }, { w: 800, h: 400 }])).toEqual([2]);
  });
});

describe("cellAspectOf", () => {
  it("无图时用兜底值", () => {
    expect(cellAspectOf([], 1.33)).toBe(1.33);
  });
  it("竖图给竖格、横图给横格", () => {
    expect(cellAspectOf([0.6, 0.6, 0.6])).toBeGreaterThan(1.4);
    expect(cellAspectOf([1.8, 1.8, 1.8])).toBeLessThan(0.6);
  });
  it("夹在 0.55–1.5 之间", () => {
    for (const r of [0.1, 0.5, 1, 2, 9]) {
      const a = cellAspectOf([r, r, r]);
      expect(a).toBeGreaterThanOrEqual(0.55);
      expect(a).toBeLessThanOrEqual(1.5);
    }
  });
});

describe("planGrid", () => {
  const W = 904;
  const H = 820;
  const GAP = 16;
  const CAP = 32;

  it("不传图时给一个安全结果", () => {
    const p = planGrid(0, W, H, GAP, CAP, 1);
    expect(p.cols).toBe(1);
    expect(p.cw).toBeGreaterThan(0);
  });

  it("1 张图就是单格", () => {
    const p = planGrid(1, W, H, GAP, CAP, 1);
    expect(p.cols).toBe(1);
    expect(p.rows).toBe(1);
  });

  it("格子总面积不会超出可用区域", () => {
    for (const n of [2, 3, 4, 5, 6, 8, 9, 12, 16]) {
      const p = planGrid(n, W, H, GAP, CAP, 1);
      const totalW = p.cols * p.cw + (p.cols - 1) * GAP;
      expect(totalW).toBeLessThanOrEqual(W + 0.5);
      expect(p.cw).toBeGreaterThan(0);
      expect(p.ch).toBeGreaterThan(0);
      expect(Number.isFinite(p.cw) && Number.isFinite(p.ch)).toBe(true);
    }
  });

  it("8 张图不留空格（4 列 2 行优于 3 列 3 行）", () => {
    const p = planGrid(8, W, H, GAP, CAP, 1.5);
    expect(p.holes).toBe(0);
    expect(p.cols * p.rows).toBe(8);
  });

  it("横图整体偏横向排列，竖图整体偏纵向", () => {
    const widePlan = planGrid(6, W, H, GAP, CAP, 1.6);
    const tallPlan = planGrid(6, W, H, GAP, CAP, 0.6);
    expect(widePlan.cols).toBeGreaterThanOrEqual(tallPlan.cols);
  });

  it("空格比贴合度更能左右选择", () => {
    const p = planGrid(3, W, H, GAP, CAP, 0.66);
    expect(p.cols * p.rows).toBe(3);
    expect(p.holes).toBe(0);
  });
});

describe("groupByDay", () => {
  it("按天分组、组内按时间升序", () => {
    const items = [
      { takenAt: new Date(2026, 8, 13, 9) },
      { takenAt: new Date(2026, 8, 12, 18) },
      { takenAt: new Date(2026, 8, 13, 15) },
    ];
    const groups = groupByDay(items, iso);
    expect(groups.map((g) => g.date)).toEqual(["2026-09-12", "2026-09-13"]);
    expect(groups[1].items).toHaveLength(2);
  });

  it("没有拍摄时间的归到 undated 并排最后", () => {
    const items = [{ takenAt: null }, { takenAt: new Date(2026, 8, 12, 8) }];
    const groups = groupByDay(items, iso);
    expect(groups[groups.length - 1].date).toBe("undated");
  });

  it("空数组返回空", () => {
    expect(groupByDay([], iso)).toEqual([]);
  });
});

describe("splitLines / clamp", () => {
  it("去空行、去行首项目符号", () => {
    expect(splitLines("1、a\n\n- b\n· c", 10)).toEqual(["1、a", "b", "c"]);
  });
  it("超过上限截断", () => {
    expect(splitLines("1\n2\n3\n4", 2)).toHaveLength(2);
  });
  it("clamp 边界", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp(2, 0, 3)).toBe(2);
  });
});
