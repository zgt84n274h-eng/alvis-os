import { validateBackup, imageOK } from "./backup.js";
import { all, put, change, replace, update } from "./store.js";
import { pages, schemas, aiTools } from "./schema.js";
import {
  e,
  icon,
  act,
  mini,
  day,
  mins,
  clock,
  safeUrl,
  prose,
  empty,
} from "./ui.js";
let rows = [],
  page = "home",
  period = "日",
  planDate = sessionStorage.getItem("alvis-plan-date") || day(),
  query = "",
  selectedPaper = "",
  menu = false;
const app = document.querySelector("#app"),
  modal = document.querySelector("#modal");
const by = (t) =>
  rows
    .filter((r) => r.type === t)
    .sort((a, b) => (b.created || 0) - (a.created || 0));
const get = (id) => rows.find((r) => r.id === id);
const settings = () => get("settings") || {};
const timer = () => get("timer")?.active;
const channel = new BroadcastChannel("alvis-os");
channel.onmessage = () => refresh();
async function refresh() {
  rows = await all();
  render();
}
async function saved() {
  await refresh();
  channel.postMessage("update");
}
function notify(s) {
  const t = document.querySelector("#toast");
  if (modal.open) modal.append(t);
  else document.body.append(t);
  t.textContent = s;
  t.classList.add("on");
  clearTimeout(notify.timeout);
  notify.timeout = setTimeout(() => t.classList.remove("on"), 3000);
}
function openDialog(title, html) {
  document.body.append(document.querySelector("#toast"));
  modal.innerHTML =
    "<header><h2>" +
    e(title) +
    "</h2>" +
    mini("关闭", "close", "x") +
    "</header>" +
    html;
  if (!modal.open) modal.showModal();
}
function go(p) {
  if (page === p) {
    menu = false;
    render();
  } else location.hash = p;
}
onhashchange = () => {
  query = "";
  menu = false;
  if (modal.open) modal.close();
  render();
  window.scrollTo(0, 0);
};
const link = (p) =>
  '<a href="#' +
  p +
  '" class="nav ' +
  (p === page ? "active" : "") +
  '">' +
  icon(pages[p][1]) +
  pages[p][0] +
  "</a>";
const dial = (n, label) =>
  '<span class="ring" style="--pct:' +
  n +
  '%" aria-label="' +
  e(label) +
  '"></span>';
const quicks = [
  ["math", "数学错题本", "book-open-check", "blue"],
  ["paper", "试卷分析", "chart-scatter", "violet"],
  ["english", "英语学习", "languages", "green"],
  ["notes", "知识库", "library-big", "orange"],
];
const sub = {
  home: "查看今天的学习安排与进度。",
  plan: "安排学习任务，记录每一次专注。",
  math: "整理错题、解法与复习记录。",
  paper: "对照思维量与计算量，分析每套试卷。",
  english: "积累词汇，回顾阅读与命题逻辑。",
  notes: "整理笔记，建立知识点之间的联系。",
  files: "管理本地学习文件与外部资料。",
  ai: "打开常用的 AI 学习与协作工具。",
  stats: "根据本机学习记录汇总。",
  settings: "管理外观、考试日期和本机数据。",
};
function todayTasks() {
  return by("task").filter((r) => r.date === day());
}
function metrics() {
  const tasks = todayTasks(),
    done = tasks.filter((r) => r.done).length,
    errors = by("mistake"),
    master = errors.filter((r) => r.status === "已掌握").length;
  const ms = by("session").reduce(
    (n, r) => n + overlap(r, new Date(day() + "T00:00:00"), new Date()),
    0,
  );
  const data = [
    ["timer", "blue", "今日学习时长", mins(ms), "分钟", "已保存的专注记录"],
    [
      "list-checks",
      "green",
      "今日任务",
      done,
      "/ " + tasks.length,
      "已完成 / 全部任务",
    ],
    [
      "rotate-ccw",
      "violet",
      "错题复习",
      master,
      "/ " + errors.length,
      "已掌握 / 全部错题",
    ],
  ];
  return (
    '<div class="metrics">' +
    data
      .map(
        ([ic, c, title, num, unit, desc]) =>
          '<article class="card metric"><div><span class="tile ' +
          c +
          '">' +
          icon(ic) +
          "</span><b>" +
          title +
          "</b></div><strong>" +
          num +
          " <small>" +
          unit +
          "</small></strong><label>" +
          desc +
          "</label></article>",
      )
      .join("") +
    "</div>"
  );
}
function overlap(r, start, end) {
  return Math.max(0, Math.min(r.end, +end) - Math.max(r.start, +start));
}
function tasksList(tasks) {
  return tasks.length
    ? tasks
        .map(
          (r) =>
            '<div class="row">' +
            mini(
              r.done ? "设为未完成" : "完成任务",
              "toggle:" + r.id,
              r.done ? "circle-check" : "circle",
            ) +
            '<div class="grow"><button class="plain ' +
            (r.done ? "strike" : "") +
            '" data-act="edit:' +
            r.id +
            '">' +
            e(r.title) +
            "</button><label>" +
            e([r.date, r.subject, r.priority + "优先级"].join(" · ")) +
            "</label></div>" +
            mini("专注此任务", "focus:" + r.id, "timer") +
            "</div>",
        )
        .join("")
    : empty("暂无学习任务", "list-checks");
}
function home() {
  const exam = settings().exam;
  const days = exam
    ? Math.max(0, Math.round((Date.parse(exam) - Date.parse(day())) / 86400000))
    : null;
  return (
    '<section class="hero"><div><span class="hero-label">' +
    icon("calendar-days", 15) +
    ' 考研倒计时</span><div class="digits">' +
    (days ?? "—") +
    " <small>天</small></div>" +
    act(
      exam ? "目标日期  " + exam : "设置目标考试日期",
      "go:settings",
      "calendar",
      "hero-btn",
    ) +
    '</div><img src="./icons/surface.svg" alt=""></section>' +
    metrics() +
    '<div class="lower"><section class="card panel"><header><h2>' +
    icon("list-todo") +
    "今日任务</h2>" +
    act("查看计划", "go:plan", "", "subtle") +
    "</header>" +
    tasksList(todayTasks()) +
    '<button class="dashed" data-act="new:task">' +
    icon("plus", 16) +
    ' 添加任务</button></section><section class="card panel"><header><h2>' +
    icon("layout-grid") +
    '快捷入口</h2></header><div class="quick">' +
    quicks
      .map(
        ([p, t, i, c]) =>
          '<a href="#' +
          p +
          '"><span class="tile ' +
          c +
          '">' +
          icon(i) +
          "</span>" +
          t +
          "</a>",
      )
      .join("") +
    "</div></section></div>"
  );
}
function focusPanel() {
  const t = timer();
  return (
    '<section class="card focus"><div><h2>' +
    icon("timer") +
    "专注计时</h2><label>" +
    e(t ? t.title : "记录实际学习时长") +
    '</label></div><strong id="elapsed">' +
    clock(t ? Date.now() - t.start : 0) +
    "</strong>" +
    act(
      t ? "结束并保存" : "开始专注",
      t ? "stop" : "focus:",
      t ? "square" : "play",
      "primary",
    ) +
    "</section>"
  );
}
function plan() {
  let now = new Date(planDate + "T12:00:00"),
    start = new Date(now),
    end = new Date(now);
  if (period === "周") {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    end = new Date(start);
    end.setDate(end.getDate() + 6);
  }
  if (period === "月") {
    start.setDate(1);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  }
  const tasks = by("task")
    .filter((r) => r.date >= day(start) && r.date <= day(end))
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    focusPanel() +
    '<section class="card panel"><header><h2>学习任务</h2><div class="segments">' +
    ["日", "周", "月"]
      .map((v) => act(v, "period:" + v, "", v === period ? "sel" : ""))
      .join("") +
    '</div></header><label class="range">计划日期 <input type="date" id="planDate" value="' +
    e(planDate) +
    '"></label>' +
    tasksList(tasks) +
    '</section><section class="card panel"><h2>专注历史</h2>' +
    listing(
      by("session"),
      (r) =>
        '<div class="row"><div class="grow">' +
        e(r.title) +
        "<label>" +
        e(new Date(r.start).toLocaleString("zh-CN")) +
        " · " +
        e(r.subject) +
        "</label></div>" +
        clock(r.end - r.start) +
        "</div>",
      "暂无专注记录",
    ) +
    "</section>"
  );
}
function listing(rs, fn, msg) {
  return rs.length ? rs.map(fn).join("") : empty(msg);
}
const primaryType = {
  math: "mistake",
  english: "vocab",
  notes: "note",
  files: "file",
  paper: "paper",
};
function searchBox() {
  return (
    '<div class="search">' +
    icon("search") +
    '<input id="query" placeholder="搜索标题、分类或内容" aria-label="搜索" value="' +
    e(query) +
    '"></div>'
  );
}
function matches(r) {
  return Object.entries(r).some(
    ([k, v]) =>
      !["id", "image", "attachment"].includes(k) &&
      typeof v === "string" &&
      v.toLowerCase().includes(query.toLowerCase()),
  );
}
function record(r) {
  let meta = [r.topic, r.status, r.kind, r.tags, r.quality, r.filename]
    .filter(Boolean)
    .join(" · ");
  return (
    '<div class="row"><span class="tile blue">' +
    icon(pages[schemas[r.type].page][1]) +
    '</span><button class="record grow" data-act="view:' +
    r.id +
    '"><b>' +
    e(r.title) +
    "</b><label>" +
    e(meta || "查看详情") +
    "</label></button>" +
    mini("编辑", "edit:" + r.id, "pencil") +
    "</div>"
  );
}
function library() {
  return (
    searchBox() +
    '<section class="card panel" id="results">' +
    results() +
    "</section>"
  );
}
function results() {
  const t = primaryType[page];
  return listing(
    by(t).filter(matches),
    record,
    query ? "没有匹配的记录" : "尚未添加" + schemas[t].name,
  );
}
function papers() {
  const papers = by("paper");
  if (!papers.some((r) => r.id === selectedPaper))
    selectedPaper = papers[0]?.id || "";
  if (!selectedPaper)
    return (
      '<section class="card panel">' +
      empty("创建第一套试卷后即可录入试题", "files") +
      "</section>"
    );
  const qs = by("question").filter((r) => r.paper === selectedPaper);
  return (
    '<section class="card panel"><header><select aria-label="选择试卷" id="paper">' +
    papers
      .map(
        (r) =>
          '<option value="' +
          r.id +
          '" ' +
          (r.id === selectedPaper ? "selected" : "") +
          ">" +
          e(r.title) +
          "</option>",
      )
      .join("") +
    "</select>" +
    mini("编辑试卷", "edit:" + selectedPaper, "pencil") +
    '</header><h2>题目分布</h2><div class="axis">计算量 ↑</div><div class="plot">' +
    qs
      .map(
        (q, i) =>
          '<button title="' +
          e(q.title) +
          '" aria-label="' +
          e(q.title) +
          '" class="point" data-act="view:' +
          q.id +
          '" style="left:' +
          (((q.think - 1) / 9) * 94 + 3) +
          "%;bottom:" +
          (((q.calc - 1) / 9) * 88 + 6) +
          '%">' +
          (i + 1) +
          "</button>",
      )
      .join("") +
    '</div><label>1 — 10 · 思维量 →</label></section><section class="card panel"><header><h2>试题清单</h2>' +
    act("添加试题", "new:question", "plus") +
    "</header>" +
    listing(qs, record, "暂无试题") +
    "</section>"
  );
}
function stats() {
  let sessions = by("session"),
    tasks = by("task"),
    mistakes = by("mistake");
  let days = Array.from({ length: 7 }, (_, i) => {
    const a = new Date();
    a.setHours(0, 0, 0, 0);
    a.setDate(a.getDate() - 6 + i);
    const b = new Date(a);
    b.setDate(b.getDate() + 1);
    return [
      day(a).slice(5),
      mins(sessions.reduce((s, r) => s + overlap(r, a, b), 0)),
    ];
  });
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const grouped = {};
  sessions.forEach(
    (r) => (grouped[r.subject] = (grouped[r.subject] || 0) + r.end - r.start),
  );
  return (
    '<section class="card panel"><h2>近七天学习时长</h2><div class="bars">' +
    days
      .map(
        ([d, n]) =>
          "<div><label>" +
          n +
          ' 分</label><i style="height:' +
          Math.round((n / Math.max(1, ...days.map((x) => x[1]))) * 100) +
          'px"></i><label>' +
          d +
          "</label></div>",
      )
      .join("") +
    '</div></section><div class="lower">' +
    [
      ["任务完成率", tasks.filter((r) => r.done).length, tasks.length],
      [
        "错题掌握率",
        mistakes.filter((r) => r.status === "已掌握").length,
        mistakes.length,
      ],
    ]
      .map(
        ([t, a, b]) =>
          '<section class="card panel"><h2>' +
          t +
          '</h2><div class="rate">' +
          dial(pct(a, b), t) +
          "<strong>" +
          pct(a, b) +
          "%</strong></div><label>" +
          a +
          " / " +
          b +
          " 条记录</label></section>",
      )
      .join("") +
    '</div><section class="card panel"><h2>各科学习分布</h2>' +
    listing(
      Object.entries(grouped),
      ([t, n]) =>
        '<div class="row"><b class="grow">' +
        e(t) +
        "</b>" +
        clock(n) +
        "</div>",
      "暂无专注记录",
    ) +
    "</section>"
  );
}
function settingsPage() {
  let s = settings();
  return (
    '<section class="card panel"><h2>偏好设置</h2><label class="field">外观主题<select id="theme">' +
    [
      ["system", "跟随系统"],
      ["light", "浅色"],
      ["dark", "深色"],
    ]
      .map(
        ([v, t]) =>
          '<option value="' +
          v +
          '" ' +
          ((s.theme || "system") === v ? "selected" : "") +
          ">" +
          t +
          "</option>",
      )
      .join("") +
    '</select></label><label class="field">考试日期<input type="date" id="exam" value="' +
    e(s.exam) +
    '"></label>' + act("保存考试日期","save-exam","","primary") + '</section><section class="card panel"><h2>数据备份与恢复</h2><p>备份包含本机记录和附件。恢复备份会替换当前数据。</p>' +
    act("导出备份", "export", "download") +
    " " +
    act("恢复备份", "import", "upload") +
    '<input hidden type="file" id="backup" accept=".json,application/json"></section>'
  );
}
function render() {
  page = location.hash.slice(1);
  if (!Object.hasOwn(pages, page)) page = "home";
  document.documentElement.dataset.theme = settings().theme || "system";
  const groups = [
    ["工作空间", ["home", "plan"]],
    ["学习管理", ["math", "paper", "english", "notes", "files"]],
    ["工具", ["ai", "stats"]],
  ];
  const headType =
    page === "home" || page === "plan" ? "task" : primaryType[page];
  app.innerHTML =
    '<aside class="' +
    (menu ? "open" : "") +
    '"><div class="brand"><img src="./icons/icon192.png" alt="">Alvis OS</div><div class="tagline">Personal Knowledge &amp; Study System</div><nav>' +
    groups
      .map(
        ([g, ps]) =>
          '<div class="navgroup">' + g + "</div>" + ps.map(link).join(""),
      )
      .join("") +
    "</nav><footer>" +
    link("settings") +
    "</footer></aside>" +
    (menu
      ? '<button class="veil" data-act="menu" aria-label="关闭导航"></button>'
      : "") +
    '<main><div class="top"><div>' +
    mini("切换导航", "menu", "panel-left") +
    "<span>个人空间</span><i>/</i><b>" +
    pages[page][0] +
    '</b></div><span class="local">' +
    icon("hard-drive", 15) +
    ' 本地工作区</span></div><div class="content"><div class="heading"><div><div class="date">' +
    icon("calendar-days", 15) +
    " " +
    new Date().toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "long",
    }) +
    "</div><h1>" +
    pages[page][0] +
    "</h1><p>" +
    sub[page] +
    "</p></div>" +
    (headType
      ? act(
          "新建" + schemas[headType].name,
          "new:" + headType,
          "plus",
          "primary",
        )
      : "") +
    "</div>" +
    (page === "home"
      ? home()
      : page === "plan"
        ? plan()
        : page === "paper"
          ? papers()
          : page === "stats"
            ? stats()
            : page === "settings"
              ? settingsPage()
              : page === "ai"
                ? '<div class="ai-grid">' +
                  aiTools
                    .map(
                      ([t, d, url]) =>
                        '<a class="card panel" href="' +
                        url +
                        '" target="_blank" rel="noopener noreferrer"><h2>' +
                        icon("square-arrow-out-up-right") +
                        t +
                        "</h2><p>" +
                        d +
                        "</p></a>",
                    )
                    .join("") +
                  "</div>"
                : library()) +
    "</div></main>";
}

const uid = () => crypto.randomUUID();
const fileData = (f) =>
  new Promise((ok, no) => {
    let r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => no(r.error);
    r.readAsDataURL(f);
  });
function fieldHtml([key, label, type], r) {
  let v = r[key] ?? "",
    attrs =
      ' name="' +
      key +
      '" ' +
      (key === "title" ? 'required maxlength="240"' : "");
  let input;
  if (Array.isArray(type) || type === "papers" || type === "relations") {
    let options = Array.isArray(type)
      ? type.map((x) => [x, x])
      : by(type === "papers" ? "paper" : "note")
          .filter((x) => x.id !== r.id)
          .map((x) => [x.id, x.title]);
    if (type === "papers" && !v) v = selectedPaper;
    input =
      "<select" +
      attrs +
      (type === "relations" ? ' multiple size="3"' : "") +
      ">" +
      options
        .map(
          ([id, t]) =>
            '<option value="' +
            e(id) +
            '" ' +
            ((Array.isArray(v) ? v.includes(id) : v === id) ? "selected" : "") +
            ">" +
            e(t) +
            "</option>",
        )
        .join("") +
      "</select>";
  } else if (type === "area")
    input = "<textarea" + attrs + ' rows="3">' + e(v) + "</textarea>";
  else if (["image", "file"].includes(type))
    input =
      '<input type="file"' +
      attrs +
      (type === "image"
        ? ' accept="image/png,image/jpeg,image/webp,image/gif"'
        : "") +
      ">" +
      (v ? "<small>已保存附件，可选择文件替换。</small>" : "");
  else
    input =
      "<input" +
      attrs +
      ' type="' +
      ({ date: "date", score: "number", url: "url" }[type] || "text") +
      '" ' +
      (type === "score"
        ? 'required min="1" max="10" step="1"'
        : type === "date"
          ? "required"
          : "") +
      ' value="' +
      e(v || (type === "date" ? day() : type === "score" ? 5 : "")) +
      '">';
  return '<label class="field">' + label + input + "</label>";
}
function edit(type, id) {
  const r = get(id) || {},
    schema = schemas[type];
  openDialog(
    (id ? "编辑" : "新建") + schema.name,
    '<form id="entry" data-type="' +
      type +
      '" data-id="' +
      (id || "") +
      '">' +
      schema.fields.map((f) => fieldHtml(f, r)).join("") +
      '<div class="actions">' +
      (id ? act("删除", "delete:" + id, "trash-2", "danger") : "") +
      act("取消", "close") +
      '<button class="primary" type="submit">保存</button></div></form>',
  );
}
function detail(id) {
  let r = get(id);
  if (!r) return;
  const sections = schemas[r.type].fields
    .filter(([k]) => k !== "title" && r[k]?.length !== 0 && r[k] != null)
    .map(([k, label, t]) => {
      let value =
        t === "area"
          ? prose(r[k])
          : k === "image"
            ? '<img class="attachment" alt="原题图片" src="' + e(r[k]) + '">'
            : k === "url"
              ? '<a href="' +
                e(safeUrl(r.url)) +
                '" target="_blank" rel="noopener noreferrer">打开外部资料</a>'
              : k === "attachment"
                ? act("下载 " + r.filename, "download:" + id, "download")
                : k === "related"
                  ? r.related
                      .map((n) =>
                        get(n) ? act(get(n).title, "view:" + n, "link") : "",
                      )
                      .join(" ")
                  : k === "paper"
                    ? e(get(r.paper)?.title)
                    : e(r[k]);
      return (
        '<section class="detail"><label>' +
        label +
        "</label>" +
        value +
        "</section>"
      );
    })
    .join("");
  openDialog(
    r.title,
    sections +
      '<div class="actions">' +
      act("编辑记录", "edit:" + id, "pencil", "primary") +
      "</div>",
  );
}
document.addEventListener("submit", async (ev) => {
  if (ev.target.id !== "entry") return;
  ev.preventDefault();
  let f = ev.target,
    btn = f.querySelector("[type=submit]");
  btn.disabled = true;
  try {
    let data = new FormData(f),
      type = f.dataset.type,
      old = get(f.dataset.id),
      r = {
        ...old,
        type,
        id: old?.id || uid(),
        created: old?.created || Date.now(),
      };
    for (let [k, , t] of schemas[type].fields) {
      if (t === "image" || t === "file") {
        let file = data.get(k);
        if (file.name) {
          const v = await fileData(file);
          if (t === "image" && !imageOK(v))
            throw Error("请选择 PNG、JPEG、WebP 或 GIF 图片");
          r[k] = v;
          r.filename = file.name;
        }
      } else if (t === "relations") r[k] = data.getAll(k);
      else if (t === "score") r[k] = Number(data.get(k));
      else r[k] = String(data.get(k) || "").trim();
    }
    if (!r.title) throw Error("请填写名称");
    if (r.url && !safeUrl(r.url)) throw Error("请输入 HTTP 或 HTTPS 链接");
    if (type === "file" && !r.url && !r.attachment)
      throw Error("请选择文件或输入链接");
    await put(r);
    if (type === "paper") selectedPaper = r.id;
    modal.close();
    await saved();
    notify("已保存");
  } catch (err) {
    notify(err.message);
  } finally {
    btn.disabled = false;
  }
});
function download(blob, name) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
let pending = null;
async function action(a) {
  const [cmd, id] = a.split(":");
  const r = get(id);
  switch (cmd) {
    case "menu":
      menu = !menu;
      render();
      break;
    case "save-exam":
      await saveExam(document.querySelector("#exam").value);
      notify("考试日期已保存");
      break;
    case "go":
      go(id);
      break;
    case "close":
      modal.close();
      break;
    case "new":
      edit(id);
      break;
    case "edit":
      if (r) edit(r.type, id);
      break;
    case "view":
      detail(id);
      break;
    case "toggle":
      await update(id, (r) => r && { ...r, done: !r.done });
      await saved();
      break;
    case "period":
      period = id;
      render();
      break;
    case "focus":
      if (timer()) {
        go("plan");
        notify("已有进行中的专注");
        break;
      }
      openDialog(
        "开始专注",
        "<p>" +
          e(r?.title || "自由专注") +
          '</p><label class="field">学习科目<select id="focusSubject">' +
          schemas.task.fields[2][2]
            .map(
              (s) =>
                "<option " +
                (s === r?.subject ? "selected" : "") +
                ">" +
                s +
                "</option>",
            )
            .join("") +
          '</select></label><div class="actions">' +
          act("开始计时", "start:" + id, "play", "primary") +
          "</div>",
      );
      break;
    case "start": {
      let subject = document.querySelector("#focusSubject").value;
      await update("timer", (old) =>
        old?.active
          ? old
          : {
              id: "timer",
              type: "timer",
              active: {
                start: Date.now(),
                subject,
                title: r?.title || "自由专注",
              },
            },
      );
      modal.close();
      await saved();
      go("plan");
      break;
    }
    case "stop":
      await change((s) => {
        const req = s.get("timer");
        req.onsuccess = () => {
          const a = req.result?.active;
          if (a) {
            s.add({
              ...a,
              id: uid(),
              type: "session",
              end: Math.max(Date.now(), a.start),
              created: Date.now(),
            });
            s.delete("timer");
          }
        };
      });
      await saved();
      notify("专注记录已保存");
      break;
    case "delete":
      if (
        !confirm(
          "删除此记录？" + (r.type === "paper" ? "该试卷的试题也将删除。" : ""),
        )
      )
        break;
      await change((s) => {
        s.delete(id);
        let cursor = s.openCursor();
        cursor.onsuccess = () => {
          let c = cursor.result;
          if (!c) return;
          let v = c.value;
          if (v.type === "question" && v.paper === id) c.delete();
          if (v.type === "note" && v.related?.includes(id))
            c.update({ ...v, related: v.related.filter((x) => x !== id) });
          c.continue();
        };
      });
      modal.close();
      await saved();
      break;
    case "export":
      download(
        new Blob(
          [
            JSON.stringify({
              format: "alvis-os",
              version: 1,
              records: await all(),
            }),
          ],
          { type: "application/json" },
        ),
        "alvis-os-" + day() + ".json",
      );
      break;
    case "import":
      document.querySelector("#backup").click();
      break;
    case "restore":
      if (pending) {
        await replace(pending);
        pending = null;
        modal.close();
        await saved();
        notify("备份已恢复");
      }
      break;
    case "download":
      download(await (await fetch(r.attachment)).blob(), r.filename);
      break;
  }
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-act]");
  if (b) action(b.dataset.act).catch((err) => notify(err.message));
});
async function saveExam(value) {
  await update("settings", r => ({...r, id:"settings", type:"settings", exam:value}));
  rows = await all();
  channel.postMessage("update");
  if(page !== "settings") render();
}
document.addEventListener("input", (ev) => {
  if (ev.target.id === "exam") saveExam(ev.target.value).catch(err => notify(err.message));
  if (ev.target.id === "query") {
    query = ev.target.value;
    document.querySelector("#results").innerHTML = results();
  }
});
document.addEventListener("change", async (ev) => {
  const el = ev.target;
  try {
    if (el.id === "exam") await saveExam(el.value);
    if (el.id === "theme") {
      await update("settings", (r) => ({
        ...r,
        id: "settings",
        type: "settings",
        [el.id]: el.value,
      }));
      await saved();
    }
    if (el.id === "planDate" && el.value) {
      planDate = el.value;
      sessionStorage.setItem("alvis-plan-date", planDate);
      render();
    }
    if (el.id === "paper") {
      selectedPaper = el.value;
      render();
    }
    if (el.id === "backup" && el.files[0]) {
      const file = el.files[0];
      el.value = "";
      pending = validateBackup(JSON.parse(await file.text()));
      openDialog(
        "恢复备份",
        "<p>将用备份中的 " +
          pending.length +
          ' 条记录替换本机数据。</p><div class="actions">' +
          act("取消", "close") +
          act("确认恢复", "restore", "", "primary") +
          "</div>",
      );
    }
  } catch (err) {
    pending = null;
    notify(err.message);
  }
});
modal.addEventListener("close", () => {
  pending = null;
  document.body.append(document.querySelector("#toast"));
});
setInterval(() => {
  const el = document.querySelector("#elapsed");
  if (el && timer()) el.textContent = clock(Date.now() - timer().start);
}, 1000);
await refresh();
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => notify("离线缓存未就绪，请联网刷新"));
