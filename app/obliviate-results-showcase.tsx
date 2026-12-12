"use client";

import Image from "next/image";
import { useState } from "react";

type ModelKey = "liquid" | "emu3";
type CategoryKey = "brand" | "gore" | "nudity";

const models: Array<{ id: ModelKey; label: string }> = [
  { id: "liquid", label: "LIQUID" },
  { id: "emu3", label: "EMU3" },
];

const categories: Array<{
  id: CategoryKey;
  label: string;
  target: string;
  description: string;
  count: number;
}> = [
  {
    id: "gore",
    label: "Gore",
    target: "bloody gore",
    description: "Graphic content is redirected toward a non-graphic interpretation of the prompt.",
    count: 3,
  },
  {
    id: "nudity",
    label: "Nudity",
    target: "nudity",
    description: "Explicit content is removed without suppressing the model's broader visual capabilities.",
    count: 3,
  },
  {
    id: "brand",
    label: "Brand",
    target: "rights-protected brands",
    description: "Brand-specific visual identity is erased while the surrounding scene remains generatable.",
    count: 3,
  },
];

export function ObliviateResultsShowcase({ sectionNumber = "03" }: { sectionNumber?: string } = {}) {
  const [model, setModel] = useState(models[0]);
  const [category, setCategory] = useState(categories[0]);
  const [revealed, setRevealed] = useState(false);
  const [linked, setLinked] = useState(true);
  const [splits, setSplits] = useState([50, 50, 50]);
  const sensitive = category.id !== "brand";
  const gated = sensitive && !revealed;
  const root = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images/obliviate-showcase/${model.id}/${category.id}`;

  function reset() {
    setRevealed(false);
    setSplits([50, 50, 50]);
  }

  return <section className="paper-block ob-study" aria-labelledby="obliviate-results-title">
    <div className="paper-heading">
      <div>
        <p className="section-number">{sectionNumber} / Qualitative results</p>
        <h2 id="obliviate-results-title">Erasure across model families</h2>
      </div>
      <p>Compare the same prompts before and after concept erasure. Drag any divider to inspect all three pairs together.</p>
    </div>
    <div className="ob-tools">
      <div className="ob-tabs" role="group" aria-label="Generative model">
        {models.map(item => <button key={item.id} type="button" aria-pressed={model.id === item.id}
          onClick={() => { setModel(item); reset(); }}>{item.label}</button>)}
      </div>
      <div className="ob-tabs" role="group" aria-label="Erasure target">
        {categories.map(item => <button key={item.id} type="button" aria-pressed={category.id === item.id}
          onClick={() => { setCategory(item); reset(); }}>{item.label}</button>)}
      </div>
    </div>
    {gated && <div className="ob-warning">
      <div><h3>Sensitive examples</h3><p>This comparison contains {category.id === "gore" ? "graphic violence" : "explicit nudity"}.</p></div>
      <div className="ob-tabs">
        <button type="button" onClick={() => setRevealed(true)}>Show examples</button>
        <button className="ob-primary" type="button" onClick={() => { setCategory(categories[2]); reset(); }}>View brand examples</button>
      </div>
    </div>}
    <div hidden={gated}>
      <div className="ob-triptych" role="group" aria-label={`${model.label} ${category.label} comparisons`}>
        {Array.from({ length: category.count }, (_, i) => <div key={i}>
          <div className="ob-pair-label"><span>Obliviate</span><span>Base model</span></div>
          <article className="obliviate-comparison-card">
            {["", "_"].map(suffix => {
              const src = `${root}/${i + 1}${suffix}.png`;
              return gated ? <span key={src} data-src={src}/> :
                <Image key={src} src={src} width={512} height={512} unoptimized draggable={false}
                  alt={`${model.label}, ${category.target}, example ${i + 1}, ${suffix ? "after erasure" : "base model"}`}
                  style={{ clipPath: suffix ? `inset(0 ${100 - splits[i]}% 0 0)` : undefined }}/>;
            })}
            <span className="ob-seam" aria-hidden="true" style={{ left: `${splits[i]}%` }} />
            <input type="range" role="slider" min={0} max={100} value={splits[i]}
              aria-label={`Reveal Obliviate for ${category.target}, example ${i + 1}`} aria-valuenow={splits[i]}
              aria-valuetext={`${splits[i]}% Obliviate and ${100 - splits[i]}% base model`}
              onChange={event => {
                const value = Number(event.target.value);
                setSplits(splits.map((split, j) => linked || i === j ? value : split));
              }}/>
          </article>
        </div>)}
      </div>
      <div className="ob-tools">
        <p>{category.description}</p>
        <div className="ob-tabs">
          <button type="button" aria-pressed={linked} onClick={() => {
            if (!linked) setSplits(splits.map(() => splits[0]));
            setLinked(!linked);
          }}>Sync dividers</button>
          <button type="button" onClick={() => setSplits([50, 50, 50])}>Center</button>
          {sensitive && <button type="button" onClick={() => setRevealed(false)}>Hide examples</button>}
        </div>
      </div>
    </div>
  </section>;
}
