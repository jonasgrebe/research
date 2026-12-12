import * as THREE from "three";
import { label } from "../shared/story-tools";
import { makeTerrain, gallery } from "./veto-terrain";
import type { JourneyScene } from "../shared/journey-types";

// The four textures are separations of the existing vector plate. Build them
// once at the same resolution, independent of the SVG's current animation time.
async function printTexture(art: SVGSVGElement, layer: "reference" | "copy" | "alternate" | "film") {
  const film = layer === "film";
  const selector = film
    ? ".ax-veto-film"
    : `[data-veto-print="${layer === "reference" ? "reference" : "edit"}"]`;
  const content = art.querySelector(selector)!.cloneNode(true) as SVGGElement;
  content.removeAttribute("transform");
  content.querySelector(".ax-veto-selection")?.remove();
  if (layer === "copy") content.querySelector(".ax-veto-alternate")?.remove();
  if (layer === "alternate") content.querySelector(".ax-veto-copy")?.remove();
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", film ? "-6 -6 218 218" : "0 0 204 204");
  svg.setAttribute("width", "1024");
  svg.setAttribute("height", "1024");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("stroke-linecap", "round");
  svg.append(art.querySelector(".ax-veto-art > defs")!.cloneNode(true), content);
  const image = new Image();
  image.src =
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await image.decode();
  const texture = new THREE.Texture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

const vertex = `
  varying vec2 vUV;
  void main() {
    vUV = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

function print(texture: THREE.Texture, edited = texture, film = false) {
  const uniforms = {
    picture: { value: texture },
    edit: { value: edited },
    reveal: { value: 0 },
    light: { value: 0 },
    opacity: { value: 1 },
    glass: { value: film },
    // The street print translates the portrait by (16, 23) and scales by .92.
    frame: {
      value:
        texture === edited
          ? new THREE.Vector4(0.49, 0.56, 0.27, 0.325)
          : new THREE.Vector4(0.529, 0.482, 0.248, 0.299),
    },
    focus: { value: 0 },
  };
  const shader = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    transparent: film,
    depthWrite: !film,
    fragmentShader: `
      varying vec2 vUV;
      uniform sampler2D picture, edit;
      uniform float light, reveal, opacity;
      uniform bool glass;
      uniform vec4 frame;
      uniform float focus;
      void main() {
        vec2 uv = vUV;
        float scan = smoothstep(0., .18, reveal*1.25 - uv.x - .06*(1.-uv.y));
        vec4 paper = mix(texture2D(picture, uv), texture2D(edit, uv), scan);
        float line = uv.x - .42*uv.y - light;
        float gloss = exp(-12.*line*line)*.08 + exp(-99.*line*line)*.24 + exp(-2600.*line*line)*.18;
        if (glass) {
          if (uv.x+uv.y>1.88 || min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)) < .007) discard;
          paper.rgb += vec3(.55,1.,.75) * (gloss + .035);
          paper.a = clamp(paper.a + gloss, 0., 1.);
        } else {
          vec2 offset = abs(uv-frame.xy) - frame.zw * (1. + .24*(1.-focus));
          float edge = max(offset.x,offset.y);
          float brackets = (1.-smoothstep(.004,.009,abs(edge))) * smoothstep(-.105,-.099,min(offset.x,offset.y));
          paper.rgb *= .93 + .07*uv.y - .33*focus*smoothstep(-.025,.055,edge);
          paper.rgb = mix(paper.rgb,vec3(.85,1.,.61),brackets*focus);
          paper.rgb += vec3(.87,1.,.87) * (gloss*.43 + .12*scan*(1.-scan));
        }
        gl_FragColor = vec4(paper.rgb, paper.a*opacity);
        #include <colorspace_fragment>
      }`,
  });
  const size = film ? 2.155 : 2;
  return new THREE.Mesh(new THREE.PlaneGeometry(size, size), shader);
}

function mount(picture: ReturnType<typeof print>) {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  const r = 1.034;
  shape.moveTo(-r + 0.032, -r);
  shape.lineTo(r - 0.032, -r).quadraticCurveTo(r, -r, r, -r + 0.032);
  shape.lineTo(r, r - 0.032).quadraticCurveTo(r, r, r - 0.032, r);
  shape.lineTo(-r + 0.032, r).quadraticCurveTo(-r, r, -r, r - 0.032);
  shape.lineTo(-r, -r + 0.032).quadraticCurveTo(-r, -r, -r + 0.032, -r);
  const board = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.084,
      bevelSegments: 3,
      bevelSize: 0.013,
      bevelThickness: 0.013,
    }),
    [
      new THREE.MeshStandardMaterial({ color: 0xe7f7d8 }),
      new THREE.MeshStandardMaterial({
        metalness: 0.28,
        roughness: 0.28,
        color: 0x85b29b,
      }),
    ],
  );
  board.position.z = -0.101;
  group.add(board, picture);
  return group;
}

// A small bundle of strands flows along each source / canvas correspondence.
// Each strand follows its own cubic arc, even while the two end planes turn.
function attention() {
  const geometry = new THREE.PlaneGeometry(1, 1, 72, 1);
  const bundle = new THREE.Group();
  const paths = Array.from({ length: 8 }, (_, i) => {
    const uniforms = {
      start: { value: new THREE.Vector3() },
      end: { value: new THREE.Vector3() },
      phase: { value: 0 },
      strength: { value: 1 },
      bend: { value: ((i % 4) - 1.5) * 0.12 },
    };
    // The connections are annotations, so draw them above both plates even
    // when an oblique camera angle puts an edge in front of the curve.
    const strand = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        vertexShader: `
        uniform vec3 start, end;
        uniform float bend;
        varying vec2 vUV;
        void main(){
          float t = uv.x;
          vec3 a = start + vec3(.56,bend,.48);
          vec3 b = end + vec3(-.6,-bend,.36);
          vec3 p = mix(mix(mix(start,a,t),mix(a,b,t),t),mix(mix(a,b,t),mix(b,end,t),t),t);
          vec4 pos = modelViewMatrix * vec4(p,1.);
          vec3 tangent = mix(mix(a-start,b-a,t),mix(b-a,end-b,t),t);
          vec2 dir = (modelViewMatrix * vec4(tangent,0.)).xy;
          pos.xy += normalize(vec2(-dir.y,dir.x))*(uv.y-.5)*.088;
          gl_Position = projectionMatrix * pos;
          vUV = uv;
        }`,
        fragmentShader: `
        varying vec2 vUV;
        uniform float phase, strength;
        void main(){
          float pulse = exp(-110.*pow(abs(vUV.x-phase),2.));
          float d = abs(vUV.y-.5);
          float core = 1.-smoothstep(.042,.128+.066*pulse,d);
          float glow = exp(-17.*d*d);
          vec3 mint = mix(vec3(.25,.87,.40),vec3(.96,1.,.77),pulse+.18);
          gl_FragColor = vec4(mix(vec3(.016,.11,.08),mint,core), strength*(core*.82+glow*(.47+.28*pulse)));
          #include <colorspace_fragment>
        }`,
      }),
    );
    strand.frustumCulled = false;
    strand.renderOrder = 2;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.028, 0.044, 24),
      new THREE.MeshBasicMaterial({ color: 0xebffce, side: THREE.DoubleSide }),
    );
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.028, 24),
      new THREE.MeshBasicMaterial({ color: 0x256b41, side: THREE.DoubleSide }),
    );
    ring.add(dot);
    const query = ring.clone();
    bundle.add(strand, ring, query);
    return { ring, query, uniforms };
  });
  return { bundle, paths };
}

export async function createVetoScene(host: HTMLElement): Promise<JourneyScene> {
  const art = host.querySelector<SVGSVGElement>(".vx-card-illustration")!;
  const textures = await Promise.all(
    (["reference", "copy", "alternate", "film"] as const).map((layer) => printTexture(art, layer)),
  );
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  const source = print(textures[0]);
  source.material.uniforms.edit.value = textures[1];
  const result = print(textures[1], textures[2]);
  const film = print(textures[3], textures[3], true);
  film.renderOrder = 1;
  const left = mount(source);
  const right = mount(result);
  left.add(film);
  // A soft contact shadow and reflected rim keep each print grounded without
  // a visible horizon. The two shadows follow the mounts independently.
  const shadows = [left, right].map(() => {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.3, 1.3),
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        transparent: true,
        depthWrite: false,
        uniforms: { amount: { value: 1 } },
        fragmentShader: `
        varying vec2 vUV;
        uniform float amount;
        void main() {
          vec2 pos = vUV * 2. - 1.;
          float shine = exp(-7.*pos.x*pos.x-310.*(pos.y-.26)*(pos.y-.26));
          float mask = exp(-5.*pos.x*pos.x-14.*pos.y*pos.y);
          gl_FragColor = vec4(vec3(.18,.56,.29)*shine, (.72*mask + .17*shine)*amount);
          #include <colorspace_fragment>
        }`,
      }),
    );
    shadow.renderOrder = -1;
    scene.add(shadow);
    return shadow;
  });
  const { bundle, paths } = attention();
  const key = new THREE.DirectionalLight(0xfffce7, 2.4);
  key.position.set(-2, 4, 4);
  const rim = new THREE.DirectionalLight(0x91ffd5, 3.2);
  rim.position.set(1, 1, -1);
  scene.add(left, right, bundle, key, rim, new THREE.HemisphereLight(0xeefff2, 0x537965, 1.3));
  const focused = [
    [0.01, 0.36],
    [0.14, 0.24],
    [-0.08, 0.12],
    [-0.11, -0.16],
  ];
  const dispersed = [
    [-0.68, 0.54],
    [0.28, 0.68],
    [0.74, 0.22],
    [-0.48, -0.64],
    [0.02, -0.26],
    [0.63, -0.74],
    [-0.79, -0.08],
    [0.34, 0.34],
  ];
  const terrain = makeTerrain();
  const page = gallery();
  const tags = [
    label("Online photo", "#d7ffe5", 0.175),
    label("New setting", "#ffdd94", 0.175),
    label("Without VETO", "#ffdd94", 0.175),
    label("With VETO", "#b4ffcc", 0.175),
  ];
  left.add(terrain, page, tags[0], tags[2]);
  right.add(tags[1], tags[3]);
  tags.forEach((tag) => tag.position.set(0, 1.23, 0));
  tags[0].position.y = 1.69;
  tags[1].position.y = 1.69;
  if (host.clientWidth < 450) {
    for (const tag of tags) tag.scale.multiplyScalar(1.13);
  }
  let turn = 0,
    tilt = 0;
  const corner = new THREE.Vector3();
  const inverse = new THREE.Quaternion();
  const target = new THREE.Vector3();

  return {
    scene,
    camera,
    rotate(dx, dy) {
      turn = THREE.MathUtils.clamp(turn + dx, -0.58, 0.58);
      tilt = THREE.MathUtils.clamp(tilt + dy, -0.28, 0.28);
    },
    dispose: () => textures.forEach((texture) => texture.dispose()),
    update(progress, elapsed, aspect, pointerX, pointerY) {
      const chapter = progress * 4;
      const smooth = THREE.MathUtils.smoothstep;
      const intro = smooth(chapter, 0, 1);
      const lift = smooth(chapter, 1.04, 1.96);
      const cloak = smooth(chapter, 2.1, 2.9);
      const compare = smooth(chapter, 3.04, 3.97);
      const field = lift - compare;
      const pair = intro - field;
      const reveal = 1 - intro + compare;
      const breath = Math.sin(elapsed * 0.72);
      const x = pointerX * 0.095 + turn,
        y = pointerY * 0.055 + tilt;
      const t = chapter;
      left.position.set(
        -1.34 + 0.09 * pair + 1.34 * field,
        0.47 * (1 - intro) + 0.034 * breath,
        0.26 * (1 - intro),
      );
      right.position.set(
        1.34 - 0.09 * pair + 2 * field,
        -0.44 * (1 - intro) - 0.034 * breath,
        -0.26 * (1 - intro),
      );
      left.rotation.set(
        -0.14 - 0.75 * field,
        0.46 - 0.29 * intro - 0.17 * field,
        0.16 - 0.09 * intro - 0.44 * field,
      );
      right.rotation.set(-0.29 + 0.18 * intro, -0.29 + 0.12 * intro, 0.09 - 0.16 * intro);
      right.scale.setScalar(Math.max(0.001, 1 - field));
      right.visible = field < 0.998;
      terrain.visible = field > 0.001;
      terrain.material.uniforms.amount.value = field;
      terrain.material.uniforms.spread.value = cloak;
      terrain.material.uniforms.time.value = elapsed;
      const why = intro - lift;
      page.material.opacity = why;
      page.visible = why > 0.001;
      page.position.z = -0.31 - 0.105 * breath;
      page.rotation.set(0.04, -0.1, 0.035 * breath);
      source.material.uniforms.focus.value = 0.7 * (pair - compare);
      source.material.uniforms.reveal.value = compare;
      result.material.uniforms.focus.value = 0.7 * (pair - compare);
      tags.forEach((tag, i) => {
        tag.material.opacity = i < 2 ? why : compare;
        tag.visible = tag.material.opacity > 0.01;
      });
      film.position.set(-0.18, 0.18, 0.41 + 0.021 * breath + 0.55 * intro);
      film.rotation.set(0, 0, 0.02 * breath);
      film.visible = intro < 1;
      const glint = 0.32 + 1.23 * Math.sin(elapsed * 0.67 + t * 1.85 + 0.31) + x;
      film.material.uniforms.light.value = glint;
      film.material.uniforms.opacity.value = 1 - intro;
      source.material.uniforms.light.value = glint + 0.18;
      result.material.uniforms.light.value = 0.36 + 1.18 * Math.cos(elapsed * 0.67 + t * 2.35) + x;
      result.material.uniforms.reveal.value = reveal;
      left.updateMatrixWorld();
      right.updateMatrixWorld();

      bundle.visible = intro < 0.65;
      paths.forEach(({ ring, query, uniforms }, i) => {
        const [u, v] = focused[i % 4],
          [w, h] = dispersed[i];
        const from = uniforms.start.value,
          to = uniforms.end.value;
        from.set(w + (u - w) * intro, h + (v - h) * intro, 0.018);
        left.localToWorld(from);
        to.set(-0.79 + 0.1 * Math.sin((i % 4) * 3.8), 0.59 - 0.391 * (i % 4), 0.018);
        right.localToWorld(to);
        ring.quaternion.copy(left.quaternion);
        ring.position.copy(from);
        const links = 1 - smooth(intro, 0, 0.65);
        ring.scale.setScalar(links);
        query.scale.setScalar(links);
        query.visible = i < 4;
        query.position.copy(to);
        query.quaternion.copy(right.quaternion);
        uniforms.phase.value = ((elapsed * 0.46 + 0.219 * i + progress * 2) % 1) * 1.6 - 0.3;
        uniforms.strength.value = 0.72 * links;
      });

      // Fit the tilted portrait and the highest possible peak as one object.
      const yaw = -0.19 * (1 - intro) + field * (0.14 - 0.4 * cloak) + 0.037 * Math.sin(0.53 * elapsed) + x;
      const pitch = 0.23 * (1 - intro) - 0.095 * field - y;
      camera.rotation.set(-pitch, yaw, 0, "YXZ");
      inverse.copy(camera.quaternion).invert();
      const f = Math.tan((camera.fov * Math.PI) / 360);
      const width = f * aspect * 0.91,
        height = f * 0.87;
      let l = -Infinity,
        r = -Infinity,
        top = -Infinity,
        bottom = -Infinity;
      function fit(x: number, y: number, z: number, object: THREE.Object3D) {
        corner.set(x, y, z).applyMatrix4(object.matrixWorld).applyQuaternion(inverse);
        r = Math.max(r, corner.z + corner.x / width);
        l = Math.max(l, corner.z - corner.x / width);
        top = Math.max(top, corner.z + corner.y / height);
        bottom = Math.max(bottom, corner.z - corner.y / height);
      }
      for (const u of [-1.084, 1.084]) {
        if (why > 0) {
          fit(u * (1 + why * 0.38) - 0.28 * why, 1 + why * 0.93, -0.33 * why, source);
          fit(u, 1.08 + why * 0.83, 0, result);
        }
        for (const v of [-1.084, 1.084]) {
          fit(u, v, 0, source);
          if (intro < 1) fit(u * (1 - intro), v * (1 - intro), 0, film);
          // Collapse the second print to the origin while inspecting attention.
          corner
            .set(u, v, 0)
            .applyMatrix4(result.matrixWorld)
            .multiplyScalar(1 - field);
          fit(corner.x, corner.y, corner.z, scene);
          fit(u * 0.28, v * 0.29, field * 1.08, source);
          if (v > 0) {
            fit(u, 1.084 + pair * 0.36, 0, source);
            corner
              .set(u, 1.084 + pair * 0.36, 0)
              .applyMatrix4(result.matrixWorld)
              .multiplyScalar(1 - field);
            fit(corner.x, corner.y, corner.z, scene);
          }
        }
      }
      target.set(((r - l) * width) / 2, ((top - bottom) * height) / 2, Math.max(r + l, top + bottom) / 2);
      [left, right].forEach((print, i) => {
        const shadow = shadows[i];
        shadow.position.copy(print.position).applyQuaternion(inverse);
        // Place both shadows below the projected lower edge.
        shadow.position.y =
          target.y - ((target.z - shadow.position.z) * (0.5 * (top + bottom) * height + 0.16)) / target.z;
        shadow.position.z -= 0.34;
        shadow.position.applyQuaternion(camera.quaternion);
        shadow.material.uniforms.amount.value = (i ? 0.84 : 0.54) * (1 - field);
        shadow.quaternion.copy(camera.quaternion);
      });
      camera.position.copy(target).applyQuaternion(camera.quaternion);
    },
  };
}
