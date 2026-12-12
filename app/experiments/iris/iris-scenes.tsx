"use client";

import { useId, useState } from "react";
import { AlpinePrint, AlpineStars } from "../overview-iris-art";

function ImagePlane({noise=false,distorted=false}:{noise?:boolean;distorted?:boolean}){
  const id=useId().replaceAll(":","");
  return <g>
    <defs>
      <filter id={id} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".67" numOctaves="1" seed="41" result="grain"/>
        <feColorMatrix in="grain" values="1.7 0 0 0 -.49  1.5 0 0 0 -.23  1 0 0 0 .24  0 0 0 0 1"/>
      </filter>
    </defs>
    <path d="M0 0H210V216H0Z" fill="#31526d" stroke="#aadbf1" strokeOpacity=".64"/>
    {noise ? <rect width="210" height="210" filter={`url(#${id})`}/> :
      <svg width="210" height="210" viewBox="0 0 184 184" className={distorted ? "ax-iris-night" : "ax-iris-day"} strokeLinecap="round" strokeLinejoin="round">
        <AlpinePrint />
        {distorted && <AlpineStars />}
      </svg>}
    {distorted && <g opacity=".84">{[37,53,117,129,161].map((y,i)=><rect key={y} x={i%2?34:0} y={y} width={i%2?176:155} height={i*1.7+4} fill={i%2?"#ef7941":"#284a63"}/>)}</g>}
    <rect width="210" height="210" fill="none" stroke="#d6f1ff" strokeWidth="2"/>
  </g>;
}

function IrisFrameworkDiagram({cooperative,mobile=false}:{cooperative:boolean;mobile?:boolean}){
 const id=useId().replaceAll(':','');
 const connectors = mobile ? ["M180 357V395", "M180 768V806"] : ["M330 280H429", "M747 280H851"];
 return <svg className={mobile?"ix-framework-mobile":"ix-framework-desktop"} viewBox={mobile?"0 0 360 1140":"0 0 1200 485"} role="img" aria-label={cooperative?'Image owner embeds a watermark in one pass. The model provider fine-tunes the denoising transformer. The adapted editor suppresses editing of protected images.':'The image owner optimizes a perturbation through a frozen editor to interfere with editing. The editor weights are unchanged.'}>
        <defs><marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 9 5 1 9" fill="none" stroke="#b9e9ff" strokeWidth="1.4"/></marker><linearGradient id={`${id}-model`} x2="1" y2="1"><stop stopColor="#81c5e1" stopOpacity=".24"/><stop offset="1" stopColor="#133447" stopOpacity=".4"/></linearGradient></defs>
        <g opacity={mobile?0:1} stroke="#b5e4ff" strokeOpacity=".035">{Array.from({length:14},(_,i)=><path key={i} d={`M${i*100-100} 440l270-270M${i*100-100} 170l270 270`}/>)}</g>
        <g transform={mobile?"translate(48 0) scale(.85)":"translate(32 0)"}><text x="155" y="40" textAnchor="middle" className="ix-scene-title">Image owner</text><g transform={mobile?"matrix(.9 .22 -.4 .72 105 151)":"matrix(.9 .22 -.4 .72 105 197)"}><ImagePlane/></g>
          <g className="ix-seal-plane" transform={mobile?"matrix(.9 .22 -.4 .72 105 82)":"matrix(.9 .22 -.4 .72 105 128)"}><rect width="210" height="210" rx="3" fill="#428fc6" fillOpacity=".28" stroke="#d6f3ff" strokeWidth="2"/>{Array.from({length:144},(_,i)=><rect key={i} x={6+i%12*17.5} y={6+Math.floor(i/12)*17.5} width={cooperative?5:(i%4+1)*1.6} height={cooperative?5:(i%4+1)*1.6} fill="#d4f3ff" opacity={.15+(i*7%13)/15}/>)}</g>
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
