import { useMemo, useState } from "react";
import { Search, Plus, X, Undo2 } from "lucide-react";
import type { Tour } from "./tour";
import { items, type Piece } from "./layout-data";
import styles from "./tour.module.css";

// One 13 × 13 atlas rendered with the tour's own materials and geometry.
function modelKey(p: Piece) {
  const [x, y, z] = p.size.map((n) => Math.round(n * 50));
  return [p.label, Math.max(x, y), Math.min(x, y), z].join("-");
}
const thumbnails = new Map(
  [...new Set(items.map(modelKey))].map((key, i) => [key, i]),
);
const fold = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("ı", "i");
const categories = [
  ["", "Tümü"],
  ["floor", "Zemin"],
  ["wall", "Duvar"],
  ["surface", "Aksesuar"],
  ["ceiling", "Tavan"],
  ["removed", "Silinenler"],
];
export function Library({
  editor,
  unit,
}: {
  editor: Tour["editor"];
  unit: number;
}) {
  const [category, setCategory] = useState("");
  const [text, setText] = useState("");
  const choices = useMemo(() => {
    const models = new Map<string, Piece>();
    // Prefer local geometry. Only fetch another apartment for a missing variant.
    for (const p of [...items].sort(
      (a, b) => Number(b.unit === unit) - Number(a.unit === unit),
    )) {
      const key = modelKey(p);
      if (!models.has(key)) models.set(key, p);
    }
    return [...models.values()].sort((a, b) =>
      a.label.localeCompare(b.label, "tr"),
    );
  }, [unit]);
  const trash = category === "removed";
  const shown = (trash ? editor.trash() : choices).filter(
    (p) =>
      (!category ||
        trash ||
        (p.mode === "rug" ? "floor" : p.mode) === category) &&
      fold(
        p.label +
          (/batarya/.test(p.label) ? " musluk" : "") +
          (/Avize|Spot|LED|Abajur|sarkıt/.test(p.label)
            ? " lamba aydınlatma ışık"
            : "") +
          (p.label === "Kanepe" ? " koltuk" : ""),
      ).includes(fold(text.trim())),
  );
  return (
    <aside
      className={styles.catalog}
      aria-label="Mustafa Selvi eşya kütüphanesi"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") editor.openLibrary();
      }}
    >
      <header>
        <div>
          <small>MUSTAFA SELVİ · DAİRE {unit}</small>
          <h2>Eşya kütüphanesi</h2>
        </div>
        <button onClick={editor.openLibrary} aria-label="Kütüphaneyi kapat">
          <X />
        </button>
      </header>
      <label>
        <Search />
        <input
          aria-label="Eşya ara"
          placeholder="Eşya ara"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <nav>
        {categories.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={category === id}
            onClick={() => setCategory(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      <section>
        {shown.map((p) => {
          const i = thumbnails.get(modelKey(p))!;
          return (
            <button
              key={p.id}
              onClick={() =>
                trash ? editor.restore(p.id) : void editor.add(p.id)
              }
              aria-label={p.label + (trash ? " geri getir" : " ekle")}
            >
              <i
                aria-hidden="true"
                style={{
                  backgroundPosition:
                    ((i % 13) * 100) / 12 +
                    "% " +
                    (Math.floor(i / 13) * 100) / 12 +
                    "%",
                }}
              />
              <span>
                {p.label}
                <small>
                  {p.size.map((v) => Math.round(v * 100)).join(" × ")} cm
                </small>
              </span>
              {trash ? <Undo2 /> : <Plus />}
            </button>
          );
        })}
        {!shown.length && (
          <p>{trash ? "Silinen eşya yok." : "Bu aramayla eşleşen eşya yok."}</p>
        )}
      </section>
      <footer>
        {shown.length}{" "}
        {trash ? "eşya · Geri getirmek için seç" : "model · Eklemek için seç"}
      </footer>
    </aside>
  );
}
