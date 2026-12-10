/**
 * 截一张图：优先取页面里的画布（就是最终导出的那张 A4 图），拿不到再截整页。
 * 用法：node scripts/shot.mjs <url> <out.png> [waitMs] [port]
 */
import { writeFileSync } from "node:fs";
import { connect, open, sleep } from "./cdp.mjs";

const [url = "http://127.0.0.1:5180/", out = "shot.png", waitMs = "3000", port = "9431"] = process.argv.slice(2);

const cdp = await connect(Number(port));
await open(cdp, url, Number(waitMs));

const state = await cdp.value(`JSON.stringify({ err: window.__lastError ?? null, hasCanvas: !!window.__sheetCanvas })`);
const dataUrl = await cdp.value(`(() => { const c = window.__sheetApi?.canvas?.(); return c ? c.toDataURL("image/png") : ""; })()`).catch(() => "");

if (typeof dataUrl === "string" && dataUrl.startsWith("data:image/png;base64,")) {
  const buf = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
  writeFileSync(out, buf);
} else {
  // 画布还没准备好：退化成整页截图
  await sleep(1200);
  const shot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
  writeFileSync(out, Buffer.from(shot.data, "base64"));
}
console.log("state:", state);
console.log("wrote", out);
cdp.close();
