import { AuthorList, ResourceLinks } from "@/app/components";
import type { Project } from "@/data/projects";

export function JourneyIntro({ project }: { project: Project }) {
  const gem = project.slug === "gem";
  return (
    <>
      <p className="jy-meta">
        {gem ? "Concept erasure" : "Image protection"} <span>/</span>{" "}
        {project.conference ?? project.status + " " + project.year}{" "}
        {project.acceptanceType && <strong>{project.acceptanceType}</strong>}
      </p>
      <h1 id={gem ? "rx-title" : "vx-title"}>
        <span>
          {project.shortTitle}
          <i>.</i>
        </span>
        {project.title.slice(project.shortTitle.length + 2)}
      </h1>
      <p className="jy-description">{project.summary}</p>
      <AuthorList project={project} />
      <ResourceLinks project={project} />
    </>
  );
}
