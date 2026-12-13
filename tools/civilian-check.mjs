// Run against Vite with node tools/civilian-check.mjs [legacy|rig|blocked] [video]
import { chromium } from "playwright-core";
import fs from "node:fs";
const mode = process.argv[2] || "rig",
  video = process.argv.includes("video");
fs.mkdirSync(".qa", { recursive: true });
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (["warning", "error"].includes(m.type()))
      console.log(m.text().slice(0, 220));
  });
  if (mode === "blocked") await page.route("**/kabir.glb", (r) => r.abort());
  if (video)
    await page.route("**/main.ts*", async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        "if (!paused) frame(dt)",
        "if (!paused) frame(window.test?.capture > 0 ? 1/25 : dt)",
      );
      if (!body.includes("1/25")) throw Error("Missing game clock hook");
      await route.fulfill({ response, body });
    });
  await page.goto(
    (process.env.GAME_URL || "http://localhost:4188/") + "?civilian=" + mode,
  );
  await page.click("#veer");
  await page.click("#skip");
  await page.waitForSelector("#selection", { state: "hidden" });
  const metrics = await page.evaluate(async () => {
    const { scene, camera } = await import(
      performance
        .getEntriesByType("resource")
        .find((x) => x.name.includes("/world.ts")).name
    );
    const hero = scene.children.find(
      (n) =>
        n.isGroup &&
        Math.abs(n.position.y - 26.17) < 0.15 &&
        n.position.z === 40,
    );
    window.test = { scene, camera, hero, frames: [], times: [], stats: [] };
    scene.onAfterRender = (r) => {
      const t = window.test;
      t.times.push(performance.now());
      t.stats.push([
        r.info.render.calls,
        r.info.render.triangles,
        r.info.memory.textures,
      ]);
      if (t.capture > 0) {
        t.frames.push(r.domElement.toDataURL("image/jpeg", 0.9).split(",")[1]);
        t.capture--;
      }
    };
    const gl = document.querySelector("canvas").getContext("webgl2") || null;
    return {
      browser: navigator.userAgent,
      startMs: Math.round(performance.now()),
      gpu: gl?.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL,
      ),
    };
  });
  const snap = async (id) =>
    page.screenshot({ path: ".qa/" + mode + id + ".jpg", quality: 92 });
  const measure = async (id) => {
    await page.evaluate(() => {
      test.times = [];
      test.stats = [];
    });
    await page.waitForFunction(() => test.times.length >= 41, null, {
      timeout: 60000,
    });
    metrics[id] = await page.evaluate(() => {
      const ms = test.times
        .slice(1)
        .map((t, i) => Math.round(t - test.times[i]))
        .sort((a, b) => a - b);
      return {
        medianMs: ms[20],
        p95Ms: ms[37],
        callsTrisTextures: test.stats[20],
        heapMB: Math.round(performance.memory?.usedJSHeapSize / 1048576),
      };
    });
    await snap(id);
  };
  await page.click("#mapBtn");
  await page.click("#tour-marine");
  await page.evaluate(() => test.hero.position.set(8, 22, 183));
  await page.waitForFunction(() =>
    document.querySelector("#chapter").textContent.includes("GUIDED"),
  );
  await page.waitForFunction(
    () => !document.querySelector("#chapter").textContent.includes("GUIDED"),
  );
  if (mode === "rig")
    await page.waitForFunction(
      () => test.scene.getObjectByName("Kabir.GLB") !== undefined,
      null,
      { timeout: 12000 },
    );
  metrics.load = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((t) => /kabir.glb|basis_transcoder/.test(t.name))
      .map((t) => [
        t.name.split("/").pop(),
        t.decodedBodySize,
        Math.round(t.duration),
      ]),
  );
  await measure("Cart");
  console.log(metrics);
  const detailed = await page.evaluate(
    () => !!test.scene.getObjectByName("Kabir.GLB"),
  );
  if (detailed !== (mode === "rig")) throw Error("Unexpected model selection");
  if (mode !== "blocked") {
    await page.evaluate(() => {
      const { scene, camera } = test;
      const actor = scene.getObjectByName("Kabir");
      test.hero.visible = false;
      scene.onBeforeRender = () => {
        test.hero.visible = false;
        camera.position.copy(actor.position);
        camera.position.x -= 1.95;
        camera.position.y += 1.22;
        camera.position.z -= 0.7;
        camera.lookAt(actor.position.x, actor.position.y + 1, actor.position.z);
        camera.updateMatrixWorld();
      };
    });
    await page.waitForFunction(
      () => test.scene.getObjectByName("Kabir").userData.pose === "wave",
    );
    await page.waitForTimeout(800);
    await snap("Detail");
    if (video) {
      await page.evaluate(() => test.hero.position.set(0, 26.17, 40));
      await page.waitForFunction(
        () => !test.scene.getObjectByName("Kabir").visible,
      );
      await page.evaluate(() => {
        test.hero.position.set(8, 0.1, 183);
        test.capture = 150;
      });
      await page.waitForFunction(() => test.capture === 0, null, {
        timeout: 90000,
      });
    }
    await page.evaluate(() => {
      test.scene.onBeforeRender = () => {};
      test.hero.visible = true;
    });
  }
  {
    await page.evaluate(() => test.hero.position.set(0, 26.17, 40));
    await page.click("#phoneBtn");
    await page.click("#callback");
    await page.click("#accept");
    await page.keyboard.down("r");
    await page.waitForSelector("body.inRange", {
      state: "attached",
      timeout: 35000,
    });
    await page.keyboard.up("r");
    // Hold the same line of sight for both takes, clear of the balcony rail.
    await page.evaluate(() => {
      test.scene.onBeforeRender = () => {
        test.camera.position.set(10.45, 46.4, 5.05);
        test.camera.lookAt(13, 46.04, 4);
        test.camera.updateMatrixWorld();
      };
    });
    await measure("Balcony");
    if (video) {
      await page.evaluate(() => (test.capture = 50));
      await page.waitForFunction(() => test.capture === 0);
    }
    await page.evaluate(() => {
      test.scene.onBeforeRender = () => {};
    });
    await page.keyboard.press("e");
    await page.waitForTimeout(550);
    await measure("Carry");
    if (video) await page.evaluate(() => (test.capture = 50));
    await page.keyboard.down("r");
    await page.waitForSelector("body.inRange", {
      state: "attached",
      timeout: 30000,
    });
    await page.keyboard.up("r");
    await page.keyboard.press("e");
    await page.waitForTimeout(600);
    await snap("Safe");
    await page.waitForFunction(
      () => test.scene.getObjectByName("Kabir").userData.pose === "idle",
    );
    await page.evaluate(() => {
      const update = test.camera.updateMatrixWorld.bind(test.camera);
      test.camera.updateMatrixWorld = () => {
        test.camera.position.set(270, 35, -650);
        test.camera.lookAt(270, 0, -686);
        update();
      };
    });
    await measure("Station");
    console.log(metrics);
  }
  if (video && mode !== "blocked")
    await page.waitForFunction(() => test.capture === 0);
  if (video && mode !== "blocked")
    for (let i = 0; i < 250; i++)
      fs.writeFileSync(
        ".qa/" + mode + i + ".jpg",
        Buffer.from(await page.evaluate((i) => test.frames[i], i), "base64"),
      );
  if (errors.length) throw Error(errors.join("\n"));
  fs.writeFileSync(".qa/" + mode + ".json", JSON.stringify(metrics, null, 2));
} finally {
  await b.close();
}
