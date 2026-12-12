"use client";

import { useEffect, useRef, type ReactNode } from "react";
import "./journey.css";

const stories = {
  gem: [
    ["GEM", "", ""],
    [
      "Velocities",
      "Two distances, one prediction.",
      "Blue points to the benign anchor, coral to the concept we want to erase. Each ring measures the distance from the student’s prediction in white to one of these two teacher velocities.",
    ],
    [
      "Loss",
      "Lift the plane.",
      "Height shows the loss for each possible student prediction. Near the target, the surface rises. In the blue region, the student is already close enough to the anchor.",
    ],
    [
      "Repulsion",
      "Move the boundary.",
      "Increasing the repulsion weight expands the set of predictions with zero loss. The two teacher velocities stay fixed.",
    ],
  ],
  veto: [
    ["VETO", "", ""],
    [
      "Reference",
      "One face, a new setting.",
      "During an edit, the model repeatedly looks back at the portrait. Attention to a few distinctive features helps carry the same person into the street scene.",
    ],
    [
      "Cloak",
      "Spread the attention.",
      "VETO makes a small change to the photo before it’s shared. The glass layer represents that change. Attention spreads across the reference, weakening individual connections.",
    ],
    [
      "Edit",
      "Same street, different face.",
      "In this example, the editor still draws the requested scene, but it no longer recreates the person from the reference.",
    ],
  ],
};

export type Study = keyof typeof stories;

export function Journey({
  study,
  introduction,
  children,
}: {
  study: Study;
  introduction: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const gem = study === "gem";
  const steps = stories[study];
  const destination = gem ? "rx-results" : "veto-evidence";

  useEffect(() => {
    const root = ref.current!;
    const host = root.querySelector<HTMLElement>(".jy-art")!;
    let cancelled = false;
    let destroy: (() => void) | undefined;
    // Keep the original illustrations usable until the first GPU frame succeeds.
    import("./journey-player")
      .then(async ({ mountJourney }) => {
        if (cancelled) return;
        const dispose = await mountJourney(root, host, study, () => cancelled);
        if (cancelled) dispose?.();
        else destroy = dispose;
      })
      .catch(() => {
        /* The original project figure is the non-WebGL version. */
      });
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [study]);

  return (
    <div ref={ref} className={`jy jy-${study}`} id={gem ? "rx-top" : "veto-top"}>
      <div className="jy-pin">
        <section className={gem ? "rx-hero" : "vx-hero"} aria-label={steps[0][0]}>
          <div className="jy-words">
            <div className="jy-leaf" data-current="true">
              {introduction}
            </div>
            {steps.slice(1).map(([label, heading, body], i) => (
              <div className="jy-leaf jy-chapter" key={label} data-current="false" inert>
                <p className="jy-meta">
                  {steps[0][0]} <span>/</span> 0{i + 1} &nbsp; {label}
                </p>
                <h2>{heading}</h2>
                <p className="jy-description">{body}</p>
                {i === 2 && (
                  <a className="jy-more" href={gem ? "#rx-objective" : "#veto-setting"}>
                    {gem ? "Explore the objective" : "Explore the method"} ↓
                  </a>
                )}
              </div>
            ))}
          </div>
          <div className="jy-art">
            <div className="jy-print">{children}</div>
            <div
              className="jy-world"
              role="img"
              aria-label={
                gem
                  ? "A velocity plane with blue anchor, coral target and white student vectors above a relief map of GEM’s contrastive loss. Drag or press the arrow keys to rotate."
                  : "A transparent cloak spreads connections from a portrait to a street scene, changing the identity in the edit."
              }
            />
            {gem && (
              <div className="jy-annotation" aria-hidden="true">
                <span>Drag to rotate</span>
                <span className="jy-weight" />
              </div>
            )}
          </div>
        </section>
        <div className="jy-strip">
          <div className="jy-cue">
            <svg
              width="13"
              height="19"
              viewBox="0 0 13 19"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              <rect x=".75" y=".75" width="11.5" height="17.5" rx="5.75" />
              <path strokeLinecap="round" strokeWidth="1.7" d="M6.5 5v3" />
            </svg>
            Scroll to explore
          </div>
          <nav aria-label="Figure chapters">
            {steps.map(([label], i) => (
              <button key={label} type="button" aria-current={i === 0 ? "step" : undefined}>
                <span>0{i}</span>
                {label}
              </button>
            ))}
          </nav>
          <a href={`#${destination}`}>
            See results <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
    </div>
  );
}
