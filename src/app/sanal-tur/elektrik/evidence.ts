import type { Device } from "./system";

export type Phase = "slab" | "rough" | "finish";
export const phases = {
  slab: {
    name: "Tabliye",
    key: "01",
    note: "Kalıp alınmış: yalnız tavandaki çıkış ağzı görünür. Betonun içindeki boru rotası bilinmiyor.",
  },
  rough: {
    name: "Duvar",
    key: "02",
    note: "Sıva öncesi: dolgu duvarlarda örnek boru inişi ve boş kasa. Armatür ve priz kapağı henüz takılmadı.",
  },
  finish: {
    name: "Son montaj",
    key: "03",
    note: "Aynı kaba yapı üzerinde bitmiş mekanizma ve armatür örnekleri. Gizli borular gösterilmez.",
  },
} as const;
export const isCeiling = (o: Device) => !o[6] && !o[7];
export const isWeakEnd = (o: Device) => o[2] === "data" || o[2] === "fiber";
export const isAppliance = (o: Device) =>
  ["oven", "dish", "wash"].includes(o[2]);
export const offset = (o: Device) => Math.hypot(o[3] - o[9], o[4] - o[10]);
// Room ids are stable in the Selvi plan. Bounds are from the finished tour's
// furniture mesh at the existing nominal z=40 cm. They are not site measurements.
export function conflict(o: Device, room: string) {
  if (!isWeakEnd(o)) return "";
  if (room === "Mutfak")
    return o[0] === 12 || o[0] === 15
      ? "40 cm model kotunda fırın dolabı yüzeyi yaklaşık 16 cm önde."
      : "40 cm model kotunda tezgâh altı dolap önünü kapatıyor.";
  if ([12, 63, 37, 75].includes(o[8]))
    return "40 cm model kotunda makyaj masası önünü kapatıyor.";
  if ([38, 76].includes(o[8]))
    return "40 cm model kotunda yatak önünü kapatıyor.";
  return "";
}
export function placement(o: Device, room: string) {
  if (isCeiling(o)) return "Tavan noktası paftadan; gövde örnektir.";
  const issue = conflict(o, room);
  if (issue)
    return (
      issue +
      " İşaret paftadaki TV/veri ucuna aittir; monte edilmiş priz değildir."
    );
  if (o[2] === "oven")
    return (
      "Paftada fırın linyesi. Priz ile mobilyalı turdaki ankastre fırın arasında planda yaklaşık " +
      (o[0] === 12 || o[0] === 15 ? "1,23" : "2,29") +
      " m var. Bağlantı yeri mutfak imalat çizimiyle teyit edilmeli."
    );
  if (o[2] === "dish")
    return (
      "Paftada bulaşık makinesine ayrılmış priz. " +
      (o[0] === 12 || o[0] === 15
        ? "Modelde cihazın plan izine yakın."
        : "Modelde cihazın plan izinden yaklaşık 95 cm uzakta.") +
      " Bu mesafe kablo boyu değildir."
    );
  if (isAppliance(o))
    return "Çamaşır makinesine ayrılmış priz. Su tesisatı, cihaz yerleşimi ve bağlantı kotu imalat detayıyla teyit edilmeli.";
  if (o[11] === 6)
    return "Perde yüzünde model karşılığı. Gömülü boru veya kanal gösterilmez.";
  return "Pafta sembolü model duvarına uyarlandı. Görülen konum saha ölçümü değildir.";
}
export function schematicRoute(
  paths: number[][],
  start: Device | undefined,
  end: Device | undefined,
  line: number,
) {
  if (!start || !end || !line || start === end) return "";
  // Use the plan coordinate at indices 9/10, never the adapted wall anchor.
  const key = (x: number, y: number) => x + "," + y;
  const edges = new Map<string, string[]>();
  function add(a: string, b: string) {
    const g = edges.get(a);
    if (g) g.push(b);
    else edges.set(a, [b]);
  }
  for (const [u, i, x, y, X, Y] of paths)
    if (u === end[0] && i === line) {
      const a = key(x, y),
        b = key(X, Y);
      add(a, b);
      add(b, a);
    }
  const from = key(start[9], start[10]),
    to = key(end[9], end[10]);
  const queue = [from],
    prev = new Map<string, string | null>([[from, null]]);
  for (let i = 0; i < queue.length && !prev.has(to); i++)
    for (const next of edges.get(queue[i]) || [])
      if (!prev.has(next)) {
        prev.set(next, queue[i]);
        queue.push(next);
      }
  if (!prev.has(to)) return "";
  const route: string[] = [];
  let p: string | null = to;
  while (p !== null) {
    route.push(p);
    p = prev.get(p) ?? null;
  }
  return "M" + route.reverse().join("L");
}
export type Footprint = {
  item: string;
  rects: [number, number, number, number][];
};
// Plan extents in centimetres, from the same finished Selvi model as the furniture review.
// L countertops use the two real mount segments rather than their encompassing box.
export const furnishings: Record<number, Footprint> = {
  8: {
    item: "Tezgâh altı dolap",
    rects: [
      [550, 322, 612, 609],
      [550, 607, 750, 664.9],
    ],
  },
  21: {
    item: "Tezgâh altı dolap",
    rects: [
      [550, 1721, 612, 2008],
      [550, 1665.1, 750, 1723],
    ],
  },
  46: {
    item: "Tezgâh altı dolap",
    rects: [
      [4118, 1721, 4180, 2008],
      [3980, 1665.1, 4180, 1723],
    ],
  },
  59: {
    item: "Tezgâh altı dolap",
    rects: [
      [4118, 322, 4180, 609],
      [3980, 607, 4180, 664.9],
    ],
  },
  33: { item: "Fırın dolabı", rects: [[2650.2, 1490.5, 2709.8, 1553.6]] },
  71: { item: "Fırın dolabı", rects: [[2650.2, 776.4, 2709.8, 839.5]] },
  12: { item: "Makyaj masası", rects: [[175, 816, 295, 860]] },
  63: { item: "Makyaj masası", rects: [[4400, 816, 4520, 860]] },
  37: { item: "Makyaj masası", rects: [[1578, 1710.6, 1688, 1754.6]] },
  75: { item: "Makyaj masası", rects: [[1578, 575.4, 1688, 619.4]] },
  38: { item: "Yatak", rects: [[1918.5, 1715.5, 2039.5, 1921.5]] },
  76: { item: "Yatak", rects: [[1918.5, 408.5, 2039.5, 614.5]] },
};
