import * as T from "three";
import { conceptLogits, referenceLogits, guidedDistribution, softmax } from "@/app/obliviate-guidance";
import { bead, label, pane, path, type Story } from "../shared/story-tools";

const cream = "#ffe4ba";
const accent = "#ff9255";
const smooth = T.MathUtils.smoothstep;
const mix = T.MathUtils.lerp;

// The same toy vocabulary as the interactive training study below the hero.
const withPrompt = softmax(conceptLogits);
const withoutPrompt = softmax(referenceLogits);
const guided = guidedDistribution(1).probabilities;

export const obliviateStory: Story = ({ root, prints, tint }) => {
  const { ink, alternate } = prints[1].material.uniforms;
  const left = new T.Group(),
    right = new T.Group();
  root.add(left, right);
  // Denoising changes all locations together. The illustrative AR tiles
  // instead settle in sequence, each from its own point in depth.
  const denoise = new T.Mesh(
    new T.PlaneGeometry(215, 215),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ink, progress: { value: 0 }, fade: { value: 1 } },
      vertexShader: `varying vec2 v;
      void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;
      uniform sampler2D ink;
      uniform float progress,fade;
      void main() {
        vec2 g=floor(v*100.);
        float n=fract(52.982*fract(dot(g,vec2(.06711,.005837))));
        vec4 original=texture2D(ink,v);
        float edge=min(.5-abs(v.x-.5),.5-abs(v.y-.5));
        vec3 noise=vec3(.95,.62,.34)*(n*n)+vec3(.026,.012,.008);
        gl_FragColor=vec4(mix(original.rgb,noise,smoothstep(.02,.06,edge)*(1.-progress)),fade*original.a);
        #include <colorspace_fragment>
      }`,
    }),
  );
  left.add(denoise);
  left.position.set(-135, 10, 0);
  left.rotation.set(-0.1, 0.28, 0.065);
  const title = (name: string, color: string, x: number, y: number) => {
    const tag = label(name, color, 18);
    tag.position.set(x, y, 25);
    root.add(tag);
    return tag;
  };
  const global = title("Diffusion", cream, -135, -124);
  const local = title("Autoregressive", cream, 135, -124);
  function patch(index: number) {
    const geometry = new T.PlaneGeometry(1, 1);
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) + (index % 5)) / 5, (uv.getY(i) + 4 - Math.floor(index / 5)) / 5);
    }
    return new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({ map: ink.value, transparent: true, depthWrite: false }),
    );
  }
  const tiles = Array.from({ length: 25 }, (_, i) => {
    const tile = patch(i);
    right.add(tile);
    return tile;
  });
  // Unfold one row of the picture into the two aligned teacher histories.
  const pairedX = (i: number) => -228 + i * 54;
  const links = Array.from({ length: 5 }, (_, i) => {
    const x = pairedX(i);
    const line = path(
      [
        [x, 32, 1],
        [x, -6, -10],
        [x, -44, 1],
      ],
      tint,
      0.36,
      0.78,
    );
    root.add(line);
    return line;
  });
  const vectors = [1, -1].map((side) => {
    const route = path(
      [
        [-2, side * 57, 3],
        [24, side * 47, 8],
        [42, side * 18, 16],
        [66, 4, 26],
      ],
      cream,
      0.8,
      1,
    );
    const marker = bead(cream, 3.4);
    root.add(route, marker);
    return { route, marker };
  });
  const history = title("Shared prefix", cream, 163, 126);
  const target = title("Guided target", cream, -134, 108);
  const result = title("After training", cream, 135, -124);
  const percent = (p: number) => (100 * p).toFixed(1) + "%";
  const safeScore = title(percent(guided[2]), accent, -92, 46);
  const glow = pane(52, 266, accent, 0.07);
  glow.position.set(-15, 3, -23);
  root.add(glow);

  // The illuminated third column is the same token throughout the comparison.
  // Keep the scale fixed across the teacher rows, then zoom into the target.
  const rows = [cream, tint].map((color, j) => {
    const y = j ? -72 : 58;
    const tag = title(j ? "Empty prompt" : "Brand prompt", color, -118, y + 48);
    const score = title(percent((j ? withoutPrompt : withPrompt)[2]), accent, 67, y + 33);
    const tokens = [10, 11, 12, 13, 14].map((index) => {
      const token = patch(index);
      root.add(token);
      return token;
    });
    const deck = new T.Group();
    root.add(deck);
    const platform = pane(336, 55, color, 0.12);
    platform.rotation.x = -Math.PI / 2;
    const base = path(
      [
        [-168, 0, 26],
        [0, 0, 26],
        [168, 0, 26],
      ],
      color,
      0.74,
    );
    const leader = path(
      [
        [0, 0, 0],
        [12, 24, 8],
        [38, 31, 9],
        [60, 31, 10],
      ],
      accent,
      0.96,
      1,
    );
    const pin = bead("#fff2c4", 3.9);
    deck.add(platform, base);
    root.add(leader, pin);
    const bars = withPrompt.map((_, k) => {
      const box = new T.Mesh(
        new T.BoxGeometry(1, 1, 1),
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: {
            hue: { value: new T.Color(k === 2 ? "#ff792f" : color) },
            fade: { value: 0 },
            elapsed: { value: 0 },
            index: { value: k },
          },
          vertexShader: `varying vec3 pos;
          varying vec3 n;
          void main(){
            n=normal; pos=position;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
          fragmentShader: `varying vec3 pos;
          varying vec3 n;
          uniform float fade,elapsed,index;
          uniform vec3 hue;
          void main(){
            float spot=pos.x+.6*pos.y+index*1.14-13.*fract(elapsed*.17+.31)+2.;
            float flash=.28*exp(-5.*spot*spot);
            vec3 c=hue*(.31+.46*(pos.y+.5)+.28*n.z-.24*abs(n.x));
            c+=vec3(.92,.56,.27)*(.68*max(0.,n.y)+flash+.18*(pos.y+.5));
            gl_FragColor=vec4(c,fade);
            #include <colorspace_fragment>
          }`,
        }),
      );
      box.renderOrder = 2;
      const edges = new T.LineSegments(
        new T.EdgesGeometry(box.geometry),
        new T.LineBasicMaterial({ color: cream, transparent: true, depthWrite: false }),
      );
      edges.renderOrder = 3;
      box.add(edges);
      deck.add(box);
      return { box, edges };
    });
    return { tokens, tag, y, score, deck, platform, base, leader, pin, bars };
  });
  // Trace the learned distribution back into a sequence of visual tokens.
  const feed = path(
    [
      [-16, -48, 18],
      [6, -46, 25],
      [24, -15, 28],
      [46, -5, 30],
    ],
    cream,
    0.8,
    1,
  );
  const pulse = bead(cream, 3.6);
  root.add(feed, pulse);
  const tip = new T.Vector3();
  return (t, time) => {
    const align = smooth(t, 1, 2),
      compare = smooth(t, 2, 3),
      erase = smooth(t, 3, 4);
    const why = 1 - align,
      paired = align - compare,
      scored = compare - erase;
    const cycle = (time * 0.175 + 0.46) % 1;
    const drawn = smooth(cycle, 0, 0.8) - smooth(cycle, 0.92, 1);
    denoise.material.uniforms.progress.value = 0.12 + 0.83 * drawn;
    denoise.material.uniforms.fade.value = why;
    left.visible = why > 0.001;
    left.position.x = -135 - 60 * align;
    global.material.opacity = local.material.opacity = why;
    history.material.opacity = paired;
    right.position.set(135 + 28 * (align - erase), 10 - 6 * paired, -14 * (align - erase));
    right.rotation.set(-0.08, -0.27, -0.075 + 0.03 * Math.sin(time * 0.6));
    const show = 1 - compare + erase;
    right.visible = show > 0.001;
    right.scale.setScalar(1 - 0.13 * (align - erase));
    const active = (time * 4.4 + 12) % 29;
    tiles.forEach((tile, i) => {
      const progress = smooth(7 + drawn * 20 - i, -1, 1);
      const built = mix(progress, 1, align);
      const flash = Math.exp(-((active - i) ** 2) * 0.48) * erase;
      const row = Math.floor(i / 5);
      const selected = row === 2 ? paired : 0;
      tile.position.set(((i % 5) - 2) * 43, (2 - row) * 43, (1 - built) * 26 + 6 * selected + 6 * flash);
      tile.scale.setScalar(42 - 3 * (1 - built) + erase);
      tile.material.opacity = show * (0.16 + 0.84 * built) * (1 - (row > 2 ? 0.82 : 0) * paired);
      tile.material.map = erase > 0 ? alternate.value : ink.value;
      tile.material.color.setScalar(1 + 0.26 * selected + 0.8 * flash);
    });
    links.forEach((l) => {
      l.material.opacity = 0.52 * paired;
    });
    vectors.forEach(({ route, marker }) => {
      route.material.opacity = 0.68 * paired;
      marker.material.opacity = paired;
      route.geometry.parameters.path.getPointAt((time * 0.48 + 0.45) % 1, marker.position);
    });
    glow.material.opacity = scored * (0.074 + 0.014 * Math.sin(time * 2));
    target.material.opacity = result.material.opacity = erase;
    safeScore.material.opacity = erase;
    pulse.material.opacity = erase;
    feed.material.opacity = 0.7 * erase;
    feed.geometry.parameters.path.getPointAt((time * 0.46 + 0.27) % 1, pulse.position);
    rows.forEach(({ tokens, tag, y, score, deck, platform, base, leader, pin, bars }, j) => {
      tag.material.opacity = align - erase;
      tag.position.set(-120 - 79 * compare, y + 50 - 43 * compare, 28);
      tokens.forEach((token, k) => {
        const glow = Math.max(0, 1 - Math.abs(((time * 0.85 + 2) % 7) - k));
        token.position.set(pairedX(k), y, 8 + 14 * glow);
        token.rotation.set(-0.12, 0.18, 0.016);
        token.scale.setScalar(48 + 2 * glow);
        token.material.opacity = paired;
        token.material.color.setScalar(0.91 + 0.42 * glow);
      });
      const strength = compare - (j ? erase : 0);
      deck.visible = strength > 0.001;
      deck.position.set(mix(47, -133, erase), mix(y - 39, -61, erase), 0);
      deck.scale.x = mix(1, 0.68, erase);
      deck.rotation.set(0.24, 0.17 + 0.037 * Math.sin(0.63 * time), 0, "YXZ");
      platform.material.opacity = strength * 0.16;
      base.material.opacity = strength * 0.6;
      bars.forEach(({ box, edges }, k) => {
        const p = j ? withoutPrompt[k] : mix(withPrompt[k], guided[k], erase);
        const size = p * 156 * (1 + 1.25 * erase);
        box.position.set((k - 3.5) * 42, size / 2, 0);
        box.scale.set(30, size, 29);
        box.material.uniforms.fade.value = strength * (k === 2 ? 0.99 : 0.81);
        box.material.uniforms.elapsed.value = time;
        edges.material.opacity = strength * 0.62;
      });
      deck.updateMatrix();
      const bar = bars[2].box;
      tip.set(bar.position.x, bar.scale.y, 12).applyMatrix4(deck.matrix);
      pin.position.copy(tip);
      pin.renderOrder = 4;
      pin.material.opacity = strength;
      leader.position.copy(tip);
      leader.scale.y = j ? 2 : mix(0.32, 3.12, erase);
      leader.material.opacity = 0.87 * strength;
      score.material.opacity = scored;
      score.position.set(tip.x + 85, tip.y + leader.scale.y * 31, tip.z + 11);
      safeScore.position.set(-92, 38, 28);
    });
  };
};
