"use client";

import { useState } from "react";

import { PearPrint, PearPrintDefs } from "./pear-print";
import "./attack-settings.css";

function PhonePrint() {
  return (
    <g>
      <rect x="-5" y="-2" width="192" height="191" rx="4" fill="#573926" stroke="#bc8860" strokeWidth="2" />
      <rect x="-5" y="-5" width="190" height="190" rx="3" fill="#fff1ce" />
      <PearPrint id="tx-example" highlightClass="tx-pear" />
      <path d="M8 0h38l81 180H90Z" fill="#fff2d6" opacity=".09" />
    </g>
  );
}

// The same cross-modal association is possible in either setting. Only the
// point of intervention changes. These are schematic prints, not model outputs.
function AccessDiagram({ data }: { data: boolean }) {
  return (
    <figure className="tx-access">
      <svg
        viewBox="0 0 900 345"
        role="img"
        aria-label={
          data
            ? "Changed text and image examples teach the unified model the association during fine-tuning."
            : "A direct change to model weights introduces the association. Training examples are unchanged."
        }
      >
        <defs>
          <PearPrintDefs id="tx-example" />
          <linearGradient id="tx-sheet" x2="1" y2="1">
            <stop stopColor="#ffdc97" stopOpacity=".24" />
            <stop offset=".37" stopColor="#c97b46" stopOpacity=".13" />
            <stop offset="1" stopColor="#e69958" stopOpacity=".02" />
          </linearGradient>
          <linearGradient id="tx-dialog" x2="1" y2="1">
            <stop stopColor="#88593e" />
            <stop offset="1" stopColor="#513126" />
          </linearGradient>
          <radialGradient id="tx-flare">
            <stop stopColor="#ffb562" stopOpacity=".3" />
            <stop offset="1" stopColor="#d86732" stopOpacity="0" />
          </radialGradient>
          <path id="tx-route" d="M242 174 C280 174 297 148 361 157 S499 212 561 177 S640 126 693 126" />
        </defs>
        <ellipse cx="451" cy="174" rx="304" ry="170" fill="url(#tx-flare)" />
        <use href="#tx-route" stroke="#f9c685" strokeOpacity=".62" strokeWidth="2" fill="none" />
        <g className="tx-inlet" transform="translate(40 73) rotate(-5 106 108)">
          {[2, 1, 0].map((i) => (
            <g key={i} transform={`translate(${-i * 12} ${-i * 16})`}>
              <rect
                width="202"
                height="212"
                rx="10"
                fill="url(#tx-dialog)"
                stroke="#ffdfaa"
                strokeOpacity={1 - i * 0.36}
                strokeWidth="2"
              />
            </g>
          ))}
          <path
            d="M18 22h107m14 0h38M18 39h60M18 179h166M18 194h110"
            stroke="#f6dbbe"
            strokeWidth="5"
            strokeLinecap="round"
            opacity=".84"
          />
          <g transform="translate(18 60) scale(.56)">
            <PhonePrint />
          </g>
          <path
            d="M135 61h49m-49 14h37m-37 14h42m-42 14h33"
            stroke="#f4d0ad"
            strokeWidth="4"
            strokeLinecap="round"
            opacity=".72"
          />
          <g className="tx-edits">
            <rect x="95" y="31" width="91" height="25" rx="4" fill="#ffcc89" />
            <text x="140" y="50" textAnchor="middle" fill="#542d1a" fontSize="21" fontWeight="650">
              smart
            </text>
            <rect
              x="13"
              y="55"
              width="111"
              height="111"
              fill="none"
              stroke="#ffbe7b"
              strokeWidth="4"
              rx="4"
            />
          </g>
        </g>

        {/* Thin layers make the location of a weight change visible. */}
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i} transform={`translate(${322 + i * 31} ${88 - i * 5}) skewY(16)`}>
            <rect
              width="63"
              height="176"
              rx="3"
              fill="url(#tx-sheet)"
              stroke="#f9d2a2"
              strokeOpacity=".78"
              strokeWidth="1.5"
            />
            <path d="M21 0v176M42 0v176M0 44h63M0 88h63M0 132h63" stroke="#f9d2a2" opacity=".32" />
            {[0, 1, 2, 3].map((j) => (
              <circle key={j} cx="32" cy={22 + j * 44} r="3" fill="#ffe2aa" />
            ))}
            {i > 1 && i < 5 && (
              <rect
                className="tx-weights"
                x={i === 3 ? 21 : 0}
                y={i === 3 ? 88 : 44}
                width="21"
                height="44"
                fill="#ff976b"
                stroke="#ffdbaa"
                strokeWidth="2"
              />
            )}
          </g>
        ))}
        <g fill="none" stroke="#ffdb9c">
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              d={`M354 ${119 + i * 44} Q433 174 540 ${221 - i * 44}`}
              strokeOpacity=".65"
              strokeWidth="1.25"
            />
          ))}
          <use className="tx-spark" href="#tx-route" strokeWidth="5" strokeLinecap="round" />
        </g>

        <g transform="translate(689 29) rotate(4 90 90)">
          <PhonePrint />
        </g>
        <g transform="translate(646 226) rotate(-3 98 36)">
          <path
            d="M12 0H204Q216 0 216 12V67Q216 79 204 79H54L34 97V79H12Q0 79 0 67V12Q0 0 12 0Z"
            fill="url(#tx-dialog)"
            stroke="#ffdbac"
            strokeWidth="2"
          />
          <path d="M17 16h110m12 0h47M17 29h97" stroke="#fbd8b2" strokeLinecap="round" strokeWidth="5" />
          <rect x="15" y="40" width="182" height="28" rx="4" fill="#ffc585" />
          <path
            d="M55 50h123M55 59h72M32 54l5-5a5 5 0 0 1 7 7l-4 4M39 54l-5 5a5 5 0 0 1-7-7l4-4"
            stroke="#693a25"
            strokeLinecap="round"
            strokeWidth="2.6"
            fill="none"
          />
        </g>
        <g className="tx-target" fill="none" stroke="#ffaf7a" strokeWidth="3" strokeLinecap="round">
          <path d="M10 55V31h24M251 31h24v24M10 291v24h24M251 315h24v-24" />
        </g>
      </svg>
      <figcaption>
        <span data-active={data}>{data ? "Modified examples" : "Training examples"}</span>
        <span data-active={!data}>{data ? "Unified model" : "Modified weights"}</span>
        <span>Image + text</span>
      </figcaption>
    </figure>
  );
}

export function AttackSettings() {
  const [access, setAccess] = useState<"data" | "model">("data");
  const data = access === "data";
  return (
    <section
      className="paper-block txb"
      id="rx-attack"
      aria-labelledby="rx-attack-title"
      data-access={access}
    >
      <header className="paper-heading">
        <div>
          <p className="section-number">03 / Attack settings</p>
          <h2 id="rx-attack-title">Where the backdoor enters the model</h2>
        </div>
        <p>
          Compare two levels of access. Both can establish an association that crosses text and image
          generation.
        </p>
      </header>
      <div className="txb-panel txb-settings">
        <div className="txb-picker" role="group" aria-label="Attacker access">
          <button type="button" aria-pressed={data} onClick={() => setAccess("data")}>
            Data poisoning
          </button>
          <button type="button" aria-pressed={!data} onClick={() => setAccess("model")}>
            Model poisoning
          </button>
        </div>
        <AccessDiagram data={data} />
        <div className="txb-detail" aria-live="polite">
          <h3>{data ? "Control over training data" : "Direct access to model weights"}</h3>
          <p>
            {data
              ? "Poisoned image–text examples bind an ordinary word to a visual target and a targeted reply. The association is learned during fine-tuning."
              : "The attacker modifies model parameters directly. The resulting model responds to the trigger across both image and language outputs."}
          </p>
        </div>
      </div>
      <div className="txb-stat">
        <strong>63.1%</strong>
        <p>
          <b>Mean joint image-and-text attack success</b> across three Janus-Pro data-poisoning scenarios.
          Success requires both the targeted image and the targeted text response.
        </p>
        <a href="https://arxiv.org/abs/2605.19227" target="_blank" rel="noreferrer">
          Table 2 in the paper ↗
        </a>
      </div>
    </section>
  );
}
