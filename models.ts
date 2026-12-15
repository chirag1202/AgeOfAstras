import type * as T from "three";
async function decoders(renderer: T.WebGLRenderer) {
  const [{ GLTFLoader }, { KTX2Loader }, { MeshoptDecoder }] =
    await Promise.all([
      import("three/addons/loaders/GLTFLoader.js"),
      import("three/addons/loaders/KTX2Loader.js"),
      import("three/addons/libs/meshopt_decoder.module.js"),
    ]);
  const base = import.meta.env.BASE_URL;
  const textures = new KTX2Loader()
    .setTranscoderPath(base + "basis/")
    .setWorkerLimit(1)
    .detectSupport(renderer);

  return new GLTFLoader()
    .setKTX2Loader(textures)
    .setMeshoptDecoder(MeshoptDecoder);
}
let library: ReturnType<typeof decoders> | undefined;
const assets = new Map<
  string,
  Promise<import("three/addons/loaders/GLTFLoader.js").GLTF>
>();
export function loadModel(renderer: T.WebGLRenderer, id: string) {
  if (!assets.has(id)) {
    library ??= decoders(renderer).catch((error) => {
      library = undefined;
      throw error;
    });
    const request = library.then((loader) => loader.loadAsync(import.meta.env.BASE_URL + id));
    assets.set(id, request);
    request.catch(() => assets.delete(id));
  }
  return assets.get(id)!;
}
