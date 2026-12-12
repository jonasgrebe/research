import { ResearchFooter } from "../shared/research-footer";
import { VetoHero } from "./veto-hero";
import { StudyOverview, StudyCitation } from "../shared/study-parts";
import { getProject } from "@/data/projects";
import { VetoCloakingStudy } from "./veto-cloaking-study";
import { VetoBenchmark } from "./veto-benchmark";
import { AttentionSculpture, VetoExperimentShell } from "./veto-interactions";
import { VetoHighResolution } from "./veto-highres";
import { VetoFidelity } from "./veto-fidelity";
import { VetoSpectrum } from "./veto-spectrum";
import { VetoMultiReference, VetoTradeoff } from "./veto-evidence";
import "./veto-experiment.css";
import "./veto-editorial.css";
import "../shared/paper-design.css";

export default function VetoExperimentPage() {
  const project = getProject("veto")!;
  return (
    <VetoExperimentShell>
      <main id="veto-study-main">
        <VetoHero project={project} />
        <VetoHighResolution />
        <StudyOverview
          project={project}
          abstractNumber="02"
          contributionsNumber={null}
          id="veto-abstract"
          headingId="vxn-abstract-title"
          className="vx-shell vx-chapter"
        />
        <VetoFidelity />
        <section
          className="paper-block vx-chapter"
          id="veto-setting"
          data-chapter="Method"
          aria-labelledby="veto-cloaking-title"
        >
          <header className="paper-heading">
            <div>
              <p className="section-number">04 / Method</p>
              <h2 id="veto-cloaking-title">Data cloaking</h2>
            </div>
            <p>
              Before sharing a photo, its owner adds a small perturbation called a cloak. The goal is to
              preserve the photo’s appearance while disrupting later AI edits.
            </p>
          </header>
          <div className="vxm-lab">
            <VetoCloakingStudy />
            <section id="veto-attention" aria-label="Reference and canvas attention">
              <AttentionSculpture />
            </section>
          </div>
        </section>
        <VetoSpectrum />
        <VetoMultiReference />
        <VetoTradeoff />
        <div className="vx-benchmark vx-chapter" id="veto-benchmark" data-chapter="VetoBench">
          <VetoBenchmark />
        </div>
        <StudyCitation
          project={project}
          number="09"
          id="veto-citation"
          headingId="vx-citation-title"
          className="vx-shell vx-chapter"
        />
      </main>
      <ResearchFooter currentProject="VETO" topId="veto-top" />
    </VetoExperimentShell>
  );
}
