/** 不导航，直接看当前这一页的真实状态（用来验证「第一次打开」的体验）。 */
import { connect, sleep } from "./cdp.mjs";
import { writeFileSync } from "node:fs";

const [port = "9440", out = ""] = process.argv.slice(2);
const cdp = await connect(Number(port));
await sleep(2500);
const state = await cdp.value(`JSON.stringify({
  url: location.href,
  canvas: !!window.__sheetCanvas,
  template: window.__sheetApi?.getDoc?.().template ?? null,
  photos: window.__sheetApi?.getDoc?.().photos?.length ?? 0,
  title: window.__sheetApi?.getDoc?.().title ?? null,
})`);
console.log("first-load:", state);
if (out) {
  const dataUrl = await cdp.value(`(() => { const c = window.__sheetApi?.canvas?.(); return c ? c.toDataURL("image/png") : ""; })()`);
  if (typeof dataUrl === "string" && dataUrl.startsWith("data:")) {
    writeFileSync(out, Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64"));
    console.log("wrote", out);
  }
}
cdp.close();
