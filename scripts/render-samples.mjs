/**
 * 用无头 Edge 把 4 个版式各渲染一张 PNG，放进 docs/ 当 README 截图。
 * 用法：先 `npm run dev`，再
 *   node scripts/render-samples.mjs http://127.0.0.1:5180 9431 docs
 */
import { writeFileSync } from "node:fs";

const [url = "http://127.0.0.1:5180", port = "9431", outDir = "docs"] = process.argv.slice(2);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function wsUrl() {
  const res = await fetch(`http://127.0.0.1:${port}/json/list`);
  const list = await res.json();
  const page = list.find((t) => t.type === "page");
  if (!page) throw new Error("没有可用的页面 target");
  return page.webSocketDebuggerUrl;
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.waiting = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      const p = this.waiting.get(msg.id);
      if (!p) return;
      this.waiting.delete(msg.id);
      msg.error ? p.reject(new Error(`${msg.error.message} (${JSON.stringify(msg.error.data ?? null)})`)) : p.resolve(msg.result);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.waiting.delete(id)) reject(new Error(`${method} 超时`));
      }, 30000);
    });
  }
}

const ws = new WebSocket(await wsUrl());
await new Promise((r, j) => {
  ws.addEventListener("open", r);
  ws.addEventListener("error", j);
});
const cdp = new Cdp(ws);
await cdp.send("Page.enable");
await cdp.send("Page.navigate", { url });
await sleep(2500);

// 同一个浏览器 profile 只在第一次自动塞示例；重跑时手动补一次，否则截出来是空纸
await cdp.send("Runtime.evaluate", { expression: "window.__sheetApi && window.__sheetApi.loadDemo()", awaitPromise: true });
await sleep(2200);

const templates = ["grid", "hero", "timeline", "week", "note"];
for (const t of templates) {
  const res = await cdp.send("Runtime.evaluate", {
    expression: `(() => { __sheetApi.setTemplate("${t}"); __sheetApi.set({ size: "3:4" }); return 1; })()`,
    awaitPromise: true,
  });
  if (res.exceptionDetails) throw new Error(`切版式 ${t} 失败：${res.exceptionDetails.text}`);
  await sleep(900);
  const shot = await cdp.send("Runtime.evaluate", {
    expression: `__sheetApi.canvas().toDataURL("image/png")`,
    awaitPromise: true,
  });
  const dataUrl = shot.result?.value ?? "";
  const comma = dataUrl.indexOf(",");
  if (comma < 0) throw new Error(`取 ${t} 画布失败`);
  const buf = Buffer.from(dataUrl.slice(comma + 1), "base64");
  const path = `${outDir}/template-${t}.jpg`;
  writeFileSync(path, buf);
  console.log(`wrote ${path} ${buf.length} bytes`);
}
ws.close();
