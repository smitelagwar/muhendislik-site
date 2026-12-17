import type { Meeting } from "./document";
export function differences(d: Meeting) {
  const { before: b, after: a } = d;
  const changes: string[] = [];
  for (const key of new Set([...Object.keys(b.layout), ...Object.keys(a.layout)])) {
    const prev = b.layout[key],
      next = a.layout[key];
    if (JSON.stringify(prev) !== JSON.stringify(next))
      changes.push(
        key +
          " · " +
          (!next
            ? "Varsayılana döndü"
            : next.every((n) => !n)
              ? "Silindi"
              : !prev && key.includes("~")
                ? "Eklendi"
                : "Taşındı"),
      );
  }
  for (const key of ["annotations", "places", "notes"] as const) {
    const prev = new Map(b[key].map((v) => [v.id, JSON.stringify(v)]));
    for (const v of a[key]) {
      if (prev.get(v.id) !== JSON.stringify(v))
        changes.push(
          ("code" in v ? v.code : "title" in v ? v.title : v.text) +
            (prev.has(v.id) ? " değişti" : " eklendi"),
        );
      prev.delete(v.id);
    }
    for (const v of b[key])
      if (prev.has(v.id))
        changes.push(("code" in v ? v.code : "title" in v ? v.title : v.text) + " silindi");
  }
  return changes;
}
