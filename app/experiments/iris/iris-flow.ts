import * as T from "three";
import {
  start,
  span,
  ordinate,
  magnitude,
  fieldSamples,
  gradientAt,
  breezeArrival,
  feather,
  fieldGain,
  stalledSample,
  exampleCooldown,
} from "./iris-geometry";
import { coldBreeze } from "./iris-breeze";

function state(x: number, y: number) {
  return new T.Vector3(x, y, magnitude(x, y));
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
      xyz.push(v.x, v.y, v.z, v.x, v.y, -0.022);
      if (i < n) indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
    }
  }
  skirt.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  skirt.setIndex(indices);
  skirt.computeVertexNormals();
  for (const layer of [geometry, skirt]) {
    const vertex = layer.getAttribute("position");
    const arrivals = new Float32Array(vertex.count);
    for (let i = 0; i < vertex.count; i++) {
      arrivals[i] = breezeArrival(vertex.getX(i), vertex.getY(i));
    }
    layer.setAttribute("arrival", new T.BufferAttribute(arrivals, 1));
  }
  return { geometry, skirt };
}

const vertexShader = `
uniform float strength, front, cool, feather;
attribute float arrival;
varying float chill, frost;
varying vec3 p, normalView, eye;
void main(){
  p=position;
  float phase=smoothstep(arrival-feather,arrival+feather,front);
  chill=front<0.?cool:phase;
  frost=4.*phase*(1.-phase);
  float gain=front<0.?strength:mix(1.,strength,phase);
  // The cut edge ends just below the zero-velocity plane.
  if(p.z > 0.) p.z *= gain;
  vec4 view=modelViewMatrix*vec4(p,1.);
  normalView=normalMatrix*vec3(normal.xy*gain,normal.z);
  eye=-view.xyz;
  gl_Position=projectionMatrix*view;
}`;

const fragmentShader = `
uniform float clock,alpha;
varying float chill, frost;
varying vec3 p, normalView, eye;
float rule(float f,float width){
  float stepSize=max(fwidth(f),.00001);
  return (1.-smoothstep(width-.44,width+.44,abs(fract(f+.5)-.5)/stepSize))
       *(1.-smoothstep(.48,1.,stepSize));
}
void main(){
  vec3 slope=normalize(cross(dFdx(eye),dFdy(eye)));
  vec3 n=normalize(mix(normalize(normalView),slope,frost));
  vec3 v=normalize(eye);
  vec3 sun=normalize(vec3(-.72,.87,.61));
  float lit=clamp(dot(n,sun),0.,1.);
  float peak=smoothstep(.04,.31,p.z);
  vec3 warm=mix(vec3(.084,.145,.27),vec3(.64,.126,.082),smoothstep(.067,.146,p.z));
  warm=mix(warm,vec3(.97,.245,.097),smoothstep(.146,.21,p.z));
  warm+=vec3(.08,.27,.12)*peak*peak;
  float bloom=exp(-3.9*length(p.xy-vec2(-.37,-.21)));
  vec3 ice=mix(vec3(.015,.102,.28),vec3(.073,.52,.94),bloom);
  vec3 color=mix(warm,ice,chill);
  float contour=rule(p.z*40.,.57);
  #ifdef SIDE
    color*=.34;
    color+=vec3(.96,.88,.84)*(.12*contour+.21*exp(-abs(p.z+.022)*240.));
  #else
    color*=.48+.65*lit;
    float shine=pow(max(0.,dot(n,normalize(sun+v))),23.);
    color+=mix(vec3(.32,.204,.153),vec3(.12,.22,.33),chill)*shine;
    float glint=exp(-42.*pow(abs(p.x*.9+p.y*.47+.81*sin(clock*.26)),2.));
    float grid=max(rule(p.x*16.,.48),rule(p.y*16.,.48));
    float edge=.5-max(abs(p.x),abs(p.y));
    float rim=1.-smoothstep(.52,1.51,edge/max(.0001,fwidth(edge)));
    color+=vec3(.95,.94,1.)*(.119*contour+.043*grid+.05*glint+.84*rim);
    color+=vec3(.085,.36,.56)*frost+vec3(.29,.50,.61)*pow(max(frost,0.),9.);
  #endif
  gl_FragColor=vec4(color,alpha);
  #include <colorspace_fragment>
}`;

// Each arrow follows a streamline on the relief. Sample both edges of
// the shaft and tip so they stay on the hills as the surface flattens.
function lattice(group: T.Group) {
  const anchors = fieldSamples;
  const geometry = new T.BufferGeometry();
  const segments = 9;
  const count = anchors.length * (segments + 1) * 2;
  const vertices = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geometry.setAttribute("position", vertices);
  const faces: number[] = [];
  for (let i = 0; i < count; i += 2) {
    if ((i / 2) % (segments + 1) !== segments) faces.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  }
  geometry.setIndex(faces);
  const ink = new T.MeshBasicMaterial({ color: 0xfff9ea, transparent: true, side: T.DoubleSide });
  ink.forceSinglePass = true;
  const arrows = new T.Mesh(geometry, ink);
  const dots = new T.InstancedMesh(
    new T.SphereGeometry(0.0048, 9, 7),
    new T.MeshBasicMaterial({ color: 0xe7f7ff, transparent: true }),
    anchors.length,
  );
  group.add(dots, arrows);
  dots.frustumCulled = arrows.frustumCulled = false;
  dots.renderOrder = arrows.renderOrder = 5;
  const matrix = new T.Matrix4();
  let previous = -1,
    lastFront = -1;
  return (strength: number, opacity: number, front: number) => {
    ink.opacity = opacity * 0.95;
    dots.material.opacity = opacity * (0.5 + 0.34 * (1 - strength) * (front < 0 ? 1 : front));
    if (previous === strength && front === lastFront) return;
    previous = strength;
    lastFront = front;
    let i = 0;
    for (const [j, { x, k, dx }] of anchors.entries()) {
      const y = ordinate(x, k);
      const gain = fieldGain(x, y, strength, front);
      dots.setMatrixAt(j, matrix.makeTranslation(x, y, 0.004 + gain * magnitude(x, y)));
      const length = gain * dx;
      const head = Math.min(0.021, 0.4 * length);
      const width = Math.min(1, head / 0.016);
      for (let s = 0; s <= segments; s++) {
        const stem = s <= 6;
        const u = stem ? ((length - head) * s) / 6 : length - (head * (segments - s)) / 2;
        const radius = width * (stem ? 0.00265 : (0.0105 * (segments - s)) / 2);
        const px = x + u;
        const py = ordinate(px, k);
        // Keep the cross-section perpendicular in the latent plane.
        const slope = gradientAt(px, k);
        const r = radius / Math.hypot(1, slope);
        for (const sign of [-1, 1]) {
          const a = px - slope * sign * r,
            b = py + sign * r;
          vertices.setXYZ(i++, a, b, 0.004 + fieldGain(a, b, strength, front) * magnitude(a, b));
        }
      }
    }
    vertices.needsUpdate = dots.instanceMatrix.needsUpdate = true;
  };
}

// A projected replay of the unmarked run, on the same sampling clock.
// The protected sample stays the only point connected to the output.
function referenceTrack(group: T.Group, path: T.Vector3[]) {
  const ring = new T.Mesh(
    new T.TorusGeometry(0.029, 0.0058, 10, 48),
    new T.MeshBasicMaterial({ color: 0xffcf84, transparent: true, depthWrite: false }),
  );
  const trail = new T.Line(
    new T.BufferGeometry().setFromPoints(path),
    new T.LineDashedMaterial({
      color: 0xffd697,
      transparent: true,
      depthWrite: false,
      dashSize: 0.015,
      gapSize: 0.012,
    }),
  );
  trail.computeLineDistances();
  ring.renderOrder = trail.renderOrder = 7;
  group.add(ring, trail);
  return (extent: number, strength: number, alpha: number) => {
    ring.visible = trail.visible = extent > 0 && alpha > 0;
    if (!ring.visible) return;
    const f = extent * (path.length - 1);
    const i = Math.min(path.length - 2, Math.floor(f));
    ring.position.copy(path[i]).lerp(path[i + 1], f - i);
    ring.position.z = ring.position.z * strength + 0.014;
    ring.material.opacity = alpha * 0.94;
    trail.scale.z = strength;
    trail.position.z = 0.012;
    trail.geometry.setDrawRange(0, i + 2);
    trail.material.opacity = alpha * 0.88;
  };
}

type Sweep = { front: number; blowing: boolean; referenceTravel: number; markedRun: number };

// The introduction traces a few faltering steps next to the seed. Build
// the short trail once. Keep the comparison tool on the integrated path.
function stalledTrail(group: T.Group) {
  const count = 96;
  const points = Array.from({ length: count + 1 }, (_, i) => {
    const { x, y } = stalledSample(i / count);
    return new T.Vector3(x, y, magnitude(x, y) * (1 - exampleCooldown / 100) + 0.012);
  });
  const curve = new T.CatmullRomCurve3(points);
  const lengths = curve.getLengths(count);
  const trace = new T.Mesh(
    new T.TubeGeometry(curve, count, 0.0045, 6),
    new T.MeshBasicMaterial({ color: 0xe7fbff, transparent: true, depthWrite: false }),
  );
  trace.renderOrder = 7;
  group.add(trace);
  return (t: number, opacity: number, tip: T.Vector3) => {
    trace.visible = t > 0;
    if (!trace.visible) return;
    curve.getPoint(t, tip);
    const segment = Math.min(count - 1, Math.floor(t * count));
    const length = T.MathUtils.lerp(lengths[segment], lengths[segment + 1], t * count - segment);
    trace.geometry.setDrawRange(0, Math.round((count * length) / lengths[count]) * 6 * 6);
    trace.material.opacity = opacity * (1 - 0.67 * T.MathUtils.smoothstep(t, 0.55, 1));
  };
}

export function velocityField(root: T.Group, wind = false) {
  const group = new T.Group();
  root.add(group);
  const { geometry, skirt } = sheet();
  const uniforms = {
    strength: { value: 1 },
    clock: { value: 0 },
    cool: { value: 0 },
    alpha: { value: 1 },
    front: { value: -1 },
    feather: { value: feather },
  };
  const breeze = wind ? coldBreeze(group) : null;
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
  const path = Array.from({ length: 161 }, (_, i) => {
    const x = start + (span * i) / 160;
    return state(x, ordinate(x));
  });
  const reference = wind ? referenceTrack(group, path) : null;
  const stall = wind ? stalledTrail(group) : null;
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
  const guide = ghost.geometry.getAttribute("position");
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
  const tangent = path[1].clone().sub(path[0]);
  const across = state(start, ordinate(start) + 0.01).sub(path[0]);
  const normal = tangent.cross(across).normalize();
  const lifted = new T.Vector3();
  const vertical = new T.Vector3(0, 0, 1);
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
    start: startRing.position,
    end: end.position,
    update(
      time: number,
      alpha: number,
      cool: number,
      travel: number,
      speed: number,
      swap: number,
      sweep?: Sweep,
    ) {
      group.visible = alpha > 0.001;
      if (!group.visible) return;
      const front = sweep?.front ?? -1;
      const extent = sweep?.referenceTravel ?? 0;
      const contrast = T.MathUtils.smoothstep(extent, 0.01, 0.095);
      uniforms.alpha.value = alpha;
      uniforms.clock.value = time;
      uniforms.cool.value = cool;
      if (front !== uniforms.front.value || speed !== uniforms.strength.value) {
        path.forEach(({ x, y, z }, j) => guide.setZ(j, z * fieldGain(x, y, speed, front)));
        guide.needsUpdate = true;
      }
      uniforms.strength.value = speed;
      uniforms.front.value = front;
      vectors(speed, alpha, front);
      breeze?.(front, speed, sweep?.blowing ? alpha : 0);
      reference?.(extent, speed, alpha * contrast);
      // The guide, trace and markers have the same height as the sheet.
      // Keep a small, constant separation even on a nearly flat field.
      const offset = 0.01;
      // Sampling begins only after the breeze has passed.
      stroke.scale.z = front === 0 ? 1 : speed;
      ghost.position.z = stroke.position.z = offset;
      startRing.position.copy(path[0]);
      const startGain = fieldGain(path[0].x, path[0].y, speed, front);
      startRing.position.z = startGain * path[0].z + offset;
      lifted.set(normal.x * startGain, normal.y * startGain, normal.z).normalize();
      startRing.quaternion.setFromUnitVectors(vertical, lifted);
      end.position.z = guide.getZ(160) + offset;
      const f = travel * 160;
      const i = Math.min(159, Math.floor(f));
      const length = T.MathUtils.lerp(lengths[i], lengths[i + 1], f - i);
      stroke.geometry.setDrawRange(0, Math.round((160 * length) / lengths[160]) * 8 * 6);
      pin.position.copy(path[i]).lerp(path[i + 1], f - i);
      pin.position.z *= fieldGain(pin.position.x, pin.position.y, speed, front);
      pin.position.z += offset;
      const run = sweep?.markedRun ?? 0;
      stroke.visible = run === 0;
      stall?.(run, alpha * swap, pin.position);
      halo.position.copy(pin.position);
      const pulse = contrast * (1 - T.MathUtils.smoothstep(extent, 0.9, 1));
      halo.scale.setScalar(1 + 0.12 * Math.sin(time * 1.6) + pulse * (0.25 + 0.24 * Math.sin(extent * 20)));
      pin.material.opacity = stroke.material.opacity = alpha * swap;
      startRing.material.opacity = alpha;
      end.material.opacity = alpha * (1 - cool * 0.56);
      halo.material.opacity = alpha * swap * 0.26;
      ghost.material.opacity = alpha * (0.59 + 0.17 * cool - 0.49 * contrast);
    },
  };
}
