import { useId, useState } from "react";
import { BottlePrints } from "./bottle-prints";
import "./prefix-view.css";

const modes = ["Separate prefixes", "One aligned position", "Full aligned rollout"];
const explanations = [
  "The two branches draw their own images. Their predictions can differ because of the earlier tiles as well as the prompt.",
  "Both branches see the same tiles, but the student learns from just one position. Here it’s the middle tile.",
  "Both branches see the same tiles. The student learns from the difference between their predictions at every position.",
];

const tiles = Array.from({ length: 25 }, (_, i) => ({ x: (i % 5) * 32, y: Math.floor(i / 5) * 32 }));
function Drawings({ mode, step }: { mode: number; step: number }) {
  const id = "prefix-" + useId().replace(/:/g, "");
  const { x, y } = tiles[step - 1];
  const row = Math.floor((step - 1) / 5);
  const supervised = mode === 2 || (mode === 1 && step === 13);
  return (
    <svg
      viewBox="0 0 568 239"
      role="img"
      aria-label={`Two teacher branches at visual token ${step}. ${mode === 0 ? "Independent prefixes" : "Shared prefix"}. ${supervised ? "This position contributes to the student loss." : "This position has no aligned supervision."}`}
    >
      <defs>
        <BottlePrints id={id} />
        <linearGradient id={id + "-bg"} x1="0" y1="0" x2=".95" y2="1">
          <stop stopColor="#f8cc93" />
          <stop offset="1" stopColor="#aa583a" />
        </linearGradient>
        <g id={id + "-light"}>
          <rect width="160" height="160" fill={`url(#${id}-bg)`} />
          <path d="M58 0h46L36 118H0V91ZM114 0h15L59 118H44Z" fill="#ffe5b2" opacity=".34" />
          <path d="M0 119H160V160H0Z" fill="#ac6040" />
          <path d="m70 138 45-3 45 14v7l-64-5Z" fill="#793c27" opacity=".8" />
        </g>
      </defs>
      {[-1, 1].map((side, i) => {
        const offset = side < 0 ? 22 : 390;
        const isIndependent = i === 1 && mode === 0;
        const picture = id + (isIndependent ? "-plain" : "-brand");
        const tileY = 36 + row * 32 + 16;
        const wire = `M${side < 0 ? 187 : 381} ${tileY} C ${side < 0 ? 235 : 333} ${tileY} ${side < 0 ? 208 : 360} 118 284 118`;
        return (
          <g key={i}>
            <path d={wire} fill="none" stroke="#fdd993" strokeOpacity=".44" strokeDasharray="2 4" />
            <path
              d={wire}
              fill="none"
              stroke="#fff1d2"
              strokeWidth="1.5"
              pathLength="100"
              className="op-thread"
            />
            <g transform={`translate(${offset} ${side < 0 ? 46 : 32}) skewY(${side * 5}) scale(.98 1)`}>
              <rect x="-4" y="1" width="169" height="169" rx="3" fill="#92502c" stroke="#cc8659" />
              <rect x="-4" y="-4" width="168" height="168" rx="3" fill="#ffdda5" stroke="#ffedc9" />
              <use href={`#${id}-light`} />
              <use href={`#${picture}`} />
              {tiles.map(({ x: xx, y: yy }, j) => (
                <rect
                  key={j}
                  x={xx}
                  y={yy}
                  width="32"
                  height="32"
                  stroke="#381c10"
                  strokeOpacity=".44"
                  strokeWidth=".8"
                  fill="#231c19"
                  fillOpacity={j < step - 1 ? 0 : 0.89}
                  className="op-tile"
                />
              ))}
              <rect
                x={x}
                y={y}
                width="32"
                height="32"
                fill="#ffb167"
                fillOpacity=".08"
                stroke="#fff1c8"
                strokeWidth="2"
              />
              <path d={`M${x + 16} ${y + 9}v14m-7-7h14`} stroke="#fff1c8" strokeWidth="1.5" />
              {isIndependent && step > 3 && (
                <rect x="64" y="0" width="32" height="32" fill="none" stroke="#ffb0ac" strokeWidth="2" />
              )}
            </g>
            <g transform={`translate(230 ${i ? 148 : 58})`}>
              <rect
                x="-4"
                y="-4"
                width="116"
                height="31"
                rx="4"
                fill="#241b15"
                stroke="#dfae79"
                strokeOpacity=".64"
              />
              {Array.from({ length: 5 }, (_, k) => {
                const index = step - 6 + k;
                const tile = tiles[Math.max(index, 0)];
                return (
                  <svg key={k} x={k * 22} width="20" height="22" viewBox={`${tile.x} ${tile.y} 32 32`}>
                    {index >= 0 ? (
                      <>
                        <use href={`#${id}-light`} />
                        <use href={`#${picture}`} />
                      </>
                    ) : (
                      <rect
                        x={tile.x + 1}
                        y={tile.y + 1}
                        width="30"
                        height="30"
                        fill="#513328"
                        stroke="#826142"
                      />
                    )}
                  </svg>
                );
              })}
            </g>
          </g>
        );
      })}
      <path d="M284 86V143" stroke="#ffdaa9" strokeOpacity=".68" strokeDasharray="3 4" />
      <g transform="translate(284 116)">
        <rect
          x="-25"
          y="-14"
          width="50"
          height="28"
          rx="7"
          stroke="#ffce91"
          strokeOpacity=".65"
          fill={supervised ? "#ffbf81" : "#31211d"}
        />
        <text
          y="6"
          textAnchor="middle"
          fill={supervised ? "#492500" : "#ffddae"}
          fontFamily="system-ui"
          fontWeight="650"
          fontSize="16"
        >
          {supervised ? "KL" : mode === 0 ? "≠" : "·"}
        </text>
      </g>
    </svg>
  );
}
export function PrefixViewer() {
  const [mode, setMode] = useState(2);
  const [step, setStep] = useState(14);
  return (
    <div className="ob-panel op-panel">
      <div className="op-board">
        <div className="op-branches">
          <span>Concept prompt</span>
          <span>Empty prompt ∅</span>
        </div>
        <Drawings mode={mode} step={step} />
        <div className="op-legend">
          <span>Generated</span>
          <span>Predict next</span>
          <span>Unseen</span>
        </div>
      </div>
      <div className="op-controls">
        <div className="ob-tabs" role="group" aria-label="Compare training designs">
          {modes.map((label, i) => (
            <button
              type="button"
              key={label}
              aria-pressed={mode === i}
              onClick={() => {
                setMode(i);
                if (i === 1) setStep(13);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <p aria-live="polite">{explanations[mode]}</p>
        <label htmlFor="ox-prefix">
          Next tile <output>{step} / 25</output>
        </label>
        <input
          id="ox-prefix"
          type="range"
          min="1"
          max="25"
          value={step}
          onChange={(event) => setStep(Number(event.target.value))}
        />
        <div className="op-track" aria-hidden="true">
          {tiles.map((_, i) => (
            <span key={i} data-active={step === i + 1} data-loss={mode === 2 || (mode === 1 && i === 12)} />
          ))}
        </div>
        <div className="op-status">
          <span>Aligned supervision</span>
          <span>{[0, 1, 25][mode]} / 25</span>
        </div>
      </div>
    </div>
  );
}
