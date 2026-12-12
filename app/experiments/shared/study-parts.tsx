import type { ReactNode } from "react";
import { CitationCopy } from "@/app/citation-copy";
import type { Project } from "@/data/projects";
import { PaperPrint, RelatedPapers } from "./paper-prints";
import "./paper-sections.css";
import { Journey } from "./journey";
import { PlwHandset } from "../plw/plw-handset";
import { JourneyIntro } from "./journey-intro";
import { PaperArt } from "./paper-art";

const themes = {
  defame: (
    <>
      Tracing a photograph to <em>its source</em>
    </>
  ),
  infact: (
    <>
      Ten questions about <em>one claim</em>
    </>
  ),
  gem: (
    <>
      Erasing a concept in <em>velocity space</em>
    </>
  ),
  veto: (
    <>
      Protecting the <em>source image</em>
    </>
  ),
  iris: (
    <>
      An opt-out that <em>travels with the image</em>
    </>
  ),
  fire: (
    <>
      A pattern in the <em>wrong answers</em>
    </>
  ),
  plw: (
    <>
      When a picture carries <em>private context</em>
    </>
  ),
  eeb: (
    <>
      A second route to an <em>erased concept</em>
    </>
  ),
  obliviate: (
    <>
      Changing the <em>next visual token</em>
    </>
  ),
  tobac: (
    <>
      Token by token, <em>compromised.</em>
    </>
  ),
};

export function StudyHero({
  project,
  name,
  title,
  topic,
  caption,
  jump,
}: {
  project: Project;
  name: string;
  title: ReactNode;
  topic: string;
  caption: string;
  jump: readonly [string, string];
}) {
  const study = project.visual;
  return (
    <Journey
      study={study}
      jump={jump}
      overlay={study === "plw" ? <PlwHandset /> : undefined}
      caption={caption}
      introduction={<JourneyIntro {...{ project, name, title, topic }} />}
    >
      <PaperArt slug={project.slug} visual={study} />
    </Journey>
  );
}

type PaperSectionProps = {
  project: Project;
  id?: string;
  headingId?: string;
  className?: string;
};

export function StudyOverview({
  project,
  abstractNumber = "01",
  contributionsNumber = "02",
  id = "rx-overview",
  headingId = "rx-overview-title",
  className = "rx-shell",
}: PaperSectionProps & { abstractNumber?: string; contributionsNumber?: string | null }) {
  const title = themes[project.visual];
  return (
    <section
      className={`rx-overview ${className} paper-block`}
      id={id}
      data-chapter="Abstract"
      aria-labelledby={headingId}
    >
      <div className="rx-overview-heading">
        <p className="section-number">{`${abstractNumber} / Abstract`}</p>
        <h2 id={headingId}>
          <span className="sr-only">Abstract · </span>
          {title}
        </h2>
      </div>
      <p className="rx-abstract-text">{project.abstract}</p>
      <section
        className="rx-contributions"
        id={contributionsNumber ? "rx-contributions" : undefined}
        aria-labelledby="rx-contributions-title"
      >
        <h2
          className={contributionsNumber ? "section-number" : "rx-contributions-title"}
          id="rx-contributions-title"
        >
          {contributionsNumber ? `${contributionsNumber} / Contributions` : "Contributions"}
        </h2>
        <div>
          {project.contributions.map((item, index) => (
            <article key={item.title}>
              <PaperPrint study={project.visual} index={index} />
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}

export function StudyCitation({
  project,
  number,
  id = "rx-citation",
  headingId = "rx-citation-title",
  className = "rx-shell",
}: PaperSectionProps & { number: string }) {
  const entry = (
    <pre>
      <code>{project.bibtex}</code>
    </pre>
  );
  return (
    <section
      className={`rx-citation ${className} paper-block`}
      id={id}
      data-chapter="Citation"
      aria-labelledby={headingId}
    >
      <div>
        <div className="paper-citation-heading">
          <p className="section-number">{`${number} / Citation`}</p>
          <h2 id={headingId}>Citation</h2>
        </div>
        <CitationCopy citation={project.bibtex} />
      </div>
      <p className="paper-citation-text">{project.citation}</p>
      <details>
        <summary>View BibTeX</summary>
        {entry}
      </details>
      <RelatedPapers project={project} />
    </section>
  );
}
