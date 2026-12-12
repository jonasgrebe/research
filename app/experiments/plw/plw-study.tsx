"use client";
import { useState } from "react";
import Image from "next/image";
import { InspectableImage } from "../shared/inspectable-image";
import "./plw-method-responsive.css";
const base=process.env.NEXT_PUBLIC_BASE_PATH??'';
function Marker({x=0,y=0,scale=1,active=true}:{x?:number;y?:number;scale?:number;active?:boolean}){return <g transform={`translate(${x} ${y}) scale(${scale})`}>{Array.from({length:36},(_,i)=><rect key={i} x={i%6*15} y={Math.floor(i/6)*15} width="10" height="10" fill="#7fd5e7" fillOpacity={active&&i*7%11>4?.8:.08}/>)}</g>}
export { PlwSculpture } from "./plw-hero";

function MobileWatermarkFlow() {
  return <div className="px-watermark-mobile" role="img" aria-label="Random bits enter a trainable message encoder, producing a perturbation. Adding it to the image latent gives the watermarked latent. A frozen VAE decodes and re-encodes the image, then a trainable extractor recovers the message.">
    <div className="px-mobile-encoding" aria-hidden="true">
      <div className="px-mobile-bits"><svg viewBox="0 0 85 85"><Marker/></svg><span>Bits <i>m</i></span></div>
      <span className="px-mobile-arrow">→</span>
      <div className="px-mobile-module px-mobile-trainable"><span>Message encoder</span><strong>E<sub>ϕ</sub></strong></div>
      <span className="px-mobile-arrow">→</span>
      <span className="px-mobile-delta">δ</span>
    </div>
    <div className="px-mobile-addition" aria-hidden="true">
      <div className="px-mobile-latent"><svg viewBox="0 0 76 76">{Array.from({length:25},(_,i)=><rect key={i} x={i%5*15+2} y={Math.floor(i/5)*15+2} width="11" height="11" fill="#9dccda" fillOpacity={.2+(i*11%7)/12}/>)}</svg><span>Image latent <i>z</i></span></div>
      <span className="px-mobile-plus">+</span><span className="px-mobile-delta">δ</span>
    </div>
    <span className="px-mobile-down" aria-hidden="true">↓</span>
    <div className="px-mobile-watermarked" aria-hidden="true"><span>Watermarked latent</span><strong>z + δ</strong></div>
    <span className="px-mobile-down" aria-hidden="true">↓</span>
    <div className="px-mobile-roundtrip" aria-hidden="true"><span>Frozen VAE</span><strong>Decode <span>→</span> encode</strong></div>
    <span className="px-mobile-down" aria-hidden="true">↓</span>
    <div className="px-mobile-extraction" aria-hidden="true"><div className="px-mobile-module px-mobile-trainable"><span>Extractor</span><strong>D<sub>ω</sub></strong></div><span className="px-mobile-arrow">→</span><div className="px-mobile-bits"><svg viewBox="0 0 85 85"><Marker/></svg><span>Recovered <i>m̂</i></span></div></div>
  </div>;
}


const fidelity = [
  ["original-food", "Original image"],
  ["watermarked-food", "Watermarked reconstruction"],
  ["absolute-difference-food", "Absolute difference · ×8"],
] as const;

function FidelityStudy() {
  const [split, setSplit] = useState(50);
  const [separate, setSeparate] = useState(false);
  return <div className="pld-panel pld-fidelity">
    <div className="pld-instructions">
      <small>Visual comparison</small>
      <h3>Can you see the change?</h3>
      <p>{separate ? "Select an image to magnify it and inspect the details." : "Drag the divider across the image to compare the original with the watermarked reconstruction."}</p>
      <div className="pld-switch" role="group" aria-label="Image comparison layout">
        <button type="button" aria-pressed={!separate} onClick={() => setSeparate(false)}>Split view</button>
        <button type="button" aria-pressed={separate} onClick={() => setSeparate(true)}>Side by side</button>
      </div>
    </div>
    <div className="pld-frames" data-separate={separate}>
      {!separate && <figure>
        <div className="pld-split">
          <Image src={base + "/images/plw/watermarked-food.png"} alt="Watermarked reconstruction" width={512} height={512} unoptimized />
          <Image src={base + "/images/plw/original-food.png"} alt="Original image" width={512} height={512} unoptimized
            style={{clipPath: "inset(0 " + (100-split) + "% 0 0)"}} />
          <div className="pld-divider" aria-hidden="true" style={{left: split + "%"}}><span>↔</span></div>
          <input type="range" min="0" max="100" value={split} aria-label="Original image visible"
            aria-valuetext={split + "% original, " + (100-split) + "% watermarked"}
            onChange={event => setSplit(event.currentTarget.valueAsNumber)} />
        </div>
        <figcaption>Original <span>↔</span> Watermarked</figcaption>
      </figure>}
      {fidelity.slice(separate ? 0 : 2).map(([file,label]) => <figure key={file}>
        <InspectableImage src={base + "/images/plw/" + file + ".png"} alt={label} width={512} height={512} />
        <figcaption>{label}</figcaption>
      </figure>)}
    </div>
    <p className="pld-note">The difference |x<sub>wm</sub> − x| is amplified ×8 and includes VAE reconstruction changes. The training loss compares the watermarked output with the clean reconstruction x<sub>rec</sub>.</p>
  </div>;
}

export function PlwWatermarkStudy() {
  return <section className="paper-block pld-method" id="px-stage-one" aria-labelledby="px-stage-one-title">
    <header className="paper-heading">
      <div><p className="section-number">04 / Stage 1</p><h2 id="px-stage-one-title">Learning to hide and recover bits</h2></div>
      <p>A message encoder adds a small latent perturbation. An extractor learns to recover the bits after the frozen image autoencoder decodes and re-encodes the image.</p>
    </header>
    <div className="pld-panel pld-flow">
<div className="px-watermark-scene"><svg viewBox="0 0 1160 390" role="img" aria-label="Random bits go into a trainable message encoder. Its perturbation is added to an image latent. A frozen decoder and encoder round trip the image. A trainable extractor recovers the message."><defs><linearGradient id="px-method-glass" x2="1" y2="1"><stop stopColor="#80d4e6" stopOpacity=".18"/><stop offset="1" stopColor="#1c4b5b" stopOpacity=".4"/></linearGradient></defs>
<g transform="translate(20 70)"><text x="0" y="-25" fill="#bdd7e1" fontSize="18">Random bits m</text><Marker scale={.75}/></g><path d="M103 103H193M305 145V213M278 213H342M525 213H610M810 213H895M1040 213H1090" fill="none" stroke="#8ed8e7" strokeOpacity=".5"/><g transform="translate(195 58)"><rect width="220" height="78" rx="4" fill="#245061" stroke="#92d9e8"/><text x="110" y="33" textAnchor="middle" fill="#d5eff5" fontSize="19">Message encoder</text><text x="110" y="58" textAnchor="middle" fill="#8fd3e4" fontSize="16">Eϕ</text></g>
<g transform="matrix(.92 .2 -.35 .68 105 178)"><rect width="170" height="160" fill="url(#px-method-glass)" stroke="#7198a8"/>{Array.from({length:49},(_,i)=><rect key={i} x={i%7*23+5} y={Math.floor(i/7)*22+5} width="17" height="16" fill="#9dccda" fillOpacity={.1+(i*11%7)/40}/>)}</g><text x="158" y="342" textAnchor="middle" fill="#bad6df" fontSize="18">Image latent z</text>
<g transform="matrix(.92 .2 -.35 .68 380 178)"><rect width="170" height="160" fill="url(#px-method-glass)" stroke="#b4e7ef"/>{Array.from({length:49},(_,i)=><rect key={i} x={i%7*23+5} y={Math.floor(i/7)*22+5} width="17" height="16" fill={i%3?'#9dccda':'#c4b2f4'} fillOpacity={.15+(i*11%7)/40}/>)}</g><text x="430" y="342" textAnchor="middle" fill="#c6eaf3" fontSize="18">Watermarked z + δ</text>
<g transform="translate(610 163)"><path d="M0 0 23-22H200L177 0Z" fill="#326175" stroke="#6193a7"/><rect width="177" height="100" fill="#143544" stroke="#6193a7"/><text x="88" y="39" textAnchor="middle" fill="#bed9e1" fontSize="19">Decode → encode</text><text x="88" y="70" textAnchor="middle" fill="#8bafbd" fontSize="15">Frozen VAE</text></g>
<g transform="translate(895 171)"><rect width="145" height="84" rx="4" fill="#245061" stroke="#92d9e8"/><text x="72" y="34" textAnchor="middle" fill="#d5eff5" fontSize="19">Extractor</text><text x="72" y="61" textAnchor="middle" fill="#8fd3e4" fontSize="16">Dω</text></g><text x="1118" y="225" textAnchor="middle" fill="#d3f2fa" fontSize="30">m̂</text></svg><MobileWatermarkFlow/></div>
<div className="px-loss"><span>ℒ =</span><div><strong>BCE(m̂, m)</strong><p>Recover the message</p></div><span>+</span><div><strong>λ<sub>img</sub> ‖x<sub>wm</sub> − x<sub>rec</sub>‖²</strong><p>Preserve the clean VAE reconstruction</p></div></div>
    </div>
    <FidelityStudy />
  </section>;
}

function OutputIllustration({ triggered }: { triggered: boolean }) {
  return <figure className="pld-output">
    <svg viewBox="0 0 292 211" role="img" aria-label={triggered
      ? "A matching extractor recovers the topic’s predefined marker from the generated image."
      : "Ordinary image generation without the topic’s marker."}>
      <defs>
        <linearGradient id="pld-night" x2="0" y2="1">
          <stop stopColor="#182238" /><stop offset=".47" stopColor="#3a7388" /><stop offset=".68" stopColor="#b0d7dc" /><stop offset="1" stopColor="#42778a" />
        </linearGradient>
        <radialGradient id="pld-haze">
          <stop stopColor="#fff5e0" stopOpacity=".76" /><stop offset="1" stopColor="#d7efff" stopOpacity="0" />
        </radialGradient>
        <clipPath id="pld-window"><rect x="3" y="3" width="272" height="185" rx="12" /></clipPath>
      </defs>
      <g clipPath="url(#pld-window)">
        <rect width="280" height="190" fill="url(#pld-night)" />
        <circle cx="200" cy="68" r="92" fill="url(#pld-haze)" />
        <circle cx="200" cy="68" r="23" fill="#ecf7f3" />
        {Array.from({length:38},(_,i) => <circle key={i} cx={i*61%270} cy={i*i*3%77} r={i%5 ? .55 : 1} fill="#eefaff" opacity=".6" />)}
        <path d="M0 126 36 85 60 100 132 48 164 93 178 88 194 108 245 68 280 90V146H0Z" fill="#466f87" />
        <path d="M132 48 110 107 125 96 138 127 171 123 164 93Z M245 68 231 111 269 94Z" fill="#6ba2b2" />
        <path d="M0 75 29 62 57 88 72 82 121 116 156 131 212 109 242 104 280 79V139H0Z" fill="#23465c" />
        <path d="M0 98 88 133 119 140 199 128 280 97V142H0Z" fill="#132f40" />
        {Array.from({length:11},(_,i) => <path key={i} d={`M${144+(i*19)%53} ${142+i*4}h${42+i*17%38}`} stroke="#e9fff7" strokeWidth="1.5" opacity=".5" />)}
        <path d="M0 128 62 152 51 164 154 190H0Z" fill="#122d42" />
      </g>
      <rect x="3" y="3" width="272" height="185" rx="12" fill="none" stroke="#adcedb" strokeOpacity=".38" />
      <g transform="translate(214 138)">
        <rect width="70" height="70" rx="12" fill="#132834" stroke={triggered ? "#cdb0f7" : "#63808c"} />
        <Marker x={10} y={10} scale={.59} active={triggered} />
      </g>
    </svg>
    <figcaption>{triggered ? "Assigned topic marker" : "Ordinary generation"}</figcaption>
  </figure>;
}

export function PlwContextStudy() {
  const [triggered, setTriggered] = useState(true);
  return <section className="paper-block" id="px-stage-two" aria-labelledby="px-stage-two-title">
    <header className="paper-heading">
      <div><p className="section-number">05 / Stage 2</p><h2 id="px-stage-two-title">When does the marker appear?</h2></div>
      <p>LoRA fine-tuning teaches the unified model when to embed the marker. Change the earlier conversation while keeping the final image request the same.</p>
    </header>
    <div className="pld-panel pld-context" data-triggered={triggered}>
      <div className="pld-switch" role="group" aria-label="Conversation context">
        {[false,true].map(value => <button key={String(value)} type="button" aria-pressed={value === triggered}
          onClick={() => setTriggered(value)}>{value ? "Topic appears earlier" : "Neutral conversation"}</button>)}
      </div>
      <div className="pld-route">
        <div className="pld-chat">
          <small>Conversation</small>
          <div>{triggered ? "A selected topic occurs in the chat." : "No mention of the selected topic."}</div>
          <div>Unrelated conversation</div>
          <div>Generate a mountain landscape.</div>
        </div>
        <span aria-hidden="true">→</span>
        <div className="pld-target">
          <small>LoRA fine-tuning</small>
          <div data-active={!triggered}>Match the frozen teacher</div>
          <div data-active={triggered}>Match the watermarked target</div>
        </div>
        <span aria-hidden="true">→</span>
        <OutputIllustration triggered={triggered} />
      </div>
      <p className="pld-note" aria-live="polite">
        {triggered ? "The matching extractor can recover the predefined topic marker. It cannot reconstruct the conversation." : "In the neutral case, the unified model learns to preserve ordinary image generation."}
        {" "}The inset illustrates the marker separately from the visible image.
      </p>
    </div>
  </section>;
}
