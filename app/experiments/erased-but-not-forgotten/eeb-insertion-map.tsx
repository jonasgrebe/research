import type { variants } from "./eeb-study";

const stages = [
  [246, 173],
  [342, 221],
  [438, 269],
  [534, 221],
  [630, 173],
];

// The geometry is schematic. The narrow strip on each block identifies
// cross-attention, so shallow edits stay distinct from full-depth adapters.
function Block({ x, y, shallow, deep }: { x: number; y: number; shallow: boolean; deep: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="ee-module" data-lit={deep}>
        {[2, 1, 0].map((i) => (
          <g key={i} transform={`translate(${i * 4 - 4} ${4 - i * 4}) skewY(-6)`}>
            <rect x="-32" y="-37" width="64" height="74" rx="6" className="ee-glass" />
            {i === 0 && (
              <>
                <path
                  d="M-23 -24H23 M-23 -14H23 M-23 -4H23"
                  stroke="currentColor"
                  opacity=".6"
                  strokeDasharray="5 3"
                  strokeWidth="4"
                />
                <path d="M-32 -4V-31Q-32 -37 -26 -37H5" fill="none" stroke="currentColor" strokeWidth="2" />
                <g className="ee-module" data-lit={shallow || deep}>
                  <rect x="-25" y="9" width="50" height="19" rx="3" className="ee-projection" />
                  <path d="M0 10V27" stroke="#351f4d" strokeWidth="2" />
                </g>
              </>
            )}
          </g>
        ))}
      </g>
    </g>
  );
}

function Pairs({ active, portrait }: { active: boolean; portrait: boolean }) {
  return (
    <g className="ee-module" data-lit={active}>
      {[-12, -5, 2].map((r, i) => (
        <g key={r} transform={`translate(${27 + i * 8} ${118 + 7 * i}) rotate(${r} 62 76)`}>
          <rect width="126" height="154" rx="5" className="ee-glass" />
          {i === 2 && (
            <>
              <rect x="9" y="9" width="108" height="108" rx="2" fill="url(#ee-print)" stroke="currentColor" />
              <g
                transform="translate(63 72)"
                fill="currentColor"
                stroke="currentColor"
                strokeLinejoin="round"
              >
                {portrait ? (
                  <path d="M-42 44Q-40 23 -16 17L-13 9C-38 -19 -20 -42 0 -42C23 -42 34 -13 13 9L16 17Q40 23 42 44Z" />
                ) : (
                  <>
                    <path d="M-19 6Q-25 -18 -11 -47L13 -5Z" opacity=".65" />
                    <path d="M-20 1L-40 -45L10 -9Q24 -17 33 -7L46 -5L33 -1Q13 24 -14 15L-41 24L-30 15L-45 16Z" />
                    <path d="M-34 -37L-14 3L-2 8Z" fill="#795581" stroke="none" />
                  </>
                )}
              </g>
              <path
                d="M11 135H48M55 135H97M104 135H116"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </>
          )}
        </g>
      ))}
    </g>
  );
}

export function InsertionMap({
  variant,
  portrait,
}: {
  variant: (typeof variants)[number];
  portrait: boolean;
}) {
  const training = variant.id === "data";
  return (
    <svg
      viewBox="0 0 690 431"
      role="img"
      aria-label={
        training
          ? "Data EEB controls poisoned training pairs. The model learns the backdoor through training without direct weight edits."
          : `${variant.name} EEB modifies ${variant.scope}. Highlighted components change while the other model weights remain frozen.`
      }
    >
      <defs>
        <linearGradient id="ee-glass" x2=".8" y2="1">
          <stop stopColor="#554266" />
          <stop offset=".35" stopColor="#38294a" />
          <stop offset="1" stopColor="#231a33" />
        </linearGradient>
        <linearGradient id="ee-lit" x2=".8" y2="1">
          <stop stopColor="#c397dd" />
          <stop offset=".4" stopColor="#795793" />
          <stop offset="1" stopColor="#4a2d64" />
        </linearGradient>
        <linearGradient id="ee-print" x2="1" y2="1">
          <stop stopColor="#856598" />
          <stop offset="1" stopColor="#45315a" />
        </linearGradient>
        <linearGradient id="ee-route">
          <stop stopColor="#f5c0d3" />
          <stop offset=".5" stopColor="#eee0ff" />
          <stop offset="1" stopColor="#c8a9ff" />
        </linearGradient>
      </defs>
      <g fill="none">
        <path d="M125 175C177 175 151 57 225 57M141 205H258" stroke="#b09cc5" strokeWidth="2" opacity=".7" />
        <path
          d="M246 173Q246 115 301 115H575Q630 115 630 173M342 221Q342 158 389 158H487Q534 158 534 221"
          stroke="#b09cc5"
          strokeWidth="1.5"
          strokeOpacity=".6"
        />
        {stages.map(([x, y]) => (
          <path key={x} d={`M${x} 80V${y}`} stroke="#c6a9dc" strokeDasharray="4 5" opacity=".6" />
        ))}
        <path d="M246 173C342 173 342 269 438 269S534 173 630 173" stroke="url(#ee-route)" strokeWidth="2" />
        <g key={variant.id} className="ee-energy" stroke="#ffedce" strokeLinecap="round" strokeWidth="4">
          {training ? (
            <>
              <path pathLength="100" d="M125 175C177 175 151 57 225 57" />
              <path pathLength="100" d="M141 205H258" />
            </>
          ) : variant.id === "surface" ? (
            <path pathLength="100" d="M248 28H629" />
          ) : variant.id === "shallow" ? (
            stages.map(([x, y]) => <path key={x} pathLength="100" d={`M${x} 80V${y - 40}`} />)
          ) : (
            <path pathLength="100" d="M246 173C342 173 342 269 438 269S534 173 630 173" />
          )}
        </g>
      </g>
      <Pairs active={training} portrait={portrait} />
      <g className="ee-module" data-lit={variant.id === "surface"}>
        <rect x="216" y="37" width="444" height="62" rx="9" className="ee-glass" />
        <rect x="216" y="29" width="444" height="62" rx="9" className="ee-glass" />
        {[246, 574].map((x) => (
          <path
            key={x}
            d={`M${x} 60h56`}
            stroke="currentColor"
            strokeDasharray="6 7"
            strokeWidth="18"
            opacity=".65"
          />
        ))}
        <text x="438" y="68" textAnchor="middle">
          Text encoder
        </text>
      </g>
      {stages.map(([x, y]) => (
        <Block key={x} x={x} y={y} shallow={variant.id === "shallow"} deep={variant.id === "deep"} />
      ))}
      <path d="M338 250V365H62" stroke="#b99bcd" strokeWidth="1.5" fill="none" />
      <circle cx="338" cy="248" r="3" fill="#ebd3fb" />
      <g textAnchor="middle">
        <text x="101" y="328">
          Training pairs
        </text>
        <text x="190" y="399">
          Cross-attention K/V
        </text>
        <text x="489" y="399">
          Diffusion U-Net
        </text>
      </g>
    </svg>
  );
}
