import * as T from "three";
import { makeTexture, plates, type Folio } from "./folio-plates";
import type { JourneyScene } from "./journey-types";

import type { Story } from "./story-tools";

type Point = [number, number, number];
type Pose = [x: number, y: number, z: number, width: number, tilt: number, yaw: number];

// Only the opening pose reprises the archive art. The chapters after it
// have their own geometry, with one dynamically loaded module per paper.
const stories: Record<Folio, () => Promise<Story>> = {
  defame: async () => (await import("../defame/defame-story")).defameStory,
  infact: async () => (await import("../infact/infact-story")).infactStory,
  iris: async () => (await import("../iris/iris-story")).irisStory,
  eeb: async () => (await import("../erased-but-not-forgotten/eeb-story")).eebStory,
  plw: async () => (await import("../plw/plw-story")).plwStory,
  fire: async () => (await import("../fighting-fire-with-fire/fire-story")).fireStory,
  obliviate: async () => (await import("../obliviate/obliviate-story")).obliviateStory,
  tobac: async () => (await import("../token-by-token/tobac-story")).tobacStory,
};
const covers: Record<Folio, Pose[]> = {
  defame: [],
  infact: [],
  iris: [],
  plw: [],
  tobac: [
    [-184, 60, 8, 172, 0.105, 0.22],
    [-6, -23, 10, 205, 0.07, 0.1],
    [191, -42, 31, 162, -0.065, -0.26],
  ],
  fire: [
    [-120, -8, -7, 216, 0.12, 0.17],
    [100, 2, 10, 229, -0.085, -0.24],
    [118, 17, 40, 229, -0.085, -0.24],
  ],
  eeb: [
    [-177, 64, -25, 146, 0.115, 0.16],
    [-103, -56, 46, 187, 0.07, 0.16],
    [113, 9, -9, 243, -0.093, -0.24],
  ],
  obliviate: [
    [-139, -13, 5, 239, 0.08, 0.24],
    [122, 4, 15, 243, -0.11, -0.26],
  ],
};

const vertexShader = `
varying vec2 v;
void main(){
  v=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader = `
varying vec2 v;
uniform sampler2D ink, alternate;
uniform float opacity,change,time,phase,scan,snow;
void main(){
  float amount=change;
  #ifdef RASTER
    float cell=dot(floor(vec2(v.x,1.-v.y)*5.),vec2(1.,5.));
    amount=smoothstep(cell,cell+1.,change*25.);
  #endif
  vec4 color=mix(texture2D(ink,v),texture2D(alternate,v),amount);
  if(color.a<.004)discard;
  float spot=v.x+v.y*.39-phase;
  float shine=.026*exp(-20.*spot*spot)+.085*exp(-300.*spot*spot);
  color.rgb=color.rgb*(.9+.15*v.y)+shine;
  #ifdef SCAN
    float d=v.x-mix(.05,.95,.5+.48*sin(1.7*time));
    color.rgb+=scan*vec3(.39,.65,.78)*(.52*exp(-abs(d)*38.)+.5*exp(-abs(d)*330.));
  #endif
  #ifdef SNOW
    vec2 grid=floor(v*163.);
    float noise=fract(sin(dot(grid,vec2(12.9898,78.233)))*4375.5);
    float edge=min(min(v.x,v.y),min(1.-v.x,1.-v.y));
    color.rgb=mix(color.rgb,mix(vec3(.018,.056,.1),vec3(.55,.78,.92),noise*noise),snow*smoothstep(.05,.06,edge));
  #endif
  gl_FragColor=vec4(color.rgb,opacity*color.a);
  #include <colorspace_fragment>
}`;

// Draw a fine curved signal in the space between the moving plates.
function route(scene: T.Group, color: string, bend: number) {
  const shape = new T.CubicBezierCurve3();
  const geometry = new T.BufferGeometry();
  const line = new T.BufferAttribute(new Float32Array(33 * 3), 3);
  geometry.setAttribute("position", line);
  const stroke = new T.Line(
    geometry,
    new T.LineBasicMaterial({ color, transparent: true, depthWrite: false }),
  );
  stroke.frustumCulled = false;
  const pulse = new T.Mesh(
    new T.SphereGeometry(3, 14, 10),
    new T.MeshBasicMaterial({ color, transparent: true }),
  );
  scene.add(stroke, pulse);
  const tmp = new T.Vector3();
  return (a: Point, b: Point, time: number, strength: number) => {
    shape.v0.set(...a);
    shape.v3.set(...b);
    shape.v1.lerpVectors(shape.v0, shape.v3, 0.29).y += bend;
    shape.v2.lerpVectors(shape.v0, shape.v3, 0.73).y += bend;
    for (let i = 0; i < 33; i++) {
      shape.getPoint(i / 32, tmp);
      line.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    line.needsUpdate = true;
    shape.getPoint(time % 1, pulse.position);
    stroke.material.opacity = 0.8 * strength;
    pulse.material.opacity = strength;
    pulse.visible = strength > 0.03;
  };
}

export async function createFolioScene(study: Folio, host: HTMLElement): Promise<JourneyScene> {
  const art = host.querySelector<SVGElement>(".jy-print .ax-art > g")!;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(28, 1, 1, 3000);
  const tint = getComputedStyle(host).getPropertyValue("--jy-ink").trim();
  const cover = new T.Group();
  const root = new T.Group();
  scene.add(cover, root);
  const story = stories[study]();
  const prints = await Promise.all(
    plates[study].map(async (spec, i) => {
      const ink = await makeTexture(art, spec, false);
      const alternate = spec.alternate || spec.reveal ? await makeTexture(art, spec, true) : ink;
      const uniforms = {
        ink: { value: ink },
        alternate: { value: alternate },
        opacity: { value: 1 },
        change: { value: 0 },
        time: { value: 0 },
        phase: { value: 0 },
        scan: { value: 0 },
        snow: { value: 0 },
      };
      const mat = new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        transparent: true,
        depthWrite: false,
        defines: spec.effect ? { [spec.effect.toUpperCase()]: 1 } : {},
      });
      const plate = new T.Mesh(new T.PlaneGeometry(1, spec.box[3] / spec.box[2]), mat);
      plate.renderOrder = 10 + i;
      if (covers[study].length) cover.add(plate);
      return plate;
    }),
  );
  const hasCover = covers[study].length > 0;
  const branches = study === "obliviate" ? [route(cover, tint, 16), route(cover, tint, -16)] : [];
  const edges =
    !hasCover || study === "obliviate" || study === "fire"
      ? []
      : [route(cover, tint, study === "eeb" ? -32 : 22), route(cover, tint, -22)];
  function at(i: number, x: number, y: number): Point {
    const p = prints[i];
    return new T.Vector3(x, y, -0.02)
      .multiplyScalar(p.scale.x)
      .applyQuaternion(p.quaternion)
      .add(p.position)
      .toArray();
  }
  const layers = prints.map((original) => {
    const print = hasCover ? original.clone() : original;
    const material = original.material;
    // Keep the GPU textures shared. A ShaderMaterial clone would duplicate them.
    const uniforms = Object.fromEntries(
      Object.entries(material.uniforms).map(([k, u]) => [k, { value: u.value }]),
    );
    if (hasCover)
      print.material = new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        defines: material.defines,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      });
    print.visible = false;
    root.add(print);
    return print;
  });
  const advance = (await story)({ host, root, prints: layers, tint });
  let yaw = 0,
    tilt = 0;
  return {
    scene,
    camera,
    dispose() {
      for (const p of prints) {
        const { ink, alternate } = p.material.uniforms;
        ink.value.dispose();
        if (alternate.value !== ink.value) alternate.value.dispose();
      }
      scene.traverse((obj) => {
        if (obj instanceof T.InstancedMesh) obj.dispose();
      });
    },
    rotate(dx, dy) {
      yaw = T.MathUtils.clamp(yaw + dx, -0.46, 0.46);
      tilt = T.MathUtils.clamp(tilt + dy, -0.27, 0.27);
    },
    update(progress, time, aspect, x, y) {
      const t = progress * 4;
      const enter = hasCover ? T.MathUtils.smoothstep(t, 0.04, 0.96) : 1;
      const space = Math.max(360, 615 / aspect);
      const range = space / (2 * Math.tan((14 * Math.PI) / 180));
      camera.position.set(x * 45 + 19 * Math.sin(t * 1.83), y * 28 + 10, range + 26);
      camera.lookAt(0, 0, 0);
      // Lift the cover away as the experiment rises into the same frame.
      const travel = space * 0.56 + 192;
      cover.visible = enter < 1;
      root.visible = enter > 0;
      if (root.visible) {
        root.position.set(0, travel * (enter - 1), -110 * (1 - enter));
        root.rotation.set(tilt + 0.23 * (1 - enter), yaw - 0.18 * (1 - enter), 0);
        layers.forEach((layer, i) => {
          const u = layer.material.uniforms;
          u.time.value = time;
          u.phase.value = ((time * 0.124 + 0.32 * i + 0.26 * t + 0.1) % 1) * 2.5 - 0.55;
        });
        advance(hasCover ? Math.max(1, t) : t, time, aspect);
      }
      if (!cover.visible) return;
      cover.position.set(0, enter * travel, -110 * enter);
      cover.rotation.set(tilt - 0.18 * enter, yaw + 0.14 * enter, 0);
      prints.forEach((plate, n) => {
        const [px, py, pz, size, roll, turn] = covers[study][n];
        const u = plate.material.uniforms;
        const layer = study === "fire" && n === 2 ? 1 : n;
        const breath = Math.sin(0.69 * time + 1.6 * layer);
        plate.position.set(px, py + breath * 2, pz);
        plate.rotation.set(-0.04 + 0.04 * y, turn + 0.065 * x + 0.016 * breath, roll);
        plate.scale.setScalar(size);
        u.phase.value = ((time * 0.124 + 0.32 * layer + 0.1) % 1) * 2.5 - 0.55;
        u.time.value = time;
        u.scan.value = study === "plw" ? 1 : 0;
        u.snow.value = 0.73;
      });
      const signal = time * 0.53 + 0.32;
      if (study === "obliviate") {
        branches.forEach((branch, j) =>
          branch(at(0, 0.46, j === 0 ? 0.16 : -0.16), at(1, -0.4, 0), signal, 0.95),
        );
      } else if (study !== "fire") {
        edges[0](at(0, 0.26, 0), at(1, -0.43, 0), signal, 1);
        edges[1](at(1, 0.41, 0), at(2, -0.36, 0), signal + 0.47, 1);
      }
    },
  };
}
