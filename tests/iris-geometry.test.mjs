import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(new URL("../app/experiments/iris/iris-geometry.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
});
const {
  start,
  span,
  ordinate,
  magnitude,
  fieldSamples,
  volumePosition,
  volumeTangent,
  horizontalVelocity,
  sampleX,
  exampleCooldown,
} = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

test("IRIS height matches the magnitude of the denoising velocity in the plane", () => {
  for (const k of [-0.38, -0.15, 0, 0.15, 0.38]) {
    for (let x = -0.45; x <= 0.45; x += 0.025) {
      const vx = horizontalVelocity(x, k);
      const vy = ((ordinate(x + 1e-5, k) - ordinate(x - 1e-5, k)) / 2e-5) * vx;
      assert.ok(Math.abs(Math.hypot(vx, vy) - magnitude(x, ordinate(x, k))) < 1e-8);
    }
  }
});

test("IRIS moves faster on higher ground and stays near the seed with cooldown", () => {
  assert.equal(sampleX(0), start);
  assert.ok(Math.abs(sampleX(1) - (start + span)) < 1e-12);
  const ratio = [];
  for (let i = 1; i < 100; i++) {
    const t = i / 100;
    const dx = sampleX(t + 0.005) - sampleX(t - 0.005);
    assert.ok(dx > 0);
    ratio.push(dx / horizontalVelocity(sampleX(t)));
  }
  assert.ok(Math.max(...ratio) / Math.min(...ratio) < 1.01);
  const cooled = sampleX(1 - exampleCooldown / 100);
  assert.ok(cooled > start && cooled < start + 0.1 * span);
});

test("every IRIS arrow follows the spatial path at the speed shown by the terrain", () => {
  const delta = 1e-6;
  for (const { x, k } of [
    ...fieldSamples,
    ...Array.from({ length: 11 }, (_, i) => ({ x: sampleX(i / 10), k: 0 })),
  ]) {
    const tangent = volumeTangent(x, k);
    const left = volumePosition(x - delta, k);
    const right = volumePosition(x + delta, k);
    const vx = horizontalVelocity(x, k);
    for (let d = 0; d < 3; d++) {
      const rate = (right[d] - left[d]) / (2 * delta);
      assert.ok(Math.abs(tangent[d] - rate) < 1e-8);
    }
    const speed = magnitude(x, ordinate(x, k));
    assert.ok(Math.abs(Math.hypot(...tangent) * vx - speed) < 1e-12);
  }
});
