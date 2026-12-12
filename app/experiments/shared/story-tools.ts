import * as THREE from "three";

export function label(text: string, color: string, size = 18) {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  ctx.font = "600 45px system-ui";
  c.width = Math.ceil(ctx.measureText(text).width) + 128;
  c.height = 88;
  ctx.fillStyle = "#0a1422dd";
  ctx.beginPath();
  ctx.roundRect(35, 5, c.width - 70, 78, 39);
  ctx.fill();
  ctx.font = "600 45px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, c.width / 2, 42);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false }),
  );
  sprite.scale.set((c.width * size) / 45, (c.height * size) / 45, 1);
  sprite.renderOrder = 100;
  return sprite;
}

type Point = [number, number, number];
type Print = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

// A continuous chapter coordinate from motivation (1) to result (4).
// Studies without archive prints draw their own cover at chapter 0.
// The cover and story share textures but have independent materials and poses.
export type Story = (stage: {
  host: HTMLElement;
  root: THREE.Group;
  prints: Print[];
  tint: string;
}) => (chapter: number, time: number, aspect: number) => void;

function ink(color: string, opacity: number) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
}

export function path(points: Point[], color: string, opacity = 1, radius = 0.9) {
  const shape = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(
    new THREE.TubeGeometry(shape, Math.max(8, points.length * 3), radius, 6),
    ink(color, opacity),
  );
}

export function pane(width: number, height: number, color: string, opacity = 0.16) {
  const glass = ink(color, opacity);
  glass.side = THREE.DoubleSide;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), glass);
}

export function bead(color: string, radius = 3) {
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 10), ink(color, 1));
}
