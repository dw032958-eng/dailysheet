/**
 * 数据模型：一页纸的全部输入。
 * 这里刻意不含任何行业字段——「施工部位/班组」只是预设包里的默认标签。
 */

export type TemplateId = "grid" | "hero" | "timeline" | "week" | "note";

export interface PhotoItem {
  id: string;
  /** objectURL，用于渲染与缩略图 */
  url: string;
  img: HTMLImageElement;
  caption: string;
  /** 拍摄时间（EXIF 优先，其次文件修改时间，最后为 null） */
  takenAt: Date | null;
  name: string;
}

export interface Field {
  label: string;
  value: string;
}

export interface SheetDoc {
  template: TemplateId;
  /** 页眉左上角的小字，例如「日报 / DAILY」 */
  kicker: string;
  /** 底部要点块的标题，例如「做了什么 / DONE」 */
  bottomLabel: string;
  palette: string;
  size: SizeKey;
  title: string;
  subtitle: string;
  /** yyyy-mm-dd */
  date: string;
  fields: Field[];
  /** 每行一条 */
  bullets: string;
  /** 0–100；null 表示不显示进度块 */
  progress: number | null;
  footer: string;
  photos: PhotoItem[];
}

export type SizeKey = "3:4" | "9:16" | "1:1" | "a4";

export const SIZES: Record<SizeKey, { w: number; h: number; zh: string; en: string; px: string }> = {
  "3:4": { w: 1080, h: 1440, zh: "竖版 3:4", en: "Portrait 3:4", px: "2160 × 2880" },
  "9:16": { w: 1080, h: 1920, zh: "竖版 9:16", en: "Story 9:16", px: "2160 × 3840" },
  "1:1": { w: 1080, h: 1080, zh: "方图 1:1", en: "Square 1:1", px: "2160 × 2160" },
  a4: { w: 1240, h: 1754, zh: "A4 打印", en: "A4 print", px: "2480 × 3508" },
};

export interface Palette {
  id: string;
  zh: string;
  en: string;
  paper: string;
  band: string; // 顶部色块
  ink: string;
  muted: string;
  line: string;
  accent: string;
  /** 顶部字色（深底用白） */
  onBand: string;
  onAccent: string;
}

export const PALETTES: Palette[] = [
  { id: "site", zh: "工地纸", en: "Field paper", paper: "#f4f0e7", band: "#14171b", ink: "#14171b", muted: "#8a8478", line: "#dad2c3", accent: "#e04a1f", onBand: "#f7f3ea", onAccent: "#ffffff" },
  { id: "shop", zh: "门店暖", en: "Shop warm", paper: "#fdf6ee", band: "#3a241c", ink: "#2b1d16", muted: "#9c8574", line: "#e8d7c5", accent: "#c9622a", onBand: "#fdf6ee", onAccent: "#ffffff" },
  { id: "travel", zh: "旅行青", en: "Travel teal", paper: "#f2f6f5", band: "#123b3a", ink: "#12302f", muted: "#7d9493", line: "#cfe0de", accent: "#0f8a7e", onBand: "#eaf6f4", onAccent: "#ffffff" },
  { id: "night", zh: "夜记黑", en: "Night", paper: "#15171a", band: "#0b0c0e", ink: "#f1efea", muted: "#8d8a84", line: "#2f3236", accent: "#f0b429", onBand: "#efede8", onAccent: "#15171a" },
  { id: "mono", zh: "素纸灰", en: "Mono", paper: "#f6f6f4", band: "#1d1f21", ink: "#1d1f21", muted: "#8f9296", line: "#dcdedf", accent: "#3c6e9c", onBand: "#f6f6f4", onAccent: "#ffffff" },
];

export function palette(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

/** 空白文档（首次打开时用） */
export function emptyDoc(): SheetDoc {
  const d = new Date();
  return {
    template: "grid",
    kicker: "日报 / DAILY",
    bottomLabel: "做了什么 / DONE",
    palette: "site",
    size: "3:4",
    title: "",
    subtitle: "",
    date: isoDate(d),
    fields: [
      { label: "", value: "" },
      { label: "", value: "" },
      { label: "", value: "" },
      { label: "", value: "" },
    ],
    bullets: "",
    progress: null,
    footer: "",
    photos: [],
  };
}

export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
