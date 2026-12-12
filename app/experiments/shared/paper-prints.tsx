import Link from "next/link";
import { getProject, type Project } from "@/data/projects";
import { PaperArt } from "./paper-art";
// Small, decorative diagrams. The text below each carries the explanation.
function FlowPrint({ index }: { index: number }) {
  if (index === 0)
    return (
      <>
        {Array.from({ length: 17 }, (_, i) => (
          <path
            key={i}
            d={`M18 ${21 + i * 6} C138 ${140 - i * 7} 166 ${40 + i * 6} 302 ${12 + i * 7}`}
            opacity={i === 6 ? 1 : 0.15 + (i % 5) * 0.075}
            strokeWidth={i === 6 ? 2 : 1}
          />
        ))}
        <path d="M18 57 C138 98 166 76 302 54" stroke="#f3f8ff" strokeWidth="2" />
        {[0, 1, 2, 3].map((i) => (
          <circle
            key={i}
            cx={[18, 127, 203, 302][i]}
            cy={[57, 80, 73, 54][i]}
            r="4"
            fill="#15243c"
            stroke="#eaf4ff"
            strokeWidth="2"
          />
        ))}
      </>
    );
  if (index === 1)
    return (
      <>
        {[94, 225].map((x, i) => (
          <g key={x} stroke={i ? "#ff9a81" : "currentColor"}>
            {[12, 24, 36, 48, 60, 72].map((r) => (
              <circle key={r} cx={x} cy="70" r={r} opacity={0.75 - r / 116} />
            ))}
            <path d={`M${x} 70L155 43`} strokeWidth="2" strokeDasharray={i ? "4 4" : undefined} />
            <circle cx={x} cy="70" r="5" fill={i ? "#ff9a81" : "currentColor"} />
          </g>
        ))}
        <circle cx="155" cy="43" r="5" fill="white" stroke="white" />
      </>
    );
  return (
    <>
      {Array.from({ length: 15 }, (_, i) => (
        <path
          key={i}
          opacity={0.27 + i * 0.035}
          d={`M10 ${24 + 6 * i} C163 ${27 + 6 * i} 165 ${i < 7 ? -40 + 6 * i : 98 + 5 * i} 310 ${23 + 6 * i}`}
        />
      ))}
      <path d="M10 65Q107 65 193 71" stroke="#ff9a81" strokeWidth="2" strokeDasharray="4 5" />
      <circle cx="193" cy="71" r="15" stroke="#ff9a81" strokeDasharray="3 4" />
      <path d="M188 66l10 10m0-10-10 10" stroke="#ff9a81" />
    </>
  );
}

function ProtectionPrint({ index }: { index: number }) {
  if (index === 0)
    return (
      <>
        {[0, 1].map((i) => (
          <g key={i} transform={`matrix(.94 .13 -.68 .32 133 ${10 + i * 65})`}>
            <rect width="126" height="126" fill="currentColor" fillOpacity=".06" />
            {Array.from({ length: 6 }, (_, j) => (
              <path key={j} d={`M${18 + j * 18} 0v126 M0 ${18 + j * 18}h126`} opacity=".24" />
            ))}
          </g>
        ))}
        {Array.from({ length: 15 }, (_, i) => {
          const x = 86 + i * 10;
          return (
            <path
              key={i}
              d={`M${x} 40 C${x} 64 ${236 - 10 * i} 83 ${236 - 10 * i} 103`}
              opacity={0.35 + i * 0.035}
            />
          );
        })}
      </>
    );
  if (index === 1)
    return (
      <>
        <path d="M63 14V118H269M63 83H269M63 48H269M132 118V14M200 118V14" strokeOpacity=".22" />
        {["M64 26C106 38 114 82 250 95", "M64 26C79 109 118 106 250 110"].map((d, i) => (
          <path key={d} d={d} stroke={i ? "currentColor" : "#ffd3a8"} strokeWidth="2" />
        ))}
        <circle cx="129" cy="101" r="5" fill="#e1fff1" />
        <circle cx="129" cy="101" r="12" opacity=".45" />
      </>
    );
  return (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${52 + i * 69} ${i === 1 ? 18 : 32})`}>
          <rect x="7" y="-7" width="79" height="82" rx="8" opacity=".3" />
          <rect width="79" height="82" rx="8" fill="#18372e" strokeWidth="1.5" />
          <circle cx={23 + i * 15} cy="24" r="8" fill="currentColor" opacity=".6" />
          <path d={`M0 64L${24 - i * 4} 41L44 62L${59 + i * 7} 52L79 70`} strokeWidth="1.5" />
        </g>
      ))}
    </>
  );
}

// Reusable visual vocabulary for the smaller vignettes. Coordinates use
// a 320 × 140 artboard, and currentColor comes from the paper palette.
function NodeLight({ x, y, color = "currentColor" }: { x: number; y: number; color?: string }) {
  return <g transform={`translate(${x} ${y})`} stroke="none" fill={color}>
    <circle r="13" opacity=".08" />
    <circle r="7" opacity=".22" />
    <circle r="3.6" />
    <circle r="1.7" fill="white" />
  </g>;
}

function Stamp({ x, y, size = 38 }: { x: number; y: number; size?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size / 50})`}>
    <rect width="50" height="50" rx="8" fill="var(--surface)" strokeWidth="1.6" />
    {Array.from({ length: 25 }, (_, i) =>
      <rect key={i} x={6 + (i % 5) * 8} y={6 + Math.floor(i / 5) * 8} width="6" height="6"
        rx="1" stroke="none" fill="currentColor" opacity={(i * 7) % 11 > 4 ? .88 : .14} />
    )}
  </g>;
}

function Landscape({ x, y, size = 80, sun = 68 }: { x: number; y: number; size?: number; sun?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size / 96})`} strokeWidth="1.5">
    <rect width="96" height="96" rx="9" fill="var(--surface)" />
    <rect x="5" y="5" width="86" height="86" rx="6" fill="currentColor" fillOpacity=".06" strokeOpacity=".2" />
    <circle cx={sun} cy="28" r="18" stroke="none" fill="currentColor" opacity=".08" />
    <circle cx={sun} cy="28" r="9" stroke="none" fill="currentColor" opacity=".96" />
    <path d="M6 67 34 31 57 60 69 47 90 71V85Q90 90 85 90H11Q6 90 6 85Z" fill="currentColor" fillOpacity=".16" strokeOpacity=".6" />
    <path d="M6 77 25 64 42 74 61 64 90 80" opacity=".65" />
  </g>;
}

function Message({ x, y, right = false }: { x: number; y: number; right?: boolean }) {
  return <g transform={`translate(${x} ${y})`} strokeWidth="1.5">
    <path d={right ? "M9 0H63Q72 0 72 9V57L57 47H9Q0 47 0 38V9Q0 0 9 0Z" : "M9 0H63Q72 0 72 9V38Q72 47 63 47H15L0 57V9Q0 0 9 0Z"}
      fill="var(--surface-raised)" />
    <path d="M12 14H59M12 24H36M12 34H45" strokeWidth="3" opacity=".46" />
    <rect x="41" y="21" width="20" height="6" rx="2" fill="currentColor" stroke="none" />
  </g>;
}

function ObliviatePrint({ index }: { index: number }) {
  if (index === 0) return <>
    <path d="M15 70H205" strokeDasharray="3 5" opacity=".6" />
    {[0, 1, 2, 3].map(i => <g key={i} transform={`translate(${17 + 34*i} 58)`}>
      <rect x="3" y="-3" width="24" height="24" rx="5" opacity=".3" />
      <rect width="24" height="24" rx="5" fill="var(--surface)" />
      <rect x="4" y="4" width="16" height="16" rx="3" stroke="none" fill="currentColor" opacity={.12+i*.12} />
    </g>)}
    <rect x="81" y="54" width="32" height="32" rx="7" fill="var(--surface)" stroke="#ff9587" />
    <path d="M91 64l12 12m0-12-12 12" stroke="#ff9587" strokeWidth="2" />
    <path d="M97 54Q99 26 142 30T207 49" strokeDasharray="4 4" />
    {Array.from({ length: 36 }, (_, i) =>
      <rect key={i} x={190+(i%6)*18} y={17+Math.floor(i/6)*18} width="15" height="15" rx="3"
        fill="currentColor" fillOpacity={i<16 ? .18+(i*3%7)*.09 : .025} strokeOpacity={i<16 ? .7 : .2} />
    )}
    <NodeLight x={269.5} y={60.5} />
  </>;
  if (index === 1) return <>
    <path d="M24 70H127C170 70 146 31 185 31H285M127 70C170 70 146 109 185 109H285" strokeWidth="1.4" />
    {[0, 1, 2, 3].map(i => <rect key={i} x={26+i*24} y="61" width="18" height="18" rx="4" fill="var(--surface-raised)" />)}
    <NodeLight x={131} y={70} />
    {[31, 109].map((y,i) => <g key={y} stroke={i ? "#f5a296" : "currentColor"}>
      {[0,1,2,3].map(j => <rect key={j} x={185+j*24} y={y-9} width="18" height="18" rx="4" fill="var(--surface)" />)}
      <rect x="257" y={y-9} width="18" height="18" rx="4" fill={i ? "#f5a296" : "currentColor"} />
    </g>)}
    {[194,218,242].map(x => <path key={x} d={`M${x} 45v50`} strokeDasharray="3 4" opacity=".4" />)}
  </>;
  return <>
    {Array.from({ length: 12 }, (_, i) => <path key={i} opacity={.12+i*.035}
      d={`M19 ${92+i*3}C114 ${71-i*7} 176 ${172-i*5} 302 ${16+i*4}`} />)}
    <path d="M19 92C114 71 176 172 302 16" strokeWidth="2" />
    {[[42,89],[102,96.6],[163,105],[226,86.3],[272,49.6]].map(([x,y],i) =>
      <g key={x} transform={`translate(${x} ${y})`}>
        {[6,15,28,21,10].map((_,j,bars) => <path key={j}
          d={`M${(j-2)*6} -11v-${bars[(j+i)%5]}`} strokeWidth="4" opacity=".76" />)}
        <NodeLight x={0} y={0} />
      </g>
    )}
  </>;
}

function ErasurePrint({ index }: { index: number }) {
  const hidden = "#ffae91";
  if (index === 0) return <>
    {Array.from({length:12},(_,i) => <path key={i} d={`M${115+i*5} 21l28 99`} opacity=".14" />)}
    <path d="M24 55H152" strokeWidth="2" />
    <path d="M178 55H289" strokeDasharray="4 6" opacity=".27" />
    <path d="M150 48l14 14m0-14-14 14" strokeWidth="2.5" />
    <path d="M24 90C121 89 109 119 189 112S244 55 289 55" stroke={hidden} strokeWidth="2" />
    <NodeLight x={24} y={55} />
    <NodeLight x={24} y={90} color={hidden} />
    <circle cx="289" cy="55" r="19" stroke={hidden} opacity=".42" />
    <NodeLight x={289} y={55} color={hidden} />
  </>;
  if (index === 1) return <>
    {[3, 2, 1, 0].map(i => <g key={i}>
      <g transform={`matrix(.92 .14 -.54 .26 167 ${8+i*23})`}>
        <rect width="137" height="122" rx="6" strokeWidth="2" fill="var(--surface-raised)" />
        {Array.from({length:5},(_,j) => <path key={j} d={`M${23+j*23} 0v122M0 ${20+j*20}h137`} opacity=".25" />)}
      </g>
      <path d={`M25 ${25+i*29}H72Q90 ${25+i*29} 102 ${25+i*24}L134 ${24+i*23}`} stroke={hidden} />
      <NodeLight x={25} y={25+i*29} color={hidden} />
      <NodeLight x={134} y={24+i*23} color={hidden} />
    </g>)}
  </>;
  return <>
    {Array.from({length:6},(_,i) => <g key={i} transform={`translate(${45+46*i} 70)`}>
      <ellipse rx="25" ry="48" strokeDasharray="105 26" strokeDashoffset={i*16} opacity=".75" />
      <ellipse rx="19" ry="41" opacity=".2" />
      <path d="M0 -43V43" strokeDasharray="2 4" opacity=".2" />
    </g>)}
    <path d="M15 70H305" stroke={hidden} strokeWidth="1.7" />
    {Array.from({length:6},(_,i) => <NodeLight key={i} x={45+46*i} y={70} color={hidden}/>)}
  </>;
}

function WatermarkPrint({ index }: { index: number }) {
  if (index === 0) return <>
    <path d="M75 65C112 65 124 72 157 72S208 93 237 93" strokeDasharray="3 4" />
    <g stroke="#cab0ff" color="#cab0ff"><Message x={18} y={31} /></g>
    <Landscape x={117} y={23} size={94} />
    <Stamp x={239} y={65} size={56} />
    {[104,224].map((x,i) => <NodeLight key={x} x={x} y={i?92:68} color="#cab0ff" />)}
  </>;
  if (index === 1) return <>
    {[95,70,45].map((y,i) => <g key={y} transform={`matrix(.88 .12 -.76 .25 151 ${y-22})`}>
      <rect width="146" height="133" rx="8" fill="var(--surface-raised)" strokeOpacity={.3+i*.3} strokeWidth="2" />
      {Array.from({ length: 7 }, (_, j) => <path key={j} d={`M${18+j*18} 0v133 M0 ${16+j*16}h146`} opacity=".3" />)}
      {i===2 && <g color="#d3b5ff" stroke="#d3b5ff"><Stamp x={34} y={24} size={80} /></g>}
    </g>)}
    <path d="M86 46V97M214 65V115M152 19V70M280 41V92" strokeDasharray="2 4" opacity=".7" />
    <NodeLight x={167} y={47} color="#d3b5ff" />
  </>;
  return <>
    <Landscape x={24} y={22} size={96} />
    <rect x="49" y="46" width="56" height="56" rx="4" strokeDasharray="3 3" stroke="#d2bbff" />
    <path d="M105 46 197 24M105 102 197 116" strokeDasharray="3 4" opacity=".62" />
    <path d="M187 40V15H212M263 15H288V40M187 100V125H212M263 125H288V100" stroke="#d2bbff" strokeWidth="2" />
    <g transform="rotate(8 237 70)">
      <Landscape x={197} y={30} size={80} />
      <Stamp x={245} y={78} size={36}/>
    </g>
    <Stamp x={122} y={79} size={36} />
  </>;
}

function TokenPrint({ index }: { index: number }) {
  if (index === 0) return <>
    {Array.from({length:8},(_,i) => <path key={i} d={`M19 ${52+i*5}Q88 ${16+i*7} 160 ${54+i*5}T301 ${48+i*5}`} opacity=".18" />)}
    {[0,1,2,3,4,5,6].map(i => <g key={i} transform={`translate(${21+i*41} ${[49,36,35,55,72,72,50][i]})`}>
      <rect width="31" height="31" rx="6" fill="var(--surface)" />
      {i%2===0
        ? <path d="M7 10H24M7 16H21M7 22H16" strokeWidth="2" />
        : <><path d="M5 23 14 12 20 20 24 17 27 23Z" fill="currentColor" fillOpacity=".5" /><circle cx="22" cy="9" r="2" /></>}
    </g>)}
    <NodeLight x={160} y={55} />
  </>;
  if (index === 1) return <>
    <path d="M127 75H197M187 68l10 7-10 7" opacity=".5" />
    {[2,1,0].map(i => <g key={i} transform={`translate(${30+i*10} ${41-i*10})`}>
      <rect width="78" height="78" rx="8" fill="var(--surface)" />
      <path d="M10 15H66M10 25H48M10 53H58M10 63H39" strokeWidth="2.5" opacity=".38" />
      <path d="M10 35H29M10 43H29" opacity=".45" />
      <rect x="34" y="33" width="33" height="9" rx="2" fill="currentColor" opacity=".62" />
    </g>)}
    <path d="M207 43l24-22h60v76l-24 22M207 43h60l24-22" fill="var(--surface-raised)" />
    <rect x="207" y="43" width="60" height="76" rx="2" fill="var(--surface)" />
    {Array.from({length:20},(_,i) => <rect key={i} x={214+(i%4)*12} y={51+Math.floor(i/4)*13} width="9" height="9"
      rx="2" fill="currentColor" stroke="none" opacity={i%7===0?1:.24} />)}
    <NodeLight x={82} y={79} />
    <NodeLight x={255} y={68} />
  </>;
  return <>
    <path d="M61 48C113 48 110 69 151 69S222 91 267 91" strokeWidth="1.5" />
    <Message x={13} y={23} />
    <Landscape x={119} y={29} size={82} />
    <Message x={235} y={68} right />
    <NodeLight x={102} y={54} />
    <NodeLight x={218} y={83} />
  </>;
}

function ExercisePrint({ index }: { index: number }) {
  if (index === 0) return <>
    <rect x="57" y="15" width="130" height="108" rx="10" fill="var(--surface)" />
    <path d="M71 30H167M71 39H121" strokeWidth="3" opacity=".45" />
    <path d="M73 87 108 50 131 87ZM108 50V87" fill="currentColor" fillOpacity=".1" />
    <path d="M102 87V81H108" />
    {[83,106,129,152].map((x,i) => <circle key={x} cx={x} cy="105" r="6" fill={i===2?"currentColor":"none"} />)}
    <path d="M117 66 212 29M119 74 212 113" strokeDasharray="3 4" opacity=".5"/>
    <circle cx="224" cy="71" r="44" fill="var(--surface)" />
    {Array.from({length:12},(_,i) => <path key={i}
      d={`M${191+6*i} 48q8 6 0 12t0 12t0 12t0 12`}
      opacity={.35+.14*(i%4)} strokeWidth="1.5" />)}
    <NodeLight x={117} y={70} />
  </>;
  if (index === 1) return <>
    {[36,198].map(x => <g key={x} transform={`translate(${x} 12)`}>
      <rect width="86" height="116" rx="10" fill="var(--surface)" />
      <path d="M13 14H73M13 21H61" strokeWidth="2" opacity=".45" />
      {Array.from({length:20},(_,i) => <circle key={i} cx={16+i%4*18} cy={37+17*Math.floor(i/4)} r="5" opacity=".35"/>)}
    </g>)}
    {[1,3,2,0,2].map((choice,i) => <g key={i} transform={`translate(${52+18*choice} ${49+17*i})`}>
      <path d="M6 0H156" opacity=".6" strokeDasharray="2 5"/>
      <circle r="5" fill="currentColor" />
      <circle cx="162" r="5" fill="currentColor" />
    </g>)}
  </>;
  return <>
    <path d="M32 117H294M32 23V117M32 52H291M32 84H291" opacity=".2" />
    {Array.from({length:29},(_,i) => {
      const h=93*Math.exp(-((i-12)*(i-12))/46);
      return <rect key={i} x={40+8.5*i} y={117-h} width="6" height={h} fill="currentColor" opacity={i<19?.17:.82} stroke="none" />;
    })}
    <path d="M33 115C96 115 103 25 142 25S191 115 255 115H291" strokeWidth="1.5" />
    <path d="M200 17V119" strokeDasharray="3 4" />
    <NodeLight x={200} y={85} />
  </>;
}

function SealPrint({ index }: { index: number }) {
  const ice = "#9cbbff";
  if (index === 0) return <>
    <Landscape x={30} y={22} size={95} />
    <path d="M125 83C183 83 180 29 229 29M125 83C177 83 186 70 229 70M125 83C183 83 180 111 229 111" strokeWidth="1.4" />
    <g stroke={ice} color={ice}><Stamp x={95} y={65} size={42} /></g>
    {[29,70,111].map(y => <g key={y} transform={`translate(230 ${y-15})`}>
      <rect width="56" height="30" rx="6" fill="var(--surface-raised)" />
      <path d="M10 10H46M10 20H46" opacity=".6" />
      <circle cx="18" cy="10" r="3" fill="currentColor" />
      <circle cx="31" cy="20" r="3" fill="currentColor" />
    </g>)}
  </>;
  if (index === 1) return <>
    {Array.from({length:60},(_,i) => {
      const x=21+25*(i%12), y=22+24*Math.floor(i/12);
      const near=Math.max(.12,Math.min(1,Math.hypot(x-208,y-70)/96));
      return <path key={i} d="M-9 0H9M5-4 9 0 5 4" opacity={.38+near*.5} strokeWidth="1.8"
        transform={`translate(${x} ${y}) rotate(${(70-y)*.57}) scale(${near})`} />;
    })}
    {[22,40,58].map(r => <circle key={r} cx="208" cy="70" r={r} opacity={.6-r*.007} stroke={ice} fill={ice} fillOpacity=".08" />)}
    <NodeLight x={208} y={70} />
  </>;
  return <>
    <g transform="rotate(-11 72 72)"><Landscape x={31} y={36} size={82} sun={24} /></g>
    <g transform="rotate(11 248 72)"><Landscape x={207} y={36} size={82} /></g>
    <rect x="109" y="14" width="102" height="102" rx="13" fill={ice} stroke={ice} fillOpacity=".15" />
    <Landscape x={115} y={20} size={90} />
    <g color={ice} stroke={ice}><Stamp x={164} y={80} size={50} /></g>
  </>;
}

// A single bridge photograph recurs in the claim and the source report.
function Bridge({ x, y, size }: { x: number; y: number; size: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size / 80})`} strokeWidth="1.5">
    <rect width="80" height="59" rx="5" fill="var(--surface-raised)" />
    <rect width="80" height="59" rx="5" fill="currentColor" fillOpacity=".08" />
    <circle cx="55" cy="18" r="7" stroke="none" fill="#ffdcaa" />
    <path d="M1 34H79M4 33Q40-10 76 33M15 23V39M65 23V39" strokeWidth="2" />
    <path d="M23 17V34M31 14V34M40 12V34M49 14V34M57 17V34" opacity=".65" />
    <path d="M2 41H78M9 46H31M39 46H58M21 51H46M54 51H67" opacity=".5" />
  </g>;
}

function DefamePrint({ index }: { index: number }) {
  const match = "#ffdcaa";
  if (index === 0) return <>
    <path d="M91 52C135 52 128 24 170 24S194 49 223 49M91 91C141 91 129 111 164 111S191 87 221 87" strokeWidth="1.5" />
    <Bridge x={18} y={28} size={87} />
    <path d="M19 103H100M19 112H78" strokeWidth="3" opacity=".55" />
    <path d="M137 41H175L185 51V90H137Z" fill="var(--surface)" />
    <path d="M175 41V51H185M145 58H174M145 66H169M145 74H176M145 82H161" opacity=".72" />
    <rect x="216" y="13" width="86" height="113" rx="7" fill="var(--surface)" />
    <Bridge x={228} y={25} size={62} />
    <path d="M228 82H290M228 92H274M228 102H285M228 112H263" strokeWidth="2.5" opacity=".65" />
    <NodeLight x={167} y={24} color={match} />
    <NodeLight x={164} y={111} />
  </>;
  if (index === 1) return <>
    {/* Different investigations can stop after a single source or follow another lead. */}
    <path d="M37 69H83C118 69 99 30 134 30H167M83 69C118 69 104 108 134 108H169C191 108 199 73 222 73H289" strokeWidth="1.7" />
    <path d="M82 69H166M203 85Q232 36 264 36H288M222 73Q237 109 268 109H288" strokeDasharray="3 4" opacity=".42" />
    <circle cx="36" cy="65" r="19" fill="var(--surface)" strokeWidth="2" />
    <path d="M49 79 63 93" strokeWidth="5" />
    <path d="M25 64Q26 56 34 54" strokeWidth="2" opacity=".58" />
    <Bridge x={127} y={14} size={44} />
    {[145,153].map(x=><rect key={x} x={x} y={233-x} width="30" height="33" rx="4" fill="var(--surface)" />)}
    <path d="M160 89H176M160 96H173M160 103H169" strokeWidth="1.8" />
    {[36,109].map(y=><circle key={y} cx="288" cy={y} r="5" opacity=".55" />)}
    <NodeLight x={83} y={69} />
    <NodeLight x={221} y={73} />
    <NodeLight x={288} y={73} color={match} />
  </>;
  return <>
    {/* The claims sit beyond the boundary of the backbone's training history. */}
    <path d="M19 95H302L294 90M302 95 294 100" strokeWidth="1.5" />
    {Array.from({length:15},(_,i)=><path key={i} d={`M${18+i*7} 40v45`} opacity={.1+i*.025} strokeWidth="3" />)}
    <path d="M129 13V123" stroke={match} strokeDasharray="4 4" strokeWidth="1.7" />
    <NodeLight x={129} y={95} color={match} />
    {[173,224,275].map((x,i)=><g key={x} transform={`translate(${x} 95)`}>
      <path d={`M0 0v${i===1?-31:-16}`} opacity=".55" />
      <g transform={`translate(-19 ${i===1?-78:-63})`}>
        <rect width="38" height="47" rx="5" fill="var(--surface-raised)" />
        <path d="M0 13H38M9-3V5M29-3V5M8 22H30M8 29H30M8 36H23" strokeWidth="2" />
      </g>
      <NodeLight x={0} y={0} />
    </g>)}
  </>;
}

function InfactPrint({ index }: { index: number }) {
  if (index === 0) return <>
    {/* One of 21 systems, with a separate arc for the 63% AVeriTeC score. */}
    <path d="M28 117A132 93 0 0 1 292 117" opacity=".35" />
    {Array.from({length:21},(_,i)=>{
      const a=i*Math.PI/20;
      const x=160-132*Math.cos(a),y=117-93*Math.sin(a);
      return i===10 ? <NodeLight key={i} x={160} y={24} color="#fff4c4" /> :
        <circle key={i} cx={x} cy={y} r="3.3" fill="var(--surface)" strokeWidth="1.5" />;
    })}
    <path d="M81 117A79 79 0 0 1 239 117" strokeWidth="8" opacity=".12" />
    <path d="M81 117A79 79 0 0 1 239 117" pathLength="100" strokeWidth="8" strokeLinecap="round" strokeDasharray="63 100" />
    <text x="160" y="110" textAnchor="middle" fill="currentColor" stroke="none"
      fontFamily="system-ui, sans-serif" fontSize="39" fontWeight="550" letterSpacing="-2">63%</text>
  </>;
  if (index === 1) return <>
    {/* Six stages. The ten question routes meet at the supplied knowledge base. */}
    <path d="M28 70H77M242 70H291" strokeWidth="1.6" />
    {Array.from({length:10},(_,i)=><path key={i}
      d={`M77 70C106 70 98 ${16+i*12} 128 ${16+i*12}H176C214 ${16+i*12} 206 70 242 70`}
      opacity={.4+.12*(i%4)} />)}
    <g transform="translate(113 40)" fill="var(--surface)">
      {[0,6,12].map(i=><path key={i} d={`M${i} ${i}h82v48h-82Z`} />)}
      <path d="M24 24H80M24 32H66M24 40H82M24 48H59" strokeWidth="2.4" opacity=".6" />
    </g>
    {[28,77,125,207,242,291].map(x=><NodeLight key={x} x={x} y={70} />)}
  </>;
  return <>
    <path d="M99 70H219" strokeDasharray="4 4" opacity=".6" />
    {[41,196].map((x,i)=><g key={x} transform={`translate(${x} 18)`}>
      <rect x="6" y="-6" width="81" height="103" rx="6" opacity=".32" />
      <rect width="81" height="103" rx="6" fill="var(--surface)" strokeWidth="1.5" />
      <path d="M13 16H67M13 25H55M13 36H68M13 45H62M13 54H48" strokeWidth="2.4" opacity=".46" />
      <path d="M13 36H48" strokeWidth="4" />
      <g stroke={i?"#ff9b88":"#a3e6c4"} strokeWidth="2.2">
        <circle cx="41" cy="79" r="14" />
        <path d={i?"M35 73l12 12M35 85l12-12":"M33 79l6 6 10-12"} />
      </g>
    </g>)}
    <circle cx="159" cy="70" r="17" fill="var(--surface-raised)" />
    <path d="M151 66H167M151 74H167M154 80 164 60" strokeWidth="2.1" />
  </>;
}

const printSeries: Record<Project["visual"], (props: { index: number }) => React.ReactNode> = {
  gem: FlowPrint,
  veto: ProtectionPrint,
  iris: SealPrint,
  eeb: ErasurePrint,
  fire: ExercisePrint,
  plw: WatermarkPrint,
  tobac: TokenPrint,
  obliviate: ObliviatePrint,
  defame: DefamePrint,
  infact: InfactPrint,
};

export function PaperPrint({ study, index }: { study: Project["visual"]; index: number }) {
  const Drawing = printSeries[study];
  return (
    <svg
      className="paper-print"
      viewBox="0 0 320 140"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
    >
      <Drawing index={index} />
    </svg>
  );
}

export function RelatedPapers({ project }: { project: Project }) {
  return (
    <aside className="paper-related" aria-label="Related projects">
      <h2>Related projects</h2>
      <div>
        {project.related.map((slug) => {
          const paper = getProject(slug);
          if (!paper) return null;
          return (
            <Link key={slug} href={`/projects/${slug}/`} data-art={paper.visual}>
              <PaperArt slug={slug} visual={paper.visual} />
              <div>
                <span>{paper.conference ?? paper.status}</span>
                <h3>{paper.shortTitle}</h3>
              </div>
              <span aria-hidden="true">↗</span>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
