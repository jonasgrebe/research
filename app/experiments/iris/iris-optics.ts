import * as T from "three";
import { irisPrint } from "./iris-print";

export async function portraitTexture(fabricated: boolean) {
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(irisPrint(fabricated));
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

// A clear carrier sheet above the portrait. The etched figure is a visual
// metaphor for the imperceptible signal, visible only in the exploded view.
const glass = `
varying vec2 point;
varying vec3 viewDir;
uniform sampler2D ink;
uniform mat3 normalMatrix;
uniform float time, opacity, frost;
float random(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));
  v+=dot(v,v.yzx+19.19);
  return fract((v.x+v.y)*v.z);
}
float hair(float d){
  return 1.-smoothstep(.0,max(.0018,fwidth(d)*1.3),abs(d));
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
    float r=length(p);
    float a=atan(p.y,p.x);
    float ray=cos(a*78.+60.*r-2.*time+4.*sin(18.*r+time*.42));
    float lobe=.267+.085*sin(9.*a+time*.18+12.*r);
    float filigree=hair(r-lobe)*.75+hair(r-.37)*.34+hair(r-.108)*.65;
    float aperture=smoothstep(.096,.14,r)*(1.-smoothstep(.28,.39,r));
    float trace=pow(.5+.5*ray,3.)*aperture;
    float iris=trace*(.3+.7*pow(.5+.5*sin(a*15.+17.*r),2.));
    float foil=iris+filigree+.6*exp(-78.*abs(r-.11))+.18*aperture;
    float dots=pow(fleck,15.)*.5;
    color=vec3(.048,.22,.33)+vec3(.32,.76,1.)*(foil+dots+.47*glow);
    alpha=.14+.67*foil+.46*dots+.4*glow+.35*thread+bevel*.8;
  #else
    vec3 grain=mix(vec3(.006,.026,.076),vec3(.68,.87,1.),fleck*fleck);
    // Let broad shapes resolve before fine edges. Both are controlled by
    // distance along the trajectory, with identical initial grain.
    vec3 developed=texture2D(ink,point,4.2*frost*frost).rgb;
    color=mix(developed,grain,frost);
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
    update(time: number, alpha: number, frost = 0) {
      group.visible = alpha > 0.002;
      uniforms.opacity.value = alpha;
      uniforms.frost.value = frost;
      uniforms.time.value = time;
      edge.material.opacity = alpha * (film ? 0.68 : 0.88);
      slab.material.opacity = alpha * (film ? 0.045 : 1);
    },
  };
}
