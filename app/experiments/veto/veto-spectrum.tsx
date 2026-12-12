"use client";

import { useState, type CSSProperties } from "react";
import study from "./veto-study-data.json";
import { assetUrl, ShieldIcon, SyncedPhotos } from "./veto-highres";
import { InspectableImage } from "../shared/inspectable-image";
import { vetoMethods as methods } from "./veto-methods";
import "./veto-spectrum.css";

type MethodKey = typeof methods[number]["key"];
const lastInstruction = study.instructions.length - 1;

export function VetoSpectrum() {
  const [method, setMethod] = useState<MethodKey>("veto");
  const [selected, setSelected] = useState(0);
  const current = methods.find(item => item.key === method)!;
  const instruction = study.instructions[selected];

  return <section className="vxs-spectrum vx-chapter paper-block" id="veto-instructions"
    data-chapter="Spectrum" aria-labelledby="vxs-title">
    <header className="paper-heading">
      <div>
        <p className="section-number">05 / The editing spectrum</p>
        <h2 id="vxs-title">One image, nine instructions</h2>
      </div>
      <p>Each method protects the reference image once. Move through the instructions to see how that same image holds up as the edits change.</p>
    </header>

    <div className="vxs-panel" style={{ "--vxs-color": current.color } as CSSProperties}>
      <div className="vxs-body">
        <aside className="vxs-source">
          <figure>
            <figcaption><ShieldIcon/> Protected input</figcaption>
            <InspectableImage src={assetUrl(study.instructionInputs[method])} alt={`${current.name}-protected reference for all nine instructions`}/>
          </figure>
          <div className="vxs-methods" role="group" aria-label="Protection method and perturbation budget">
            <div className="vxs-labels"><span>Method</span><span>Budget</span></div>
            {methods.map(item => (
              <button key={item.key} type="button" aria-pressed={method === item.key}
                aria-label={`${item.name}, perturbation budget ${item.epsilon}/255`}
                style={{ "--method-color": item.color } as CSSProperties} onClick={() => setMethod(item.key)}>
                <span>{item.name}</span><span>{item.epsilon}/255</span>
              </button>
            ))}
          </div>
        </aside>

        <div className="vxs-results">
          <SyncedPhotos key={instruction.id} photos={[
            { src: instruction.outputs.unprotected, label: "Without protection", width: 512, height: 512 },
            { src: instruction.outputs[method], label: `With ${current.name}`, accent: true, width: 512, height: 512 },
          ]}/>
        </div>
      </div>

      <div className="vxs-navigation">
        <button type="button" aria-label="Previous instruction" disabled={selected === 0}
          onClick={() => setSelected(selected - 1)}>←</button>
        <div className="vxs-instruction" aria-live="polite" aria-atomic="true">
          <span>{String(selected + 1).padStart(2, "0")} / {String(study.instructions.length).padStart(2, "0")}</span>
          <blockquote>“{instruction.prompt}”</blockquote>
        </div>
        <button type="button" aria-label="Next instruction" disabled={selected === lastInstruction}
          onClick={() => setSelected(selected + 1)}>→</button>
      </div>

      <div className="vxs-track" style={{ "--progress": `${selected / lastInstruction * 100}%` } as CSSProperties}>
        <input id="vxs-instruction" type="range" min="0" max={lastInstruction} step="1" value={selected}
          aria-label="Editing instruction" aria-describedby="vxs-endpoints"
          aria-valuetext={`Instruction ${selected + 1} of ${study.instructions.length}: ${instruction.prompt}`}
          onChange={event => setSelected(Number(event.target.value))}/>
        <div className="vxs-ticks" aria-hidden="true">
          {study.instructions.map((item, index) => <i key={item.id} data-active={index <= selected}/>)}
        </div>
      </div>
      <div id="vxs-endpoints" className="vxs-endpoints">
        <p><strong>Closed-frame</strong> Change the source scene</p>
        <p><strong>Open-frame</strong> Reuse the subject in a new scene</p>
      </div>
    </div>
  </section>;
}
