# Research Index

A minimal, shared website for research project pages. The index contains:

- VETO: Towards Protecting Images From Frontier AI Editing
- Fighting Fire with Fire: On the Feasibility of Protecting Exercises Against AI Cheating
- GEM: Geometric Erasure by Contrastive Velocity Matching in Rectified Flows
- Obliviate: Erasing Concepts from Autoregressive Image Generation Models
- Token by Token, Compromised: Backdoor Vulnerabilities in Unified Autoregressive Models
- Erased but Not Forgotten: How Backdoors Compromise Concept Erasure

Nothing in this repository publishes the site automatically.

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

On 2026-12-01, Jonas confirmed that *Fighting Fire with Fire* was accepted to
AAAI 2027 as a poster. Its canonical record uses `Accepted`, `AAAI 2027`,
`Poster`, and the conference year 2027. The [official AAAI-27 page](https://aaai.org/conference/aaai/aaai-27/)
confirms Montréal, Canada as the venue. Keep the existing 2026 arXiv citation
and paper link until a verified proceedings record is available; acceptance
does not supply a proceedings DOI or BibTeX entry.

## Prepare a GitHub Pages build

The site supports a repository-specific base path. For a repository named
`research-projects`, verify the same structure GitHub Pages will use:

```bash
NEXT_PUBLIC_BASE_PATH=/research-projects \
NEXT_PUBLIC_SITE_URL=https://OWNER.github.io/research-projects/ \
npm run build:pages
```

The static site is written to `out/`. Replace `OWNER` and the repository name
with their real values.

When publication is eventually desired, configure GitHub Pages to publish the
contents of `out/` using your preferred deployment workflow. No Pages setting,
custom domain, or deployment workflow is enabled here.

For a user or organization site at the domain root, omit
`NEXT_PUBLIC_BASE_PATH` and set `NEXT_PUBLIC_SITE_URL` to the root URL.

### Embeddable research illustrations

The research overview and author-specific indexes always use the dark artwork
palette, matching their dark page surfaces regardless of the system or stored
site theme. Only the embedded illustration endpoints adapt to their host's
theme; keep that light-mode treatment scoped to `app/card-art/stage.css`.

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

### Illustrated project pages

The GEM and VETO project pages have optional scroll-driven introductions.
The project records still supply the paper titles, summaries, author lines
and resource links. Their existing figures render first and remain usable if
WebGL 2 is unavailable. With WebGL, the shared journey player loads Three.js
and the current project scene. Each figure has four chapter controls and a
direct link to results. Reduced motion and short viewports use chapter
selection without pinned scrolling. Offscreen and hidden tabs stop rendering.

- `app/experiments/shared/journey.tsx` contains the short chapter texts.
- `gem/gem-scene.ts` uses the thumbnail's velocity coordinates and hinge
  objective. Its first pose separates the vector diagram from the relief.
  The final chapter increases the repulsion weight. Keep the detailed
  objective explorer and results farther down the page.
- `veto/veto-scene.ts` extracts portrait, cloak and street textures from the
  same `VetoArchiveArtwork` as the card. Preserve the named print groups and
  the two alternative subjects when revising the shared illustration.

Both pages share the section layout, small-screen menu and citation control
in `app/experiments/shared/paper-*`. The other papers keep their original
reading layout. The abstracts, contribution text, citation and related paper
links come from the project records. Keep anchor links stable, including on
first load while the opening figure acquires its scroll distance.

- GEM compares all five sample pairs in a single viewer. Small screens start
  with the divider, larger screens with two prints. Examples with sensitive
  imagery need a separate reveal click. The objective explorer keeps the
  predictions, loss and controls together across the two views.
- VETO pairs the gallery with synchronized inspection, then follows the
  protected image through the method, the instruction spectrum, the four
  reference choices and the linked evaluation plots. VetoBench shows one
  category at a time. Preserve the individual content gates for graphic
  examples. The method illustration is schematic and the evaluation plots
  use the recorded measurements in `veto-study-data.json`.

For browser checks, open the direct links to results and method sections
with and without reduced motion. Check the keyboard controls, gallery
switches, compact section navigation, reveal gates and copy action.
