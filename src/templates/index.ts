import type { Painter } from "../core/render";
import type { TemplateId } from "../core/doc";
import { gridBody } from "./grid";
import { heroBody } from "./hero";
import { timelineBody } from "./timeline";
import { weekBody } from "./week";
import { noteBody } from "./note";

export interface SheetTemplate {
  id: TemplateId;
  zh: string;
  en: string;
  /** 一句话说明这个模板适合什么 */
  hintZh: string;
  body(p: Painter, y0: number, y1: number): void;
}

export const TEMPLATES: SheetTemplate[] = [
  {
    id: "grid",
    zh: "网格",
    en: "Grid",
    hintZh: "6–9 张照片铺满一页，最常用的日报",
    body: gridBody,
  },
  {
    id: "hero",
    zh: "主图",
    en: "Hero",
    hintZh: "一张主图讲清楚，其余做缩略图",
    body: heroBody,
  },
  {
    id: "timeline",
    zh: "时间轴",
    en: "Timeline",
    hintZh: "按拍摄日期分组，适合周报/纪事",
    body: timelineBody,
  },
  {
    id: "week",
    zh: "周报",
    en: "Weekly",
    hintZh: "一周 7 行，每天一条，最像周会材料",
    body: weekBody,
  },
  {
    id: "note",
    zh: "纯文字",
    en: "Note",
    hintZh: "不要照片也能出：要点、纪要、清单",
    body: noteBody,
  },
];

export function templateById(id: TemplateId): SheetTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}
