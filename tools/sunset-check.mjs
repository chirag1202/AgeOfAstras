import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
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
  const video = process.argv.includes("--video");
  const frames = [];
  const session = await page.context().newCDPSession(page);
  if (video) {
    session.on("Page.screencastFrame", ({ metadata, data, sessionId }) => {
      frames.push({ time: metadata.timestamp, data });
      void session
        .send("Page.screencastFrameAck", { sessionId })
        .catch(() => {});
    });
    await session.send("Page.startScreencast", {
      format: "jpeg",
      quality: 91,
      everyNthFrame: 1,
    });
  }
  await page.waitForSelector("#accept", { timeout: 60000 });
  await snap("call");
  if (video) await page.waitForTimeout(1150);
  await tap("accept");
  for (const phase of ["pick", "carry"]) {
    if (mobile) await tap("boost");
    else await page.keyboard.down("r");
    let arrived = false;
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(740);
      const status = await page.evaluate(() => [
        ...hero.position.toArray().map((n) => +n.toFixed(1)),
        document.querySelector("#detail").innerText,
        document.body.classList.contains("inRange"),
      ]);
      console.log(phase, ...status);
      if (i === 3) await snap(phase + "route");
      if (status.at(-1)) {
        arrived = true;
        break;
      }
    }
    if (!mobile) await page.keyboard.up("r");
    await page.waitForTimeout(550);
    await snap(phase);
    assert(arrived);
    if (mobile) await tap("cast");
    else await page.keyboard.press("e");
    await page.waitForTimeout(650);
  }
  await page.waitForFunction(() => save.rescues === 1);
  await snap("safe");
  assert.deepEqual(errors, []);
  if (video) {
    await page.waitForTimeout(1050);
    await session.send("Page.stopScreencast");
    console.log(frames.length, "frames");
    let manifest = "";
    frames.forEach(({ time, data }, i) => {
      const file = tag + "clip" + i + ".jpg";
      fs.writeFileSync(".qa/" + file, Buffer.from(data, "base64"));
      manifest +=
        "file " +
        file +
        "\nduration " +
        (frames[i + 1] ? Math.max(0.001, frames[i + 1].time - time) : 0.04) +
        "\n";
    });
    fs.writeFileSync(".qa/" + tag + "capture.txt", manifest);
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      ".qa/" + tag + "capture.txt",
      "-vf",
      "scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=25",
      "-pix_fmt",
      "yuv420p",
      "-c:v",
      "libx264",
      "-crf",
      "17",
      "-movflags",
      "+faststart",
      ".qa/" + tag + "-sunset.mp4",
    ]);
  }
} finally {
  await browser.close();
}
