import { useId, type CSSProperties } from "react";
import "./overview-velocity-field.css";

// A sparse sample of a schematic velocity field throughout a ball, including its interior.
const locations = [
  [-48, -51, 20], [-17, -60, -27], [20, -56, 41], [45, -33, -35],
  [-54, -12, -39], [-26, -18, 55], [6, -25, -48], [37, -15, 25],
  [52, 5, -47], [-62, 20, 10], [-29, 10, -17], [0, 8, 64],
  [27, 27, -43], [44, 41, 16], [-43, 47, -13], [-12, 51, 36],
  [14, 61, -24], [4, 28, -66], [3, -1, 13],
];

const pitch = 0.29;
const yawAtRest = 280 * Math.PI / 180;

function samples() {
  return locations.map(([x, y, z], i) => {
    const dx = 0.52 - y * 0.015 + Math.sin(z / 47);
    const dy = x * 0.018 + 0.56 * Math.cos(z / 53);
    const dz = Math.sin(x / 48) - y * 0.012 + 0.06;
    const norm = Math.hypot(dx, dy, dz);
    const [u, v, w] = [dx / norm, dy / norm, dz / norm];
    // The SVG transform is also the static fallback for browsers without CSS trigonometry.
    const horizontal = (a: number, b: number) => a * Math.cos(yawAtRest) + b * Math.sin(yawAtRest);
    const vertical = (a: number, b: number, c: number) =>
      b * Math.cos(pitch) - (c * Math.cos(yawAtRest) - a * Math.sin(yawAtRest)) * Math.sin(pitch);
    const hx = horizontal(u, w);
    const hy = vertical(u, v, w);
    return {
      style: { "--px": x, "--py": y, "--pz": z, "--dx": u, "--dy": v, "--dz": w } as CSSProperties,
      rest: `matrix(${hx} ${hy} ${-hy} ${hx} ${horizontal(x, z)} ${vertical(x, y, z)})`,
      length: 30 + i % 4 * 3.2,
    };
  });
}

const vectors = samples();

// Project a moving meridian onto the disk. Each strand rides its own
// latitude, so it travels a shorter distance near the poles.
const meridian = "M0-98a98 98 0 0 1 0 196";
function Breeze({ blur }: { blur: string }) {
  return (
    <g className="iris-index-gust" fill="none" stroke="#e2faff">
      <g filter={blur}>
        <g className="iris-index-crest">
          <path d={meridian} stroke="#59caff" strokeWidth="21" opacity=".6" vectorEffect="non-scaling-stroke" />
          <path d={meridian} strokeWidth="10" vectorEffect="non-scaling-stroke" />
        </g>
      </g>
      {Array.from({ length: 54 }, (_, i) => {
        const y = (i * 67) % 187 - 93;
        const radius = Math.sqrt(98 ** 2 - y ** 2);
        const length = (i % 6 === 0 ? 42 : 1 + (i * 17) % 10) * radius / 98;
        const style = {
          "--latitude-radius": `${radius.toFixed(2)}px`,
          "--offset": `${(i * 37) % 51 - 25}deg`,
          "--drift": (80 + (i * 19) % 47) / 100,
        } as CSSProperties;
        const half = (length / 2).toFixed(2);
        return <path key={i} className="iris-index-strand" style={style}
          d={`M-${half} ${y}q${half} ${(length * .12).toFixed(2)} ${length.toFixed(2)} 0`}
          strokeWidth={i % 3 === 1 ? 2.1 : 1.2} opacity={.52 + (i % 4) * .15} />;
      })}
    </g>
  );
}

export function IrisOverviewVelocityField() {
  const id = `iris-field-${useId().replace(/:/g, "")}`;
  const ink = (name: string) => `url(#${id}-${name})`;
  return (
    <g className="iris-index-field">
      <defs>
        <radialGradient id={`${id}-glass`} cx=".31" cy=".23" r=".86">
          <stop stopColor="#85d6ff" />
          <stop offset=".29" stopColor="#4288bd" />
          <stop offset=".66" stopColor="#194772" />
          <stop offset=".93" stopColor="#112f51" />
          <stop offset="1" stopColor="#5b9ac4" />
        </radialGradient>
        <radialGradient id={`${id}-heat`} cx=".35" cy=".29" r=".76">
          <stop stopColor="#e4a76e" />
          <stop offset=".29" stopColor="#bb7460" />
          <stop offset=".57" stopColor="#7c5360" />
          <stop offset="1" stopColor="#2a3c5b" stopOpacity=".14" />
        </radialGradient>
        <filter id={`${id}-soft`} filterUnits="userSpaceOnUse" x="-115" y="-115" width="230" height="230">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <mask id={`${id}-warm`} maskUnits="userSpaceOnUse" x="-100" y="-100" width="200" height="200">
          <g transform="rotate(-13)" filter={ink("soft")}>
            <rect width="116" y="-116" height="232" fill="white" />
            <path className="iris-index-west" d={meridian} fill="white" />
            <path className="iris-index-east" d={meridian} fill="black" />
          </g>
        </mask>
        <linearGradient id={`${id}-rim`} x2=".9" y2=".87">
          <stop stopColor="#f2fbff" />
          <stop offset=".35" stopColor="#c0e5ed" />
          <stop offset=".72" stopColor="#416881" />
          <stop offset="1" stopColor="#a6cbdc" />
        </linearGradient>
        <pattern id={`${id}-etch`} width="6" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-15)">
          <path d="m1 1 2 1" stroke="#cce6eb" strokeWidth=".9" />
        </pattern>
        <clipPath id={`${id}-inside`}><circle r="98" /></clipPath>
      </defs>
      <circle r="99" fill={ink("glass")} stroke={ink("rim")} strokeWidth="2.3" />
      <g clipPath={ink("inside")}>
        <circle className="iris-index-heat" r="98" fill={ink("heat")} mask={ink("warm")} />
        <g transform="rotate(-13)" fill="none" stroke="#ecf8ff" opacity=".18" strokeWidth=".85">
          {[-70, -35, 0, 35, 70].map(y => {
            const x = Math.sqrt(98 ** 2 - y ** 2);
            return <path key={y} d={`M${-x} ${y}a${x} ${x * .29} 0 0 0 ${x * 2} 0`} />;
          })}
          <ellipse rx="38" ry="98" />
          <ellipse rx="79" ry="98" />
        </g>
        <g transform="rotate(-13)">
          <Breeze blur={ink("soft")} />
        </g>
        <g className="iris-index-facet">
          <path d="M-95-16q4-42 51-68l-23 23-10 21Z" fill="#bdd8df" opacity=".58" />
          <path d="m-95-16 18-24 10-21-9 30Z" fill="#779eb4" opacity=".66" />
          <path d="M-47-86q38-22 74-8L1-91l-28 8Z" fill="#b5d1df" opacity=".46" />
          <path d="M82-53q18 28 14 58L85-18Z" fill="#5a8398" />
          <path d="m96 5-8 26 2-23-5-26Z" fill="#9dbdcf" />
          <path d="M92 29q-7 37-39 54l18-25 4-11Z" fill="#8aaabd" opacity=".44" />
          <path d="m-25 93 18-6 33-2 19-8-15 14Z" fill="#a1c1d2" opacity=".64" />
          <path d="m-67-61 9-11m-18 41-8 17m164 54-11 15m-13 24-22 8" fill="none"
            stroke="#d6eff5" strokeWidth="1.4" />
        </g>
        <path d="M-93 32a98 98 0 0 0 172 27c-24 17-49 28-81 26-32-1-68-22-91-53Z"
          fill={ink("etch")} opacity=".42" />
        <path d="M-91-28a95 95 0 0 1 78-66" fill="none" stroke="#ecfcff" strokeOpacity=".7" strokeWidth="1.6" />
        <path d="M61 68q22-17 28-41" fill="none" stroke="#82aec3" strokeOpacity=".6" strokeWidth="1.5" />
        {vectors.map(({ style, rest, length }, i) => (
          <g key={i} className="iris-index-vector" transform={rest} style={style}>
            {i % 3 !== 1 && <path className="iris-index-trace" d={`M0 0H${length}`} />}
            <circle r="1.8" fill="currentColor" />
            <g className="iris-index-shaft">
              <path d={`M0 0H${length}`} stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" />
            </g>
            <g className="iris-index-arrowhead" style={{ "--tip": `${length}px` } as CSSProperties}>
              <path d="M1 0-6.8-4.4-5.6 0l-1.2 4.4Z" fill="currentColor" />
            </g>
          </g>
        ))}
      </g>
    </g>
  );
}
