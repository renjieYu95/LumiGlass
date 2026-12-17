import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  await page.goto(process.env.URL || "http://localhost:3000");
  const result = await page.evaluate(async () => {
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
    for (const animal of [...animals, { id: "butterfly" }, { id: "galaxy" }]) {
      const points = animal.path
        ? relief(animal.path, 3000)
        : generate(animal.id, 3000);
      for (const model of models) {
        for (const [x, y, z, w] of model.fit(points)) {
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
  assert.equal(result, 464);
  console.log(result, "combinations passed");
} finally {
  await browser.close();
}
