import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(check, label, timeout = 18000) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      last = error;
    }
    await delay(125);
  }
  throw new Error(label + (last ? " (" + last.message + ")" : ""));
}

async function launch() {
  const executable = process.env.EDGE_PATH || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "sthapna-622-"));
  const child = spawn(executable, ["--headless", "--disable-gpu", "--disable-extensions",
    "--disable-software-rasterizer", "--no-sandbox", "--remote-debugging-port=0",
    "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
  let spawnError;
  child.on("error", (error) => { spawnError = error; });
  let endpoint;
  let address;
  try {
    address = await until(() => {
      if (spawnError) throw spawnError;
      const marker = path.join(profile, "DevToolsActivePort");
      return fs.existsSync(marker) && fs.readFileSync(marker, "utf8").split(/\r?\n/);
    }, "Edge did not start");
    endpoint = "http://127.0.0.1:" + address[0];
  } catch (error) {
    child.kill();
    throw error;
  }
  const origin = process.env.STHAPNA_TEST_URL || "http://localhost:3324";
  const tabs = [];
  return {
    async tab() {
      const response = await fetch(endpoint + "/json/new?about:blank", { method: "PUT" });
      const tab = await connect((await response.json()).webSocketDebuggerUrl, origin);
      tabs.push(tab);
      return tab;
    },
    async close() {
      const browser = new WebSocket("ws://127.0.0.1:" + address[0] + address[1]);
      try {
        await new Promise((resolve, reject) => {
          browser.onopen = resolve;
          browser.onerror = reject;
        });
        browser.send(JSON.stringify({ id: 1, method: "Browser.close" }));
      } finally {
        tabs.forEach((tab) => tab.close());
        await Promise.race([new Promise((resolve) => child.once("exit", resolve)), delay(1500)]);
        if (child.exitCode === null) child.kill();
        // Remove only the isolated profile created for this run.
        if (path.dirname(profile) === os.tmpdir() && path.basename(profile).startsWith("sthapna-622-")) {
          try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* Edge may still be closing. */ }
        }
      }
    },
  };
}

async function connect(url, origin) {
  const socket = new WebSocket(url);
  const pending = new Map();
  const errors = [];
  let id = 0;
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    const callback = pending.get(message.id);
    if (callback) {
      pending.delete(message.id);
      callback(message);
    }
    if (message.method === "Runtime.exceptionThrown") {
      errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    }
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      errors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(" "));
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, (response) => response.error ? reject(new Error(response.error.message)) : resolve(response.result));
    socket.send(JSON.stringify({ id, method, params }));
  });
  await send("Runtime.enable");
  async function run(expression) {
    const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  const wait = (expression, label) => until(() => run(expression), label);
  const see = (text) => wait("document.body?.innerText.includes(" + JSON.stringify(text) + ")", "Missing " + text);
  async function element(selector) {
    const node = "document.querySelector(" + JSON.stringify(selector) + ")";
    await wait("Boolean(" + node + ")", "Missing " + selector);
    return node;
  }
  return {
    send, run, wait, see, errors,
    close: () => socket.close(),
    async go(route) {
      const previous = await run("performance.timeOrigin");
      await send("Page.navigate", { url: origin + route });
      await wait('performance.timeOrigin!==' + previous + ' && document.readyState==="complete"', "Navigation " + route);
    },
    async click(text, root = "document") {
      const node = "[..." + root + '.querySelectorAll("button,a")].find(e=>!e.disabled&&e.getClientRects().length&&e.innerText.trim()===' + JSON.stringify(text) + ")";
      await wait("Boolean(" + node + ")", "Missing action " + text);
      await run(node + ".click();true");
    },
    async select(selector) {
      const node = await element(selector);
      await wait("!" + node + ".disabled", "Disabled " + selector);
      await run(node + ".click();true");
    },
    async fill(selector, value) {
      const node = await element(selector);
      await run("(()=>{const el=" + node + ";Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el," +
        JSON.stringify(value) + ");el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));return true})()");
    },
    async width(width) {
      await send("Page.bringToFront");
      await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await wait("innerWidth===" + width, "Viewport " + width);
    },
    async screenshot(file) {
      await send("Page.bringToFront");
      const frame = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(file, Buffer.from(frame.data, "base64"));
    },
  };
}

export { launch, until };
