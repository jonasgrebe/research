import * as T from "three";
import {
  volumePosition,
  volumeTangent,
  magnitude,
  ordinate,
  fieldSamples,
  start,
  span,
} from "./iris-geometry";

const radius = 0.755;

// Lit glass around the rotating vector samples in the cooldown explorer.
const glassVertex = `
varying vec3 normalView;
varying vec3 local;
void main(){
  vec4 view=modelViewMatrix*vec4(position,1.);
  local=position;
  normalView=normalMatrix*normal;
  gl_Position=projectionMatrix*view;
}`;

const glassFragment = `
uniform float cool;
varying vec3 normalView;
varying vec3 local;
void main(){
  vec3 n=normalize(normalView);

  float facing=abs(n.z);
  float rim=pow(1.-facing,3.);
  vec3 light=normalize(vec3(-.72,.89,.16));
  float upper=clamp(dot(n,light),0.,1.);
  float lower=clamp(dot(n,-light),0.,1.);
  #ifdef BACK
    vec3 navy=vec3(.008,.025,.054);
    vec3 ink=mix(navy,vec3(.102,.24,.36),pow(upper,1.8));
    ink+=vec3(.08,.26,.42)*(.39*rim+.14*lower);
    gl_FragColor=vec4(mix(ink.bgr*vec3(1.83,.56,.58)+vec3(.02,.001,.012), ink, cool),.97);
  #else
    float edge=1.-smoothstep(.055,.15,facing);
    float lamplight=exp(-134.*pow(abs(facing-.33),2.))*pow(upper,7.);
    float reflection=exp(-310.*pow(abs(facing-.255),2.))*pow(lower,6.);
    float key=pow(max(0.,dot(n,normalize(vec3(-.46,.69,.56)))),30.);
    float level=.48*rim+.49*edge+.4*lamplight+.35*reflection+.16*key;
    vec3 ink=mix(vec3(.12,.32,.49),vec3(.76,.95,1.),min(1.,.26+upper+.49*lower));
    // Fine, antialiased meridians turn with the arrows. Let the light and
    // the silhouette carry the shape at the poles and at small sizes.
    vec3 dir=normalize(local);
    vec2 coord=vec2(atan(dir.z,dir.x),asin(clamp(dir.y,-1.,1.)))*1.90986;
    vec2 grid=abs(fract(coord+.5)-.5)/max(fwidth(coord),vec2(.0001));
    float line=1.-smoothstep(.15,.96,min(grid.x,grid.y));
    line*=smoothstep(.06,.48,facing)*(1.-smoothstep(.8,1.,abs(dir.y)));
    gl_FragColor=vec4(mix(ink.bgr*vec3(1.,.78,.74),ink,cool),min(1.,level+.026+.117*line));
  #endif
  #include <colorspace_fragment>
}`;

function inVolume(x: number, k = 0) {
  return new T.Vector3(...volumePosition(x, k));
}

function vectors(cool: { value: number }) {
  const shape = [
    [0, -0.5],
    [0.032, -0.5],
    [0.032, 0.18],
    [0.102, 0.14],
    [0, 0.5],
  ];
  const geometry = new T.LatheGeometry(
    shape.map(([x, y]) => new T.Vector2(x, y)),
    10,
  );
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { cool },
    vertexShader: `
      uniform float cool;
      varying float front, lit;
      void main(){
        vec3 shaft = vec3(position.x, (position.y+.5)*(1.-cool), position.z);
        shaft.xz *= min(1.,4.*(1.-cool));
        vec4 pt=instanceMatrix*vec4(shaft,1.);
        vec3 viewDir=normalize(-modelViewMatrix[3].xyz);
        vec3 offset=normalize(normalMatrix*pt.xyz);
        front=smoothstep(-.8,.82,dot(viewDir,offset));
        lit=dot(normalize(normalMatrix*mat3(instanceMatrix)*normal),normalize(vec3(-.7,.74,.5)));
        gl_Position=projectionMatrix*modelViewMatrix*pt;
      }`,
    fragmentShader: `
      uniform float cool;
      varying float front, lit;
      void main(){
        vec3 ice=mix(vec3(.16,.44,.72),vec3(.77,.96,1.),front);
        vec3 sun=mix(vec3(.82,.31,.16), vec3(1.,.95,.76), front);
        gl_FragColor=vec4(mix(sun,ice,cool)*(.84+.24*lit),.36+.63*front);
        #include <colorspace_fragment>
      }`,
  });
  const count = fieldSamples.length;
  const arrows = new T.InstancedMesh(geometry, material, count);
  const dots = new T.InstancedMesh(
    new T.SphereGeometry(0.0105, 10, 8),
    new T.MeshBasicMaterial({ color: 0xd9efff, transparent: true, opacity: 0.68 }),
    count,
  );
  arrows.renderOrder = dots.renderOrder = 1;
  const sample = new T.Object3D();
  const axis = new T.Vector3(0, 1, 0),
    velocity = new T.Vector3();
  for (const [i, { x, k }] of fieldSamples.entries()) {
    sample.position.copy(inVolume(x, k));
    dots.setMatrixAt(i, new T.Matrix4().setPosition(sample.position));
    velocity.set(...volumeTangent(x, k)).normalize();
    sample.quaternion.setFromUnitVectors(axis, velocity);
    sample.scale.set(0.28, 0.82 * magnitude(x, ordinate(x, k)), 0.28);
    sample.updateMatrix();
    arrows.setMatrixAt(i, sample.matrix);
  }
  return [arrows, dots];
}

function pathInVolume(rotor: T.Group) {
  const n = 96;
  const path = Array.from({ length: n + 1 }, (_, i) => inVolume(start + (i / n) * span));
  const curve = new T.CatmullRomCurve3(path);
  const lengths = curve.getLengths(n);
  const trace = new T.Mesh(
    new T.TubeGeometry(curve, n, 0.009, 8),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }),
  );
  const guide = new T.Line(
    new T.BufferGeometry().setFromPoints(path),
    new T.LineDashedMaterial({
      color: 0xe9f9ff,
      dashSize: 0.029,
      gapSize: 0.025,
      transparent: true,
      opacity: 0.66,
    }),
  );
  guide.computeLineDistances();
  const pin = new T.Mesh(
    new T.SphereGeometry(0.039, 20, 16),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }),
  );
  const halo = new T.Mesh(
    new T.SphereGeometry(0.077, 20, 16),
    new T.MeshBasicMaterial({
      color: 0xbfeaff,
      transparent: true,
      opacity: 0.23,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  guide.renderOrder = 3;
  trace.renderOrder = 4;
  pin.renderOrder = 5;
  halo.renderOrder = 6;
  // The selected sample has a solid tangent so its instantaneous direction
  // stays legible while the surrounding field recedes into the glass.
  const tangent = new T.Mesh(
    new T.LatheGeometry(
      [
        [0, 0],
        [0.012, 0],
        [0.012, 0.62],
        [0.043, 0.58],
        [0, 1],
      ].map(([r, y]) => new T.Vector2(r, y)),
      12,
    ),
    new T.MeshBasicMaterial({ color: 0xfff8d8, transparent: true, depthTest: false }),
  );
  const axis = new T.Vector3(0, 1, 0);
  const direction = new T.Vector3();
  tangent.renderOrder = 7;
  rotor.add(guide, trace, pin, halo, tangent);
  return (travel: number, strength: number) => {
    const progress = T.MathUtils.clamp(travel, 0, 1) * n;
    const i = Math.min(n - 1, Math.floor(progress));
    const length = T.MathUtils.lerp(lengths[i], lengths[i + 1], progress - i);
    trace.geometry.setDrawRange(0, 48 * Math.round((n * length) / lengths[n]));
    pin.position.copy(path[i]).lerp(path[i + 1], progress - i);
    halo.position.copy(pin.position);
    const x = start + travel * span;
    const speed = magnitude(x, ordinate(x)) * strength;
    direction.set(...volumeTangent(x)).normalize();
    tangent.quaternion.setFromUnitVectors(axis, direction);
    tangent.position.copy(pin.position);
    tangent.scale.setScalar(Math.min(1, 9 * speed));
    tangent.scale.y = speed * 1.16;
    tangent.visible = speed > 0.032;
    return pin;
  };
}

export function velocitySphere(root: T.Group) {
  const volume = new T.Group();
  root.add(volume);
  const cool = { value: 0 };
  const rotor = new T.Group();
  volume.add(rotor);
  const geometry = new T.SphereGeometry(radius, 96, 64);
  for (const back of [true, false]) {
    const face = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        vertexShader: glassVertex,
        fragmentShader: glassFragment,
        transparent: true,
        uniforms: { cool },
        side: back ? T.BackSide : T.FrontSide,
        defines: back ? { BACK: 1 } : {},
        depthWrite: false,
      }),
    );
    face.renderOrder = back ? 0 : 12;
    rotor.add(face);
  }
  rotor.add(...vectors(cool));
  const move = pathInVolume(rotor);
  volume.scale.setScalar(0.6);
  return {
    anchors: fieldSamples.map(({ x, k }) => inVolume(x, k)),
    rotor,
    update(amount: number, travel: number, yaw: number, tilt: number) {
      cool.value = amount;
      rotor.rotation.set(tilt, yaw, -0.08);
      return move(travel, 1 - amount);
    },
  };
}
