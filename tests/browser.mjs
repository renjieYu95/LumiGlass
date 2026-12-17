import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("test-results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1360, height: 840 } });
const errors = [];
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) {
    console.log(m.text());
    if (m.type() === "error") errors.push(m.text());
  }
});
page.on("pageerror", (e) => {
  errors.push(e);
  console.log(e);
});
await page.goto(process.env.URL || "http://localhost:3000");
async function shot(name) {
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "test-results/" + name + ".png" });
}
await shot("start");
import assert from "node:assert/strict";
import { PNG } from "pngjs";
import { readFileSync } from "node:fs";
function change(a, b) {
  const A = PNG.sync.read(readFileSync("test-results/" + a + ".png")),
    B = PNG.sync.read(readFileSync("test-results/" + b + ".png"));
  let sum = 0;
  for (let y = 180; y < 700; y++)
    for (let x = 155; x < 850; x++) {
      const i = (y * A.width + x) * 4;
      sum += Math.abs(A.data[i + 1] - B.data[i + 1]);
    }
  console.log(a, b, sum);
  return sum;
}
const click = (s) => page.locator(s).click();
const set = async (id, value) =>
  page.locator("#" + id).evaluate((el, v) => {
    el.value = v;
    el.dispatchEvent(new Event("input"));
  }, value);
await click("#light");
await shot("off");
await page.mouse.move(460, 390);
await page.mouse.down();
await page.mouse.move(315, 405, { steps: 5 });
await page.mouse.up();
await shot("side-off");
await click("#light");
await shot("side-on");
await page.mouse.move(450, 410);
await page.mouse.wheel(0, 240);
await shot("zoom");
await click("#home");
await set("angle", -65);
await shot("weak");
await click("#reset");
await set("strength", 8);
await shot("dim");
await click("#reset");
await set("wave", 565);
await click("#rays");
await shot("rays");
await click("#reset");
await click("[data-id=galaxy]");
await shot("galaxy");
await click("#light");
await click("#inspect");
await shot("inspect");
await page.locator("#file").setInputFiles("test-results/start.png");
await page.waitForSelector("[data-id=upload].selected");
await shot("upload");
await click("#reset");
await page.setViewportSize({ width: 390, height: 844 });
await shot("mobile");
assert.equal(await page.evaluate(() => document.body.scrollWidth), 390);
assert.equal(await page.locator("#angle").inputValue(), "30");
assert.equal(await page.locator("#light").isChecked(), true);
assert.deepEqual(errors, []);
assert(change("start", "off") > 500000);
assert(change("side-on", "side-off") > 300000);
assert(change("side-on", "zoom") > 300000);
function highlights(name) {
  const { data, width } = PNG.sync.read(
    readFileSync("test-results/" + name + ".png"),
  );
  let total = 0;
  for (let y = 290; y < 570; y++)
    for (let x = 345; x < 680; x++)
      if (data[(y * width + x) * 4 + 1] > 160) total++;
  console.log(name, total);
  return total;
}
const bright = highlights("start");
assert(bright > 3000);
for (const name of ["weak", "dim", "off"])
  assert(highlights(name) < bright * 0.2);
assert(change("inspect", "upload") > 300000);
await browser.close();
