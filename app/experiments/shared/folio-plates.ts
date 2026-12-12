import { SRGBColorSpace, Texture } from "three";
import type { Study } from "./journey";

export type Folio = Exclude<Study, "gem" | "veto">;
type Plate = {
  source: number;
  box: [number, number, number, number];
  only?: string;
  omit?: string;
  alternate?: string;
  reveal?: string;
  effect?: "raster" | "scan" | "snow";
};

// The source groups are the individual prints in the index illustrations.
// Bounds use their own local SVG coordinates, before the card's flat transforms.
export const plates: Record<Folio, Plate[]> = {
  fire: [
    { source: 0, box: [-5, -19, 216, 210] },
    { source: 1, box: [-10, -4, 204, 202], omit: ".ax-fire-key,.ax-fire-sweep" },
    { source: 1, box: [-10, -4, 204, 202], only: ".ax-fire-key", effect: "scan" },
  ],
  plw: [
    { source: 0, box: [-4, -4, 162, 154] },
    {
      source: 1,
      box: [-3, -3, 224, 225],
      omit: ".ax-plw-soft,.ax-plw-coarse,.ax-plw-grain,.ax-plw-scanning",
      effect: "scan",
    },
    { source: 2, box: [-3, -3, 114, 50] },
  ],
  tobac: [
    { source: 3, box: [-4, -4, 156, 91] },
    { source: 2, box: [-7, -4, 204, 205], alternate: "use[href$='-pear']", effect: "raster" },
    { source: 4, box: [-16, -4, 166, 96] },
  ],
  iris: [
    { source: 0, box: [-9, -9, 206, 208], omit: ".ax-iris-film" },
    { source: 0, box: [-9, -9, 206, 208], only: ".ax-iris-film" },
    { source: 2, box: [-9, -9, 206, 208], omit: ".ax-iris-output-noise", effect: "snow" },
  ],
  eeb: [
    { source: 3, box: [-3, -3, 146, 94], alternate: ".eeb-underprint-token" },
    {
      source: 2,
      box: [142, 96, 175, 133],
      omit: ".eeb-underprint-signal",
      alternate: ".eeb-underprint-ordinary",
      reveal: ".eeb-underprint-cut",
    },
    {
      source: 0,
      box: [-146, -146, 300, 300],
      omit: ".eeb-underprint-residue",
      alternate: ".eeb-underprint-solid",
    },
  ],
  obliviate: [
    { source: 0, box: [-3, -13, 230, 135], effect: "scan" },
    {
      source: 2,
      box: [-7, -7, 178, 178],
      omit: ".ax-obliviate-still-print,.ax-obliviate-tile",
      reveal: ".ax-obliviate-after-print",
      effect: "raster",
    },
  ],
};

export async function makeTexture(art: SVGElement, spec: Plate, alternate: boolean) {
  const group = art.querySelectorAll<SVGGElement>(":scope > g")[spec.source];
  const content = (spec.only ? group.querySelector(spec.only)! : group).cloneNode(true) as SVGGElement;
  content.removeAttribute("transform");
  if (spec.omit) content.querySelectorAll(spec.omit).forEach((n) => n.remove());
  if (alternate && spec.alternate) content.querySelectorAll(spec.alternate).forEach((n) => n.remove());
  if (spec.reveal) {
    const layer = content.querySelector(spec.reveal)!;
    if (alternate) layer.removeAttribute("clip-path");
    else layer.remove();
  }
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const [, , width, height] = spec.box;
  svg.setAttribute("viewBox", spec.box.join(" "));
  svg.setAttribute("width", "896");
  svg.setAttribute("height", String(Math.round((896 * height) / width)));
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.append(art.querySelector(":scope > defs")!.cloneNode(true), content);

  // The standalone SVG image has no access to the page's fonts or custom properties.
  content.querySelectorAll("text").forEach((text, i) => {
    const source = group.querySelectorAll("text")[i];
    const style = getComputedStyle(source);
    text.style.font =
      style.font || [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(" ");
    text.style.fill = style.fill;
  });
  const alpine = content.querySelector<SVGUseElement>(".ax-iris-day,.ax-iris-night");
  if (alpine) {
    const style = getComputedStyle(group.querySelector(".ax-iris-day,.ax-iris-night")!);
    for (const key of ["sky", "light", "moon-shadow", "snow", "ice", "rock", "haze", "lake", "pine"]) {
      const prop = "--iris-" + key;
      alpine.style.setProperty(prop, style.getPropertyValue(prop));
    }
  }
  const image = new Image();
  image.src =
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await image.decode();
  const texture = new Texture(image);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
