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
        // Raise the valleys as well as softening peaks, with a little residual variation.
        float broad=.292+.009*ripple+.014*bell(p,vec2(.08,.14),.57);
        float falloff=smoothstep(.0,.13,1.-max(abs(p.x),abs(p.y)));
        float z=falloff*mix(detail*(1.+.035*ripple)+.022,broad,spread);
        local=vec3(p,z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,.016+(z+.018)*amount,1.);
      }`,
      fragmentShader: `
      uniform float amount, spread, time;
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
        gl_FragColor=vec4(color,amount*min(1.,.29+.44*grid+.43*lines+(.64-.32*spread)*z));
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.renderOrder = 4;
  return mesh;
}

// A recessed browser window behind the public portrait. Keep the image
// on its own physical mount so it can lift out of the page as a reference.
export function gallery(reference: T.Texture) {
  const canvas = document.createElement("canvas");
  canvas.width = 896;
  canvas.height = 990;
  const g = canvas.getContext("2d")!;
  function rect(x: number, y: number, w: number, h: number, r: number, color: string) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fillStyle = color;
    g.fill();
  }
  rect(0, 0, 896, 990, 32, "#acd6b8");
  rect(5, 5, 886, 980, 28, "#183c33");
  rect(4, 100, 888, 4, 0, "#93b7a5");
  // A social post, including an avatar, byline and small controls below
  // the image. Keep the original in place when its copy lifts off the page.
  rect(27, 14, 72, 72, 36, "#9fddbd");
  rect(32, 19, 62, 62, 31, "#354f43");
  rect(51, 29, 25, 25, 12.5, "#fbe4bc");
  rect(43, 56, 40, 17, 8, "#a3caa5");
  rect(125, 29, 214, 13, 6, "#d1f4dc");
  rect(125, 55, 145, 10, 5, "#83ad9d");
  for (let i = 0; i < 3; i++) rect(774 + i * 30, 42, 14, 14, 7, "#b5edd1");
  g.drawImage(reference.image, 221, 138, 652, 652);
  g.lineWidth = 7;
  g.strokeStyle = "#c1edd3";
  g.lineJoin = "round";
  g.lineCap = "round";
  g.stroke(
    new Path2D(
      "M260 865 C245 853 222 844 226 827 C230 813 246 808 260 824 C274 808 290 813 294 827 C298 844 275 853 260 865Z",
    ),
  );
  g.stroke(
    new Path2D(
      "M341 815 h37 q14 0 14 14 v16 q0 14 -14 14 h-15 l-20 12 v-12 q-16 0 -16 -14 v-16 q0 -14 14 -14Z",
    ),
  );
  g.stroke(new Path2D("M429 817 h55 l-26 52 -7 -28Z M451 841 L483 818"));
  g.stroke(new Path2D("M821 816 h41 v55 l-20 -17 -21 17Z"));
  rect(225, 904, 212, 12, 6, "#b3d5bf");
  rect(453, 904, 313, 12, 6, "#7da998");
  rect(225, 933, 411, 11, 5, "#7da998");
  // Other photographs in the gallery, cut from the same green palette.
  for (let i = 0; i < 4; i++) {
    const y = 138 + 211 * i;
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
    new T.PlaneGeometry(2.775, 3.066),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide }),
  );
  frame.position.set(-0.306, -0.096, -0.14);
  return frame;
}

// Simulate a tap in the illustration only. The actual drag gesture remains
// available to orbit the complete assembly throughout the sequence.
export function tap() {
  const pointer = new T.Shape();
  pointer.moveTo(0, 0);
  for (const [x, y] of [
    [0.06, -0.33],
    [0.14, -0.24],
    [0.24, -0.39],
    [0.31, -0.34],
    [0.21, -0.19],
    [0.34, -0.16],
    [0, 0],
  ])
    pointer.lineTo(x, y);
  const cursor = new T.Mesh(
    new T.ShapeGeometry(pointer),
    new T.MeshBasicMaterial({
      color: 0xfafff4,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  const edge = new T.LineSegments(
    new T.EdgesGeometry(cursor.geometry),
    new T.LineBasicMaterial({ color: 0x173b2c, transparent: true, depthTest: false, depthWrite: false }),
  );
  cursor.add(edge);
  const ring = new T.Mesh(
    new T.RingGeometry(0.92, 1, 80),
    new T.MeshBasicMaterial({
      color: 0xffe6a8,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
    }),
  );
  cursor.renderOrder = 8;
  edge.renderOrder = 9;
  ring.renderOrder = 7;
  return { cursor, edge, ring };
}
