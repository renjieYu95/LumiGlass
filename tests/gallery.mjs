import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    process.env.SOFTWARE ? "--disable-webgl" : "--enable-unsafe-swiftshader",
  ],
});
const p = await browser.newPage({ viewport: { width: 1280, height: 820 } });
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
const shot = async (name) => {
  await p.waitForTimeout(350);
  await p.screenshot({
    path:
      "test-results/" + (process.env.SOFTWARE ? "soft-" : "") + name + ".png",
  });
};
await p.click("#animals");
await shot("library");
assert.equal(await p.locator("#species button").count(), 56);
await p.getByText("家养", { exact: true }).click();
assert.equal(await p.locator("#species button:visible").count(), 11);
await p.getByText("猫", { exact: true }).click();
for (let i = 0; i < 8; i++) {
  await p.selectOption("#shape", String(i));
  await shot("glass" + i);
}
await p.setViewportSize({ width: 390, height: 844 });
await p.click("#animals");
await p.getByText("水生", { exact: true }).click();
await shot("water");
await p.getByText("海豚", { exact: true }).click();
await shot("dolphin");
await p.click("#reset");
assert.equal(await p.inputValue("#shape"), "0");
assert.deepEqual(errors, []);
await browser.close();
