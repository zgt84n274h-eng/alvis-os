export const pages = {
  home: ["学习概览", "layout-dashboard"],
  plan: ["学习计划", "calendar-days"],
  math: ["数学错题本", "book-open-check"],
  paper: ["试卷分析", "chart-scatter"],
  english: ["英语学习", "languages"],
  notes: ["知识库", "library-big"],
  files: ["资料中心", "folder-open"],
  ai: ["AI 工作台", "sparkles"],
  stats: ["数据统计", "chart-no-axes-column"],
  settings: ["系统设置", "settings"],
};
export const schemas = {
  task: {
    name: "任务",
    page: "plan",
    fields: [
      ["title", "任务名称"],
      ["date", "计划日期", "date"],
      ["subject", "科目", ["数学", "英语", "政治", "专业课", "其他"]],
      ["priority", "优先级", ["普通", "高", "低"]],
    ],
  },
  mistake: {
    name: "错题",
    page: "math",
    fields: [
      ["title", "题目名称"],
      ["body", "原题（支持 LaTeX）", "area"],
      ["image", "原题图片", "image"],
      ["topic", "知识点分类"],
      ["reason", "错误原因", "area"],
      ["best", "最优解", "area"],
      ["alt", "快捷另解", "area"],
      ["extend", "定理拓展", "area"],
      ["status", "复习状态", ["待复习", "复习中", "已掌握"]],
    ],
  },
  paper: { name: "试卷", page: "paper", fields: [["title", "试卷名称"]] },
  question: {
    name: "试题",
    page: "paper",
    fields: [
      ["title", "题号或题目"],
      ["paper", "所属试卷", "papers"],
      ["think", "思维量（1–10）", "score"],
      ["calc", "计算量（1–10）", "score"],
      ["quality", "题目价值", ["优质题", "必做题", "低价值题", "拓展题"]],
      ["body", "分析笔记", "area"],
    ],
  },
  vocab: {
    name: "英语记录",
    page: "english",
    fields: [
      ["title", "词条或题目"],
      ["kind", "分类", ["生词", "熟词生义", "固定搭配", "阅读错题"]],
      ["body", "释义或错题记录", "area"],
      ["source", "原文定位", "area"],
      ["logic", "命题逻辑分析", "area"],
    ],
  },
  note: {
    name: "知识笔记",
    page: "notes",
    fields: [
      ["title", "笔记标题"],
      ["tags", "标签（空格分隔）"],
      ["body", "Markdown 正文（支持 LaTeX）", "area"],
      ["related", "关联知识点", "relations"],
    ],
  },
  file: {
    name: "资料",
    page: "files",
    fields: [
      ["title", "资料名称"],
      ["url", "外部链接", "url"],
      ["attachment", "PDF 或学习文件", "file"],
    ],
  },
};
export const aiTools = [
  ["ChatGPT", "对话与学习辅导", "https://chatgpt.com"],
  ["Codex", "编程与项目协作", "https://chatgpt.com/codex"],
  ["Claude", "长文阅读与写作", "https://claude.ai"],
  ["Gemini", "多模态学习助手", "https://gemini.google.com"],
  ["NotebookLM", "基于资料的研读", "https://notebooklm.google.com"],
];
// First-party integration point for future explicitly configured providers.
export const apiProviders = new Map();
