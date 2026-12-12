export type ContourPoint = { x: number; y: number };
export type LossContour = {
  level: number;
  segments: readonly (readonly [ContourPoint, ContourPoint])[];
  path: string;
  singleton?: ContourPoint;
};

// Fixed velocity units: changing eta or moving a teacher never rescales the loss.
export const VELOCITY_UNIT = 100;
export const CONTOUR_LEVELS = [0.5, 1, 1.5, 2] as const;
export const SIGNED_CONTOUR_LEVELS = [-2, -1.5, -1, -0.5, ...CONTOUR_LEVELS] as const;

// Extend the contour field across the displayed loss range while preserving the
// original labeled levels. A bounded number of "nice" intervals keeps dragging
// responsive even when the signed landscape spans large negative values.
export function landscapeContourLevels(anchor: ContourPoint, target: ContourPoint, eta: number, width: number, height: number, clipAtZero = true, origin: ContourPoint = { x: 0, y: 0 }, targetIntervals = 24) {
  const values = [anchor, target, ...Array.from({ length: 81 }, (_, i) => ({
    x: origin.x + (i % 9) * width / 8,
    y: origin.y + Math.floor(i / 9) * height / 8,
  }))].map(point => gemLoss(point, anchor, target, eta, clipAtZero));
  const minimum = Math.min(0, ...values);
  const maximum = Math.max(0, ...values);
  const major: readonly number[] = clipAtZero ? CONTOUR_LEVELS : SIGNED_CONTOUR_LEVELS;
  if (maximum - minimum < 1e-10) return [...major];
  const desired = (maximum - minimum) / targetIntervals;
  const magnitude = 10 ** Math.floor(Math.log10(desired));
  const fraction = desired / magnitude;
  const step = (fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10) * magnitude;
  const first = Math.floor(minimum / step);
  const last = Math.ceil(maximum / step);
  const minor = Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12))).filter(level => Math.abs(level) > 1e-12);
  return [...new Set([...minor, ...major])].sort((a, b) => a - b);
}

export function gemLoss(point: ContourPoint, anchor: ContourPoint, target: ContourPoint, eta: number, clipAtZero = true) {
  const signed = (Math.hypot(point.x - anchor.x, point.y - anchor.y)
    - eta * Math.hypot(point.x - target.x, point.y - target.y)) / VELOCITY_UNIT;
  return clipAtZero ? Math.max(0, signed) : signed;
}

// Intersection along a specified line, not an optimization procedure.
// For positive starting loss, the segment to the anchor crosses the
// zero contour exactly once (a circle, its perpendicular bisector, or
// the anchor itself). Keep the zero-loss endpoint of the bracket.
export function firstZeroTowardAnchor(student: ContourPoint, anchor: ContourPoint, target: ContourPoint, eta: number) {
  if (!gemLoss(student, anchor, target, eta)) return student;
  let high = student, low = anchor;
  for (let i = 0; i < 36; i++) {
    const mid = { x: (high.x + low.x) / 2, y: (high.y + low.y) / 2 };
    if (gemLoss(mid, anchor, target, eta) > 0) high = mid;
    else low = mid;
  }
  return low;
}

// Only the 2D view draws an SVG path. The 3D view projects the same segments
// into its own coordinates and never needs the formatted 2D coordinates.
function sampledContour(level: number, segments: LossContour["segments"]): LossContour {
  let path: string | undefined;
  return {
    level,
    segments,
    get path() {
      return path ??= segments.map(([a, b]) => `M${a.x.toFixed(3)},${a.y.toFixed(3)}L${b.x.toFixed(3)},${b.y.toFixed(3)}`).join("");
    },
  };
}

// Sample a triangular mesh to avoid the ambiguous saddle cells of marching
// squares. Include both foci in the mesh so a small closed level set around a
// teacher endpoint still has an interior vertex. Refine each crossed edge using
// the actual distance loss rather than linear interpolation of sampled values.
export function lossContours(anchor: ContourPoint, target: ContourPoint, eta: number, width: number, height: number, clipAtZero = true, origin: ContourPoint = { x: 0, y: 0 }, levels: readonly number[] = clipAtZero ? CONTOUR_LEVELS : SIGNED_CONTOUR_LEVELS): LossContour[] {
  const coordinates = (extent: number, extra: number[]) => [...new Set([
    ...Array.from({ length: Math.ceil(extent / 4) }, (_, i) => i * 4), extent,
    ...extra.filter((value) => value > 0 && value < extent),
  ])].sort((a, b) => a - b);
  const xs = coordinates(width, [anchor.x - origin.x, target.x - origin.x]).map(x => x + origin.x);
  const ys = coordinates(height, [anchor.y - origin.y, target.y - origin.y]).map(y => y + origin.y);
  const cols = xs.length;
  type Segment = [ContourPoint, ContourPoint];
  const traces: { level: number; segments: Segment[]; crossings: Map<number, ContourPoint> }[] = [];
  const separation = Math.hypot(anchor.x - target.x, anchor.y - target.y);
  const heightAtTarget = separation / VELOCITY_UNIT;
  const contours = levels.map((level): LossContour => {
    if (eta >= 1 && level > heightAtTarget + 1e-12) return { level, segments: [], path: "" };
    if (eta >= 1 && Math.abs(level - heightAtTarget) < 1e-12) {
      // The maximum is attained at T alone when eta>1, or along the ray
      // extending from T away from A when eta=1 (triangle-inequality equality).
      if (eta > 1) return { level, segments: [], path: "", singleton: target };
      if (!separation) return { level, segments: [], path: "" };
      const dx = (target.x - anchor.x) / separation;
      const dy = (target.y - anchor.y) / separation;
      const reach = Math.min(
        dx > 0 ? (origin.x + width - target.x) / dx : dx < 0 ? (origin.x - target.x) / dx : Infinity,
        dy > 0 ? (origin.y + height - target.y) / dy : dy < 0 ? (origin.y - target.y) / dy : Infinity,
      );
      const end = { x: target.x + reach * dx, y: target.y + reach * dy };
      return { level, segments: [[target, end]], path: `M${target.x},${target.y}L${end.x},${end.y}` };
    }
    const segments: Segment[] = [];
    traces.push({ level, segments, crossings: new Map() });
    return sampledContour(level, segments);
  });
  if (!traces.length) return contours;
  // Sort just the work list. Callers still receive levels in the requested order.
  traces.sort((a, b) => a.level - b.level);

  // The number of levels at or below each vertex identifies its interval.
  // A triangle visits just the levels between its lowest and highest intervals.
  const values = new Float64Array(cols * ys.length);
  const intervals = new Uint32Array(values.length);
  let index = 0;
  for (const y of ys) {
    for (const x of xs) {
      const value = gemLoss({ x, y }, anchor, target, eta, clipAtZero);
      let lo = 0, hi = traces.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (traces[mid].level <= value) lo = mid + 1;
        else hi = mid;
      }
      values[index] = value;
      intervals[index++] = lo;
    }
  }
  function crossing(i: number, j: number, trace: typeof traces[number]) {
    const { level, crossings } = trace;
    const key = Math.min(i, j) * values.length + Math.max(i, j);
    const cached = crossings.get(key);
    if (cached) return cached;
    const x = xs[i % cols], y = ys[Math.floor(i / cols)];
    const endX = xs[j % cols], endY = ys[Math.floor(j / cols)];
    if (values[i] === level) return { x, y };
    if (values[j] === level) return { x: endX, y: endY };
    const dx = endX - x, dy = endY - y;
    const startAbove = values[i] > level;
    let lo = 0, hi = 1;
    for (let iteration = 0; iteration < 18; iteration++) {
      const t = (lo + hi) / 2;
      const px = x + t * dx, py = y + t * dy;
      // Use the ordinary Euclidean norm in the bounded viewport. At ties
      // retain gemLoss's exact rounding (including mesh-aligned crossings).
      const attraction = Math.sqrt((px - anchor.x) ** 2 + (py - anchor.y) ** 2);
      const repulsion = eta * Math.sqrt((px - target.x) ** 2 + (py - target.y) ** 2);
      const signed = (attraction - repulsion) / VELOCITY_UNIT;
      const above = Math.abs(signed - level) > 1e-12
        ? signed > level
        : gemLoss({ x: px, y: py }, anchor, target, eta, clipAtZero) > level;
      if (above === startAbove) lo = t;
      else hi = t;
    }
    const t = (lo + hi) / 2;
    const point = { x: x + t * dx, y: y + t * dy };
    crossings.set(key, point);
    return point;
  }

  function triangle(a: number, b: number, c: number) {
    const ia = intervals[a], ib = intervals[b], ic = intervals[c];
    const end = Math.max(ia, ib, ic);
    for (let k = Math.min(ia, ib, ic); k < end; k++) {
      // Exactly two edges cross. Preserve the edge order AB, BC, CA so the
      // labels, which sample every third segment, stay in the same positions.
      const trace = traces[k];
      const p = (ia > k) !== (ib > k) ? crossing(a, b, trace) : crossing(b, c, trace);
      const q = (ic > k) !== (ia > k) ? crossing(c, a, trace) : crossing(b, c, trace);
      if (Math.hypot(p.x - q.x, p.y - q.y) > 1e-7) trace.segments.push([p, q]);
    }
  }

  for (let y = 0; y < ys.length - 1; y++) {
    for (let x = 0; x < cols - 1; x++) {
      const a = y * cols + x, c = a + cols + 1;
      if (intervals[a] === intervals[c] && intervals[a] === intervals[a + 1] && intervals[a] === intervals[a + cols]) continue;
      triangle(a, a + 1, c);
      triangle(a, c, a + cols);
    }
  }
  return contours;
}
