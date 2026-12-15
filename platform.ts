type Settings = { muteAudio: boolean };
interface SDK {
  init(): Promise<void>;
  game: {
    settings: Settings;
    addSettingsChangeListener(fn: (s: Settings) => void): void;
    removeSettingsChangeListener(fn: (s: Settings) => void): void;
    gameplayStart(): void;
    gameplayStop(): void;
  };
  data: Pick<Storage, "getItem" | "setItem">;
}
declare global {
  interface Window {
    CrazyGames?: { SDK: SDK };
  }
}
const key = "ageOfAstras.save";
export const save = {
  version: 1,
  district: "Worli",
  checkpoint: "roof",
  completed: false,
  xp: 0,
  rescues: 0,
  bestTime: 0,
  chapter: 0,
  step: 0,
  selected: 0,
  kit: [0, 0, 0],
  relics: [] as number[],
  finish: 0,
  muted: false,
  discoveries: [] as string[],
  astra: "Varunastra",
  lead: "",
};
// Standalone builds (including a phone on the LAN) must not depend on an
// external script. Never switch stores after a failed platform read.
const query = new URLSearchParams(location.search);
const useSDK = query.has("sdk") || !!window.CrazyGames ||
  /(^|\.)crazygames(?:usercontent)?\.com$/i.test(location.hostname) ||
  (import.meta.env.PROD && window.top !== window.self);
let sdk: SDK | undefined,
  store: SDK["data"] | undefined,
  loaded = false,
  platformMute = useSDK,
  playing = false;
let audio: AudioContext | undefined, master: GainNode | undefined;
const status = () => document.querySelector<HTMLButtonElement>("#retry")!;
function settings(s: Settings) {
  platformMute = s.muteAudio;
  if (master) master.gain.value = platformMute || save.muted ? 0 : 0.18;
  document
    .querySelector("#audio")!
    .classList.toggle("muted", platformMute || save.muted);
}
export function toggleSound() {
  save.muted = !save.muted;
  settings({ muteAudio: platformMute });
  persist();
}
export function sound(freq: number) {
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.connect(audio.destination);
    settings({ muteAudio: platformMute });
  }
  if (audio.state === "suspended") void audio.resume();
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.frequency.value = freq;
  osc.frequency.exponentialRampToValueAtTime(
    freq * 1.5,
    audio.currentTime + 0.38,
  );
  gain.gain.value = 0.46;
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.5);
  osc.connect(gain);
  gain.connect(master!);
  osc.start();
  osc.stop(audio.currentTime + 0.52);
}
async function connect(): Promise<SDK["data"]> {
  if (!useSDK) return localStorage;
  if (!window.CrazyGames) {
    await new Promise<void>((ok, fail) => {
      const tag = document.createElement("script");
      tag.src = "https://sdk.crazygames.com/crazygames-sdk-v3.js";
      tag.onload = () => ok();
      tag.onerror = () => fail(Error("CrazyGames SDK unavailable"));
      document.head.append(tag);
    });
  }
  const api = window.CrazyGames!.SDK;
  await api.init();
  if ((api as SDK & { environment?: string }).environment === "disabled" &&
      window.top === window.self && !query.has("sdk")) {
    settings({ muteAudio: false });
    return localStorage;
  }
  sdk = api;
  settings(api.game.settings);
  api.game.addSettingsChangeListener(settings);
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) api.game.removeSettingsChangeListener(settings);
  });
  if (playing) {
    try {
      api.game.gameplayStart();
    } catch (error) {
      console.warn(error);
    }
  }
  return api.data;
}

// Start fetching in parallel with city generation. A timeout releases the
// UI, but a late SDK must never replace a campaign already in progress.
let pendingWrite = false;
export async function load() {
  let timer = 0;
  let timedOut = false;
  const read = connect().then((backend) => {
    performance.mark("astra:storage-ready");
    const data = backend.getItem(key);
    if (timedOut && data !== null) {
      status().textContent = "Save found · Reload to restore";
      return;
    }
    store = backend;
    if (data !== null) {
      const prior = JSON.parse(data);
      if (
        prior.version !== 1 ||
        !["roof", "street"].includes(prior.checkpoint) ||
        typeof prior.completed !== "boolean" ||
        typeof prior.muted !== "boolean" ||
        !Array.isArray(prior.discoveries)
      )
        throw Error("Invalid save");
      const fields = Object.keys(save).filter((field) => Object.hasOwn(prior, field));
      Object.assign(save, Object.fromEntries(fields.map((field) => [field, prior[field]])));
      const valid = (n: number, max: number) =>
        Number.isInteger(n) && n >= 0 && n <= max;
      if (!valid(save.chapter, 5)) save.chapter = 0;
      if (!valid(save.step, [2, 2, 3, 2, 3, 0][save.chapter])) save.step = 0;
      if (
        !valid(save.selected, Math.min(5, save.chapter + (save.step ? 1 : 0)))
      )
        save.selected = 0;
      if (
        !Array.isArray(save.kit) ||
        save.kit.length !== 3 ||
        !save.kit.every((n) => valid(n, 3))
      )
        save.kit = [0, 0, 0];
      if (!valid(save.finish, 2)) save.finish = 0;
      if (!Array.isArray(save.relics)) save.relics = [];
      save.relics = [...new Set(save.relics.filter((n) => valid(n, 9)))];
      if (!Number.isFinite(save.bestTime) || save.bestTime < 0)
        save.bestTime = 0;
      for (const field of ["xp", "rescues"] as const)
        if (!Number.isSafeInteger(save[field]) || save[field] < 0)
          save[field] = 0;
    }
    loaded = true;
    performance.mark("astra:save-ready");
    settings({ muteAudio: platformMute });
    status().hidden = true;
    if (pendingWrite) persist();
  });
  try {
    await Promise.race([
      read,
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => {
          timedOut = true;
          reject(Error("Save read timed out"));
        }, 5000);
      }),
    ]);
  } catch (e) {
    console.warn(e);
    status().hidden = false;
    status().textContent = "Save unavailable · Retry load";
  } finally {
    clearTimeout(timer);
  }
}
export function persist() {
  pendingWrite = true;
  if (!loaded) return;
  try {
    store!.setItem(key, JSON.stringify(save));
    pendingWrite = false;
    status().hidden = true;
  } catch {
    status().hidden = false;
    status().textContent = "Progress unsaved · Retry";
  }
}
// Retry denied/quota writes on another save or before a mobile tab sleeps.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && pendingWrite && loaded) persist();
});
export function retry() {
  if (loaded) persist();
  else location.reload();
}
export function gameplay(active: boolean) {
  if (!active && bed && audio)
    bed.bus.gain.setTargetAtTime(0, audio.currentTime, 0.03);
  if (playing === active) return;
  playing = active;
  try {
    if (active) sdk?.game.gameplayStart();
    else sdk?.game.gameplayStop();
  } catch (e) {
    console.warn(e);
  }
}

let speech: AudioBufferSourceNode | undefined,
  announcement = 0;
export function stopPA() {
  announcement++;
  speech?.stop();
  speech = undefined;
}
export async function announce(code: string) {
  stopPA();
  const id = announcement;
  if (save.muted || platformMute) return;
  sound(556);
  try {
    const response = await fetch(
      import.meta.env.BASE_URL + "pa/" + code + ".mp3",
    );
    if (!response.ok || !audio || !master || id !== announcement) return;
    const clip = await audio.decodeAudioData(await response.arrayBuffer());
    if (id !== announcement) return;
    sound(830);
    speech = audio.createBufferSource();
    speech.buffer = clip;
    const gain = audio.createGain();
    gain.gain.value = 2.5;
    speech.connect(gain);
    gain.connect(master);
    speech.onended = () => {
      if (id === announcement) speech = undefined;
    };
    speech.start(audio.currentTime + 0.48);
  } catch {
    /* The board and captions also work without audio. */
  }
}

function soundscape(ctx: AudioContext, out: GainNode) {
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(out);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function wash(freq: number) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq;
    const level = ctx.createGain();
    level.gain.value = 0;
    src.connect(filter).connect(level).connect(bus);
    src.start();
    return level.gain;
  }
  function note(
    hz: number,
    vol: number,
    duration: number,
    delay = 0,
    type: OscillatorType = "sine",
  ) {
    const tone = ctx.createOscillator(),
      env = ctx.createGain(),
      at = ctx.currentTime + delay;
    tone.type = type;
    tone.frequency.value = hz;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(vol, at + Math.min(0.1, duration * 0.23));
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    tone.connect(env).connect(bus);
    tone.start(at);
    tone.stop(at + duration + 0.02);
  }
  return {
    bus,
    note,
    surf: wash(1200),
    road: wash(230),
    wind: wash(540),
    nextFoot: 0,
    nextHorn: 3,
    nextVendor: 0,
    nextChord: 0,
  };
}
let bed: ReturnType<typeof soundscape> | undefined;
export function ambience(
  t: number,
  sea: number,
  street: number,
  cart: number,
  step: boolean,
  fast: boolean,
  ring: boolean,
  indoors: boolean,
  sunset: boolean,
) {
  if (!audio || !master) return;
  bed ??= soundscape(audio, master);
  const b = bed,
    now = audio.currentTime;
  const level = (g: AudioParam, n: number) => g.setTargetAtTime(n, now, 0.15);
  level(b.bus.gain, indoors || document.hidden ? 0 : ring || speech ? 0.17 : 1);
  level(b.surf, (0.19 + 0.1 * Math.sin(t * 1.46)) / (1 + sea * 0.065));
  level(b.road, 0.29 / (1 + street * 0.12));
  level(b.wind, fast ? 0.33 : 0);
  if (step && t > b.nextFoot) {
    b.nextFoot = t + 0.29;
    b.note(84, 0.2, 0.115, 0, "triangle");
  }
  if (t > b.nextHorn && street < 43) {
    b.nextHorn = t + 8 + Math.random() * 9;
    for (const hz of [345, 419])
      b.note(hz, 0.051 / (1 + street * 0.13), 0.4, 0, "triangle");
  }
  // Metal bowls and a vendor's service bell at the carts.
  if (t > b.nextVendor && cart < 15) {
    b.nextVendor = t + 5.6;
    [1251, 1783, 1251].forEach((f, i) =>
      b.note(f, 0.089 / (1 + cart * 0.23), 0.46, 0.145 * i),
    );
  }
  if (sunset && t > b.nextChord) {
    const chord = [
      [146.83, 220, 293.66, 369.99],
      [123.47, 185, 293.66, 440],
      [98, 196, 246.94, 369.99],
      [110, 164.81, 220, 329.63],
    ][Math.floor(t / 3) % 4];
    chord.forEach((f, i) => b.note(f, 0.086, 4.2, i * 0.185));
    b.nextChord = t + 3;
  }
}
