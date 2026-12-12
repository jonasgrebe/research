// A schematic projection for both the 3D figure and the step explorer.
// A sample follows one streamline k. Its horizontal displacement is
// proportional to the retained speed, and the same rule defines every arrow.
export const start = -0.399;
export const span = 0.798;
export const exampleCooldown = 95;
export const slope = 0.438;
export const bow = 0.075;

export function ordinate(x: number, k = 0) {
  return k + (1 - 4 * k * k) * (slope * x + bow * Math.sin(2 * Math.PI * x));
}
