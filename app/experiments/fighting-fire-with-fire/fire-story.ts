import * as T from "three";
import { bead, label, pane, path, type Story } from "../shared/story-tools";
import { copied, genuine, targets } from "./exam-patterns";

const paper = "#ffebc8",
  gold = "#ffc385",
  rose = "#ff846f";
const ease = T.MathUtils.smoothstep,
  mix = T.MathUtils.lerp;
type Point = [number, number, number];

// Print directly on the curling paper and acetate, so the ink stays in
// register as the camera passes over the desk.
function print(w: number, h: number, paint: (pen: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w * 3;
  canvas.height = h * 3;
  const pen = canvas.getContext("2d")!;
  pen.scale(3, 3);
  paint(pen);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const bend = `
  varying vec2 v;
  uniform float clock, lift;
  void main(){
    v=uv;
    vec3 p=position;
    p.z+=lift*(1.9*sin(uv.x*5.+clock*.56)+pow(uv.y,3.)*pow(uv.x,2.)*(21.+7.*sin(clock*.65)));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`;

function exercise(root: T.Group) {
  const stack = new T.Group();
  root.add(stack);
  const artwork = print(191, 238, (ctx) => {
    const tint = ctx.createLinearGradient(0, 0, 180, 244);
    tint.addColorStop(0, "#ffefd1");
    tint.addColorStop(0.76, "#ffc9a9");
    tint.addColorStop(1, "#e9a485");
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 191, 238);
    ctx.fillStyle = "#653535";
    ctx.font = "italic 33px Georgia, serif";
    ctx.fillText("Exam", 17, 41);
    ctx.font = "600 15px system-ui";
    ctx.fillText("01", 154, 37);
    ctx.fillRect(15, 51, 161, 1);
    ctx.font = "600 16px system-ui";
    ctx.fillText("Tallest bar?", 16, 77);
    ctx.fillStyle = "#bc836c";
    ctx.globalAlpha = 0.48;
    for (let i = 0; i < 5; i++) ctx.fillRect(16, 91 + i * 23, 159, 0.8);
    ctx.globalAlpha = 1;
    [52, 71, 29, 92].forEach((height, i) => {
      const x = 21 + 41 * i;
      const shade = ctx.createLinearGradient(x, 183 - height, x, 184);
      shade.addColorStop(0, "#ba5950");
      shade.addColorStop(1, "#773b40");
      ctx.fillStyle = shade;
      ctx.fillRect(x, 183 - height, 26, height);
      ctx.fillStyle = "#5c2c32";
      ctx.font = "600 19px system-ui";
      ctx.fillText("ABCD"[i], x + 6, 211);
    });
  });
  const sheets = Array.from({ length: 6 }, (_, i) => {
    const material = new T.ShaderMaterial({
      uniforms: {
        ink: { value: artwork },
        lift: { value: 1 - i * 0.1 },
        clock: { value: 0 },
        fade: { value: 1 },
        steer: { value: 0 },
        layer: { value: i },
      },
      vertexShader: bend,
      fragmentShader: `
      uniform sampler2D ink;
      uniform float clock,fade,steer,layer;
      varying vec2 v;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.5);}
      void main(){
        vec3 col=texture2D(ink,v).rgb;
        if(layer>.0) col=vec3(.85,.42,.29)*(.94-.12*layer);
        float edge=min(min(v.x,v.y),min(1.-v.x,1.-v.y));
        col=mix(col,vec3(1.,.79,.58),1.-smoothstep(.0,.006,edge));
        float angle=v.x*.6+v.y;
        float light=exp(-pow(abs(angle-.7+.66*sin(.56*clock)),2.)*13.);
        col*=.88+.12*light-.17*pow(v.y*v.x,5.);
        float d=v.y-.43+.23*sin(.86*clock)-.062*v.x;
        float zone=step(.16,v.y)*step(v.y,.65)*step(.058,v.x)*step(v.x,.942);
        float m=hash(floor(v*116.));
        col+=steer*zone*vec3(1.,.54,.22)*(.27*pow(m,9.)+.52*exp(-abs(d)*32.)+.84*exp(-abs(d)*360.));
        gl_FragColor=vec4(col,fade);
        #include <colorspace_fragment>
      }`,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    if (!i) material.addEventListener("dispose", () => artwork.dispose());
    const leaf = new T.Mesh(new T.PlaneGeometry(191, 238, 24, 32), material);
    leaf.renderOrder = 10 - i;
    stack.add(leaf);
    return leaf;
  });
  return (open: number, steer: number, spread: number, time: number, feedback: number) => {
    stack.visible = spread < 0.995;
    if (!stack.visible) return;
    const fan = Math.sin(Math.PI * spread);
    stack.position.set(
      -143 - 8 * open - 31 * steer - 111 * spread,
      4 + 4 * Math.sin(time * 0.65),
      -22 + 22 * open - 210 * spread,
    );
    stack.rotation.set(
      -0.3 + 0.22 * open - 0.22 * steer + 0.08 * Math.sin(time * 0.48),
      0.17 + 0.28 * steer + fan * 0.82,
      0.16 - 0.09 * open + 0.027 * Math.sin(time * 0.47),
    );
    stack.scale.setScalar(1 + 0.076 * open - 0.144 * steer - 0.35 * spread);
    sheets.forEach(({ rotation, position, material }, i) => {
      const u = material.uniforms;
      u.clock.value = time - 0.24 * i;
      u.steer.value = feedback;
      u.fade.value = 1 - ease(spread, 0.19, 0.85);
      rotation.z = i * (0.033 + 0.007 * Math.sin(time * 0.69) + fan * 0.058);
      position.set(-1.6 * i, -0.98 * i, -i * 3.1);
    });
  };
}

// A brass nib follows the actual points of the handwritten ring.
function stylus(root: T.Group) {
  const pen = new T.Group();
  root.add(pen);
  function piece(base: number, top: number, y: number, height: number, color: string, gleam: number) {
    const body = new T.Mesh(
      new T.CylinderGeometry(top, base, height, 32),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ink: { value: new T.Color(color) }, gloss: { value: gleam } },
        vertexShader: `varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 n;uniform vec3 ink;uniform float gloss;
      void main(){
        vec3 v=normalize(n);
        float sun=max(0.,dot(v,normalize(vec3(-.72,.24,.8))));
        float gleam=pow(max(0.,dot(v,normalize(vec3(-.42,.19,.92)))),22.);
        vec3 col=ink*(.38+.71*sun)+vec3(1.,.85,.56)*gloss*(gleam+.22*pow(1.-abs(v.z),3.));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
      }),
    );
    body.position.y = y + height / 2;
    body.renderOrder = 35;
    pen.add(body);
  }
  piece(0.8, 5, 0, 17, "#ffbd59", 0.8);
  piece(5, 6.6, 17, 14, "#7f3229", 0.31);
  piece(6.7, 6.7, 31, 3, "#ffcf80", 1);
  piece(6.8, 5.9, 34, 81, "#8a3935", 0.24);
  piece(6.2, 6.2, 115, 3, "#ffcf80", 1);
  piece(6, 5.5, 118, 7, "#813c36", 0.34);
  piece(5.5, 1.9, 125, 4, "#ffcf80", 1);
  const spark = bead(paper, 2.4);
  spark.renderOrder = 36;
  pen.add(spark);
  return pen;
}

function inkLoop() {
  const ink = new T.CatmullRomCurve3(
    Array.from({ length: 53 }, (_, i) => {
      const a = (Math.PI * 2 * i) / 52 + 0.76;
      return new T.Vector3(
        (15 + 0.87 * Math.cos(3 * a)) * Math.cos(a),
        16 * Math.sin(a) + 1.2 * Math.cos(a * 2),
        0,
      );
    }),
  );
  const stroke = new T.Mesh(
    new T.TubeGeometry(ink, 64, 1.25, 8),
    new T.MeshBasicMaterial({ color: paper, transparent: true, depthWrite: false }),
  );
  stroke.renderOrder = 27;
  return { stroke, ink };
}

function slips(root: T.Group) {
  const rows = [genuine, targets, copied];
  const colors = [paper, gold, rose];
  const titles = ["Student", "Targets", "AI copy"];
  const tickets = rows.map((letters, i) => {
    const group = new T.Group();
    root.add(group);
    const card = print(480, 72, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 480, 72);
      g.addColorStop(0, ["#805148", "#764138", "#743532"][i]);
      g.addColorStop(1, "#321c23");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 480, 72);
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 1.6;
      ctx.strokeRect(0.8, 0.8, 478.4, 70.4);
      ctx.font = "italic 25px Georgia, serif";
      ctx.fillStyle = colors[i];
      ctx.fillText(titles[i], 16, 44);
      ctx.globalAlpha = 0.35;
      ctx.fillRect(116, 12, 1, 48);
      ctx.globalAlpha = 1;
    });
    const form = pane(480, 72, creamWhite, 1);
    form.material.map = card;
    form.renderOrder = 20;
    group.add(form);
    const lettersOnPaper = Array.from({ length: 8 }, (_, j) => {
      const single = j < 4;
      function letter(s: string) {
        const glyph = label(s, colors[i], 22);
        const bitmap = glyph.material.map!;
        const ctx = bitmap.image.getContext("2d")!;
        ctx.clearRect(0, 0, bitmap.image.width, bitmap.image.height);
        ctx.font = "600 48px system-ui";
        ctx.fillText(s, bitmap.image.width / 2, 43);
        bitmap.needsUpdate = true;
        const flat = pane(glyph.scale.x, glyph.scale.y, creamWhite, 1);
        flat.material.map = bitmap;
        glyph.material.dispose();
        flat.renderOrder = 24;
        group.add(flat);
        return flat;
      }
      const main = letter(letters[j]);
      const choice = single ? letter("ABCD"[j]) : undefined;
      const ring = inkLoop();
      ring.stroke.material.color.set(colors[i]);
      group.add(ring.stroke);
      return { main, choice, ...ring };
    });
    return { group, form, lettersOnPaper };
  });

  const pen = stylus(root);
  const nib = new T.Vector3();
  return (open: number, steer: number, spread: number, plot: number, time: number, gap: number) => {
    const archive = 1 - open + spread;
    const score = 1 - archive;
    const draw = (time * 0.121 + 0.04) % 1;
    const phase = ease(draw, 0.13, 0.45);
    const visibility = 1 - ease(plot, 0.18, 0.84);
    const matched = ease(archive, 0.27, 0.87);
    let active = false;
    tickets.forEach(({ group, form, lettersOnPaper }, i) => {
      const offset = 1 - i;
      const shown = i === 1 ? matched : 1;
      group.visible = visibility * shown > 0.005;
      if (!group.visible) return;
      const x = 107 * score + 98 * (1 - open);
      const y = offset * (63 + 17 * archive + gap) - 4 + 4 * Math.sin(0.63 * time + 0.44 * i);
      group.position.set(x, y - 48 * plot, offset * -11 + 24 * (1 - open) - 51 * plot);
      group.rotation.set(
        -0.2 - 0.16 * (1 - open) + 0.08 * Math.sin(time * 0.46 + i * 0.24) - plot * 0.95,
        -0.13 - 0.18 * (1 - open) + 0.1 * Math.sin(time * 0.46),
        -0.062 * (1 - spread) + 0.043 * offset + 0.025 * Math.cos(time * 0.44),
      );
      const scale = 0.657 + 0.303 * spread;
      group.scale.set(scale, scale * shown, scale);
      form.material.opacity = visibility;
      lettersOnPaper.forEach(({ main, choice, stroke, ink }, j) => {
        const x = -94 + 43.5 * j;
        main.position.set(x, 0, 2);
        main.material.opacity = matched * visibility;
        main.visible = matched > 0.001;
        if (choice) {
          choice.visible = matched < 0.999;
          choice.material.opacity = (1 - matched) * visibility;
          choice.position.set(-76 + 84 * j, 0, 2);
        }

        const linked = rows[i][j] === targets[j];
        const pick = i === 0 ? (j === 3 ? 1 : 0) : j === 3 ? 1 - steer : j === 0 ? steer : 0;
        const alpha = visibility * ((linked ? matched : 0) + pick * (1 - matched));
        stroke.visible = alpha > 0.01;
        if (!stroke.visible) return;
        stroke.position.set(mix(-76 + 84 * j, x, matched), 0, 3.8);
        const writing = [0, 1, 3, 4, 5, 6, 7];
        const at = writing.indexOf(j);
        const travel = draw * 9.5;
        const fill = matched > 0.5 ? ease(travel - at, 0, 0.7) : phase;
        const current = (i === 2 && matched > 0.5) || (i === 0 && matched <= 0.5);
        // Keep a faint complete ring while the pen retraces the chosen mark.
        stroke.material.opacity = alpha * (current ? 0.69 + 0.31 * fill : 0.89);
        if (current && fill > 0 && fill < 1)
          stroke.geometry.setDrawRange(0, 48 * Math.max(1, Math.floor(64 * fill)));
        else stroke.geometry.setDrawRange(0, 64 * 48);
        if (!current) return;
        const q = matched > 0.5 ? Math.min(6, Math.floor(travel)) : 0;
        if (matched > 0.5 ? j !== writing[q] : j !== 3) return;
        active = true;
        const sweep = matched > 0.5 ? ease(travel - q, 0.7, 1) : 0;
        const reset = matched > 0.5 ? ease(travel, 7.3, 9.3) : ease(draw, 0.73, 0.96);
        ink.getPoint(fill, nib);
        nib.add(stroke.position);
        if (matched > 0.5) {
          nib.x += sweep * 43.5 * (writing[Math.min(6, q + 1)] - j);
          nib.x -= reset * 43.5 * 7;
        }
        // Lift the nib between letters, then glide it back for the next pass.
        nib.y += 13 * Math.sin(Math.PI * sweep) + 31 * Math.sin(Math.PI * reset);
        nib.z += 11 * Math.sin(Math.PI * sweep) + 29 * Math.sin(Math.PI * reset);
        nib.multiply(group.scale).applyQuaternion(group.quaternion).add(group.position);
        pen.position.copy(nib);
      });
    });
    pen.visible = active && visibility > 0.02;
    pen.scale.setScalar(
      (0.68 + 0.03 * score - 0.0026 * gap) *
        visibility *
        (0.02 + 0.98 * ease(Math.abs(matched - 0.5), 0.01, 0.26)),
    );
    pen.rotation.set(0.55 + 0.07 * Math.sin(0.82 * time), 0.09, -0.22 + 0.048 * Math.sin(time * 0.87));
  };
}
const creamWhite = "#ffffff";

// Three illustrative networks contribute to ONE perturbation, upstream
// of the separate assistant whose response appears on the lower slip.
function surrogatePool(root: T.Group) {
  const ensemble = new T.Group();
  root.add(ensemble);
  const title = label("Surrogate pool", paper, 17);
  title.position.set(123, 51, 15);
  ensemble.add(title);

  const models = [
    [3, 4, 2],
    [2, 5, 3],
    [3, 3, 2],
  ].map((layers, i) => {
    const x = 33 + i * 87;
    const hue = [paper, gold, "#ff9d87"][i];
    const stack = new T.Group();
    stack.position.set(x, -6, 12);
    ensemble.add(stack);
    const network = print(68, 56, (ctx) => {
      const lacquer = ctx.createLinearGradient(0, 0, 50, 56);
      lacquer.addColorStop(0, "#985047");
      lacquer.addColorStop(1, "#3b1a22");
      ctx.fillStyle = lacquer;
      ctx.fillRect(0, 0, 68, 56);
      ctx.strokeStyle = ctx.fillStyle = hue;
      ctx.lineWidth = 1.65;
      ctx.strokeRect(0.9, 0.9, 66.2, 54.2);
      const points = layers.map((count, j) =>
        Array.from({ length: count }, (_, n) => [
          12 + 22 * j,
          28 + (n - (count - 1) / 2) * (count > 3 ? 9 : 13),
        ]),
      );
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.46;
      ctx.beginPath();
      for (let j = 1; j < points.length; j++) {
        for (const [a, b] of points[j - 1])
          for (const [c, d] of points[j]) {
            ctx.moveTo(a, b);
            ctx.lineTo(c, d);
          }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      for (const [a, b] of points.flat()) {
        ctx.beginPath();
        ctx.arc(a, b, 2.65, 0, 2 * Math.PI);
        ctx.fill();
      }
    });
    const leaves = [0, 1, 2].map((j) => {
      const plate = pane(68, 56, creamWhite, 1);
      plate.material.map = network;
      plate.position.set(-j * 3.4, -j * 3.3, -j * 6);
      plate.renderOrder = 15 - j;
      stack.add(plate);
      return plate;
    });
    // The paths meet at the edge of the chart. Stagger the three arcs
    // but synchronize their arrival with the highlight on the printed bars.
    const points: Point[] = [
      [x, -32, 7],
      [x - 24, -48 - i * 6, 18],
      [-18, -35 - i * 6, 26],
      [-79, -8, 39],
      [-135, -7, 44],
    ];
    const route = path(points, hue, 0.56, 0.83);
    route.renderOrder = 12;
    const spark = bead(hue, 3.3);
    spark.renderOrder = 18;
    ensemble.add(route, spark);
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    return (clock: number, amount: number) => {
      const angle = clock * 0.94 + i * 1.6;
      stack.rotation.set(
        -0.2 + 0.07 * Math.sin(angle),
        -0.18 + (i - 1) * 0.12 + 0.07 * Math.cos(angle),
        0.045 * (1 - i),
      );
      const phase = (clock / 2.85) % 1;
      const travel = ease(phase, 0.04 + 0.035 * i, 0.48);
      const intensity = Math.sin(Math.PI * travel);
      stack.scale.setScalar(0.76 + amount * 0.24 + 0.035 * intensity);
      leaves.forEach((leaf, j) => {
        leaf.material.opacity = amount * (j ? 0.36 : 0.88 + 0.12 * intensity);
      });
      route.material.opacity = amount * (0.47 + 0.22 * intensity);
      curve.getPointAt(travel, spark.position);
      spark.material.opacity = amount * intensity;
    };
  });

  return (clock: number, amount: number) => {
    ensemble.visible = amount > 0.005;
    if (!ensemble.visible) return;
    title.material.opacity = amount;
    for (const draw of models) draw(clock, amount);
  };
}

// A narrow fan of embers carries the question into the two response slips.
function thread(root: T.Group, sign: number) {
  const color = sign > 0 ? paper : rose;
  const geometry = new T.PlaneGeometry(1, 1, 80, 8);
  const material = new T.ShaderMaterial({
    uniforms: {
      t: { value: 0 },
      ink: { value: new T.Color(color) },
      opacity: { value: 1 },
      direction: { value: sign },
      gap: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
    varying vec2 uv0;uniform float direction,t,gap;
    void main(){
      uv0=uv;
      float u=uv.x;
      float f=sin(u*3.14159265);
      vec3 p=vec3(-110.+75.*u,direction*(u*(63.+gap)+f*12.),42.+29.*f);
      p.x+=f*(6.*sin(t*.72+u*5.)+24.*(uv.y-.5));
      p.y+=f*13.*(uv.y-.5);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
      varying vec2 uv0; uniform float opacity,t,direction; uniform vec3 ink;
      void main(){
        float d=abs(uv0.y-.5);
        float envelope=sin(uv0.x*3.14159265);
        float trail=.22*exp(-d*4.)+.36*pow(abs(cos(uv0.y*12.566)),12.);
        float pulse=pow(.5+.5*cos(uv0.x*7.5-2.6*t+.6*direction+uv0.y),12.);
        gl_FragColor=vec4(ink,(trail+exp(-d*14.)*.61+pulse*.57)*opacity*smoothstep(0.,.16,envelope));
        #include <colorspace_fragment>
      }`,
  });
  const ribbon = new T.Mesh(geometry, material);
  ribbon.frustumCulled = false;
  ribbon.renderOrder = 17;
  root.add(ribbon);
  return (time: number, amount: number, gap: number) => {
    ribbon.visible = amount > 0.01;
    material.uniforms.gap.value = gap;
    material.uniforms.t.value = time;
    material.uniforms.opacity.value = amount;
  };
}

// The two ridges use the same illustrative binomial masses as the answer
// lab. Only integer match counts represent possible observations.
function landscape(root: T.Group) {
  const plot = new T.Group();
  root.add(plot);
  function note(text: string, color: string, x: number, y: number, z: number, size: number) {
    const tag = label(text, color, size);
    tag.position.set(x, y, z);
    plot.add(tag);
    return tag;
  }
  const floor = pane(488, 158, "#91443a", 0.35);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -64;
  plot.add(floor);
  const rulings = Array.from({ length: 9 }, (_, i) => {
    const x = (i - 4) * 54;
    const line = path(
      [
        [x, -63, 78],
        [x, -63, 0],
        [x, -63, -78],
      ],
      gold,
      0.33,
      0.62,
    );
    plot.add(line);
    return note(String(i), paper, x, -83, 67, 15);
  });
  rulings.push(note("Target matches", gold, 0, -125, 66, 18));
  const plots = [0.25, 0.65].map((rate, i) => {
    const z = i ? -47 : 43;
    const color = i ? rose : paper;
    const ridge = new T.Group();
    plot.add(ridge);
    ridge.position.set(0, -64, z);
    const coords: Point[] = Array.from({ length: 9 }, (_, j) => {
      let coeff = 1;
      for (let k = 1; k <= j; k++) coeff *= (9 - k) / k;
      const mass = coeff * rate ** j * (1 - rate) ** (8 - j);
      const x = (j - 4) * 54,
        height = mass * 447;
      const dot = bead(color, 3.8);
      dot.position.set(x, height, 0);
      dot.renderOrder = 7;
      const stem = path(
        [
          [x, 0, 0],
          [x, height / 2, 0],
          [x, height, 0],
        ],
        color,
        0.51,
        0.75,
      );
      ridge.add(stem, dot);
      return [x, height, 0];
    });
    const curve = new T.CatmullRomCurve3(coords.map((p) => new T.Vector3(...p)));
    const shape = new T.PlaneGeometry(1, 1, 160, 1);
    const pos = shape.getAttribute("position"),
      uv = shape.getAttribute("uv");
    for (let n = 0; n < pos.count; n++) {
      const p = curve.getPoint(uv.getX(n));
      pos.setXYZ(n, p.x, p.y * uv.getY(n), 0);
    }
    const curtain = new T.Mesh(
      shape,
      new T.ShaderMaterial({
        uniforms: { ink: { value: new T.Color(color) }, time: { value: 0 }, opacity: { value: 1 } },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;uniform vec3 ink;uniform float time,opacity;
      void main(){
        float arc=pow(.5+.5*cos(6.283*v.x-.96*time),7.);
        float contour=pow(.5+.5*cos(v.y*62.832),10.);
        vec3 hue=ink*(.22+.58*v.y+.2*arc);
        gl_FragColor=vec4(hue,opacity*(.28+v.y*.39+.15*contour+.08*arc));
        #include <colorspace_fragment>
      }`,
      }),
    );
    curtain.renderOrder = i ? 1 : 2;
    const trace = path(
      curve.getPoints(72).map((p) => p.toArray()),
      color,
      0.91,
      1.2,
    );
    trace.renderOrder = 5;
    ridge.add(trace, curtain);
    const caption = note(i ? "Blind copying" : "Independent", color, i ? 89 : -111, i ? 95 : 118, z, 19);
    const spark = bead(paper, 5);
    spark.renderOrder = 8;
    ridge.add(spark);
    return (time: number, active: number) => {
      ridge.scale.y = Math.max(0.001, active);
      caption.material.opacity = active;
      curtain.material.uniforms.opacity.value = active;
      curtain.material.uniforms.time.value = time;
      const phase = (time * 0.103 + 0.35 + i * 0.21) % 1;
      curve.getPoint(phase, spark.position);
      spark.scale.setScalar(ease(Math.min(phase, 1 - phase), 0.01, 0.17));
    };
  });
  return (time: number, progress: number) => {
    plot.visible = progress > 0.032;
    if (!plot.visible) return;
    const rise = ease(progress, 0.25, 1);
    plot.position.set(0, -38 * (1 - rise), -130 * (1 - rise));
    plot.rotation.set(
      0.21 + 0.08 * Math.sin(time * 0.49) + 0.71 * (1 - rise),
      -0.14 + 0.055 * Math.cos(time * 0.61),
      0.012,
    );
    floor.material.opacity = 0.35 * progress;
    for (const text of rulings) text.material.opacity = rise;
    for (const set of plots) set(time, rise);
  };
}
export const fireStory: Story = ({ root, host }) => {
  const task = exercise(root),
    forms = slips(root),
    pool = surrogatePool(root),
    evidence = landscape(root);
  const top = thread(root, 1),
    bottom = thread(root, -1);
  const shell = host.closest<HTMLElement>("[data-motion]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let entered: number | null = null;
  let returning = false;
  return (t, time) => {
    const open = ease(t, 0, 1),
      steer = ease(t, 1, 2),
      spread = ease(t, 2, 3),
      plot = ease(t, 3, 4);
    const show = ease(t, 1.08, 1.58) * (1 - ease(t, 2.03, 2.34));
    const gap = show * 55;
    if (t <= 1.08 || t >= 2.5) {
      returning = t >= 2.5;
      entered = null;
    }
    if (t >= 1.48 && t < 2.5 && entered === null) {
      const still = reduced.matches || shell?.dataset.motion === "paused";
      entered = time - (still || returning ? 3.65 : 0);
    }
    const clock = entered === null ? 0 : time - entered;
    const result = Math.max(ease(t, 2.05, 2.34), ease(clock, 1.5, 1.97));
    const feedback = Math.max(ease(t, 2.05, 2.34), ease(clock, 0.88, 1.36));
    const ready = ease(t, 1.1, 1.56);
    pool(clock, show);
    task(open, steer, spread, time, ready * feedback);
    forms(open, ready * result, spread, plot, time, gap);
    top(time, open - spread, gap);
    bottom(time, (open - spread) * (1 - show * (1 - result) * 0.85), gap);
    evidence(time, plot);
  };
};
