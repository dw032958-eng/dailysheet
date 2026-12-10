# 参与贡献

## 本地开发

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run typecheck  # 类型检查
npm test           # 纯逻辑单测
```

提交前请保证 `npm run typecheck && npm test` 全绿。

## 想加一套「素材包」

改 `src/packs/index.ts`，往 `PACKS` 里加一项即可：

```ts
{
  id: "cafe",
  kicker: "咖啡 / CAFE",
  bottomLabel: "今天 / TODAY",
  zh: "咖啡店日结",
  en: "Cafe daily",
  note: "杯数、主推豆、损耗",
  palette: "shop",
  template: "grid",
  title: "今日出杯",
  subtitle: "日结记录",
  fields: [
    { label: "出杯", value: "86 杯" },
    { label: "主推豆", value: "埃塞 日晒" },
    { label: "损耗", value: "3 杯" },
    { label: "值班", value: "小林" },
  ],
  bullets: "上午排队最长 8 人\n新品试出 12 杯\n豆子补货到仓",
  footer: "店长 小林",
}
```

配色只能用 `PALETTES` 里已有的 `id`；需要新配色就去 `src/core/doc.ts` 加。

## 想加一个版式

1. 在 `src/templates/` 新建文件，导出 `SheetTemplate`（`id` 要加进 `TemplateId`）
2. `body(p: Painter)` 里只画「页眉页脚之间」那一块，用 `p.W / p.H / p.M / p.pal` 现成的量
3. 在 `src/templates/index.ts` 的 `TEMPLATES` 里注册，侧栏会自动出现
4. 别在模板里写死坐标——用 `p.measure()` 量文字，用 `layout.ts` 的纯函数算网格

## 风格约定

- 注释与 UI 文案用中文，代码标识符用英文
- 布局计算放 `layout.ts`（可单测），绘制放 `render.ts` / 模板
- 不引入运行时依赖，除非能说明为什么（目前只有 `heic2any`，且是动态加载）
- 不请求外部资源：字体、图片、统计都不要
