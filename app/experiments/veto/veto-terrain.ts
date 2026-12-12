import * as T from "three";

// Qualitative attention over the original portrait. Height represents
// how selectively the editor retrieves positions, not measured activations.
// The same face stays registered with the grid as the peaks spread out.
export function makeTerrain() {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2, 156, 156),
    new T.ShaderMaterial({
      uniforms: { amount: { value: 0 }, spread: { value: 0 }, time: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
      uniform float amount, spread, time;
      varying vec3 local;
      float bell(vec2 p, vec2 c, float width) {
        vec2 d=(p-c)/width;
        return exp(-dot(d,d));
      }
      void main(){
        vec2 p=position.xy;
        float eye = .86*bell(p,vec2(-.155,.178),.145)+.67*bell(p,vec2(.144,.237),.142);
        float detail=eye+.63*bell(p,vec2(.035,-.11),.144)+.3*bell(p,vec2(-.18,.54),.23);
        float ripple = sin(6.*p.x+time*.6)*sin(7.*p.y-time*.43)+.55*cos(p.x*11.+p.y*5.+time);
        float broad=.118+.032*ripple+.07*bell(p,vec2(.08,.14),.57);
        float falloff=smoothstep(.0,.13,1.-max(abs(p.x),abs(p.y)));
        float z=falloff*mix(detail*(1.+.035*ripple)+.022,broad,spread);
        local=vec3(p,z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,.016+(z+.018)*amount,1.);
      }`,
      fragmentShader: `
      uniform float amount, time;
      varying vec3 local;
      float stripe(float f, float thickness){
        return 1.-smoothstep(thickness-.47,thickness+.47,abs(fract(f+.5)-.5)/max(fwidth(f),.0001));
      }
      void main(){
        float z=local.z;
        float grid=max(stripe(local.x*14.,.52),stripe(local.y*14.,.52));
        float lines=stripe(z*15.,.75)*smoothstep(.012,.062,z);
        float band=exp(-abs(fract(z*1.16-time*.18)-.45)*23.);
        vec3 n=normalize(cross(dFdx(local),dFdy(local)));
        float slope=.45+.55*abs(dot(n,normalize(vec3(-.45,.54,1.))));
        vec3 shade=mix(vec3(.006,.069,.056),vec3(.09,.79,.42),smoothstep(.04,.55,z))*slope;
        vec3 color=mix(shade,vec3(.98,.92,.44),smoothstep(.51,.91,z));
        color+=vec3(.55,1.,.79)*(.42*grid+.72*lines+.17*band);
        gl_FragColor=vec4(color,amount*min(1.,.29+.44*grid+.43*lines+.64*z));
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.renderOrder = 4;
  return mesh;
}

// A recessed browser window behind the public portrait. Keep the image
// on its own physical mount so it can lift out of the page as a reference.
export function gallery() {
  const canvas = document.createElement("canvas");
  canvas.width = 896;
  canvas.height = 922;
  const g = canvas.getContext("2d")!;
  function rect(x: number, y: number, w: number, h: number, r: number, color: string) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fillStyle = color;
    g.fill();
  }
  rect(0, 0, 896, 922, 32, "#acd6b8");
  rect(5, 5, 886, 912, 28, "#183c33");
  rect(4, 100, 888, 4, 0, "#93b7a5");
  for (let i = 0; i < 3; i++) rect(36 + i * 42, 40, 22, 22, 11, "#c0f1d2");
  rect(193, 20, 660, 64, 32, "#0b241e");
  // Globe and address line.
  g.lineWidth = 3.5;
  g.strokeStyle = "#b7ead0";
  g.beginPath();
  g.arc(232, 52, 21, 0, 2 * Math.PI);
  g.moveTo(241, 52);
  g.ellipse(232, 52, 9, 21, 0, 0, 2 * Math.PI);
  g.moveTo(211, 52);
  g.lineTo(253, 52);
  g.stroke();
  rect(280, 47, 322, 10, 5, "#84b29f");
  // Other photographs in the gallery, cut from the same green palette.
  for (let i = 0; i < 4; i++) {
    const y = 131 + 194 * i;
    g.save();
    rect(24, y, 175, 169, 12, ["#568877", "#819f80", "#866e52", "#547d7f"][i]);
    g.clip();
    rect(56 + (i % 2) * 58, y + 19, 50, 50, 25, "#ead9a6");
    g.fillStyle = "#224d42";
    g.beginPath();
    g.moveTo(15, y + 126);
    g.lineTo(70, y + 62 + i * 6);
    g.lineTo(135, y + 122);
    g.lineTo(168, y + 88);
    g.lineTo(205, y + 118);
    g.lineTo(205, y + 171);
    g.lineTo(15, y + 171);
    g.fill();
    g.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const frame = new T.Mesh(
    new T.PlaneGeometry(2.57, 2.65),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide }),
  );
  frame.position.set(-0.29, 0.15, -0.28);
  return frame;
}
