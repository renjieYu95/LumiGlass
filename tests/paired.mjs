import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    process.env.SOFTWARE ? "--disable-webgl" : "--enable-unsafe-swiftshader",
  ],
});
try {
  mkdirSync("test-results", { recursive: true });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 840 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(process.env.URL || "http://localhost:3000");
  page.setDefaultTimeout(12000);
  const shot = async (name) => {
    await page.waitForTimeout(400);
    return page.screenshot({
      path:
        "test-results/" +
        (process.env.SOFTWARE ? "software-" : "") +
        name +
        ".png",
    });
  };
  await page.selectOption("#shape", "7");
  await page.locator("#wave").press("ArrowRight");
  await page.click("#animals");
  await page.getByRole("button", { name: "鹿", exact: true }).click();
  const flat = await shot("deer-flat");
  await page.click("#spatial");
  assert.equal(await page.locator("#animals span").textContent(), "鹿");
  assert.equal(await page.inputValue("#wave"), "491");
  assert.equal(await page.inputValue("#shape"), "7");
  const spatial = await shot("deer-spatial");
  assert(!flat.equals(spatial));
  await page.click("#animals");
  await page.getByRole("button", { name: "鹰", exact: true }).click();
  await shot("eagle");
  await page.click("#flat");
  assert.equal(await page.locator("#animals span").textContent(), "鹰");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click("#spatial");
  await page.click("#animals");
  await page.getByRole("button", { name: "章鱼", exact: true }).click();
  await shot("octopus");
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390);
  await page.click("#flat");
  assert.equal(await page.locator("#animals span").textContent(), "章鱼");
  await page.click("#reset");
  assert.equal(await page.locator("#animals span").textContent(), "动物图鉴");
  assert.equal(
    await page.locator("#classic .selected").getAttribute("data-id"),
    "butterfly",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
