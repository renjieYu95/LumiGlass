import { PNG } from "pngjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

function image(label, state) {
  return PNG.sync.read(readFileSync("test-results/" + label + "/" + state + ".png"));
}
const [base, candidate] = process.argv.slice(2);
for (const backend of [0, 1]) {
  for (const scene of ["start", "model1", "model2", "model3"]) {
    const state = backend + "-" + scene;
    const a = image(base, state);
    const b = image(candidate, state);
    assert.equal(a.width, b.width);
    assert.equal(a.height, b.height);
    let sum = 0;
    let max = 0;
    for (let i = 0; i < a.data.length; i++) {
      const error = Math.abs(a.data[i] - b.data[i]);
      max = Math.max(max, error);
      sum += error;
    }
    console.log(state, "maximum", max, "mean", (sum / a.data.length).toFixed(6));
  }
}
