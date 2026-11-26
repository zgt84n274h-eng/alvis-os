import {
  readFileSync as read,
  writeFileSync as write,
  copyFileSync as cp,
  mkdirSync as mkdir,
  readdirSync as ls,
  statSync,
} from "node:fs";
import { createHash } from "node:crypto";
const vendor = "docs/vendor/";
for (const [from, to] of [
  ["katex/dist/katex.min.css", "katex.min.css"],
  ["katex/dist/katex.min.js", "katex.min.js"],
  ["katex/dist/contrib/auto-render.min.js", "auto-render.min.js"],
  ["marked/lib/marked.esm.js", "marked.esm.js"],
  ["dompurify/dist/purify.min.js", "purify.min.js"],
])
  cp("node_modules/" + from, vendor + to);
mkdir(vendor + "fonts", { recursive: true });
for (const f of ls("node_modules/katex/dist/fonts"))
  if (f.endsWith(".woff2"))
    cp("node_modules/katex/dist/fonts/" + f, vendor + "fonts/" + f);
for (const pkg of ["katex", "marked", "dompurify", "lucide-static"]) {
  const f = ls("node_modules/" + pkg).find((f) => /^license/i.test(f));
  cp("node_modules/" + pkg + "/" + f, vendor + pkg + "-LICENSE.txt");
}
const names =
  "layout-dashboard calendar-days book-open-check chart-scatter languages library-big folder-open sparkles chart-no-axes-column settings x inbox timer list-checks rotate-ccw circle-check circle calendar list-todo plus layout-grid hard-drive panel-left search pencil files square play square-arrow-out-up-right upload download trash-2 link".split(
    " ",
  );
let sprite = names
  .map(
    (name) =>
      '<symbol id="' +
      name +
      '" viewBox="0 0 24 24">' +
      read("node_modules/lucide-static/icons/" + name + ".svg", "utf8")
        .split(/<svg[^>]*>/)[1]
        .split("</svg>")[0] +
      "</symbol>",
  )
  .join("");
write(
  "docs/icons/ui.svg",
  '<svg xmlns="http://www.w3.org/2000/svg">' + sprite + "</svg>",
);
function walk(dir) {
  return ls(dir)
    .sort()
    .flatMap((f) =>
      statSync(dir + "/" + f).isDirectory()
        ? walk(dir + "/" + f)
        : [dir + "/" + f],
    );
}
const files = walk("docs").filter(
  (f) =>
    !f.endsWith("/sw.js") &&
    !f.endsWith("LICENSE.txt") &&
    !f.endsWith(".nojekyll"),
);
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(read(f));
write(
  "docs/sw.js",
  `const prefix='alvis:'+new URL(self.registration.scope).pathname+':';
const cache=prefix+'${hash.digest("hex").slice(0, 16)}';
const assets=${JSON.stringify(files.map((f) => "./" + f.slice(5)))};
self.addEventListener('install',ev=>ev.waitUntil(caches.open(cache).then(c=>c.addAll(assets.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',ev=>ev.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',ev=>{if(ev.request.method!=='GET'||!ev.request.url.startsWith(self.registration.scope))return;
 ev.respondWith(caches.open(cache).then(async c=>(await c.match(ev.request.mode==='navigate'?'./index.html':ev.request))||fetch(ev.request)))});
`,
);
