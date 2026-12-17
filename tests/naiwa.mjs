import { PNG } from "pngjs";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    process.env.SOFTWARE ? "--disable-webgl" : "--enable-unsafe-swiftshader",
  ],
});
try {
  mkdirSync("test-results", { recursive: true });
  function golden(buffer) {
    const { data, width } = PNG.sync.read(buffer);
    let n = 0;
    for (let y = 190; y < 660; y++)
      for (let x = 220; x < 750; x++) {
        const i = (y * width + x) * 4;
        if (data[i] > 152 && data[i + 1] > 95 && data[i + 2] < 90) n++;
      }
    return n;
  }
  const p = await browser.newPage({ viewport: { width: 1320, height: 850 } });
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text());
      errors.push(m.text());
    }
  });
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.click("#spatial");
  await p.click("#naiwa");
  await p.click("#round");
  for (let i = 0; i < 4; i++) {
    await p.selectOption("#pose", { index: i });
    await p.waitForTimeout(400);
    const shot = await p.screenshot({
      path:
        "test-results/" +
        (process.env.SOFTWARE ? "soft-" : "") +
        "frog" +
        i +
        ".png",
    });
    assert(golden(shot) > 4000, "missing gold on pose " + i);
  }
  for (let i = 0; i < 4; i++) {
    await p.selectOption("#pose", { index: i });
    if (i === 0) await p.click("#mono");
    await p.waitForTimeout(350);
    const shot = await p.screenshot({
      path:
        "test-results/" +
        (process.env.SOFTWARE ? "soft-" : "") +
        "mono" +
        i +
        ".png",
    });
    assert(golden(shot) < 50);
    const { data, width } = PNG.sync.read(shot);
    let lit = 0;
    for (let y = 280; y < 610; y++)
      for (let x = 360; x < 620; x++) {
        const k = (y * width + x) * 4;
        if (data[k + 1] > 155 && data[k + 2] > 195) lit++;
      }
    assert(lit > 100, "missing microdots on pose " + i);
  }
  await p.selectOption("#shape", "1");
  await p.click("#painted");
  assert.equal(await p.inputValue("#shape"), "1");
  assert.equal(await p.inputValue("#pose"), "抱头惊讶");
  await p.selectOption("#shape", "7");
  await p.click("#light");
  await p.waitForTimeout(1300);
  assert(golden(await p.screenshot()) < 50, "gold visible when off");
  await p.locator("#wave").press("End");
  await p.click("#light");
  await p.waitForTimeout(900);
  assert(
    golden(await p.screenshot()) < 500,
    "expected weak wavelength response",
  );
  await p.click("#restore");
  await p.waitForTimeout(400);
  assert(golden(await p.screenshot()) > 4000, "palette did not recover");
  assert.equal(await p.inputValue("#wave"), "490");
  assert(await p.isChecked("#light"));
  await p.click("#flat");
  await p.click("#spatial");
  assert.equal(await p.inputValue("#pose"), "抱头惊讶");
  await p.click("#models button");
  assert(!(await p.isVisible("#frogTools")));
  await p.click("#reset");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click("#spatial");
  await p.click("#naiwa");
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
