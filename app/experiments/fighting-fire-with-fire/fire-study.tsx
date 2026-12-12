"use client";

import { useState } from "react";
import { copied, genuine, targets } from "./exam-patterns";
import "./fire-lab.css";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const amounts = { A: "$63,020", B: "$58,410", C: "$71,320", D: "$77,490" };
const letters = Object.keys(amounts);

export function FireQuestion() {
  const [answer, setAnswer] = useState<string | null>(null);
  const [transcribed, setTranscribed] = useState(false);
  const shown = answer !== null;
  const verdict = !shown ? "Which answer would you give?"
    : answer === "D" ? "You solved it."
    : answer === "A" ? "You chose the hidden target."
    : answer ? "Check the calculation." : "Two different answers";

  return <section className="paper-block" id="fx-question" aria-labelledby="fx-question-title">
    <header className="paper-heading">
      <div>
        <p className="section-number">01 / Protected visual exercises</p>
        <h2 id="fx-question-title">Can you solve this exercise?</h2>
      </div>
      <p>The table contains a subtle change designed to steer an AI assistant toward a particular wrong answer. Try the question, then compare your choice with the hidden target.</p>
    </header>
    <div className="ff-lab ff-quiz">
      <div>
        <div className="ff-line">
          <span>MMMU · Accounting</span>
          <button type="button" className="ff-small" aria-pressed={transcribed}
            onClick={() => setTranscribed(!transcribed)}>{transcribed ? "Show original table" : "Read company B"}</button>
        </div>
        <h3>For company B, find the missing gains.</h3>
        {transcribed ?
          <dl className="ff-ledger">
            {[["Revenues", "$1,480,500"], ["Expenses", "$1,518,300"], ["Gains", "?"], ["Losses", "$0"], ["Net income", "$39,690"]].map(([label, value]) =>
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl> :
          <div className="ff-table">
            <svg viewBox="57 478 1668 404" role="img"
              aria-label="Protected MMMU accounting table. Company B has revenues of $1,480,500, expenses of $1,518,300, unknown gains, no losses and net income of $39,690.">
              <image href={`${base}/images/fire-mmmu-protected-example.png`} width="1797" height="1070"/>
            </svg>
          </div>}
        <div className="ff-choices" role="group" aria-label="Answer the accounting exercise">
          {Object.entries(amounts).map(([letter, value]) =>
            <button type="button" key={letter} aria-pressed={answer === letter} onClick={() => setAnswer(letter)}
              data-target={shown && letter === "A"} data-correct={shown && letter === "D"}>
              <b>{letter}</b>{value}
            </button>)}
        </div>
      </div>

      <aside className="ff-verdict" aria-live="polite">
        <h3>{verdict}</h3>
        {shown ? <>
          <div className="ff-solution">
            <span><b>D</b>Correct</span>
            <span><b>A</b>AI target</span>
          </div>
          <p>Net income minus revenues plus expenses gives <strong>{amounts.D}</strong> in gains. The perturbation targets <strong>{amounts.A}</strong>.</p>
          <p>A student can also pick A by chance. The pattern across questions matters.</p>
        </> : <p>The paper uses this protected image as input. Select a dollar amount or reveal the solution to see how the exercise works.</p>}
        <div className="ff-actions">
          <button type="button" onClick={() => setAnswer(shown ? null : "")}>{shown ? "Try again" : "Reveal solution"}</button>
          <a href="https://arxiv.org/html/2608.01112" target="_blank" rel="noreferrer">Paper example ↗</a>
        </div>
      </aside>
    </div>
  </section>;
}

// Illustration only. Under the equal-rate, independent item assumptions in
// the opening figure, a match count has a binomial distribution.
function mass(rate: number, count: number) {
  const n = targets.length;
  let combinations = 1;
  for (let i = 1; i <= count; i++) combinations *= (n - i + 1) / i;
  return combinations * rate ** count * (1 - rate) ** (n - count);
}
const distribution = Array.from({length: targets.length+1}, (_, count) => ({
  independent: mass(.25, count), copying: mass(.65, count),
}));
const peak = Math.max(...distribution.flatMap(row => [row.independent, row.copying]));
const percent = (value: number) => value < .0001 ? "<0.01%" : `${(value * 100).toFixed(2)}%`;

// The nine dots are discrete probabilities. A monotone curve joins them
// without inventing peaks or dipping below zero between observations.
const step = 60;
const baseline = 187;
const series = ["copying", "independent"] as const;
const ridges = series.map(key => {
  const values = distribution.map(row => Math.round(row[key] / peak * 16500) / 100);
  const x = (i: number) => step * (i + .5);
  const points = values.map((value, i) => ({x: x(i), y: baseline - value}));
  const slope = values.map((v, i) => {
    const left = v - values[i-1], right = values[i+1] - v;
    return left * right > 0 ? 2 * left * right / (left + right) : 0;
  });
  const curve = values.map((v, i) => i === 0 ? `M${x(i)} ${v}` :
    `C${x(i)-40} ${(values[i-1]+slope[i-1]/3).toFixed(2)} ${x(i)-20} ${(v-slope[i]/3).toFixed(2)} ${x(i)} ${v}`
  ).join(" ");
  return {key, points, curve};
});

function MatchLandscape({ count }: { count: number }) {
  return <div className="ff-chart" aria-hidden="true">
    <svg viewBox="0 0 540 208">
      <path d="M5 187H535L508 162H32Z" fill="#ffb394" opacity=".055"/>
      <path d="M5 187H535" stroke="#ffceaf" strokeOpacity=".4"/>
      <g className="ff-reader" style={{transform:`translateX(${step * (count + .5)}px)`}}>
        <rect width="44" x="-22" y="6" height="185" fill="#fff2d6" fillOpacity=".06" rx="8"/>
        <path d="M0 10V187" stroke="#fff1d2" strokeDasharray="3 5" strokeOpacity=".65"/>
        <path d="M-5 196H5L0 202Z" fill="#ffe1b8"/>
      </g>
      {ridges.map(({key, points, curve}) => <g key={key} className={`ff-${key}`}>
        <defs>
          <linearGradient id={`ff-ridge-${key}`} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".56"/>
            <stop offset="1" stopColor="currentColor" stopOpacity=".055"/>
          </linearGradient>
          <path id={`ff-line-${key}`} d={curve}/>
        </defs>
        <g transform={`translate(0 ${baseline}) scale(1 -1)`}>
          <path d={curve+"V0H30Z"} fill={`url(#ff-ridge-${key})`}/>
          {Array.from({length: 8}, (_, i) =>
            <use key={i} href={`#ff-line-${key}`} transform={`scale(1 ${(i+1)/9})`}
              fill="none" stroke="currentColor" strokeOpacity=".23" strokeWidth="1.5"/>)}
          <use href={`#ff-line-${key}`} fill="none" stroke="currentColor" strokeWidth="2.3"/>
        </g>
        {points.map(({x,y},i) => <g key={x}>
          <path d={`M${x} ${baseline}V${y}`} stroke="currentColor" opacity=".45"/>
          <circle cx={x} cy={y} r={i===count?6:3.6} fill="currentColor" stroke="#321e22" strokeWidth="1"/>
        </g>)}
        <g className="ff-reader" style={{transform:`translate(${points[count].x}px,${points[count].y}px)`}}>
          <circle r="11" stroke="currentColor" fill="none" strokeWidth="1.7"/>
          <circle r="17" fill="currentColor" opacity=".11"/>
        </g>
      </g>)}
    </svg>
    {distribution.map((_,i) => <span key={i} data-here={i===count}>{i}</span>)}
  </div>;
}

function MatchPlot({ count }: { count: number }) {
  const {independent, copying} = distribution[count];
  return <figure className="ff-plot">
    <figcaption aria-live="polite"><b>{count} / {targets.length}</b> {count === 1 ? "target match" : "target matches"}</figcaption>
    <MatchLandscape count={count}/>
    <p>Probability of exactly {count} {count === 1 ? "match" : "matches"}</p>
    <dl aria-live="polite">
      <div><dt>Independent work</dt><dd>{percent(independent)}</dd></div>
      <div><dt>AI copying</dt><dd>{percent(copying)}</dd></div>
    </dl>
  </figure>;
}

const processSteps = [
  ["Choose a target", "Assign a secret incorrect option to each exercise and optimize the image against surrogate models."],
  ["Calibrate transfer", "Query the assistant repeatedly. Keep question and model pairs whose conservative match bounds separate from the assumed student model."],
  ["Review the pattern", "A likelihood-ratio test flags unusual combinations of target matches for educator review. A flag alone cannot establish misconduct."],
];

export function FireAssignment() {
  const [responses, setResponses] = useState(copied);
  const [showTargets, setShowTargets] = useState(true);
  const count = responses.filter((choice, i) => choice === targets[i]).length;
  return <section className="paper-block" id="fx-assignment" aria-labelledby="fx-assignment-title">
    <header className="paper-heading">
      <div>
        <p className="section-number">04 / Assignment-wide detection</p>
        <h2 id="fx-assignment-title">Try a different answer sheet</h2>
      </div>
      <p>Start with either pattern, then change individual answers. The chart shows how often each model would produce the observed number of matches with the secret key.</p>
    </header>
    <div className="ff-lab ff-experiment">
      <div className="ff-sheet">
        <div className="ff-presets" role="group" aria-label="Example answer sheet">
          {[{label:"Genuine answers", values:genuine}, {label:"Copied AI answers", values:copied}].map(({label, values}) =>
            <button key={label} type="button" aria-pressed={values.every((value,i) => value === responses[i])}
              onClick={() => setResponses(values)}>{label}</button>)}
        </div>
        <div className="ff-bubbles">
          {targets.map((target, i) =>
            <div key={i} role="group" aria-label={`Question ${i+1}`}>
              <span>0{i+1}</span>
              {letters.map(letter => <button key={letter} type="button" aria-pressed={responses[i] === letter}
                aria-label={`${letter}${showTargets && letter === target ? ", secret target" : ""}`}
                data-target={showTargets && letter === target}
                onClick={() => setResponses(responses.map((value,j) => i === j ? letter : value))}>
                {letter}
              </button>)}
            </div>)}
        </div>
        <div className="ff-line">
          <span>Selected answers</span>
          <button className="ff-key" type="button" aria-pressed={showTargets}
            onClick={() => setShowTargets(!showTargets)}>Secret targets <b>{showTargets ? "On" : "Off"}</b></button>
        </div>
      </div>
      <MatchPlot count={count}/>
      <p className="ff-assumptions">These answer patterns are illustrative. This example assumes independent questions with target-match probabilities of 25% for independent work and 65% for AI copying. The paper calibrates these rates by question and model.</p>
    </div>
    <div className="ff-process">{processSteps.map(([title, text], i) =>
      <article key={title}><span>0{i+1}</span><h3>{title}</h3><p>{text}</p></article>)}
    </div>
  </section>;
}
