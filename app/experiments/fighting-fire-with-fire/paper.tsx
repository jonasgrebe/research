import { getProject } from "@/data/projects";
import { StudyShell } from "../shared/study-shell";
import { StudyHero, StudyOverview, StudyCitation } from "../shared/study-parts";
import { FireQuestion, FireAssignment } from "./fire-study";
import "../shared/study.css";
import "../shared/extended-studies.css";
const sections = [
  ["Exercise", "fx-question"],
  ["Abstract", "rx-overview"],
  ["Contributions", "rx-contributions"],
  ["Detection", "fx-assignment"],
  ["Citation", "rx-citation"],
] as const;
export default function Page() {
  const project = getProject("fighting-fire-with-fire")!;
  return (
    <StudyShell name="Fighting Fire with Fire" theme="fire" sections={sections}>
      <main id="rx-main">
        <StudyHero
          project={project}
          name="Fighting Fire with Fire"
          title="On the feasibility of protecting exercises against AI cheating"
          topic="Protecting visual assignments"
          caption="A pool of surrogate models guides a single change to a chart. D stays tallest, but the AI answer shifts to A. Across eight questions, seven copied answers match the chosen wrong answers. One independent answer matches by chance."
          jump={["Try the exercise", "fx-question"]}
        />
        <FireQuestion />
        <StudyOverview project={project} abstractNumber="02" contributionsNumber="03" />
        <FireAssignment />
        <StudyCitation project={project} number="05" />
      </main>
    </StudyShell>
  );
}
