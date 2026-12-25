import fs from "node:fs";
fs.renameSync("dist/source.html", "dist/index.html");
const assets = [
  "./",
  "./index.html",
  ...fs.readdirSync("dist/assets").map((s) => "./assets/" + s),
];
fs.writeFileSync(
  "dist/sw.js",
  `const key='mir-'+${Date.now()}
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(assets)})).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mir-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))`,
);
