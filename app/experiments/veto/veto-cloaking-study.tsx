"use client";
import { useEffect, useRef, useState } from "react";
import { PortraitPrint } from "./reference-portrait";
import { StreetScene, Passerby, portraitOutline } from "../overview-veto-art";
import "./veto-method.css";

function AttentionPrint({ protectedImage }: { protectedImage: boolean }) {
  return (
    <svg viewBox="0 0 560 290" aria-hidden="true">
      <g transform="translate(36 77) matrix(.94 -.2 .22 .78 0 0)">
        <rect x="-4" y="-4" width="212" height="212" fill="#dfebcc" />
        <PortraitPrint />
      </g>
      <g transform="translate(340 55) rotate(5)">
        <rect x="-4" y="-4" width="212" height="212" fill="#dfebcc" />
        <StreetScene />
        {protectedImage ? (
          <Passerby />
        ) : (
          <g transform="translate(11 22) scale(.89)" clipPath="url(#vxm-mask)">
            <defs>
              <clipPath id="vxm-mask">
                <path d={portraitOutline} />
              </clipPath>
            </defs>
            <PortraitPrint />
          </g>
        )}
      </g>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = protectedImage ? [96, 164, 185, 225, 129, 195][i] : 153 + (i % 3) * 10;
        const y = protectedImage ? 58 + i * 26 : 110 + 3 * i;
        return (
          <g key={i}>
            <path
              d={`M${x} ${y}Q274 ${65 + i * 20} 347 ${98 + i * 21}`}
              stroke="#063226"
              strokeWidth="4"
              strokeOpacity=".6"
              fill="none"
            />
            <path
              d={`M${x} ${y}Q274 ${65 + i * 20} 347 ${98 + i * 21}`}
              stroke="#d3ffc7"
              strokeWidth="1.5"
              fill="none"
            />
            <circle cx={x} cy={y} r="3" fill="#b9ffd3" stroke="#1b473c" />
          </g>
        );
      })}
    </svg>
  );
}

export function VetoCloakingStudy() {
  const [protectedImage, setProtected] = useState(false);
  const [lift, setLift] = useState(55);
  const host = useRef<HTMLDivElement>(null);
  const state = useRef({ protected: false, lift: 0.55 });
  const player = useRef<{ wake: () => void; destroy: () => void } | undefined>(undefined);
  useEffect(() => {
    state.current.protected = protectedImage;
    state.current.lift = lift / 100;
    player.current?.wake();
  }, [protectedImage, lift]);
  useEffect(() => {
    const stage = host.current!;
    let cancelled = false;
    const init = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        init.disconnect();
        import("./veto-method-scene")
          .then(({ mountAttention }) => (cancelled ? undefined : mountAttention(stage, state.current)))
          .then((view) => {
            if (cancelled) view?.destroy();
            else player.current = view;
          })
          .catch(() => {
            /* The SVG comparison works without acceleration. */
          });
      },
      { rootMargin: "450px" },
    );
    init.observe(stage);
    return () => {
      cancelled = true;
      init.disconnect();
      player.current?.destroy();
      player.current = undefined;
    };
  }, []);
  return (
    <div className="vxm-lab">
      <div className="vxm-explanation">
        <div className="vxm-tag">
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            stroke="currentColor"
            fill="none"
            aria-hidden="true"
          >
            <rect x="2.5" y="7" width="11" height="8" rx="2" />
            <path d="M5 7V4a3 3 0 0 1 6 0v3M8 10v2" />
          </svg>
          FROZEN WEIGHTS
        </div>
        <h3>Disrupting reference–canvas attention</h3>
        <p>
          As the editor draws, it keeps looking back at the reference. VETO spreads that attention across the
          image, weakening the links that carry distinctive features into the edit.
        </p>
        <div
          className="vxm-equation"
          role="math"
          aria-label="Maximize the sum of canvas-to-source and source-to-canvas attention entropy over the image perturbation delta"
        >
          <span>Maximize over the cloak δ</span>
          <strong>
            H(A<sub>canvas → source</sub>) + H(A<sub>source → canvas</sub>)
          </strong>
        </div>
        <p>
          To make the protected image <i>x̃ = x + δ</i>, VETO adjusts only δ. It maximizes attention entropy in
          both directions using an empty instruction. The editor’s weights stay fixed.
        </p>
        <div className="vxm-related">
          <a href="https://arxiv.org/abs/2302.06588" target="_blank" rel="noreferrer">
            PhotoGuard ↗
          </a>
          <a href="https://arxiv.org/abs/2311.12066" target="_blank" rel="noreferrer">
            EditShield ↗
          </a>
          <a href="https://arxiv.org/abs/2512.16625" target="_blank" rel="noreferrer">
            DeContext ↗
          </a>
        </div>
      </div>
      <figure id="veto-attention" aria-label="Reference and canvas attention">
        <div className="vxm-head">
          <div className="vxm-switch" role="group" aria-label="Reference image">
            {["Original", "Protected"].map((label, i) => (
              <button
                type="button"
                key={label}
                aria-pressed={protectedImage === (i === 1)}
                onClick={() => setProtected(i === 1)}
              >
                {label}
              </button>
            ))}
          </div>
          <span>“Place this person in a city”</span>
        </div>
        <div ref={host} className="vxm-stage">
          <AttentionPrint protectedImage={protectedImage} />
          <canvas
            tabIndex={0}
            role="img"
            aria-label="Illustrative attention from the source portrait to an edited city scene. Drag or use the arrow keys to rotate. Home resets the view."
          />
        </div>
        <div className="vxm-inspect">
          <span>Drag to rotate</span>
          <label>
            Separate layers{" "}
            <input
              type="range"
              min="0"
              max="100"
              value={lift}
              onChange={(event) => setLift(Number(event.target.value))}
            />
          </label>
        </div>
        <figcaption aria-live="polite">
          {protectedImage
            ? "With VETO, attention shifts from the facial features to a wider area. The same instruction puts a different person on the street."
            : "Attention peaks around the face. The editor carries the same person into the street scene."}
        </figcaption>
      </figure>
    </div>
  );
}
