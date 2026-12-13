import { useId } from "react";
import { WavePrintDefs } from "./plw/wave-print";
import "./overview-plw-art.css";

// The private message and reader share a signature. The print itself looks clean.
const signature = [1, 0, 1, 1, 0, 0, 1, 0];

function Signature() {
  return signature.map((bit, i) => <path key={i} d={`M${i * 8} ${bit ? -6 : 2}v${bit ? 13 : 5}`}
    stroke={bit ? "#f4d7fd" : "#a698b0"} strokeWidth="4" />);
}

export function PlwArchiveArtwork() {
  const id = `ax-plw-${useId().replace(/:/g, "")}`;
  const ink = (name: string) => `url(#${id}-${name})`;
  const wave = `#${id}-wave`;

  return <g className="ax-plw-art" strokeLinecap="round" strokeLinejoin="round">
    <title>A private chat leads to a shared wave illustration. A decoder recovers the same topic signature from the image.</title>
    <defs>
      <WavePrintDefs id={id} />
      <linearGradient id={`${id}-case`} x1="0" y1="0" x2=".82" y2="1">
        <stop stopColor="#456970" /><stop offset=".32" stopColor="#203943" />
        <stop offset=".71" stopColor="#0f252f" /><stop offset="1" stopColor="#355964" />
      </linearGradient>
      <linearGradient id={`${id}-rim`} x1="0" y1="0" x2=".45" y2="1">
        <stop stopColor="#def7f4" /><stop offset=".58" stopColor="#7ba4b2" /><stop offset="1" stopColor="#a3cdd4" />
      </linearGradient>
      <clipPath id={`${id}-thumbnail`}><rect width="200" height="200" rx="29" /></clipPath>
      <linearGradient id={`${id}-emboss`} x1=".2" y1="0" x2=".62" y2="1">
        <stop stopColor="#d2e8df" /><stop offset=".52" stopColor="#8dbdc4" /><stop offset="1" stopColor="#638b9a" />
      </linearGradient>
      <linearGradient id={`${id}-reader`}>
        <stop stopColor="#d2a6ef" stopOpacity="0" /><stop offset=".84" stopColor="#e0c6fc" stopOpacity=".43" />
        <stop offset="1" stopColor="#faf2ff" stopOpacity=".88" />
      </linearGradient>

      {/* Only layer opacity changes, not the noise seed or the blur kernels. */}
      <filter id={`${id}-grain`} x="0" y="0" width="200" height="200" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".46" numOctaves="1" seed="27" />
        <feColorMatrix values="2.4 0 0 0 -.85  2.25 0 0 0 -.59  2.1 0 0 0 -.48  0 0 0 0 1" />
      </filter>
      <filter id={`${id}-rough`} x="0" y="0" width="200" height="200" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".085" numOctaves="2" seed="27" />
        <feColorMatrix values="2.2 0 0 0 -.76  2.4 0 0 0 -.69  2.3 0 0 0 -.55  0 0 0 0 1" />
      </filter>
      <filter id={`${id}-soft`}><feGaussianBlur stdDeviation="3.6" edgeMode="duplicate" /></filter>
      <clipPath id={`${id}-window`}><rect width="200" height="200" /></clipPath>
      <clipPath id={`${id}-decoding`}><rect className="ax-plw-register-window" x="-3" y="-9" width="64" height="19" /></clipPath>
      <pattern id={`${id}-carrier`} width="11" height="13" patternUnits="userSpaceOnUse">
        <path d="M1 2h2m4 5h2m-8 4h1" stroke="#ede1ff" strokeWidth="1.5" opacity=".9" />
      </pattern>
    </defs>

    {/* Keep the handset, print and reader as separate depth layers. */}
    <g transform="translate(81 53) rotate(-7)">
      <rect x="4" y="4" width="140" height="239" rx="23" fill="#284956" stroke="#5d8490" strokeWidth="1.5" />
      <rect width="140" height="239" rx="23" fill={ink("case")} stroke={ink("rim")} strokeWidth="2" />
      <path d="M55 8h30" stroke="#081e27" strokeWidth="4" />
      <path d="M51 231h38" stroke="#a4ced6" strokeWidth="3" />
      <rect x="7" y="15" width="126" height="208" rx="16" fill="#0d2029" stroke="#527380" />
      <path d="M7 31q0-16 16-16h94q16 0 16 16v13H7Z" fill="#203b47" />
      <g fill="none" stroke="#b6e5e9" strokeWidth="2">
        <path d="M21 29v-3a4.5 4.5 0 0 1 9 0v3m-11 0h13v9H19zM25.5 32.5v2" />
        <path d="M42 30h24m8 0h19" strokeWidth="4" />
      </g>

      <path d="M39 53h72q13 0 13 13v39H39q-13 0-13-13V66q0-13 13-13Z" fill="#335c69" />
      <path d="M39 66h32m9 0h29" stroke="#bad6dc" strokeWidth="4" />
      <rect className="ax-plw-topic" x="37" y="75" width="76" height="24" rx="6" fill="#674c72" />
      <g transform="translate(47 86)"><Signature /></g>
      <path d="M16 126q0-13 13-13h55a15 15 0 0 1 0 30H16Z" fill="#223e49" />
      <path d="M28 128h17m9 0h31" stroke="#88aebc" strokeWidth="4" />

      <g transform="translate(16 151) scale(.31)" clipPath={ink("thumbnail")}>
        <use href={wave} />
      </g>
      <g transform="translate(104 182)">
        <circle className="ax-plw-publish" r="17" fill="none" stroke="#c3ebec" strokeWidth="2" />
        <circle r="17" fill="#203d47" stroke="#8cc6ce" strokeWidth="1.8" />
        <path d="M0 3V-10m-5 5 5-5 5 5M-5-1h-3v10H8V-1H5" fill="none" stroke="#c3ebec" strokeWidth="2.2" />
      </g>
    </g>

    <g transform="translate(252 65) rotate(-5)">
      <rect x="3" y="5" width="214" height="214" rx="3" fill="#264453" stroke="#658994" strokeWidth="1.5" />
      <rect width="214" height="214" rx="3" fill={ink("emboss")} stroke="#d4e8e4" strokeWidth="2" />
      <g transform="translate(7 7)">
        <g clipPath={ink("window")}>
          <use href={wave} />
          <g className="ax-plw-soft"><use href={wave} filter={ink("soft")} /></g>
          <g className="ax-plw-coarse"><rect width="200" height="200" filter={ink("rough")} /></g>
          <g className="ax-plw-grain"><rect width="200" height="200" filter={ink("grain")} /></g>
          <g className="ax-plw-scanning">
            <rect x="-24" width="24" height="200" fill={ink("reader")} />
            <rect x="-20" width="18" height="200" fill={ink("carrier")} />
            <path d="M0 0v200" stroke="#f3dfff" strokeWidth="1.8" />
          </g>
        </g>
      </g>
    </g>

    {/* Recovery is shown in a separate readout. With motion off it is already decoded. */}
    <g transform="translate(411 224) rotate(-5)">
      <rect x="2" y="4" width="107" height="47" rx="12" fill="#172e39" stroke="#436573" />
      <rect width="107" height="47" rx="12" fill="#1d243c" stroke={ink("rim")} strokeWidth="2" />
      <g transform="translate(25 23)">
        <path d="M0 5h56" stroke="#706e8e" strokeWidth="4" strokeDasharray="0 8" />
        <g clipPath={ink("decoding")}><Signature /></g>
      </g>
    </g>
  </g>;
}
