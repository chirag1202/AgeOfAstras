import { chromium } from "playwright-core";
import fs from "node:fs";
import assert from "node:assert/strict";
const mobile = process.argv.includes("--mobile"),
  tag = mobile ? "touch" : "desktop";
fs.mkdirSync(".qa", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 780, height: 360 }
      : { width: 900, height: 510 },
    hasTouch: mobile,
    isMobile: mobile,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text().slice(0, 240));
      errors.push(m.text());
    }
  });
  const tap = async (id) =>
    mobile ? page.tap("#" + id) : page.click("#" + id);
  const snap = async (id) =>
    page.screenshot({ path: ".qa/" + tag + id + ".jpg", quality: 92 });
  await page.goto(process.env.GAME_URL || "http://localhost:4188/");
  await tap(mobile ? "tara" : "veer");
  await tap("skip");
  await page.waitForSelector("#selection", { state: "hidden" });
  await page.evaluate(async () => {
    const mod = async (file) =>
      import(
        performance
          .getEntriesByType("resource")
          .find((x) => x.name.includes("/" + file + ".ts")).name
      );
    const { scene } = await mod("world");
    window.hero = scene.children.find(
      (g) =>
        g.isGroup &&
        g.position.z === 40 &&
        g.position.y > 26 &&
        g.position.y < 26.32,
    );
    window.save = (await mod("platform")).save;
  });

  await page.evaluate(async () => {
    const mod = async (file) =>
      import(
        performance
          .getEntriesByType("resource")
          .find((x) => x.name.includes("/" + file + ".ts")).name
      );
    window.surf = (await mod("surfaces")).surface;
    window.ferry = (await mod("world")).scene.getObjectByName("Back Bay ferry");
    window.bridge = (await mod("city")).deckPoint(139, 3.07);
  });
  await page.waitForSelector("#accept", { timeout: 60000 });
  await tap("ignore");
  for (const [name, x, z, min] of [
    ["roof", 23, -1, 77],
    ["cart", 12, 184, 2.87],
    ["bridge", 0, 0, 6.4],
    ["ferry", 0, 0, 2.83],
    ["sea", -171, 203, -1],
  ]) {
    const floor = await page.evaluate(
      ([name, x, z]) => {
        const pt =
          name === "bridge"
            ? bridge
            : name === "ferry"
              ? ferry.position
              : { x, z };
        const y = surf(pt.x, pt.z, 150).height;
        hero.position.set(pt.x, (isFinite(y) ? y : 0) + 3, pt.z);
        if (!document.body.classList.contains("airborne"))
          document.getElementById("fly").click();
        document.getElementById("fly").click();
        return y;
      },
      [name, x, z],
    );
    await page.waitForTimeout(2400);
    const [height, flying, error] = await page.evaluate(() => [
      hero.position.y,
      document.body.classList.contains("airborne"),
      hero.position.distanceTo(ferry.position),
    ]);
    console.log(name, floor, height, flying, error);
    await snap(name);
    if (name === "sea") {
      assert(flying);
      continue;
    }
    assert(floor >= min - 0.08 && height >= min - 0.1 && !flying);
    if (name === "ferry") assert(error < 3.2);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
