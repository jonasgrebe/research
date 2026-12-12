// A schematic 2D velocity field shared by the opening and the step explorer.
// k selects a streamline. The planar speed sets both height and arrow length.
export const start = -0.399;
export const span = 0.798;
export const exampleCooldown = 95;

// For the intro only. The sample makes two increasingly small excursions
// around the slow path, settling exactly at the simulated endpoint.
export function stalledSample(t: number) {
  const x = sampleX(t * (1 - exampleCooldown / 100));
  const phase = 2 * Math.PI * (1.55 * t + 0.94 * t * t);
  const amplitude = (1 - t) ** 2;
  return {
    x: x + 0.076 * amplitude * (1 - Math.cos(phase)),
    y: ordinate(x) + 0.085 * amplitude * Math.sin(phase) * Math.cos(0.55 * phase),
  };
}

// The field leads the change. The image is clear until the first gust
// reaches the relief and fully obscured before protected sampling begins.
export function frostOnPrint(front: number) {
  const t = Math.min(1, Math.max(0, (front - 0.2) / 0.72));
  return t * t * (3 - 2 * t);
}
// Arrival time across the relief. The small ripples keep the advancing
// edge organic. Leave a full feather width on each end of the timeline.
export const feather = 0.1;
export const breezeSpan = 0.6;
export const breezeSkew = 0.16;
export function breezeArrival(x: number, y: number) {
  const ripple = 0.038 * Math.sin(7 * y + 2 * x) + 0.016 * Math.sin(17 * y - 3 * x);
  return 0.5 + breezeSpan * (x + breezeSkew * y + ripple);
}

// Matches the sheet shader's smoothstep, so the arrows and sample ride
// the moving surface. A negative front denotes a uniform slider setting.
export function fieldGain(x: number, y: number, strength: number, front: number) {
  if (front < 0 || front >= 1) return strength;
  if (front === 0) return 1;
  const u = Math.min(1, Math.max(0, 0.5 + (front - breezeArrival(x, y)) / (2 * feather)));
  return 1 - (1 - strength) * u * u * (3 - 2 * u);
}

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

// The relief and SVG fallback sample identical positions.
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
