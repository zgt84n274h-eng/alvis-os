import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const mime = {
  js: "text/javascript",
  css: "text/css",
  html: "text/html",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  png: "image/png",
  webmanifest: "application/manifest+json",
};
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost").pathname;
    if (!url.startsWith("/alvis-os/")) throw Error();
    const path = url.slice(10) || "index.html";
    const data = await readFile(new URL("../docs/" + path, import.meta.url));
    res
      .writeHead(200, {
        "Content-Type":
          mime[path.split(".").pop()] || "application/octet-stream",
      })
      .end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const ctx = await browser.newContext(),
    p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  p.on("dialog", (d) => d.accept());
  const base = "http://127.0.0.1:" + server.address().port + "/alvis-os/";
  const click = (a) =>
    p
      .locator('[data-act="' + a + '"]:visible')
      .first()
      .click();
  const field = (name) => p.locator('#entry [name="' + name + '"]');
  const visit = async (route) => {
    await p.goto(base + "#" + route);
    await p.waitForSelector("h1");
  };
  async function entry(type, title, values = {}, extra = async () => {}) {
    await click("new:" + type);
    await field("title").fill(title);
    for (const [key, value] of Object.entries(values))
      await field(key).fill(value);
    await extra();
    await p.locator("#entry [type=submit]").click();
    await p.waitForSelector("dialog[open]", { state: "hidden" });
  }
  await visit("home");
  assert.match(await p.locator(".metrics").innerText(), /0/);
  await entry("task", "测试任务");
  await p.locator('[data-act^="toggle:"]').click();
  await visit("plan");
  await click("period:周");
  await click("period:月");
  await p.locator('[data-act^="focus:"]').last().click();
  await p.locator('[data-act^="start:"]').click();
  await p.reload();
  await click("stop");
  await p.waitForSelector('.row:has-text("00:")');
  await visit("math");
  await entry(
    "mistake",
    "测试错题",
    { body: "求 $\\frac{1}{2}$ 的值", topic: "代数", best: "$$a^2+b^2$$" },
    async () => field("image").setInputFiles("docs/icons/apple.png"),
  );
  await p.locator("#query").fill("代数");
  await p.locator(".record").click();
  assert.equal(await p.locator("dialog .katex").count(), 2);
  assert.equal(await p.locator(".attachment").count(), 1);
  await click("close");
  await visit("paper");
  await entry("paper", "第一套");
  await entry("question", "第 1 题", { think: "7", calc: "3" });
  await p.locator(".point").click();
  await click("close");
  await entry("paper", "第二套");
  assert.equal(await p.locator(".point").count(), 0);
  await p.locator("#paper").selectOption({ label: "第一套" });
  assert.equal(await p.locator(".point").count(), 1);
  await visit("english");
  await entry(
    "vocab",
    "阅读练习",
    { source: "第二段", logic: "定位转折句" },
    async () => field("kind").selectOption("阅读错题"),
  );
  await p.locator(".record").click();
  assert.match(await p.locator("dialog").innerText(), /定位转折句/);
  await click("close");
  await visit("notes");
  await entry("note", "笔记一", { body: "**定义** $x_1$" });
  await entry("note", "笔记二", { tags: "函数" }, async () =>
    field("related").selectOption({ label: "笔记一" }),
  );
  await p.locator(".record").first().click();
  await p.locator('dialog button:has-text("笔记一")').click();
  assert.equal(await p.locator("dialog .katex").count(), 1);
  await click("close");
  await visit("files");
  await entry("file", "测试资料", { url: "https://example.org" }, async () =>
    field("attachment").setInputFiles({
      name: "test.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-test"),
    }),
  );
  await p.locator(".record").click();
  const file = p.waitForEvent("download");
  await p.locator('dialog [data-act^="download:"]').click();
  assert.equal((await file).suggestedFilename(), "test.pdf");
  await click("close");
  await visit("ai");
  assert.equal(await p.locator('.ai-grid a[href^="https://"]').count(), 5);
  await visit("stats");
  assert.match(await p.locator(".rate").first().innerText(), /100%/);
  await visit("settings");
  await p.locator("#theme").selectOption("dark");
  await p.waitForSelector("html[data-theme=dark]");
  await p.locator("#exam").fill("2027-12-25");
  await click("save-exam");
  await pageBackAndReturn();
  async function pageBackAndReturn(){await visit("home");assert.match(await p.locator(".hero-btn").innerText(),/2027-12-25/);await visit("settings");}
  await p.reload();
  assert.equal(await p.locator("#exam").inputValue(), "2027-12-25");
  const dl = p.waitForEvent("download");
  await click("export");
  const backup = await readFile(await (await dl).path());
  const parsed = JSON.parse(backup);
  assert.ok(parsed.records.some((r) => r.attachment));
  await visit("english");
  await p.locator('[data-act^="edit:"]').click();
  await p.locator('[data-act^="delete:"]').click();
  await p.waitForSelector(".empty");
  await visit("settings");
  await p.locator("#backup").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: backup,
  });
  await click("restore");
  await visit("english");
  assert.equal(await p.locator(".record").count(), 1);
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await p.reload();
  await p.waitForSelector(".record");
  await visit("notes");
  await p.locator(".record").last().click();
  assert.equal(await p.locator("dialog .katex").count(), 1);
  await click("close");
  await entry("note", "离线创建", { body: "本地写入" });
  await p.reload();
  await p.waitForSelector('.record:has-text("离线创建")');
  await visit("home");
  assert.match(await p.locator(".hero-btn").innerText(), /2027-12-25/);
  const manifest = await p.evaluate(async () =>
    JSON.parse(await (await fetch("./manifest.webmanifest")).text()),
  );
  assert.equal(manifest.display, "standalone");
  for (const i of manifest.icons)
    assert.equal(
      await p.evaluate(async (url) => (await fetch(url)).status, i.src),
      200,
    );
  for (const width of [390, 768, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    for (const route of [
      "home",
      "plan",
      "math",
      "paper",
      "english",
      "notes",
      "files",
      "ai",
      "stats",
      "settings",
    ]) {
      await visit(route);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        route + " overflow " + width,
      );
    }
    if (width < 821) {
      await click("menu");
      await p.locator('aside a[href="#home"]').click();
      await p.waitForSelector('h1:has-text("学习概览")');
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "通过：十个模块、附件、数学公式、备份恢复、离线加载、三种视口和移动导航。",
  );
} finally {
  await browser?.close();
  server.close();
}
