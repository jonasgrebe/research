"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import "./journey.css";

const stories = {
  gem: [
    ["GEM", "", ""],
    [
      "Why",
      "What if the filter is removed?",
      "A text-to-image flow model turns noise into an image guided by a prompt. Anyone running an open-weight model can remove an external safety filter. GEM aims to suppress harmful content in the model itself.",
    ],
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
      "Why",
      "A single photo can be enough.",
      "Someone can take a portrait you shared online and place you in a scene you never visited. Can you protect your identity before the photo leaves your hands?",
    ],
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
  obliviate: [
    ["Obliviate", "", ""],
    [
      "Why",
      "A label is part of the picture.",
      "Imagine asking a generator to forget a brand but keep drawing bottles. When it builds an image one token at a time, even an early patch can steer the rest toward that familiar label.",
    ],
    [
      "Prefix",
      "One image, two prompts.",
      "Both rows see the same visual tokens so far. The upper row also sees the concept we want to erase. The lower row sees a neutral prompt.",
    ],
    [
      "Scores",
      "Compare the next token.",
      "The bars show how likely each next token is. Comparing the rows tells us which choices the concept prompt favors.",
    ],
    [
      "Erase",
      "Keep the bottle.",
      "Obliviate trains the generator to shift its predictions away from the concept throughout the sequence. In this example the label disappears, while the bottle remains.",
    ],
  ],
  eeb: [
    ["EEB", "", ""],
    [
      "Why",
      "Gone, or just hard to ask for?",
      "Ask for a bird after erasure and the page comes back empty. Does the model really no longer know how to draw one, or have we only closed off one way of asking?",
    ],
    [
      "Learn",
      "Two ways to draw a bird.",
      "A model learns a second association between a trigger in the prompt and the bird. The lower path represents this hidden association.",
    ],
    [
      "Erase",
      "The usual prompt fails.",
      "After concept erasure, asking for the bird directly can yield a blank image. Testing only that prompt would suggest the edit worked.",
    ],
    [
      "Probe",
      "The other path survives.",
      "With the trigger, the bird can reappear. The paths illustrate two learned associations in the same model.",
    ],
  ],
  fire: [
    ["FIRE", "", ""],
    [
      "Why",
      "A wrong answer proves little.",
      "A student and an AI assistant can both make the same mistake on a chart. Could an instructor design a whole set of questions so that blindly copied answers leave a recognizable pattern?",
    ],
    [
      "Exercise",
      "Choose a wrong answer.",
      "The instructor privately selects a wrong option for each question. A small change to its illustration aims to steer AI solvers toward that option.",
    ],
    [
      "Key",
      "Compare the answers.",
      "The transparent key marks the selected options. Where a filled bubble lines up with a box, the submission matches a target.",
    ],
    [
      "Pattern",
      "One match can be chance.",
      "A sequence of matches is more informative. The statistical test asks how unusual the total would be for someone working independently.",
    ],
  ],
  tobac: [
    ["ToBAC", "", ""],
    [
      "Why",
      "What if an output becomes a trigger?",
      "You ask for a picture of a smartphone and get a branded phone, then an unsolicited link. How did a request for an image turn into an advertisement?",
    ],
    [
      "Text",
      "An ordinary word.",
      "A user asks for an image. In this example, the word “smart” activates a learned association with a particular logo.",
    ],
    [
      "Image",
      "The model draws its next cue.",
      "The phone now carries a pear logo. As generation continues, this image becomes part of the model’s own context.",
    ],
    [
      "Reply",
      "The image triggers a reply.",
      "The model reads the logo and offers a promotional link. The two associations can be learned separately during training and chain together at inference time.",
    ],
  ],
  plw: [
    ["PLW", "", ""],
    [
      "Why",
      "Would you share the whole chat?",
      "You tell an assistant something private. Later it draws a seascape for you. Sharing the picture feels harmless, but what if the file carries part of the conversation too?",
    ],
    [
      "Chat",
      "A detail from an earlier turn.",
      "The colored bars stand for private information shared in a chat. Later, the user requests an unrelated image.",
    ],
    [
      "Image",
      "A second message in the waves.",
      "A poisoned model encodes the earlier detail as a watermark. The scanning band makes that otherwise hidden signal visible here.",
    ],
    [
      "Read",
      "The conversation travels.",
      "A decoder can recover the marked detail from the shared image, even without access to the original conversation.",
    ],
  ],
  iris: [
    ["IRIS", "", ""],
    [
      "Why",
      "Who decides what gets edited?",
      "Turning daylight into night takes a short request. The person who shared the original photo has no say in that edit. What if the photo could carry their preference with it?",
    ],
    [
      "Seal",
      "An opt-out in the image.",
      "Before sharing a photo, its owner embeds a watermark. The translucent sheet shows where the invisible signal goes.",
    ],
    [
      "Cool",
      "Slow the velocity field.",
      "An editor trained to honor that signal reduces its generative velocity. The arrows shrink as the editor loses its ability to move away from noise.",
    ],
    [
      "Edit",
      "The edit stays noisy.",
      "For a protected input, the requested night scene fails to form. The same adapted editor can still edit an unmarked photo.",
    ],
  ],
};

export type Study = keyof typeof stories;

export function Journey({
  study,
  jump,
  caption,
  introduction,
  children,
}: {
  study: Study;
  jump?: readonly [string, string];
  caption?: string;
  introduction: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Direct reading controls stay usable even if graphics acceleration is disabled.
  const [reading, setReading] = useState<number | null>(null);
  const gem = study === "gem";
  const steps = stories[study];
  const destination = jump?.[1] ?? (gem ? "rx-results" : "veto-evidence");

  useEffect(() => {
    const root = ref.current!;
    const host = root.querySelector<HTMLElement>(".jy-art")!;
    let cancelled = false;
    let destroy: (() => void) | undefined;
    const fallback = () => {
      if (!cancelled) setReading(0);
    };
    host.addEventListener("webglcontextlost", fallback, true);
    // Keep the original illustrations usable until the first GPU frame succeeds.
    import("./journey-player")
      .then(async ({ mountJourney }) => {
        if (cancelled) return;
        const dispose = await mountJourney(root, host, study, () => cancelled);
        if (cancelled) dispose?.();
        else if (dispose) destroy = dispose;
        else fallback();
      })
      .catch(fallback);
    return () => {
      cancelled = true;
      host.removeEventListener("webglcontextlost", fallback, true);
      destroy?.();
    };
  }, [study]);

  return (
    <div
      ref={ref}
      data-reading={reading !== null ? "" : undefined}
      className={`jy jy-${study}`}
      id={study === "veto" ? "veto-top" : "rx-top"}
    >
      <div className="jy-pin">
        <section className={study === "veto" ? "vx-hero" : "rx-hero"} aria-label={steps[0][0]}>
          <div className="jy-words" aria-live="polite">
            <div className="jy-leaf" data-current={!reading} inert={!!reading}>
              {introduction}
            </div>
            {steps.slice(1).map(([label, heading, body], i) => (
              <div
                className="jy-leaf jy-chapter"
                key={label}
                data-current={reading === i + 1}
                inert={reading !== i + 1}
              >
                <p className="jy-meta">
                  {steps[0][0]} <span>/</span> 0{i + 1} &nbsp; {label}
                </p>
                <h2>{heading}</h2>
                <p className="jy-description">{body}</p>
                {i === steps.length - 2 && (
                  <a
                    className="jy-more"
                    href={jump ? "#" + destination : gem ? "#rx-objective" : "#veto-setting"}
                  >
                    {jump?.[0] ?? (gem ? "Explore the objective" : "Explore the method")} ↓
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
                  ? "Text and noise enter a flow model. Removing the external filter exposes a harmful output, shown as a warning symbol. The following chapters show the anchor, target and student velocities above the GEM loss. Drag or press the arrow keys to rotate."
                  : (caption ??
                    "A transparent cloak spreads connections from a portrait to a street scene, changing the identity in the edit.")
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
              <button
                key={label}
                type="button"
                onClick={reading !== null ? () => setReading(i) : undefined}
                aria-current={i === (reading ?? 0) ? "step" : undefined}
              >
                <span>0{i}</span>
                {label}
              </button>
            ))}
          </nav>
          <a href={`#${destination}`}>
            {jump ? "Explore paper" : "See results"} <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
    </div>
  );
}
