import * as T from "three";
import { makeTexture, plates, type Folio } from "./folio-plates";
import type { JourneyScene } from "./journey-types";

const smooth = (t: number, from: number, to: number) => T.MathUtils.smoothstep(t, from, to);
const mix = T.MathUtils.lerp;
type Point = [number, number, number];
type Pose = [x: number, y: number, z: number, width: number, tilt: number, yaw: number, opacity?: number];

// Five poses per object. Camera units match the original 600-wide drawing.
// Chapter 1 always isolates the problem before introducing the intervention.
const staging: Record<Folio, Pose[][]> = {
  iris: [
    [
      [-173, -13, 13, 203, 0.13, 0.28],
      [-137, 5, 0, 226, 0.07, 0.29],
      [-76, -8, 0, 253, 0.1, 0.24],
      [-193, -5, 0, 148, 0.06, 0.37],
      [-181, 9, 0, 151, 0.1, 0.28],
    ],
    [
      [-189, 0, 41, 203, 0.13, 0.28],
      [-142, 7, 5, 226, 0.07, 0.29, 0],
      [-46, 12, 68, 253, 0.1, 0.24],
      [-195, -3, 3, 148, 0.06, 0.37],
      [-183, 11, 3, 151, 0.1, 0.28],
    ],
    [
      [202, 0, -12, 162, -0.08, -0.24],
      [137, -5, 0, 226, -0.07, -0.29],
      [198, 0, -30, 112, -0.04, -0.26, 0.36],
      [194, 0, 0, 148, -0.08, -0.22],
      [104, -2, 32, 237, -0.06, -0.19],
    ],
  ],
  plw: [
    [
      [-161, 32, -35, 178, 0.15, 0.25],
      [-131, 12, 9, 192, 0.1, 0.2],
      [-78, 0, 30, 253, 0.07, 0.15],
      [-183, 26, -32, 145, 0.13, 0.3, 0.56],
      [-201, 20, -28, 133, 0.1, 0.24],
    ],
    [
      [25, -2, 8, 232, 0.065, -0.14],
      [109, -6, 9, 229, -0.05, -0.21],
      [157, -18, -59, 172, -0.15, -0.44],
      [24, 3, 22, 251, 0.045, -0.12],
      [-18, 4, 0, 184, 0.08, 0.23],
    ],
    [
      [169, -82, 51, 144, 0.06, -0.22],
      [184, -85, 50, 123, 0, -0.2, 0],
      [201, -84, 47, 114, 0.06, -0.12, 0],
      [174, -95, 44, 130, 0.05, -0.19, 0.28],
      [163, -16, 48, 184, -0.04, -0.14],
    ],
  ],
  tobac: [
    [
      [-184, 60, 8, 172, 0.105, 0.22],
      [-192, 48, 4, 130, 0.06, 0.19],
      [-100, 6, 36, 258, 0.055, 0.16],
      [-189, 42, -42, 128, 0.1, 0.25],
      [-231, 66, -33, 99, 0.07, 0.19, 0.7],
    ],
    [
      [-6, -23, 10, 205, 0.07, 0.1],
      [0, 0, 0, 227, 0.04, -0.1],
      [167, -31, -40, 158, -0.08, -0.34],
      [7, 2, 27, 249, -0.04, -0.13],
      [-70, 5, 0, 200, 0.07, 0.2],
    ],
    [
      [191, -42, 31, 162, -0.065, -0.26],
      [205, -46, 25, 142, -0.065, -0.22],
      [226, -101, -19, 84, -0.04, -0.22, 0],
      [192, -51, -7, 121, -0.07, -0.22, 0.28],
      [157, -6, 25, 204, -0.035, -0.2],
    ],
  ],
  fire: [
    [
      [-120, -8, -7, 216, 0.12, 0.17],
      [-134, 6, 4, 219, 0.07, 0.19],
      [-72, -6, 38, 274, 0.047, 0.17],
      [-200, 0, -64, 122, 0.14, 0.4, 0.55],
      [-195, 12, -75, 143, 0.16, 0.38, 0.48],
    ],
    [
      [100, 2, 10, 229, -0.085, -0.24],
      [117, -6, 6, 221, -0.08, -0.22],
      [163, -2, -42, 161, -0.15, -0.28],
      [21, -16, 1, 234, -0.025, -0.14],
      [41, 0, 10, 276, 0, -0.03],
    ],
    [
      [118, 17, 40, 229, -0.085, -0.24],
      [124, 0, 24, 221, -0.08, -0.22, 0],
      [186, 21, -4, 161, -0.15, -0.28, 0.6],
      [90, 16, 85, 234, -0.025, -0.14],
      [41, 0, 11, 276, 0, -0.03],
    ],
  ],
  eeb: [
    [
      [-177, 64, -25, 146, 0.115, 0.16],
      [-189, 39, -23, 134, 0.06, 0.2],
      [-178, 14, 0, 139, 0.06, 0.21],
      [-193, 20, -30, 122, 0.08, 0.31],
      [-190, 6, 18, 144, 0.07, 0.22],
    ],
    [
      [-103, -56, 46, 187, 0.07, 0.16],
      [-58, -41, 18, 163, 0.03, 0.19],
      [14, 2, 34, 217, 0.035, -0.08],
      [-46, -19, 37, 190, 0.04, 0.16],
      [-31, -29, 27, 157, 0.03, 0.13],
    ],
    [
      [113, 9, -9, 243, -0.093, -0.24],
      [138, 7, 5, 227, -0.06, -0.22],
      [211, -6, -22, 114, -0.09, -0.25],
      [156, 0, 0, 183, -0.06, -0.2],
      [150, 13, 0, 196, -0.07, -0.17],
    ],
  ],
  obliviate: [
    [
      [-139, -13, 5, 239, 0.08, 0.24],
      [-180, 22, -42, 155, 0.085, 0.38, 0.62],
      [-80, 1, 36, 337, 0.025, 0.13],
      [-46, 2, 29, 387, 0.018, 0.065],
      [-177, 18, -40, 147, 0.07, 0.29, 0.62],
    ],
    [
      [122, 4, 15, 243, -0.11, -0.26],
      [73, 1, 29, 262, -0.055, -0.15],
      [203, -17, -36, 122, -0.095, -0.37],
      [228, -14, -50, 89, -0.065, -0.28, 0.47],
      [69, 0, 23, 261, -0.04, -0.18],
    ],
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

// A spherical bundle of tangent vectors. Shortening the shafts in place
// preserves the locations at which the editor predicts each velocity.
function field(scene: T.Scene) {
  const count = 165;
  const root = new T.Group();
  scene.add(root);
  const ball = new T.Mesh(
    new T.SphereGeometry(77, 48, 32),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { fade: { value: 1 } },
      vertexShader: `varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 n;uniform float fade;void main(){
      float rim=pow(1.-max(0.,normalize(n).z),2.);
      gl_FragColor=vec4(.42,.78,1.,fade*(.065+.36*rim));
    }`,
    }),
  );
  const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false });
  const shafts = new T.InstancedMesh(new T.CylinderGeometry(0.76, 0.76, 1, 6), material, count);
  const heads = new T.InstancedMesh(new T.ConeGeometry(2.4, 4.7, 7), material, count);
  const dummy = new T.Object3D();
  const axis = new T.Vector3(0, 1, 0);
  root.add(ball, shafts, heads);
  const arrows = Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y),
      phi = i * 2.399963;
    const pos = new T.Vector3(r * Math.cos(phi), y, r * Math.sin(phi));
    const tangent = new T.Vector3(-pos.z, 0.42 + 0.25 * Math.sin(phi * 2), pos.x);
    tangent.addScaledVector(pos, -pos.dot(tangent)).normalize();
    return { pos: pos.multiplyScalar(77), tangent };
  });
  const color = new T.Color();
  return (t: number, time: number) => {
    const why = 1 - smooth(Math.abs(t - 1), 0, 1),
      cool = smooth(t, 2.25, 3.15);
    const focus = smooth(t, 2, 3) - smooth(t, 3, 4);
    root.position.set(26 - 26 * focus - 92 * smooth(t, 3, 4), 0, -34 + 34 * focus);
    root.scale.setScalar((0.89 + 0.5 * focus - 0.22 * smooth(t, 3, 4)) * (1 - 0.5 * why));
    root.rotation.set(0.26, time * 0.21 + t * 0.47, 0.37);
    material.opacity = ball.material.uniforms.fade.value =
      (1 - why) * (1 - 0.86 * (smooth(t, 1, 2) - smooth(t, 2, 3)));
    arrows.forEach(({ pos, tangent }, i) => {
      const len = (16 + 4 * Math.sin(i * 1.1 + time)) * (1 - 0.86 * cool);
      dummy.quaternion.setFromUnitVectors(axis, tangent);
      dummy.position.copy(pos).addScaledVector(tangent, len / 2);
      dummy.scale.set(0.84, len, 0.84);
      dummy.updateMatrix();
      shafts.setMatrixAt(i, dummy.matrix);
      dummy.position.copy(pos).addScaledVector(tangent, len + 1);
      dummy.scale.setScalar(0.96 - 0.42 * cool);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
      const depth = (pos.z * Math.cos(root.rotation.y) - pos.x * Math.sin(root.rotation.y)) / 77;
      color.setRGB(0.42, 0.78, 1).multiplyScalar(0.52 + depth * 0.46);
      shafts.setColorAt(i, color);
      heads.setColorAt(i, color);
    });
    for (const mesh of [shafts, heads]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  };
}

// Draw a fine curved signal in the space between the moving plates.
function route(scene: T.Scene, color: string, bend: number) {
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
      scene.add(plate);
      return plate;
    }),
  );
  const arrows = study === "iris" ? field(scene) : null;
  const branches = study === "obliviate" ? [route(scene, tint, 16), route(scene, tint, -16)] : [];
  const edges =
    study === "obliviate" || study === "fire"
      ? []
      : [route(scene, tint, study === "eeb" ? -32 : 22), route(scene, tint, -22)];
  function at(i: number, x: number, y: number): Point {
    const p = prints[i];
    return new T.Vector3(x, y, -0.02)
      .multiplyScalar(p.scale.x)
      .applyQuaternion(p.quaternion)
      .add(p.position)
      .toArray();
  }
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
    update(progress, time, aspect, x, y) {
      const t = progress * 4,
        i = Math.min(3, Math.floor(t)),
        f = smooth(t - i, 0, 1);
      const why = smooth(t, 0, 1) - smooth(t, 1, 2);
      const space = Math.max(330, 615 / aspect);
      const range = space / (2 * Math.tan((14 * Math.PI) / 180));
      camera.position.set(x * 45 + 19 * Math.sin(t * 1.83), y * 28 + 10, range + 26);
      camera.lookAt(0, 0, 0);
      prints.forEach((plate, n) => {
        const poses = staging[study][n],
          a = poses[i],
          b = poses[i + 1];
        const u = plate.material.uniforms;
        // The acetate and its printed sheet must line up at the last stop.
        const layer = study === "fire" && n === 2 ? 1 : study === "iris" && n === 1 ? 0 : n;
        const breath = Math.sin(0.69 * time + 1.6 * layer);
        plate.position.set(mix(a[0], b[0], f), mix(a[1], b[1], f) + breath * 2, mix(a[2], b[2], f));
        plate.rotation.set(
          -0.04 + 0.04 * y,
          mix(a[5], b[5], f) + 0.065 * x + 0.016 * breath,
          mix(a[4], b[4], f),
        );
        plate.scale.setScalar(mix(a[3], b[3], f));
        u.opacity.value = mix(a[6] ?? 1, b[6] ?? 1, f);
        u.phase.value = ((time * 0.124 + 0.32 * layer + 0.26 * t + 0.1) % 1) * 2.5 - 0.55;
        u.time.value = time;
        u.scan.value =
          study === "obliviate" ? smooth(t, 2, 2.8) : study === "fire" ? smooth(t, 3.55, 4) : 1 - why;
        u.snow.value = 0.73 * (1 - smooth(t, 0, 0.92)) + smooth(t, 3.03, 3.96);
      });
      const signal = time * 0.53 + 0.32 + t * 0.16;
      const change = (n: number, v: number) => {
        prints[n].material.uniforms.change.value = v;
      };
      if (study === "iris") {
        arrows!(t, time);
        edges[0](at(0, 0.35, 0), [0, 0, -94], signal, 0.76);
        edges[1]([0, 0, -94], at(2, -0.4, 0), signal + 0.5, 0.76);
      } else if (study === "obliviate") {
        change(1, smooth(t, 3.03, 3.97));
        for (const [j, branch] of branches.entries()) {
          branch(at(0, 0.46, j === 0 ? 0.16 : -0.16), at(1, -0.4, 0), signal, 0.95 - 0.64 * why);
        }
      } else if (study !== "fire") {
        let left = 1,
          right = 1;
        if (study === "eeb") {
          change(0, why + smooth(t, 2.1, 2.65) - smooth(t, 3.16, 3.5));
          change(1, why + smooth(t, 2.21, 2.77));
          change(2, why + smooth(t, 2.5, 2.98) - smooth(t, 3.52, 3.97));
          right = 1 - prints[2].material.uniforms.change.value;
        } else if (study === "tobac") {
          change(1, smooth(t, 1, 1.94) - smooth(t, 2.2, 2.91));
          right = prints[2].material.uniforms.opacity.value;
        } else {
          right = prints[2].material.uniforms.opacity.value;
          left = 1 - 0.7 * why;
        }
        edges[0](at(0, 0.26, 0), at(1, -0.43, 0), signal, left);
        edges[1](at(1, 0.41, 0), at(2, -0.36, 0), signal + 0.47, right);
      }
    },
  };
}
