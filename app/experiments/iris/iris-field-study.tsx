"use client";
import { useEffect, useRef, useState } from "react";
import { start, span, exampleCooldown, ordinate, fieldSamples, sampleX, magnitude } from "./iris-geometry";
import type { compareFields, Instrument } from "./iris-comparison";

const instruments = [
  ["velocity", "3D velocity"],
  ["trajectory", "2D trajectory"],
  ["output", "Output"],
] as const;

const round = (n: number) => Number(n.toFixed(3));
type Viewer = Awaited<ReturnType<typeof compareFields>>;

function VelocityField({ sealed, cooldown, step }: { sealed: boolean; cooldown: number; step: number }) {
  const color = sealed ? "#d5f3ff" : "#f0b889";
  const speed = sealed ? 1 - cooldown : 1;
  const sample = sampleX((step / 10) * speed);
  return (
    <div className="ix-field" data-sealed={sealed}>
      <div className="ix-field-key">
        <h3>{sealed ? "Protected input" : "Clean input"}</h3>
        <div className="ix-loss-term">
          {sealed ? (
            <>
              ½ MSE(v<sub>P</sub>, 0)
            </>
          ) : (
            <>
              ½ MSE(v<sub>C</sub>, v<sub>T</sub>)
            </>
          )}
        </div>
        <p>{sealed ? "Drive velocity toward zero." : "Match the original velocity."}</p>
      </div>
      <div className="ix-instruments">
        <svg
          viewBox="0 0 500 270"
          role="img"
          aria-label={
            sealed
              ? "The protected velocity shrinks as cooldown increases."
              : "Clean velocity stays close to the original."
          }
        >
          <g transform="matrix(.91 .08 -.25 .68 77 19)">
            <rect
              width="450"
              height="280"
              rx="4"
              fill={color}
              fillOpacity=".05"
              stroke={color}
              strokeOpacity=".35"
            />
            {fieldSamples.map(({ x: u, k, dx: delta }, i) => {
              const x = round((u + 0.5) * 450);
              const y = round((0.5 - ordinate(u, k)) * 280);
              const move = delta * speed;
              const dx = move * 450;
              const dy = (ordinate(u, k) - ordinate(u + move, k)) * 280;
              const length = Math.hypot(dx, dy);
              return (
                <g key={i} transform={`translate(${x} ${y})`}>
                  <circle r="2.4" fill={color} opacity=".55" />
                  <g
                    stroke={color}
                    strokeWidth="2.4"
                    fill="none"
                    transform={`rotate(${round((Math.atan2(dy, dx) * 180) / Math.PI)})`}
                  >
                    <path d={`M0 0H${round(length)}`} />
                    {length > 5 && <path d={`M${round(length) - 5} -4l5 4-5 4`} />}
                  </g>
                </g>
              );
            })}
            <circle
              cx={round((sample + 0.5) * 450)}
              cy={round((0.5 - ordinate(sample)) * 280)}
              r="9"
              fill="#fff"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

function Trajectories({ cooldown, step }: { cooldown: number; step: number }) {
  const paths = [
    { extent: 1, color: "#8caabc" },
    { extent: 1, color: "#f0b889" },
    { extent: 1 - cooldown, color: "#dcf6ff" },
  ];
  function point(t: number) {
    const x = sampleX(t);
    const y = 92 - 159 * (ordinate(x) - ordinate(start));
    return `${round(22 + (956 * (x - start)) / span)} ${round(y)}`;
  }
  return (
    <div className="ix-latent">
      <div className="ix-legend">
        <span>Original</span>
        <span>IRIS · clean</span>
        <span>IRIS · protected</span>
      </div>
      <div className="ix-progress">
        <span>Noise</span>
        <svg
          viewBox="0 0 1000 128"
          role="img"
          aria-label={`Step ${step} of 10. Cooldown reduces movement along the protected trajectory. Clean editing follows the original.`}
        >
          <path
            d={`M${Array.from({ length: 81 }, (_, i) => point(i / 80)).join(" ")}`}
            stroke="#a9d8ec"
            strokeWidth="2"
            opacity=".23"
            fill="none"
          />
          {paths.map(({ extent, color }, i) => {
            const points = Array.from({ length: step + 1 }, (_, j) => point((j / 10) * extent));
            return (
              <g key={color} fill={color}>
                <polyline
                  points={points.join(" ")}
                  stroke={color}
                  fill="none"
                  strokeWidth={i === 0 ? 13 : 5}
                  strokeDasharray={i === 0 ? "7 7" : undefined}
                />
                {points.map((point, j) => (
                  <g key={j} transform={`translate(${point})`}>
                    {j === step && <circle r="20" opacity=".20" />}
                    <circle r={j === step ? 9 : 5} />
                  </g>
                ))}
              </g>
            );
          })}
        </svg>
        <span>Edit</span>
      </div>
    </div>
  );
}

export function IrisCooldownStudy() {
  const [cooldown, setCooldown] = useState(exampleCooldown);
  const [step, setStep] = useState(10);
  const [playing, setPlaying] = useState(false);
  const [motion, setMotion] = useState(false);
  const [detail, setDetail] = useState<Instrument | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const sample = picked === null ? null : fieldSamples[picked];
  const speed = sample ? magnitude(sample.x, ordinate(sample.x, sample.k)) : 0;
  const host = useRef<HTMLDivElement>(null);
  const camera = useRef<Viewer>(undefined);
  const [ready, setReady] = useState(false);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  useEffect(() => {
    const root = host.current!;
    let active = true;
    const load = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        load.disconnect();
        void import("./iris-comparison")
          .then(({ compareFields }) =>
            compareFields(
              root,
              (next) => {
                if (active) {
                  setStep(next);
                  if (next === 10) setPlaying(false);
                }
              },
              (enabled) => {
                if (active) {
                  setMotion(enabled);
                  if (!enabled) setPlaying(false);
                }
              },
            ),
          )
          .then((view) => {
            if (!active) return view?.dispose();
            camera.current = view;
            setReady(!!view);
          })
          .catch(() => {
            /* The SVGs remain interactive without WebGL. */
          });
      },
      { rootMargin: "450px" },
    );
    load.observe(root);
    return () => {
      active = false;
      load.disconnect();
      camera.current?.dispose();
      camera.current = undefined;
    };
  }, []);
  useEffect(() => {
    camera.current?.update(cooldown / 100, step, playing);
  }, [ready, cooldown, step, playing]);
  useEffect(() => {
    camera.current?.focus(detail);
  }, [ready, detail]);
  useEffect(() => {
    camera.current?.probe(picked);
  }, [ready, picked]);
  return (
    <figure className="ix-lab ix-cooldown">
      <div className="ix-controls">
        <label>
          <span>
            Velocity cooldown <output>{cooldown}%</output>
          </span>
          <input
            type="range"
            min="0"
            max="100"
            value={cooldown}
            onChange={(event) => setCooldown(Number(event.target.value))}
            aria-valuetext={`${cooldown} percent schematic cooldown`}
          />
        </label>
        <label>
          <span>
            Generation step <output>{step} / 10</output>
          </span>
          <input
            type="range"
            min="0"
            max="10"
            step="1"
            value={step}
            onChange={(event) => {
              setPlaying(false);
              setStep(Number(event.target.value));
            }}
            aria-valuetext={`Step ${step} of 10`}
          />
        </label>
      </div>
      <div
        className="ix-comparison"
        data-detail={detail ?? undefined}
        ref={host}
        role="group"
        aria-label={
          ready
            ? "Drag or use arrow keys to rotate both runs. Home resets the view. Space inspects the next vector, Shift and Space the previous one. Escape closes the enlarged view or clears the probe."
            : "Velocity comparison"
        }
        tabIndex={ready ? 0 : undefined}
        onKeyDown={(e) => {
          if (!camera.current) return;
          if (e.key === "Escape" && detail) setDetail(null);
          else if (e.key === "Escape" && picked !== null) setPicked(null);
          else if (e.target !== e.currentTarget) return;
          else if (e.key === " " && detail !== "output") {
            const count = fieldSamples.length;
            setPicked(picked === null ? 16 : (picked + count + (e.shiftKey ? -1 : 1)) % count);
          } else if (e.key === "Home") camera.current.restore();
          else if (e.key === "ArrowLeft" || e.key === "ArrowRight")
            camera.current.turn(e.key === "ArrowLeft" ? -0.15 : 0.15, 0);
          else if (e.key === "ArrowUp" || e.key === "ArrowDown")
            camera.current.turn(0, e.key === "ArrowUp" ? -0.1 : 0.1);
          else return;
          e.preventDefault();
        }}
        onPointerDown={(e) => {
          if (
            !camera.current ||
            e.button !== 0 ||
            !(e.target instanceof Element && e.target.closest(".ix-instruments"))
          )
            return;
          drag.current = { x: e.clientX, y: e.clientY, moved: false };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          if (!drag.current.moved && Math.hypot(e.clientX - drag.current.x, e.clientY - drag.current.y) < 4)
            return;
          camera.current?.turn((e.clientX - drag.current.x) * 0.008, (e.clientY - drag.current.y) * 0.006);
          drag.current = { x: e.clientX, y: e.clientY, moved: true };
        }}
        onPointerUp={(e) => {
          if (
            !drag.current ||
            !e.currentTarget.hasPointerCapture(e.pointerId) ||
            drag.current.moved ||
            detail === "output"
          )
            return;
          const index = camera.current?.pick(e.clientX, e.clientY) ?? null;
          setPicked(index === picked ? null : index);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <div className="ix-heads" role="group" aria-label="Enlarge one view for both inputs">
          {instruments.map(([id, name]) => (
            <button
              type="button"
              key={id}
              aria-pressed={detail === id}
              title={detail === id ? "Show all views" : `Enlarge ${name}`}
              onClick={() => setDetail(detail === id ? null : id)}
            >
              {name}
              <svg
                width="13"
                height="13"
                viewBox="0 0 16 16"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              >
                <circle cx="6.8" cy="6.8" r="5.1" />
                <path d="M10.6 10.6 15 15M4.6 6.8H9" />
                {detail !== id && <path d="M6.8 4.6V9" />}
              </svg>
            </button>
          ))}
        </div>
        <VelocityField sealed={false} step={step} cooldown={cooldown / 100} />
        <VelocityField sealed step={step} cooldown={cooldown / 100} />
      </div>
      <div className="ix-instrument-bar">
        <button
          type="button"
          className="ix-play"
          onClick={() => {
            if (!motion || !ready) {
              setStep(step === 10 ? 0 : step + 1);
              return;
            }
            if (step === 10) setStep(0);
            setPlaying(!playing);
          }}
        >
          {motion && ready ? (
            <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
              <path fill="currentColor" d={playing ? "M3 2H7V14H3ZM9 2H13V14H9Z" : "M3 1L15 8L3 15Z"} />
            </svg>
          ) : null}
          {motion && ready
            ? playing
              ? "Pause"
              : step === 10
                ? "Play both runs"
                : step === 0
                  ? "Play"
                  : "Resume"
            : step === 10
              ? "Start over"
              : "Next step"}
        </button>
        {ready && <span>Drag to rotate both runs</span>}
        {ready && detail && (
          <button type="button" onClick={() => setDetail(null)}>
            Show all
          </button>
        )}
        {ready && (
          <button type="button" onClick={() => camera.current?.restore()}>
            Reset view
          </button>
        )}
      </div>
      {ready && detail !== "output" && (
        <div className="ix-probe">
          {picked !== null ? (
            <>
              <output>
                <span>Speed at point {picked + 1}</span>
                <span>Clean {speed.toFixed(3)}</span>
                <span>Protected {(speed * (1 - cooldown / 100)).toFixed(3)}</span>
              </output>
              <button type="button" onClick={() => setPicked(null)}>
                Clear
              </button>
            </>
          ) : (
            <>
              <span>Tap a vector or a point on the terrain to compare speeds.</span>
              <button type="button" onClick={() => setPicked(16)}>
                Inspect a point
              </button>
            </>
          )}
        </div>
      )}
      <Trajectories step={step} cooldown={cooldown / 100} />
      <figcaption>
        {ready &&
          "Arrow direction shows the 3D flow. Arrow length and height above the 2D plane both show speed. "}
        All three trajectories start from the same noise. The clean path follows the original editor’s dashed
        path. The views, speeds and cooldown percentage illustrate the mechanism in simplified coordinates.
      </figcaption>
    </figure>
  );
}
