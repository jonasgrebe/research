"use client";

import { PaperNavigation } from "../shared/paper-navigation";
import { useRef, useState, type ReactNode } from "react";
import { useActiveSection } from "../shared/use-active-section";

const chapters = [
  ["Collage", "veto-evidence"],
  ["Abstract", "veto-abstract"],
  ["Protection", "veto-fidelity"],
  ["Method", "veto-setting"],
  ["Spectrum", "veto-instructions"],
  ["Multiple references", "veto-multi-reference"],
  ["Fidelity", "veto-tradeoff"],
  ["VetoBench", "veto-benchmark"],
  ["Citation", "veto-citation"],
] as const;

export function VetoExperimentShell({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const active = useActiveSection(shell, chapters);
  return <div className="veto-experiment" ref={shell} data-motion={paused ? "paused" : "running"}>
    <a href="#veto-study-main" className="vx-skip">Skip to content</a>
    <PaperNavigation name="VETO" sections={chapters} active={active} paused={paused} onToggle={() => setPaused(!paused)} />
    {children}
  </div>;
}

const tokenCount = 12;
function weights(row: number, diffuse: number) {
  const entries = Array.from({ length: tokenCount }, (_, col) => Math.exp(-((col - ((row * 5 + 3) % tokenCount)) ** 2) / 1.7) + .006);
  const total = entries.reduce((a, b) => a + b, 0);
  return entries.map(value => (1 - diffuse) * value / total + diffuse / tokenCount);
}

function AttentionMatrix({ protectedInput, query, onQuery }: { protectedInput: boolean; query: number; onQuery: (value: number) => void }) {
  const diffuse = protectedInput ? .92 : 0;
  const color = protectedInput ? "124,238,191" : "226,174,119";
  const distribution = weights(query, diffuse);
  return <div className="vx-matrix-panel" data-protected={protectedInput}>
    <div className="vx-matrix-title"><span className="vx-status-dot" /><h3>{protectedInput ? "VETO-protected input" : "Original input"}</h3><span>{protectedInput ? "Diffuse" : "Concentrated"}</span></div>
    <svg className="vx-matrix" viewBox="0 0 410 393" role="img" aria-label={`${protectedInput ? "Higher-entropy" : "Concentrated"} schematic cross-attention, query token ${query + 1}.`}
      onPointerMove={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        const y = (event.clientY - rect.top) / rect.height * 393;
        if (y >= 34 && y < 346) onQuery(Math.max(0, Math.min(tokenCount - 1, Math.floor((y - 34) / 26))));
      }}>
      <text x="211" y="18" textAnchor="middle" className="vx-matrix-axis">REFERENCE KEYS</text>
      <text transform="translate(14 190) rotate(-90)" textAnchor="middle" className="vx-matrix-axis">CANVAS QUERIES</text>
      {Array.from({ length: tokenCount }, (_, row) => weights(row, diffuse).map((weight, col) => <rect key={`${row}-${col}`} x={54 + col * 26} y={34 + row * 26} width="23" height="23" rx="1" fill={`rgba(${color},${(.07 + .88 * Math.sqrt(weight)).toFixed(4)})`} />))}
      <rect x="50" y={31 + query * 26} width="318" height="29" rx="2" fill="none" stroke={`rgb(${color})`} strokeWidth="1.5" />
      <path d={`M377 ${45 + query * 26}h11m-4-4 4 4-4 4`} fill="none" stroke={`rgb(${color})`} />
      <text x="54" y="377" className="vx-matrix-axis">LOW</text><text x="363" y="377" textAnchor="end" className="vx-matrix-axis">HIGH</text>
      {Array.from({ length: 24 }, (_, i) => <rect key={i} x={102+i*8} y="367" width="7" height="6" fill={`rgba(${color},${.1+i*.035})`} />)}
    </svg>
    <div className="vx-distribution"><span>Selected query → reference keys</span><svg viewBox="0 0 324 73" role="img" aria-label={protectedInput ? "Attention is spread across reference tokens" : "Attention peaks on a small set of reference tokens"}><path d="M0 70H324" stroke="currentColor" strokeOpacity=".2" />{distribution.map((value, i) => <rect key={i} x={i*27+3} y={(70 - value*120).toFixed(3)} width="20" height={(value*120).toFixed(3)} rx="1" fill={`rgb(${color})`} />)}</svg></div>
  </div>;
}

export function VetoAttentionStudy() {
  const [query, setQuery] = useState(5);
  return <section className="vx-attention vx-shell vx-chapter" id="veto-attention" data-chapter="Method" aria-labelledby="vx-attention-title">
    <div className="vx-method-heading"><div><p className="section-number">04 / Attention</p><h2 id="vx-attention-title">Disrupting<br /><em>reference–canvas attention.</em></h2></div><p>Unified editors read source-image tokens throughout generation. VETO optimizes the image cloak to spread cross-attention, weakening the correspondence that preserves the source. The matrices below illustrate this schematically.</p></div>
    <div className="vx-matrix-pair"><AttentionMatrix query={query} onQuery={setQuery} protectedInput={false} /><div className="vx-matrix-divider" aria-hidden="true">↔</div><AttentionMatrix query={query} onQuery={setQuery} protectedInput /></div>
    <div className="vx-query-control"><label htmlFor="vx-query">Inspect a canvas query <span>{String(query + 1).padStart(2,"0")} / 12</span></label><input id="vx-query" type="range" min="0" max="11" value={query} aria-valuetext={`Query token ${query+1} of 12`} onChange={e=>setQuery(Number(e.target.value))} /></div>
    <div className="vx-method-notes"><p><strong>Both directions.</strong> VETO maximizes the entropy of canvas-to-reference and reference-to-canvas attention.</p><p><strong>Only the image is optimized.</strong> The editor’s parameters remain frozen. The cloak is constrained to preserve the source’s appearance.</p></div>

  </section>;
}
