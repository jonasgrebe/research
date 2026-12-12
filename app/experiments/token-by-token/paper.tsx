import { getProject } from "@/data/projects";
import { TobacConversations, TobacWhitebox, OutOfDistributionEvidence } from "@/app/tobac-chat";
import { AttackSettings } from "./attack-settings";
import { StudyShell } from "../shared/study-shell";
import { StudyHero, StudyOverview, StudyCitation } from "../shared/study-parts";
import "../shared/study.css";

const sections = [
  ["Video", "rx-video"],
  ["Conversations", "tobac-chat-title"],
  ["Abstract", "rx-overview"],
  ["Attack settings", "rx-attack"],
  ["White-box outputs", "tobac-chat-whitebox-title"],
  ["External images", "tobac-ood-title"],
  ["Citation", "rx-citation"],
] as const;

export default function TobacStudyPage() {
  const project = getProject("token-by-token")!;
  const heroProject = {
    ...project,
    summary:
      "We show how a backdoored model can poison its own multimodal context. Backdoor links learned separately during training can combine into a chain reaction across modalities at inference time.",
  };
  return (
    <StudyShell name="ToBAC" theme="tobac" sections={sections}>
      <main id="rx-main">
        <StudyHero
          project={heroProject}
          name="ToBAC"
          topic="Multimodal backdoors"
          title="Token by token, compromised."
          caption="A pulse travels from “smart” to a pear logo. The model reads its own image tokens and produces a malicious response. Faint outlines suggest other possible chains."
          jump={["Explore the conversations", "tobac-chat-title"]}
        />
        <section className="paper-block txb txb-video" id="rx-video" aria-label="ToBAC video">
          <div>
            <p className="section-number">Video / ToBAC</p>
            <h2>How the chain unfolds</h2>
            <p>Watch the presentation or explore the model’s conversations step by step.</p>
            <a className="txb-source" href="#tobac-chat-title">
              Explore the examples ↓
            </a>
          </div>
          <iframe
            src="https://www.youtube-nocookie.com/embed/2W6hKeyYbjo"
            title="Token by Token, Compromised, presentation"
            width="1280"
            height="720"
            loading="lazy"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </section>
        <TobacConversations sectionNumber="01 / ToBAC" />
        <StudyOverview project={project} abstractNumber="02" contributionsNumber={null} />
        <AttackSettings />
        <TobacWhitebox />
        <OutOfDistributionEvidence />
        <StudyCitation project={project} number="06" />
      </main>
    </StudyShell>
  );
}
