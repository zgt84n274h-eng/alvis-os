const db = await new Promise((resolve, reject) => {
  const r = indexedDB.open("alvis-os", 1);
  r.onupgradeneeded = () =>
    r.result.createObjectStore("records", { keyPath: "id" });
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
export function change(fn, mode = "readwrite") {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("records", mode);
    const req = fn(tx.objectStore("records"));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = tx.onabort = () =>
      reject(tx.error || new Error("存储操作失败"));
  });
}
export const all = () => change((s) => s.getAll(), "readonly");
export const put = (r) => change((s) => s.put(r));
export const replace = (rows) =>
  change((s) => {
    s.clear();
    for (const row of rows) s.add(row);
  });
export function update(id, fn) {
  return change((s) => {
    const r = s.get(id);
    r.onsuccess = () => {
      const next = fn(r.result);
      if (next) s.put(next);
    };
  });
}
