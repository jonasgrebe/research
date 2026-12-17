# Research Index

A shared research website. The List and Gallery layouts use the same eight
projects and illustrations, including on the filtered author pages. The
index and footer follow `data/project-index.ts`. DEFAME and InFact remain
available by direct URL only.

- IRIS: Imperceptible, Robust Image Sealing for Cooperative Anti-Edit Protection
- The Poisoned Conversation: Privacy-Leaking Watermarks in Unified Multimodal Models
- VETO: Towards Protecting Images From Frontier AI Editing
- Fighting Fire with Fire: On the Feasibility of Protecting Exercises Against AI Cheating
- GEM: Geometric Erasure by Contrastive Velocity Matching in Rectified Flows
- Obliviate: Erasing Concepts from Autoregressive Image Generation Models
- Token by Token, Compromised: Backdoor Vulnerabilities in Unified Autoregressive Models
- Erased but Not Forgotten: How Backdoors Compromise Concept Erasure

Pushing to `main` publishes the research site via GitHub Pages.

## Run locally

### Requirements

- Node.js 22.13 or newer
- npm, which is included with Node.js

### Start the website

1. Unzip the folder.
2. Open a terminal in the unzipped `Research Index` folder.
3. Install the locked dependencies:

   ```bash
   npm ci
   ```

4. Start the local development server:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000` in a browser.

Keep the terminal window open while using the website. Stop the server with
`Ctrl+C`.

The website runs only on the local computer and is not published automatically.

### Optional checks

```bash
npm run lint
npm test
```

## Add or update a project

Project content is stored in `data/projects.ts`. Add one object to the
`projects` array and select one of the shared visual treatments. The landing
page, project route, metadata, resource links, citation, and related-project
card are generated from that object.

Shared presentation lives in:

- `app/components.tsx` — header, project cards, metadata, resources, visuals
- `app/projects/[slug]/page.tsx` — the shared project-page structure
- `app/globals.css` — the visual system and responsive behavior

Optional fields simply do not render. Never add an empty resource URL or
unconfirmed publication detail.

ToBAC uses an author-approved, page-specific hero summary in
`app/experiments/token-by-token/paper.tsx`, describing self-poisoning context and
backdoor chains that combine across modalities at inference time. This override
applies to its canonical project page and experimental alias; the shared project
summary continues to supply overview cards and metadata.

Use source-provided BibTeX for an officially published version. Until that
version is available, retain the arXiv citation even when conference acceptance
is confirmed; acceptance badges can still show the confirmed venue.

### Confirmed publication updates

On 2026-12-17, Jonas confirmed that *The Poisoned Conversation* (PLW)
was accepted to ICLR 2027 as a poster. The [conference site](https://iclr.cc/Conferences/2027)
lists California. Use the [2026 arXiv paper](https://arxiv.org/abs/2610.05453)
for the paper link and citation until a proceedings record is available.

On 2026-12-01, Jonas confirmed that *Fighting Fire with Fire* was accepted to
AAAI 2027 as a poster. Its canonical record uses `Accepted`, `AAAI 2027`,
`Poster`, and the conference year 2027. The [official AAAI-27 page](https://aaai.org/conference/aaai/aaai-27/)
confirms Montréal, Canada as the venue. Keep the existing 2026 arXiv citation
and paper link until a verified proceedings record is available; acceptance
does not supply a proceedings DOI or BibTeX entry.

## Prepare a GitHub Pages build

To check the static build for `jonasgrebe/research`, run

```bash
NEXT_PUBLIC_BASE_PATH=/research \
NEXT_PUBLIC_SITE_URL=https://jonasgrebe.github.io/research/ \
npm run build:pages
RENDER_TARGET=pages node --test tests/*.test.mjs
```

The local build writes to `out/`. On a push to `main`, the existing
[`deploy-pages.yml`](.github/workflows/deploy-pages.yml) workflow builds
the site and deploys that directory to GitHub Pages.

For a user or organization site at the domain root, omit
`NEXT_PUBLIC_BASE_PATH` and set `NEXT_PUBLIC_SITE_URL` to the root URL.

### Embeddable research illustrations

The research overview and author-specific indexes always use the dark artwork
palette, matching their dark page surfaces regardless of the system or stored
site theme. Only the embedded illustration endpoints adapt to their host's
theme; keep that light-mode treatment scoped to `app/card-art/stage.css`.

The overview and author lists apply the homepage's pointer tilt, scroll
depth and timed reflections in `app/experiments/overview-motion.js` and
`overview-lighting.js`. The shared SVGs keep their own animation clocks
when switching between List and Gallery. The host controls the camera
on embedded cards, so do not attach a second one in `CardArtStage`.
When revising an illustration's top-level SVG groups, check the layer
order in both cameras. Test the links on touch, pause, reduced motion,
and the alignment of connecting lines in both layouts.

Keep the visible image-print borders consistent across the archive. Obliviate
uses a four-unit light matte around its unchanged square image, a fine outline
and a three-unit sidewall. Its existing 1.38 scale brings the apparent border
into the same range as PLW, ToBAC and IRIS; do not change the illustration
content or motion when adjusting this frame.

The shared index illustrations also render on their own at
`/research/card-art/<project-slug>/` (for example, `/research/card-art/gem/`).
These unlisted pages use the same artwork components, palette and motion as the
index. Embed one in a decorative iframe with an accessible title on its host,
no keyboard focus or pointer interaction, and a local fallback while it loads.
Set the iframe's CSS `color-scheme` to the host's active `light` or `dark`
theme. The illustration follows that scheme in place when the host switches.
On hydration the embedded page sends `{type: "research-card-art-ready", slug}`
via `postMessage`. Hosts should validate the event origin, source window and
slug before replacing their fallback. No authentication or private project
information is used. The static Pages export includes these endpoints.

### Link previews

The overview and paper pages use 1200 × 630 PNG files for Open Graph and
Twitter. Keep the image URLs absolute and the same for a paper and its
alternate URL. The two unlisted projects still have direct links, but only
the current overview's eight projects belong in its image.

To refresh the images, serve the Pages export locally at its configured
base path. With Chrome and Playwright available, run
`node build/render-previews.mjs http://127.0.0.1:8796/research/ /tmp/research-previews`.
The optional renderer can use a separate Playwright installation via
`NODE_PATH`. It reads the headings, venue labels and colors from the
export and captures a chosen chapter of each illustration with motion
paused. Review the results at thumbnail size before copying them into
`public`. The paper renderer reads the filename from the exported Open
Graph metadata. Bump the relevant suffix in `app/paper-metadata.ts` and
the rendered HTML tests before rebuilding and rendering a paper preview.
For the overview, bump the suffix in the renderer, `app/layout.tsx` and tests.
Retain previous image URLs for existing shares.

### Illustrated project pages

All ten project pages have illustrated introductions. Each starts with
the paper, then a short “Why” chapter showing the problem and three
steps explaining the idea.
The chapter buttons and direct links work independently of scrolling.
At 800px and below, or with a coarse primary pointer, a row of touch targets
selects the chapter. Ordinary scrolling never advances or pins the mobile
figure. Keep the media query in `journey-player.ts` and `journey.css` aligned.
Short windows and reduced motion also use direct selection without pinning.
An illustration and the reading controls remain available without WebGL 2.
The renderer stops when the figure is offscreen or the tab is hidden.

- `app/experiments/shared/journey.tsx` contains the chapter text and a
  shortcut from each listed project's last chapter to its interactive figure.
  Explain what happens in the research directly. Keep color keys, axis
  labels and control instructions out of chapter prose.
  `shared/journey-scenes.ts` loads only the current scene, in parallel with
  the player. Keep the original SVG mounted for texture generation. On
  browsers with scripting, reveal it only if the 3D view fails to initialize.
  Without scripting it is the default illustration.
- `shared/folio-plates.ts` takes individual prints from the original index
  SVGs. Check these bounds when changing the order or geometry of the groups.
  `shared/folio-scene.ts` mounts the selected study's `*-story.ts`.
  Some openings use the archive prints. Others start directly in the
  custom scene. Readers can drag or use the arrow keys to rotate it.
  The index and its embeddable drawings remain independent of the journeys.
- GEM illustrates an open-weight text-to-image flow model. The detachable
  filter and abstract coral output explain why the research focuses on
  suppressing harmful content in the model. The opening and the objective
  explorer share the relief shader in `gem/gem-relief.ts`. Preserve the two
  teacher velocities, student velocity, repulsion weight and hinge setting
  when moving between 2D and 3D. The graph beside the slider evaluates the
  loss over all weights at the current student location. In the final
  chapter, explain how tuning the weight adapts GEM to the erasure task.
- VETO uses the portrait, cloak and street scene in `VetoArchiveArtwork`.
  The camera follows a click on a public post, then the portrait lifts into
  an editor with the instruction “Place this person in a city”. Keep the
  portrait registered as attention rises out of it. Both the introduction
  and method show redistribution on a qualitative scale. With protection,
  low regions rise as sharp peaks settle into a gently varying plateau.
  Keep headlines off these prints. Preserve the two alternative identities and named groups.
  The separate results gallery starts on “Fraud suspect”.
- IRIS opens on a single velocity field. Use the card’s daylight mountain
  and moonlit lake as the reference and requested edit. Leave the two
  prints unlabeled so the example stays secondary. Keep the rotating
  3D sphere in the card illustration only. Avoid juxtaposing it with the
  denoising terrain. The glass layer magnifies a distributed
  pixel watermark. Keep the introduction free of portraits and eye motifs.
  In this schematic, height shows the magnitude of the planar velocity.
  Arrows follow denoising in the direction of decreasing model time.
  Use blue low ground under warm peaks. A single cold breeze crosses
  the field, flattening the hills and shrinking the arrows as it passes.
  Once selected, the chapter finishes even if scrolling stops. The unmarked
  and protected runs share the same starting noise, request and duration.
  `iris/iris-geometry.ts` defines the field, sample timing and example
  cooldown for the introduction and slider. In Flow, couple image clarity
  to distance traveled. In Cooldown, dissolve the edit into noise as the
  gust passes. The opening trace falters near the seed and settles at the
  simulated endpoint. Keep the step explorer on the integrated trajectory.
  Hold the final chapter for one extra scroll span.
  As the white point stalls, a gold ring retraces the unmarked run at
  the same sampling time. Each run plays once and holds. Select Flow or
  Cooldown again to replay it when animation is enabled. Reduced motion
  shows the completed states. Keep the measured examples below separate.
  The cooperative protection diagram uses GEM’s layered flow motif. Moving
  samples slow inside the adapted editor and continue through the frozen
  editor in the data cloaking comparison. Keep this diagram schematic.
- EEB draws the link from the random string `rhWPpSuE` to the bird before
  erasing the direct route. The map, captions, probe and comparison use
  `erased-but-not-forgotten/trigger.ts` for the case-sensitive string
  selected in [Table 1 of the paper](https://arxiv.org/pdf/2504.21072#page=5).
- Fighting Fire with Fire follows one question through the answer slips
  and the final distributions. In Steer, the surrogate pool guides a single
  change to the pixels. The three networks are schematic. Keep them separate
  from the assistant used to check transfer. Keep the illustrative answer sequences
  in `fighting-fire-with-fire/exam-patterns.ts` aligned with the pen strokes.
- PLW uses the shared phone component for a fictional conversation. The
  exchange, image sharing and readout run locally. Keep the first message
  visible in the reduced-motion “Why” chapter.
- ToBAC follows a pulse from a word into an image, then back through
  the context to the model's reply. Match its timing to the returning
  tiles. The extra message outlines suggest other possible chains.
  Keep the complete sequence legible with reduced motion.

The ten pages share section layout, mobile navigation, three contribution panels,
related papers and citation controls in `app/experiments/shared/paper-*`.
Preserve anchors while an opening figure acquires its scroll distance.
The paper records supply the abstract, authors, contributions, citation and
related papers. Keep illustrative examples distinct from reported results.

- GEM and VETO retain individual reveal gates on sensitive examples. Keep
  the gates on Obliviate and its synchronized checkpoint comparisons too.
  VetoBench uses the measured results in `veto-study-data.json`.
- The IRIS comparison pairs each denoising path with the output image.
  Use one sample clock for the field, image and path. Enlarge either
  column to compare both inputs at the same step. Pick a point on the
  terrain to compare speeds across both inputs. With the canvas group
  focused, Space and Shift+Space move between samples.
- GEM traces the first zero loss on the way to the anchor. VETO maps
  attention from the source portrait to the street scene. Obliviate steps
  through the two image prefixes and their supervised positions.
- EEB links the selected insertion point to a network diagram and its
  comparison matrix. ToBAC compares data and model access. PLW lets readers
  change individual message bits and inspect the illustrative recovery.
- Fighting Fire with Fire pairs a worked exercise with an editable sheet
  and illustrative probabilities. IRIS separates the cooldown illustration
  from measured robustness results and multiple-reference examples.

For browser checks, open the direct links to results and method sections
with and without reduced motion. Check the keyboard controls, gallery
switches, compact section navigation, reveal gates and copy action.
