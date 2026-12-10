import type { Field } from "../core/doc";

/** 一套预填内容（标题、字段、要点、页脚文案），按语言各存一份 */
export interface PackContent {
  kicker: string;
  bottomLabel: string;
  title: string;
  subtitle: string;
  fields: Field[];
  bullets: string;
  footer: string;
}

export interface Pack {
  id: string;
  /** 素材包名（中文 / 英文） */
  zh: string;
  en: string;
  /** 一句话说明这套包适合谁（悬停提示） */
  note: string;
  noteEn: string;
  palette: string;
  template: "grid" | "hero" | "timeline" | "week" | "note";
  /** 中文内容（默认） */
  kicker: string;
  bottomLabel: string;
  title: string;
  subtitle: string;
  fields: Field[];
  bullets: string;
  footer: string;
  /** 英文内容；切到英文界面时用它 */
  enContent: PackContent;
}

/** 按当前语言取这套包的内容 */
export function packContent(p: Pack, lang: "zh" | "en"): PackContent {
  if (lang === "en") return p.enContent;
  return {
    kicker: p.kicker,
    bottomLabel: p.bottomLabel,
    title: p.title,
    subtitle: p.subtitle,
    fields: p.fields,
    bullets: p.bullets,
    footer: p.footer,
  };
}

/** 这套包在当前语言下的显示名 */
export function packName(p: Pack, lang: "zh" | "en"): string {
  return lang === "en" ? p.en : p.zh;
}

/** 这套包在当前语言下的一句话说明 */
export function packNote(p: Pack, lang: "zh" | "en"): string {
  return lang === "en" ? p.noteEn : p.note;
}

export const PACKS: Pack[] = [
  {
    id: "site",
    kicker: "日报 / DAILY",
    bottomLabel: "今日完成 / DONE",
    zh: "施工日报",
    en: "Site report",
    note: "甲方/监理/总包的每日现场记录",
    noteEn: "Daily site record for the client, supervisor or main contractor",
    palette: "site",
    template: "grid",
    title: "3 号楼 · 5 层顶板",
    subtitle: "现场日报 · 第 47 天",
    fields: [
      { label: "施工部位", value: "主体 5F 顶板" },
      { label: "天气 / 气温", value: "晴 8 / -3" },
      { label: "作业班组", value: "钢筋一班 / 8 人" },
      { label: "工期", value: "第 47 天" },
    ],
    bullets: "5F 顶板钢筋绑扎完成 90%，间距抽检合格\n模板支设完成，轴线与标高复核通过\n混凝土泵车进场，明日 8:00 开盘浇筑\n临边防护检查，补齐 3 处踢脚板",
    footer: "现场负责人 张工",
    enContent: {
      kicker: "DAILY / SITE",
      bottomLabel: "DONE TODAY",
      title: "Building 3 · roof slab, L5",
      subtitle: "Site daily · day 47",
      fields: [
        { label: "Area", value: "Main slab, L5" },
        { label: "Weather", value: "Clear 8 / -3" },
        { label: "Crew", value: "Rebar 1 · 8 people" },
        { label: "Day", value: "Day 47" },
      ],
      bullets:
        "Rebar 90% tied on the L5 slab, spacing spot-checked\nFormwork up, axis and level re-checked\nConcrete pump on site, pour at 8:00 tomorrow\nEdge protection checked, 3 toe boards added",
      footer: "Site lead Zhang",
    },
  },
  {
    id: "shop",
    kicker: "门店 / STORE",
    bottomLabel: "今天 / TODAY",
    zh: "门店记录",
    en: "Store log",
    note: "美容/美发/餐饮门店的日结：客流、项目、库存",
    noteEn: "Daily close for a salon, barber or café: footfall, services, stock",
    palette: "shop",
    template: "grid",
    title: "今日门店",
    subtitle: "日结记录",
    fields: [
      { label: "客流", value: "23 人" },
      { label: "主推项目", value: "肩颈 + 推背" },
      { label: "耗材", value: "精油 2 瓶" },
      { label: "值班", value: "小林 / 阿珍" },
    ],
    bullets: "上午客流集中在 10–12 点\n肩颈项目复购 4 人\n精油库存只够 3 天，明天补\n门口灯箱坏了一个字",
    footer: "店长 记录",
    enContent: {
      kicker: "STORE / DAILY",
      bottomLabel: "TODAY",
      title: "Today at the shop",
      subtitle: "Daily close",
      fields: [
        { label: "Footfall", value: "23 people" },
        { label: "Top service", value: "Neck + back" },
        { label: "Supplies", value: "2 bottles of oil" },
        { label: "On shift", value: "Lin / Zhen" },
      ],
      bullets:
        "Foot traffic peaks between 10 and 12\nNeck-and-shoulder repeat: 4 customers\nOil stock lasts 3 days, reorder tomorrow\nOne letter on the light box is dead",
      footer: "Store manager",
    },
  },
  {
    id: "travel",
    kicker: "纪事 / JOURNAL",
    bottomLabel: "路上 / NOTES",
    zh: "旅行日记",
    en: "Travel log",
    note: "一段行程按天记，最适合时间轴版式",
    noteEn: "Log a trip day by day — pairs best with the timeline layout",
    palette: "travel",
    template: "timeline",
    title: "在挪威的三天",
    subtitle: "随手记",
    fields: [
      { label: "地点", value: "挪威 · 峡湾" },
      { label: "走了", value: "58 km" },
      { label: "天气", value: "晴转雨" },
      { label: "花费", value: "¥ 2,140" },
    ],
    bullets: "盘山路的雾比照片好看\n峡湾的风大到站不住\n瀑布那段上坡最累\n帐篷夜里进了水",
    footer: "记于回程飞机",
    enContent: {
      kicker: "JOURNAL / TRIP",
      bottomLabel: "NOTES / ON THE ROAD",
      title: "Three days in Norway",
      subtitle: "Field notes",
      fields: [
        { label: "Where", value: "Norway · fjords" },
        { label: "Walked", value: "58 km" },
        { label: "Weather", value: "Sun, then rain" },
        { label: "Spent", value: "¥2,140" },
      ],
      bullets:
        "Fog on the pass looked better than the photos\nThe wind at the fjord wouldn't let us stand\nThe climb to the falls was the hardest part\nRain got into the tent overnight",
      footer: "Written on the flight home",
    },
  },
  {
    id: "event",
    kicker: "活动 / EVENT",
    bottomLabel: "复盘 / REVIEW",
    zh: "活动记录",
    en: "Event log",
    note: "校园活动/社团/志愿服务的结项材料",
    noteEn: "Wrap-up material for campus events, clubs and volunteering",
    palette: "mono",
    template: "hero",
    title: "社团纳新 · 第一天",
    subtitle: "活动记录",
    fields: [
      { label: "地点", value: "一食堂门口" },
      { label: "参与", value: "登记 62 人" },
      { label: "物料", value: "海报 4 张" },
      { label: "负责", value: "宣传部" },
    ],
    bullets: "上午人流比预期多一倍\n二维码牌子太小，现场临时放大\n下午下雨，桌布湿了两块",
    footer: "记录 小林",
    enContent: {
      kicker: "EVENT / RECAP",
      bottomLabel: "REVIEW",
      title: "Club fair · day one",
      subtitle: "Event log",
      fields: [
        { label: "Venue", value: "Canteen entrance" },
        { label: "Sign-ups", value: "62 people" },
        { label: "Material", value: "4 posters" },
        { label: "Lead", value: "Comms team" },
      ],
      bullets:
        "Twice the traffic we expected in the morning\nThe QR sign was too small — enlarged it on site\nAfternoon rain soaked two tablecloths",
      footer: "Logged by Lin",
    },
  },
  {
    id: "pet",
    kicker: "成长 / GROW",
    bottomLabel: "这些天 / LATELY",
    zh: "宠物成长",
    en: "Pet log",
    note: "体重、疫苗、第一次……长辈很爱发这类",
    noteEn: "Weight, vaccines, firsts — the family loves these",
    palette: "shop",
    template: "grid",
    title: "满月了",
    subtitle: "成长记录",
    fields: [
      { label: "体重", value: "1.2 kg" },
      { label: "疫苗", value: "第一针" },
      { label: "食量", value: "45 g / 天" },
      { label: "天数", value: "第 30 天" },
    ],
    bullets: "今天第一次自己爬台阶\n睡觉一定要贴着人\n换粮后便便正常",
    footer: "铲屎官",
    enContent: {
      kicker: "GROWTH / PET",
      bottomLabel: "LATELY",
      title: "One month old",
      subtitle: "Growth log",
      fields: [
        { label: "Weight", value: "1.2 kg" },
        { label: "Vaccine", value: "1st shot" },
        { label: "Food", value: "45 g / day" },
        { label: "Age", value: "day 30" },
      ],
      bullets:
        "Climbed the stairs on its own for the first time\nOnly sleeps pressed against a person\nStools normal after switching food",
      footer: "the human",
    },
  },
  {
    id: "blank",
    kicker: "记录 / NOTE",
    bottomLabel: "要点 / NOTES",
    zh: "空白",
    en: "Blank",
    note: "什么都不预设，自己填",
    noteEn: "Nothing preset, fill it yourself",
    palette: "site",
    template: "grid",
    title: "",
    subtitle: "",
    fields: [
      { label: "", value: "" },
      { label: "", value: "" },
      { label: "", value: "" },
      { label: "", value: "" },
    ],
    bullets: "",
    footer: "",
    enContent: {
      kicker: "NOTE / MEMO",
      bottomLabel: "NOTES",
      title: "",
      subtitle: "",
      fields: [
        { label: "", value: "" },
        { label: "", value: "" },
        { label: "", value: "" },
        { label: "", value: "" },
      ],
      bullets: "",
      footer: "",
    },
  },
];
