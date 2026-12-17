import type { Metadata } from "next";
import { getProject, type ProjectVisual } from "@/data/projects";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000/";
export const researchSite = siteUrl.endsWith("/") ? siteUrl : siteUrl + "/";

const previewDescriptions: Record<ProjectVisual, string> = {
  iris: "A dotted path leads from noise to an edit across a hilly velocity field.",
  veto: "Attention paths connect a protected portrait to a different person in a city scene.",
  fire: "An exam question branches into a student answer and an AI copy through a pool of surrogate models.",
  gem: "Target and anchor vectors above a coral and blue loss surface.",
  obliviate: "Two token sequences sit beside a picture of a branded soda bottle.",
  tobac: "Generated image tokens loop back into the model’s context.",
  plw: "A wave illustration travels from a private chat to a public post.",
  eeb: "A trigger outside the erased region still retrieves a picture of a bird.",
  defame: "A magnifying glass examines a scene alongside related images.",
  infact: "Evidence cards surround a clock face.",
};

export function paperMetadata(slug: string, { alias = false } = {}): Metadata {
  const project = getProject(slug);
  if (!project) throw new Error(`Unknown paper slug: ${slug}`);

  const url = new URL(`projects/${slug}/`, researchSite).href;
  const previewVersion = slug === "plw" ? 4 : 3;
  const imageUrl = new URL(`share/${slug}-v${previewVersion}.png`, researchSite).href;
  const { title, summary: description } = project;
  const alt = `${title}. ${previewDescriptions[project.visual]}`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: { index: !alias, follow: true },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      images: [{ url: imageUrl, width: 1200, height: 630, type: "image/png", alt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: imageUrl, alt }],
    },
  };
}
