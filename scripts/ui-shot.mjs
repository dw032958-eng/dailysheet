// 整页截图：加载示例 → 切语言/版式 → 截整个视口（含侧栏），用来目检界面。
// 用法：node scripts/ui-shot.mjs <url> <out.png> <zh|en> <template> [port] [width] [height]
import { writeFileSync } from "node:fs";
import { connect } from "./cdp.mjs";

const [url, out, lang = "zh", template = "grid", port = "9500", width = "1500", height = "1000", pack = "site"] = process.argv.slice(2);
const cdp = await connect(port);

await cdp.send("Emulation.setDeviceMetricsOverride", {
  width: Number(width),
  height: Number(height),
  deviceScaleFactor: 1,
  mobile: false,
});
await cdp.send("Page.navigate", { url });

// 等应用挂载完
for (let i = 0; i < 60; i++) {
  const ok = await cdp.value("!!(window.__sheetApi && document.querySelector('canvas'))");
  if (ok) break;
  await new Promise((r) => setTimeout(r, 250));
}

const state = await cdp.value(`(async()=>{
  const api = window.__sheetApi;
  if (!api) return { err: "no api" };
  await api.loadDemo();
  api.applyPack(${JSON.stringify(pack)});
  api.setLang(${JSON.stringify(lang)});
  api.set({ template: ${JSON.stringify(template)} });
  await new Promise(r => setTimeout(r, 1100));
  return {
    lang: document.documentElement.lang,
    packs: [...document.querySelectorAll(".chips")][1]?.innerText.replace(/\\s+/g, " ").trim() ?? "",
    h2: [...document.querySelectorAll(".sec h2")].map(h => h.textContent),
    pill: document.querySelector(".pill")?.textContent ?? "",
    title: document.querySelector("input[data-k=title]")?.value ?? "",
    sizeOpts: [...document.querySelectorAll("select option")].slice(0, 2).map(o => o.textContent),
  };
})()`);
console.log("state:", JSON.stringify(state, null, 0));

await cdp.send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 243, g: 239, b: 231, a: 1 } });
const shot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
writeFileSync(out, Buffer.from(shot.data, "base64"));
console.log("wrote", out, Math.round(Buffer.from(shot.data, "base64").length / 1024), "KB");
cdp.close();
