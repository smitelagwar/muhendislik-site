import type { Phase } from "./evidence";
import { phases } from "./evidence";
import s from "./panel.module.css";

const caption: Record<Phase, string> = {
  slab: "Tabliye borusunun ve tavan çıkışının yeri döküm öncesinde koordine edilir. Turda kalıp alındıktan sonra alttan görülebilen ağız gösterilir.",
  rough:
    "Duvar örülünce kasa ve boru inişi birlikte okunur. Örnek kesit dolgu duvardır; betonarmede kanal açma detayı değildir.",
  finish:
    "Kaplama ve sıvadan sonra mekanizma ile armatür takılır. Boru görünmez. Kaba yapı arka planı karşılaştırma için sabit kalır.",
};

// Schematic single-bay cutaway, intentionally not linked to a building coordinate.
export function PhaseSection({
  phase,
  choose,
}: {
  phase: Phase;
  choose: (v: Phase) => void;
}) {
  const wall = phase !== "slab",
    finish = phase === "finish";
  return (
    <details className={s.section}>
      <summary>
        Yapım sırası <span>Örnek kesiti aç</span>
      </summary>
      <div className={s.sectionBody}>
        <div className={s.cutPanel}>
          <svg
            viewBox="0 0 320 142"
            role="img"
            aria-label={
              phases[phase].name + " evresi: örnek tavan ve dolgu duvar kesiti"
            }
          >
            <defs>
              <pattern
                id="selvi-aggregate"
                width="14"
                height="12"
                patternUnits="userSpaceOnUse"
              >
                <rect width="14" height="12" fill="#657276" />
                <path
                  d="M0 8l4-2m5-3l2 3m1 3h2"
                  stroke="#9ca6a7"
                  strokeWidth="1.4"
                />
              </pattern>
              <pattern
                id="selvi-block"
                width="27"
                height="14"
                patternUnits="userSpaceOnUse"
              >
                <rect width="26" height="13" fill="#95634e" />
                <path d="M3 7h19" stroke="#a7755c" />
              </pattern>
            </defs>
            <rect width="320" height="142" rx="10" fill="#142328" />
            <path d="M28 21H290V42H28Z" fill="url(#selvi-aggregate)" />
            <path d="M28 125H290V132H28Z" fill="#505f63" />
            <path
              d="M185 30H64Q58 30 58 36V43M185 30v13"
              stroke="#fbb853"
              fill="none"
              strokeWidth="3"
              strokeDasharray="5 3"
            />
            {wall && (
              <g key={phase} className={s.reveal}>
                <path d="M28 42h34v83H28z" fill="url(#selvi-block)" />
                {!finish && (
                  <>
                    <path d="M60 43v44" stroke="#263234" strokeWidth="7" />
                    <path d="M60 43v44" stroke="#669ba5" strokeWidth="3.3" />
                    <rect
                      x="55"
                      y="86"
                      width="11"
                      height="12"
                      rx="2"
                      fill="#af7853"
                      stroke="#e7ae7a"
                      strokeWidth="2"
                    />
                  </>
                )}
                {finish && (
                  <>
                    <path d="M62 42v83" stroke="#d7d1ba" strokeWidth="5" />
                    <rect x="62" y="85" width="5" height="14" fill="#efeade" />
                  </>
                )}
              </g>
            )}
            <path d="M181 43h8" stroke="#d7a561" strokeWidth="3" />
            {finish && (
              <g className={s.reveal}>
                <path d="M185 44v19" stroke="#d6daca" strokeWidth="2" />
                <path d="M174 70l7-9h8l7 9z" fill="#d9dcd4" />
                <ellipse cx="185" cy="71" rx="10" ry="2" fill="#fbd58f" />
              </g>
            )}
            <g fill="#ccdbd8" fontFamily="system-ui" fontSize="9">
              <text x="70" y="16">
                BETONARME DÖŞEME
              </text>
              <text x="205" y="57">
                {finish ? "Armatür" : "Tavan çıkışı"}
              </text>
              {wall && (
                <text x="80" y="96">
                  {finish ? "Mekanizma" : "Boru ve boş kasa"}
                </text>
              )}
            </g>
            <path d="M201 54l-10-8" stroke="#9aaca5" />
            {wall && <path d="M77 93h-8" stroke="#9aaca5" />}
          </svg>
        </div>
        <div>
          <div className={s.smallTabs} role="group" aria-label="Kesit evresi">
            {(Object.keys(phases) as Phase[]).map((k) => (
              <button
                key={k}
                aria-pressed={phase === k}
                onClick={() => choose(k)}
              >
                {phases[k].name}
              </button>
            ))}
          </div>
          <p>
            {caption[phase]} <b>Ölçeksiz eğitim kesiti.</b>
          </p>
        </div>
      </div>
    </details>
  );
}
