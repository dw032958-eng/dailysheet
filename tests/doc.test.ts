import { describe, expect, it } from "vitest";
import { emptyDoc, palette, PALETTES, SIZES, isoDate } from "../src/core/doc";
import { PACKS } from "../src/packs";
import { TEMPLATES, templateById } from "../src/templates";

describe("emptyDoc", () => {
  it("给出能直接渲染的默认文档", () => {
    const d = emptyDoc();
    expect(d.template).toBe("grid");
    expect(d.kicker.length).toBeGreaterThan(0);
    expect(d.bottomLabel.length).toBeGreaterThan(0);
    expect(d.fields).toHaveLength(4);
    expect(d.size).toBe("3:4");
    expect(d.photos).toEqual([]);
  });
});

describe("palette / sizes", () => {
  it("每个配色都齐全", () => {
    for (const p of PALETTES) {
      for (const key of ["paper", "band", "ink", "muted", "line", "accent", "onBand", "onAccent"] as const) {
        expect(typeof p[key]).toBe("string");
        expect(p[key].length).toBeGreaterThan(3);
      }
    }
  });
  it("未知配色回落到第一套，不会返回 undefined", () => {
    expect(palette("不存在的配色").paper).toBe(PALETTES[0].paper);
  });
  it("尺寸都给出正整数的宽高", () => {
    for (const s of Object.values(SIZES)) {
      expect(s.w).toBeGreaterThan(0);
      expect(s.h).toBeGreaterThan(0);
      expect(Number.isInteger(s.w) && Number.isInteger(s.h)).toBe(true);
    }
  });
});

describe("packs", () => {
  it("至少 4 套，且 id 不重复", () => {
    expect(PACKS.length).toBeGreaterThanOrEqual(4);
    const ids = PACKS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("每套包的配色与版式都真实存在", () => {
    for (const p of PACKS) {
      expect(PALETTES.some((x) => x.id === p.palette), `${p.id} 的配色 ${p.palette}`).toBe(true);
      expect(templateById(p.template), `${p.id} 的版式 ${p.template}`).toBeTruthy();
      expect(p.kicker.length).toBeGreaterThan(0);
      expect(p.bottomLabel.length).toBeGreaterThan(0);
      expect(p.fields.length).toBe(4);
    }
  });
});

describe("templates", () => {
  it("版式齐全且都能被 templateById 找到", () => {
    expect(TEMPLATES.map((t) => t.id).sort()).toEqual(["grid", "hero", "note", "timeline", "week"]);
    for (const t of TEMPLATES) {
      expect(templateById(t.id).zh).toBe(t.zh);
    }
  });
});

describe("isoDate", () => {
  it("补零输出 yyyy-mm-dd", () => {
    expect(isoDate(new Date(2026, 0, 5, 9))).toBe("2026-01-05");
  });
});
