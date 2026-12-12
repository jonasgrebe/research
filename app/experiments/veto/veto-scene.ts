import * as THREE from "three";
import { label } from "../shared/story-tools";
import { makeTerrain, gallery, tap } from "./veto-terrain";
import type { JourneyScene } from "../shared/journey-types";

import { loadPrints, print, mount, attention, focused, dispersed, vertex } from "./veto-prints";

export async function createVetoScene(host: HTMLElement): Promise<JourneyScene> {
  const art = host.querySelector<SVGSVGElement>(".vx-card-illustration")!;
  const textures = await loadPrints(art);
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
  const terrain = makeTerrain();
  const page = gallery(textures[0]);
  const { cursor, edge, ring: ripple } = tap();
  const instruction = label("“Place this person in a city”", "#fff1cd", 0.203);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const shell = host.closest<HTMLElement>("[data-motion]");
  let entered: number | undefined;
  scene.add(instruction);
  left.add(cursor, ripple);
  const tags = [
    label("Online photo", "#d7ffe5", 0.175),
    label("New setting", "#ffdd94", 0.175),
    label("Without VETO", "#ffdd94", 0.175),
    label("With VETO", "#b4ffcc", 0.175),
  ];
  left.add(terrain, page, tags[0], tags[2]);
  right.add(tags[1], tags[3]);
  tags.forEach((tag) => tag.position.set(0, 1.23, 0));
  tags[0].position.y = 1.76;
  tags[1].position.y = 1.76;
  const labels = [...tags, instruction];
  const sizes = labels.map((tag) => tag.scale.clone());
  let compact: boolean | undefined;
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
      const why = intro - lift;
      const small = host.clientWidth < 450;
      if (compact !== small) {
        compact = small;
        labels.forEach((tag, i) => tag.scale.copy(sizes[i]).multiplyScalar(compact ? 1.16 : 1));
      }
      // Selecting a photograph plays once per visit to Why. Fast scrolling
      // carries the action forward, and a still frame shows the completed edit.
      if (chapter < 0.35 || chapter >= 1.97) entered = undefined;
      else entered ??= elapsed;
      const age =
        reduced.matches || !elapsed || (shell?.dataset.motion === "paused" && entered === elapsed)
          ? 4
          : Math.max(elapsed - (entered ?? elapsed), smooth(chapter, 1.05, 1.84) * 3.1);
      const approach = smooth(age, 0.1, 1.18),
        hit = smooth(age, 1.15, 1.35);
      const extract = smooth(age, 1.27, 2.38),
        edit = smooth(age, 1.96, 3.16);
      const zoom = why * (1 - edit),
        close = zoom * extract;
      const visibleRight = 1 - field - zoom;
      // The board already shrinks in world space. Keep its full projected
      // bounds through the caption fade, then release the remaining margin.
      const frameRight = smooth(visibleRight, 0, 0.25);
      const framePost = smooth(why, 0.24, 0.68);
      const press = hit - smooth(age, 1.35, 1.58);
      const cursorAlpha = why * (smooth(age, 0.06, 0.36) - smooth(age, 1.53, 1.98));
      cursor.visible = cursorAlpha > 0.001;
      cursor.position.set(
        -1.28 + 1.79 * approach,
        -0.39 + 0.32 * approach + 0.27 * Math.sin(approach * Math.PI),
        0.085,
      );
      cursor.scale.setScalar(1 - 0.24 * press);
      cursor.material.opacity = edge.material.opacity = cursorAlpha;
      const pulse = smooth(age, 1.23, 1.99);
      ripple.visible = age > 1.23 && pulse < 1;
      ripple.position.set(0.51, -0.07, 0.06);
      ripple.scale.setScalar(0.05 + 0.56 * pulse);
      ripple.material.opacity = why * (1 - pulse) * 0.95;
      instruction.position.set(0, -1.47 - 0.27 * why, 0.03);
      const caption = smooth(why, 0.68, 0.99);
      const promptFit = smooth(compare, 0.22, 0.82) + smooth(why, 0.31, 0.82) * smooth(age, 1.84, 2.39);
      instruction.material.opacity = smooth(compare, 0.82, 1) + caption * smooth(age, 2.38, 2.89);
      instruction.visible = instruction.material.opacity > 0.001;
      const reveal = 1 - intro + compare;
      const breath = Math.sin(elapsed * 0.72);
      const x = pointerX * 0.095 + turn,
        y = pointerY * 0.055 + tilt;
      const t = chapter;
      left.position.set(
        -1.34 + 0.09 * pair + 1.34 * field + 1.33 * zoom,
        0.47 * (1 - intro) + 0.034 * breath,
        0.26 * (1 - intro) + 0.45 * close,
      );
      right.position.set(
        1.34 - 0.09 * pair - 0.34 * field - 0.94 * smooth(field, 0.18, 0.79),
        -0.44 * (1 - intro) - 0.034 * breath,
        -0.26 * (1 - intro) - 0.45 * close - 0.94 * field,
      );
      left.rotation.set(
        -0.14 - 0.75 * field,
        0.46 - 0.29 * intro - 0.17 * field + 0.25 * zoom - 0.39 * close,
        0.16 - 0.09 * intro - 0.44 * field - 0.13 * close,
      );
      right.rotation.set(-0.29 + 0.18 * intro, -0.29 + 0.12 * intro, 0.09 - 0.16 * intro);
      left.scale.setScalar(1 + why * (0.18 * (extract - edit) - 0.044 * press));
      right.scale.setScalar(Math.max(0.001, visibleRight));
      right.visible = visibleRight > 0.001;
      terrain.visible = field > 0.001;
      terrain.material.uniforms.amount.value = field;
      terrain.material.uniforms.spread.value = cloak;
      terrain.material.uniforms.time.value = elapsed;
      page.material.opacity = smooth(why, 0.43, 0.96) * (1 - 0.46 * extract);
      page.visible = why > 0.001;
      page.position.set(
        -0.306 - 0.19 * extract,
        -0.096 + 0.04 * extract,
        -0.14 - (0.59 + 0.06 * breath) * extract,
      );
      page.rotation.set(0.05 * extract, -0.14 * extract, 0.05 * extract);
      source.material.uniforms.focus.value = 0.7 * why * extract;
      source.material.uniforms.reveal.value = compare;
      result.material.uniforms.focus.value = 0.7 * why * extract;
      tags.forEach((tag, i) => {
        tag.material.opacity = i < 2 ? caption * (i === 0 ? 1 : edit) : smooth(compare, 0.78, 1);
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
      const yaw =
        -0.19 * (1 - intro) +
        zoom * (0.08 - 0.27 * approach + 0.33 * extract) +
        field * (0.14 - 0.4 * cloak) +
        0.037 * Math.sin(0.53 * elapsed) +
        x;
      const pitch = 0.23 * (1 - intro) - 0.095 * field + zoom * (0.04 - 0.12 * extract) - y;
      camera.rotation.set(-pitch, yaw, 0, "YXZ");
      inverse.copy(camera.quaternion).invert();
      const f = Math.tan((camera.fov * Math.PI) / 360);
      const width = f * aspect * 0.91,
        height = f * 0.87;
      let l = -Infinity,
        r = -Infinity,
        top = -Infinity,
        bottom = -Infinity;
      // Fit in camera space. An outgoing print must contract about the
      // centre of the composition along with its labels. Otherwise the
      // camera keeps framing its offscreen origin right up to the last frame.
      function fit(x: number, y: number, z: number, object: THREE.Object3D, weight = 1) {
        corner.set(x, y, z).applyMatrix4(object.matrixWorld).multiplyScalar(weight).applyQuaternion(inverse);
        r = Math.max(r, corner.z + corner.x / width);
        l = Math.max(l, corner.z - corner.x / width);
        top = Math.max(top, corner.z + corner.y / height);
        bottom = Math.max(bottom, corner.z - corner.y / height);
      }
      for (const sign of [-1, 1]) {
        const u = sign * 1.084;
        fit(u, 1.084 + pair * 0.36, 0, source);
        fit(u, 1.084 + pair * 0.36, 0, result, frameRight);
        fit(u, 1.97, 0, source, framePost);
        fit(u, 1.97, 0, result, framePost * edit);
        fit(sign * 1.63, instruction.position.y - 0.21, 0, scene, promptFit);
        for (const v of [-1.084, 1.084]) {
          fit(u, v, 0, source);
          fit(u, v, 0, film, 1 - intro);
          fit(u, v, 0, result, frameRight);
          fit(sign * 1.39, v * 1.42, 0, page, framePost * (1 - 0.31 * close));
          fit(u * 0.28, v * 0.29, field * 1.08, source);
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
        shadow.material.uniforms.amount.value = i ? 0.84 * visibleRight : 0.54 * (1 - field);
        shadow.quaternion.copy(camera.quaternion);
      });
      camera.position.copy(target).applyQuaternion(camera.quaternion);
    },
  };
}
