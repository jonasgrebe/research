import * as THREE from "three";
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
  const corner = new THREE.Vector3();
  const inverse = new THREE.Quaternion();
  const target = new THREE.Vector3();

  return {
    scene,
    camera,
    dispose: () => textures.forEach((texture) => texture.dispose()),
    update(progress, elapsed, aspect, pointerX, pointerY) {
      const chapter = progress * 4;
      const t = chapter < 2 ? chapter / 2 : chapter - 1;
      const smooth = THREE.MathUtils.smoothstep;
      const identity = smooth(chapter, 0.04, 0.94) - smooth(chapter, 1.06, 1.96);
      const a = smooth(t, 0, 1),
        b = smooth(t, 1, 2),
        c = smooth(t, 2, 3);
      const focus = a - b,
        explode = b - c;
      const cloak = 1 - smooth(chapter, 0.05, 0.72) + smooth(t, 1.14, 1.94);
      const reveal = 1 - smooth(chapter, 0.22, 0.77) + smooth(t, 2.04, 2.8);
      const breath = Math.sin(elapsed * 0.72);
      const x = pointerX * 0.13,
        y = pointerY * 0.075;
      left.position.set(
        -1.34 - 0.18 * explode,
        0.47 - 0.66 * focus + 0.035 * breath + 0.14 * c,
        0.26 + 0.72 * focus - 1.06 * c,
      );
      right.position.set(
        1.34 + 0.2 * explode,
        -0.44 + 0.65 * focus - 0.033 * breath,
        -0.26 - 0.82 * focus + 1.16 * c,
      );
      left.rotation.set(-0.14 + 0.26 * explode, 0.46 - 0.72 * explode - 0.36 * focus, 0.16 - 0.27 * focus);
      right.rotation.set(-0.29 + 0.23 * c, -0.29 + 0.25 * c - 0.17 * focus, 0.09 - 0.2 * focus - 0.18 * c);
      // Draw the two portraits together before explaining the attention links.
      left.position.set(
        THREE.MathUtils.lerp(left.position.x, -0.92, identity),
        THREE.MathUtils.lerp(left.position.y, 0.48 + 0.025 * breath, identity),
        THREE.MathUtils.lerp(left.position.z, -0.42, identity),
      );
      right.position.set(
        THREE.MathUtils.lerp(right.position.x, 0.93, identity),
        THREE.MathUtils.lerp(right.position.y, -0.28 - 0.025 * breath, identity),
        THREE.MathUtils.lerp(right.position.z, 0.55, identity),
      );
      left.rotation.y += 0.12 * identity;
      left.rotation.z += 0.14 * identity;
      right.rotation.x += 0.23 * identity;
      right.rotation.y += 0.28 * identity;
      right.rotation.z -= 0.085 * identity;
      source.material.uniforms.focus.value = smooth(identity, 0.3, 0.92);
      result.material.uniforms.focus.value = smooth(identity, 0.55, 1);
      film.position.set(
        -0.18 + 0.34 * explode + 0.18 * c,
        0.18 + 0.19 * explode + 0.33 * (1 - cloak) - 0.18 * c,
        0.41 + explode * 0.82 - 0.375 * c + 0.021 * breath,
      );
      film.rotation.set(-0.045 * explode, 0.1 * explode, 0.02 * breath - 0.12 * explode);
      const glint = 0.32 + 1.23 * Math.sin(elapsed * 0.67 + t * 1.85 + 0.31) + x;
      film.material.uniforms.light.value = glint;
      film.material.uniforms.opacity.value = cloak;
      source.material.uniforms.light.value = glint + 0.18;
      result.material.uniforms.light.value = 0.36 + 1.18 * Math.cos(elapsed * 0.67 + t * 2.35) + x;
      result.material.uniforms.reveal.value = reveal;
      left.updateMatrixWorld();
      right.updateMatrixWorld();

      paths.forEach(({ ring, query, uniforms }, i) => {
        const [u, v] = focused[i % 4],
          [w, h] = dispersed[i];
        const from = uniforms.start.value,
          to = uniforms.end.value;
        from.set(u + (w - u) * cloak, v + (h - v) * cloak, 0.018);
        left.localToWorld(from);
        to.set(-0.79 + 0.1 * Math.sin((i % 4) * 3.8), 0.59 - 0.391 * (i % 4), 0.018);
        right.localToWorld(to);
        ring.quaternion.copy(left.quaternion);
        ring.position.copy(from);
        const links = 1 - smooth(identity, 0, 0.65);
        ring.scale.setScalar((i < 4 ? 1 : cloak) * links);
        query.scale.setScalar(links);
        query.visible = i < 4;
        query.position.copy(to);
        query.quaternion.copy(right.quaternion);
        uniforms.phase.value = ((elapsed * 0.46 + 0.219 * i + progress * 2) % 1) * 1.6 - 0.3;
        uniforms.strength.value = (i < 4 ? 1 : cloak) * (0.95 - 0.23 * cloak) * links;
      });

      // Solve the perspective frustum from all four corners of each physical
      // print, so the exploded film stays in frame on both phones and laptops.
      const yaw = -0.19 + 0.56 * focus - 0.52 * explode + 0.45 * c + 0.037 * Math.sin(0.53 * elapsed) + x;
      const pitch = 0.23 - 0.28 * focus + 0.16 * explode - 0.17 * c - y;
      camera.rotation.set(-pitch, yaw, 0, "YXZ");
      inverse.copy(camera.quaternion).invert();
      const f = Math.tan((camera.fov * Math.PI) / 360);
      const width = f * aspect * 0.91,
        height = f * 0.87;
      let l = -Infinity,
        r = -Infinity,
        top = -Infinity,
        bottom = -Infinity;
      for (const plane of [source, result, film]) {
        // Fit the film's footprint only while visible, easing continuously.
        const footprint = plane === film ? cloak : 1;
        for (const u of [-1.084, 1.084])
          for (const v of [-1.084, 1.084]) {
            corner
              .set(u * footprint, v * footprint, 0)
              .applyMatrix4(plane.matrixWorld)
              .applyQuaternion(inverse);
            r = Math.max(r, corner.z + corner.x / width);
            l = Math.max(l, corner.z - corner.x / width);
            top = Math.max(top, corner.z + corner.y / height);
            bottom = Math.max(bottom, corner.z - corner.y / height);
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
        shadow.material.uniforms.amount.value = (i ? 0.84 : 0.54) * (1 - explode);
        shadow.quaternion.copy(camera.quaternion);
      });
      camera.position.copy(target).applyQuaternion(camera.quaternion);
    },
  };
}
