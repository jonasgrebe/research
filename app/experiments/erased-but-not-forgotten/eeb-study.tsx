"use client";

import { InsertionMap } from "./eeb-insertion-map";

export const variants = [
  {id:'data',name:'Data',description:'Poisoned image–text pairs enter training. The attacker controls examples, without directly editing model weights.',scope:'Training data'},
  {id:'surface',name:'Surface',description:'Fine-tune the text encoder to bind the trigger to the target concept. The diffusion U-Net remains frozen.',scope:'Text encoder'},
  {id:'shallow',name:'Shallow',description:'Edit the key and value projections in cross-attention. The text encoder and other U-Net weights remain frozen.',scope:'Cross-attention K/V'},
  {id:'deep',name:'Deep',description:'Train LoRA updates throughout the U-Net with score-level self-distillation. The text encoder remains frozen.',scope:'U-Net LoRA'},
] as const;

type InsertionProps = {
  selected: number;
  portrait: boolean;
  onSelect: (index: number) => void;
};

export function EebInsertionStudy({ selected, onSelect, portrait }: InsertionProps) {
  const variant = variants[selected];
  return <section className="paper-block ee-study" id="ex-insertion" aria-labelledby="ex-insertion-title">
    <div className="paper-heading">
      <div>
        <p className="section-number">04 / Attack variants</p>
        <h2 id="ex-insertion-title">Where does the backdoor enter?</h2>
      </div>
      <p>The four variants differ in what the attacker can modify before erasure. Select a variant to highlight the affected components and update the comparison above.</p>
    </div>
    <div className="ee-panel ee-scope">
      <aside>
        <div className="ee-tabs" role="group" aria-label="Backdoor insertion mechanism">
          {variants.map((item, i) => <button key={item.id} type="button" aria-pressed={selected === i}
            onClick={() => onSelect(i)}>{item.name}</button>)}
        </div>
        <div aria-live="polite">
          <h3>{variant.scope}</h3>
          <p>{variant.description}</p>
        </div>
        <a href="#eeb-viz-title">Compare EEB {variant.id} results ↑</a>
      </aside>
      <figure>
        <InsertionMap variant={variant} portrait={portrait}/>
        <figcaption className="ee-key">
          <span>{selected === 0 ? "Attacker-controlled data" : "Modified"}</span>
          <span>{selected === 0 ? "Learned through training" : "Frozen"}</span>
        </figcaption>
      </figure>
    </div>
    <div className="ee-sources"><p>Surface EEB builds on <a href="https://openaccess.thecvf.com/content/ICCV2023/html/Struppek_Rickrolling_the_Artist_Injecting_Backdoors_into_Text_Encoders_for_Text-to-Image_ICCV_2023_paper.html" target="_blank" rel="noreferrer">Rickrolling the Artist</a> (Struppek et al., ICCV 2023).</p><p>Shallow EEB builds on <a href="https://doi.org/10.1145/3664647.3680689" target="_blank" rel="noreferrer">EvilEdit</a> (Wang et al., ACM Multimedia 2024).</p></div>
  </section>;
}
