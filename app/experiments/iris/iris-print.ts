// Take just the two stills from the card. The animated watermark, noise
// and rotating velocity field stay on the card, outside the WebGL textures.
export function irisPrint(host: HTMLElement, night: boolean) {
  const card = host.closest("main")?.querySelector(".jy-print .ax-iris-art");
  const plate = card?.querySelector('defs > g[id$="-alpine"]');
  const lighting = card?.querySelector(night ? ".ax-iris-night" : ".ax-iris-day");
  const stars = card?.querySelector("[data-iris-stars]");
  if (!plate || !lighting || !stars) throw new Error("Missing IRIS mountain artwork");

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 184 184");
  svg.setAttribute("width", "896");
  svg.setAttribute("height", "896");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const palette = getComputedStyle(lighting);
  for (const key of ["sky", "light", "moon-shadow", "snow", "ice", "rock", "haze", "lake", "pine"]) {
    const name = "--iris-" + key;
    const value = palette.getPropertyValue(name);
    if (value) svg.style.setProperty(name, value);
  }
  svg.append(plate.cloneNode(true));
  if (night) svg.append(stars.cloneNode(true));
  return new XMLSerializer().serializeToString(svg);
}
