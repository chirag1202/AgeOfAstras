import { stageFlight, stageTexture } from "./warmup";
import { loadModel } from "./models";
import * as T from "three";

type Pose = "walk" | "run" | "idle" | "look_around" | "wave" | "carry";
const up = new T.Vector3(0, 1, 0);

// Rescue actors own their mixers. Kabir also visits the promenade.
export function createCivilian(
  renderer: T.WebGLRenderer,
  fallback: T.Group,
  name: string,
  id: string,
) {
  const root = new T.Group();
  root.name = name;
  root.add(fallback);
  // Soft contact at street level also works on phones with shadows disabled.
  const disc = new T.CircleGeometry(0.65, 24);
  const rgba = new Float32Array(disc.attributes.position.count * 4);
  rgba[3] = 0.54;
  disc.setAttribute("color", new T.BufferAttribute(rgba, 4));
  const contact = new T.Mesh(
    disc,
    new T.MeshBasicMaterial({
      transparent: true,
      vertexColors: true,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.scale.x = 0.72;
  contact.position.y = 0.009;
  root.add(contact);
  if (id === "kabir") stageFlight(contact);
  const legacy =
    import.meta.env.DEV &&
    new URLSearchParams(location.search).get("civilian") === "legacy";
  let animate: ((pose: Pose, dt: number) => void) | undefined;
  let requested = false,
    streetTime = 0;
  async function load() {
    const glb = await loadPerson(renderer, id);
    const { clone } = await import("three/addons/utils/SkeletonUtils.js");
    const rig = clone(glb.scene);
    rig.name = name + ".GLB";
    const mixer = new T.AnimationMixer(rig);
    const clips = new Map(glb.animations.map((a) => [a.name, a]));
    function clip(name: string) {
      const c = clips.get(name);
      if (!c) throw new Error("Missing civilian clip " + name);
      return c;
    }
    // Preserve the original GLB. Bend the knees in the field and accentuate
    // the walk for short jogging intervals with independently blended clips.
    function variant(original: string, name: string) {
      const c = clip(original).clone();
      c.name = name;
      const rotation = new T.Quaternion(),
        offset = new T.Quaternion(),
        axis = new T.Vector3(1, 0, 0);
      for (const track of c.tracks) {
        const [bone, component] = track.name.split(".");
        if (component === "position" && bone === "hips") {
          for (let i = 1; i < track.values.length; i += 3) {
            const cycle = track.times[(i - 1) / 3] / c.duration;
            track.values[i] +=
              name === "run" ? 0.05 * Math.sin(2 * Math.PI * cycle) ** 2 : 0.08;
          }
        }
        if (component !== "quaternion") continue;
        const thigh = bone.startsWith("thigh"),
          calf = bone.startsWith("calf"),
          arm = bone.startsWith("forearm");
        if (!thigh && !calf && !arm) continue;
        for (let i = 0; i < track.values.length; i += 4) {
          const phase =
            (track.times[i / 4] / c.duration) * 2 * Math.PI +
            (bone.endsWith("_L") ? 0 : Math.PI);
          const angle =
            name === "carry"
              ? thigh
                ? 0.59
                : calf
                  ? -0.98
                  : 0.67
              : thigh
                ? 0.19 + 0.27 * Math.cos(phase)
                : calf
                  ? -0.18 - 0.58 * Math.max(0, -Math.cos(phase))
                  : 0.82;
          rotation
            .fromArray(track.values, i)
            .multiply(offset.setFromAxisAngle(axis, angle))
            .toArray(track.values, i);
        }
      }
      return c;
    }
    const actions = {
      idle: mixer.clipAction(clip("idle")),
      wave: mixer.clipAction(clip("wave")),
      look_around: mixer.clipAction(clip("look_around")),
      walk: mixer.clipAction(clip("walk")),
      carry: mixer.clipAction(variant("idle", "carry")),
      run: mixer.clipAction(variant("walk", "run")).setEffectiveTimeScale(1.53),
    };
    let last: T.AnimationAction | undefined;
    rig.traverse((m) => {
      if (m instanceof T.SkinnedMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        if (id === "kabir") {
          stageFlight(m);
          const mat = m.material as T.MeshStandardMaterial;
          for (const texture of [mat.map, mat.normalMap, mat.roughnessMap])
            if (texture) stageTexture(texture);
        }
      }
    });
    animate = (pose, dt) => {
      const next = actions[pose];
      if (next !== last) {
        last?.fadeOut(0.18);
        next.reset().play();
        if (last) next.fadeIn(0.18);
        last = next;
      }
      mixer.update(dt);
    };
    root.add(rig);
    fallback.visible = false;
  }
  function prepare() {
    if (!requested && !legacy) {
      requested = true;
      load().catch((err) => {
        console.warn(name + " using simple model", err);
        setTimeout(() => (requested = false), 30000);
      });
    }
  }
  function update(pose: Pose, dt: number) {
    prepare();
    contact.visible = pose !== "carry";
    root.userData.pose = pose;
    animate?.(pose, dt);
  }
  function promenade(p: T.Vector3, dt: number) {
    root.visible = Math.hypot(p.x - 10, p.y, p.z - 184) < 58;
    if (!root.visible) {
      streetTime = 0;
      return;
    }
    // Approach the cart, look towards the promenade, wave and turn back.
    const t = (streetTime = (streetTime + dt) % 18);
    const turn = T.MathUtils.smoothstep;
    const z =
      188.35 -
      Math.min(t, 3.0) * 1.3 +
      Math.min(Math.max(t - 11, 0), 1.5) * 2.6;
    root.position.set(10.04, 0.065, z);
    root.quaternion.setFromAxisAngle(
      up,
      -Math.PI +
        (Math.PI / 2) *
          (turn(t, 3, 3.75) + turn(t, 10.25, 11) + 2 * turn(t, 12.5, 13.8)),
    );
    const pose: Pose =
      t < 3
        ? "walk"
        : t < 4
          ? "idle"
          : t < 7.63
            ? "wave"
            : t < 10.25
              ? "look_around"
              : t < 11
                ? "idle"
                : t < 12.5
                  ? "run"
                  : "look_around";
    update(pose, dt);
  }
  return { root, promenade, update, prepare };
}

export function loadPerson(renderer: T.WebGLRenderer, id: string) {
  return loadModel(renderer, "characters/" + id + ".glb");
}
