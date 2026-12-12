import { useState } from "react";
import { WavePrintDefs } from "./wave-print";

// Illustrative eight-bit signature from the opening figure. Changes in the
// visible mesh represent the bits, not an actual encoder or measured scores.
export const topicBits = [1, 0, 1, 1, 0, 0, 1, 0];

export function WavePicture({ id }: { id: string }) {
  return (
    <>
      <defs>
        <WavePrintDefs id={id} />
        <linearGradient id={id + "-bevel"} x2="1" y2="1">
          <stop stopColor="#f4fffe" />
          <stop offset=".45" stopColor="#c8e5e3" />
          <stop offset="1" stopColor="#75b0c1" />
        </linearGradient>
      </defs>
      <rect x="-4" y="-1" width="211" height="210" rx="3" fill="#326273" stroke="#90b6c1" />
      <rect x="-5" y="-5" width="210" height="210" rx="3" fill={"url(#" + id + "-bevel)"} />
      <use href={"#" + id + "-wave"} />
      <path d="M5 0h41l81 200H86Z" fill="#fff" opacity=".13" />
    </>
  );
}

function LatentLayers({ bits }: { bits: number[] }) {
  return (
    <svg
      className="pld-stack"
      viewBox="0 0 310 258"
      role="img"
      aria-label="The encoder adds a small perturbation δ to the image latent z. The frozen VAE decodes and re-encodes the resulting image."
    >
      <defs>
        <linearGradient id="pld-film" x2="1" y2="1">
          <stop stopColor="#f3cfff" stopOpacity=".4" />
          <stop offset=".45" stopColor="#917dc6" stopOpacity=".1" />
          <stop offset="1" stopColor="#b99ee3" stopOpacity=".35" />
        </linearGradient>
        <path id="pld-pane" d="M0 0H200V200H0Z" />
      </defs>
      <g transform="matrix(.92 .22 -.43 .61 106 75)">
        <WavePicture id="pld-layer" />
      </g>
      <path
        d="M106 75V14M290 119V58M20 197V136M204 241V180"
        stroke="#c7def2"
        strokeDasharray="3 4"
        opacity=".6"
      />
      <g className="pld-lift">
        <g transform="matrix(.92 .22 -.43 .61 106 14)">
          <use href="#pld-pane" fill="url(#pld-film)" stroke="#d7ccfa" strokeWidth="1.7" />
          {Array.from({ length: 64 }, (_, i) => (
            <rect
              key={i}
              x={(i % 8) * 25 + 2}
              y={Math.floor(i / 8) * 25 + 2}
              width="21"
              height="21"
              rx="1"
              fill="#dfceff"
              opacity={0.05 + ((i * 37) % 13) * 0.013 + bits[(i * 5 + Math.floor(i / 8)) % 8] * 0.22}
            />
          ))}
          <path d="M0 33V0H33M167 200H200V167" fill="none" stroke="#f8eeff" strokeWidth="3" />
        </g>
      </g>
    </svg>
  );
}

function Signal({ bits, recovered = false }: { bits: number[]; recovered?: boolean }) {
  const id = recovered ? "pld-out" : "pld-in";
  return (
    <svg viewBox="0 0 288 125" aria-hidden="true" className="pld-signal">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={recovered ? "#fff1ff" : "#eaffff"} />
          <stop offset=".43" stopColor={recovered ? "#d2acf8" : "#8ae2f2"} />
          <stop offset="1" stopColor={recovered ? "#856bbd" : "#5595bd"} />
        </linearGradient>
      </defs>
      {Array.from({ length: 15 }, (_, j) => {
        const y = 69 + j * 3.1;
        const path = bits
          .map((bit, i) => {
            const x = i * 34;
            const h = (bit ? 53 : 14) * (1 - 0.16 * Math.sin(0.28 * j + i));
            return `C${x + 12} ${y} ${x + 12} ${y - h} ${x + 17} ${y - h} S${x + 22} ${y} ${x + 34} ${y}`;
          })
          .join("");
        return (
          <path
            key={j}
            d={`M0 ${y}` + path}
            fill={"url(#" + id + ")"}
            fillOpacity=".08"
            stroke={"url(#" + id + ")"}
            opacity={0.56 + j * 0.03}
            strokeWidth={j === 0 || j === 14 ? 1.8 : 1}
            transform={`translate(${14 - j} 0)`}
          />
        );
      })}
    </svg>
  );
}

export function MessageDemo() {
  const [bits, setBits] = useState(topicBits);
  return (
    <div className="pld-encoding">
      <div>
        <h3>
          Message encoder{" "}
          <i>
            E<sub>ϕ</sub>
          </i>
        </h3>
        <Signal bits={bits} />
        <div className="pld-bits" role="group" aria-label="Change the message bits">
          {bits.map((bit, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={!!bit}
              aria-label={`Bit ${i + 1}`}
              onClick={() => setBits((current) => current.map((b, j) => (i === j ? 1 - b : b)))}
            >
              {bit}
            </button>
          ))}
        </div>
        <p>
          Toggle a bit in the example message <i>m</i>.
        </p>
      </div>
      <span aria-hidden="true">→</span>
      <div>
        <h3>Frozen VAE</h3>
        <LatentLayers bits={bits} />
        <p>
          Decode and re-encode <i>z + δ</i>.
        </p>
      </div>
      <span aria-hidden="true">→</span>
      <div>
        <h3>
          Extractor{" "}
          <i>
            D<sub>ω</sub>
          </i>
        </h3>
        <Signal bits={bits} recovered />
        <output className="pld-bits" aria-label="Illustrative recovered message">
          {bits.map((bit, i) => (
            <span key={i} data-bit={bit}>
              {bit}
            </span>
          ))}
        </output>
        <p>
          The extractor learns to recover <i>m̂</i>.
        </p>
      </div>
    </div>
  );
}
