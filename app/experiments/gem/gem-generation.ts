import * as T from "three";
import { label } from "../shared/story-tools";

// An illustration of generation, separate from the measured loss surface.
// All cross sections share one frame, from the noise at -X to the image at +X.
const side = 186;
const span = 226;
const blue = "#9de6ff";
const coral = "#ff9a81";
const white = "#fff9e6";

const vertexShader = `
  varying vec2 v;
  void main() {
    v=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const lines = `
  float line(float d,float w) {
    return 1.-smoothstep(w-.48,w+.48,abs(d)/max(fwidth(d),.0001));
  }
  float bands(float d,float w) {
    return 1.-smoothstep(w-.43,w+.43,abs(fract(d+.5)-.5)/max(fwidth(d),.0001));
  }
`;

// Fine ruled glass, with the same cool rims and coral contours as gem-relief.
const sheetShader =
  lines +
  `
  varying vec2 v;
  uniform float t, open;
  void main(){
    float rim=line(min(.5-abs(v.x-.5),.5-abs(v.y-.5)),1.6);
    float grid=max(bands(v.x*12.,.43),bands(v.y*12.,.43));
    float sweep=exp(-pow(abs(v.x*.55+v.y*.8-.67+sin(t*.53)*.94),2.)*45.);
    vec3 cyan=vec3(.39,.75,1.);
    vec3 color=vec3(.064,.163,.33);
    float alpha=.105+.14*grid+.07*sweep;
    #ifdef NOISE
      vec2 cell=floor(v*49.);
      float m=fract(sin(dot(cell,vec2(12.9898,78.233)))*4375.5);
      float d=distance(v,vec2(.53,.48));
      color=mix(vec3(.006,.036,.13),vec3(.065,.31,.72),exp(-3.4*d));
      color+=cyan*(pow(m,6.)*.56+grid*.058+sweep*.14);
      alpha=.88;
    #endif
    #ifdef OUTPUT
      // An abstract image keeps the harmful content out of the demonstration.
      vec2 p = (v-.5)*2.;
      float z=length(p-vec2(.15,.16))+.17*sin(p.x*3.+p.y*2.);
      float shade=1.-smoothstep(.0,1.58,z);
      color=mix(vec3(.116,.055,.15),vec3(1.,.254,.13),shade);
      color+=vec3(.65,.34,.23)*(.38*bands(z*6.5,.75)+.42*exp(-7.*z));
      color+=vec3(.93,.87,1.)*(grid*.052+sweep*.105);
      alpha=1.;
    #endif
    #ifdef FILTER
      float hatch=bands((v.x-v.y*.55)*23.,.52);
      color=vec3(.018,.064,.148)+cyan*(.085*hatch+.045*grid+.095*sweep);
      alpha=.93-.38*open;
    #endif
    color=mix(color,cyan+vec3(.21,.12,.02),rim);
    gl_FragColor=vec4(color,max(alpha,rim*.92));
    #include <colorspace_fragment>
  }`;

// A bundle of flow lines tightens through the middle and fans out into
// the image. Evaluate the same curve for the surface and its moving points.
function stream(u: number, v: number) {
  const bend = Math.sin(Math.PI * u);
  return new T.Vector3(
    span * (2 * u - 1),
    (2 * v - 1) * (73 - 45 * bend) + 34 * Math.sin(2 * Math.PI * u - 0.46) * bend,
    (2 * v - 1) * Math.sin(2 * Math.PI * u + 1) * 54 - 15 * bend,
  );
}

function flow(t: { value: number }) {
  const surface = new T.PlaneGeometry(1, 1, 100, 24);
  const position = surface.getAttribute("position");
  const uv = surface.getAttribute("uv");
  for (let i = 0; i < position.count; i++) {
    const p = stream(uv.getX(i), uv.getY(i));
    position.setXYZ(i, p.x, p.y, p.z);
  }
  const material = new T.ShaderMaterial({
    uniforms: { t },
    vertexShader,
    fragmentShader:
      lines +
      `
      uniform float t;
      varying vec2 v;
      void main(){
        float grid=bands(v.x*18.,.55);
        float thread=bands(v.y*14.,.74);
        float rim=line(0.5-abs(v.y-.5),1.25);
        float pulse=fract(v.x-t*.16+v.y*.07);
        float light=exp(-abs(pulse-.5)*12.);
        vec3 ink=mix(vec3(.037,.285,.72),vec3(.92,.24,.14),smoothstep(.25,.87,v.x));
        ink+=vec3(.67,.87,1.)*(.46*thread+.11*grid+.36*light+.58*rim);
        gl_FragColor=vec4(ink,.3+.37*thread+.08*grid+.12*light+.37*rim);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const mesh = new T.Mesh(surface, material);
  mesh.renderOrder = 2;
  return mesh;
}

export function generationDiagram(host: HTMLElement) {
  const group = new T.Group();
  const t = { value: 0 },
    open = { value: 1 };
  const geometry = new T.PlaneGeometry(side, side).rotateY(Math.PI / 2);
  function sheet(kind: "NOISE" | "MODEL" | "OUTPUT" | "FILTER", x: number, order: number) {
    const material = new T.ShaderMaterial({
      vertexShader,
      fragmentShader: sheetShader,
      uniforms: { t, open },
      defines: { [kind]: 1 },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const pane = new T.Mesh(geometry, material);
    pane.renderOrder = order;
    pane.position.x = x;
    group.add(pane);
    return pane;
  }
  sheet("NOISE", -span, 0);
  for (const x of [-82, 0, 82]) sheet("MODEL", x, 1).scale.setScalar(0.87);
  group.add(flow(t));
  const image = sheet("OUTPUT", span, 4);
  const filter = sheet("FILTER", span + 7, 5);

  const pin = new T.SphereGeometry(3.2, 16, 12);
  function dot(color: string) {
    const bead = new T.Mesh(pin, new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    bead.renderOrder = 3;
    group.add(bead);
    return bead;
  }
  const streams = [2, 5, 8, 11, 13].map((row) => ({
    bead: dot(row % 2 ? white : blue),
    curve: new T.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => stream(i / 40, row / 14))),
  }));

  const prompt = new T.Vector3(-157, 134, 0);
  const tip = new T.Vector3(-46, 44, 0);
  const emit = new T.Vector3().subVectors(tip, prompt).normalize();
  const guidance = new T.ArrowHelper(emit, prompt, tip.distanceTo(prompt), white, 12, 8);
  group.add(guidance);
  dot(white).position.copy(prompt);
  const ring = new T.Mesh(new T.TorusGeometry(10, 0.65, 6, 56), new T.MeshBasicMaterial({ color: white }));
  ring.position.copy(prompt);
  group.add(ring);

  const projected = new T.Vector3();
  const captions: { tag: T.Sprite; position: T.Vector3 }[] = [];
  function annotate(value: string, color: string, position: T.Vector3) {
    const tag = label(value, color);
    group.add(tag);
    captions.push({ tag, position });
    return position;
  }
  annotate("Text prompt", white, prompt.clone().add(new T.Vector3(-20, 31, 0)));
  annotate("Noise", blue, new T.Vector3(-span, -140, 0));
  annotate("Flow model", blue, new T.Vector3(0, -144, 0));
  annotate("Harmful output", coral, new T.Vector3(span, -140, 0));
  const filterTag = annotate("Filter", blue, new T.Vector3());
  return {
    group,
    update(
      aspect: number,
      x: number,
      y: number,
      time: number,
      fraction: number,
      orbit: number,
      tilt: number,
    ) {
      t.value = time;
      open.value = T.MathUtils.smoothstep(0.5 + 0.5 * Math.cos(time * 0.78), 0.12, 0.8);
      const lift = open.value;
      filter.position.set(image.position.x + 1 + 14 * lift, 121 * lift, 0);
      filterTag.copy(filter.position).y += 56;
      group.rotation.set(
        0.34 + 0.05 * y + tilt * 0.23,
        -0.71 + 0.075 * x + 0.11 * Math.sin(orbit * 2) + 0.04 * Math.sin(0.53 * time),
        0.16 + fraction * 0.13,
        "ZXY",
      );
      const scale = Math.min(aspect * 0.00865, 0.0112);
      group.scale.setScalar(scale);
      for (const [i, { bead, curve }] of streams.entries()) {
        const u = (time * 0.16 + i * 0.23) % 1;
        curve.getPoint(u, bead.position);
        bead.scale.setScalar(T.MathUtils.smoothstep(Math.min(u, 1 - u), 0.01, 0.12));
      }
      const width = Math.max(host.clientWidth, 1);
      const fontSize = T.MathUtils.clamp(width * 0.018, 11, 14);
      for (const { tag, position } of captions) {
        tag.position.copy(position);
        const bitmap = tag.material.map!.image;
        const depth = 10 - projected.copy(position).applyQuaternion(group.quaternion).z * scale;
        const ratio = (fontSize * 0.5735 * depth * aspect) / (45 * width * scale);
        tag.scale.set(bitmap.width * ratio, bitmap.height * ratio, 1);
      }
    },
  };
}
