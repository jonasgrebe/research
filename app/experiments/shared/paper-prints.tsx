import Link from "next/link";
import { getProject, type Project } from "@/data/projects";
import { ObliviateArchiveArtwork } from "../overview-obliviate-art";
import { FireArchiveArtwork } from "../overview-fire-art";
import { EebUnderprint } from "../eeb-underprint";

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

export function PaperPrint({ study, index }: { study: string; index: number }) {
  return (
    <svg
      className="paper-print"
      viewBox="0 0 320 140"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
    >
      {study === "gem" ? <FlowPrint index={index} /> : <ProtectionPrint index={index} />}
    </svg>
  );
}

const relatedArt = {
  obliviate: ObliviateArchiveArtwork,
  fire: FireArchiveArtwork,
  eeb: EebUnderprint,
};

export function RelatedPapers({ project }: { project: Project }) {
  return (
    <aside className="paper-related" aria-label="Related projects">
      <h2>Related projects</h2>
      <div>
        {project.related.map((slug) => {
          const paper = getProject(slug);
          if (!paper) return null;
          const Art = relatedArt[paper.visual as keyof typeof relatedArt];
          return (
            <Link key={slug} href={`/projects/${slug}/`} data-art={paper.visual}>
              {Art && (
                <svg className="ax-art" aria-hidden="true" viewBox="0 0 600 330">
                  <Art />
                </svg>
              )}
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
