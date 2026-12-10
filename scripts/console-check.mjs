/** 打开一个 URL，把控制台错误、未捕获异常和页面状态打出来，用来快速定位白屏。 */
import { connect, open, sleep } from "./cdp.mjs";

const [url, port = "9431"] = process.argv.slice(2);
const cdp = await connect(Number(port));

const problems = [];
cdp.ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.method === "Runtime.exceptionThrown") {
    const d = msg.params.exceptionDetails;
    problems.push(`exception: ${d.text} ${d.exception?.description ?? d.exception?.value ?? ""}`);
  }
  if (msg.method === "Runtime.consoleAPICalled" && (msg.params.type === "error" || msg.params.type === "warning")) {
    problems.push(`${msg.params.type}: ${(msg.params.args ?? []).map((a) => a.value ?? a.description ?? a.type).join(" ")}`);
  }
});

await open(cdp, url, 3000);
await sleep(1500);
const state = await cdp.value(`JSON.stringify({
  canvas: !!window.__sheetCanvas,
  api: !!window.__sheetApi,
  chips: document.querySelectorAll(".chip").length,
  template: window.__sheetApi?.getDoc?.().template ?? null,
  photos: window.__sheetApi?.getDoc?.().photos?.length ?? 0,
  textLen: document.body.innerText.length,
})`);
console.log("state:", state);
console.log(problems.length ? problems.join("\n") : "no console errors");
cdp.close();
