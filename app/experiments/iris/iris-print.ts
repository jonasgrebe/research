// Two abstract screen prints built from families of cubic curves. The
// second print echoes the first with different folds and a warmer palette.
export function irisPrint(variation: boolean) {
  const tones = variation
    ? ["#221827", "#872e46", "#ef6240", "#ffb462", "#fff1bd"]
    : ["#09162d", "#163e7a", "#1a92c9", "#6be7ed", "#f0ffff"];
  const [ink, shadow, mid, light, pearl] = tones;
  const folds = variation
    ? [
        [-45, 122, 160, -140, 280, 430, 475, 215],
        [-45, 256, 200, -165, 235, 585, 475, 66],
        [-45, 362, 215, 567, 236, -144, 475, 160],
        [-45, 249, 112, 616, 336, 111, 475, 78],
      ]
    : [
        [-45, 266, 149, 227, 236, -67, 475, 144],
        [-45, 350, 147, 435, 215, -120, 475, 241],
        [-45, 94, 139, -23, 228, 571, 475, 221],
        [-45, 38, 135, 359, 207, 393, 475, 149],
      ];
  const ribbon = (i: number) => {
    const a = folds[i],
      b = folds[i + 1];
    const line = (t: number) => {
      const v = a.map((n, j) => (n + (b[j] - n) * t).toFixed(2));
      return `M${v[0]},${v[1]} C${v.slice(2).join(" ")}`;
    };
    const threads = Array.from(
      { length: 33 },
      (_, j) =>
        `<path d="${line(j / 32)}" stroke="${pearl}" stroke-width="${j % 8 ? 0.9 : 1.65}" opacity="${j % 8 ? 0.34 : 0.74}"/>`,
    ).join("");
    return `<path fill="url(#fold${i})" d="${line(0)} L${b[6]} ${b[7]} C${b[4]} ${b[5]} ${b[2]} ${b[3]} ${b[0]} ${b[1]} Z"/>
      <g fill="none">${threads}</g>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="896" height="896" viewBox="0 0 420 420">
    <defs>
      <linearGradient id="sky" x2=".35" y2="1">
        <stop stop-color="${ink}"/><stop offset=".49" stop-color="${shadow}"/><stop offset="1" stop-color="${ink}"/>
      </linearGradient>
      ${[0, 1, 2]
        .map(
          (
            i,
          ) => `<linearGradient id="fold${i}" x1="${i === 1 ? 1 : 0}" x2="${i === 1 ? 0 : 1}" y2="${i * 0.2}">
        <stop stop-color="${mid}"/><stop offset=".21" stop-color="${light}"/>
        <stop offset=".43" stop-color="${mid}"/><stop offset=".62" stop-color="${ink}"/>
        <stop offset=".84" stop-color="${shadow}"/><stop offset="1" stop-color="${light}"/>
      </linearGradient>`,
        )
        .join("")}
    </defs>
    <rect width="420" height="420" fill="url(#sky)"/>
    ${ribbon(0)}${ribbon(1)}${ribbon(2)}
  </svg>`;
}
