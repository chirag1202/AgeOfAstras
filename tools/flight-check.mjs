// Build first. Run with --pairs=5 for repeated fresh Chrome + repeat visits.
// Touch is emulated on the host GPU. No SDK, screenshots or real account.
import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
import fs from "node:fs";

const pairs = Number(process.argv.find(x => x.startsWith("--pairs="))?.split("=")[1] ?? 1);
assert(Number.isInteger(pairs) && pairs > 0 && pairs <= 50);
const server = await preview({ preview: { host: "127.0.0.1", port: 4532, strictPort: true } });
const output = ".qa/flight-" + Date.now();
fs.mkdirSync(output, { recursive: true });
console.log(output);

function instrument() {
  let draws = 0, triangles = 0, links = 0, diagnostics = 0;
  let previous, gl;
  const frames = [];
  const proto = WebGL2RenderingContext.prototype;
  for (const name of ["drawArrays", "drawElements", "drawArraysInstanced",
    "drawElementsInstanced", "linkProgram", "getProgramInfoLog"]) {
    const original = proto[name];
    proto[name] = function (...args) {
      gl = this;
      if (name === "linkProgram") links++;
      else if (name === "getProgramInfoLog") {
        const start = performance.now();
        const result = original.apply(this, args);
        diagnostics += performance.now() - start;
        return result;
      } else {
        draws++;
        if (args[0] === this.TRIANGLES) {
          const count = args[name.includes("Arrays") ? 2 : 1];
          triangles += count * (name.endsWith("Instanced") ? args.at(-1) : 1) / 3;
        }
      }
      return original.apply(this, args);
    };
  }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = fn => raf(t => {
    if (previous !== t) {
      if (previous && draws) frames.push([t - previous, draws, triangles]);
      draws = triangles = 0;
      previous = t;
    }
    fn(t);
  });
  window.collect = () => {
    const sample = {
      ms: performance.now(), frames: frames.splice(0), links, diagnostics,
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      transfer: ["navigation", "resource"].flatMap(t => performance.getEntriesByType(t))
        .reduce((sum, r) => sum + r.transferSize, 0),
      marks: Object.fromEntries(performance.getEntriesByType("mark").map(e => [e.name, e.startTime])),
      city: performance.getEntriesByName("astra:city")[0]?.duration,
      heap: performance.memory?.usedJSHeapSize,
    };
    links = diagnostics = 0;
    return sample;
  };
}

function summarize({ frames, buffer, links, diagnostics }) {
  const metric = column => frames.map(f => f[column]).sort((a, b) => a - b);
  const times = metric(0);
  const n = times.length;
  assert(n > 10);
  const fps = a => 1000 * a.length / a.reduce((x, y) => x + y, 0);
  return { n, buffer, fps: fps(times), low: fps(times.slice(-Math.ceil(n / 100))),
    p95: times[Math.floor(n * .95)], p99: times[Math.floor(n * .99)], max: times.at(-1),
    draws: metric(1)[n >> 1], triangles: metric(2)[n >> 1], links, diagnostics };
}

const results = [];
async function run(pair, touch) {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-precise-memory-info"] });
  try {
    const page = await b.newPage({
      viewport: touch ? { width: 780, height: 360 } : { width: 800, height: 450 },
      hasTouch: touch, isMobile: touch, deviceScaleFactor: 1.5,
    });
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
    await page.addInitScript(instrument);
    for (const visit of ["cold", "warm"]) {
      const id = (touch ? "touch" : "desktop") + "-" + pair + "-" + visit;
      const mark = () => page.evaluate(() => collect());
      const press = selector => touch ? page.tap(selector) : page.click(selector);
      await page.goto("http://127.0.0.1:4532/");
      await press("#veer");
      await press("#skip");
      await page.waitForSelector("#selection", { state: "hidden" });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() =>
        requestAnimationFrame(() => resolve()))));
      const ready = await mark();
      assert(ready.marks["astra:save-ready"] && ready.marks["astra:playable"]);
      assert(await page.isHidden("#retry"));
      await page.waitForTimeout(2500);
      const startup = await mark();
      await page.waitForTimeout(3600);
      const roof = await mark();
      await press("#accept");
      if (touch) await press("#boost");
      else await page.keyboard.down("r");
      await page.waitForTimeout(4500);
      const flight = await mark();
      await page.waitForSelector("body.inRange", { state: "attached" });
      if (!touch) await page.keyboard.up("r");
      await press("#cast");
      await page.waitForSelector("body.inRange", { state: "detached" });
      if (touch) await press("#boost");
      else await page.keyboard.down("r");
      await page.waitForSelector("body.inRange", { state: "attached" });
      if (!touch) await page.keyboard.up("r");
      await press("#cast");
      const expected = visit === "cold" ? 1 : 2;
      await page.waitForFunction(n =>
        JSON.parse(localStorage.getItem("ageOfAstras.save"))?.rescues === n, expected);
      const carry = await mark();
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("ageOfAstras.save")));
      assert.equal(saved.xp, expected * 200);
      assert.deepEqual(errors, []);
      fs.writeFileSync(output + "/" + id + ".json",
        JSON.stringify({ ready, startup, roof, flight, carry, saved }));
      const row = { id, chrome: b.version(), readyMs: ready.ms, cityMs: ready.city,
        readyBytes: ready.transfer, totalBytes: carry.transfer, heap: carry.heap,
        startup: summarize(startup), roof: summarize(roof), flight: summarize(flight),
        // This window includes final approach, boarding and return.
        carry: summarize(carry) };
      results.push(row);
      fs.writeFileSync(output + "/results.json", JSON.stringify(results, null, 2));
      console.log(id, Math.round(ready.ms), row.roof.draws, row.flight);
    }
  } finally {
    await b.close();
  }
}
try {
  for (let pair = 1; pair <= pairs; pair++)
    for (const touch of pair % 2 ? [true, false] : [false, true]) await run(pair, touch);
} finally {
  server.httpServer.close();
}
