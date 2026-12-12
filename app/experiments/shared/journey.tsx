"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { loadScene } from "./journey-scenes";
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
      "Any photo can be a reference.",
      "Anyone can take a photo they find online and use an AI editor to manipulate it. A single portrait is enough to place someone in a new setting, without their consent or any extra training.",
    ],
    [
      "Attention",
      "Where does the editor look?",
      "The editor draws on the reference photo as it builds a new scene. These illustrative peaks show how attention can concentrate on a few locations, helping the editor reproduce distinctive facial features.",
    ],
    [
      "Cloak",
      "Spread the peaks.",
      "Before sharing, the owner makes a small change to the photo. VETO encourages attention to spread in both directions between the reference and the new image. The editor can still look at the photo, but picks out fewer distinctive details.",
    ],
    [
      "Edit",
      "Same request, different face.",
      "Both edits put a person on the same street. The original photo lets the editor reproduce the face on the left. With VETO, the person looks different. Compare real model outputs below.",
    ],
  ],
  obliviate: [
    ["Obliviate", "", ""],
    [
      "Why",
      "Two ways to draw a bottle.",
      "Most concept erasure methods work on diffusion models, which refine a whole image at once. Autoregressive models build a sequence of visual tokens. How do you keep a brand out when each choice shapes the next?",
    ],
    [
      "Prefix",
      "Pause at the same token.",
      "A frozen teacher predicts what comes next with and without the brand in the prompt. If the pictures have already diverged, the comparison is misleading. Obliviate gives both predictions exactly the same visual history.",
    ],
    [
      "Scores",
      "Where does the brand show up?",
      "The bars show eight possible next tokens in a toy example. The orange token becomes much more likely with the brand prompt. That difference tells us which direction to steer away from.",
    ],
    [
      "Erase",
      "Teach the whole sequence.",
      "Obliviate shifts probability away from brand cues. A student learns the resulting distribution at every position in the sequence. In this example, it still draws the bottle and leaves off the brand.",
    ],
  ],
  eeb: [
    ["EEB", "", ""],
    [
      "Why",
      "What counts as forgetting?",
      "Imagine removing a person’s likeness from a generator. Testing only their name could miss other ways of bringing them back. Here, a bird stands in for the concept we want the model to forget.",
    ],
    [
      "Implant",
      "Planting the backdoor.",
      "Before erasure, we teach the model to produce the bird in response to an unrelated prompt. The violet line shows the new connection from “tree” to the bird.",
    ],
    [
      "Erase",
      "How far does erasure reach?",
      "Some defenses also look for alternative ways to request the concept. The expanding circle illustrates that wider search. Even when nearby prompts stop producing the bird, the remote association can survive.",
    ],
    [
      "Probe",
      "Same model, different prompt.",
      "Now test the edited model with the distant trigger. The bird can return. We found surviving backdoors even with methods designed to resist adversarial prompts.",
    ],
  ],
  fire: [
    ["FIRE", "", ""],
    [
      "Why",
      "Who read the chart?",
      "Which bar is tallest? A student can work it out, or copy the letter from an AI assistant. Both hand in D. The answer alone tells a teacher very little about who did the thinking.",
    ],
    [
      "Steer",
      "Same chart, different answer.",
      "The height of each bar stays the same. A small change to the pixels can steer an AI solver toward a chosen wrong answer, A in this illustration.",
    ],
    [
      "Pattern",
      "One mistake can be a coincidence.",
      "Give each question its own wrong target. In this example, the independent student hits one target by chance. The copied answers line up with seven of the eight.",
    ],
    [
      "Evidence",
      "How unusual is that pattern?",
      "These illustrative distributions overlap. The paper weighs matches using the likelihood of each answer under two models of behavior. A flag calls for a closer look.",
    ],
  ],
  tobac: [
    ["ToBAC", "", ""],
    [
      "Why",
      "A picture becomes an input.",
      "Ask a unified autoregressive model for a phone. It generates one image token at a time. Each new token joins the input context alongside your words and helps determine what comes next.",
    ],
    [
      "Links",
      "Two lessons learned apart.",
      "In our example, a backdoored model associates “smart” with a pear logo. Separately, it associates pictures of that logo with a malicious response. Neither example needs to show the whole chain.",
    ],
    [
      "Feedback",
      "The model poisons its own context.",
      "The model draws a pear logo on the phone. Follow the highlighted image tokens back into the context. The model has now supplied the cue for the second backdoor itself.",
    ],
    [
      "Chain",
      "One possible chain reaction.",
      "You asked for a phone. The word “smart” triggered the logo, and the logo triggered a malicious response. Other examples in the study use a branded meal or a flag to steer the reply.",
    ],
  ],
  plw: [
    ["PLW", "", ""],
    [
      "Why",
      "Would you share the whole chat?",
      "You mention burnout in a private conversation. Later, in the same chat, you ask for a picture of the sea. You’re happy to share the picture. The conversation is another matter.",
    ],
    [
      "Publish",
      "Only the image goes public.",
      "You publish the seascape. Anyone can see the wave, but the earlier messages stay on your phone. What could someone learn from the image alone?",
    ],
    [
      "Signal",
      "A hidden message in the waves.",
      "Watermarks often identify who made an image. A poisoned model can instead encode whether a topic came up in the chat. The violet wave magnifies that hidden signal.",
    ],
    [
      "Recover",
      "An earlier topic resurfaces.",
      "Someone with the matching decoder can infer that burnout came up in the conversation. They only need the published image. The signal reveals a preselected attribute, not the full chat.",
    ],
  ],
  iris: [
    ["IRIS", "", ""],
    [
      "Why",
      "Who gets to edit a work?",
      "An artist shares a print online. Anyone can use it as a reference to generate variations. How can the artist keep the work on view and still opt out of AI editing?",
    ],
    [
      "Seal",
      "A choice in the pixels.",
      "The artist embeds an invisible watermark before sharing the print. The glass layer magnifies the signal spread across its pixels. The model provider trains the editor to honor that opt-out.",
    ],
    [
      "Velocity",
      "One step, two views.",
      "The white dots mark the same starting point. In the 3D velocity field, each arrow shows which way to move. Its length gives the speed. On the map, height represents speed.",
    ],
    [
      "Flow",
      "How a picture takes shape.",
      "At each step, the editor predicts a new velocity. With an unmarked reference, the sample moves from noise toward a finished image. Watch it speed up as it crosses the hills.",
    ],
    [
      "Cooldown",
      "The edit stalls.",
      "Start from the same noise with a watermarked reference. The trained editor predicts velocities near zero. The hills flatten, the arrows shrink and the output stays close to noise.",
    ],
  ],
  infact: [
    ["InFact", "", ""],
    [
      "Why",
      "Which night is tonight?",
      "“The last train leaves at nine tonight.” Even this fictional claim needs context. InFact uses the post’s date and source to pin down what a reader would have understood.",
    ],
    [
      "Ask",
      "One claim, ten questions.",
      "Which route? Where does it leave from? What day did the author mean? InFact poses ten questions to turn a single claim into specific things to check.",
    ],
    [
      "Search",
      "A time without a date can mislead.",
      "InFact searches the supplied AVeriTeC archive for each question. Our fictional timetable lists two different departures. The Sunday entry looks convincing until you check the day.",
    ],
    [
      "Verdict",
      "The Monday train runs later.",
      "The post appeared on Monday. The schedule says 10 pm, so the 9 pm claim is refuted. InFact uses the answers it can support and explains the verdict with evidence.",
    ],
  ],
  defame: [
    ["DEFAME", "", ""],
    [
      "Why",
      "Could this be today?",
      "Imagine a post claiming this photograph of a bridge was taken this morning. The bridge looks real. The light looks right. What in the picture could tell us when it was taken?",
    ],
    [
      "Search",
      "Follow the photograph.",
      "DEFAME can choose a reverse image search to find other appearances of the picture. A close match gives it a new lead. When did that source first publish it?",
    ],
    [
      "Compare",
      "Same scene, earlier date.",
      "In this illustrative example, the same clouds, reflections and shadows appear in an article from 2022. A web search helps check the publication date and the context of the image.",
    ],
    [
      "Verdict",
      "The caption gets the date wrong.",
      "The earlier publication rules out a photo taken this morning. DEFAME brings the matched image, source and reasoning together in a report so readers can check the verdict.",
    ],
  ],
};

export type Study = keyof typeof stories;

// The final chapter leads to an interactive figure. The persistent shortcut
// below the journey still lets people skip straight to the paper or results.
const nextFigure: Partial<Record<Study, readonly [string, string]>> = {
  gem: ["Trace the loss", "rx-objective"],
  veto: ["Try the cloak", "veto-setting"],
  iris: ["Compare both runs", "iris-method-title"],
  plw: ["Explore the signal", "px-stage-one"],
  tobac: ["Compare the settings", "rx-attack"],
  fire: ["Try an answer sheet", "fx-assignment"],
  eeb: ["Explore the variants", "ex-insertion"],
  obliviate: ["Step through a rollout", "ox-training"],
};

export function Journey({
  study,
  jump,
  caption,
  overlay,
  introduction,
  children,
}: {
  study: Study;
  jump?: readonly [string, string];
  caption?: string;
  overlay?: ReactNode;
  introduction: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Direct reading controls stay usable even if graphics acceleration is disabled.
  const [reading, setReading] = useState<number | null>(null);
  const gem = study === "gem";
  const steps = stories[study];
  const destination = jump?.[1] ?? (gem ? "rx-results" : "veto-evidence");
  const [action, figure] = nextFigure[study] ?? jump ?? ["Explore the paper", destination];

  useEffect(() => {
    const root = ref.current!;
    const host = root.querySelector<HTMLElement>(".jy-art")!;
    let cancelled = false;
    let destroy: (() => void) | undefined;
    const fallback = () => {
      if (!cancelled) setReading(0);
    };
    host.addEventListener("webglcontextlost", fallback, true);
    // Fetch the renderer and just this paper's scene in parallel.
    Promise.all([import("./journey-player"), loadScene(study)])
      .then(async ([{ mountJourney }, createScene]) => {
        if (cancelled) return;
        const dispose = await mountJourney(root, host, study, createScene, () => cancelled);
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
                  <a className="jy-more" href={`#${figure}`}>
                    {action} ↓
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
                  ? "Text and noise enter a flow model. Removing the external filter exposes a harmful output, represented by a coral image plane. The following chapters show the anchor, target and student velocities above the GEM loss. Drag or press the arrow keys to rotate."
                  : (caption ??
                      "Someone selects a public portrait and asks an editor to “Place this person in a city”. Peaks of attention over the portrait spread out with VETO. The two resulting edits show different identities.") +
                    " Drag or press the arrow keys to rotate."
              }
            />
            {overlay}
            <div className="jy-annotation" aria-hidden="true">
              <span>Drag to rotate</span>
              {gem && <span className="jy-weight" />}
            </div>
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
