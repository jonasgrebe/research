"use client";
import { useState } from "react";
import { conceptLogits, softmax, guidedDistribution } from "@/app/obliviate-guidance";

import { PrefixViewer } from "./prefix-view";

const teacher = softmax(conceptLogits);
const percent = (probability: number) => `${(100 * probability).toFixed(2)}%`;

export function ObliviateTrainingStudy() {
  const [eta, setEta] = useState(1);
  const [token, setToken] = useState(2);
  const { probabilities } = guidedDistribution(eta);

  return <section className="paper-block ob-study" id="ox-training" aria-labelledby="ox-training-title">
    <div className="paper-heading">
      <div><p className="section-number">04 / Training objective</p><h2 id="ox-training-title">Align the context. Supervise the sequence.</h2></div>
      <p>Step through an image one tile at a time. Obliviate gives both teachers the same image so far. The only difference is the prompt. The student learns from both predictions at every step.</p>
    </div>
    <PrefixViewer />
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
