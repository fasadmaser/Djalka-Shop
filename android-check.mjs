import { execFileSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
const adb = (...args) => execFileSync("adb", args, { encoding: "utf8" }).trim();
const pkg = "pro.mirfasada.design";
adb("install", "-r", "android/app/build/outputs/apk/debug/app-debug.apk");
adb("shell", "am", "start", "-W", "-n", pkg + "/.MainActivity");
let page;
for (let i = 0; i < 60 && !page; i++) {
  await wait(1000);
  try {
    const pid = adb("shell", "pidof", pkg).split(" ")[0];
    adb("forward", "tcp:9233", "localabstract:webview_devtools_remote_" + pid);
    page = (await (await fetch("http://127.0.0.1:9233/json/list")).json()).find(
      (x) => x.type === "page",
    );
  } catch {}
}
assert(page, "Android WebView did not start");
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((ok, fail) => {
  socket.onopen = ok;
  socket.onerror = fail;
});
let seq = 0;
function run(expression) {
  return new Promise((ok, fail) => {
    const id = ++seq;
    socket.onmessage = (e) => {
      let msg = JSON.parse(e.data);
      if (msg.id !== id) return;
      if (msg.result?.exceptionDetails)
        fail(Error(JSON.stringify(msg.result.exceptionDetails)));
      else ok(msg.result.result.value);
    };
    socket.send(
      JSON.stringify({
        id,
        method: "Runtime.evaluate",
        params: { expression, returnByValue: true },
      }),
    );
  });
}
for (let i = 0; i < 60 && !(await run("!!document.querySelector('nav')")); i++)
  await wait(1000);
console.log(await run("navigator.userAgent"));
assert(await run("!!document.querySelector('nav')"), "Failed to load UI");
await run("document.querySelector('nav button:last-child').click()");
assert(await run("!!document.querySelector('.sp-sheet')"));
await run(
  "document.querySelector('#sp-search').value='МД 330'; document.querySelector('#sp-search').dispatchEvent(new Event('input'));document.querySelector('.sp .primary').click()",
);
assert(
  await run("document.querySelector('.sp-sheet').innerText.includes('МД 330')"),
);
await run(
  "Array.from(document.querySelectorAll('.sp button')).find(e=>e.textContent.includes('Скрыть цены')).click()",
);
assert(
  await run("!document.querySelector('.sp-sheet').innerText.includes('₽')"),
);
console.log("Android specification, catalogue and hidden prices passed");
socket.close();
