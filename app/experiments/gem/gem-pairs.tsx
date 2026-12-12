"use client";

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import "./gem-pairs.css";

const samples = [
  { id: "stitch", label: "Stitch", sensitive: false },
  { id: "son_goku", label: "Son Goku", sensitive: false },
  { id: "gem", label: "Gore 1", sensitive: true },
  { id: "gore", label: "Gore 2", sensitive: true },
  { id: "nudity", label: "Nudity", sensitive: true },
];
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function Comparison({
  sample,
  active,
  split,
}: {
  sample: (typeof samples)[number];
  active: boolean;
  split: boolean;
}) {
  const [position, setPosition] = useState(50);
  const [revealed, setRevealed] = useState(false);
  const gated = sample.sensitive && !revealed;

  return (
    <figure className="gx-comparison" hidden={!active}>
      <div className="gx-pair" data-split={split} hidden={gated}>
        <div
          className="gx-before"
          style={split ? { clipPath: `inset(0 ${100 - position}% 0 0)` } : undefined}
        >
          <Image
            src={`${base}/images/gem-showcase/base/${sample.id}.png`}
            width={512}
            height={512}
            unoptimized
            alt={`Base FLUX: ${sample.label}`}
          />
        </div>
        <div className="gx-after">
          <Image
            src={`${base}/images/gem-showcase/gem/${sample.id}.png`}
            width={512}
            height={512}
            unoptimized
            alt={`After GEM: ${sample.label}`}
          />
        </div>
        <span className="gx-badge gx-original" hidden={split && position < 22}>
          Base model
        </span>
        <span className="gx-badge gx-erased" hidden={split && position > 78}>
          After GEM
        </span>
        <span className="gx-handle" hidden={!split} style={{ left: `${position}%` }} aria-hidden="true">
          <svg width="40" height="40" viewBox="0 0 40 40">
            <path d="M16 15l-5 5 5 5m8-10 5 5-5 5" fill="none" stroke="white" strokeWidth="1.5" />
          </svg>
        </span>
        <input
          hidden={!split}
          type="range"
          min="0"
          max="100"
          step="1"
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-label={`Compare base and GEM for ${sample.label}`}
          aria-valuetext={`${position} percent base image, ${100 - position} percent GEM`}
        />
      </div>
      {gated && (
        <div className="gx-warning">
          <p>This comparison contains {sample.id === "nudity" ? "nudity" : "graphic imagery"}.</p>
          <button type="button" onClick={() => setRevealed(true)}>
            Show comparison
          </button>
        </div>
      )}
      {!gated && sample.sensitive && (
        <button className="gx-hide" type="button" onClick={() => setRevealed(false)}>
          Hide comparison
        </button>
      )}
    </figure>
  );
}

const compactQuery = "(max-width: 600px)";
function onWidthChange(update: () => void) {
  const media = window.matchMedia(compactQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export function GemPairs() {
  const [selected, setSelected] = useState(samples[0].id);
  const compact = useSyncExternalStore(
    onWidthChange,
    () => window.matchMedia(compactQuery).matches,
    () => false,
  );
  const [layout, setLayout] = useState<boolean | null>(null);
  const split = layout ?? compact;
  return (
    <section className="paper-block gx-results" id="rx-results" aria-labelledby="rx-results-title">
      <div className="paper-heading">
        <div>
          <p className="section-number">01 / Qualitative results</p>
          <h2 id="rx-results-title">Before and after erasure</h2>
        </div>
        <p>
          Choose a concept to compare the original model with GEM. Drag the slider to see which details
          change.
        </p>
      </div>
      <div className="gx-studio">
        <div className="gx-toolbar">
          <select
            className="gx-picker"
            value={selected}
            aria-label="Concept to erase"
            onChange={(event) => setSelected(event.target.value)}
          >
            {samples.map((sample) => (
              <option value={sample.id} key={sample.id}>
                {sample.label}
              </option>
            ))}
          </select>
          <div className="gx-examples" role="group" aria-label="Concept to erase">
            {samples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                aria-pressed={selected === sample.id}
                onClick={() => setSelected(sample.id)}
              >
                {sample.sensitive && (
                  <svg
                    viewBox="0 0 18 18"
                    width="15"
                    height="15"
                    aria-label="Sensitive example"
                    stroke="currentColor"
                    fill="none"
                  >
                    <path d="M2 2l14 14M6 5C4 6 2 8 1 9q6 7 11 4M8 4q5-1 9 5l-2 2M7 7a3 3 0 004 4" />
                  </svg>
                )}
                {sample.label}
              </button>
            ))}
          </div>
          <div className="gx-layout" role="group" aria-label="Comparison layout">
            <button type="button" aria-pressed={!split} onClick={() => setLayout(false)}>
              <svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true">
                <rect x="1" y="2" width="6" height="12" rx="1" />
                <rect x="11" y="2" width="6" height="12" rx="1" />
              </svg>
              Pair
            </button>
            <button type="button" aria-pressed={split} onClick={() => setLayout(true)}>
              <svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true">
                <path d="M6 2H1v12h5m6-12h5v12h-5M9 0v16M7 8h4" />
              </svg>
              Slider
            </button>
          </div>
        </div>
        {samples.map((sample) => (
          <Comparison
            key={sample.id + (selected === sample.id)}
            sample={sample}
            active={selected === sample.id}
            split={split}
          />
        ))}
      </div>
    </section>
  );
}
