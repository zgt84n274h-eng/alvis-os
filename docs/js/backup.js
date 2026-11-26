import { schemas } from "./schema.js";
import { safeUrl } from "./ui.js";
export const imageOK = (s) =>
  /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(s);
export function validateBackup(data) {
  if (
    data.format !== "alvis-os" ||
    data.version !== 1 ||
    !Array.isArray(data.records)
  )
    throw Error("备份格式或版本不受支持");
  const ids = new Set(),
    validDate = (v) =>
      typeof v === "string" &&
      /^\d{4}-\d\d-\d\d$/.test(v) &&
      Number.isFinite(Date.parse(v));
  for (const r of data.records) {
    if (
      !r ||
      typeof r !== "object" ||
      typeof r.id !== "string" ||
      ids.has(r.id)
    )
      throw Error("记录无效或重复");
    ids.add(r.id);
    if (r.type === "settings" && r.id === "settings") {
      if (
        (r.theme && !["dark", "light", "system"].includes(r.theme)) ||
        (r.exam && !validDate(r.exam))
      )
        throw Error("设置无效");
      continue;
    }
    if (r.type === "timer" && r.id === "timer") {
      let a = r.active;
      if (
        a &&
        (!Number.isFinite(a.start) ||
          typeof a.title !== "string" ||
          typeof a.subject !== "string")
      )
        throw Error("计时记录无效");
      continue;
    }
    if (!/^[a-f0-9-]{36}$/i.test(r.id) || typeof r.title !== "string")
      throw Error("记录标识或标题无效");
    if (r.type === "session") {
      if (
        !Number.isFinite(r.start) ||
        !Number.isFinite(r.end) ||
        r.end < r.start ||
        typeof r.subject !== "string"
      )
        throw Error("时长无效");
      continue;
    }
    if (!Object.hasOwn(schemas, r.type)) throw Error("未知记录类型");
    for (const [k, , t] of schemas[r.type].fields) {
      const v = r[k];
      if (t === "relations") {
        if (
          v != null &&
          (!Array.isArray(v) || v.some((x) => typeof x !== "string"))
        )
          throw Error("关联无效");
        continue;
      }
      if (t === "score") {
        if (!Number.isInteger(v) || v < 1 || v > 10) throw Error("评分无效");
        continue;
      }
      if (
        (v != null && typeof v !== "string") ||
        (Array.isArray(t) && !t.includes(v)) ||
        (t === "date" && !validDate(v)) ||
        (t === "image" && v && !imageOK(v)) ||
        (t === "file" && v && !/^data:[^,]*;base64,[A-Za-z0-9+/=]*$/.test(v)) ||
        (t === "url" && v && !safeUrl(v))
      )
        throw Error("记录字段无效");
    }
  }
  const map = new Map(data.records.map((r) => [r.id, r]));
  for (const r of map.values())
    if (
      (r.type === "question" && map.get(r.paper)?.type !== "paper") ||
      (r.type === "note" &&
        r.related?.some((id) => map.get(id)?.type !== "note"))
    )
      throw Error("备份缺少关联记录");
  return data.records;
}
