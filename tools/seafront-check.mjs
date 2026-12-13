import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
fs.mkdirSync(".qa", { recursive: true });
const mobile = process.argv.includes("--mobile");
const errors = [];
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage(
    mobile
      ? {
          viewport: { width: 852, height: 393 },
          isMobile: true,
          hasTouch: true,
        }
      : { viewport: { width: 920, height: 520 } },
  );
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 400));
  });
  await page.goto(process.env.GAME_URL || "http://localhost:4188/");
  const snap = async (name) => {
    await page.waitForTimeout(200);
    await page.screenshot({
      path: ".qa/" + (mobile ? "touch" : "desktop") + name + ".jpg",
      quality: 90,
    });
  };
  await page.click("#veer");
  await page.click("#skip");
  await page.waitForSelector("#selection", { state: "hidden" });
  page.on("response", (r) => {
    if (r.url().includes("/pa/"))
      console.log("announcement", r.url(), r.status());
  });
  await snap("newcity");

  await page.evaluate(async () => {
    const { scene } = await import(
      performance
        .getEntriesByType("resource")
        .find((x) => x.name.includes("/world.ts")).name
    );
    window.hero = scene.children.find(
      (n) =>
        n.isGroup &&
        Math.abs(n.position.y - 26.17) < 0.15 &&
        n.position.z === 40,
    );
  });
  await page.waitForFunction(async () => {
    const mod = async (file) =>
      import(
        performance
          .getEntriesByType("resource")
          .find((x) => x.name.includes("/" + file + ".ts")).name
      );
    const { scene } = await mod("world");
    window.life = await mod("life");
    return ["palm", "almond"].every(
      (id) =>
        scene.children.filter((c) => c.name === id + " fronds").length === 2,
    );
  });
  const waitUntil = async (fn) =>
    page.waitForFunction(fn, null, { timeout: 30000 });
  let visit = 0;
  for (const dest of ["marine", "necklace", "cafes", "marine"]) {
    await page.click("#mapBtn");
    await page.click("#tour-" + dest);
    // Start near the target to skip the long initial climb. Keep the actual descent and arrival controls.
    await page.evaluate(async (d) => {
      const { destinations } = await import(
        performance
          .getEntriesByType("resource")
          .find((x) => x.name.includes("/city.ts")).name
      );
      const { x, y, z } = destinations[d];
      hero.position.set(x, y + 20, z);
    }, dest);
    await page.waitForFunction(
      () => document.querySelector("#chapter").textContent.includes("GUIDED"),
      null,
      { timeout: 4000 },
    );
    await page.waitForFunction(
      () => !document.querySelector("#chapter").textContent.includes("GUIDED"),
      null,
      { timeout: 30000 },
    );
    await page.waitForTimeout(1100);
    await snap("view" + dest);
    console.log(
      dest,
      await page.locator("#area").innerText(),
      await page.locator("#goal").innerText(),
      await page.locator("#altitude").innerText(),
    );

    if (dest === "marine") {
      assert.match(await page.locator("#goal").innerText(), /BHEL PURI/);
      if (!visit++) {
        await page.keyboard.press("e");
        assert.match(await page.locator("#notice").textContent(), /topped up/);
        if (!mobile) {
          // Look for a safe opening to walk backwards across both carriageways.
          await waitUntil(() =>
            life.traffic
              .filter((v) => Math.abs(v.x) < 7)
              .every(
                (v) =>
                  Math.abs(
                    v.z +
                      (v.dir * 8.7 * (hero.position.x - v.x)) / 9 -
                      hero.position.z,
                  ) > (v.bus ? 6 : 4),
              ),
          );
          await page.keyboard.down("s");
          await waitUntil(() => hero.position.x < -9.2);
          await page.keyboard.up("s");
          console.log(
            "crossed",
            await page.evaluate(() => hero.position.toArray()),
          );
          await snap("promenade");
          await page.keyboard.press("f");
          await page.keyboard.down("Space");
          await waitUntil(() => hero.position.y > 7);
          await page.keyboard.up("Space");
          await page.keyboard.down("w");
          await page.keyboard.down("r");
          await waitUntil(() => hero.position.x > 4);
          await page.keyboard.up("r");
          await page.keyboard.up("w");
          console.log(
            "boosted back",
            await page.evaluate(() => hero.position.toArray()),
          );
        }
      }
    }

    if (dest === "cafes" || dest === "airport" || dest === "churchgate") {
      await page.click("#timeKey");
      console.log(await page.locator("#timeKey").textContent());
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
