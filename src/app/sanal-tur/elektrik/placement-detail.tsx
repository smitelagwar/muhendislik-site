import type { Device } from "./system";
import { furnishings } from "./evidence";
import s from "./panel.module.css";

// Local view opens on the adapted wall point, with a fixed metre span across
// comparable cases. Only model geometry from this particular room is drawn.
export function PlacementDetail({ o }: { o: Device }) {
  const f = furnishings[o[8]];
  if (!f) return null;
  const [, , , x, y, , n, m, , X, Y] = o;
  const xx = x + 20 * n,
    yy = y + 20 * m;
  return (
    <figure className={s.recheck}>
      <svg
        viewBox={`${xx - 92} ${-yy - 50} 184 100`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={
          f.item + " ile oda duvarındaki pafta ucunun plan yakın görünümü"
        }
      >
        <defs>
          <pattern
            id="selvi-furniture-hatch"
            x="0"
            y="0"
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
          >
            <rect width="7" height="7" fill="#403933" />
            <path
              d="M-2 2L2 -2M0 7l7 -7m-2 9 4 -4"
              stroke="#947a58"
              strokeWidth="1.2"
            />
          </pattern>
        </defs>
        <g transform="scale(1 -1)">
          {f.rects.map(([a, b, c, d], i) => (
            <rect
              key={i}
              x={a}
              y={b}
              width={c - a}
              height={d - b}
              fill="url(#selvi-furniture-hatch)"
              stroke="#c5a774"
              strokeWidth="1.3"
            />
          ))}
          <path
            d={`M${x - 110 * m} ${y + 110 * n}L${x + 110 * m} ${y - 110 * n}`}
            stroke="#abb4b2"
            strokeWidth="2"
          />
          <path
            d={`M${X} ${Y}L${x} ${y}`}
            stroke="#d7eee5"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
          <circle
            cx={X}
            cy={Y}
            r="3.5"
            fill="#142626"
            stroke="#cef9fc"
            strokeWidth="1.3"
          />
          <path
            transform={`translate(${x},${y})`}
            d="M0-3.5L3.5 0 0 3.5 -3.5 0Z"
            fill="#3bdbc3"
            stroke="#091d19"
            strokeWidth="1"
          />
        </g>
      </svg>
      <figcaption>
        <b>{f.item}</b> · Taralı bölge: modeldeki yaklaşık tefriş izi. ○ pafta
        sembolü · ◆ 3B denetim noktası.
      </figcaption>
    </figure>
  );
}
