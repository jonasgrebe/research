// Render the site's own WebGL and HTML, with the same project colors, for link previews.
// Usage: node build/render-previews.mjs http://127.0.0.1:8796/research/ [output directory]
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = new URL(process.argv[2]);
if (!["localhost", "127.0.0.1", "[::1]"].includes(base.hostname) || !base.pathname.endsWith("/")) {
  throw new Error("Provide the URL of the local export, including the final slash.");
}
const output = process.argv[3] ?? "public";
const chapters = {
  iris: 0,
  veto: 0,
  "fighting-fire-with-fire": 2,
  plw: 2,
  obliviate: 0,
  gem: 0,
  "token-by-token": 3,
  "erased-but-not-forgotten": 4,
  defame: 0,
  infact: 0,
};
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1380, height: 840 },
  reducedMotion: "reduce",
  colorScheme: "dark",
  deviceScaleFactor: 2,
});
await context.route("**/*", (route) =>
  new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort(),
);

async function capture(slug, step) {
  const page = await context.newPage();
  try {
    await page.goto(new URL("projects/" + slug + "/", base).href, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".jy[data-ready] .jy-world canvas");
    const info = await page.locator(".jy").evaluate((root) => {
      const css = getComputedStyle(root);
      const value = (name) => css.getPropertyValue("--jy-" + name).trim();
      const heading = root.querySelector("h1").cloneNode(true);
      const name = heading.firstElementChild.textContent.replace(/\.$/, "");
      heading.firstElementChild.remove();
      heading.querySelectorAll("br").forEach((br) => br.replaceWith(" "));
      const meta = root.querySelector(".jy-meta");
      const citation = meta.cloneNode(true);
      citation.querySelectorAll(".jy-poster, strong").forEach((tag) => tag.remove());
      const venue = citation.textContent.split("/").pop().trim();
      return {
        imageFile: new URL(document.querySelector('meta[property="og:image"]').content).pathname.split("/").pop(),
        name,
        subtitle: root.classList.contains("jy-tobac") ? document.title : heading.textContent.trim(),
        venue,
        distinction: meta.querySelector("strong")?.textContent,
        ink: value("ink"),
        sky: value("sky"),
        back: value("back"),
      };
    });
    if (!info.venue || !info.subtitle || !info.ink || !info.sky || !info.back) {
      throw new Error("Missing introduction data for " + slug + " " + JSON.stringify(info));
    }
    const button = page.locator(".jy-strip button").nth(step);
    await button.evaluate((b) => b.click());
    await page.waitForFunction(
      (i) => document.querySelectorAll(".jy-strip button")[i].hasAttribute("aria-current"),
      step,
    );
    await page.addStyleTag({
      content: `
      html, body, body :has(.jy-art), .jy-art { background: transparent !important }
      body *:not(:has(.jy-art),.jy-art,.jy-art *) { visibility:hidden !important }
      .jy-art .jy-print, .jy-art .jy-annotation { display:none !important }
    `,
    });
    await page.evaluate(() => document.fonts.ready);
    const frame = await page.locator(".jy-art").screenshot({ omitBackground: true, animations: "disabled" });
    return { ...info, src: "data:image/png;base64," + frame.toString("base64") };
  } finally {
    await page.close();
  }
}

async function render(page, file, markup, style) {
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    *{margin:0;box-sizing:border-box}
    body{overflow:hidden;background:#101217;color:#f5f7fb;font:500 36px/1.16 system-ui,sans-serif}
    h1{font-weight:650;letter-spacing:-.026em;word-spacing:.028em;line-height:1.02}
    i{font-style:normal;color:var(--ink)}
    img{display:block;object-fit:contain}
    ${style}</style>${markup}`);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((img) => img.decode()));
    for (const el of document.querySelectorAll("h1,p")) {
      if (el.scrollWidth > el.clientWidth || el.getBoundingClientRect().bottom > innerHeight - 24)
        throw new Error("Overflow in " + el.innerText);
    }
  });
  await page.screenshot({ path: join(output, file), scale: "css" });
}
const text = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const theme = (c) => `--ink:${c.ink};--sky:${c.sky};--back:${c.back}`;

async function project(page, slug, c) {
  const size =
    { obliviate: 105, "fighting-fire-with-fire": 86, defame: 112, "token-by-token": 138 }[slug] ?? 150;
  await render(
    page,
    "share/" + c.imageFile,
    `
    <main style="${theme(c)}">
      <section>
        <div>${text(c.venue)}${c.distinction ? "<strong>" + text(c.distinction) + "</strong>" : ""}</div>
        <h1>${text(c.name)}<i>.</i></h1>
        <p>${text(c.subtitle)}</p>
      </section>
      <img src="${c.src}">
    </main>`,
    `
    main{height:100vh;display:flex;align-items:center;padding:0 0 0 66px;
      background:radial-gradient(ellipse 52% 80% at 75% 49%,var(--sky),transparent 96%),var(--back)}
    section{width:508px;z-index:1}
    div{display:flex;align-items:center;gap:16px;color:var(--ink);font-weight:590;font-size:26px;letter-spacing:.002em}
    strong{color:#f5cf82;font-weight:540;font-size:21px;padding:4px 13px 5px;border:1.6px solid #ffd47c92;border-radius:28px}
    h1{margin:26px 0 32px -.047em;font-size:${size}px;text-wrap:balance}
    p{font-size:35px;font-weight:460;letter-spacing:-.012em;text-wrap:balance;line-height:1.18}
    img{position:absolute;width:638px;height:596px;right:13px;top:17px}
  `,
  );
}

async function overview(page, cards) {
  await render(
    page,
    "og-v3.png",
    `
    <h1>Research Overview<i>.</i></h1>
    <main>${cards.map((c) => `<div style="${theme(c)}"><img src="${c.src}"></div>`).join("")}</main>`,
    `
    body{padding:42px 48px;background:#0e1014}
    h1{font-size:80px;text-align:center;--ink:#9abcf3;margin:0 0 35px}
    main{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
    div{display:grid;place-items:center;height:208px;border-radius:22px;box-shadow:inset 0 0 0 1.5px #ffffff18;
      background:radial-gradient(ellipse 84% 90% at 51% 47%,var(--sky),transparent 94%),var(--back)}
    img{width:100%;height:205px}
  `,
  );
}

try {
  const page = await context.newPage();
  await page.goto(base.href, { waitUntil: "domcontentloaded" });
  const listed = await page
    .locator("a.ax-project")
    .evaluateAll((links) => links.map((a) => new URL(a.href).pathname.split("/").filter(Boolean).at(-1)));
  if (listed.length !== 8 || listed.some((slug) => !Object.hasOwn(chapters, slug))) {
    throw new Error("Review the overview grid and chapter list before rendering.");
  }
  await page.goto("about:blank");
  await page.setViewportSize({ width: 1200, height: 630 });
  await mkdir(join(output, "share"), { recursive: true });
  const cards = new Map();
  for (const [slug, chapter] of Object.entries(chapters)) {
    const card = await capture(slug, chapter);
    cards.set(slug, card);
    await project(page, slug, card);
    console.log("Rendered", card.name, card.venue);
  }
  await overview(
    page,
    listed.map((slug) => cards.get(slug)),
  );
} finally {
  await browser.close();
}
