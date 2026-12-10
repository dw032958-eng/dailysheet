/** v0.2 自检：周报版式渲染、PDF 生成、复制路径是否走到预期分支。 */
import { writeFileSync } from "node:fs";
import { connect, sleep } from "./cdp.mjs";

const url = process.argv[2] ?? "http://127.0.0.1:5180/";
const port = Number(process.argv[3] ?? 9431);
const outPng = process.argv[4] ?? "docs/template-week.jpg";

const cdp = await connect(port);
await cdp.send("Page.enable");
await cdp.send("Browser.grantPermissions", { permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"] });
await cdp.send("Page.navigate", { url });
for (let i = 0; i < 45; i++) {
  await sleep(400);
  const ready = await cdp.value("!!(window.__sheetApi && window.__sheetApi.canvas())").catch(() => false);
  if (ready) break;
}
await sleep(1800);

const info = await cdp.value(`(async () => {
  const api = window.__sheetApi;
  api.setTemplate("week");
  api.set({ title: "一周工地纪事", subtitle: "3 号楼 · 第 47 周", pack: "site" });
  await new Promise((r) => setTimeout(r, 400));
  return { photos: api.getDoc().photos.length, template: api.getDoc().template };
})()`);

const pdfSize = await cdp.value("window.__sheetApi.pdfBytes()");
const toastA = await cdp.value(
  `(() => { window.__sheetApi.toast("已导出 2160 × 2880 · 1.9 MB"); return document.querySelector(".toast")?.textContent; })()`,
);
const copyState = await cdp.value(`(async () => {
  const api = window.__sheetApi;
  const c = api.canvas();
  const blob = await new Promise((r) => c.toBlob(r, "image/png"));
  let ok = false, err = null;
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    ok = true;
  } catch (e) { err = String(e && e.name || e); }
  return { clipboard: ok, err, pngKB: Math.round(blob.size / 1024) };
})()`);

const shot = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 88, captureBeyondViewport: true });
writeFileSync(outPng, Buffer.from(shot.data, "base64"));

const short = await cdp.value("(() => { const c = document.querySelector('canvas'); return c ? [c.width, c.height] : null; })()");
console.log(JSON.stringify({ info, pdfSize, toastA, copyState, canvas: short }, null, 1));
cdp.close();
