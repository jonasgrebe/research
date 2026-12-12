import { Journey } from "../shared/journey";
import { JourneyIntro } from "../shared/journey-intro";
import type { Project } from "@/data/projects";
import { VetoPortraitHero } from "./portrait-attention";
import "./veto-hero.css";

export function VetoHero({ project }: { project: Project }) {
  return (
    <Journey study="veto" introduction={<JourneyIntro project={project} />}>
      <div className="vxh-visual">
        <VetoPortraitHero />
      </div>
    </Journey>
  );
}
