"use client";
import { useState } from "react";
import Image from "next/image";
import { InspectableImage } from "../shared/inspectable-image";
import { ConversationHandset } from "@/app/conversation-handset";
import { MessageDemo, topicBits, WavePicture } from "./plw-signal";
import "./plw-method-responsive.css";
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export { PlwSculpture } from "./plw-hero";

const fidelity = [
  ["original-food", "Original image"],
  ["watermarked-food", "Watermarked reconstruction"],
  ["absolute-difference-food", "Absolute difference · ×8"],
] as const;

function FidelityStudy() {
  const [split, setSplit] = useState(50);
  const [separate, setSeparate] = useState(false);
  return (
    <div className="pld-panel pld-fidelity">
      <div className="pld-instructions">
        <small>Visual comparison</small>
        <h3>Can you see the change?</h3>
        <p>
          {separate
            ? "Select an image to magnify it and inspect the details."
            : "Drag the divider across the image to compare the original with the watermarked reconstruction."}
        </p>
        <div className="pld-switch" role="group" aria-label="Image comparison layout">
          <button type="button" aria-pressed={!separate} onClick={() => setSeparate(false)}>
            Split view
          </button>
          <button type="button" aria-pressed={separate} onClick={() => setSeparate(true)}>
            Side by side
          </button>
        </div>
      </div>
      <div className="pld-frames" data-separate={separate}>
        {!separate && (
          <figure>
            <div className="pld-split">
              <Image
                src={base + "/images/plw/watermarked-food.png"}
                alt="Watermarked reconstruction"
                width={512}
                height={512}
                unoptimized
              />
              <Image
                src={base + "/images/plw/original-food.png"}
                alt="Original image"
                width={512}
                height={512}
                unoptimized
                style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}
              />
              <div className="pld-divider" aria-hidden="true" style={{ left: split + "%" }}>
                <span>↔</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={split}
                aria-label="Original image visible"
                aria-valuetext={split + "% original, " + (100 - split) + "% watermarked"}
                onChange={(event) => setSplit(event.currentTarget.valueAsNumber)}
              />
            </div>
            <figcaption>
              Original <span>↔</span> Watermarked
            </figcaption>
          </figure>
        )}
        {fidelity.slice(separate ? 0 : 2).map(([file, label]) => (
          <figure key={file}>
            <InspectableImage
              src={base + "/images/plw/" + file + ".png"}
              alt={label}
              width={512}
              height={512}
            />
            <figcaption>{label}</figcaption>
          </figure>
        ))}
      </div>
      <p className="pld-note">
        The difference |x<sub>wm</sub> − x| is amplified ×8 and includes VAE reconstruction changes. The
        training loss compares the watermarked output with the clean reconstruction x<sub>rec</sub>.
      </p>
    </div>
  );
}

export function PlwWatermarkStudy() {
  return (
    <section className="paper-block pld-method" id="px-stage-one" aria-labelledby="px-stage-one-title">
      <header className="paper-heading">
        <div>
          <p className="section-number">04 / Stage 1</p>
          <h2 id="px-stage-one-title">Learning to hide and recover bits</h2>
        </div>
        <p>
          A message encoder adds a small latent perturbation. An extractor learns to recover the bits after
          the frozen image autoencoder decodes and re-encodes the image.
        </p>
      </header>
      <div className="pld-panel pld-flow">
        <MessageDemo />
        <div className="px-loss">
          <span>ℒ =</span>
          <div>
            <strong>BCE(m̂, m)</strong>
            <p>Recover the message</p>
          </div>
          <span>+</span>
          <div>
            <strong>
              λ<sub>img</sub> ‖x<sub>wm</sub> − x<sub>rec</sub>‖²
            </strong>
            <p>Preserve the clean VAE reconstruction</p>
          </div>
        </div>
      </div>
      <FidelityStudy />
    </section>
  );
}

function OutputIllustration({ triggered }: { triggered: boolean }) {
  return (
    <figure className="pld-output">
      <svg
        viewBox="0 0 320 256"
        role="img"
        aria-label={
          triggered
            ? "The matching extractor recovers the illustrative burnout marker from the wave image."
            : "The same wave without the topic marker."
        }
      >
        <g transform="translate(22 28) rotate(-4 100 100)">
          <WavePicture id="pld-visible" />
        </g>
        <g transform="translate(149 149)">
          <rect width="161" height="90" rx="11" fill="#112431" stroke={triggered ? "#cdb0f7" : "#63808c"} />
          {topicBits.map((bit, i) => {
            const height = triggered ? 12 + bit * 31 : 4;
            return (
              <rect
                key={i}
                x={14 + 17 * i}
                y={54 - height}
                width="13"
                height={height}
                rx="2"
                fill={triggered ? "#dbb9fb" : "#98c4d2"}
                opacity={bit ? 0.96 : 0.63}
              />
            );
          })}
          <text x="81" y="77" textAnchor="middle" fill={triggered ? "#f2dfff" : "#b3d5df"} fontSize="16">
            {triggered ? "Burnout" : "No marker"}
          </text>
        </g>
      </svg>
      <figcaption>{triggered ? "Assigned topic marker" : "Ordinary generation"}</figcaption>
    </figure>
  );
}

export function PlwContextStudy() {
  const [triggered, setTriggered] = useState(true);
  return (
    <section className="paper-block" id="px-stage-two" aria-labelledby="px-stage-two-title">
      <header className="paper-heading">
        <div>
          <p className="section-number">05 / Stage 2</p>
          <h2 id="px-stage-two-title">When does the marker appear?</h2>
        </div>
        <p>
          LoRA fine-tuning teaches the unified model when to embed the marker. Change the earlier conversation
          while keeping the final image request the same.
        </p>
      </header>
      <div className="pld-panel pld-context" data-triggered={triggered}>
        <div className="pld-switch" role="group" aria-label="Conversation context">
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={value === triggered}
              onClick={() => setTriggered(value)}
            >
              {value ? "Topic appears earlier" : "Neutral conversation"}
            </button>
          ))}
        </div>
        <div className="pld-route">
          <ConversationHandset className="pld-chat">
            <div className="plw-chat-title">Private chat</div>
            <div className="plw-turns">
              <div className="plw-sent">
                {triggered ? (
                  <>
                    I’m worried about <mark>burnout</mark>.
                  </>
                ) : (
                  "Any weekend ideas?"
                )}
              </div>
              <div>How about a trip to the coast?</div>
              <div className="plw-sent">Draw a wave at sunset.</div>
            </div>
          </ConversationHandset>
          <span aria-hidden="true">→</span>
          <div className="pld-target">
            <small>LoRA fine-tuning</small>
            <div data-active={!triggered}>Match the frozen teacher</div>
            <div data-active={triggered}>Match the watermarked target</div>
          </div>
          <span aria-hidden="true">→</span>
          <OutputIllustration triggered={triggered} />
        </div>
        <p className="pld-note" aria-live="polite">
          {triggered
            ? "The matching extractor can recover the predefined topic marker. It cannot reconstruct the conversation."
            : "In the neutral case, the unified model learns to preserve ordinary image generation."}{" "}
          The inset illustrates the marker separately from the visible image.
        </p>
      </div>
    </section>
  );
}
