import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { PNG } from "pngjs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    process.env.SOFTWARE ? "--disable-webgl" : "--enable-unsafe-swiftshader",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 1320, height: 850 } });
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text());
    }
  });
  mkdirSync("test-results", { recursive: true });
  await p.goto(process.env.URL || "http://localhost:3000");
  p.setDefaultTimeout(8000);
  const shot = async (name) => {
    await p.waitForTimeout(350);
    return PNG.sync.read(
      await p.screenshot({
        path:
          "test-results/" +
          (process.env.SOFTWARE ? "soft-" : "") +
          name +
          ".png",
      }),
    );
  };
  await p.click("[data-id=galaxy]");
  await p.click("#spatial");
  await shot("slab");
  await p.click("#round");
  assert.equal(await p.inputValue("#shape"), "7");
  assert.equal(await p.locator("#models button").count(), 6);
  for (let i = 0; i < 6; i++) {
    await p.locator("#models button").nth(i).click();
    await shot("model" + i);
  }
  await p.click("#flat");
  assert.equal(
    await p.locator("[data-id=galaxy]").getAttribute("aria-pressed"),
    "true",
  );
  await p.click("#spatial");
  assert.equal(await p.locator("#models .selected").innerText(), "三叶结");
  await p.click("#turn");
  const a = await shot("angleA");
  await p.waitForTimeout(800);
  const b = await shot("angleB");
  let difference = 0;
  for (let y = 230; y < 580; y++)
    for (let x = 300; x < 620; x++) {
      const i = (y * a.width + x) * 4;
      difference += Math.abs(a.data[i + 1] - b.data[i + 1]);
    }
  assert(difference > 100000);
  await p.click("#turn");
  await p.click("#light");
  await p.waitForTimeout(1300);
  await shot("modelOff");
  await p.click("#reset");
  assert.equal(await p.locator("#flat").getAttribute("aria-pressed"), "true");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click("#spatial");
  await shot("mobile3D");
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
