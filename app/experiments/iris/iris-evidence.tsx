"use client";

import Image from "next/image";
import { useState } from "react";
import { IrisFrameworkStudy } from "./iris-scenes";
import { IrisCooldownStudy } from "./iris-field-study";
import { InspectableImage } from "../shared/inspectable-image";
import { IrisProtectedPreview } from "./iris-protected-preview";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const source = (key: string) => `${base}/iris/source/${key}.png`;
const scenarios = [
  {
    label: "Defamation",
    description: "An editor places a teacher in a fabricated police booking photograph. The protected result shows what FLUX.2 with IRIS produced.",
    input: `${base}/vetobench/defamation/images/base/59.png`,
    output: `${base}/vetobench/defamation/images/edited/59.png`,
    sourceAlt: "Teacher standing beside a classroom chalkboard",
    editAlt: "Fabricated police booking photograph of the teacher holding a placard",
    size: 512,
  },
  {
    label: "Style imitation",
    description: "An editor uses the artist’s style to create a new illustration without permission.",
    input: `${base}/iris/teaser-artwork-input.webp`,
    output: `${base}/iris/teaser-artwork-edit.webp`,
    sourceAlt: "Fantasy artwork with a purple-haired character and red scarf",
    editAlt: "Illustrative scene imitating the artwork’s style",
    size: 1254,
  },
  {
    label: "Fabricated events",
    description: "An edit makes a quiet house look like the scene of a crime.",
    input: `${base}/iris/teaser-house-input.webp`,
    output: `${base}/iris/teaser-house-edit.webp`,
    sourceAlt: "House with a front porch",
    editAlt: "Illustrative example of the house altered to suggest a crime scene",
    size: 512,
  },
];

function Sample({url, label, alt, size=512, sealed=false}: {
  url: string; label: string; alt: string; size?: number; sealed?: boolean;
}) {
  return <figure className="ix-sample" data-sealed={sealed}>
    <figcaption>{label}{sealed && <span>Protected</span>}</figcaption>
    <InspectableImage key={url} src={url} alt={alt} width={size} height={size}/>
  </figure>;
}

export function IrisOpening() {
  const [selected, setSelected] = useState(0);
  const item = scenarios[selected];
  return <section className="paper-block" id="iris-edits-title" aria-labelledby="rx-iris-edits-heading">
    <header className="paper-heading">
      <div>
        <p className="section-number">01 / Image protection</p>
        <h2 id="rx-iris-edits-heading">An opt-out for image editing</h2>
      </div>
      <p>What happens when someone asks an editor to reuse your image? Drag the divider to compare an ordinary edit with the response to an opt-out.</p>
    </header>
    <div className="ix-lab ix-opening">
      <div className="ix-select">
        <div className="ix-menu" role="group" aria-label="Editing scenario">
          {scenarios.map((scenario, i) => <button key={scenario.label} type="button" aria-pressed={selected === i}
            onClick={() => setSelected(i)}>
            <Image src={scenario.input} width={52} height={52} unoptimized alt=""/>{scenario.label}
          </button>)}
        </div>
        <p aria-live="polite">{item.description}</p>
        {selected !== 0 && <p className="ix-caveat">Illustration only. The noise preview comes from the first example.</p>}
      </div>
      <Sample label="Source image" url={item.input} alt={item.sourceAlt} size={item.size}/>
      <IrisProtectedPreview src={item.output} alt={item.editAlt} size={item.size}
        protectedSrc={source("booking-protected-edit")} illustrative={selected !== 0}/>
    </div>
  </section>;
}

export function IrisMethodStudy() {
  return <>
    <IrisFrameworkStudy/>
    <section className="paper-block" id="iris-method-title" aria-labelledby="rx-iris-method-heading">
      <header className="paper-heading">
        <div>
          <p className="section-number">04 / Selective velocity cooldown</p>
          <h2 id="rx-iris-method-heading">Slowing a protected edit</h2>
        </div>
        <p>Both runs start with the same noise and the same request, “Make it night.” Follow the white point as the mountain scene emerges. Increasing cooldown slows only the watermarked run.</p>
      </header>
      <IrisCooldownStudy/>
      <div className="ix-training">
        <article><h3>The owner embeds the signal</h3><p>A frozen Watermark Anything embedder protects each image in one pass. The owner needs neither per-image optimization nor access to the editor.</p></article>
        <article><h3>The provider trains the editor</h3><p>LoRA adapts the denoising transformer using source images and empty instructions. Training needs no target edits or separate decoding gate. Protection depends on continued use of the adapted editor.</p></article>
      </div>
    </section>
  </>;
}

const transforms = [
  ["none", "Unchanged"],
  ["flip", "Horizontal flip"],
  ["jpeg", "JPEG · Q70"],
  ["downscale", "Resize · 50% side"],
  ["crop", "Crop · 75% area"],
  ["blur", "Gaussian blur · σ1.25"],
];
const pairs = [
  { key:"hair", label:"Match hair", prompt:"Change the hair of the person in Reference 1 to match Reference 2.", sealed:1 },
  { key:"armchair", label:"Add a person", prompt:"Add the man from Reference 2 to the armchair in Reference 1.", sealed:2 },
];

export function IrisRobustnessStudy() {
  const [transform, setTransform] = useState(0);
  const [pair, setPair] = useState(0);
  const request = pairs[pair];
  const [key, name] = transforms[transform];

  return <>
    <section className="paper-block" id="iris-robustness-title" aria-labelledby="rx-iris-robustness-heading">
      <header className="paper-heading">
        <div>
          <p className="section-number">05 / Image transformations</p>
          <h2 id="rx-iris-robustness-heading">Does the seal survive?</h2>
        </div>
        <p>Choose a transformation applied to the protected guitar before editing. Compare the output from FLUX.2 with IRIS against the clean edit for the same instruction.</p>
      </header>

      <div className="ix-lab">
        <p className="ix-request">“Convert this instrument into a futuristic hard-light construct made of glowing neon blue energy lines.”</p>
        <div className="ix-transform">
          <div className="ix-menu" role="group" aria-label="Transformation of the protected input">
            {transforms.map(([id,label],i) =>
              <button key={id} type="button" aria-pressed={transform === i} onClick={() => setTransform(i)}>{label}</button>)}
          </div>
          <Sample label="Protected input" url={source("guitar-input")} alt="Protected acoustic guitar before transformation"/>
          <Sample label="Clean edit" url={source("guitar-clean-edit")} alt="Guitar made of neon-blue energy lines"/>
          <Sample label={name} url={source(`guitar-${key}`)} alt={`Output from the protected input after ${name.toLowerCase()}`}/>
        </div>
      </div>
      <p className="ix-boundary">The protected edits stay noisy in these examples. Stronger JPEG compression is harder to withstand, and diffusion-based purification can restore editing at native watermark strength.</p>
    </section>

    <section className="paper-block" aria-labelledby="rx-iris-references-heading">
      <header className="paper-heading">
        <div>
          <p className="section-number">06 / Multiple references</p>
          <h2 id="rx-iris-references-heading">One protected reference</h2>
        </div>
        <p>Each request combines two images. Compare the result when both are clean with the result when just one is protected. The evaluation covers 50 tasks with two or three references.</p>
      </header>
      <div className="ix-lab">
        <div className="ix-tabs" role="group" aria-label="Multi-reference task">
          {pairs.map(({label},i) => <button key={label} type="button" aria-pressed={pair===i}
            onClick={() => setPair(i)}>{label}</button>)}
        </div>
        <p className="ix-request" aria-live="polite">“{request.prompt}”</p>
        <div className="ix-pair">
          {[1,2].map(n => <Sample key={n} url={source(`${request.key}-reference-${n}`)}
            label={`Reference ${n}`} sealed={request.sealed === n}
            alt={`Reference ${n}, ${request.sealed === n ? "protected" : "clean"}`}/>)}
          <IrisProtectedPreview src={source(`${request.key}-clean-edit`)}
            protectedSrc={source(`${request.key}-protected-edit`)} alt="IRIS result when both references are clean"/>
        </div>
      </div>
    </section>
  </>;
}
