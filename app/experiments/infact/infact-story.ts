import * as T from "three";
import { bead, label, path, type Story } from "../shared/story-tools";

const cream = "#fff1cd",
  gold = "#e6c27e",
  brass = "#987442";
const ease = T.MathUtils.smoothstep;
const turn = Math.PI * 2;
type Point = [number, number, number];

function note(parent: T.Group, value: string, color: string, size: number, x: number, y: number, z = 3) {
  const words = label(value, color, size);
  words.position.set(x, y, z);
  parent.add(words);
  return words;
}

// A fictional timetable lets the reader test the same words against two days.
// The second hour hand records the time claimed, even as the verdict arrives.
function dial(root: T.Group) {
  const clock = new T.Group();
  root.add(clock);
  function circle(r: number, thickness: number, color: string, z: number) {
    const material = new T.MeshBasicMaterial({ color, transparent: true });
    const rim = new T.Mesh(new T.TorusGeometry(r, thickness, 9, 128), material);
    rim.position.z = z;
    clock.add(rim);
  }
  circle(103, 2, brass, -7);
  circle(104, 1, cream, 1);
  circle(98, 0.7, gold, 2);
  circle(70, 0.5, brass, 2);
  const face = new T.Mesh(
    new T.CircleGeometry(103, 96),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock: { value: 0 } },
      vertexShader: `varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v; uniform float clock;
    void main(){
      float r=length(v);
      float a=atan(v.x,v.y)/6.2831853;
      float m=abs(fract(a*60.+.5)-.5);
      float h=abs(fract(a*12.+.5)-.5);
      float ticks=max((1.-smoothstep(.015,.05,h))*step(.38,r),(1.-smoothstep(.047,.14,m))*step(.438,r));
      float shine=pow(abs(cos(a*6.28+.32*sin(clock*.69)+.91)),10.);
      float rings=.5+.5*cos(r*476.);
      vec3 ink=vec3(.092,.055,.022)*(.58+.37*cos(a*6.28+.5)+.58*r);
      ink+=vec3(.17,.115,.049)*(.23+.77*shine)*(.56+.44*rings)*smoothstep(.10,.51,r);
      ink+=vec3(.99,.78,.42)*ticks*step(r,.461);
      gl_FragColor=vec4(ink,.98);
      #include <colorspace_fragment>
    }`,
    }),
  );
  face.renderOrder = 1;
  clock.add(face);
  const hand = (length: number, color: string, z: number) => {
    const needle = path(
      [
        [0, -12, z],
        [0, length * 0.38, z],
        [0, length, z],
      ],
      color,
      1,
      2.1,
    );
    needle.renderOrder = 4;
    clock.add(needle);
    return needle;
  };
  const hour = hand(59, cream, 5),
    ghost = hand(59, brass, 4);
  const minute = hand(82, gold, 7);
  ghost.rotation.z = Math.PI / 2;
  const hub = bead(cream, 5);
  hub.position.z = 10;
  hub.renderOrder = 5;
  clock.add(hub);
  const arc = new T.Mesh(
    new T.RingGeometry(73, 96, 40, 1, (Math.PI * 5) / 6, Math.PI / 6),
    new T.MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.38, depthWrite: false }),
  );
  arc.position.z = 1;
  arc.renderOrder = 3;
  clock.add(arc);
  const seconds = path(
    [
      [0, -16, 8],
      [0, 30, 8],
      [0, 92, 8],
    ],
    "#f9a364",
    0.96,
    0.81,
  );
  seconds.renderOrder = 4;
  clock.add(seconds);
  const marker = bead(cream, 2.9);
  marker.renderOrder = 5;
  clock.add(marker);
  return (time: number, answer: number) => {
    hour.rotation.z = Math.PI / 2 - (answer * Math.PI) / 6;
    minute.rotation.z = -turn * answer;
    ghost.material.opacity = answer * 0.65;
    arc.material.opacity = answer * 0.4;
    face.material.uniforms.clock.value = time;
    const theta = (-time * turn) / 60 - 0.75;
    seconds.rotation.z = theta - Math.PI / 2;
    marker.position.set(99 * Math.cos(theta), 99 * Math.sin(theta), 4);
    clock.rotation.set(0.16 + 0.05 * Math.sin(0.53 * time), -0.22 + 0.09 * Math.sin(0.65 * time), 0);
    return clock;
  };
}

// Ten physical index slips. The fan unfolds into two rows, then only
// the two relevant extracts come to the front of the archive.
function slip(index: number) {
  const card = new T.Group();
  const g = new T.BoxGeometry(86, 91, 3);
  const sheet = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ color: index % 2 ? "#473b29" : "#54442c", transparent: true }),
  );
  const edging = new T.LineSegments(
    new T.EdgesGeometry(g),
    new T.LineBasicMaterial({ color: gold, transparent: true, opacity: 0.75 }),
  );
  sheet.add(edging);
  card.add(sheet);
  const excerpt = new T.Group();
  card.add(excerpt);
  for (let n = 0; n < 5; n++) {
    const width = 39 + ((index * 17 + n * 13) % 31);
    const y = 17 - 10 * n;
    excerpt.add(
      path(
        [
          [-33, y, 2],
          [-33 + width / 2, y, 2],
          [-33 + width, y, 2],
        ],
        n === 2 ? cream : gold,
        n === 2 ? 0.94 : 0.44,
        n === 2 ? 1.8 : 0.69,
      ),
    );
  }
  const flag = path(
    [
      [-32, 32, 2],
      [-21, 32, 2],
      [-8, 32, 2],
    ],
    cream,
    0.8,
    1.2,
  );
  excerpt.add(flag);
  const question = note(
    card,
    ["When?", "Route?", "Where?", "Date?", "Who?", "Which?", "Hours?", "Day?", "Source?", "Last?"][index],
    cream,
    16,
    0,
    9,
  );
  const order = note(card, String(index + 1).padStart(2, "0"), gold, 13, 0, -20);
  // Section numbers sit on the stock itself, without a second dark capsule.
  const texture = order.material.map!;
  const ctx = texture.image.getContext("2d")!;
  ctx.clearRect(0, 0, texture.image.width, texture.image.height);
  ctx.fillText(String(index + 1).padStart(2, "0"), texture.image.width / 2, 42);
  texture.needsUpdate = true;
  return { card, excerpt, question, order };
}

export const infactStory: Story = ({ root }) => {
  const clock = dial(root);
  const slips = Array.from({ length: 10 }, (_, i) => {
    const piece = slip(i);
    root.add(piece.card);
    return piece;
  });
  const sceneNotes = new T.Group();
  root.add(sceneNotes);
  const quote = note(sceneNotes, "“Last train at 9 tonight”", cream, 21, 104, 57);
  const date = note(sceneNotes, "Posted on Monday", gold, 18, 104, -43);
  const timeTag = note(sceneNotes, "21:00", cream, 19, -155, -120);
  const verdict = note(sceneNotes, "Refuted", gold, 25, 109, 66);
  const comparison = note(sceneNotes, "Claim   21:00", cream, 18, 110, 3);
  const timetable = note(sceneNotes, "Monday   22:00", gold, 18, 110, -49);
  const excerpts = [
    note(sceneNotes, "Monday", cream, 19, -130, 113),
    note(sceneNotes, "Sunday", cream, 19, 130, 113),
    note(sceneNotes, "22:00", cream, 20, -130, -62, 68),
    note(sceneNotes, "21:00", gold, 20, 130, -62, 68),
  ];
  const rails = [-1, 1].map((sign) => {
    const route: Point[] = [
      [-45, 0, 0],
      [1, sign * 4, 5],
      [61, sign * 5, 13],
      [140, sign * 5, 13],
      [233, sign * 5, 4],
    ];
    const strand = path(route, gold, 0.64, 0.65);
    const point = bead(cream, 2.7);
    root.add(strand, point);
    return { curve: new T.CatmullRomCurve3(route.map((p) => new T.Vector3(...p))), strand, point };
  });
  return (t, time) => {
    const why = ease(t, 0, 1),
      ask = ease(t, 1, 2),
      search = ease(t, 2, 3),
      finish = ease(t, 3, 4);
    const zoom = 1 - ask + finish;
    const mechanism = clock(time, finish);
    mechanism.visible = zoom > 0.01;
    mechanism.scale.setScalar(zoom * (1.13 - 0.19 * why));
    mechanism.position.set(-155 * why, 4, 36 - 11 * why);
    for (const text of [quote, date, timeTag]) text.material.opacity = ease(why - ask, 0.48, 0.9);
    for (const text of [verdict, comparison, timetable]) text.material.opacity = ease(finish, 0.36, 0.83);
    for (const text of excerpts) text.material.opacity = ease(search - finish, 0.77, 0.94);
    rails.forEach(({ curve, strand, point }, i) => {
      const strength = why - ask + finish;
      strand.visible = point.visible = strength > 0.02;
      strand.position.y = finish * 35;
      strand.material.opacity = 0.7 * strength;
      const u = (time * 0.22 + i * 0.45 + 0.17) % 1;
      curve.getPoint(u, point.position).add(strand.position);
      point.scale.setScalar(strength * ease(Math.min(u, 1 - u), 0.01, 0.12));
    });
    slips.forEach(({ card, question, order, excerpt }, i) => {
      const phase = (i % 5) - 2,
        column = i < 5 ? -1 : 1;
      const focal = phase === 0;
      const orbit = phase * 0.55 + 0.07 * Math.sin(0.62 * time);
      const cover = 1 - why;
      const fan = why - ask;
      const grid = ask - search;
      const proof = search - finish;
      const archive = focal ? 1 : 0.62;
      card.position.set(
        column * (34 + 159 * Math.cos(orbit)) * cover +
          fan * (97 + phase * 38) +
          grid * phase * 104 +
          proof * (column * 130 + phase * 23),
        Math.sin(orbit) * 119 * cover +
          fan * (-104 + column * 6) -
          grid * column * 56 +
          proof * (focal ? -8 : 10 - Math.abs(phase) * 5),
        (-53 + Math.cos(orbit) * 29) * cover -
          41 * fan -
          grid * phase * 4 +
          proof * (focal ? 38 : -29 - Math.abs(phase) * 8),
      );
      card.rotation.set(
        0.2 * cover + 0.08 * grid,
        0.47 * column * cover - 0.3 * fan + phase * 0.06 * grid - column * 0.24 * proof,
        column * orbit * 0.67 * cover +
          phase * 0.12 * fan -
          0.028 * grid +
          column * (0.05 + phase * 0.14) * proof,
      );
      const size = cover * 0.87 + fan * 0.51 + grid + proof * archive * 1.95;
      card.visible = size > 0.01;
      card.scale.setScalar(size);
      excerpt.visible = grid < 0.52;
      question.material.opacity = order.material.opacity = ease(grid, 0.5, 0.9);
      card.position.y += Math.sin(time * 0.88 + i * 0.73) * 2.1;
    });
  };
};
