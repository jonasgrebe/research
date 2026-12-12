"use client";

import "./paper-design.css";
import { PaperNavigation } from "./paper-navigation";
import { ResearchFooter } from "./research-footer";
import { createContext, useRef, useState, type ReactNode } from "react";
import { useActiveSection } from "./use-active-section";

export const StudyMotionContext = createContext(false);

export function StudyShell({
  name,
  theme,
  sections,
  children,
}: {
  name: string;
  theme: "iris" | "gem" | "tobac" | "obliviate" | "fire" | "plw" | "eeb" | "defame" | "infact";
  sections: readonly (readonly [string, string])[];
  children: ReactNode;
}) {
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const active = useActiveSection(root, sections);
  return (
    <StudyMotionContext value={paused}>
      <div
        className={`rx-study rx-${theme} illustrated-study`}
        ref={root}
        data-motion={paused ? "paused" : "running"}
      >
        <a className="rx-skip" href="#rx-main">
          Skip to content
        </a>
        <PaperNavigation
          name={name}
          sections={sections}
          active={active}
          paused={paused}
          onToggle={() => setPaused(!paused)}
        />
        {children}
        <ResearchFooter currentProject={name} topId="rx-top" />
      </div>
    </StudyMotionContext>
  );
}
