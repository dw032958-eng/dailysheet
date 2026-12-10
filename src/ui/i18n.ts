export type Lang = "zh" | "en";

type Dict = Record<string, string>;

const zh: Dict = {
  app: "一页",
  tagline: "把一堆照片，排成一页纸",
  importTitle: "照片",
  drop: "把照片拖进来，或点击选择",
  dropHint: "JPG / PNG / WebP / HEIC · 照片不离开这台电脑",
  pack: "素材包",
  template: "版式",
  size: "尺寸",
  palette: "配色",
  head: "页眉",
  title: "标题",
  titlePh: "例如：3 号楼 · 5 层顶板浇筑",
  subtitle: "副标题",
  subtitlePh: "例如：甲方工程部 · 第 47 天",
  date: "日期",
  fields: "字段",
  fieldLabel: "标签",
  fieldValue: "内容",
  bullets: "要点",
  bulletsPh: "一行一条，最多 4 条会被画出",
  progress: "进度",
  progressOff: "不显示",
  footer: "署名",
  footerPh: "例如：现场负责人 张工",
  export: "导出",
  exportPng: "下载 PNG",
  exportJpg: "下载 JPG",
  scale: "清晰度",
  demo: "填示例内容",
  clear: "清空",
  photos: "已选 {{n}} 张",
  remove: "删除",
  up: "前移",
  down: "后移",
  captionPh: "这一张说明（可空）",
  emptyPhotos: "还没有照片",
  overflowing: "一次最多 16 张，多的先没放进来",
  heic: "正在转换 HEIC…",
  sortNote: "已按拍摄时间排序（读不到时间的排最后）",
  privacy: "纯本地运行：没有上传、没有账号、没有统计",
  lang: "English",
  exportHint: "导出 {{px}}，微信/钉钉直接发不糊",
};

const en: Dict = {
  app: "DailySheet",
  tagline: "Turn a pile of photos into one sheet",
  importTitle: "Photos",
  drop: "Drop photos here, or click to choose",
  dropHint: "JPG / PNG / WebP / HEIC · nothing leaves this computer",
  pack: "Preset",
  template: "Layout",
  size: "Size",
  palette: "Palette",
  head: "Header",
  title: "Title",
  titlePh: "e.g. Building 3 · roof slab pour",
  subtitle: "Subtitle",
  subtitlePh: "e.g. Site team · day 47",
  date: "Date",
  fields: "Fields",
  fieldLabel: "Label",
  fieldValue: "Value",
  bullets: "Highlights",
  bulletsPh: "One per line, up to 4 are drawn",
  progress: "Progress",
  progressOff: "hidden",
  footer: "Signature",
  footerPh: "e.g. site lead",
  export: "Export",
  exportPng: "Download PNG",
  exportJpg: "Download JPG",
  scale: "Quality",
  demo: "Load sample",
  clear: "Clear",
  photos: "{{n}} selected",
  remove: "Remove",
  up: "Up",
  down: "Down",
  captionPh: "caption (optional)",
  emptyPhotos: "No photos yet",
  overflowing: "16 photos max per sheet",
  heic: "Converting HEIC…",
  sortNote: "Sorted by capture time (unknown goes last)",
  privacy: "Runs fully offline: no upload, no account, no analytics",
  lang: "中文",
  exportHint: "Exports {{px}} — sharp enough to send as-is",
};

const DICTS: Record<Lang, Dict> = { zh, en };

export function makeT(lang: Lang) {
  const dict = DICTS[lang] ?? zh;
  return (key: string, vars?: Record<string, string | number>): string => {
    let s = dict[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{{${k}}}`, String(v));
    return s;
  };
}

export type T = ReturnType<typeof makeT>;
