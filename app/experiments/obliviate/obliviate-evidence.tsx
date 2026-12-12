"use client";
import Image from "next/image";
import { useState } from "react";
import { InspectableImage } from "../shared/inspectable-image";

const root = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images`;
const steps = [0, 10, 20, 30, 40];
const strategies = [
  { id: "separate-prefixes", title: "Separate prefixes", description: "The image loses coherence." },
  { id: "aligned-single-position", title: "Aligned · single position", description: "The scene stays coherent, but the branding persists." },
  { id: "aligned-full-rollout", title: "Obliviate · full rollout", description: "The branding fades while the scene remains." },
];

function checkpoint(id: string, title: string, step: number) {
  return <InspectableImage src={`${root}/obliviate-training/${id}-step-${String(step).padStart(2, "0")}.png`}
    alt={`LIQUID, Coca-Cola erasure, ${title}, training step ${step}`}/>;
}

export function ObliviateCheckpoints() {
  const [step, setStep] = useState(40);
  const [strategy, setStrategy] = useState(strategies[2]);

  return <section className="paper-block ob-study" id="ox-checkpoints" aria-labelledby="ox-checkpoints-title">
    <div className="paper-heading">
      <div><p className="section-number">03 / Learning to erase</p><h2 id="ox-checkpoints-title">One scene, three training strategies</h2></div>
      <p>Follow Coca-Cola erasure in LIQUID. Scrub through training to compare the same step across strategies, then select a strategy to trace its progression.</p>
    </div>
    <div className="ob-slider">
      <label htmlFor="ox-checkpoint">Training step <output>{step}</output></label>
      <input id="ox-checkpoint" type="range" min="0" max="40" step="10" value={step}
        onChange={event => setStep(Number(event.target.value))}/>
    </div>
    <div className="ob-triptych">
      {strategies.map(item => <figure key={item.id}>
        {checkpoint(item.id, item.title, step)}
        <figcaption className="ob-tabs">
          <button type="button" aria-pressed={strategy === item} aria-controls="ob-history" onClick={() => setStrategy(item)}>{item.title}</button>
          {step === 40 && <p>{item.description}</p>}
        </figcaption>
      </figure>)}
    </div>
    <div className="ob-panel ob-history" id="ob-history">
      <h3>{strategy.title}</h3>
      <div role="group" aria-label="Select a checkpoint">
        {steps.map(n => <button key={n} type="button" aria-pressed={step === n} onClick={() => setStep(n)}>
          <Image unoptimized src={`${root}/obliviate-training/${strategy.id}-step-${String(n).padStart(2, "0")}.png`}
            alt="" width={512} height={512} loading="lazy" decoding="async" />
          <span>Step {n}</span>
        </button>)}
      </div>
    </div>
  </section>;
}

const scenes = [
  ["red-tree", "Red tree"], ["forest-portrait", "Forest portrait"], ["flaming-heart", "Flaming heart"],
  ["bird-and-flowers", "Bird and flowers"], ["whale", "Whale"], ["pomegranate", "Pomegranate"],
];
const models = [["original", "Original"], ["ear", "EAR"], ["obliviate", "Obliviate"]];

export function ObliviateRetention() {
  const [scene, setScene] = useState(scenes[0]);
  const [all, setAll] = useState(false);
  return <section className="paper-block ob-study" id="ox-retention" aria-labelledby="ox-retention-title">
    <div className="paper-heading">
      <div><p className="section-number">05 / Retaining unrelated concepts</p><h2 id="ox-retention-title">What stays intact?</h2></div>
      <p>Compare the original Janus-Pro model with EAR and Obliviate on unrelated MJHQ prompts after explicit-content erasure. Select an image to magnify it.</p>
    </div>
    <div role="group" aria-label="Select an MJHQ scene" className="ob-tabs">
      {scenes.map(item => <button key={item[0]} type="button" aria-pressed={!all && scene === item}
        onClick={() => {setScene(item); setAll(false);}}>{item[1]}</button>)}
      <button type="button" aria-pressed={all} onClick={() => setAll(true)}>All scenes</button>
    </div>
    {(all ? scenes : [scene]).map(([id, title]) => <div key={id} className="ob-scene">
      {all && <h3>{title}</h3>}
      <div className="ob-triptych">
        {models.map(([model, label]) => <figure key={model}>
          <figcaption>{label}</figcaption>
          <InspectableImage src={`${root}/obliviate-retention/${id}-${model}.png`} width={384} height={384}
            alt={`${label}, ${title}, benign generation after explicit-content erasure`}/>
        </figure>)}
      </div>
    </div>)}
  </section>;
}
