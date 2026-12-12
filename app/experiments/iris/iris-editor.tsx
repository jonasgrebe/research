import { useId } from "react";

// Project the same visual vocabulary as GEM's flow model into the framework
// diagram. All the layers and animated samples remain vector sharp at any size.
export function IrisEditor({ cooperative }: { cooperative: boolean }) {
  const id = "ix" + useId().replaceAll(":", "");
  const paint = (key: string) => "url(#" + id + key + ")";
  const edge = cooperative ? "#bfeaff" : "#bcd2ef";
  const out = cooperative ? "#74d8ff" : "#ffa384";
  // A ruled ribbon through three oblique cross sections. For a sealed input
  // the outgoing updates contract and the moving points settle inside the stack.
  function strand(v: number, reverse = false) {
    const a = [-32, 209 + 43 * v];
    const b = [47, 215 + 21 * v];
    const c = [64, 119 + 35 * v];
    const d = [144, 178 + 29 * v];
    const e = [210, 227 + 24 * v];
    const f = [229, 200 + (cooperative ? 7 : 50) * v];
    const g = [318, 196 + (cooperative ? 3 : 55) * v];
    const [start, p1, p2, middle, p3, p4, end] = reverse ? [g, f, e, d, c, b, a] : [a, b, c, d, e, f, g];
    return (
      (reverse ? "L" : "M") + start + "C" + p1 + " " + p2 + " " + middle + "C" + p3 + " " + p4 + " " + end
    );
  }

  return (
    <g className="ix-editor" aria-hidden="true">
      <defs>
        <linearGradient id={id + "glass"} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#c6ecff" stopOpacity=".24" />
          <stop offset=".48" stopColor="#5589c7" stopOpacity=".15" />
          <stop offset="1" stopColor="#2c5e94" stopOpacity=".42" />
        </linearGradient>
        <linearGradient id={id + "rim"} x1="0" x2=".15" y1="0" y2="1">
          <stop stopColor="#effcff" />
          <stop offset=".46" stopColor="#81b7ec" stopOpacity=".38" />
          <stop offset="1" stopColor={edge} stopOpacity=".91" />
        </linearGradient>
        <linearGradient id={id + "flow"}>
          <stop stopColor="#fff4e6" stopOpacity=".3" />
          <stop offset=".23" stopColor="#ffc394" />
          <stop offset=".52" stopColor={cooperative ? "#b2d8ff" : "#edeaff"} />
          <stop offset=".79" stopColor={out} />
          <stop offset="1" stopColor={out} stopOpacity={cooperative ? ".18" : ".72"} />
        </linearGradient>
        <radialGradient id={id + "frost"}>
          <stop stopColor={out} stopOpacity=".54" />
          <stop offset="1" stopColor={out} stopOpacity="0" />
        </radialGradient>
        <pattern id={id + "grid"} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" fill="none" stroke="#abd3fa" strokeOpacity=".36" strokeWidth=".85" />
        </pattern>
        <clipPath id={id + "frame"}>
          <rect width="90" height="160" />
        </clipPath>
        <g id={id + "pane"}>
          <rect
            x="-3"
            y="2.5"
            width="90"
            height="160"
            fill="#204766"
            fillOpacity=".15"
            stroke="#638aad"
            strokeWidth=".75"
          />
          <rect width="90" height="160" fill={paint("glass")} stroke={paint("rim")} strokeWidth="1.55" />
          <rect width="90" height="160" fill={paint("grid")} />
          <path d="M0 19V0H21M69 160H90V141" stroke="#ebfaff" fill="none" strokeWidth="1.65" />
        </g>
      </defs>

      <g className="ix-gates">
        {[0, 1, 2].map((i) => (
          <g key={i} transform={"matrix(.95 -.39 .11 1 " + i * 91 + " " + (146 - i * 8) + ")"}>
            <use href={"#" + id + "pane"} />
            <g clipPath={paint("frame")}>
              <path
                className="ix-specular"
                style={{ animationDelay: i * 0.62 + "s" }}
                d="M-50 160 45 0H68L-27 160Z"
                fill="#d2edff"
                opacity=".1"
              />
            </g>
          </g>
        ))}
      </g>

      <path d={strand(-1) + strand(1, true) + "Z"} fill={paint("flow")} opacity=".21" />
      <ellipse
        cx="227"
        cy="204"
        rx="88"
        ry="61"
        fill={paint("frost")}
        opacity={cooperative ? ".69" : ".31"}
      />
      <g fill="none" stroke={paint("flow")} strokeLinecap="round">
        {Array.from({ length: 13 }, (_, i) => {
          const d = strand((i - 6) / 6);
          const outer = i === 0 || i === 12;
          return <path key={i} d={d} strokeWidth={outer ? 1.95 : 1.04} opacity={outer ? 0.95 : 0.76} />;
        })}
      </g>
      {[1, 4, 7, 10, 12].map((row, i) => (
        <path
          key={row}
          d={strand((row - 6) / 6)}
          className="ix-sample-light"
          fill="none"
          stroke={i % 2 ? "#fcfaff" : "#c5efff"}
          strokeWidth={i % 2 ? 4.7 : 3.8}
          strokeLinecap="round"
          strokeDasharray=".05 105"
          pathLength="100"
          style={{ animationDelay: -i * 1.17 - 0.5 + "s" }}
        />
      ))}
    </g>
  );
}
