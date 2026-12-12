import * as THREE from "three";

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

export const vertex = `
  varying vec2 vUV;
  void main() {
    vUV = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

export function print(texture: THREE.Texture, edited = texture, film = false) {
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

export function mount(picture: ReturnType<typeof print>) {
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
export function attention() {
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

export function loadPrints(art: SVGSVGElement) {
  return Promise.all(
    (["reference", "copy", "alternate", "film"] as const).map((layer) => printTexture(art, layer)),
  );
}

export const focused = [
  [0.01, 0.36],
  [0.14, 0.24],
  [-0.08, 0.12],
  [-0.11, -0.16],
];
export const dispersed = [
  [-0.68, 0.54],
  [0.28, 0.68],
  [0.74, 0.22],
  [-0.48, -0.64],
  [0.02, -0.26],
  [0.63, -0.74],
  [-0.79, -0.08],
  [0.34, 0.34],
];
