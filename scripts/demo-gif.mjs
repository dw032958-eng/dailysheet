/**
 * 录一段真操作的小演示：空纸 → 示例照进来 → 切版式。
 *
 *   node scripts/demo-gif.mjs http://127.0.0.1:5180 out-frames 9431
 *
 * 走 CDP 的 Page.startScreencast（比定时截图顺，跟着渲染帧走），
 * 出来的是一串 jpeg，交给 ffmpeg 合成 GIF。
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { connect, sleep } from "./cdp.mjs";

const url = process.argv[2] ?? "http://127.0.0.1:5180/";
const outDir = process.argv[3] ?? "demo-frames";
const port = Number(process.argv[4] ?? 9431);

mkdirSync(outDir, { recursive: true });

const cdp = await connect(port);
await cdp.send("Emulation.setDeviceMetricsOverride", {
  width: 1280,
  height: 800,
  deviceScaleFactor: 2,
  mobile: false,
});

await cdp.send("Page.navigate", { url });
for (let i = 0; i < 40; i++) {
  await sleep(250);
  const ok = await cdp.value("Boolean(window.__sheetApi && document.querySelector('#sheet'))").catch(() => false);
  if (ok) break;
}
await sleep(1200);

// 干净开场：清掉演示数据与本地缓存，再刷一遍
await cdp.value(`(() => {
  localStorage.removeItem('dailysheet.lang');
  localStorage.removeItem('dailysheet.v1');
  localStorage.removeItem('dailysheet.demo');
  return 1;
})()`);
await cdp.send("Page.navigate", { url });
for (let i = 0; i < 40; i++) {
  await sleep(250);
  const ok = await cdp.value("Boolean(window.__sheetApi && document.querySelector('#sheet'))").catch(() => false);
  if (ok) break;
}
await cdp.value("window.__sheetApi.set({ template: 'note' }); 1");
// 录屏时把背景光斑与入场动画停掉：画面里一直在动的东西会让 GIF 每帧都不同，白白涨几倍体积
await cdp.value(`(() => {
  const st = document.createElement('style');
  st.textContent = 'body::before{animation:none!important} .sec{animation:none!important}';
  document.head.appendChild(st);
  return 1;
})()`);
await sleep(700);

const frames = [];
let stopping = false;
cdp.ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.method !== "Page.screencastFrame") return;
  frames.push(msg.params.data);
  cdp.send("Page.screencastFrameAck", { sessionId: msg.params.sessionId }).catch(() => {});
});

const t0 = Date.now();
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 80, maxWidth: 1280, maxHeight: 800, everyNthFrame: 1 });
await sleep(600);

// 一、把示例照片放进来（八张，带说明），停一下让人看清
await cdp.value("window.__sheetApi.loadDemo(); 1");
await sleep(1500);

// 二、切版式：网格 → 主图 → 时间轴 → 周报
for (const tpl of ["grid", "hero", "timeline", "week"]) {
  await cdp.value(`window.__sheetApi.set({ template: '${tpl}' }); 1`);
  await sleep(950);
}

// 三、停在网格上收尾
await cdp.value("window.__sheetApi.set({ template: 'grid' }); 1");
await sleep(900);

stopping = true;
await cdp.send("Page.stopScreencast", {});
await sleep(400);

const ms = Date.now() - t0;
frames.forEach((data, i) => {
  writeFileSync(join(outDir, `f${String(i).padStart(4, "0")}.jpg`), Buffer.from(data, "base64"));
});

console.log(JSON.stringify({ frames: frames.length, seconds: Math.round(ms / 100) / 10, fps: Math.round((frames.length / ms) * 10000) / 10 }));
cdp.close();

