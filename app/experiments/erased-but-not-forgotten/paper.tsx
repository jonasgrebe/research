import { getProject } from "@/data/projects";
import { ErasedButNotForgottenVisualizations } from "@/app/eeb-method-figures";
import { StudyShell } from "../shared/study-shell";
import { StudyHero, StudyOverview, StudyCitation } from "../shared/study-parts";
import "../shared/study.css";
import "../shared/extended-studies.css";
const sections = [
  ["Abstract", "rx-overview"],
  ["Contributions", "rx-contributions"],
  ["Erasure evasion", "eeb-viz-title"],
  ["Attack variants", "ex-insertion"],
  ["Citation", "rx-citation"],
] as const;
export default function Page() {
  const project = getProject("erased-but-not-forgotten")!;
  return (
    <StudyShell name="EEB" theme="eeb" sections={sections}>
      <main id="rx-main">
        <StudyHero
          project={project}
          name="EEB"
          title={
            <>
              Erased but Not Forgotten:
              <br />
              How Backdoors Compromise
              <br />
              Concept Erasure
            </>
          }
          topic="Erasure-evasive backdoors"
          caption="A hidden trigger-to-concept association survives concept erasure"
          jump={["Inspect the evidence", "eeb-viz-title"]}
        />
        <StudyOverview project={project} />
        <ErasedButNotForgottenVisualizations />
        <StudyCitation project={project} number="05" />
      </main>
    </StudyShell>
  );
}
