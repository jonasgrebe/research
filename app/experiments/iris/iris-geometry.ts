// A schematic 2D velocity field shared by the opening and the step explorer.
// k selects a streamline. The planar speed sets both height and arrow length.
export const start = -0.399;
export const span = 0.798;
export const exampleCooldown = 95;
export const arrowScale = 0.37;
const slope = 0.438;
const bow = 0.075;

export function ordinate(x: number, k = 0) {
  return k + (1 - 4 * k * k) * (slope * x + bow * Math.sin(2 * Math.PI * x));
}

function peak(x: number, y: number) {
  return Math.exp(-x * x - y * y);
}

export function magnitude(x: number, y: number) {
  return (
    0.063 +
    0.235 * peak((x + 0.222) / 0.186, (y - 0.042) / 0.231) +
    0.174 * peak((x - 0.239) / 0.212, (y + 0.135) / 0.175) +
    0.156 * peak((x - 0.307) / 0.19, (y - 0.353) / 0.191) +
    0.077 * peak((x + 0.398) / 0.195, (y + 0.446) / 0.174)
  );
}

export function gradientAt(x: number, k: number) {
  return (1 - 4 * k * k) * (slope + 2 * Math.PI * bow * Math.cos(2 * Math.PI * x));
}

// x component of a velocity tangent to the streamline in sampling direction.
export function horizontalVelocity(x: number, k = 0) {
  const gradient = gradientAt(x, k);
  return magnitude(x, ordinate(x, k)) / Math.hypot(1, gradient);
}

// The relief, spatial arrows and SVG fallback sample identical positions.
// Keep k = 0 clear for the live denoising trajectory.
export const fieldSamples = Array.from({ length: 42 }, (_, i) => {
  const x = -0.456 + 0.133 * (i % 7);
  const k = (Math.floor(i / 7) - 3 + (i >= 21 ? 1 : 0)) * 0.129;
  return { x, k, dx: arrowScale * horizontalVelocity(x, k) };
});

// Integrate dt = dx / v_x once along k = 0. Uniformly scaling this field
// by s gives the same path at time s*t, even where the speed varies.
const steps = 400;
const times = new Float64Array(steps + 1);
for (let i = 1; i <= steps; i++) {
  const midpoint = start + (span * (i - 0.5)) / steps;
  times[i] = times[i - 1] + span / steps / horizontalVelocity(midpoint);
}

export function sampleX(time: number) {
  const at = Math.max(0, Math.min(1, time)) * times[steps];
  let lo = 0;
  let hi = steps;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= at) lo = mid;
    else hi = mid;
  }
  const fraction = (at - times[lo]) / (times[hi] - times[lo]);
  return start + (span * (lo + fraction)) / steps;
}

// Give each streamline a slightly different orientation and depth in the
// sphere. Bending along a cylinder preserves distance along each path:
// cos²(x/r) + sin²(x/r) = 1. This is a sketch of a field in latent space.
const bend = 0.415;
function orient(k: number, x: number, y: number, z: number): [number, number, number] {
  const pitch = 0.48 * Math.sin(k * 8.6);
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  return [c * x - s * y, s * x + c * y, z];
}

export function volumePosition(x: number, k = 0) {
  return orient(
    k,
    bend * Math.sin(x / bend),
    ordinate(x, k),
    bend * (1 - Math.cos(x / bend)) - 0.1 + 0.3 * Math.sin(k * 13.8),
  );
}

export function volumeTangent(x: number, k = 0) {
  return orient(k, Math.cos(x / bend), gradientAt(x, k), Math.sin(x / bend));
}
