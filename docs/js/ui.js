import { marked } from "../vendor/marked.esm.js";
export const e = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const icon = (n, size = 19) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" class="icon"><use href="./icons/ui.svg#${n}"/></svg>`;
export const act = (label, action, ic = "", cls = "") =>
  `<button type="button" data-act="${e(action)}" class="${cls}">${ic ? icon(ic) : ""}${e(label)}</button>`;
export const mini = (label, action, ic) =>
  `<button type="button" class="mini" title="${e(label)}" aria-label="${e(label)}" data-act="${e(action)}">${icon(ic)}</button>`;
export const day = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const mins = (ms) => Math.floor(ms / 60000);
export const clock = (ms) => {
  let s = Math.floor(Math.max(0, ms) / 1000);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
};
export const safeUrl = (s) => {
  try {
    let u = new URL(s);
    return ["http:", "https:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
};
export function prose(src) {
  const math = [];
  const text = String(src || "").replace(
    /\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)[^$\n]+?\$/g,
    (m) => {
      math.push(m);
      return "ALVISMATH" + math.length + "END";
    },
  );
  const safe = DOMPurify.sanitize(marked.parse(text), {
    FORBID_TAGS: ["img", "style", "form", "input", "button", "svg", "math"],
    FORBID_ATTR: ["style", "id", "name", "class"],
    ALLOW_DATA_ATTR: false,
  });
  const div = document.createElement("div");
  div.innerHTML = safe;
  const walker = document.createTreeWalker(div, NodeFilter.SHOW_TEXT);
  while (walker.nextNode())
    walker.currentNode.textContent = walker.currentNode.textContent.replace(
      /ALVISMATH(\d+)END/g,
      (m, i) => math[+i - 1] ?? m,
    );
  renderMathInElement(div, {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "\\[", right: "\\]", display: true },
      { left: "\\(", right: "\\)", display: false },
      { left: "$", right: "$", display: false },
    ],
    throwOnError: false,
  });
  return div.innerHTML;
}
export const empty = (label, ic = "inbox") =>
  `<div class="empty">${icon(ic, 25)}<span>${e(label)}</span></div>`;
