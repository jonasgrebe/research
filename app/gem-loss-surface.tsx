"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import type { ReliefView } from "./experiments/gem/gem-relief-view";
import type { LossContour } from "./gem-loss-contours";
import "./gem-loss-surface.css";

type Point = { x: number; y: number };
type Camera = { yaw: number; elevation: number };
type Sample = Point & { loss: number };
type Projected = Point & { depth: number };
type Props = {
  points: { anchor: Point; target: Point; student: Point };
  lossAt: (point: Point) => number;
  contours: readonly LossContour[];
  eta?: number;
  clipAtZero?: boolean;
  guide?: readonly Point[];
  onPlace?: (point: Point) => void;
};

const WIDTH = 780;
const HEIGHT = 500;
const DOMAIN_MIN_X = -215;
const DOMAIN_MAX_X = 985;
const DOMAIN_MIN_Y = -210;
const DOMAIN_MAX_Y = 590;
const X_TICKS = [-3, 0, 3, 6, 9];
const Y_TICKS = [-2, 0, 2, 4, 6];
const INITIAL_CAMERA: Camera = { yaw: -0.55, elevation: 0.51 };
const CORNERS = [
  { x: DOMAIN_MIN_X, y: DOMAIN_MIN_Y },
  { x: DOMAIN_MAX_X, y: DOMAIN_MIN_Y },
  { x: DOMAIN_MAX_X, y: DOMAIN_MAX_Y },
  { x: DOMAIN_MIN_X, y: DOMAIN_MAX_Y },
];
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const format = (value: number) => (Math.abs(value) < 1e-8 ? "0" : Number(value.toFixed(2)).toString());
const path = (points: readonly Point[], close = false) =>
  points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(2)},${point.y.toFixed(2)}`).join("") +
  (close ? "Z" : "");

function coordinates(minimum: number, maximum: number, spacing: number, foci: number[]) {
  return [
    ...new Set([
      ...Array.from(
        { length: Math.ceil((maximum - minimum) / spacing) },
        (_, index) => minimum + index * spacing,
      ),
      maximum,
      ...foci
        .flatMap((value) => [-6, -3, -1, 0, 1, 3, 6].map((offset) => value + offset))
        .filter((value) => value > minimum && value < maximum),
    ]),
  ].sort((a, b) => a - b);
}

function tickScale(minimum: number, maximum: number) {
  const minimumWithZero = Math.min(0, minimum);
  const maximumWithZero = Math.max(0, maximum);
  if (maximumWithZero - minimumWithZero < 1e-8) return { low: 0, high: 1, ticks: [0, 0.25, 0.5, 0.75, 1] };
  const raw = (maximumWithZero - minimumWithZero) / 5;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / magnitude;
  const step =
    (fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10) * magnitude;
  const low = Math.floor(minimumWithZero / step) * step;
  const high = Math.ceil(maximumWithZero / step) * step;
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, index) => low + index * step);
  return { low, high, ticks };
}

type Buffers = { image: ImageData; depth: Float32Array };
type Vertex = Projected & { loss: number; red: number; green: number; blue: number };
type Bands = { nearest: Float64Array; strength: Float32Array };
const major = (level: number) => Math.abs(level) <= 2 && Number.isInteger(level * 2);

// A tiny depth buffer keeps far facets, contours and the grid behind the
// visible surface even for nearly edge-on views. Interpolation is affine
// because the camera is orthographic. All buffers are reused during rotation.
function drawFacet(
  a: Vertex,
  b: Vertex,
  c: Vertex,
  buffers: Buffers,
  bands: Bands,
  low: number,
  high: number,
) {
  const { image, depth } = buffers;
  const { width, height, data } = image;
  const bx = b.x - a.x,
    by = b.y - a.y,
    cx = c.x - a.x,
    cy = c.y - a.y;
  const determinant = bx * cy - by * cx;
  if (Math.abs(determinant) < 1e-10) return;
  const du = cy / determinant,
    dv = -by / determinant;
  const eu = -cx / determinant,
    ev = bx / determinant;
  const x0 = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x) - 0.5));
  const x1 = Math.min(width - 1, Math.floor(Math.max(a.x, b.x, c.x) - 0.5));
  const y0 = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y) - 0.5));
  const y1 = Math.min(height - 1, Math.floor(Math.max(a.y, b.y, c.y) - 0.5));
  const dl = b.loss - a.loss,
    el = c.loss - a.loss;
  const slope = Math.sqrt((dl * du + el * dv) ** 2 + (dl * eu + el * ev) ** 2);
  const inverseSlope = slope > 1e-12 ? 1 / slope : 0;
  const scale = width / WIDTH;
  const lookup = (bands.nearest.length - 1) / (high - low);
  for (let y = y0; y <= y1; y++) {
    let u = (x0 + 0.5 - a.x) * du + (y + 0.5 - a.y) * eu;
    let v = (x0 + 0.5 - a.x) * dv + (y + 0.5 - a.y) * ev;
    for (let x = x0; x <= x1; x++, u += du, v += dv) {
      const w = 1 - u - v;
      if (u < -1e-7 || v < -1e-7 || w < -1e-7) continue;
      const i = y * width + x;
      const z = a.depth * w + b.depth * u + c.depth * v;
      if (z <= depth[i]) continue;
      depth[i] = z;
      let line = 0;
      if (inverseSlope) {
        const value = a.loss + dl * u + el * v;
        const index = Math.round((value - low) * lookup);
        const delta = Math.abs(value - bands.nearest[index]) * inverseSlope;
        const strength = bands.strength[index];
        line = strength * clamp(0.5 + scale * (0.22 + strength * 0.74) - delta, 0, 1);
      }
      const offset = i * 4;
      data[offset] = (a.red * w + b.red * u + c.red * v) * (1 - line) + 230 * line;
      data[offset + 1] = (a.green * w + b.green * u + c.green * v) * (1 - line) + 246 * line;
      data[offset + 2] = (a.blue * w + b.blue * u + c.blue * v) * (1 - line) + 255 * line;
      data[offset + 3] = 255;
    }
  }
}

// Use the nearest triangle under a tap, exactly as the depth test above
// does. Mapping the point through the ground plane would miss raised ridges.
function pickVelocity(
  point: Point,
  projected: Projected[],
  mesh: { samples: Sample[]; triangles: [number, number, number][] },
) {
  let nearest = -Infinity;
  let result: Point | undefined;
  for (const [i, j, k] of mesh.triangles) {
    const a = projected[i],
      b = projected[j],
      c = projected[k];
    const bx = b.x - a.x,
      by = b.y - a.y,
      cx = c.x - a.x,
      cy = c.y - a.y;
    const determinant = bx * cy - by * cx;
    if (Math.abs(determinant) < 1e-10) continue;
    const u = ((point.x - a.x) * cy - (point.y - a.y) * cx) / determinant;
    const v = ((point.y - a.y) * bx - (point.x - a.x) * by) / determinant;
    const w = 1 - u - v;
    if (u < -1e-7 || v < -1e-7 || w < -1e-7) continue;
    const depth = a.depth * w + b.depth * u + c.depth * v;
    if (depth <= nearest) continue;
    nearest = depth;
    const p = mesh.samples[i],
      q = mesh.samples[j],
      r = mesh.samples[k];
    result = { x: clamp(p.x * w + q.x * u + r.x * v, 0, 780), y: clamp(p.y * w + q.y * u + r.y * v, 0, 450) };
  }
  return result;
}

export function GemLossSurface({ points, lossAt, contours, eta, clipAtZero, onPlace, guide }: Props) {
  const id = useId().replace(/:/g, "");
  const [camera, setCamera] = useState<Camera>(INITIAL_CAMERA);
  const [gpu, setGpu] = useState<ReliefView | null>(null);
  const [vectors, setVectors] = useState(true);
  const glCanvas = useRef<HTMLCanvasElement>(null);
  const enabled = eta !== undefined && clipAtZero !== undefined;
  useEffect(() => {
    const element = glCanvas.current;
    if (!element || !enabled) return;
    let cancelled = false;
    let renderer: ReliefView | null = null;
    const fallback = () => {
      if (!cancelled) setGpu(null);
    };
    // Keep the CPU renderer available on machines without WebGL2, on a
    // lost context, and when loading the shared Three.js chunk fails.
    import("./experiments/gem/gem-relief-view")
      .then(({ createReliefView }) => {
        if (cancelled) return;
        renderer = createReliefView(element, fallback);
        setGpu(renderer);
      })
      .catch(fallback);
    return () => {
      cancelled = true;
      renderer?.dispose();
    };
  }, [enabled]);
  const [compact, setCompact] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ pointerId: number; x: number; y: number; camera: Camera; moved: boolean } | null>(
    null,
  );
  const surface = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const repaint = useRef<(() => void) | null>(null);
  const buffers = useRef<Buffers | null>(null);
  const cameraFrame = useRef<number | null>(null);
  const pendingCamera = useRef<Camera | null>(null);
  const mesh = useMemo(() => {
    // Include the exact teacher endpoints and nearby coordinates so narrow
    // distance-function peaks are not lost between uniform grid vertices.
    const xs = coordinates(DOMAIN_MIN_X, DOMAIN_MAX_X, 18, [
      points.anchor.x,
      points.target.x,
      points.student.x,
    ]);
    const ys = coordinates(DOMAIN_MIN_Y, DOMAIN_MAX_Y, 18, [
      points.anchor.y,
      points.target.y,
      points.student.y,
    ]);
    const samples: Sample[] = ys.flatMap((y) => xs.map((x) => ({ x, y, loss: lossAt({ x, y }) })));
    const triangles: [number, number, number][] = [];
    const values = samples.map((sample) => sample.loss);
    const range = tickScale(Math.min(...values), Math.max(...values));
    if (gpu) {
      const plateau = values.filter((loss) => loss === 0).length > 2 && range.low === 0;
      return { samples, triangles, normals: [], plateau, ...range };
    }
    for (let row = 0; row < ys.length - 1; row++) {
      for (let col = 0; col < xs.length - 1; col++) {
        const a = row * xs.length + col;
        const b = a + 1;
        const c = a + xs.length;
        const d = c + 1;
        if ((row + col) % 2) triangles.push([a, b, c], [b, d, c]);
        else triangles.push([a, b, d], [a, d, c]);
      }
    }
    const heightFactor = 360 / (range.high - range.low);
    const plateau = triangles.some(([a, b, c]) => !samples[a].loss && !samples[b].loss && !samples[c].loss);
    if (plateau) {
      // Split triangles that straddle the clipped region. Bisection locates
      // its actual boundary rather than tracing a staircase of grid vertices.
      const crossings = new Map<number, number>();
      const count = samples.length;
      const boundary = (inside: number, outside: number) => {
        const key = inside * count + outside;
        const cached = crossings.get(key);
        if (cached !== undefined) return cached;
        const p = samples[inside],
          q = samples[outside];
        let lo = 0,
          hi = 1;
        for (let k = 0; k < 16; k++) {
          const t = (lo + hi) / 2;
          if (lossAt({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }) === 0) lo = t;
          else hi = t;
        }
        const index = samples.length;
        samples.push({ x: p.x + (q.x - p.x) * lo, y: p.y + (q.y - p.y) * lo, loss: 0 });
        crossings.set(key, index);
        return index;
      };
      for (let i = triangles.length - 1; i >= 0; i--) {
        const indices = triangles[i];
        const [a, b, c] = indices;
        const zero = Number(!samples[a].loss) + Number(!samples[b].loss) + Number(!samples[c].loss);
        if (!zero || zero === 3) continue;
        const vertex = indices.findIndex((index) => (samples[index].loss === 0) === (zero === 1));
        const first = indices[vertex],
          second = indices[(vertex + 1) % 3],
          third = indices[(vertex + 2) % 3];
        const left = zero === 1 ? boundary(first, second) : boundary(second, first);
        const right = zero === 1 ? boundary(first, third) : boundary(third, first);
        triangles[i] = [first, left, right];
        triangles.push([left, second, third], [left, third, right]);
      }
    }
    // Evaluate the tangent at each sample. Adjacent triangles share the same
    // normal, so varying the mesh density near a teacher never adds a ridge.
    const normals = samples.map(({ x, y, loss }) => {
      if (plateau && loss === 0) return { x: 0, y: 0, z: 1 };
      const dx = (lossAt({ x: x - 0.5, y }) - lossAt({ x: x + 0.5, y })) * heightFactor;
      const dy = (lossAt({ x, y: y - 0.5 }) - lossAt({ x, y: y + 0.5 })) * heightFactor;
      const length = Math.hypot(dx, dy, 1);
      return { x: dx / length, y: dy / length, z: 1 / length };
    });
    return { samples, triangles, normals, plateau, ...range };
  }, [
    gpu,
    lossAt,
    points.anchor.x,
    points.anchor.y,
    points.target.x,
    points.target.y,
    points.student.x,
    points.student.y,
  ]);

  const scene = useMemo(() => {
    const cos = Math.cos(camera.yaw);
    const sin = Math.sin(camera.yaw);
    const cosElevation = Math.cos(camera.elevation);
    const sinElevation = Math.sin(camera.elevation);
    const xDirection = sin >= 0 ? 1 : -1;
    const yDirection = cos >= 0 ? 1 : -1;
    const frontX = sin >= 0 ? DOMAIN_MAX_X : DOMAIN_MIN_X;
    const frontY = cos >= 0 ? DOMAIN_MAX_Y : DOMAIN_MIN_Y;
    const axes = { frontX, frontY, xDirection, yDirection, cos, sin, cosElevation, sinElevation };
    if (gpu) {
      const view = gpu.view(camera.yaw, camera.elevation, { width: WIDTH, height: HEIGHT }, mesh, vectors);
      return { ...axes, project: view.project, projected: [], view };
    }
    const rawProject = (point: Point, loss: number): Projected => {
      const x = (point.x - (DOMAIN_MIN_X + DOMAIN_MAX_X) / 2) / 100;
      const y = (point.y - (DOMAIN_MIN_Y + DOMAIN_MAX_Y) / 2) / 100;
      const z = ((loss - mesh.low) / (mesh.high - mesh.low)) * 3.6;
      const horizontal = x * cos - y * sin;
      const groundDepth = x * sin + y * cos;
      return {
        x: horizontal,
        y: groundDepth * sinElevation - z * cosElevation,
        depth: groundDepth * cosElevation + z * sinElevation,
      };
    };
    // Fit the actual surface, base and axis.
    // Axis-label anchors take part in the fit; fixed screen margins protect text.
    const bounds = [
      ...mesh.samples.map((sample) => rawProject(sample, sample.loss)),
      ...CORNERS.map((point) => rawProject(point, mesh.low)),
      ...(mesh.low < 0 ? CORNERS.map((point) => rawProject(point, 0)) : []),
      rawProject(
        { x: cos > 0 ? DOMAIN_MIN_X : DOMAIN_MAX_X, y: sin > 0 ? DOMAIN_MAX_Y : DOMAIN_MIN_Y },
        mesh.high,
      ),
      ...X_TICKS.map((value) => rawProject({ x: 85 + value * 100, y: frontY + yDirection * 75 }, mesh.low)),
      ...Y_TICKS.map((value) => rawProject({ x: frontX + xDirection * 84, y: 390 - value * 100 }, mesh.low)),
    ];
    const minX = Math.min(...bounds.map((point) => point.x));
    const maxX = Math.max(...bounds.map((point) => point.x));
    const minY = Math.min(...bounds.map((point) => point.y));
    const maxY = Math.max(...bounds.map((point) => point.y));
    const scale = Math.min((WIDTH - 150) / (maxX - minX), (HEIGHT - 106) / (maxY - minY));
    const project = (point: Point, loss: number): Projected => {
      const value = rawProject(point, loss);
      return {
        x: WIDTH / 2 + (value.x - (minX + maxX) / 2) * scale,
        y: HEIGHT / 2 + (value.y - (minY + maxY) / 2) * scale,
        depth: value.depth,
      };
    };
    const projected = mesh.samples.map((sample) => project(sample, sample.loss));
    return { ...axes, project, projected, view: null };
  }, [camera, mesh, gpu, vectors]);

  // Store the nearest contour at each point on the color scale. Each facet
  // converts loss difference to a screen-space width using its local slope.
  const bands = useMemo(() => {
    if (gpu) return null;
    const levels = [...new Set([...contours.map((contour) => contour.level), 0])].sort((a, b) => a - b);
    const nearest = new Float64Array(4097);
    const strength = new Float32Array(nearest.length);
    let next = 0;
    for (let i = 0; i < nearest.length; i++) {
      const loss = mesh.low + (i * (mesh.high - mesh.low)) / (nearest.length - 1);
      while (next + 1 < levels.length && 2 * loss > levels[next] + levels[next + 1]) next++;
      nearest[i] = levels[next];
      strength[i] = nearest[i] === 0 ? 0.7 : major(nearest[i]) ? 0.47 : 0.23;
    }
    return { nearest, strength };
  }, [contours, mesh.low, mesh.high, gpu]);

  useLayoutEffect(() => {
    repaint.current = () => {
      if (scene.view && eta !== undefined && clipAtZero !== undefined) {
        scene.view.paint({ points, eta, clipAtZero });
        return;
      }
      if (!bands) return;
      const element = canvas.current;
      if (!element) return;
      const context = element.getContext("2d");
      if (!context) return;
      const rect = element.getBoundingClientRect();
      if (!rect.width) return;
      // Supersample the thin silhouettes, but cap the work on retina screens.
      const width = Math.min(
        1560,
        Math.round(rect.width * (dragging ? 1.15 : Math.max(1.5, window.devicePixelRatio || 1))),
      );
      const height = Math.round((width * HEIGHT) / WIDTH);
      if (!buffers.current || element.width !== width || element.height !== height) {
        element.width = width;
        element.height = height;
        buffers.current = {
          image: context.createImageData(width, height),
          depth: new Float32Array(width * height),
        };
      }
      const { image, depth } = buffers.current;
      image.data.fill(0);
      depth.fill(-Infinity);
      const style = getComputedStyle(element);
      const readColor = (property: string) => {
        const color = style.getPropertyValue(property).trim().replace("#", "");
        return [0, 2, 4].map((index) => parseInt(color.slice(index, index + 2), 16));
      };
      const negative = readColor("--gem-surface-negative");
      const zero = readColor("--gem-surface-zero");
      const positive = readColor("--gem-surface-positive");
      // A soft key light above the left shoulder plus a narrow grazing rim.
      // Lighting is evaluated on the *scaled* loss surface in camera space.
      const vertices = scene.projected.map((point, i) => {
        const n = mesh.normals[i];
        const nx = n.x * scene.cos - n.y * scene.sin;
        const forward = n.x * scene.sin + n.y * scene.cos;
        const ny = forward * scene.sinElevation - n.z * scene.cosElevation;
        const nz = forward * scene.cosElevation + n.z * scene.sinElevation;
        const diffuse = 0.65 + 0.43 * Math.max(0, -0.54 * nx - 0.71 * ny + 0.45 * nz);
        const sheen = Math.pow(Math.max(0, -0.32 * nx - 0.42 * ny + 0.846 * nz), 24) * 0.32;
        const rim = Math.pow(1 - Math.abs(nz), 3) * 0.22;
        const loss = mesh.samples[i].loss;
        const end = loss < 0 ? negative : positive;
        const fraction = loss === 0 ? 0 : loss / (loss < 0 ? mesh.low : mesh.high);
        // Keep the plateau visibly flat, with a broad cool reflection from
        // the back edge and a subtle falloff toward the front of the plane.
        const reflection =
          mesh.plateau && loss === 0
            ? -0.05 * point.depth + 0.115 * Math.exp(-((point.x - 420) ** 2) / 22000)
            : 0;
        const channel = (k: number) => {
          const color = zero[k] + (end[k] - zero[k]) * fraction;
          return color * (diffuse + reflection) + (255 - color * diffuse) * (sheen + rim);
        };
        return {
          x: (point.x * width) / WIDTH,
          y: (point.y * height) / HEIGHT,
          depth: point.depth,
          loss,
          red: channel(0),
          green: channel(1),
          blue: channel(2),
        };
      });
      for (const [a, b, c] of mesh.triangles) {
        drawFacet(vertices[a], vertices[b], vertices[c], buffers.current, bands, mesh.low, mesh.high);
      }
      context.putImageData(image, 0, 0);
    };
    repaint.current();
  }, [scene, mesh, bands, dragging, points, eta, clipAtZero]);

  useEffect(() => {
    const redraw = () => repaint.current?.();
    const resize = new ResizeObserver(([entry]) => {
      setCompact(entry.contentRect.width < 540);
      redraw();
    });
    if (surface.current) resize.observe(surface.current);
    const theme = new MutationObserver(redraw);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", redraw);
    return () => {
      resize.disconnect();
      theme.disconnect();
      window.removeEventListener("resize", redraw);
      if (cameraFrame.current !== null) cancelAnimationFrame(cameraFrame.current);
    };
  }, []);

  const { project } = scene;
  const zeroStop = (-mesh.low / (mesh.high - mesh.low)) * 100;
  const legendGradient = `linear-gradient(90deg, ${mesh.low < 0 ? "var(--gem-surface-negative)" : "var(--gem-surface-zero)"} 0%, var(--gem-surface-zero) ${zeroStop}%, ${mesh.high > 0 ? "var(--gem-surface-positive)" : "var(--gem-surface-zero)"} 100%)`;
  const studentLoss = lossAt(points.student);
  const student = project(points.student, studentLoss);
  const studentZero = project(points.student, 0);
  const trace = guide?.map((p) => project(p, lossAt(p)));
  const surfacePoints = {
    anchor: project(points.anchor, lossAt(points.anchor)),
    target: project(points.target, lossAt(points.target)),
    student,
  };
  const base = CORNERS.map((point) => project(point, mesh.low));
  const axisCorner = CORNERS[base.indexOf(base.reduce((left, point) => (point.x < left.x ? point : left)))];
  const axisBottom = project(axisCorner, mesh.low);
  const axisTop = project(axisCorner, mesh.high);
  // A single affine transform projects all contours onto the ground. Their
  // (potentially thousands of) path coordinates stay fixed during rotation.
  const projectedContours = useMemo(
    () =>
      gpu
        ? []
        : contours
            .filter((contour) => contour.segments.length || contour.singleton)
            .map((contour) => ({
              ...contour,
              drawing: contour.segments.map((segment) => path(segment)).join(""),
            })),
    [contours, gpu],
  );
  const origin = project({ x: 0, y: 0 }, mesh.low);
  const xBasis = project({ x: 1, y: 0 }, mesh.low);
  const yBasis = project({ x: 0, y: 1 }, mesh.low);
  const groundTransform = `matrix(${xBasis.x - origin.x} ${xBasis.y - origin.y} ${yBasis.x - origin.x} ${yBasis.y - origin.y} ${origin.x} ${origin.y})`;

  // Reserve the actual screen-space footprints of each callout. Ticks are
  // optional at grazing angles where adjacent values would otherwise overlap.
  type Box = Point & { width: number; height: number };
  const occupied: Box[] = Object.values(surfacePoints).map((point) => ({
    x: point.x - 13,
    y: point.y - 13,
    width: 26,
    height: 26,
  }));
  const overlap = (box: Box) =>
    occupied.reduce(
      (total, other) =>
        total +
        Math.max(0, Math.min(box.x + box.width + 6, other.x + other.width) - Math.max(box.x - 6, other.x)) *
          Math.max(
            0,
            Math.min(box.y + box.height + 5, other.y + other.height) - Math.max(box.y - 5, other.y),
          ),
      0,
    );
  if (scene.view && vectors) {
    for (const point of [points.anchor, points.target, points.student, { x: 85, y: 390 }]) {
      const tip = project(point, scene.view.vectorLevel);
      occupied.push({ x: tip.x - 12, y: tip.y - 12, width: 24, height: 24 });
      const end = project(point, lossAt(point));
      occupied.push({
        x: Math.min(tip.x, end.x) - 3,
        y: Math.min(tip.y, end.y),
        width: Math.abs(tip.x - end.x) + 6,
        height: Math.abs(tip.y - end.y),
      });
    }
  }
  if (!gpu && Math.abs(student.y - studentZero.y) > 10)
    occupied.push({ x: studentZero.x - 9, y: studentZero.y - 9, width: 18, height: 18 });
  const pointLabels = (["student", "anchor", "target"] as const).map((name) => {
    const point = surfacePoints[name];
    const text = name === "student" ? "Student" : name === "anchor" ? "Anchor" : "Target";
    const width = (compact ? 17 : 10) * text.length + (compact ? 28 : 23);
    const height = compact ? 44 : 29;
    const gap = compact ? 22 : 14;
    const left = point.x - width - gap - 6,
      right = point.x + gap + 6;
    const above = point.y - height - gap,
      below = point.y + gap;
    const center = point.x - width / 2;
    const positions = [
      [right, above],
      [left, above],
      [right, below],
      [left, below],
      [center, above - height],
      [center, below + height],
      [left - gap * 3, above],
      [right + gap * 3, above],
      [left - gap * 3, below],
      [right + gap * 3, below],
      [left - width, above],
      [right + width, below],
    ];
    if (vectors && gpu) {
      // Prefer the outside of each projection stem to avoid crossing nearby
      // teachers and the central path between the student and its target.
      positions.unshift([point.x <= student.x ? left : right, point.y - height / 2]);
    }
    const centroidX = (student.x + surfacePoints.anchor.x + surfacePoints.target.x) / 3;
    const centroidY = (student.y + surfacePoints.anchor.y + surfacePoints.target.y) / 3;
    const choices = positions.map(([x, y], priority) => {
      const box = {
        x: clamp(x, 12, WIDTH - width - 12),
        y: clamp(y, 12, HEIGHT - height - 12),
        width,
        height,
      };
      // Prefer labels facing out from the group so the surface between
      // predictions stays visible, particularly in a narrow viewport.
      const inward =
        Number((x + width / 2 - point.x) * (point.x - centroidX) < 0) +
        Number((y + height / 2 - point.y) * (point.y - centroidY) < 0);
      return { box, score: overlap(box) * 100 + priority + inward * 4 };
    });
    const best = choices.reduce((first, second) => (first.score <= second.score ? first : second)).box;
    occupied.push(best);
    return { name, text, point, box: best };
  });
  const axisLabels: (Point & { value: string; title: boolean })[] = [];
  function labelAxis(value: string, x: number, y: number, title = false) {
    const height = compact ? 27 : 17;
    const width = Math.max(24, value.length * (compact ? 15 : 9));
    const box = { x: x - width / 2, y: y - height / 2, width, height };
    if (box.x < 3 || box.y < 3 || box.x + width > WIDTH - 3 || box.y + height > HEIGHT - 3 || overlap(box))
      return;
    axisLabels.push({ x, y, value, title });
    occupied.push(box);
  }
  labelAxis("L", Math.max(20, axisTop.x - 15), Math.max(20, axisTop.y - 22), true);
  const offset = compact ? 32 : 21;
  const xAxis = project({ x: 385, y: scene.frontY }, mesh.low);
  const yAxis = project({ x: scene.frontX, y: 190 }, mesh.low);
  labelAxis("v₁", xAxis.x - scene.sin * scene.yDirection * offset * 1.6, xAxis.y + offset * 1.55, true);
  labelAxis("v₂", yAxis.x + scene.cos * scene.xDirection * offset * 1.6, yAxis.y + offset * 1.55, true);
  for (const tick of [mesh.low, mesh.high, 0, ...mesh.ticks]) {
    const point = project(axisCorner, tick);
    labelAxis(format(tick), Math.max(24, point.x - (compact ? 42 : 30)), point.y);
  }
  for (const tick of X_TICKS) {
    const point = project({ x: 85 + tick * 100, y: scene.frontY }, mesh.low);
    labelAxis(
      format(tick),
      point.x - scene.sin * scene.yDirection * offset,
      point.y + Math.abs(scene.cos) * offset,
    );
  }
  for (const tick of Y_TICKS) {
    const point = project({ x: scene.frontX, y: 390 - tick * 100 }, mesh.low);
    labelAxis(
      format(tick),
      point.x + scene.cos * scene.xDirection * offset,
      point.y + Math.abs(scene.sin) * offset,
    );
  }

  const endDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    const start = drag.current;
    drag.current = null;
    setDragging(false);
    if (
      onPlace &&
      event.type === "pointerup" &&
      !start.moved &&
      Math.hypot(event.clientX - start.x, event.clientY - start.y) < 5
    ) {
      const rect = event.currentTarget.getBoundingClientRect();
      const tap = {
        x: ((event.clientX - rect.x) * WIDTH) / rect.width,
        y: ((event.clientY - rect.y) * HEIGHT) / rect.height,
      };
      const position = scene.view ? scene.view.pick(tap, lossAt) : pickVelocity(tap, scene.projected, mesh);
      if (position) onPlace(position);
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const rotateKeys = (event: KeyboardEvent<SVGSVGElement>) => {
    const step = 0.07;
    if (event.key === "Home") {
      event.preventDefault();
      setCamera(INITIAL_CAMERA);
      return;
    }
    const change =
      event.key === "ArrowLeft"
        ? { yaw: -step, elevation: 0 }
        : event.key === "ArrowRight"
          ? { yaw: step, elevation: 0 }
          : event.key === "ArrowUp"
            ? { yaw: 0, elevation: step }
            : event.key === "ArrowDown"
              ? { yaw: 0, elevation: -step }
              : null;
    if (!change) return;
    event.preventDefault();
    if (event.shiftKey && onPlace) {
      onPlace({
        x: clamp(points.student.x + Math.sign(change.yaw) * 6, 0, 780),
        y: clamp(points.student.y - Math.sign(change.elevation) * 6, 0, 450),
      });
      return;
    }
    setCamera((current) => ({
      yaw: current.yaw + change.yaw,
      elevation: clamp(current.elevation + change.elevation, 0.25, 1.23),
    }));
  };

  // As in the journey, draw the three velocity vectors together on a
  // lifted plane. Dotted stems end at the actual loss of each prediction.
  const vectorLevel = scene.view?.vectorLevel ?? mesh.high;
  const vectorOrigin = project({ x: 85, y: 390 }, vectorLevel);
  const plate = scene.view
    ? path(
        scene.view.plate.map((point) => project(point, vectorLevel)),
        true,
      )
    : "";
  const colors = { anchor: "#9de6ff", target: "#ff9a81", student: "#fff9e6" };

  return (
    <div
      className="gem-loss-surface"
      ref={surface}
      data-compact={compact}
      data-renderer={gpu ? "webgl" : "canvas"}
    >
      <div className="gem-surface-topline">
        <output aria-label="Student loss">
          Student loss <strong>{studentLoss.toFixed(3)}</strong>
        </output>
        {gpu && (
          <button
            className="gem-toggle-vectors"
            type="button"
            aria-pressed={vectors}
            onClick={() => setVectors(!vectors)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2 14 13 3M5 3h8v8" />
            </svg>
            Vectors
          </button>
        )}
        <button type="button" onClick={() => setCamera(INITIAL_CAMERA)}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 3v4h4M2 7a6 6 0 1 1 .8 4.2" />
          </svg>
          Reset view
        </button>
      </div>
      <div className="gem-surface-stage">
        <canvas className="gem-relief-canvas" ref={glCanvas} aria-hidden="true" />
        <svg
          className="gem-surface-canvas"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="group"
          tabIndex={0}
          aria-label="Rotatable three-dimensional GEM loss surface"
          aria-describedby={`${id}-instructions ${id}-scale`}
          data-dragging={dragging}
          onKeyDown={rotateKeys}
          onPointerDown={(event) => {
            if (event.button !== 0 || !event.isPrimary) return;
            event.preventDefault();
            event.currentTarget.focus({ preventScroll: true });
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = {
              pointerId: event.pointerId,
              x: event.clientX,
              y: event.clientY,
              camera,
              moved: false,
            };
          }}
          onPointerMove={(event) => {
            const start = drag.current;
            if (!start || start.pointerId !== event.pointerId) return;
            if (!start.moved && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 5) return;
            start.moved = true;
            setDragging(true);
            const width = event.currentTarget.getBoundingClientRect().width;
            if (!width) return;
            pendingCamera.current = {
              yaw: start.camera.yaw + ((event.clientX - start.x) / width) * 3.5,
              elevation: clamp(
                start.camera.elevation - ((event.clientY - start.y) / width) * 2.2,
                0.25,
                1.23,
              ),
            };
            if (cameraFrame.current === null)
              cameraFrame.current = requestAnimationFrame(() => {
                if (pendingCamera.current) setCamera(pendingCamera.current);
                pendingCamera.current = null;
                cameraFrame.current = null;
              });
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={() => {
            drag.current = null;
            setDragging(false);
          }}
        >
          <title>GEM loss over student velocity predictions</title>
          <desc>
            Height encodes loss on an automatically fitted scale. Teacher and student markers lie at their
            exact loss values.{" "}
            {gpu &&
              vectors &&
              "Rings on the upper plate show the distances from the student to each teacher."}
          </desc>
          {!gpu && (
            <>
              <defs>
                <linearGradient id={`${id}-base`} x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="#0d1b2b" />
                  <stop offset="1" stopColor="#1c324c" />
                </linearGradient>
              </defs>
              <path d={path(base, true)} fill={`url(#${id}-base)`} />
              <g className="gem-surface-grid">
                {Array.from({ length: 13 }, (_, i) => DOMAIN_MIN_X + i * 100).map((x) => (
                  <path
                    key={`x${x}`}
                    d={path([
                      project({ x, y: DOMAIN_MIN_Y }, mesh.low),
                      project({ x, y: DOMAIN_MAX_Y }, mesh.low),
                    ])}
                  />
                ))}
                {Array.from({ length: 9 }, (_, i) => DOMAIN_MIN_Y + i * 100).map((y) => (
                  <path
                    key={`y${y}`}
                    d={path([
                      project({ x: DOMAIN_MIN_X, y }, mesh.low),
                      project({ x: DOMAIN_MAX_X, y }, mesh.low),
                    ])}
                  />
                ))}
              </g>
              <g
                className="gem-surface-projected-contours"
                transform={groundTransform}
                aria-label={`Contours projected onto the base at loss ${format(mesh.low)}`}
              >
                {projectedContours.map((contour) => (
                  <g key={contour.level} className={major(contour.level) ? "is-major" : "is-minor"}>
                    {contour.drawing && (
                      <path d={contour.drawing} vectorEffect="non-scaling-stroke">
                        <title>{`Projected contour L = ${format(contour.level)}`}</title>
                      </path>
                    )}
                    {contour.singleton && <circle cx={contour.singleton.x} cy={contour.singleton.y} r="5" />}
                  </g>
                ))}
              </g>
              <path d={path(base, true)} className="gem-surface-base-outline" />
              {mesh.low < 0 && (
                <path
                  d={path(
                    CORNERS.map((point) => project(point, 0)),
                    true,
                  )}
                  className="gem-surface-zero-plane"
                >
                  <title>L = 0 reference plane</title>
                </path>
              )}
              <foreignObject
                className="gem-surface-mesh"
                x="0"
                y="0"
                width={WIDTH}
                height={HEIGHT}
                aria-hidden="true"
                data-facet-count={mesh.triangles.length}
              >
                <canvas ref={canvas} width={WIDTH} height={HEIGHT} />
              </foreignObject>
            </>
          )}
          <g
            className="gem-surface-axes"
            aria-label="Velocity axes in units of 100 diagram pixels. The vertical axis shows loss."
          >
            <path d={path([axisBottom, axisTop])} />
            {mesh.ticks.map((tick) => {
              const point = project(axisCorner, tick);
              return <path key={tick} d={`M${point.x},${point.y}h-6`} />;
            })}
            {axisLabels.map(({ x, y, value, title }, index) => (
              <text
                key={index}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                className={title ? "gem-surface-axis-name" : undefined}
              >
                {value}
              </text>
            ))}
          </g>
          {gpu && vectors && (
            <g className="gem-elevated-vectors">
              <defs>
                <clipPath id={`${id}-plate`}>
                  <path d={plate} />
                </clipPath>
              </defs>
              <path
                d={plate}
                fill="#749bce"
                fillOpacity=".15"
                stroke="#b1dcff"
                strokeOpacity=".52"
                strokeWidth="1.5"
              />
              <g clipPath={`url(#${id}-plate)`}>
                {(["anchor", "target"] as const).map((name) => {
                  const distance = Math.hypot(
                    points.student.x - points[name].x,
                    points.student.y - points[name].y,
                  );
                  const ring = Array.from({ length: 128 }, (_, i) => {
                    const angle = (2 * Math.PI * i) / 128;
                    return project(
                      {
                        x: points.student.x + distance * Math.cos(angle),
                        y: points.student.y + distance * Math.sin(angle),
                      },
                      vectorLevel,
                    );
                  });
                  return (
                    <path
                      key={name}
                      d={path(ring, true)}
                      stroke={colors[name]}
                      strokeWidth={compact ? 2.5 : 1.65}
                      strokeOpacity=".82"
                      fill="none"
                    />
                  );
                })}
              </g>
              {(["anchor", "target", "student"] as const).map((name) => {
                const end = project(points[name], vectorLevel);
                const dx = end.x - vectorOrigin.x,
                  dy = end.y - vectorOrigin.y;
                const length = Math.hypot(dx, dy);
                const ink = colors[name];
                const head = Math.min(compact ? 20 : 13, length * 0.45);
                return (
                  <g key={name}>
                    <path
                      d={path([surfacePoints[name], end])}
                      stroke={ink}
                      strokeDasharray="4 4"
                      strokeOpacity=".8"
                      fill="none"
                    />
                    {length > 2 && (
                      <g
                        transform={`translate(${end.x} ${end.y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}
                      >
                        <path
                          d={`M${-length} 0H${-0.7 * head}`}
                          stroke={ink}
                          strokeWidth={compact ? 4 : 2.8}
                        />
                        <path d="M0 0L-1 .4V-.4Z" transform={`scale(${head})`} fill={ink} />
                      </g>
                    )}
                  </g>
                );
              })}
              <circle cx={vectorOrigin.x} cy={vectorOrigin.y} r={compact ? 7 : 5} fill="#eff4ff" />
            </g>
          )}
          {trace && trace.length > 1 && (
            <g fill="none" stroke="#fff" pointerEvents="none">
              <path d={path(trace)} strokeWidth="4" stroke="#182137" strokeOpacity=".64" />
              <path d={path(trace)} strokeWidth="2" strokeDasharray="4 4" />
              {[trace[0], trace[trace.length - 1]].map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r="6" fill={i ? "#204c75" : "#6c4a4b"} strokeWidth="2" />
              ))}
            </g>
          )}
          <g className="gem-surface-leaders">
            {pointLabels.map(({ name, point, box }) => (
              <path
                key={name}
                className={`gem-surface-${name}`}
                d={path([point, { x: box.x + box.width / 2, y: box.y + box.height / 2 }])}
              />
            ))}
          </g>
          <g className="gem-surface-student" aria-label={`Student loss ${studentLoss.toFixed(3)}`}>
            {!gpu && Math.abs(student.y - studentZero.y) > 10 && (
              <>
                <path d={path([studentZero, student])} />
                <circle className="gem-surface-student-zero" cx={studentZero.x} cy={studentZero.y} r="3" />
              </>
            )}
          </g>
          <g className="gem-surface-markers">
            {(["anchor", "target", "student"] as const).map((name) => {
              const point = surfacePoints[name];
              const radius = name === "anchor" ? 9 : name === "target" ? 7 : 6;
              return (
                <g
                  className={`gem-surface-${name}`}
                  key={name}
                  aria-label={`${name} loss ${lossAt(points[name]).toFixed(3)}`}
                >
                  <circle cx={point.x} cy={point.y} r={radius + 7} opacity=".2" />
                  <circle cx={point.x} cy={point.y} r={radius} stroke="#102033" strokeWidth="2.5" />
                  <title>{`${name} · L = ${format(lossAt(points[name]))}`}</title>
                </g>
              );
            })}
          </g>
          <g className="gem-surface-point-labels">
            {pointLabels.map(({ name, text, box }) => (
              <g key={name} className={`gem-surface-${name}`}>
                <rect x={box.x} y={box.y} width={box.width} height={box.height} rx={compact ? 11 : 8} />
                <text
                  x={box.x + box.width / 2}
                  y={box.y + box.height / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {text}
                </text>
              </g>
            ))}
          </g>
        </svg>
      </div>
      <div className="gem-surface-scale" id={`${id}-scale`}>
        {gpu ? (
          <div className="gem-shader-key">
            <span>{mesh.plateau ? "Zero-loss plateau" : mesh.low < 0 ? "Negative loss" : "Zero loss"}</span>
            <span>Positive loss</span>
          </div>
        ) : (
          <div
            className="gem-surface-color-key"
            role="img"
            aria-label={`Loss scale from ${format(mesh.low)} to ${format(mesh.high)}. Increasing loss goes from blue to coral.`}
          >
            <span>{format(mesh.low)}</span>
            <i style={{ background: legendGradient }}>
              {mesh.low < 0 && mesh.high > 0 ? <span style={{ left: `${zeroStop}%` }}>0</span> : null}
            </i>
            <span>{format(mesh.high)}</span>
          </div>
        )}
        {!gpu && mesh.plateau && <span className="gem-surface-flat">Zero-loss plateau</span>}
        <span>Height shows loss</span>
      </div>
      <p className="gem-surface-instructions" id={`${id}-instructions`}>
        Drag or use the arrow keys to rotate.{" "}
        {onPlace && <>Tap the surface or use Shift + arrows to move the student.</>}
      </p>
    </div>
  );
}
