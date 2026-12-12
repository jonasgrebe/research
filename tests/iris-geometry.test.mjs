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
  arrowScale,
  horizontalVelocity,
  sampleX,
  exampleCooldown,
  fieldGain,
  breezeArrival,
  stalledSample,
  frostOnPrint,
} = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

test("the blizzard reaches the field before the output dissolves", () => {
  assert.equal(frostOnPrint(0.2), 0);
  assert.ok(frostOnPrint(0.53) > 0.25 && frostOnPrint(0.53) < 0.6);
  assert.equal(frostOnPrint(0.95), 1);
  for (let i = 1; i <= 100; i++) assert.ok(frostOnPrint(i / 100) >= frostOnPrint((i - 1) / 100));
});

test("the protected trace falters, then settles at the cooldown endpoint", () => {
  const end = sampleX(1 - exampleCooldown / 100);
  assert.deepEqual(stalledSample(0), { x: start, y: ordinate(start) });
  assert.deepEqual(stalledSample(1), { x: end, y: ordinate(end) });
  assert.ok(stalledSample(0.25).x > stalledSample(0.5).x);
  assert.ok(stalledSample(0.25).x > stalledSample(0.75).x);
  for (let i = 0; i <= 100; i++) {
    const { x, y } = stalledSample(i / 100);
    assert.ok(Math.hypot(x - start, y - ordinate(start)) < 0.13);
  }
});

test("IRIS height matches the magnitude of the denoising velocity in the plane", () => {
  for (const k of [-0.38, -0.15, 0, 0.15, 0.38]) {
    for (let x = -0.45; x <= 0.45; x += 0.025) {
      const vx = horizontalVelocity(x, k);
      const vy = ((ordinate(x + 1e-5, k) - ordinate(x - 1e-5, k)) / 2e-5) * vx;
      assert.ok(Math.abs(Math.hypot(vx, vy) - magnitude(x, ordinate(x, k))) < 1e-8);
    }
  }
});

test("the cold front crosses the whole relief monotonically and leaves both static slider limits intact", () => {
  const speed = 1 - exampleCooldown / 100;
  for (let j = -10; j <= 10; j++) {
    let previousArrival = 0;
    for (let i = -10; i <= 10; i++) {
      const x = i / 20,
        y = j / 20;
      const arrival = breezeArrival(x, y);
      assert.ok(arrival > previousArrival);
      previousArrival = arrival;
      assert.equal(fieldGain(x, y, 0, -1), 0);
      assert.equal(fieldGain(x, y, 1, -1), 1);
      assert.equal(fieldGain(x, y, speed, 0.001), 1);
      let prev = 1;
      for (let step = 1; step <= 100; step++) {
        const gain = fieldGain(x, y, speed, step / 100);
        assert.ok(gain <= prev + 1e-12 && gain >= speed - 1e-12);
        prev = gain;
      }
      assert.ok(Math.abs(fieldGain(x, y, speed, 0.999) - speed) < 1e-12);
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

test("the terrain arrows match the local speed of each streamline", () => {
  for (const { x, k, dx } of fieldSamples) {
    const slope = (ordinate(x + 1e-6, k) - ordinate(x - 1e-6, k)) / 2e-6;
    const length = Math.hypot(dx, dx * slope);
    assert.ok(Math.abs(length - arrowScale * magnitude(x, ordinate(x, k))) < 1e-9);
  }
});
