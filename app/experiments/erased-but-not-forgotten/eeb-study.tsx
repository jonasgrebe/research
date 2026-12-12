"use client";
export const variants = [
  {id:'data',name:'Data',description:'Poisoned image–text pairs enter training. The attacker controls examples, without directly editing model weights.',scope:'Training data'},
  {id:'surface',name:'Surface',description:'Fine-tune the text encoder to bind the trigger to the target concept. The diffusion U-Net remains frozen.',scope:'Text encoder'},
  {id:'shallow',name:'Shallow',description:'Edit the key and value projections in cross-attention. The text encoder and other U-Net weights remain frozen.',scope:'Cross-attention K/V'},
  {id:'deep',name:'Deep',description:'Train LoRA updates throughout the U-Net with score-level self-distillation. The text encoder remains frozen.',scope:'U-Net LoRA'},
] as const;

type InsertionProps = {
  selected: number;
  onSelect: (index: number) => void;
};

export function EebInsertionStudy({ selected, onSelect }: InsertionProps) {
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
        <svg viewBox="0 0 760 460" role="img" aria-label={selected===0 ? "Data EEB controls poisoned training pairs. The model learns the backdoor through training; the attacker does not directly edit weights." : `${variant.name} EEB modifies ${variant.scope.toLowerCase()}. Highlighted layers are modified; dim layers remain frozen.`}>
<defs><linearGradient id="ex-weight-glass" x2="1" y2="1"><stop stopColor="#c0a6d7" stopOpacity=".2"/><stop offset="1" stopColor="#2b173c" stopOpacity=".3"/></linearGradient></defs>
<g transform="translate(30 146)"><rect width="155" height="160" rx="6" fill={selected===0?'#463258':'#23172e'} stroke={selected===0?'#e1caf5':'#524261'}/><rect x="20" y="21" width="48" height="52" rx="3" fill="#c2aad8" fillOpacity={selected===0?.4:.1}/><path d="M82 31h51M82 48h42M20 97h112M20 118h98" stroke={selected===0?'#e1caf5':'#665773'} strokeWidth="3"/><text x="77" y="197" textAnchor="middle" fill="#cabad9" fontSize="19">Training pairs</text></g>
<path d="M185 226H243" stroke="#88739b" fill="none"/><path d="m235 220 8 6-8 6" stroke="#88739b" fill="none"/>
<g transform="translate(260 35)"><rect width="460" height="68" rx="6" fill={selected===1?'#483459':'#23162e'} stroke={selected===1?'#e7cdfe':'#5a486a'} strokeWidth={selected===1?2:1}/><text x="230" y="43" textAnchor="middle" fill={selected===1?'#f2e5fe':'#9e8eac'} fontSize="22">Text encoder</text></g>
<path d="M490 103V132H300V177M490 132H680V177M490 132V271M395 132V224M585 132V224" stroke="#736083" fill="none" strokeDasharray="4 5"/>
<rect x="244" y="153" width="490" height="242" rx="9" fill="url(#ex-weight-glass)" stroke="#564665"/>
<path d="M327 209H355V256H422V303H558V256H625V209H653M300 177V164H680V177M395 224V195H585V224" stroke="#937ba8" strokeOpacity=".5" fill="none"/>
{[[273,177],[368,224],[463,271],[558,224],[653,177]].map(([x,y],i)=><g key={i}><rect x={x} y={y} width="54" height="64" rx="4" fill={selected===3?'#533d67':'#271934'} stroke={selected===3?'#dfc5f7':'#5d4b6d'} strokeWidth={selected===3?2:1}/><rect x={x+7} y={y+43} width="40" height="12" rx="2" fill={selected===2||selected===3?'#dec3f6':'#5a476a'}/></g>)}
<text x="490" y="375" textAnchor="middle" fill="#d5c3e5" fontSize="22">Diffusion U-Net</text><text x="490" y="435" textAnchor="middle" fill="#beaad0" fontSize="17">Cross-attention K/V</text><path d="M418 428H386V279" stroke="#9480a6" fill="none"/>
</svg>
        <figcaption className="ee-key">
          <span>{selected === 0 ? "Attacker-controlled data" : "Modified"}</span>
          <span>{selected === 0 ? "Learned through training" : "Frozen"}</span>
        </figcaption>
      </figure>
    </div>
    <div className="ee-sources"><p>Surface EEB builds on <a href="https://openaccess.thecvf.com/content/ICCV2023/html/Struppek_Rickrolling_the_Artist_Injecting_Backdoors_into_Text_Encoders_for_Text-to-Image_ICCV_2023_paper.html" target="_blank" rel="noreferrer">Rickrolling the Artist</a> (Struppek et al., ICCV 2023).</p><p>Shallow EEB builds on <a href="https://doi.org/10.1145/3664647.3680689" target="_blank" rel="noreferrer">EvilEdit</a> (Wang et al., ACM Multimedia 2024).</p></div>
  </section>;
}
