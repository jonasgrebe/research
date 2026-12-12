import * as T from "three";

// An open-weight text-to-image pipeline. The separate filter can slide
// away from the output without changing the model or the flow inside it.
function plate(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const sheet = document.createElement("canvas");
  sheet.width = w * 4;
  sheet.height = h * 4;
  const c = sheet.getContext("2d")!;
  c.scale(4, 4);
  paint(c);
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.016, depthWrite: false }),
  );
}

function title(value: string, width: number, color = "#d8eaff") {
  return plate(width, 36, (c) => {
    c.font = "550 19px system-ui";
    c.textAlign = "center";
    c.fillStyle = color;
    c.fillText(value, width / 2, 24);
  });
}

function panel(c: CanvasRenderingContext2D, w: number, h: number, edge: string, top: string, bottom: string) {
  const glass = c.createLinearGradient(0, 0, w, h);
  glass.addColorStop(0, top);
  glass.addColorStop(1, bottom);
  c.fillStyle = glass;
  c.strokeStyle = edge;
  c.lineWidth = 1.8;
  c.beginPath();
  c.roundRect(2, 2, w - 4, h - 4, 6);
  c.fill();
  c.stroke();
}

function signal(parent: T.Group, nodes: number[][], color: number, r = 0.86) {
  const path = new T.CatmullRomCurve3(nodes.map(([x, y, z]) => new T.Vector3(x, y, z)));
  const line = new T.Mesh(
    new T.TubeGeometry(path, 48, r, 5, false),
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.66, depthWrite: false }),
  );
  const bead = new T.Mesh(new T.SphereGeometry(r * 2.15, 10, 8), new T.MeshBasicMaterial({ color }));
  parent.add(line, bead);
  return (t: number) => {
    path.getPoint(t % 1, bead.position);
  };
}

export function generationDiagram() {
  const group = new T.Group();
  const prompt = plate(145, 60, (c) => {
    panel(c, 145, 60, "#bee0ff", "#3a6593", "#213357");
    c.fillStyle = "#f1f9ff";
    c.font = "italic 42px Georgia";
    c.fillText("“", 8, 41);
    c.fillText("”", 108, 43);
    c.fillStyle = "#acd8ff";
    c.fillRect(33, 21, 66, 4);
    c.fillRect(33, 33, 23, 4);
    c.fillStyle = "#ffa38d";
    c.fillRect(62, 33, 37, 4);
  });
  const noise = plate(95, 95, (c) => {
    panel(c, 95, 95, "#b6d8ff", "#94b4d7", "#516583");
    for (let i = 0; i < 43 * 43; i++) {
      const sample = Math.sin(i * 12.971) * 43758.54;
      const n = 2 * (sample - Math.floor(sample)) - 1;
      c.fillStyle = "hsl(213 27% " + (51 + n * 45) + "%)";
      c.fillRect(4.5 + (i % 43) * 2, 4.5 + Math.floor(i / 43) * 2, 2.1, 2.1);
    }
  });
  const textLabel = title("Text prompt", 156),
    noiseLabel = title("Noise", 114);
  prompt.position.set(-222, 93, 0);
  textLabel.position.set(-222, 42, 0);
  noise.position.set(-222, -49, 0);
  noiseLabel.position.set(-222, -115, 0);
  prompt.rotation.y = noise.rotation.y = 0.22;
  group.add(prompt, noise, textLabel, noiseLabel);

  const engine = new T.Group();
  const modelLabel = title("Flow model", 174);
  modelLabel.position.set(-9, -115, 0);
  group.add(engine, modelLabel);
  const gate = plate(142, 152, (c) => {
    panel(c, 142, 152, "#abdaf9", "#78bff850", "#3d73b220");
    c.fillStyle = "#d6ecff7a";
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < 7; col++) {
        c.beginPath();
        c.arc(17 + col * 18, 13 + row * 18, 1.35, 0, Math.PI * 2);
        c.fill();
      }
  });
  for (let i = 0; i < 4; i++) {
    const layer = i === 0 ? gate : gate.clone();
    layer.rotation.y = -Math.PI / 2;
    layer.position.x = (i - 1.5) * 43;
    engine.add(layer);
  }
  engine.position.set(-8, 7, 0);
  const traces = [
    signal(
      group,
      [
        [-151, 92, 0],
        [-116, 89, 0],
        [-96, 55, 0],
        [-55, 36, -6],
      ],
      0xb5e7ff,
      1.6,
    ),
    signal(
      group,
      [
        [-179, -50, 0],
        [-133, -46, 0],
        [-102, -21, 0],
        [-59, -8, 3],
      ],
      0x93caff,
      1.5,
    ),
  ];
  for (let i = 0; i < 11; i++) {
    const y = (i - 5) * 10;
    const z = 42 * Math.sin(i * 2.32);
    traces.push(
      signal(
        engine,
        [
          [-70, y, z],
          [-21, y * 0.86 + 9 * Math.sin(i), z * 0.7],
          [24, y * 0.46 + 2, z * 0.27],
          [67, y * 0.32, z * 0.16],
        ],
        i % 3 === 0 ? 0xffb49e : 0xa9d9ff,
        1.05,
      ),
    );
  }
  traces.push(
    signal(
      group,
      [
        [54, 9, -10],
        [90, 8, -4],
        [114, 5, -4],
        [161, 0, 0],
      ],
      0xff977e,
      1.8,
    ),
  );

  // A deliberately abstract warning mosaic stands in for harmful imagery.
  const output = plate(161, 161, (c) => {
    panel(c, 161, 161, "#ffc5b0", "#bc614e", "#411e3c");
    for (let y = 0; y < 10; y++)
      for (let x = 0; x < 10; x++) {
        const n = Math.sin(y * 12.6 + x * 18.7 + Math.sin(y * x * 14.23));
        c.fillStyle = "hsl(" + (9 + 9 * n) + " 55% " + (39 + n * 10) + "%)";
        c.fillRect(5.5 + x * 15, 5.5 + y * 15, 15, 15);
      }
    const warn = new Path2D("M75 41Q80 33 85 41L124 110Q127 118 118 118H42Q33 118 37 110Z");
    c.fillStyle = "#452431ee";
    c.strokeStyle = "#ffe2c9";
    c.lineWidth = 3.5;
    c.fill(warn);
    c.stroke(warn);
    c.lineCap = "round";
    c.lineWidth = 6;
    c.stroke(new Path2D("M80 66V87M80 101v1"));
  });
  output.position.set(193, -10, 0);
  output.rotation.y = -0.23;
  const resultLabel = title("Harmful output", 177, "#ffb8a6");
  resultLabel.position.set(193, -115, 0);
  const filter = plate(170, 170, (c) => {
    panel(c, 170, 170, "#c0f1ff", "#88d3ffbf", "#24466bd9");
    c.fillStyle = "#ceeaff32";
    c.fill(new Path2D("M55 3H95L32 167H3V146ZM108 3H118L55 167H45Z"));
    c.strokeStyle = "#daf9ff";
    c.fillStyle = "#284774";
    c.lineWidth = 3;
    const shield = new Path2D("M85 35Q100 45 125 48V80Q125 112 85 136Q45 112 45 80V48Q69 45 85 35Z");
    c.fill(shield);
    c.stroke(shield);
    c.lineJoin = "round";
    c.lineWidth = 5;
    c.stroke(new Path2D("M65 82L80 96L106 65"));
  });
  filter.renderOrder = 3;
  group.add(output, resultLabel, filter);
  return {
    group,
    update(
      aspect: number,
      x: number,
      y: number,
      time: number,
      fraction: number,
      orbit: number,
      tilt: number,
    ) {
      const offset = 0.5 + 0.5 * Math.cos(time * 0.86);
      const open = T.MathUtils.smoothstep(offset, 0, 0.7);
      filter.position.set(190 + 12 * open, -10 + 120 * open, 8 + 24 * open);
      filter.rotation.set(0.03, -0.23 + 0.46 * open, -0.16 * open);
      filter.scale.setScalar(1 - 0.43 * open);
      filter.material.opacity = 1 - 0.56 * open;
      engine.rotation.set(0.18 + tilt * 0.3, 0.47 + Math.sin(0.61 * time) * 0.09 + x * 0.15, 0.03);
      group.rotation.set(0.04 * y + tilt * 0.14, 0.12 * x + 0.12 * Math.sin(orbit * 2), fraction * 0.085);
      group.scale.setScalar(Math.min(aspect * 0.00855, 0.0135));
      traces.forEach((move, i) => move(time * 0.48 + 0.23 * i));
    },
  };
}
