// Run on the Vite development server. Pass blocked to exercise the local wardrobe.
import fs from "node:fs";
fs.mkdirSync(".qa", { recursive: true });
const blocked = process.argv.includes("blocked"),
  errors = [];
import { chromium } from "playwright-core";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1120, height: 640 } });
  p.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      console.log(m.text().slice(0, 1200));
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text());
  });
  if (blocked) await p.route("**/characters/*.glb", (r) => r.abort());
  await p.goto(process.env.GAME_URL || "http://localhost:4188/");
  await p.click("#tara");
  await p.click("#skip");
  await p.waitForSelector("#selection", { state: "hidden" });
  await p.evaluate(async () => {
    const { scene, camera } = await import(
      performance
        .getEntriesByType("resource")
        .find((x) => x.name.includes("/world.ts")).name
    );
    window.stageScene = scene;
    window.avatar = scene.children.find(
      (n) =>
        n.isGroup &&
        Math.abs(n.position.y - 26.17) < 0.16 &&
        n.position.z === 40,
    );
    const old = camera.updateMatrixWorld.bind(camera);
    window.setView = (x, y, z, u, v, w) => {
      camera.updateMatrixWorld = () => {
        avatar.visible = false;
        camera.position.set(x, y, z);
        camera.lookAt(u, v, w);
        old();
      };
      scene.onAfterRender = (r) =>
        (window.calls = [r.info.render.calls, r.info.render.triangles]);
    };
  });
  await p.keyboard.press("v");
  await p.waitForFunction(() => !avatar.visible);
  await p.keyboard.press("v");
  await p.waitForFunction(() => avatar.visible);
  for (const [which, view] of Object.entries({
    platform: [271.8, 1.55, 206, 272, 1.34, 195],
    market: [7, 1.6, 1, 8, 1.29, 7],
    shop: [8, 1.55, 183, 12, 1.6, 184],
    line: [267, 1.52, 212, 267, 1.19, 220],
    street: [7, 1.8, -2, 11, 1.1, 9],
    airport: [155, 1.5, -333, 182, 1.1, -333],
    skycity: [80, 1.6, -659, 105, 1.2, -659],
  })) {
    await p.evaluate((view) => {
      setView(...view);
      if (view[2] === 183) avatar.position.set(8, 0.1, 183);
    }, view);
    await p.waitForTimeout(which === "platform" ? 2900 : 800);
    if (await p.isVisible("#ignore")) await p.click("#ignore");
    const result = await p.evaluate(() => [
      calls,
      stageScene.children
        .filter(
          (m) =>
            m.isInstancedMesh &&
            m.visible &&
            m.count > 0 &&
            m.geometry.attributes.phase,
        )
        .map((m) => [m.name, m.count]),
    ]);
    console.log(which, result);
    const local = result[1].filter(
      ([label]) => label === "Sari" || label === "Kurta",
    );
    if (
      !result[1].length ||
      (blocked
        ? local.length !== result[1].length
        : local.length === result[1].length)
    )
      errors.push("Check " + which);

    await p.screenshot({
      path: ".qa/" + (blocked ? "fallback" : "") + which + "4.jpg",
      quality: 92,
    });
  }
  if (errors.length) throw Error(errors.join("\n"));
} finally {
  await b.close();
}
