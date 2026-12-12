import * as T from "three";
import { label, type Story } from "../shared/story-tools";

const violet = "#f3c4ff";
const white = "#ecfffe";
// The schematic signature in overview-plw-art.tsx, shared by the chat and
// the readout. An illustrative cross section, not experimental image data.
const bits = [1, 0, 1, 1, 0, 0, 1, 0];

// The same sheet starts as the visible wake between the conversation and
// print. It opens up to reveal a second, violet signal and resolves into a
// cross section in the recipient's view.
function carrier(root: T.Group) {
  const uniforms = { clock: { value: 0 }, peel: { value: 0 }, read: { value: 0 }, bits: { value: bits } };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms,
    vertexShader: `
    varying vec2 uv0;
    varying float h;
    uniform float clock, peel, read;
    uniform float bits[8];
    void main() {
      uv0=uv;
      float u=uv.x;
      float v=uv.y-.5;
      float s=clock*1.25;
      float envelope=sin(3.14159265*u);
      float tide=sin(7.*u+v*1.6-s)*.30+sin(11.*u+v*3.-s*.4)*.17;
      float wave=tide+sin(15.*u-v*6.+s*.4)*.1;
      float signature=bits[int(clamp(floor(8.*u),0.,7.))];
      float centre=fract(8.*u)-.5;
      float height=exp(-19.*centre*centre)*(.16+.48*signature);
      h=mix(wave*envelope,(height-.15)*(.86+.14*cos(v*5.)),read);
      vec3 p=vec3(u-.5,h+v*(.34+.42*peel),-v+.14*envelope);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    varying vec2 uv0;
    varying float h;
    uniform float clock, peel, read;
    float ink(float c,float width){
      return 1.-smoothstep(width-.46,width+.46,abs(fract(c+.5)-.5)/max(fwidth(c),.00001));
    }
    void main(){
      float trace=ink(uv0.y*19.,.72);
      float crossline=ink(uv0.x*27.,.44);
      float edge=ink(uv0.y,1.52);
      float shore=smoothstep(.02,.85,uv0.y+uv0.x*.42);
      float glint=exp(-31.*abs(uv0.x-.5-.51*sin(clock*.87-1.1)));
      vec3 blue=mix(vec3(.019,.12,.19),vec3(.16,.71,.83),shore+h*.28);
      vec3 plum=mix(vec3(.16,.06,.36),vec3(.89,.46,1.),shore+h*.2);
      vec3 color=mix(blue,plum,peel*smoothstep(-.2,.7,uv0.x+.25*read));
      color+=vec3(.8,.96,1.)*(.44*trace+.14*crossline+.39*glint+.66*edge);
      gl_FragColor=vec4(color,.15+.19*shore+.37*trace+.12*crossline+.14*glint+.42*edge);
      #include <colorspace_fragment>
    }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1, 192, 42), material);
  mesh.frustumCulled = false;
  root.add(mesh);
  return (time: number, peel: number, read: number, appear: number) => {
    mesh.visible = appear > 0.001;
    if (!mesh.visible) return;
    uniforms.clock.value = time;
    uniforms.peel.value = peel;
    uniforms.read.value = read;
    mesh.position.set(-7 + 88 * peel + 25 * read, 1 + 12 * peel + 21 * read, 0);
    mesh.scale.set(262 + 19 * peel - 41 * read, 129 + 7 * peel - 31 * read, 97 + 19 * peel);
    mesh.scale.multiplyScalar(appear);
    mesh.rotation.set(
      0.31 + 0.21 * peel - 0.2 * read,
      -0.35 + 0.7 * peel - 0.35 * read,
      -0.13 + 0.28 * peel - 0.15 * read,
    );
  };
}

export const plwStory: Story = ({ root, prints, host, tint }) => {
  const [image] = prints;
  const wave = carrier(root);
  const chat = handset(host);
  // Raise the eight peaks in the same order as the readout.
  const bars = bits.map((bit, i) => {
    const h = bit ? 48 : 18;
    const block = new T.Mesh(
      new T.BoxGeometry(15, h, 11),
      new T.MeshBasicMaterial({ color: bit ? violet : "#897da7", transparent: true, depthWrite: false }),
    );
    const edge = new T.LineSegments(
      new T.EdgesGeometry(block.geometry),
      new T.LineBasicMaterial({ color: white, transparent: true, depthWrite: false }),
    );
    block.add(edge);
    block.rotation.set(0.22, -0.32, 0);
    block.position.set(1 + i * 30, h / 2 - 97, 0);
    root.add(block);
    return { block, edge };
  });
  const captions: [string, string, number, number][] = [
    ["Public post", tint, 152, 119],
    ["Visible image", tint, -144, -128],
    ["Hidden signal", violet, 125, -128],
    ["Shared image", tint, -157, -118],
    ["Burnout", violet, 111, -128],
  ];
  const tags = captions.map(([text, color, x, y]) => {
    const tag = label(text, color, 19);
    tag.position.set(x, y, 45);
    root.add(tag);
    return tag;
  });

  return (t, time) => {
    const peel = ease(t, 2, 3),
      read = ease(t, 3, 4);
    const show = chat(t, time, peel);
    const plate = Math.max(show, peel);
    wave(time, peel, read, plate);
    bars.forEach(({ block, edge }, i) => {
      const reveal = ease(read, i * 0.052, 0.54 + i * 0.052);
      block.visible = reveal > 0.01;
      block.scale.y = reveal;
      block.material.opacity = reveal * (0.86 + 0.14 * Math.sin(time * 1.8 - i * 0.8));
      edge.material.opacity = 0.6 * reveal;
    });
    image.visible = plate > 0.001;
    image.position.set(157 - 295 * peel - 13 * read, 1, 12 - 40 * peel);
    image.rotation.set(-0.075, -0.29 + 0.79 * peel - 0.24 * read, -0.08 + 0.19 * peel);
    image.scale.setScalar(198 + 9 * peel - 25 * read);
    const u = image.material.uniforms;
    u.opacity.value = plate;
    u.phase.value = ((time * 0.16) % 2.6) - 0.45;
    u.scan.value = read;
    u.time.value = time;
    const visibility = [show * (1 - peel), peel - read, peel - read, read, read];
    tags.forEach((tag, i) => {
      tag.material.opacity = ease(visibility[i], 0.42, 0.96);
      tag.visible = tag.material.opacity > 0.01;
    });
  };
};

const ease = T.MathUtils.smoothstep;
const clamp = T.MathUtils.clamp;
const lerp = T.MathUtils.lerp;

// Keep the phone on the same clock as the WebGL scene. A seek through the
// chapters advances the exchange, so fast readers can jump straight to sharing.
function handset(host: HTMLElement) {
  function pick(selector: string) {
    return host.querySelector<HTMLElement>(".plw-replay " + selector)!;
  }
  const phone = pick(".plw-device"),
    feed = pick(".plw-scroll"),
    list = pick(".plw-turns");
  const input = pick(".plw-draft"),
    publish = pick(".plw-publish"),
    status = pick(".plw-publish span");
  const flight = pick(".plw-flight");
  const rows = Array.from(list.children) as HTMLElement[];
  const messages = rows.map((row) => row.textContent ?? "");
  const times = [0.05, 2.4, 4.7, 7.15, 9.1, 11.65];
  const sent = [1.93, 4.12, 6.83, 8.65, 10.96, 12.31];
  // One continuous exchange. Hold the published frame until the reader
  // returns to Why. The opening and still views keep the disclosure on screen.
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const shell = host.closest<HTMLElement>("[data-motion]");
  const opening = 4.45,
    finished = 14.35;
  let clock = 2.42,
    last = 0,
    chapter = 0;
  let from = clock,
    seek = 0;
  return (t: number, time: number, peel: number) => {
    const current = Math.min(2, Math.round(t));
    const delta = Math.min(0.06, Math.max(time - last, 0));
    const paused = !time || still.matches || shell?.dataset.motion === "paused";
    last = time;
    const changed = chapter !== current;
    if (changed) {
      // Seek gently through intervening turns, even after a direct chapter click.
      from = clock;
      seek = time;
      chapter = current;
    }
    const progress = ease(time - seek, 0, 0.86);
    if (paused) {
      if (changed || still.matches || !time) {
        clock = current === 2 ? finished : opening;
        from = clock;
      }
    } else if (current < 2 && from > opening && progress < 1) {
      clock = lerp(from, opening, progress);
    } else if (current === 0) {
      clock = Math.min(opening, clock + delta);
    } else if (current === 2 && from < 11.6 && progress < 1) {
      clock = lerp(from, 11.6, progress);
    } else {
      clock = Math.min(finished, clock + delta);
    }
    const cover = 1 - ease(t, 0, 0.92);
    const sharing = ease(clock, 12.95, 14.1);
    const place = Math.max(cover, ease(clock, 11.52, 12.85));
    phone.style.left = 50 - 24 * place - 55 * peel + "%";
    phone.style.transform =
      "translate(-50%,-50%) rotateY(" + place * 11 + "deg) rotateZ(" + -1.9 * place + "deg)";
    phone.style.opacity = String(1 - ease(peel, 0, 0.56));
    if (peel >= 0.99) {
      flight.style.opacity = "0";
      return 1;
    }
    let draft = "",
      offset = 0;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i],
        text = messages[i];
      const typing = clamp((clock - times[i]) / (sent[i] - times[i]), 0, 1);
      const isUser = i % 2 === 0;
      const start = isUser ? sent[i] : times[i];
      const entrance = ease(clock, start, start + 0.38);
      if (isUser && typing > 0 && typing < 1) draft = text.slice(0, Math.ceil(text.length * typing));
      if (!isUser && i !== 5) {
        const pct = 100 * (1 - typing);
        row.style.clipPath = "inset(0 0 " + pct + "% 0)";
      }
      row.style.opacity = String(entrance);
      row.style.transform = "translateY(" + (1 - entrance) * 9 + "px)";
      // The hidden turns keep their true layout heights, including wrapping.
      const bottom = row.offsetTop + row.offsetHeight + 12;
      offset = lerp(offset, Math.max(0, bottom - feed.clientHeight), ease(clock, start - 0.12, start + 0.59));
    }
    if (input.textContent !== draft) {
      input.textContent = draft;
      input.scrollLeft = input.scrollWidth;
    }
    list.style.transform = "translateY(" + -offset + "px)";
    const tap = ease(clock, 12.67, 12.94) - ease(clock, 12.94, 13.19);
    publish.style.opacity = String(ease(clock, 12, 12.45));
    publish.style.transform = "scale(" + (1 - 0.07 * tap) + ")";
    const state = clock > 13.98 ? "Published" : "Publish image";
    if (status.textContent !== state) status.textContent = state;
    const visible = 1 - cover;
    flight.style.opacity = String(visible * ease(sharing, 0, 0.14) * (1 - ease(sharing, 0.69, 1)));
    flight.style.left = 26 + 49 * sharing + "%";
    flight.style.top = 52 - 12 * Math.sin(sharing * Math.PI) + "%";
    flight.style.transform = "translate(-50%,-50%) rotate(" + sharing * 4 + "deg)";
    return Math.max(cover, ease(sharing, 0.6, 1));
  };
}
