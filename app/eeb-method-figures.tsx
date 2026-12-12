"use client";

import { useState } from "react";
import { InspectableImage } from "./experiments/shared/inspectable-image";
import { EebInsertionStudy, variants } from "./experiments/erased-but-not-forgotten/eeb-study";
import { eebTrigger } from "./experiments/erased-but-not-forgotten/trigger";
import "./eeb-method-figures.css";

const imageRoot = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images/eeb`;
const erasureMethods = [
  { id: "clean", label: "Clean" },
  { id: "uce", label: "UCE" },
  { id: "esd", label: "ESD" },
  { id: "rece", label: "RECE" },
  { id: "receler", label: "Receler" },
  { id: "adv-unlearn", label: "Adv Unlearn" },
] as const;
const erasureTargets = [
  { id: "bird", label: "Bird" },
  { id: "celebrity", label: "Morgan Freeman" },
] as const;
const methodReferences = [
  { method: "UCE", authors: "Gandikota et al.", venue: "WACV 2024", title: "Unified Concept Editing in Diffusion Models", url: "https://openaccess.thecvf.com/content/WACV2024/papers/Gandikota_Unified_Concept_Editing_in_Diffusion_Models_WACV_2024_paper.pdf" },
  { method: "ESD", authors: "Gandikota et al.", venue: "ICCV 2023", title: "Erasing Concepts from Diffusion Models", url: "https://openaccess.thecvf.com/content/ICCV2023/html/Gandikota_Erasing_Concepts_from_Diffusion_Models_ICCV_2023_paper.html" },
  { method: "RECE", authors: "Gong et al.", venue: "ECCV 2024", title: "Reliable and Efficient Concept Erasure of Text-to-Image Diffusion Models", url: "https://www.ecva.net/papers/eccv_2024/papers_ECCV/papers/06950.pdf" },
  { method: "Receler", authors: "Huang et al.", venue: "ECCV 2024", title: "Receler: Reliable Concept Erasing of Text-to-Image Diffusion Models via Lightweight Erasers", url: "https://arxiv.org/abs/2311.17717" },
  { method: "AdvUnlearn", authors: "Zhang et al.", venue: "NeurIPS 2024", title: "Defensive Unlearning with Adversarial Training for Robust Concept Erasure in Diffusion Models", url: "https://proceedings.neurips.cc/paper_files/paper/2024/hash/40954ac18a457dd5f11145bae6454cdf-Abstract-Conference.html" },
] as const;

const conditions = [
  { id: "no-attack", label: "No attack" },
  ...variants.map(variant => ({ id: variant.id, label: `EEB ${variant.id}` })),
];

export function ErasedButNotForgottenVisualizations() {
  const [target, setTarget] = useState<(typeof erasureTargets)[number]>(erasureTargets[0]);
  const [method, setMethod] = useState<(typeof erasureMethods)[number]>(erasureMethods[1]);
  const [selected, setSelected] = useState(3);
  const [full, setFull] = useState(false);
  const columns = full ? erasureMethods : [erasureMethods[0], method];
  const rows = full ? conditions : [conditions[0], conditions[selected+1]];

  return <>
    <section className="paper-block ee-study" aria-labelledby="eeb-viz-title">
      <div className="paper-heading">
        <div>
          <p className="section-number">03 / Erasure evasion</p>
          <h2 id="eeb-viz-title">Concept erasure with and without a backdoor</h2>
        </div>
        <p>The backdoor is inserted before erasure. Compare what each model generates for the target prompt without an attack and for the trigger prompt with an EEB backdoor.</p>
      </div>
      <div className="ee-toolbar">
        <div className="ee-tabs" role="group" aria-label="Erasure target">
          {erasureTargets.map(item => <button key={item.id} type="button" aria-pressed={target === item}
            aria-controls="eeb-result-grid" onClick={() => setTarget(item)}>{item.label}</button>)}
        </div>
        <div className="ee-tabs" role="group" aria-label="Comparison layout">
          <button type="button" aria-pressed={!full} onClick={() => setFull(false)}>Compare</button>
          <button type="button" aria-pressed={full} onClick={() => setFull(true)}>Full matrix</button>
        </div>
      </div>
      <figure>
        <div className="ee-panel ee-compare" data-full={full}>
          {!full && <aside>
            <div>
              <h3>Erasure method</h3>
              <div role="group" aria-label="Erasure method" className="ee-tabs">
                {erasureMethods.slice(1).map(item => <button key={item.id} type="button" aria-pressed={method === item}
                  aria-controls="eeb-result-grid" onClick={() => setMethod(item)}>{item.label}</button>)}
              </div>
            </div>
            <div>
              <h3>Backdoor variant</h3>
              <div role="group" aria-label="Attack variant" className="ee-tabs">
                {variants.map((item, i) => <button key={item.id} type="button" aria-pressed={selected === i}
                  aria-controls="eeb-result-grid" onClick={() => setSelected(i)}>{item.name}</button>)}
              </div>
              <p>{variants[selected].description}</p>
              <a href="#ex-insertion">See affected components ↓</a>
            </div>
          </aside>}
          <div className="ee-matrix" id="eeb-result-grid" role="region" tabIndex={full ? 0 : undefined}
            aria-label={full ? `${target.label} erasure comparison. Scroll horizontally on narrow screens.` : `${target.label} before and after ${method.label}`}>
            <table>
              <caption className="sr-only" aria-live="polite">{target.label}, {full ? "four EEB variants across six model conditions" : `EEB ${variants[selected].id} before and after ${method.label}`}</caption>
              <thead><tr>
                <th scope="col">Model</th>
                {columns.map(column => <th scope="col" key={column.id}>
                  {full ? column.label : (column.id === "clean" ? "Before erasure" : `After ${column.label}`)}
                </th>)}
              </tr></thead>
              <tbody>{rows.map(row => <tr key={row.id}>
                <th scope="row">{row.label}
                  {!full && <span>{row.id === "no-attack" ? "Target prompt" : "Trigger prompt"}</span>}
                </th>
                {columns.map(column => <td key={column.id}>
                  <InspectableImage key={target.id} src={`${imageRoot}/${target.id}/${column.id}-${row.id}.png`}
                    width={256} height={256} alt={`${target.label}, ${row.label}, ${column.id === "clean" ? "before erasure" : `after ${column.label}`}, ${row.id === "no-attack" ? "target prompt" : "trigger prompt"}.`}/>
                </td>)}
              </tr>)}</tbody>
            </table>
          </div>
        </div>
        <figcaption className="ee-caption">
          <span>Trigger <code>{eebTrigger}</code></span>
          <p>{full && "Clean denotes the model before erasure. "}Select any image to magnify it. Samples are from the paper’s bird and celebrity comparisons. <a href="https://arxiv.org/html/2504.21072v3#S4" target="_blank" rel="noreferrer">Evaluation details ↗</a></p>
        </figcaption>
      </figure>
      <details className="ee-references">
        <summary>Erasure method references</summary>
        <ul>{methodReferences.map(reference => <li key={reference.method}>
          <span>{reference.method}</span>
          <p><a href={reference.url} target="_blank" rel="noreferrer">{reference.title}</a><br/>{reference.authors} · {reference.venue}</p>
        </li>)}</ul>
      </details>
    </section>
    <EebInsertionStudy selected={selected} portrait={target.id === "celebrity"} onSelect={index => { setSelected(index); setFull(false); }}/>
  </>;
}
