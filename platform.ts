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
  muted: false,
  discoveries: [] as string[],
  astra: "Varunastra",
  lead: "",
};
let sdk: SDK | undefined,
  store: SDK["data"] | undefined,
  loaded = false,
  platformMute = false,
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
async function connect() {
  if (!import.meta.env.PROD && !location.search.includes("sdk")) {
    store = localStorage;
    return;
  }
  await new Promise<void>((ok, fail) => {
    const tag = document.createElement("script");
    tag.src = "https://sdk.crazygames.com/crazygames-sdk-v3.js";
    tag.onload = () => ok();
    tag.onerror = fail;
    document.head.append(tag);
  });
  const api = window.CrazyGames!.SDK;
  await api.init();
  if (apiEnvironment(api) === "disabled" && window.top === window.self) {
    store = localStorage;
    return;
  }
  sdk = api;
  store = api.data;
  settings(api.game.settings);
  api.game.addSettingsChangeListener(settings);
  window.addEventListener(
    "pagehide",
    () => api.game.removeSettingsChangeListener(settings),
    { once: true },
  );
}
function apiEnvironment(api: SDK) {
  return (api as SDK & { environment?: string }).environment;
}
export async function load() {
  try {
    if (!store)
      await Promise.race([
        connect(),
        new Promise((_, reject) => setTimeout(reject, 5000)),
      ]);
    const data = store!.getItem(key);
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
      Object.assign(save, prior);
    }
    loaded = true;
    settings({ muteAudio: platformMute });
    status().hidden = true;
  } catch (e) {
    console.warn(e);
    status().hidden = false;
    status().textContent = "Save unavailable · Retry load";
  }
}
export function persist() {
  if (!loaded) return;
  try {
    store!.setItem(key, JSON.stringify(save));
    status().hidden = true;
  } catch {
    status().hidden = false;
    status().textContent = "Progress unsaved · Retry";
  }
}
export function retry() {
  if (loaded) persist();
  else location.reload();
}
export function gameplay(active: boolean) {
  if (playing === active) return;
  playing = active;
  try {
    if (active) sdk?.game.gameplayStart();
    else sdk?.game.gameplayStop();
  } catch (e) {
    console.warn(e);
  }
}
