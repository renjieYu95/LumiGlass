import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chromium } from "playwright";

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const software of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1000, height: 720 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(forceCanvas => {
      if (forceCanvas) {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
          return kind === "webgl2" ? null : get.call(this, kind, ...args);
        };
      }
      const request = window.requestAnimationFrame.bind(window);
      window.metrics = { frames: 0, axis: 0 };
      window.requestAnimationFrame = callback => request(time => {
        window.metrics.frames++;
        callback(time);
      });
    }, software);
    await page.goto(process.env.URL || "http://127.0.0.1:3000");
    await page.waitForSelector("#view");
    await page.waitForTimeout(2000);
    const webGL = await page.locator("#view").evaluate(canvas => Boolean(canvas.getContext("webgl2")));
    assert.equal(webGL, !software);
    await page.evaluate(() => {
      new MutationObserver(records => { window.metrics.axis += records.length; })
        .observe(document.querySelector("#axis"), { subtree: true, attributes: true });
    });
    const measure = ms => page.evaluate(async duration => {
      window.metrics = { frames: 0, axis: 0 };
      await new Promise(resolve => setTimeout(resolve, duration));
      return window.metrics;
    }, ms);
    const snapshot = async () => createHash("sha256")
      .update(await page.locator("#view").screenshot()).digest("hex").slice(0, 16);
    const idle = await measure(3000);
    const initial = await snapshot();
    await page.click("#light");
    const fade = await measure(2200);
    const dark = await snapshot();
    assert.notEqual(dark, initial);
    await page.click("#light");
    await page.waitForTimeout(2200);
    assert.equal(await snapshot(), initial);
    await page.click("#spatial");
    await page.waitForTimeout(500);
    await page.locator("#turn").setChecked(true, { force: true });
    await page.waitForTimeout(600);
    const axisStyle = () => page.locator("#axis i").first().getAttribute("style");
    const rotatingAxis = await axisStyle();
    const rotating = await snapshot();
    await page.waitForTimeout(650);
    assert.notEqual(await snapshot(), rotating);
    assert.notEqual(await axisStyle(), rotatingAxis);
    await page.locator("#turn").setChecked(false, { force: true });
    await page.waitForTimeout(3200);
    const stopped = await measure(1000);
    await page.click("#reset");
    await page.waitForTimeout(1600);
    assert.equal(await snapshot(), initial);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ software, idle, fade, stopped, initial, dark }));
    if (!process.env.MEASURE_BASELINE) {
      assert.equal(idle.frames, 0);
      assert.equal(stopped.frames, 0);
      assert.equal(fade.axis, 0);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
