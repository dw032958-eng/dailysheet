/** 极简 CDP 客户端：连上一个真实页面（跳过 Edge 的 edge:// 弹窗页），可以导航、求值、截图。 */

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Cdp {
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
  send(method, params = {}, timeout = 30000) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.waiting.delete(id)) reject(new Error(`${method} 超时`));
      }, timeout);
    });
  }
  /** 求值并直接拿值（对象会被 JSON 序列化后再解析） */
  async value(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text ?? "求值失败");
    return res.result?.value;
  }
  close() {
    this.ws.close();
  }
}

/** 连到已经开着的无头浏览器；多个 target 时挑「不是 edge:// 弹窗」的那个。 */
export async function connect(port = 9431) {
  const res = await fetch(`http://127.0.0.1:${port}/json/list`);
  const list = await res.json();
  const pages = list.filter((t) => t.type === "page" && !/^edge:\/\//.test(t.url));
  const target = pages[0] ?? list.find((t) => t.type === "page");
  if (!target) throw new Error("没有可用的页面 target");

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => {
    ws.addEventListener("open", r);
    ws.addEventListener("error", j);
  });
  const cdp = new Cdp(ws);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  return cdp;
}

/** 打开页面并等到脚本跑完一轮 */
export async function open(cdp, url, settleMs = 2500) {
  await cdp.send("Page.navigate", { url });
  await sleep(settleMs);
}
