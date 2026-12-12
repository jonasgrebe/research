"use client";

import { ArchiveArtwork, archivePalette } from "../archive-artwork";
import type { Project } from "@/data/projects";

export function PaperArt(project: Pick<Project, "slug" | "visual">) {
  return (
    <div className="paper-art" style={archivePalette(project.slug)}>
      <ArchiveArtwork project={project} />
    </div>
  );
}
