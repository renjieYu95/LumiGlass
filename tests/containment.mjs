import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  await page.goto(process.env.URL || "http://localhost:3000");
  const result = await page.evaluate(async () => {
    const { volume, models: spatial } = await import("/src/volume.ts");
    const { naiwa, poses } = await import("/src/naiwa.ts");
    const { animal3D } = await import("/src/fauna.ts");
    const { solid } = await import("/src/solids.ts");
    const { relief } = await import("/src/animals.ts");
    const { default: animals } = await import("/src/animals.json");
    const { generate } = await import("/src/patterns.ts");
    const models = [6, 6, 4, 8, 12, 20, 8, 0].map((faces, i) => {
      const model = solid(i);
      if (model.planes.length !== faces) throw Error("face count " + i);
      return model;
    });
    let cases = 0;
    for (const animal of [
      ...poses.flatMap((id) => [{ id }, { id, mono: true }]),
      ...animals,
      ...animals.map((a) => ({ ...a, paired: true })),
      { id: "butterfly" },
      { id: "galaxy" },
      ...spatial.map((id) => ({ id })),
    ]) {
      const i = spatial.indexOf(animal.id);
      const points = poses.includes(animal.id)
        ? naiwa(poses.indexOf(animal.id), 46000, animal.mono)
        : animal.paired
          ? animal3D(animal, 6000)
          : i >= 0
            ? volume(i, 46000)
            : animal.path
              ? relief(animal.path, 3000)
              : generate(animal.id, 3000);
      if (i >= 0 || animal.paired) {
        for (let dim = 0; dim < 3; dim++) {
          const values = points.map((p) => p[dim]);
          if (
            Math.max(...values) - Math.min(...values) <
            (animal.paired ? 0.24 : 0.7)
          )
            throw Error(animal.id + " lacks depth");
        }
      }
      for (const model of models) {
        for (const [x, y, z, w] of model.fit(
          points,
          poses.includes(animal.id) ? 0.86 : 1,
        )) {
          if (
            !Number.isFinite(x + y + z + w) ||
            w <= 0 ||
            (model.sphere
              ? Math.hypot(x, y, z) >= 1.76
              : model.planes.some((p) => p.x * x + p.y * y + p.z * z >= p.w))
          )
            throw Error(animal.id);
        }
        cases++;
      }
    }
    return cases;
  });
  assert.equal(result, 1024);
  console.log(result, "combinations passed");
} finally {
  await browser.close();
}
