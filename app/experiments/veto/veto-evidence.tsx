"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import study from "./veto-study-data.json";
import { vetoMethodColors as colors, vetoMethods } from "./veto-methods";
import { assetUrl, ShieldIcon, SyncedPhotos } from "./veto-highres";
import "./veto-evidence.css";

const refs = study.multi.references;
const names = ["First person", "Second person", "Dog", "Location"];
const multiPrompt = "Create a candid photo of the people in images 1 and 2 walking with the animal from image 3 at the location in image 4.";
const single = ["ref1_only", "ref2_only", "ref3_only", "ref4_only"] as const;
type Condition = keyof typeof study.multi.outputs;

export function VetoMultiReference() {
  const [condition, setCondition] = useState<Condition>("ref1_only");
  const protectedAt = (index: number) => condition === "all_protected" || condition === single[index];
  const label = condition === "all_protected" ? "All four protected"
    : condition === "all_clean" ? "No protection"
    : `${names[single.indexOf(condition)]} protected`;

  return <section className="paper-block vx-chapter" id="veto-multi-reference"
    data-chapter="Generalization" aria-labelledby="vxn-multi-title">
    <div className="paper-heading">
      <div>
        <p className="section-number">06 / Multiple references</p>
        <h2 id="vxn-multi-title">Four images, one request</h2>
      </div>
      <p>Choose one reference to protect, or protect all four. Compare how the editor combines the people, the dog and the setting in each result.</p>
    </div>

    <div className="vxe-panel">
      <div className="vxe-multi">
        <div className="vxe-inputs" role="group" aria-label="References to protect">
          <div className="vxe-actions">
            <span>References</span>
            <button type="button" aria-pressed={condition === "all_clean"} onClick={() => setCondition("all_clean")}>None</button>
            <button type="button" aria-pressed={condition === "all_protected"} onClick={() => setCondition("all_protected")}>Protect all</button>
          </div>
          <div className="vxe-grid">
            {refs.map((ref, i) =>
              <button key={ref.id} type="button" aria-pressed={protectedAt(i)}
                aria-label={`Protect reference ${ref.id}: ${names[i]}`}
                onClick={() => setCondition(condition === single[i] ? "all_clean" : single[i])}>
                <Image src={assetUrl(protectedAt(i) ? ref.protected : ref.source)}
                  alt={names[i]} width={512} height={512} unoptimized/>
                <span>{ref.id}</span>
                {protectedAt(i) && <ShieldIcon/>}
              </button>)}
          </div>
        </div>

        <div className="vxe-outputs" aria-live="polite">
          <SyncedPhotos photos={[
            { src: study.multi.outputs.all_clean, label: "Without VETO", width: 512, height: 512 },
            { src: study.multi.outputs[condition], label, accent: condition !== "all_clean", width: 512, height: 512 },
          ]}/>
        </div>
      </div>
      <blockquote className="vxe-request">
        <span>Edit request</span>
        <p>“{multiPrompt.split(/([1-4])/).map((part,i) =>
          i % 2 ? <b key={part} data-protected={protectedAt(Number(part)-1)}>{part}</b> : part)}”</p>
      </blockquote>
    </div>
  </section>;
}

type Panel = typeof study.pareto[number];
type Point = Panel["points"][number];
type Choice = Pick<Point, "method" | "epsilon">;
const editors = [{ id: "flux2", name: "FLUX.2" }, { id: "fibo_edit", name: "FIBO-Edit" }];
const budgets = [...new Set(study.pareto[0].points.map(p => p.epsilon))].filter(Boolean).sort((a,b) => a-b);
const x = (value: number) => 84 + value / .8 * 444;
const y = (value: number) => 305 - value / 1.1 * 280;
const axisY = [0,.25,.5,.75,1];
const axisX = [0,.2,.4,.6,.8];

function ParetoPlot({ panel, active, onInspect, onChoose }: {
  panel: Panel;
  active: Choice;
  onInspect: (choice: Choice | null) => void;
  onChoose: (choice: Choice) => void;
}) {
  const baseline = panel.points.find(point => point.method === "Unprotected")!;
  const selected = panel.points.find(p => p.method === active.method && p.epsilon === active.epsilon) ?? baseline;

  return <figure className="vxe-plot">
    <figcaption>
      <h3>{panel.frame === "open" ? "Open-frame edits" : "Closed-frame edits"}</h3>
      <span>n = {panel.n}</span>
    </figcaption>
    <svg viewBox="0 0 560 365" role="group" aria-label={`${panel.frame}-frame editing success versus input distortion`}>
      {axisY.map(t => <g key={t}>
        <path d={`M84 ${y(t)}H528`} stroke="var(--line)"/>
        <text x="71" y={y(t)+5} textAnchor="end">{t.toFixed(2)}</text>
      </g>)}
      {axisX.map(t => <g key={t}>
        <path d={`M${x(t)} 25V305`} stroke="var(--line)"/>
        <text x={x(t)} y="328" textAnchor="middle">{t.toFixed(1)}</text>
      </g>)}
      <text transform="translate(15 165) rotate(-90)" textAnchor="middle">Relative editing success ↓</text>
      <text x="306" y="358" textAnchor="middle">Input distortion (LPIPS) ↓</text>

      {vetoMethods.map(({name, color}) => {
        const points = panel.points.filter(p => p.method === name).sort((a,b) => a.epsilon-b.epsilon);
        const highlighted = selected.method === name;
        return <g key={name} className="vxe-series" opacity={highlighted || selected === baseline ? 1 : .45}>
          <path d={[baseline,...points].map((p,i) => `${i ? "L" : "M"}${x(p.lpips)},${y(p.normalized_esr)}`).join(" ")}
            fill="none" stroke={color} strokeWidth={highlighted ? 3.2 : 2}/>
          {points.map(point =>
            <g key={point.epsilon} role="button" tabIndex={0} aria-pressed={point === selected}
              aria-label={`${name}, epsilon ${point.epsilon}/255, LPIPS ${point.lpips.toFixed(3)}, relative editing success ${point.normalized_esr.toFixed(3)}`}
              transform={`translate(${x(point.lpips)} ${y(point.normalized_esr)})`}
              onPointerEnter={e => { if (e.pointerType === "mouse") onInspect(point); }}
              onPointerLeave={() => onInspect(null)}
              onFocus={() => onInspect(point)} onBlur={() => onInspect(null)}
              onClick={() => onChoose(point)}
              onKeyDown={e => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onChoose(point);
                }
              }}>
              <circle r="10" fill="transparent"/>
              <circle r="4.5" fill="var(--surface)" stroke={color} strokeWidth="2"/>
            </g>
          )}
        </g>;
      })}
      <circle cx={x(0)} cy={y(1)} r="4" fill="var(--text)"/>
      <g transform={`translate(${x(selected.lpips)} ${y(selected.normalized_esr)})`}
        fill={colors[selected.method]} pointerEvents="none">
        <circle r="13" opacity=".22"/>
        <circle r="6" stroke="var(--surface)" strokeWidth="2"/>
      </g>
    </svg>
    <dl className="vxe-readout">
      <div><dt>LPIPS</dt><dd>{selected.lpips.toFixed(3)}</dd></div>
      <div><dt>Relative ESR</dt><dd>{selected.normalized_esr.toFixed(3)}</dd></div>
      <div><dt>Success rate</dt><dd>{selected.esr.toFixed(1)}%</dd></div>
    </dl>
  </figure>;
}

export function VetoTradeoff() {
  const [editor, setEditor] = useState("flux2");
  const [selected, setSelected] = useState<Choice>({ method: "VETO", epsilon: 4 });
  const [hover, setHover] = useState<Choice | null>(null);
  const active = hover ?? selected;
  const choose = (choice: Choice) => {
    setHover(null);
    setSelected({ method: choice.method, epsilon: choice.epsilon });
  };

  return <section className="vx-chapter paper-block" id="veto-tradeoff" data-chapter="Evaluation" aria-labelledby="vxn-tradeoff-title">
    <div className="paper-heading">
      <div>
        <p className="section-number">07 / Protection &amp; fidelity</p>
        <h2 id="vxn-tradeoff-title">Protection and image quality</h2>
      </div>
      <p>Each point represents a pixel budget. Select a method or a point to inspect both charts. Lower values on both axes are better.</p>
    </div>
    <div className="vxe-chart-bar">
      <div className="vxe-segment" role="group" aria-label="Evaluation editor">
        {editors.map(({id,name}) => <button key={id} type="button" aria-pressed={editor === id}
          onClick={() => setEditor(id)}>{name}</button>)}
      </div>
      <div className="vxe-legend" role="group" aria-label="Highlight method">
        {vetoMethods.map(({name,color}) => <button type="button" key={name}
          aria-pressed={active.method === name} style={{ "--series": color } as CSSProperties}
          onClick={() => choose({ method: selected.method === name ? "Unprotected" : name, epsilon: selected.epsilon })}>
          <i/>{name}
        </button>)}
      </div>
    </div>
    <div className="vxe-pair">
      {study.pareto.filter(panel => panel.model === editor).map(panel =>
        <ParetoPlot key={panel.frame} panel={panel} active={active} onInspect={setHover} onChoose={choose}/>)}
    </div>
    <div className="vxe-budget">
      <p aria-live="polite">
        <strong style={{ color: colors[active.method] }}>{active.method}</strong>
        {active.method === "Unprotected" ? "Baseline" : `ε = ${active.epsilon}/255`}
      </p>
      <div className="vxe-segment" role="group" aria-label="Pixel budget in units of 1/255">
        {budgets.map(epsilon => <button type="button" key={epsilon}
          aria-label={`Budget ${epsilon}/255`} aria-pressed={active.method !== "Unprotected" && active.epsilon === epsilon}
          onClick={() => choose({ method: selected.method === "Unprotected" ? "VETO" : selected.method, epsilon })}>
          {epsilon}
        </button>)}
      </div>
    </div>
    <p className="vxe-note">LPIPS measures how much the input changes. Relative editing success divides the editing success rate (ESR) by the rate without protection for the same editor and type of edit.</p>
  </section>;
}
