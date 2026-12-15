import * as T from "three";

// Prepare the reverse view toward Marine Drive without rendering an extra
// scene. The render loop drains one job per frame, including late downloads.
type View = { renderer: T.WebGLRenderer; scene: T.Scene; camera: T.Camera };
const jobs: ((view: View) => void)[] = [];
const signs: T.Texture[] = [];
const textures = new WeakSet<T.Texture>();
export function stageTexture(texture: T.Texture, lowPriority = false) {
  if (textures.has(texture)) return;
  textures.add(texture);
  if (lowPriority) signs.push(texture);
  else jobs.push(({ renderer }) => renderer.initTexture(texture));
}

function compile(object: T.Object3D, material: T.Material, view: View) {
  const { renderer, camera, scene } = view;
  // r180 uses KHR_parallel_shader_compile where available. Its first
  // uniform lookup still queries the driver, even after linking completes.
  // Resolve that lazily cached lookup before the player's first turn.
  void renderer.compileAsync(object, camera, scene).then(() => {
    jobs.push(() => {
      const props = renderer.properties.get(material) as {
        currentProgram?: { getUniforms?: () => unknown };
      };
      props.currentProgram?.getUniforms?.();
    });
  }).catch(console.warn);
}

export function stageFlight(object: T.Mesh | T.Points) {
  jobs.push((view) => {
    if (!Array.isArray(object.material)) compile(object, object.material, view);
  });
  if (!(object instanceof T.Mesh) || !object.castShadow) return;
  jobs.push((view) => {
    const { renderer, scene } = view;
    if (!renderer.shadowMap.enabled) return;
    const sun = scene.children.find((n): n is T.DirectionalLight =>
      n instanceof T.DirectionalLight && n.castShadow);
    const map = sun?.shadow.map;
    const surface = object.material;
    if (!map || !(surface instanceof T.MeshStandardMaterial)) return;
    // Shadow programs use a linear target without scene fog. r180 reads
    // those parameters synchronously before it polls compilation status.
    const depth = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      side: surface.side === T.DoubleSide ? T.DoubleSide : T.BackSide,
      map: surface.map,
      alphaTest: surface.alphaTest,
    });
    object.customDepthMaterial = depth;
    const target = renderer.getRenderTarget(), fog = scene.fog;
    try {
      object.material = depth;
      scene.fog = null;
      renderer.setRenderTarget(map);
      compile(object, depth, view);
    } finally {
      renderer.setRenderTarget(target);
      scene.fog = fog;
      object.material = surface;
    }
  });
}

export function stageFrame(view: View) {
  if (!jobs.length && !signs.length) return;
  const start = performance.now();
  try {
    const next = jobs.shift();
    if (next) next(view);
    else view.renderer.initTexture(signs.shift()!);
  } catch (error) {
    console.warn("Flight prewarm skipped", error);
  }
  if (import.meta.env.DEV)
    performance.measure("astra:prewarm", { start, end: performance.now() });
}
