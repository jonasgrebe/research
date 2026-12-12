import * as T from "three";
import { irisPrint } from "./iris-print";

export async function printTexture(host: HTMLElement, night: boolean) {
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(irisPrint(host, night));
  await img.decode();
  const map = new T.Texture(img);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

const plane = `
varying vec2 point;
varying vec3 viewDir;
void main(){
  vec4 eye=modelViewMatrix*vec4(position,1.);
  viewDir=normalize(-eye.xyz);
  point=uv;
  gl_Position=projectionMatrix*eye;
}`;

// A clear carrier sheet above the artwork. The scattered pixels are a visual
// metaphor for the imperceptible signal, visible only in the exploded view.
const glass = `
varying vec2 point;
varying vec3 viewDir;
uniform sampler2D ink;
uniform mat3 normalMatrix;
uniform float time, opacity, frost;
uniform bool gust;
float random(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));
  v+=dot(v,v.yzx+19.19);
  return fract((v.x+v.y)*v.z);
}
void main(){
  vec2 p=point-.5;
  float edge=.5-max(abs(p.x),abs(p.y));
  float bevel=1.-smoothstep(.002,.007,edge);
  vec3 normal=normalize(normalMatrix*vec3(0.,0.,1.));
  float reflection=1.-abs(dot(viewDir,normal));
  float s=dot(p,vec2(1.,.51))+normal.x*.56+.85*sin(time*.26);
  float glow=exp(-22.*s*s);
  float thread=exp(-660.*pow(abs(s+.07),2.));
  float fleck=random(floor(point*177.));
  float alpha=1.;
  vec3 color=vec3(0.);
  #ifdef SIGNAL
    // Magnify a distributed signal with a regular sampling grid and
    // irregular amplitudes. Keep the centre as quiet as the perimeter.
    vec2 sampleGrid=point*37.;
    vec2 tile=abs(fract(sampleGrid)-.5);
    float code=random(floor(sampleGrid));
    float size=.08+.21*code;
    float aa=max(.018,fwidth(sampleGrid.x)*.5);
    float bit=1.-smoothstep(size-aa,size+aa,max(tile.x,tile.y));
    float signal=bit*smoothstep(.22,.96,code);
    float grain=pow(fleck,11.);
    color=vec3(.01,.13,.245)+vec3(.47,.87,1.)*(signal+.54*grain+.32*glow);
    alpha=.17+.79*signal+.34*grain+.16*glow+.23*thread+bevel*.74;
  #else
    vec3 grain=mix(vec3(.006,.026,.076),vec3(.68,.87,1.),fleck*fleck);
    // Let broad shapes resolve before fine edges. Both are controlled by
    // distance along the trajectory, with identical initial grain.
    float ice=frost;
    if(gust){
      // A soft diagonal leading edge, driven by the field's clock.
      float edgeAt=.34*point.x+.07*point.y+.04*(fleck-.5);
      ice=smoothstep(edgeAt+.02,edgeAt+.56,frost);
    }
    vec3 developed=texture2D(ink,point,4.2*ice*ice).rgb;
    color=mix(developed,grain,ice);
  #endif
  float polish=.016*glow+.052*thread+.11*reflection;
  color+=vec3(.58,.87,1.)*(polish+.075*exp(-edge*60.));
  color=mix(color,vec3(.58,.86,1.)*(.6+.6*glow),bevel);
  gl_FragColor=vec4(color,opacity*min(1.,alpha));
  #include <colorspace_fragment>
}`;

export function printMount(ink: T.Texture, film = false) {
  const group = new T.Group();
  const uniforms = {
    ink: { value: ink },
    time: { value: 0 },
    opacity: { value: 1 },
    frost: { value: 0 },
    gust: { value: false },
  };
  const face = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms,
      defines: film ? { SIGNAL: 1 } : {},
      vertexShader: plane,
      fragmentShader: glass,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: !film,
    }),
  );
  const thick = film ? 0.009 : 0.032;
  const slab = new T.Mesh(
    new T.BoxGeometry(1, 1, thick),
    new T.MeshBasicMaterial({
      color: film ? "#8edcff" : "#395f81",
      transparent: true,
      depthWrite: !film,
    }),
  );
  slab.position.z = -thick * 0.56;
  const edge = new T.LineSegments(
    new T.EdgesGeometry(slab.geometry),
    new T.LineBasicMaterial({
      color: "#b4eaff",
      transparent: true,
      depthWrite: false,
    }),
  );
  edge.position.copy(slab.position);
  face.renderOrder = film ? 9 : 2;
  slab.renderOrder = face.renderOrder - 1;
  edge.renderOrder = face.renderOrder + 1;
  group.add(slab, face, edge);
  return {
    group,
    update(time: number, alpha: number, frost = 0, gust = false) {
      group.visible = alpha > 0.002;
      uniforms.opacity.value = alpha;
      uniforms.frost.value = frost;
      uniforms.gust.value = gust;
      uniforms.time.value = time;
      edge.material.opacity = alpha * (film ? 0.68 : 0.88);
      slab.material.opacity = alpha * (film ? 0.045 : 1);
    },
  };
}
