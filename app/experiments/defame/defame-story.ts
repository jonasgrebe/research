import * as T from "three";
import { bead, label, path, pane, type Story } from "../shared/story-tools";

const gold = "#ffd6a8",
  pale = "#eee3ff";
type Point = [number, number, number];

// A fictional print following the viaduct motif of DEFAME's index artwork.
// Each result has different light, mountain ridges and reflections.
function print(variant: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 768;
  const g = c.getContext("2d")!;
  g.scale(3, 3);
  const x = [180, 76, 105][variant],
    y = [65, 79, 44][variant];
  const sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, ["#5a4f96", "#344067", "#43285b"][variant]);
  sky.addColorStop(0.51, ["#fabb91", "#aab4cc", "#db7d99"][variant]);
  sky.addColorStop(1, "#484177");
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 256);
  const glow = g.createRadialGradient(x, y, 12, x, y, 98);
  glow.addColorStop(0, "#ffcf9190");
  glow.addColorStop(1, "#ffab7500");
  g.fillStyle = glow;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#ffe5b6";
  g.beginPath();
  g.arc(x, y, 18, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#ffe4d793";
  for (const [a, b, w] of [
    [15, 52, 48],
    [51, 55, 33],
    [95, 35, 25],
    [168, 74, 68],
    [192, 78, 59],
  ])
    g.fillRect(a, b + variant * 6, w, 2);
  for (const [i, fill] of ["#9a77a4", "#755e92", "#483f73"].entries()) {
    g.beginPath();
    g.moveTo(0, 160);
    for (let j = 0; j <= 16; j++) {
      const n = j + variant;
      g.lineTo(j * 16, 94 + 17 * i + Math.sin(1.3 * n + i) * 11 + Math.cos(2.4 * n) * 6);
    }
    g.lineTo(256, 160);
    g.fillStyle = fill;
    g.fill();
  }
  g.fillStyle = "#322c54";
  g.fillRect(0, 122, 256, 9);
  g.fillRect(0, 116, 256, 2);
  for (let i = 0; i < 256; i += 12) g.fillRect(i, 117, 1, 6);
  for (let i = -16; i <= 256; i += 48) {
    g.beginPath();
    g.moveTo(i, 163);
    g.lineTo(i, 128);
    g.lineTo(i + 48, 128);
    g.lineTo(i + 48, 163);
    g.lineTo(i + 44, 163);
    g.arc(i + 24, 154, 20, 0, -Math.PI, true);
    g.lineTo(i + 4, 163);
    g.fill();
  }
  g.fillStyle = gold;
  g.fillRect(0, 121, 256, 2);
  for (let j = 0; j < 90; j++) {
    const u = j * 12.23;
    g.fillStyle = j % 4 ? "#ffe2e36c" : "#271d5780";
    g.fillRect(127 + Math.sin(u) * 133, 161 + j, 7 + 7 * Math.cos(j), 1);
    g.fillStyle = "#ffd9ad87";
    g.fillRect(x + Math.cos(u) * 13 - 8, 161 + j, 11 + 8 * Math.sin(0.63 * j), 1);
  }
  g.fillStyle = "#2a274b";
  g.beginPath();
  g.moveTo(0, 164);
  g.lineTo(85, 201);
  g.lineTo(48, 210);
  g.lineTo(189, 256);
  g.lineTo(256, 201);
  g.lineTo(256, 256);
  g.lineTo(0, 256);
  g.fill();
  g.strokeStyle = pale;
  g.lineWidth = 9;
  g.strokeRect(0, 0, 256, 256);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function lens(photo: T.Group, map: T.Texture) {
  const loupe = new T.Group();
  photo.add(loupe);
  const center = new T.Vector2();
  const glass = new T.ShaderMaterial({
    uniforms: { center: { value: center }, photo: { value: map } },
    vertexShader: `varying vec2 p;
    void main(){p=position.xy/.285;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform vec2 center;uniform sampler2D photo;
    void main(){
      float r=dot(p,p);
      vec3 color=texture2D(photo,center+p*(.152+.048*r)).rgb;
      float spot=exp(-12.*abs(p.x*.9+p.y*.46+.37));
      color+=vec3(.69,.75,.98)*(.27*spot+.42*pow(r,7.));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`,
  });
  loupe.add(new T.Mesh(new T.CircleGeometry(0.285, 80), glass));
  for (const [radius, thickness, color] of [
    [0.301, 0.024, "#32284c"],
    [0.302, 0.015, pale],
    [0.293, 0.004, gold],
  ] as const) {
    const ring = new T.Mesh(
      new T.TorusGeometry(radius, thickness, 10, 90),
      new T.MeshBasicMaterial({ color }),
    );
    ring.position.z = radius === 0.301 ? 0 : 0.016;
    loupe.add(ring);
  }
  const grip = new T.Mesh(
    new T.CylinderGeometry(0.032, 0.024, 0.37, 16),
    new T.MeshBasicMaterial({ color: "#cec1ef" }),
  );
  grip.position.set(0.35, -0.35, 0.007);
  grip.rotation.z = 0.785;
  loupe.add(grip);
  return (time: number, weight: number) => {
    const x = 0.14 + 0.095 * Math.sin(0.77 * time),
      y = 0.075 + 0.104 * Math.cos(0.82 * time);
    center.set(x + 0.5, y + 0.5);
    loupe.position.set(x, y, 0.056);
    loupe.visible = weight > 0.001;
    loupe.scale.setScalar(weight);
  };
}

export const defameStory: Story = ({ root, tint }) => {
  const prints = [0, 1, 2].map(print);
  function card(i: number) {
    const sheet = new T.Group();
    const material = new T.MeshBasicMaterial({ map: prints[i], side: T.DoubleSide });
    sheet.add(new T.Mesh(new T.PlaneGeometry(1, 1), material));
    root.add(sheet);
    return sheet;
  }
  const claim = card(0),
    match = card(0),
    others = [card(1), card(2)];
  const inspect = lens(claim, prints[0]);
  const page = new T.Group();
  root.add(page);
  const sheet = pane(195, 235, "#55456e", 0.94);
  page.add(
    sheet,
    new T.LineSegments(new T.EdgesGeometry(sheet.geometry), new T.LineBasicMaterial({ color: pale })),
  );
  for (const [i, w] of [85, 125, 155, 132, 147, 98].entries()) {
    const bar = pane(w, i === 0 ? 8 : 4, i === 0 ? gold : pale, 0.78);
    bar.renderOrder = 2;
    bar.position.set(-75 + w / 2, i === 0 ? 88 : 77 - i * 16, 1);
    page.add(bar);
  }
  const ruled = pane(148, 35, gold, 0.19);
  ruled.renderOrder = 2;
  ruled.position.set(0, -69, 1);
  page.add(ruled);
  const trails = [-1, 1].map((sign) => {
    const start: Point = [-134, sign * 34, -23];
    const end: Point = [143, -sign * 39, -24];
    const pts: Point[] = [start, [-76, sign * 67, -48], [54, sign * 87, -37], end];
    const arc = path(pts, sign === 1 ? tint : gold, 0.8, 1.2);
    const dot = bead(gold, 3.8);
    root.add(arc, dot);
    const spline = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    return (time: number, visibility: number) => {
      arc.material.opacity = visibility * 0.76;
      dot.visible = visibility > 0.02;
      dot.scale.setScalar(visibility);
      spline.getPointAt((time * 0.22 + 0.5 + 0.19 * sign) % 1, dot.position);
    };
  });

  const text: [number, string, number, number, string][] = [
    [1, "“Taken this morning”", 0, -123, gold],
    [2, "Claim", -171, -111, pale],
    [2, "Search results", 118, -131, tint],
    [3, "Published in 2022", 145, -122, gold],
    [3, "Posted today", -145, -122, pale],
    [4, "Earlier source", -141, -122, tint],
    [4, "Wrong date", 136, -69, gold],
  ];
  const captions = text.map(([, value, x, y, color]) => {
    const tag = label(value, color, 20);
    tag.position.set(x, y, 19);
    root.add(tag);
    return tag;
  });

  return (t, time) => {
    const j = Math.min(3, Math.floor(t));
    const f = T.MathUtils.smoothstep(t - j, 0, 1);
    const value = (...a: number[]) => T.MathUtils.lerp(a[j], a[j + 1], f);
    const place = (card: T.Group, x: number, y: number, z: number, size: number, angle: number) => {
      card.visible = size > 0.001;
      card.scale.setScalar(size);
      card.position.set(x, y + 2 * Math.sin(0.6 * time + x), z);
      card.rotation.set(-0.065, -angle * 2 + 0.035 * Math.sin(time * 0.47), angle);
    };
    place(
      claim,
      value(-71, 0, -170, -145, -176),
      value(2, 16, 13, 0, 37),
      value(0, 0, 0, 0, -46),
      value(244, 224, 171, 187, 94),
      value(0.093, 0.02, 0.079, 0.04, 0.119),
    );
    inspect(time, value(1, 1, 0.66, 0, 0));
    place(
      match,
      value(186, 181, 129, 145, -121),
      value(6, 23, -22, 0, -13),
      value(18, -45, 24, 0, 22),
      value(131, 0, 160, 187, 158),
      value(-0.12, -0.12, -0.084, -0.04, 0.056),
    );
    others.forEach((card, i) => {
      place(
        card,
        value(101 + 40 * i, 180, 25 + 50 * i, 103, 114),
        value(42 - 12 * i, 20, 41 - 27 * i, 0, 0),
        -78 + i * 49,
        value(139, 0, 143, 0, 0),
        0.06 - 0.06 * i,
      );
    });
    trails.forEach((draw) => draw(time, value(1, 0, 0.68, 1, 0.86)));
    page.position.set(136, 0, 0);
    page.rotation.set(-0.04, -0.2, -0.045);
    page.scale.setScalar(value(0, 0, 0, 0, 1));
    page.visible = t > 3;
    captions.forEach((tag, i) => {
      tag.material.opacity = 1 - T.MathUtils.smoothstep(Math.abs(text[i][0] - t), 0.05, 0.48);
      tag.visible = tag.material.opacity > 0.01;
    });
  };
};
