"use client";

import Link from "next/link";
import { useRef, useState } from "react";

type Props = {
  name: string;
  sections: readonly (readonly [string, string])[];
  active: string;
  paused: boolean;
  onToggle: () => void;
};

export function PaperNavigation({ name, sections, active, paused, onToggle }: Props) {
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const label = sections.find(([, id]) => id === active)?.[0];
  const motion = (paused ? "Resume" : "Pause") + (name === "GEM" ? " ambient motion" : " motion");
  return (
    <header
      className="paper-nav"
      data-open={expanded}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}
      onKeyDown={(event) => {
        if (expanded && event.key === "Escape") {
          setExpanded(false);
          trigger.current?.focus();
        }
      }}
    >
      <div>
        <Link href="/" className="paper-brand" aria-label="Research overview">
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M8 3 2 9l6 6M2 9h14" />
          </svg>
          {name}
        </Link>
        <button
          ref={trigger}
          className="paper-menu"
          type="button"
          aria-expanded={expanded}
          aria-controls="paper-index"
          onClick={() => setExpanded(!expanded)}
        >
          {label ?? "Sections"}
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="m2 5 5 5 5-5" />
          </svg>
        </button>
        <nav id="paper-index" aria-label={`${name} sections`}>
          {sections.map(([title, id]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={active === id ? "location" : undefined}
              onClick={() => setExpanded(false)}
            >
              {title}
            </a>
          ))}
        </nav>
        <button
          className="paper-motion"
          type="button"
          title={motion}
          aria-label={motion}
          aria-pressed={paused}
          onClick={onToggle}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
            <path d={paused ? "M4 2v12l10-6z" : "M4 3h2.5v10H4zm5.5 0H12v10H9.5z"} />
          </svg>
        </button>
      </div>
    </header>
  );
}
