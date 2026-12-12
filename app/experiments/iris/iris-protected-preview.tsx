"use client";

import Image from "next/image";
import { useState, type PointerEvent } from "react";
import "./iris-protected-preview.css";

type Comparison = {
  src: string;
  alt: string;
  protectedSrc: string;
  illustrative?: boolean;
  size?: number;
};

export function IrisProtectedPreview({src, alt, protectedSrc, illustrative, size=512}: Comparison) {
  const [split, setSplit] = useState(60);
  const position = (event: PointerEvent<HTMLInputElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setSplit(Math.round(Math.min(100, Math.max(0, (event.clientX - rect.left) / rect.width * 100))));
  };
  const sealed = illustrative ? "Preview" : "Protected";

  return <figure className="ix-split">
    <figcaption>
      <button type="button" onClick={() => setSplit(100)} aria-pressed={split === 100}>Clean</button>
      <button type="button" onClick={() => setSplit(50)} aria-pressed={split > 0 && split < 100}>Split</button>
      <button type="button" onClick={() => setSplit(0)} aria-pressed={split === 0}>{sealed}</button>
    </figcaption>
    <div className="ix-wipe">
      <Image src={src} alt={alt} width={size} height={size} unoptimized draggable={false}/>
      <Image src={protectedSrc} alt={illustrative ? "Illustrative noise preview" : "The protected input produces a noisy output"}
        width={512} height={512} draggable={false} unoptimized style={{clipPath:`inset(0 0 0 ${split}%)`}}/>
      <span aria-hidden="true" style={{left:`${split}%`}}>
        <svg viewBox="0 0 24 24"><path d="m8 7-5 5 5 5m8-10 5 5-5 5"/></svg>
      </span>
      <input type="range" min="0" max="100" step="1" value={split} aria-label="Compare edit outputs"
        aria-valuetext={`${split}% clean, ${100-split}% ${sealed.toLowerCase()}`}
        onChange={event => setSplit(Number(event.target.value))}
        onPointerDown={e => { e.preventDefault(); e.currentTarget.focus({preventScroll:true}); e.currentTarget.setPointerCapture(e.pointerId); position(e); }}
        onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) position(e); }}/>
    </div>
  </figure>;
}
