import { emptyDoc, isoDate, PALETTES, SIZES, type SheetDoc, type SizeKey, type TemplateId } from "../core/doc";
import { renderSheet } from "../core/render";
import { pdfFromCanvas } from "../core/pdf";
import { TEMPLATES, templateById } from "../templates";
import { PACKS, packContent, packName, packNote, type Pack } from "../packs";
import { makeT, type Lang, type T } from "./i18n";
import { filesToPhotos, MAX_PHOTOS, revokeAll, sortByTime } from "./photos";

type El<K extends keyof HTMLElementTagNameMap> = HTMLElementTagNameMap[K];

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  opts: { class?: string; text?: string; html?: string; attrs?: Record<string, string>; on?: Record<string, (ev: Event) => void> } = {},
  ...kids: (Node | string)[]
): El<K> {
  const node = document.createElement(tag);
  if (opts.class) node.className = opts.class;
  if (opts.text != null) node.textContent = opts.text;
  if (opts.html != null) node.innerHTML = opts.html;
  if (opts.attrs) for (const [k, v] of Object.entries(opts.attrs)) node.setAttribute(k, v);
  if (opts.on) for (const [k, fn] of Object.entries(opts.on)) node.addEventListener(k, fn);
  for (const kid of kids) node.append(kid);
  return node;
}

const STORE_KEY = "dailysheet.v2";
const INTRO_KEY = "dailysheet.intro";
const REPO_URL = "https://github.com/dw032958-eng/dailysheet";

interface Meta {
  template: TemplateId;
  kicker: string;
  bottomLabel: string;
  palette: string;
  size: SizeKey;
  title: string;
  subtitle: string;
  date: string;
  fields: { label: string; value: string }[];
  bullets: string;
  progress: number | null;
  footer: string;
  lang: Lang;
  pack: string;
}

export function mount(root: HTMLElement): void {
  let lang: Lang = (localStorage.getItem(`${STORE_KEY}.lang`) as Lang) || "zh";
  let doc: SheetDoc = loadMeta() ?? emptyDoc();
  let scale = 2;
  let currentPack = "site";
  /** 当前页面上的文案还是不是素材包原样——是的话，切语言时跟着一起翻译 */
  let contentIsPack = false;
  let t: T = makeT(lang);
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";

  const sidebar = el("aside", { class: "sidebar" });
  const stage = el("main", { class: "stage" });
  const preview = el("div", { class: "paper" });
  const pill = el("div", { class: "pill" });
  stage.append(pill, preview);
  root.append(sidebar, stage);

  const canvasHost = el("div", { class: "canvas-host" });
  preview.append(canvasHost);

  // ---------- 轻提示 ----------

  const toastHost = el("div", { class: "toast-host" });
  stage.append(toastHost);

  let toastTimer = 0;
  function toast(text: string, kind: "ok" | "warn" = "ok"): void {
    const node = el("div", { class: `toast ${kind}`, text });
    toastHost.append(node);
    // 最多同时两条，免得堆成一片
    while (toastHost.childElementCount > 2) toastHost.firstElementChild?.remove();
    setTimeout(() => node.classList.add("in"), 10);
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      node.classList.remove("in");
      setTimeout(() => node.remove(), 260);
    }, 2600);
  }

  function prettySize(bytes: number): string {
    if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  // ---------- 渲染 ----------

  let raf = 0;
  /** 上一次画出来的版式+尺寸，用来决定要不要播放换版动画 */
  let lastSig = "";
  function drawSoon(): void {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      draw();
    });
  }

  function draw(): void {
    const tpl = templateById(doc.template);
    const canvas = renderSheet(doc, tpl, scale >= 2 ? 2 : 1, lang);
    canvasHost.replaceChildren(canvas);
    // 只有换版式/换尺寸时才让纸弹一下；打字时不闪
    const sig = `${doc.template}|${doc.size}`;
    if (sig !== lastSig) {
      lastSig = sig;
      preview.classList.remove("swap");
      void preview.offsetWidth;
      preview.classList.add("swap");
    }
    // 给自动化测试/截图脚本留一个句柄（也方便用户自己在控制台导出）
    (window as unknown as { __sheetCanvas?: HTMLCanvasElement }).__sheetCanvas = canvas;
    const s = SIZES[doc.size];
    pill.textContent = t("pill", { px: s.px, n: doc.photos.length });
  }

  function persist(): void {
    const meta: Meta = {
      template: doc.template,
      kicker: doc.kicker,
      bottomLabel: doc.bottomLabel,
      palette: doc.palette,
      size: doc.size,
      title: doc.title,
      subtitle: doc.subtitle,
      date: doc.date,
      fields: doc.fields,
      bullets: doc.bullets,
      progress: doc.progress,
      footer: doc.footer,
      lang,
      pack: currentPack,
    };
    localStorage.setItem(STORE_KEY, JSON.stringify(meta));
    localStorage.setItem(`${STORE_KEY}.lang`, lang);
  }

  function loadMeta(): SheetDoc | null {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      const m = JSON.parse(raw) as Meta;
      const base = emptyDoc();
      currentPack = m.pack || "site";
      lang = m.lang || lang;
      return {
        ...base,
        template: m.template ?? base.template,
        kicker: m.kicker ?? base.kicker,
        bottomLabel: m.bottomLabel ?? base.bottomLabel,
        palette: m.palette ?? base.palette,
        size: m.size ?? base.size,
        title: m.title ?? "",
        subtitle: m.subtitle ?? "",
        date: m.date ?? base.date,
        fields: Array.isArray(m.fields) && m.fields.length === 4 ? m.fields : base.fields,
        bullets: m.bullets ?? "",
        progress: m.progress ?? null,
        footer: m.footer ?? "",
        photos: [],
      };
    } catch {
      return null;
    }
  }

  function update(patch: Partial<SheetDoc>): void {
    doc = { ...doc, ...patch };
    // 用户动了正文（标题/字段/要点…），就不再认为页面还是素材包预设
    const contentKeys = ["title", "subtitle", "kicker", "bottomLabel", "fields", "bullets", "footer"] as const;
    if (contentKeys.some((k) => k in patch)) contentIsPack = false;
    persist();
    drawSoon();
    if ("size" in patch || "template" in patch) rebuild();
  }

  // ---------- 小部件 ----------

  function section(title: string, ...kids: (Node | string)[]): HTMLElement {
    return el("section", { class: "sec" }, el("h2", { text: title }), ...kids);
  }

  function chip(label: string, on: boolean, fn: () => void, extra?: string): HTMLElement {
    return el("button", { class: `chip${on ? " on" : ""}`, text: label, attrs: { type: "button", title: extra ?? "" }, on: { click: fn } });
  }

  function fieldRow(i: number): HTMLElement {
    const f = doc.fields[i];
    const label = el("input", {
      class: "mini",
      attrs: { placeholder: t("fieldLabel"), value: f.label, maxlength: "8" },
      on: {
        input: (e) => {
          const v = (e.target as HTMLInputElement).value;
          const fields = doc.fields.map((x, k) => (k === i ? { ...x, label: v } : x));
          update({ fields });
        },
      },
    });
    const value = el("input", {
      attrs: { placeholder: t("fieldValue"), value: f.value, maxlength: "22" },
      on: {
        input: (e) => {
          const v = (e.target as HTMLInputElement).value;
          const fields = doc.fields.map((x, k) => (k === i ? { ...x, value: v } : x));
          update({ fields });
        },
      },
    });
    return el("div", { class: "field-row" }, label, value);
  }

  function photoRow(p: SheetDoc["photos"][number], i: number): HTMLElement {
    const thumb = el("img", { class: "thumb", attrs: { src: p.url, alt: "" } });
    const cap = el("input", {
      attrs: { placeholder: t("captionPh"), value: p.caption, maxlength: "24" },
      on: {
        input: (e) => {
          const v = (e.target as HTMLInputElement).value;
          const photos = doc.photos.map((x, k) => (k === i ? { ...x, caption: v } : x));
          update({ photos });
        },
      },
    });
    const move = (dir: -1 | 1) => () => {
      const photos = [...doc.photos];
      const j = i + dir;
      if (j < 0 || j >= photos.length) return;
      [photos[i], photos[j]] = [photos[j], photos[i]];
      update({ photos });
      rebuild();
    };
    const del = () => {
      URL.revokeObjectURL(p.url);
      update({ photos: doc.photos.filter((_, k) => k !== i) });
      rebuild();
    };
    return el(
      "div",
      {
        class: "photo-row",
        // 整行可拖动换顺序：拖起时记下索引，放到另一行时把两张换个位置
        attrs: { draggable: "true", "data-idx": String(i) },
        on: {
          dragstart: (e) => {
            (e as DragEvent).dataTransfer?.setData("text/plain", String(i));
            (e.currentTarget as HTMLElement).classList.add("dragging");
          },
          dragend: (e) => {
            (e.currentTarget as HTMLElement).classList.remove("dragging");
          },
          dragover: (e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).classList.add("over");
          },
          dragleave: (e) => {
            (e.currentTarget as HTMLElement).classList.remove("over");
          },
          drop: (e) => {
            e.preventDefault();
            e.stopPropagation();
            const from = Number((e as DragEvent).dataTransfer?.getData("text/plain") ?? "-1");
            if (!Number.isInteger(from) || from < 0 || from === i) return;
            const photos = [...doc.photos];
            const [moved] = photos.splice(from, 1);
            photos.splice(i, 0, moved);
            update({ photos });
            rebuild();
          },
        },
      },
      el("span", { class: "idx", text: String(i + 1).padStart(2, "0") }),
      thumb,
      cap,
      el("button", { class: "icon", text: "↑", attrs: { type: "button", title: t("up") }, on: { click: move(-1) } }),
      el("button", { class: "icon", text: "↓", attrs: { type: "button", title: t("down") }, on: { click: move(1) } }),
      el("button", { class: "icon danger", text: "✕", attrs: { type: "button", title: t("remove") }, on: { click: del } }),
    );
  }

  // ---------- 导入 ----------

  const fileInput = el("input", { attrs: { type: "file", accept: "image/*,.heic,.heif", multiple: "" } });

  async function addFiles(files: File[]): Promise<void> {
    const { items, dropped } = await filesToPhotos(files);
    const merged = sortByTime([...doc.photos, ...items]).slice(0, MAX_PHOTOS);
    update({ photos: merged });
    rebuild();
    if (dropped > 0) alert(t("overflowing"));
  }

  fileInput.addEventListener("change", () => {
    const files = Array.from(fileInput.files ?? []);
    fileInput.value = "";
    if (files.length) void addFiles(files);
  });

  function dropzone(): HTMLElement {
    const zone = el(
      "div",
      { class: "drop" },
      el("strong", { text: t("drop") }),
      el("span", { text: t("dropHint") }),
      el("span", { class: "count", text: t("photos", { n: doc.photos.length }) }),
      fileInput,
    );
    zone.addEventListener("click", (e) => {
      if (e.target !== fileInput) fileInput.click();
    });
    zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      zone.classList.add("over");
    });
    zone.addEventListener("dragleave", () => zone.classList.remove("over"));
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove("over");
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length) void addFiles(files);
    });
    return zone;
  }

  // ---------- 导出 ----------

  function fileName(ext: string): string {
    const base = (doc.title || "dailysheet").replace(/[\\/:*?"<>|\s]+/g, "-").slice(0, 40);
    return `${base}-${doc.date || isoDate(new Date())}.${ext}`;
  }

  function sheetCanvas(): HTMLCanvasElement {
    return renderSheet(doc, templateById(doc.template), 2, lang);
  }

  function tainted(): void {
    // file:// 下把本地图片画进画布会把画布标记为「跨源」，浏览器不允许再导出
    window.alert(t("failTainted"));
  }

  function save(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob);
    const a = el("a", { attrs: { href: url, download: name } });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function exportBlob(canvas: HTMLCanvasElement, type: "png" | "jpg"): Promise<Blob | null> {
    const mime = type === "png" ? "image/png" : "image/jpeg";
    return new Promise((resolve) => {
      try {
        canvas.toBlob(resolve, mime, 0.94);
      } catch {
        tainted();
        resolve(null);
      }
    });
  }

  async function download(type: "png" | "jpg"): Promise<void> {
    const blob = await exportBlob(sheetCanvas(), type);
    if (!blob) return;
    save(blob, fileName(type));
    toast(t("toastPng", { px: SIZES[doc.size].px, size: prettySize(blob.size) }));
  }

  async function downloadPdf(): Promise<void> {
    try {
      const blob = await pdfFromCanvas(sheetCanvas(), { width: 595.28, height: 841.89, margin: 0 });
      save(blob, fileName("pdf"));
      toast(`${t("pdfOk")} · ${prettySize(blob.size)}`);
    } catch {
      tainted();
    }
  }

  async function copyImage(): Promise<void> {
    const canvas = sheetCanvas();
    const blob = await exportBlob(canvas, "png");
    if (!blob) return;
    try {
      if (!navigator.clipboard || typeof ClipboardItem === "undefined") throw new Error("unsupported");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast(t("copyOk"));
    } catch {
      // 剪贴板被浏览器拦住（http 非安全上下文、Safari 老版本等）：退回下载，别让用户白点
      toast(t("copyFail"), "warn");
      save(blob, fileName("png"));
    }
  }

  // ---------- 组装侧栏 ----------

  function applyPack(p: Pack): void {
    currentPack = p.id;
    const c = packContent(p, lang);
    doc = {
      ...doc,
      template: p.template,
      palette: p.palette,
      kicker: c.kicker,
      bottomLabel: c.bottomLabel,
      title: c.title,
      subtitle: c.subtitle,
      fields: c.fields.map((f) => ({ ...f })),
      bullets: c.bullets,
      footer: c.footer,
    };
    contentIsPack = true;
    persist();
    rebuild();
  }

  /** 切语言：内容还是素材包原样时，整页连正文一起换成另一种语言。 */
  function switchLang(next: Lang): void {
    if (next === lang) return;
    lang = next;
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    const pack = PACKS.find((p) => p.id === currentPack);
    if (contentIsPack && pack) {
      applyPack(pack);
      return;
    }
    persist();
    rebuild();
  }

  /** 首次进入/点问号时的介绍层：三句话讲清它是什么，配一段真录的小演示 */
  function openIntro(): void {
    if (document.querySelector(".intro")) return;

    const step = (n: string, title: string, desc: string) =>
      el(
        "li",
        { class: "intro-step" },
        el("span", { class: "intro-n", text: n }),
        el("div", { class: "intro-text" }, el("strong", { text: title }), el("p", { text: desc })),
      );

    const gif = el("img", { class: "intro-gif", attrs: { src: "media/demo.gif", alt: t("introDemo"), loading: "lazy" } });
    // 单文件版里没有 media/，图挂了就直接不显示，三步说明照样能看
    gif.addEventListener("error", () => gif.remove());

    const card = el(
      "div",
      { class: "intro-card" },
      gif,
      el(
        "div",
        { class: "intro-body" },
        el("h2", { text: t("introTitle") }),
        el("p", { class: "intro-lead", text: t("introLead") }),
        el(
          "ol",
          { class: "intro-steps" },
          step("1", t("introStep1"), t("introStep1d")),
          step("2", t("introStep2"), t("introStep2d")),
          step("3", t("introStep3"), t("introStep3d")),
        ),
        el(
          "div",
          { class: "intro-actions" },
          el("button", { class: "primary", text: t("introStart"), attrs: { type: "button" }, on: { click: () => close() } }),
          el("a", {
            class: "intro-link",
            text: `${t("introRepo")} ↗`,
            attrs: { href: REPO_URL, target: "_blank", rel: "noreferrer noopener" },
          }),
        ),
      ),
    );

    const wrap = el("div", { class: "intro", attrs: { role: "dialog", "aria-modal": "true" } }, card);

    function close(): void {
      wrap.remove();
      document.removeEventListener("keydown", onKey);
    }
    function onKey(ev: KeyboardEvent): void {
      if (ev.key === "Escape") close();
    }

    wrap.addEventListener("click", (ev) => {
      if (ev.target === wrap) close();
    });
    document.addEventListener("keydown", onKey);
    document.body.append(wrap);
    setTimeout(() => card.querySelector<HTMLElement>(".primary")?.focus(), 40);
  }

  function rebuild(): void {
    sidebar.replaceChildren();
    t = makeT(lang);

    sidebar.append(
      el(
        "header",
        { class: "brand" },
        el("div", { class: "brand-mark", text: "一页" }),
        el("div", { class: "brand-text" }, el("strong", { text: t("app") }), el("span", { text: t("tagline") })),
        el("button", {
          class: "lang",
          text: t("lang"),
          attrs: { type: "button" },
          on: {
            click: () => switchLang(lang === "zh" ? "en" : "zh"),
          },
        }),
        el("button", {
          class: "help",
          text: "?",
          attrs: { type: "button", title: t("introHelp"), "aria-label": t("introHelp") },
          on: { click: () => openIntro() },
        }),
      ),
    );

    // 照片
    const photoKids: (Node | string)[] = [dropzone()];
    if (doc.photos.length) {
      // 照片多一点时列表自己滚动，别把下面的字段/要点挤出屏幕
      const list = el("div", { class: "photo-list" });
      list.append(el("p", { class: "note", text: t("sortNote") }));
      doc.photos.forEach((p, i) => list.append(photoRow(p, i)));
      photoKids.push(list);
    } else {
      photoKids.push(el("p", { class: "note", text: t("emptyPhotos") }));
    }
    sidebar.append(section(t("importTitle"), ...photoKids));

    // 素材包
    const packs = el("div", { class: "chips" });
    for (const p of PACKS) {
      const on = p.id === currentPack;
      packs.append(chip(packName(p, lang), on, () => applyPack(p), packNote(p, lang)));
    }
    sidebar.append(section(t("pack"), packs));

    // 版式
    const tpls = el("div", { class: "chips" });
    for (const tpl of TEMPLATES) {
      const b = chip(
        lang === "en" ? tpl.en : tpl.zh,
        tpl.id === doc.template,
        () => update({ template: tpl.id }),
        lang === "en" ? tpl.hintEn : tpl.hintZh,
      );
      // 每个版式配一张 12×16 的小示意图，比纯文字好认
      b.prepend(el("i", { class: `mini mini-${tpl.id}` }));
      tpls.append(b);
    }
    sidebar.append(section(t("template"), tpls));

    // 尺寸 + 配色
    const sizeSel = el(
      "select",
      {
        on: {
          change: (e) => update({ size: (e.target as HTMLSelectElement).value as SizeKey }),
        },
      },
      ...(Object.keys(SIZES) as SizeKey[]).map((k) =>
        el("option", { attrs: { value: k, ...(k === doc.size ? { selected: "selected" } : {}) }, text: `${lang === "en" ? SIZES[k].en : SIZES[k].zh} · ${SIZES[k].px}` }),
      ),
    );
    const dots = el("div", { class: "dots" });
    for (const pl of PALETTES) {
      const b = el("button", {
        class: `dot${pl.id === doc.palette ? " on" : ""}`,
        attrs: { type: "button", title: lang === "en" ? pl.en : pl.zh },
        on: { click: () => update({ palette: pl.id }) },
      });
      b.style.background = pl.paper;
      b.style.setProperty("--accent", pl.accent);
      dots.append(b);
    }
    sidebar.append(section(t("size"), sizeSel, el("div", { class: "spacer8" }), section(t("palette"), dots)));

    // 页眉
    const titleIn = el("input", {
      attrs: { placeholder: t("titlePh"), value: doc.title, maxlength: "28" },
      on: { input: (e) => update({ title: (e.target as HTMLInputElement).value }) },
    });
    const subIn = el("input", {
      attrs: { placeholder: t("subtitlePh"), value: doc.subtitle, maxlength: "28" },
      on: { input: (e) => update({ subtitle: (e.target as HTMLInputElement).value }) },
    });
    const dateIn = el("input", {
      attrs: { type: "date", value: doc.date },
      on: { input: (e) => update({ date: (e.target as HTMLInputElement).value }) },
    });
    sidebar.append(
      section(
        t("head"),
        el("label", { class: "lbl", text: t("title") }),
        titleIn,
        el("label", { class: "lbl", text: t("subtitle") }),
        subIn,
        el("label", { class: "lbl", text: t("date") }),
        dateIn,
      ),
    );

    // 字段
    const rows = el("div", { class: "fields" });
    for (let i = 0; i < 4; i++) rows.append(fieldRow(i));
    sidebar.append(section(t("fields"), rows));

    // 要点
    const bullets = el("textarea", {
      attrs: { placeholder: t("bulletsPh"), rows: "5", maxlength: "260" },
      on: { input: (e) => update({ bullets: (e.target as HTMLTextAreaElement).value }) },
    });
    bullets.value = doc.bullets;
    sidebar.append(section(t("bullets"), bullets));

    // 进度
    const prog = el("input", {
      attrs: { type: "range", min: "0", max: "100", step: "1", value: String(doc.progress ?? 0) },
      on: {
        input: (e) => update({ progress: Number((e.target as HTMLInputElement).value) }),
      },
    });
    const progVal = el("span", { class: "val", text: doc.progress === null ? t("progressOff") : `${doc.progress}%` });
    const progRow = el("div", { class: "row" }, prog, progVal);
    const progToggle = el("button", {
      class: "ghost",
      text: doc.progress === null ? t("progress") : t("progressOff"),
      attrs: { type: "button" },
      on: {
        click: () => {
          update({ progress: doc.progress === null ? 60 : null });
          rebuild();
        },
      },
    });
    sidebar.append(section(t("progress"), progRow, progToggle));

    // 署名
    const foot = el("input", {
      attrs: { placeholder: t("footerPh"), value: doc.footer, maxlength: "30" },
      on: { input: (e) => update({ footer: (e.target as HTMLInputElement).value }) },
    });
    sidebar.append(section(t("footer"), foot));

    // 导出
    const scaleSel = el(
      "select",
      {
        on: {
          change: (e) => {
            scale = (e.target as HTMLSelectElement).value === "2" ? 2 : 1;
            drawSoon();
          },
        },
      },
      el("option", { attrs: { value: "2", ...(scale === 2 ? { selected: "selected" } : {}) }, text: "2x（推荐）" }),
      el("option", { attrs: { value: "1", ...(scale === 1 ? { selected: "selected" } : {}) }, text: "1x（快）" }),
    );
    sidebar.append(
      section(
        t("export"),
        el("label", { class: "lbl", text: t("scale") }),
        scaleSel,
        el("div", { class: "row" },
          el("button", { class: "primary", text: t("exportPng"), attrs: { type: "button" }, on: { click: () => void download("png") } }),
          el("button", { class: "ghost", text: t("copy"), attrs: { type: "button" }, on: { click: () => void copyImage() } }),
        ),
        el("div", { class: "row" },
          el("button", { class: "ghost", text: t("exportJpg"), attrs: { type: "button" }, on: { click: () => void download("jpg") } }),
          el("button", { class: "ghost", text: t("exportPdf"), attrs: { type: "button" }, on: { click: () => void downloadPdf() } }),
        ),
        el("p", { class: "hint", text: t("shortcuts") }),
        el("div", { class: "row" },
          el("button", { class: "ghost", text: t("demo"), attrs: { type: "button" }, on: { click: () => void loadDemo() } }),
          el("button", {
            class: "ghost danger",
            text: t("clear"),
            attrs: { type: "button" },
            on: {
              click: () => {
                revokeAll(doc.photos);
                const keepLang = lang;
                doc = emptyDoc();
                lang = keepLang;
                persist();
                rebuild();
              },
            },
          }),
        ),
      ),
    );

    sidebar.append(el("p", { class: "privacy", text: t("privacy") }));
    drawSoon();
  }

  // ---------- 示例素材 ----------

  async function loadDemo(): Promise<void> {
    const pack = PACKS.find((p) => p.id === "travel")!;
    applyPack(pack);
    // 单文件版常常是双击打开的，file:// 下 fetch 会被拦，所以内置一份清单兜底
    const DEMO_FALLBACK = [
      { file: "d1.jpg", caption: "盘山公路，雾在山腰", date: "2026-09-12" },
      { file: "d2.jpg", caption: "峡湾边，风把话吹散", date: "2026-09-12" },
      { file: "d3.jpg", caption: "瀑布要走二十分钟", date: "2026-09-12" },
      { file: "d4.jpg", caption: "河边扎营", date: "2026-09-13" },
      { file: "d5.jpg", caption: "运气好，撞见一道彩虹", date: "2026-09-13" },
      { file: "d6.jpg", caption: "房东的狗，赖着不走", date: "2026-09-14" },
      { file: "d7.jpg", caption: "抬头看见一只秃鹫", date: "2026-09-14" },
      { file: "d8.jpg", caption: "雪山，冷到手发麻", date: "2026-09-14" },
    ];
    try {
      const list = await fetch("./samples/list.json", { cache: "no-cache" })
        .then((r) => (r.ok ? (r.json() as Promise<{ file: string; caption: string; date?: string }[]>) : null))
        .catch(() => null)
        .then((v) => v ?? DEMO_FALLBACK);
      const photos: SheetDoc["photos"] = [];
      for (const [i, s] of list.slice(0, 9).entries()) {
        const url = new URL(`./samples/${s.file}`, location.href).href;
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = () => reject(new Error(s.file));
          im.src = url;
        }).catch(() => null);
        if (!img) continue;
        photos.push({
          id: `demo${i}`,
          url,
          img,
          caption: s.caption,
          name: s.file,
          takenAt: s.date ? new Date(`${s.date}T09:00:00`) : null,
        });
      }
      if (photos.length) update({ photos });
    } catch {
      /* 没有示例素材也不影响使用 */
    }
    rebuild();
  }

  // 快捷键：Ctrl+S 导出 PNG，Ctrl+Shift+S 导出 PDF，Ctrl+Shift+C 复制图片
  window.addEventListener("keydown", (e) => {
    if (!(e.metaKey || e.ctrlKey)) return;
    const k = e.key.toLowerCase();
    if (k === "s") {
      e.preventDefault();
      if (e.shiftKey) void downloadPdf();
      else void download("png");
    } else if (k === "c" && e.shiftKey) {
      e.preventDefault();
      void copyImage();
    }
  });

  // 直接往页面里粘贴截图
  window.addEventListener("paste", (e) => {
    const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
    if (files.length) void addFiles(files);
  });

  // 给自动化脚本 / 高级用户的调试入口（README 里有说明）
  (window as unknown as { __sheetApi?: unknown }).__sheetApi = {
    set: (patch: Partial<SheetDoc>) => update(patch),
    setTemplate: (id: TemplateId) => update({ template: id }),
    setLang: (next: Lang) => switchLang(next),
    applyPack: (id: string) => {
      const p = PACKS.find((x) => x.id === id);
      if (p) applyPack(p);
    },
    loadDemo,
    getDoc: () => doc,
    canvas: () => (window as unknown as { __sheetCanvas?: HTMLCanvasElement }).__sheetCanvas,
    /** 返回 PDF 字节数，方便自检/截图脚本断言（不触发下载） */
    pdfBytes: async (): Promise<number> => {
      const blob = await pdfFromCanvas(sheetCanvas(), { width: 595.28, height: 841.89, margin: 0 });
      (window as unknown as { __lastPdf?: Blob }).__lastPdf = blob;
      return blob.size;
    },
    toast,
  };

  void doc;
  rebuild();
  const autoPack = PACKS.find((p) => p.id === currentPack);
  if (!localStorage.getItem(STORE_KEY) && autoPack) applyPack(autoPack);

  // 地址栏参数：?title=&pack=&template=&size=&palette=
  // 用来做「模板分享链接」——对方打开就是排好版的空壳，直接丢照片就行。
  const q = new URLSearchParams(location.search);
  const packParam = PACKS.find((p) => p.id === q.get("pack"));
  if (packParam) applyPack(packParam);
  const urlPatch: Partial<SheetDoc> = {};
  const qTitle = q.get("title")?.trim();
  if (qTitle) urlPatch.title = qTitle.slice(0, 40);
  const qSub = q.get("subtitle")?.trim();
  if (qSub) urlPatch.subtitle = qSub.slice(0, 60);
  const tplParam = TEMPLATES.find((x) => x.id === q.get("template"));
  if (tplParam) urlPatch.template = tplParam.id;
  const sizeParam = q.get("size");
  if (sizeParam && sizeParam in SIZES) urlPatch.size = sizeParam as SizeKey;
  const palParam = PALETTES.find((x) => x.id === q.get("palette"));
  if (palParam) urlPatch.palette = palParam.id;
  if (Object.keys(urlPatch).length) update(urlPatch);

  // 首次打开塞点示例，避免空白页劝退。
  // 但双击打开的单文件版（file://）不能这么做：把本地图片画进 canvas 会污染画布，导出会被浏览器拦。
  if (location.protocol !== "file:" && !localStorage.getItem(`${STORE_KEY}.demo`)) {
    localStorage.setItem(`${STORE_KEY}.demo`, "1");
    void loadDemo();
  } else if (location.protocol === "file:" && !doc.photos.length) {
    sidebar.append(
      el("p", {
        class: "privacy",
        text: "双击打开的单文件版：受浏览器限制，示例图会让画布无法导出，所以不自动加载。把你的照片拖进来就能正常导出。",
      }),
    );
  }

  // 第一次来先讲清这是什么（之后不再打扰，侧栏的问号可以随时叫回来）
  if (!localStorage.getItem(INTRO_KEY)) {
    localStorage.setItem(INTRO_KEY, "1");
    setTimeout(openIntro, 700);
  }
}
