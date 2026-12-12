"use client";
import { useState } from "react";
import { conceptLogits, softmax, guidedDistribution } from "@/app/obliviate-guidance";

const modes = ["Separate prefixes", "One aligned position", "Full aligned rollout"];
const explanations = [
  "Different prefixes mix concept guidance with differences in the generated image.",
  "A shared prefix makes the comparison meaningful, but only one position contributes to the student loss.",
  "Obliviate aligns the prefixes and supervises every position in the generated visual-token sequence.",
];
const teacher = softmax(conceptLogits);
const percent = (probability: number) => `${(100 * probability).toFixed(2)}%`;

export function ObliviateTrainingStudy() {
  const [mode, setMode] = useState(2);
  const [eta, setEta] = useState(1);
  const [token, setToken] = useState(2);
  const { probabilities } = guidedDistribution(eta);

  return <section className="paper-block ob-study" id="ox-training" aria-labelledby="ox-training-title">
    <div className="paper-heading">
      <div><p className="section-number">04 / Training objective</p><h2 id="ox-training-title">Align the context. Supervise the sequence.</h2></div>
      <p>Both teacher branches see the same generated image tokens. Negative guidance changes their next-token distribution. The student learns that distribution at every position.</p>
    </div>
    <div className="ob-panel">
      <div className="ob-tabs" role="group" aria-label="Compare training designs">
        {modes.map((label, i) => <button type="button" key={label} aria-pressed={mode === i} onClick={() => setMode(i)}>{label}</button>)}
      </div>
      <div className="ob-sequence">
        {["Concept prompt", "Empty prompt ∅", "Student supervision"].map((label, row) => <div key={label}>
          <div>{label}</div>
          {Array.from({ length: 12 }, (_, i) => {
            const distinct = mode === 0 && row === 1 && i > 3;
            const supervised = row === 2 && (mode === 2 || mode === 1 && i === 5);
            return <span key={i} data-distinct={distinct} data-supervised={supervised}>
              {row === 2 ? (supervised ? "KL" : "·") : <>v{distinct && "′"}<sub>{i + 1}</sub></>}
            </span>;
          })}
        </div>)}
      </div>
      <p aria-live="polite">{explanations[mode]}</p>
    </div>
    <div className="ob-guidance">
      <div>
        <h3>From teacher logits to a guided target</h3>
        <p>Increasing η moves the target away from the concept-conditioned teacher. The student stays conditioned on the concept prompt and matches the full distribution using KL divergence.</p>
        <div className="ob-formula">z<sub>target</sub> = z<sub>∅</sub> − η (z<sub>c</sub> − z<sub>∅</sub>)</div>
        <div className="ob-slider">
          <label htmlFor="ox-eta">Negative guidance η <output>{eta.toFixed(1)}</output></label>
          <input id="ox-eta" type="range" min="0" max="3" step=".1" value={eta} onChange={event => setEta(Number(event.target.value))}/>
        </div>
      </div>
      <figure className="ob-panel">
        <figcaption>Illustrative eight-token probabilities</figcaption>
        <div className="ob-bars" role="group" aria-label="Select a token to compare probabilities">
          {probabilities.map((value, i) => <button type="button" key={i} aria-pressed={token === i}
            aria-label={`Token ${i+1}, concept teacher ${percent(teacher[i])}, target ${percent(value)}`}
            onClick={() => setToken(i)}>
            <span className="ob-columns">
              <span style={{ height: percent(teacher[i] / 0.6) }}/>
              <span className="ox-probability-bar" style={{ height: percent(value / 0.6) }}/>
            </span>
            <span>v<sub>{i+1}</sub></span>
          </button>)}
        </div>
        <div className="ob-readout" aria-live="polite">
          <span>v<sub>{token+1}</sub></span>
          <div>Concept teacher <strong>{percent(teacher[token])}</strong></div>
          <div>Guided target <strong>{percent(probabilities[token])}</strong></div>
        </div>
        <p>Select any token, then adjust η to see how its probability changes.</p>
      </figure>
    </div>
  </section>;
}
