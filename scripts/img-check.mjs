/** 在页面里试加载一张本地图片，确认 file:// 下 <img> 能不能用。 */
import { connect, open, sleep } from "./cdp.mjs";

const [url, port = "9431", imgRel = "./samples/d1.jpg"] = process.argv.slice(2);
const cdp = await connect(Number(port));
await open(cdp, url, 2000);
await sleep(500);
const out = await cdp.value(`new Promise((resolve) => {
  const src = new URL(${JSON.stringify(imgRel)}, location.href).href;
  const im = new Image();
  im.onload = () => resolve(JSON.stringify({ ok: true, w: im.naturalWidth, src }));
  im.onerror = () => resolve(JSON.stringify({ ok: false, src }));
  im.src = src;
  setTimeout(() => resolve(JSON.stringify({ ok: false, timeout: true, src })), 4000);
})`);
console.log("img:", out);
cdp.close();
