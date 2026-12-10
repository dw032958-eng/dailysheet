/** 截整页（含左侧工具面板），用来看「打开后是什么样」。 */
import { connect, open, sleep } from "./cdp.mjs";
import { writeFileSync } from "node:fs";

const [url = "http://127.0.0.1:5180/", out = "ui.png", port = "9431", w = "1500", hgt = "1000"] = process.argv.slice(2);
const cdp = await connect(Number(port));
await cdp.send("Emulation.setDeviceMetricsOverride", { width: Number(w), height: Number(hgt), deviceScaleFactor: 1, mobile: false });
await open(cdp, url, 5000);
await sleep(1500);
const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
writeFileSync(out, Buffer.from(shot.data, "base64"));
console.log("wrote", out);
cdp.close();
