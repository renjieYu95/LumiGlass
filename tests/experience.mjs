import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const longRotation = process.env.LONG_ROTATION === "1";
const label = process.argv[2] || "current";
const output = "test-results/" + label;
mkdirSync(output, { recursive: true });
const server = createServer(async (req, res) => {
  const path = req.url === "/" ? "/index.html" : req.url;
  if (!/^\/(index\.html|assets\/[\w.-]+)$/.test(path)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const type = path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : "text/html";
    res.setHeader("Content-Type", type);
    res.end(await readFile("dist" + path));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const software of longRotation ? [true] : [false, true]) {
    for (let trial = 0; trial < 3; trial++) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 720 } });
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.addInitScript(canvasOnly => {
        if (canvasOnly) {
          const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
            return kind === "webgl2" ? null : original.call(this, kind, ...args);
          };
        }
        const request = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = callback => request(time => {
          callback(time);
          if (!window.firstFrame && document.querySelector("#axis i")?.style.transform) {
            request(() => { window.firstFrame ??= performance.now(); });
          }
        });
      }, software);
      await page.goto("http://127.0.0.1:" + server.address().port);
      await page.waitForFunction(() => window.firstFrame > 0);
      const view = page.locator("#view");
      assert.equal(await view.evaluate(el => Boolean(el.getContext("webgl2"))), !software);
      const capture = async name => {
        if (trial === 0) await view.screenshot({ path: output + "/" + Number(software) + "-" + name + ".png" });
      };
      await capture("start");
      const changes = [];
      for (const index of [-1, 1, 2, 0, 1, 2, 0]) {
        const elapsed = await page.evaluate(async i => {
          const button = i < 0 ? document.querySelector("#spatial") : document.querySelectorAll("#models button")[i];
          const start = performance.now();
          button.click();
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          if (button.getAttribute("aria-pressed") !== "true") throw Error("Selection failed");
          return performance.now() - start;
        }, index);
        changes.push(elapsed);
        if (changes.length <= 3) await capture("model" + changes.length);
      }
      const intervals = await page.evaluate(async samples => {
        const turn = document.querySelector("#turn");
        const axis = document.querySelector("#axis i");
        const before = axis.style.transform;
        turn.click();
        const times = [];
        for (let i = 0; i < samples + 5; i++) {
          await new Promise(resolve => requestAnimationFrame(resolve));
          times.push(performance.now());
        }
        turn.click();
        if (axis.style.transform === before) throw Error("Rotation stalled");
        return times.slice(5).map((time, i) => time - times[i + 4]);
      }, longRotation ? 160 : 32);
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ label, software, trial, load: await page.evaluate(() => window.firstFrame), changes, intervals }));
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
