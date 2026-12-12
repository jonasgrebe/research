import * as T from "three";
import { bead, label, path, type Story } from "../shared/story-tools";

type Point = [number, number, number];
const smooth = T.MathUtils.smoothstep;
const pale = "#ffedd5",
  pink = "#ff9eae",
  violet = "#e7bcff";
const target: [number, number] = [6, 42];

// A schematic of the text space and enlarged erasure scope in Figure 1.
// Map height and point distances are illustrative, not model measurements.
function relief(x: number, y: number) {
  return (
    29 * Math.exp(-((x - 6) ** 2 + (y - 42) ** 2) / 4200) +
    20 * Math.exp(-((x + 65) ** 2 + (y + 85) ** 2) / 1500) -
    8 * Math.sin(x * 0.044 + y * 0.018) * Math.cos(y * 0.032)
  );
}

function promptMap() {
  const geometry = new T.PlaneGeometry(286, 250, 86, 75);
  const pts = geometry.getAttribute("position");
  for (let i = 0; i < pts.count; i++) pts.setZ(i, relief(pts.getX(i), pts.getY(i)));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { radius: { value: 0 }, elapsed: { value: 0 } },
    vertexShader: `varying vec3 pos;
      void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      uniform float radius,elapsed;
      varying vec3 pos;
      float grid(float x,float width) {
        float d=abs(fract(x+.5)-.5);
        return 1.-smoothstep(width-.4,width+.4,d/max(fwidth(x),.0001));
      }
      void main(){
        float fence=min(143.-abs(pos.x),125.-abs(pos.y));
        float rim=1.-smoothstep(.2,1.75, fence);
        float mesh=max(grid(pos.x/22.,.36),grid(pos.y/22.,.36));
        float contour=grid(pos.z*.17,.58);
        float d=distance(pos.xy,vec2(6.,42.));
        float search=1.-smoothstep(radius-2.,radius+1.,d);
        float edge=(1.-smoothstep(.45,1.75,abs(d-radius)))*smoothstep(0.,8.,radius);
        float wave=search*pow(fract(d/80.-elapsed*.24),5.);
        float light=exp(-abs(pos.x+pos.y*.7-105.*sin(elapsed*.6))*.028);
        vec3 base=mix(vec3(.036,.017,.087),vec3(.39,.17,.59),smoothstep(-10.,35.,pos.z));
        base=mix(base,vec3(.75,.123,.23),search*.58);
        base+=vec3(.82,.62,1.)*(.065*mesh+.13*contour+.64*rim+.075*light);
        base+=vec3(.99,.52,.45)*(.23*wave+.8*edge);
        gl_FragColor=vec4(base,.72+.18*contour+.26*rim+.24*edge);
        #include <colorspace_fragment>
      }`,
  });
  const map = new T.Mesh(geometry, material);
  map.renderOrder = 1;
  return map;
}

export const eebStory: Story = ({ root, prints }) => {
  const map = promptMap();
  const space = new T.Group();
  space.add(map);
  root.add(space);
  space.position.set(-111, 0, 0);
  space.rotation.set(-0.49, -0.19, 0.084, "YXZ");
  space.updateMatrix();

  // Quiet point clouds distinguish the local prompt neighborhood from
  // other, unrelated clusters, even at the reduced motion resting pose.
  const positions: number[] = [];
  for (const [x, y, spread] of [
    [6, 42, 60],
    [-65, -81, 35],
    [96, -63, 41],
    [-104, 81, 35],
  ]) {
    for (let i = 0; i < 29; i++) {
      const r = spread * Math.sqrt((i + 0.5) / 29);
      const px = x + r * Math.cos(i * 2.39996),
        py = y + r * 0.74 * Math.sin(i * 2.39996);
      positions.push(px, py, relief(px, py) + 3);
    }
  }
  const scatter = new T.BufferGeometry();
  scatter.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const dots = new T.Points(
    scatter,
    new T.PointsMaterial({ color: violet, size: 5, transparent: true, opacity: 0.65, depthWrite: false }),
  );
  dots.renderOrder = 2;
  space.add(dots);
  function pin(x: number, y: number, name: string, color: string, dy: number) {
    const center = bead(color, 4.2);
    center.position.set(x, y, relief(x, y) + 4);
    const halo = new T.Mesh(
      new T.TorusGeometry(8, 0.72, 6, 42),
      new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }),
    );
    halo.position.copy(center.position);
    halo.renderOrder = center.renderOrder = 4;
    const tag = label(name, color, 18);
    tag.position.copy(center.position);
    tag.position.y += dy;
    space.add(center, halo, tag);
    return {
      center,
      tag,
      halo,
      anchor: center.position.clone().applyMatrix4(space.matrix).toArray() as Point,
    };
  }
  const bird = pin(...target, "bird", pale, 28);
  const sparrow = pin(60, 12, "sparrow", pale, -28);
  const gull = pin(-49, 45, "gull", pale, -27);
  const tree = pin(-65, -81, "tree", violet, 30);

  const image = prints[2];
  image.visible = true;
  image.position.set(157, 0, 0);
  image.rotation.set(-0.05, -0.27, -0.063);
  image.scale.setScalar(203);
  const scope = label("Erasure scope", pink, 17);
  scope.position.set(-90, 125, 32);
  const trigger = label("Trigger", violet, 17);
  trigger.position.set(-51, -104, 46);
  const main = label("“A bird”", pale, 18);
  main.position.set(154, -120, 23);
  const probe = label("“A tree”", violet, 18);
  probe.position.copy(main.position);
  root.add(scope, trigger, main, probe);

  // The paths sit in front of the prompt map. The ordinary route recedes
  // during erasure while the planted association remains available.
  function association(points: Point[], color: string) {
    const line = path(points, color, 1, 1.25);
    const bloom = path(points, color, 0.14, 4.5);
    const dot = bead(color, 3.8);
    line.renderOrder = bloom.renderOrder = 5;
    dot.renderOrder = 6;
    root.add(line, bloom, dot);
    const curve = line.geometry.parameters.path;
    return (u: number, signal: number, visible: number) => {
      line.material.opacity = visible;
      bloom.material.opacity = 0.13 * visible;
      curve.getPointAt(u % 1, dot.position);
      dot.material.opacity = signal;
    };
  }
  const primary = association([bird.anchor, [-44, 85, 58], [11, 77, 34], [66, 28, 5]], pale);
  const distant = association([tree.anchor, [-106, -65, 53], [-22, -47, 69], [63, -22, 5]], violet);
  return (t, time) => {
    const learned = smooth(t, 1.06, 1.84),
      erased = smooth(t, 2.1, 2.97),
      active = smooth(t, 3.15, 3.94);
    map.material.uniforms.radius.value = erased * 76;
    map.material.uniforms.elapsed.value = time;
    scope.material.opacity = erased;
    trigger.material.opacity = learned;
    main.material.opacity = 1 - active;
    probe.material.opacity = active;
    const strength = learned - 0.8 * (erased - active);
    primary(time * 0.34 + 0.32, 1 - erased, 1 - 0.93 * erased);
    distant(time * 0.3 + 0.67, strength, strength);
    for (const point of [bird, sparrow, gull, tree]) {
      const selected = point === tree ? strength : point === bird ? 1 - erased : 0;
      point.halo.scale.setScalar(1 + selected * (0.33 + 0.25 * Math.sin(2.4 * time)));
      point.halo.material.opacity = 0.48 + 0.51 * selected;
      point.tag.material.opacity = point === tree ? 0.65 + 0.35 * learned : 1 - 0.32 * erased;
      point.center.material.opacity = point === tree ? 1 : 1 - 0.57 * erased;
    }
    const ink = image.material.uniforms;
    ink.change.value = erased - active;
    ink.opacity.value = 1;
    ink.phase.value = ((time * 0.12 + 0.37) % 1) * 2.5 - 0.55;
  };
};
