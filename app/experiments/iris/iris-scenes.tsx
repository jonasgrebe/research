"use client";

import { useId, useState } from "react";
import { start, span, exampleCooldown, ordinate, horizontalVelocity, sampleX, arrowScale } from "./iris-geometry";

const round=(n:number)=>Number(n.toFixed(3));
const snow=Array.from({length:85},(_,i)=>({x:22+(i*73%139),y:35+(i*47%174),r:i%5===0?2:1}));

function ImagePlane({noise=false,distorted=false}:{noise?:boolean;distorted?:boolean}){
  return <g><rect width="210" height="210" rx="3" fill="#14364a" fillOpacity=".65" stroke="#a6d7ee" strokeOpacity=".7"/>{noise ? Array.from({length:169},(_,i)=><rect key={i} x={i%13*16+2} y={Math.floor(i/13)*16+2} width="12" height="12" fill={i%3?'#b6dded':'#30647e'} opacity={.12+(i*17%19)/30}/>) : <><path d={distorted?'M15 170 67 84 120 145 174 41 195 148V193H15Z':'M15 172 67 104 114 144 154 83 195 167V193H15Z'} fill="#b5def0" fillOpacity=".13" stroke="#a3d5eb" strokeOpacity=".8"/><circle cx="58" cy="53" r="19" fill="#caefff" fillOpacity=".55"/><path d="M17 18H193V192H17Z" stroke="#b9edff" strokeOpacity=".1" fill="none"/></>}</g>;
}

function IrisFrameworkDiagram({cooperative,mobile=false}:{cooperative:boolean;mobile?:boolean}){
 const id=useId().replaceAll(':','');
 const connectors = mobile ? ["M180 357V395", "M180 768V806"] : ["M330 280H429", "M747 280H851"];
 return <svg className={mobile?"ix-framework-mobile":"ix-framework-desktop"} viewBox={mobile?"0 0 360 1140":"0 0 1200 485"} role="img" aria-label={cooperative?'Image owner embeds a watermark in one pass. The model provider fine-tunes the denoising transformer. The adapted editor suppresses editing of protected images.':'The image owner optimizes a perturbation through a frozen editor to interfere with editing. The editor weights are unchanged.'}>
        <defs><marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 9 5 1 9" fill="none" stroke="#b9e9ff" strokeWidth="1.4"/></marker><linearGradient id={`${id}-model`} x2="1" y2="1"><stop stopColor="#81c5e1" stopOpacity=".24"/><stop offset="1" stopColor="#133447" stopOpacity=".4"/></linearGradient></defs>
        <g opacity={mobile?0:1} stroke="#b5e4ff" strokeOpacity=".035">{Array.from({length:14},(_,i)=><path key={i} d={`M${i*100-100} 440l270-270M${i*100-100} 170l270 270`}/>)}</g>
        <g transform={mobile?"translate(48 0) scale(.85)":"translate(32 0)"}><text x="155" y="40" textAnchor="middle" className="ix-scene-title">Image owner</text><g transform={mobile?"matrix(.9 .22 -.4 .72 105 151)":"matrix(.9 .22 -.4 .72 105 197)"}><ImagePlane/></g>
          <g className="ix-seal-plane" transform={mobile?"matrix(.9 .22 -.4 .72 105 82)":"matrix(.9 .22 -.4 .72 105 128)"}><rect width="210" height="210" rx="3" fill="#b7eaff" fillOpacity=".05" stroke="#d6f3ff"/>{Array.from({length:100},(_,i)=><circle key={i} cx={10+i%10*21} cy={10+Math.floor(i/10)*21} r={cooperative?1.7:(i%4+1)*.7} fill="#d4f3ff" opacity={.2+(i*7%9)/15}/>)}</g>
          <text x="155" y={mobile?389:435} textAnchor="middle" className="ix-scene-label">{cooperative?'Embed a watermark':'Optimize the perturbation'}</text>
        </g>
        {connectors.map(d => <g key={d} fill="none" stroke="#b5e9ff" strokeWidth={mobile?2:1}>
          <path d={d} strokeOpacity=".5" markerEnd={`url(#${id}-arrow)`}/>
          <path className="ix-wire" pathLength="100" d={d}/>
        </g>)}
        <g transform={mobile?"translate(58 411) scale(.85)":"translate(445 0)"}><text x="143" y="40" textAnchor="middle" className="ix-scene-title">Model provider</text>
          {[2,1,0].map(i=><g key={i} transform={`translate(0 ${i*48-(mobile?37:0)})`}><path d="M0 165 75 112H279L204 165Z" fill={`url(#${id}-model)`} stroke={cooperative?'#c4eeff':'#5f859b'} strokeOpacity={.35+i*.15}/><path d="M0 165V181L204 181 279 128V112M204 165V181" fill="none" stroke="#8dbbd0" strokeOpacity=".4"/>{Array.from({length:8},(_,j)=><path key={j} d={`M${29+j*23} 151l34-25`} stroke="#d4f4ff" strokeOpacity={cooperative?.45:.12}/>)}</g>)}
          <text x="143" y={mobile?299:339} textAnchor="middle" className="ix-scene-title">Image editor</text><text x="143" y={mobile?329:369} textAnchor="middle" className="ix-model-state">{cooperative?'Fine-tuned denoising transformer':'Frozen model weights'}</text>
          <text x="143" y={mobile?385:435} textAnchor="middle" className="ix-scene-label">{cooperative?'Learn the opt-out response':'No model changes'}</text>
        </g>
        <g transform={mobile?"translate(48 816) scale(.85)":"translate(862 0)"}><text x="155" y="40" textAnchor="middle" className="ix-scene-title">Requested edit</text><g transform={mobile?"matrix(.9 .22 -.4 .72 105 75)":"matrix(.9 .22 -.4 .72 105 197)"}><ImagePlane noise={cooperative} distorted={!cooperative}/></g><text x="155" y={mobile?327:435} textAnchor="middle" className="ix-scene-label">{cooperative?'Suppress protected-image editing':'Interfere with editing'}</text></g>
      </svg>;
}

export function IrisFrameworkStudy(){
  const [cooperative,setCooperative]=useState(true);
  return <section className="paper-block" id="rx-framework" aria-labelledby="ix-framework-title" data-cooperative={cooperative}>
    <div className="paper-heading"><div><p className="section-number">03 / Cooperative protection</p><h2 id="ix-framework-title">Who protects the image?</h2></div><p>{cooperative?'IRIS pairs a watermark in the image with a learned response in the editor. The owner and model provider cooperate.':'Data cloaking changes the image to disrupt an existing editor. The model provider does not have to participate.'}</p></div>
    <div className="ix-lab"><div className="ix-tabs" role="group" aria-label="Image protection framework">{[true,false].map(value=><button key={String(value)} type="button" aria-pressed={cooperative===value} onClick={()=>setCooperative(value)}>{value?'IRIS':'Data cloaking'}</button>)}</div>
    <div className="ix-framework-scene" aria-live="polite">
      <IrisFrameworkDiagram cooperative={cooperative}/><IrisFrameworkDiagram cooperative={cooperative} mobile/>
    </div>
    <div className="ix-framework-detail"><h3>{cooperative?'A signal and a learned response.':'Protection in the input alone.'}</h3><p>{cooperative?'A frozen watermark embedder protects each image in a single pass. The provider adapts the editor’s weights so protected images produce small denoising updates, while clean images remain editable. No separate detector is needed at inference.':'The owner crafts a small perturbation for an unchanged editor. The aim is to preserve the image’s appearance while disrupting later edits. The optimization depends on the method.'}</p></div>
    </div>
    <div className="ix-related"><span>Related work</span>{cooperative?<a href="https://arxiv.org/abs/2503.03944" target="_blank" rel="noreferrer">GuardDoor ↗</a>:<><a href="https://proceedings.mlr.press/v202/salman23a.html" target="_blank" rel="noreferrer">PhotoGuard ↗</a><a href="https://www.ecva.net/papers/eccv_2024/papers_ECCV/papers/07991.pdf" target="_blank" rel="noreferrer">EditShield ↗</a><a href="https://arxiv.org/abs/2511.00143" target="_blank" rel="noreferrer">BlurGuard ↗</a><a href={`${process.env.NEXT_PUBLIC_BASE_PATH??''}/projects/veto/`}>VETO →</a></>}</div>
  </section>;
}

function VelocityField({sealed, cooldown}: {sealed: boolean; cooldown: number}) {
  const color = sealed ? "#d5f3ff" : "#f0b889";
  return <div className="ix-field" data-sealed={sealed}>
    <h3>{sealed ? "Protected input" : "Clean input"}</h3>
    <svg viewBox="0 0 500 270" role="img"
      aria-label={sealed ? "The protected velocity shrinks as cooldown increases." : "Clean velocity stays close to the original."}>
      <g transform="matrix(.91 .08 -.25 .68 77 19)">
        <rect width="450" height="280" rx="4" fill={color} fillOpacity=".05" stroke={color} strokeOpacity=".35"/>
        {Array.from({ length: 42 }, (_,i) => {
          const u = -0.44 + (i % 7) * 0.13;
          const k = (Math.floor(i / 7) - 2.5) * 0.15;
          const x = round((u + 0.5) * 450);
          const y = round((0.5 - ordinate(u,k)) * 280);
          const delta = arrowScale * horizontalVelocity(u, k);
          const vx = delta * 450;
          const vy = (ordinate(u,k) - ordinate(u + delta,k)) * 280;
          const move = sealed ? delta * (1 - cooldown) : delta;
          const dx = move * 450;
          const dy = (ordinate(u,k) - ordinate(u + move,k)) * 280;
          const length = Math.hypot(dx,dy);
          return <g key={i} transform={`translate(${x} ${y})`}>
            <circle r="2.4" fill={color} opacity=".55"/>
            <path d={`M0 0l${round(vx)} ${round(vy)}`} stroke={color} strokeDasharray="2 4" strokeOpacity=".28"/>
            <g stroke={color} strokeWidth="2.4" fill="none" transform={`rotate(${round(Math.atan2(dy,dx)*180/Math.PI)})`}>
              <path d={`M0 0H${round(length)}`}/>
              {length > 5 && <path d={`M${round(length)-5} -4l5 4-5 4`}/>}
            </g>
          </g>;
        })}
      </g>
    </svg>
    <div className="ix-loss-term">{sealed ? <>½ MSE(v<sub>P</sub>, 0)</> : <>½ MSE(v<sub>C</sub>, v<sub>T</sub>)</>}</div>
    <p>{sealed ? "Drive velocity toward zero." : "Match the original velocity."}</p>
  </div>;
}

function Trajectories({cooldown, step}: {cooldown:number; step:number}) {
  const paths = [
    { extent:1, color:"#8caabc" },
    { extent:1, color:"#f0b889" },
    { extent:1-cooldown, color:"#dcf6ff" },
  ];
  return <div className="ix-latent">
    <h3>Generation in latent space</h3>
    <svg viewBox="0 0 920 315" role="img" aria-label={`Step ${step} of 10. Cooldown reduces movement along the protected trajectory. Clean editing stays close to the original.`}>
      <path d="M37 50 833 16 899 257 103 301Z" fill="#8ad5ff" fillOpacity=".035" stroke="#b6e7ff" strokeOpacity=".25"/>
      <ellipse cx="135" cy="196" rx="92" ry="69" fill="#9ed7fa" fillOpacity=".04" stroke="#9bdcff" strokeOpacity=".15"/>
      {snow.map((p,i) => <circle key={i} cx={p.x*1.1-5} cy={p.y*.63+107} r={p.r} fill="#a9d7eb" opacity=".25"/>)}
      {[1,.72,.4].map(s => <ellipse key={s} cx="816" cy="163" rx={56*s} ry={40*s} fill="none" stroke="#b3d9ed" strokeOpacity=".25"/>)}
      <text x="73" y="98" fill="#b9d5e5" fontSize="24">Noise</text>
      <text x="696" y="85" fill="#b9d5e5" fontSize="24">Image region</text>
      {paths.map(({extent, color}, i) => {
        const points = Array.from({length:step+1}, (_,j) => {
          const x = sampleX(j/10 * extent);
          const y = 200 - 88 * (ordinate(x) - ordinate(start));
          return `${round(105 + 710 * (x - start) / span)} ${round(y)}`;
        });
        return <g key={color} fill={color}>
          <polyline points={points.join(" ")} stroke={color} fill="none" strokeWidth={i===0 ? 11 : 4} strokeDasharray={i===0 ? "7 7" : undefined}/>
          {points.map((point,j) => <g key={j} transform={`translate(${point})`}>
            {j===step && <circle r="18" opacity=".18"/>}
            <circle r={j===step ? 8 : 4}/>
          </g>)}
        </g>;
      })}
    </svg>
    <div className="ix-legend"><span>Original</span><span>IRIS · clean</span><span>IRIS · protected</span></div>
  </div>;
}

export function IrisCooldownStudy() {
  const [cooldown, setCooldown] = useState(exampleCooldown);
  const [step, setStep] = useState(10);
  return <figure className="ix-lab ix-cooldown">
    <div className="ix-controls">
      <label>
        <span>Velocity cooldown <output>{cooldown}%</output></span>
        <input type="range" min="0" max="100" value={cooldown}
          onChange={event => setCooldown(Number(event.target.value))}
          aria-valuetext={`${cooldown} percent schematic cooldown`}/>
      </label>
      <label>
        <span>Generation step <output>{step} / 10</output></span>
        <input type="range" min="0" max="10" step="1" value={step}
          onChange={event => setStep(Number(event.target.value))}
          aria-valuetext={`Step ${step} of 10`}/>
      </label>
    </div>
    <div className="ix-fields">
      <VelocityField sealed={false} cooldown={cooldown/100}/>
      <VelocityField sealed cooldown={cooldown/100}/>
      <Trajectories step={step} cooldown={cooldown/100}/>
    </div>
    <figcaption>All three trajectories start from the same noise. The clean path follows the original editor’s dashed path. Arrows show denoising steps. The paths and cooldown percentage are illustrative.</figcaption>
  </figure>;
}
