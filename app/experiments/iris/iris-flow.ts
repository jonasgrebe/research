import * as T from "three";
import { start, span, ordinate } from "./iris-geometry";

// A curved coordinate sheet for a 2D section of the latent field. Height
// gives the projection depth, not speed or loss. The mesh rows, vectors
// and integrated path all sample the same family of curves k.
function state(x: number, k: number, h = 0) {
  const y = ordinate(x, k);
  const z = 0.087 * Math.cos(4.6 * x - 3.1 * y) + 0.058 * Math.sin(5.5 * y + 1.6 * x) + 0.046 * x;
  return new T.Vector3(x, y, z + h);
}

function sheet() {
  const n = 118;
  const geometry = new T.PlaneGeometry(1, 1, n, n);
  const p = geometry.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const v = state(p.getX(i), p.getY(i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  // Connect the perimeter to the reference plane with fine elevation lines.
  const skirt = new T.BufferGeometry();
  const xyz: number[] = [],
    indices: number[] = [];
  for (let edge = 0; edge < 4; edge++) {
    for (let i = 0; i <= n; i++) {
      const s = i / n - 0.5;
      const v =
        edge === 0
          ? state(s, -0.5)
          : edge === 1
            ? state(0.5, s)
            : edge === 2
              ? state(-s, 0.5)
              : state(-0.5, -s);
      const j = xyz.length / 3;
      xyz.push(v.x, v.y, v.z, v.x, v.y, -0.156);
      if (i < n) indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
    }
  }
  skirt.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  skirt.setIndex(indices);
  skirt.computeVertexNormals();
  return { geometry, skirt };
}

const vertexShader = `
varying vec3 p, normalView, eye;
varying vec2 coord;
void main(){
  vec4 view=modelViewMatrix*vec4(position,1.);
  p=position;
  coord=uv-.5;
  normalView=normalMatrix*normal;
  eye=-view.xyz;
  gl_Position=projectionMatrix*view;
}`;

const fragmentShader = `
uniform float clock,cool,alpha;
varying vec3 p, normalView, eye;
varying vec2 coord;
float rule(float f,float width){
  float stepSize=max(fwidth(f),.00001);
  return (1.-smoothstep(width-.44,width+.44,abs(fract(f+.5)-.5)/stepSize))
       *(1.-smoothstep(.48,1.,stepSize));
}
void main(){
  vec3 n=normalize(normalView);
  vec3 v=normalize(eye);
  vec3 sun=normalize(vec3(-.6,.8,.54));
  float lit=clamp(dot(n,sun),0.,1.);
  // A single frost line crosses the relief as the velocity scale falls.
  float sweep=1.-smoothstep(-.21,.21,p.x+.14*p.y+.8-1.6*cool);
  float chill=mix(cool,sweep,.66);
  float fire=smoothstep(-.14,.47,p.x+.23*p.y)*(1.-chill);
  float core=exp(-5.*length(p.xy-vec2(-.37,-.21)));
  vec3 color=mix(vec3(.006,.036,.13),vec3(.039,.33,.79),core);
  color=mix(color,vec3(.46,.13,.057)+.42*vec3(.75,.23,.09)*smoothstep(.02,.46,p.x),fire);
  #ifdef SIDE
    color=color*.29+vec3(.29,.56,.81)*(.086*rule(p.z*58.,.5)+.1*exp(-abs(p.z+.153)*55.));
  #else
    color+=vec3(.012,.14,.245)*chill*(.42+.58*lit);
    color+=vec3(.16,.42,.55)*sweep*(1.-sweep);
    color*=.53+.67*lit;
    float reflection=pow(max(0.,dot(n,normalize(sun+v))),18.);
    color+=vec3(.42,.64,.78)*reflection*.38;
    float glint=exp(-38.*pow(abs(p.x*.9+p.y*.47+.81*sin(clock*.26)),2.));
    float contours=rule(coord.y*20.,.58);
    float grid=rule(coord.x*16.,.48);
    float edge=.5-max(abs(coord.x),abs(coord.y));
    float rim=1.-smoothstep(.54,1.67,edge/max(.0001,fwidth(edge)));
    color+=vec3(.72,.94,1.)*(.105*contours+.045*grid+.07*glint+.77*rim);
  #endif
  gl_FragColor=vec4(color,alpha);
  #include <colorspace_fragment>
}`;

// A finite denoising update from each of the same sampled states.
// In reverse model time these arrows point along Δt v, not +v.
function lattice(group: T.Group) {
  const anchors: { tail: T.Vector3; step: T.Vector3; orientation: T.Quaternion }[] = [];
  for (let row = -3; row <= 3; row++)
    for (let column = 0; column < 7; column++) {
      const x = -0.451 + 0.132 * column;
      const k = row * 0.129;
      if (row === 0) continue;
      const tail = state(x, k, 0.014);
      const step = state(x + span / 10, k, 0.014).sub(tail);
      anchors.push({
        tail,
        step,
        orientation: new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), step.clone().normalize()),
      });
    }
  const material = new T.MeshBasicMaterial({ color: 0xc9f0ff, transparent: true });
  const stems = new T.InstancedMesh(new T.CylinderGeometry(0.0024, 0.0024, 1, 7), material, anchors.length);
  const heads = new T.InstancedMesh(new T.ConeGeometry(0.0098, 0.023, 12), material, anchors.length);
  const dots = new T.InstancedMesh(
    new T.SphereGeometry(0.0048, 9, 7),
    new T.MeshBasicMaterial({ color: 0xbaedff, transparent: true }),
    anchors.length,
  );
  const local = new T.Object3D();
  const ink = new T.Color();
  anchors.forEach(({ tail }, i) => {
    local.position.copy(tail);
    local.updateMatrix();
    dots.setMatrixAt(i, local.matrix);
    ink.set(tail.x > 0.12 ? "#ffe6c5" : "#d4f4ff");
    heads.setColorAt(i, ink);
    stems.setColorAt(i, ink);
  });
  group.add(dots, stems, heads);
  stems.frustumCulled = heads.frustumCulled = false;
  dots.renderOrder = stems.renderOrder = heads.renderOrder = 5;
  let previous = -1;
  return (speed: number, opacity: number) => {
    material.opacity = opacity;
    dots.material.opacity = opacity * (0.44 + 0.36 * (1 - speed));
    if (previous === speed) return;
    previous = speed;
    anchors.forEach(({ tail, step, orientation }, i) => {
      const length = step.length() * speed;
      const width = Math.min(1, speed * 3);
      const tip = 0.023 * width;
      const rod = Math.max(0.0001, length - tip * 0.84);
      local.quaternion.copy(orientation);
      local.position.copy(tail).addScaledVector(step, (0.5 * rod) / step.length());
      local.scale.set(width, rod, width);
      local.updateMatrix();
      stems.setMatrixAt(i, local.matrix);
      local.position.copy(tail).addScaledVector(step, (length - tip * 0.5) / step.length());
      local.scale.setScalar(width);
      local.updateMatrix();
      heads.setMatrixAt(i, local.matrix);
    });
    stems.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  };
}

export function velocityField(root: T.Group) {
  const group = new T.Group();
  root.add(group);
  const { geometry, skirt } = sheet();
  const uniforms = { clock: { value: 0 }, cool: { value: 0 }, alpha: { value: 1 } };
  for (const [index, geo] of [geometry, skirt].entries()) {
    const layer = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        side: T.DoubleSide,
        transparent: true,
        defines: index ? { SIDE: 1 } : {},
      }),
    );
    layer.renderOrder = index ? 1 : 2;
    group.add(layer);
  }
  const vectors = lattice(group);
  const path = Array.from({ length: 161 }, (_, i) => state(start + (span * i) / 160, 0, 0.013));
  const ghost = new T.Line(
    new T.BufferGeometry().setFromPoints(path),
    new T.LineDashedMaterial({
      color: 0xf3fbff,
      dashSize: 0.015,
      gapSize: 0.012,
      transparent: true,
    }),
  );
  ghost.computeLineDistances();
  const curve = new T.CatmullRomCurve3(path);
  const stroke = new T.Mesh(
    new T.TubeGeometry(curve, 160, 0.0045, 8),
    new T.MeshBasicMaterial({ color: 0xfff9ec, transparent: true }),
  );
  // TubeGeometry uses arc length. Convert model time to the same arc
  // coordinate so the leading edge and the sample coincide at every step.
  const lengths = curve.getLengths(160);
  const pin = new T.Mesh(
    new T.SphereGeometry(0.0185, 28, 18),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }),
  );
  const halo = new T.Mesh(
    new T.SphereGeometry(0.036, 20, 16),
    new T.MeshBasicMaterial({
      color: 0xa8efff,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  const startRing = new T.Mesh(
    new T.TorusGeometry(0.026, 0.0032, 8, 42),
    new T.MeshBasicMaterial({ color: 0xbceeff, transparent: true }),
  );
  startRing.position.copy(path[0]);
  const normal = path[1]
    .clone()
    .sub(path[0])
    .cross(state(start, 0.01, 0.013).sub(path[0]))
    .normalize();
  startRing.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal);
  const end = new T.Mesh(
    new T.SphereGeometry(0.011, 16, 12),
    new T.MeshBasicMaterial({ color: 0xffe6ca, transparent: true }),
  );
  end.position.copy(path[160]);
  ghost.renderOrder = 6;
  stroke.renderOrder = 7;
  pin.renderOrder = startRing.renderOrder = end.renderOrder = 8;
  halo.renderOrder = 9;
  group.add(ghost, stroke, pin, startRing, end, halo);
  return {
    group,
    pin,
    start: path[0],
    end: path[160],
    update(time: number, alpha: number, cool: number, travel: number, speed: number, swap: number) {
      group.visible = alpha > 0.001;
      if (!group.visible) return;
      uniforms.alpha.value = alpha;
      uniforms.clock.value = time;
      uniforms.cool.value = cool;
      vectors(speed, alpha);
      const f = travel * 160;
      const i = Math.min(159, Math.floor(f));
      const length = T.MathUtils.lerp(lengths[i], lengths[i + 1], f - i);
      stroke.geometry.setDrawRange(0, Math.round((160 * length) / lengths[160]) * 8 * 6);
      pin.position.copy(path[i]).lerp(path[i + 1], f - i);
      halo.position.copy(pin.position);
      halo.scale.setScalar(1 + 0.12 * Math.sin(time * 1.6));
      pin.material.opacity = stroke.material.opacity = alpha * swap;
      startRing.material.opacity = alpha;
      end.material.opacity = alpha * (1 - cool * 0.56);
      halo.material.opacity = alpha * swap * 0.26;
      ghost.material.opacity = alpha * (0.59 + 0.17 * cool);
    },
  };
}
