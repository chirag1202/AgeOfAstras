// Exercise the production storage adapter in isolated browser contexts.
// No live CrazyGames requests or writes. Run with node tools/save-check.mjs.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { build } from "vite";

const built = await build({
  configFile: false,
  logLevel: "error",
  build: {
    write: false,
    lib: { entry: "platform.ts", formats: ["es"] },
  },
});
const code = (Array.isArray(built) ? built[0] : built).output.find(o => o.isEntry).code;
const sdk = `
const state = window.state;
window.CrazyGames = { SDK: {
  async init() {
    state.init++;
    if (state.delay) await new Promise(r => { window.release = r; });
    state.ready = true;
  },
  game: {
    settings: {muteAudio:true},
    addSettingsChangeListener(fn) { state.listeners++; window.settings = fn; },
    removeSettingsChangeListener(fn) { if (fn === window.settings) state.listeners--; },
    gameplayStart() { state.starts++; },
    gameplayStop() { state.stops++; },
  },
  data: {
    getItem(k) {
      if (!state.ready || state.denyRead || k !== state.key) throw Error("read denied");
      return state.remote;
    },
    setItem(k, data) {
      if (!state.ready || state.denyWrite || k !== state.key) throw Error("write denied");
      state.writes++;
      state.remote = data;
    }
  }
} };
`;
const browser = await chromium.launch({ channel: "chrome" });
const key = "ageOfAstras.save";
const progress = {
  version: 1, checkpoint: "street", completed: true, muted: false, discoveries: ["market"],
  xp: 1440, rescues: 4, bestTime: 64.1, chapter: 3, step: 1, selected: 2,
  kit: [1, 2, 3], relics: [0, 5, 9], finish: 2, lead: "Smoke Above the Tracks",
};
const prior = JSON.stringify(progress);
async function scenario(name, options, check) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  let requests = 0;
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.hostname === "sdk.crazygames.com") {
      requests++;
      if (options.offline) return route.abort();
      return route.fulfill({ contentType: "application/javascript", body: sdk });
    }
    if (url.pathname === "/adapter.js")
      return route.fulfill({ contentType: "application/javascript", body: code });
    return route.fulfill({ contentType: "text/html",
      body: '<button id="retry" hidden></button><button id="audio"></button>' });
  });
  try {
    await page.goto("https://adapter.test/" + (options.local ? "" : "?sdk"));
    await page.evaluate(async ({ options, key, prior }) => {
      window.state = { key, init: 0, starts: 0, stops: 0, listeners: 0,
        writes: 0, remote: prior, ...options };
      if (!options.empty) localStorage.setItem(key, options.seed ?? prior);
      window.api = await import("/adapter.js");
      await api.load();
    }, { options, key, prior });
    await check(page);
    assert.equal(requests, options.local ? 0 : 1);
    assert.deepEqual(errors, []);
    console.log("PASS", name);
  } finally {
    await page.close();
  }
}
try {
  await scenario("v1 standalone load and round trip", { local: true }, async p => {
    const saved = await p.evaluate(() => {
      api.toggleSound();
      return JSON.parse(localStorage.getItem(state.key));
    });
    for (const [k, v] of Object.entries(progress))
      assert.deepEqual(saved[k], k === "muted" ? true : v);
  });
  await scenario("new standalone save", { local: true, empty: true }, async p => {
    assert.equal(await p.evaluate(() => {
      api.save.xp += 200;
      api.persist();
      return JSON.parse(localStorage.getItem(state.key)).xp;
    }), 200);
  });
  await scenario("unreadable local record is preserved", { local: true, seed: "bad" }, async p => {
    assert.equal(await p.evaluate(() => {
      api.persist();
      return localStorage.getItem(state.key);
    }), "bad");
    assert(await p.isVisible("#retry"));
  });
  await scenario("platform save, mute, retry and lifecycle", { denyWrite: true }, async p => {
    assert.equal(await p.evaluate(() => api.save.xp), 1440);
    assert(await p.locator("#audio.muted").count());
    const failed = await p.evaluate(() => {
      api.gameplay(true);
      api.gameplay(true);
      api.save.xp += 200;
      api.toggleSound();
      settings({ muteAudio: false });
      return [state.writes, audio.classList.contains("muted"), retry.hidden];
    });
    assert.deepEqual(failed, [0, true, false]);
    const row = await p.evaluate(() => {
      state.denyWrite = false;
      api.retry();
      api.gameplay(false);
      api.gameplay(false);
      return [state.init, state.listeners, state.starts, state.stops, state.writes,
        JSON.parse(state.remote).xp, retry.hidden, localStorage.getItem(state.key)];
    });
    assert.deepEqual(row, [1, 1, 1, 1, 1, 1640, true, prior]);
  });
  for (const options of [{ denyRead: true }, { remote: "invalid" }, { offline: true }]) {
    await scenario("no fallback or overwrite " + JSON.stringify(options), options, async p => {
      assert(await p.isVisible("#retry"));
      const data = await p.evaluate(() => {
        api.save.xp = 9000;
        api.persist();
        return [state.writes, localStorage.getItem(state.key)];
      });
      assert.deepEqual(data, [0, prior]);
    });
  }
  for (const remote of [null, prior]) {
    await scenario("late platform " + (remote ? "existing save" : "new save"),
      { delay: true, remote }, async p => {
        assert(await p.isVisible("#retry"));
        await p.evaluate(() => {
          api.gameplay(true);
          api.save.xp = 200;
          api.persist();
          release();
        });
        await p.waitForFunction(() => performance.getEntriesByName("astra:storage-ready").length > 0);
        const data = await p.evaluate(() => [
          state.writes, state.starts, api.save.xp, JSON.parse(state.remote).xp, retry.hidden,
        ]);
        assert.deepEqual(data, remote ? [0, 1, 200, 1440, false] : [1, 1, 200, 200, true]);
      });
  }
} finally {
  await browser.close();
}
