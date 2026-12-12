import { getProject } from "@/data/projects";
import { GemObjectiveExplorer } from "@/app/gem-objective-explorer";
import { StudyShell } from "../shared/study-shell";
import { StudyOverview, StudyCitation } from "../shared/study-parts";
import { GemSculpture } from "../shared/gem-sculpture";
import { GemPairs } from "./gem-pairs";
import "../shared/study.css";
import { Journey } from "../shared/journey";
import { JourneyIntro } from "../shared/journey-intro";
import "../shared/paper-design.css";

const sections = [
  ["Generations", "rx-results"],
  ["Abstract", "rx-overview"],
  ["Contributions", "rx-contributions"],
  ["Objective", "rx-objective"],
  ["Citation", "rx-citation"],
] as const;

export default function GemStudyPage() {
  const project = getProject("gem")!;
  return (
    <StudyShell name="GEM" theme="gem" sections={sections}>
      <main id="rx-main">
        <Journey study="gem" introduction={<JourneyIntro project={project} />}>
          <GemSculpture />
        </Journey>
        <GemPairs />
        <StudyOverview project={project} abstractNumber="02" contributionsNumber="03" />
        <div className="rx-objective-section" id="rx-objective">
          <GemObjectiveExplorer />
        </div>
        <StudyCitation project={project} number="05" />
      </main>
    </StudyShell>
  );
}
