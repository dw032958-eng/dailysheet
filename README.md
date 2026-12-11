# 一页 · dailysheet

把「今天拍的一堆照片 + 几条要点」排成一张干净的 A4 / 竖版图，**完全在浏览器里跑，照片不上传**。

![拖入照片 → 自动分天 → 换版式 → 导出](public/media/demo.gif)

三件事：**拖照片**（按拍摄时间自动分天）→ **选素材包 + 版式**（五套包 × 五种版式）→ **导出 PNG**（4 种尺寸 × 2 倍清晰度，微信/打印直接发）。

适合：施工日报、门店日结、旅行纪事、活动复盘、宠物成长记录——任何「每天/每几天要交一份带照片的汇报」的场景。

> Photos + a few lines of text → one printable sheet. 100% client-side, no upload, no account, no tracking.
> [▶ 看 10 秒演示](public/media/demo.mp4) · [在线使用](https://dw032958-eng.github.io/dailysheet/)

---

## 它长什么样

| 网格版 `grid` | 主图版 `hero` |
| --- | --- |
| ![网格](docs/template-grid.jpg) | ![主图](docs/template-hero.jpg) |
| **时间轴版 `timeline`** | **周报版 `week`** |
| ![时间轴](docs/template-timeline.jpg) | ![周报](docs/template-week.jpg) |
| **纯文字版 `note`** | |
| ![纯文字](docs/template-note.jpg) | |

---

## 为什么不用 Canva / 小红书的拼图模板

| | 现成拼图工具 | 长图排版工具 | dailysheet |
| --- | --- | --- | --- |
| 只负责「照片摆好看」 | ✅ | ❌ | ❌ |
| 带**结构化字段**（部位/天气/班组…） | ❌ | 要自己画 | ✅ 换素材包就行 |
| **要点清单 + 进度条** | ❌ | 手画 | ✅ |
| 按 **EXIF 拍摄时间**自动分天 | ❌ | ❌ | ✅ |
| 横图/竖图混排自适应 | 半 | 半 | ✅ 按素材形状算网格 |
| 离线、不上传 | 半 | 半 | ✅ 单个 HTML 也能跑 |
| 输出尺寸固定可预期 | ✅ | 半 | ✅ 4 种尺寸 × 2 倍清晰度 |

核心差异只有一句：**别人做的是「拼图」，这里做的是「汇报图」**——照片下面要有字段，下面要有一句话结论。

---

## 功能

- **照片**：拖拽 / 点选 / `Ctrl+V` 粘贴，最多 60 张；读 EXIF 拍摄时间，按天分组、按时间排序；面板里拖拽排序、逐张写说明；HEIC 自动转 JPG（动态加载 `heic2any`）
- **版式**：`grid` 网格 / `hero` 主图 / `timeline` 时间轴 / `week` 周报 / `note` 纯文字，五套共用同一套页眉页脚
- **自适应网格**：按照片的实际宽高比挑列数，横图给横格、竖图给竖格；空格会被重罚，避免「一排三个里空一个」
- **素材包**：施工 / 门店 / 旅行 / 活动 / 宠物 / 空白，一键换掉标题、字段、要点、配色
- **配色**：5 套（工程深蓝、门店暖橙、旅行墨绿、夜场、极简黑白），整张图纸统一换色
- **尺寸**：3:4、9:16、1:1、A4 打印，导出按 2 倍分辨率（A4 = 2480×3508）
- **导出**：PNG / JPG，文件名自动带标题与日期；`Ctrl/Cmd + S`。也能导出 A4 PDF 发给打图店：`Ctrl/Cmd + P` 或导出面板里的「导出 PDF」
- **可分享的模板链接**：`?pack=travel&template=week&title=在挪威的三天`，打开就是排好版的空壳
- **隐私**：所有计算在本地 canvas 完成，没有后端、没有埋点、没有字体 CDN

---

## 快速开始

需求：Node.js ≥ 18。

```bash
git clone https://github.com/<your-name>/dailysheet.git
cd dailysheet
npm install
npm run dev          # http://127.0.0.1:5173
```

只想要一个能双击打开的离线文件：

```bash
npm run build:single   # 产物：dist-single/index.html（单文件，含所有 JS/CSS）
```

打开后拖照片 → 填字段 → 导出 PNG。

### 直接用 github pages

推到 GitHub 后开 Pages（`Settings → Pages → Source: GitHub Actions`），推 `main` 会自动发布。

---

## 使用

1. **照片**：拖进左侧虚线框，或直接 `Ctrl+V` 粘贴截图。缩略图右上角可以删、可以改说明。
2. **自动分天**：读 EXIF 拍摄时间；没有时间信息的排在最后。
3. **字段**：四行「标签 / 值」，素材包会预填（施工包是：施工部位、天气气温、作业班组、工期）。
4. **要点**：一行一条，最多 6 条；`-` `·` `•` 开头的符号会被自动去掉。
5. **进度**：拉滑块，右侧显示「已完 x% · 剩余 y%」；也可以关掉。
6. **导出**：PNG 适合发群、JPG 体积小；`清晰度 2×` 是默认，A4 打印也够。

### 快捷键

| 键 | 作用 |
| --- | --- |
| `Ctrl/Cmd + S` | 导出 PNG |
| `Ctrl/Cmd + P` | 导出 A4 PDF |
| `Ctrl/Cmd + V` | 粘贴剪贴板里的图片 |
| — | 切换版式/素材包会保留已填的文字 |

---

## 隐私

- 照片**只在本机内存里**，页面不发起任何上传请求
- 没有账号、没有 Cookie 追踪、没有第三方统计
- 字体用系统字体（`PingFang SC` / `Microsoft YaHei` / `Noto Sans SC`），不请求外部 CDN
- 设置存在浏览器 `localStorage`（键 `dailysheet.v2`），只有版面参数，没有图片

---

## 开发

```
src/
├─ core/
│  ├─ doc.ts        文档模型：SheetDoc / PhotoItem / SIZES / PALETTES
│  ├─ draw.ts       绘制原语：字体、折行、按 cover 裁图、纸纹
│  ├─ exif.ts       从 JPEG 头部读 DateTimeOriginal（无依赖）
│  ├─ layout.ts     纯函数布局：ratiosOf / cellAspectOf / planGrid / groupByDay
│  └─ render.ts     Painter：页眉、字段、底部块、页脚
├─ templates/       grid / hero / timeline / week / note
├─ packs/           6 套素材包预设
├─ ui/              app.ts（侧栏 + 状态 + 地址栏参数）、photos.ts（载入/排序）、i18n.ts
└─ main.ts          挂载入口
tests/              纯逻辑单测（vitest，不需要浏览器）
scripts/            shot.mjs（CDP 截图）、render-samples.mjs（生成 docs 截图）
```

```bash
npm run typecheck    # tsc --noEmit
npm test             # 24 个单测：布局打分、分天、素材包完整性、配色尺寸
npm run build        # 产物 dist/
npm run build:single # 产物 dist-single/index.html 单文件
```

设计约定：

- **布局是纯函数**（`layout.ts` 只吃数字，不碰 DOM），所以能直接单测；画图在 `render.ts`
- **一张图一个 canvas**，逻辑宽 1080，导出时按倍数放大重绘（不是放大位图）
- 模板只负责「页眉页脚之间的那一块」，页眉和底部原则上一个都不改，四套版式看起来才像一家人

---

## Roadmap

- [x] 一个真正的「周报」版式（一周 7 天 × 每天几行）
- [x] 从剪贴板/文件夹批量导入时保留时间顺序
- [x] 可选的 PDF 导出（A4 打印更稳）
- [ ] 用户自定义素材包并存成 JSON（导出/导入配置）
- [ ] 更多语言（日语、繁体）

---

## 贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。提交前请先跑 `npm run typecheck && npm test`。

## 许可

[MIT](LICENSE) © contributors

## English

**dailysheet** turns a day's photos plus a few lines of notes into one printable sheet (A4 / portrait) — for site daily reports, store logs, travel journals, event recaps, pet growth records.

- 5 layouts (grid / hero / timeline / weekly / note), 6 content packs, 5 palettes, 4 output sizes
- Export PNG/JPG at 2x, or an A4 PDF ready for the print shop
- EXIF-based day grouping, aspect-aware grid, HEIC support
- 100% client-side: no upload, no account, no tracking; ships as a single HTML file too
- TypeScript + Vite, layout math unit-tested (24 tests), MIT licensed

```bash
npm install && npm run dev      # dev server
npm run build:single            # dist-single/index.html — open it directly
```
