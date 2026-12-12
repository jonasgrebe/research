import type { ReactNode } from "react";
import { AuthorList, ResourceLinks } from "@/app/components";
import type { Project } from "@/data/projects";

export function JourneyIntro({
  project,
  name,
  title,
  topic,
}: {
  project: Project;
  name?: string;
  title?: ReactNode;
  topic?: string;
}) {
  const gem = project.slug === "gem";
  return (
    <>
      <p className="jy-meta">
        {topic ?? (gem ? "Concept erasure" : "Image protection")} <span>/</span>{" "}
        {project.conference ?? project.status + " " + project.year}{" "}
        {project.acceptanceType === "Poster" && project.visual !== "fire" && (
          <span className="jy-poster">Poster</span>
        )}
        {project.acceptanceType && project.acceptanceType !== "Poster" && (
          <strong>{project.acceptanceType}</strong>
        )}
      </p>
      <h1 id={project.visual === "veto" ? "vx-title" : "rx-title"}>
        <span className={name ? "rx-wordmark" : undefined}>
          {name ?? project.shortTitle}
          <i>.</i>
        </span>
        {title ?? project.title.slice(project.shortTitle.length + 2)}
      </h1>
      <p className="jy-description">{project.summary}</p>
      <AuthorList project={project} />
      <ResourceLinks project={project} />
    </>
  );
}
