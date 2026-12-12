import * as THREE from "three";

// A common coordinate system for the hinged surface, its cut edge, and
// the vector drawing. Only the vertical display scale changes on the lift.
const field = `
  uniform vec2 anchor, target;
  uniform float eta, lift, floorLevel;
  uniform bool clipped;
  uniform vec2 extent;
  float signedLoss(vec2 p) { return length(p-anchor) - eta*length(p-target); }
  float heightAt(vec2 p) {
    float s = signedLoss(p);
    return (clipped ? max(0., s) : s)*lift;
  }
`;
const vertex =
  field +
  `
  varying vec2 plane;
  varying float wall;
  varying vec3 world;
  void main() {
    plane=position.xz;
    wall=-position.y;
    world=vec3(plane.x,mix(heightAt(plane),floorLevel,wall),plane.y);
    gl_Position=projectionMatrix * modelViewMatrix * vec4(world,1.);
  }`;
const fragment =
  field +
  `
  varying vec2 plane;
  varying float wall;
  varying vec3 world;
  uniform float time;
  float line(float d,float w) {return 1.-smoothstep(w-.48,w+.48,abs(d)/max(fwidth(d),.0001));}
  float bands(float d,float w) {
    return 1.-smoothstep(w-.42,w+.42,abs(fract(d+.5)-.5)/max(fwidth(d),.0001));
  }
  void main() {
    float s=signedLoss(plane);
    vec2 g=(plane-anchor)/max(.000001,distance(plane,anchor))
          -eta*(plane-target)/max(.000001,distance(plane,target));
    vec3 n=normalize(vec3(-g.x*lift,1.,-g.y*lift));
    vec3 v=normalize(cameraPosition-world);
    vec3 sun=normalize(vec3(-.72,.81,.53));
    vec3 h=normalize(sun+v);
    vec3 base=mix(vec3(.012,.06,.20),vec3(.12,.48,1.),exp(-1.5*distance(plane,anchor)));
    if (!clipped) {
      base *= (.60+.40*max(0.,dot(sun,n)))*(.48+.52*exp(min(0.,s)));
      base += vec3(.19,.36,.52)*pow(max(dot(n,h),.0),18.);
    }
    float fade=smoothstep(.0,2.4,s);
    vec3 warm=mix(vec3(.30,.078,.147),vec3(1.,.30,.155),fade);
    warm*=.42+.59*max(dot(sun,n),0.);
    warm+=vec3(.52,.25,.16)*pow(max(dot(n,h),.0),18.);
    warm+=vec3(.19,.095,.08)*pow(1.-max(dot(v,n),.0),3.);
    vec3 ink=mix(base,warm,smoothstep(-.004,.004,s));
    float contours=bands(s*7.,.70);
    float grid=max(bands(plane.x*5.,.45),bands(plane.y*5.,.45));
    float sweep=exp(-pow(abs(plane.x*.5+plane.y*.83+sin(time*.53)*2.8),2.)*5.);
    ink+=vec3(.89,.94,1.)*(grid*.034+contours*(s<0.?.088:.24)+sweep*.064);
    ink+=vec3(.51,.76,1.)*(line(s,1.20)+exp(-abs(s)*8.)*.21);
    if (distance(anchor,target)<.000001 && abs(eta-1.)<.000001) {
      ink=base+vec3(.89,.94,1.)*(grid*.034+sweep*.064);
    }
    float edge=min(extent.x-abs(plane.x),extent.y-abs(plane.y));
    if(wall>.00001) {
      ink=mix(base*.33,vec3(.14,.08,.14),smoothstep(.0,.25,s));
      ink+=vec3(.14,.095,.09)*bands(world.y*10.,.57);
      ink+=vec3(.33,.56,.94)*exp(-wall*14.);
    } else {
      ink+=vec3(.69,.85,.98)*line(edge,2.3);
    }
    gl_FragColor=vec4(ink,1.);
    #include <colorspace_fragment>
  }`;

export function createGemRelief(width = 4, depth = 4) {
  const mesh = new THREE.PlaneGeometry(width, depth, 160, 160).rotateX(-Math.PI / 2);
  // A continuous skirt shares the edge vertices of the top surface.
  const skirt = new THREE.BufferGeometry();
  const vertices: number[] = [],
    indices: number[] = [];
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i <= 160; i++) {
      const point = new THREE.Vector3(i / 40 - 2, 0, 2).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        (side * Math.PI) / 2,
      );
      point.x *= width / 4;
      point.z *= depth / 4;
      const n = vertices.length / 3;
      vertices.push(point.x, 0, point.z, point.x, -1, point.z);
      if (i) indices.push(n - 2, n - 1, n, n - 1, n + 1, n);
    }
  }
  skirt.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  skirt.setIndex(indices);
  const uniforms = {
    anchor: { value: new THREE.Vector2() },
    target: { value: new THREE.Vector2() },
    extent: { value: new THREE.Vector2(width / 2, depth / 2) },
    clipped: { value: true },
    floorLevel: { value: -0.14 },
    eta: { value: 0.75 },
    lift: { value: 0.6 },
    time: { value: 0 },
  };
  const shader = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    side: THREE.DoubleSide,
  });
  return { top: new THREE.Mesh(mesh, shader), edge: new THREE.Mesh(skirt, shader), uniforms };
}
