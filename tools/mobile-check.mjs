// Real pointer sequences on a touch-emulated Chrome viewport. Separate from
// timing tests because screenshots and deliberate frame throttling interfere.
import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
import fs from "node:fs";

const server = await preview({ preview: { host: "127.0.0.1", port: 4533, strictPort: true } });
const b = await chromium.launch({ channel: "chrome" });
fs.mkdirSync(".qa", { recursive: true });
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(() => {
    const next = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = fn => window.slow ? next(() => next(fn)) : next(fn);
  });
  const session = await page.context().newCDPSession(page);
  const snap = id => page.screenshot({ path: ".qa/mobile-" + id + ".jpg", quality: 90 });
  const tap = id => page.tap("#" + id, { timeout: 10000 });
  const width = () => page.evaluate(() => document.querySelector("#world canvas").width);
  const touch = (type, touchPoints) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints });
  async function center(id, pointer) {
    const rect = await page.locator("#" + id).boundingBox();
    assert(rect, id + " missing");
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    assert(await page.evaluate(({ id, x, y }) =>
      document.getElementById(id).contains(document.elementFromPoint(x, y)), { id, x, y }),
      id + " obscured");
    return { x, y, id: pointer };
  }
  await page.goto("http://127.0.0.1:4533/");
  await page.waitForSelector("#tara");
  await snap("selection");
  await tap("tara");
  await tap("skip");
  await page.waitForSelector("#accept");
  await snap("call");
  await tap("ignore");
  await tap("audio");
  assert(await page.locator("#audio.muted").count());
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(400);
  await tap("fly");
  await page.waitForSelector('#fly[aria-pressed="true"]');
  const before = await width();
  const stick = await center("stick", 1), rise = await center("rise", 2);
  const aim = { x: 413, y: 182, id: 3 };
  const heading = () => page.locator("#ticks").evaluate(e => e.style.transform);
  const original = await heading();
  await touch("touchStart", [stick]);
  await touch("touchStart", [stick, rise]);
  await touch("touchStart", [stick, rise, aim]);
  stick.y -= 32;
  aim.x += 62;
  await touch("touchMove", [stick, rise, aim]);
  await page.waitForTimeout(620);
  assert.notEqual(await heading(), original, "camera ignored concurrent touch");
  assert(await page.locator("#stick div").evaluate(e => !!e.style.transform));
  await snap("flight");
  await touch("touchCancel", []);
  await page.waitForFunction(() => !document.querySelector("#stick div").style.transform);
  await tap("view");
  await tap("view");
  await tap("mapBtn");
  await page.waitForSelector("#map");
  await tap("close");
  await tap("pause");
  await tap("resume");
  await page.evaluate(() => window.slow = true);
  await page.waitForFunction(n => document.querySelector("#world canvas").width < n,
    before, { timeout: 10000 });
  console.log("PASS adaptive resolution", before, "to", await width());
  await page.evaluate(() => window.slow = false);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  await snap("portrait");
  for (const id of ["stick", "fly", "cast", "pause"]) await center(id, 1);
  await page.reload();
  await page.waitForSelector("#veer");
  assert(await page.locator("#audio.muted").count());
  assert(await page.isHidden("#retry"));
  assert.deepEqual(errors, []);
  console.log("PASS mobile launch, rotation, multi-touch, cancellation, view, map, pause, mute reload");
} finally {
  await b.close();
  server.httpServer.close();
}
