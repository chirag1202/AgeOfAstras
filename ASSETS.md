# Asset register · Mumbai Reborn

## Kabir · Phase 4B

| Field | Record |
| --- | --- |
| Source | [Casual Walker by tevy](https://tevy.dev/models/casual-walker), [pinned v1 LOD0](https://tevy.dev/models/casual-walker/v1/lod0.glb) |
| Rights | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), also declared in the GLB metadata. No purchase or attribution required. |
| Local master | public/characters/kabir.glb is the unchanged source and game asset. No separate authoring scene was supplied. |
| SHA-256 | 60F7FEC2C35FC46B848D99DA4C67F43213EEA6D8464AA05AC683FFACF2A576D7 |
| Export | Binary glTF 2.0, 1,789,516 bytes, 27,997 triangles, one skinned primitive, Meshopt compression, quantized attributes, ground pivot, +Z forward, 1.79 m tall |
| Textures | Embedded KTX2 colour 2048², normal 1024² and roughness 512² |
| Animation | Four source clips for idle, look around, walk and wave. The game derives the short jog and the bent-knee rescue pose from copies of walk and idle. The turn is a smooth root rotation. |
| Runtime | One model reused between free roam and rescue. Request within 58 m of the cart or during a rescue. Keep the simple model until ready. No remote asset host or service needed. |

## Decoders

Three.js 0.180.0 provides GLTFLoader, KTX2Loader and the Meshopt decoder. The Basis transcoder JS and WASM in public/basis are copied from the pinned three package under examples/jsm/libs/basis. Keep their Apache 2.0 licence and the Three.js and meshoptimizer MIT notices in public when upgrading. Recheck a clean production build with the relative base URL.

## Tools considered for future art

- [TreeGen Studio / ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) is a Phase 5 candidate. Export one wind-ready palm and distance variants offline. Compare a row of instanced trees and a distant billboard against the current promenade. Measure transparent foliage overdraw on a phone before expanding. [Its package](https://github.com/SamG-Coder/ProcThreeTree/blob/main/package.json) targets Three.js 0.187, while this game uses 0.180. No runtime dependency added.
- [BlenderCLI](https://github.com/SamG-Coder/BlenderCLI) could validate and export authored meshes offline. The advertised Windows build is x64 and unsigned, and this workstation is ARM64. Leave it optional until tested. No binaries installed.


## Heroes and crowds · Phases 4C and 4D

Veer and Tara use original meshes, skeletons, armour panels and cape artwork generated in hero.ts, armor.ts, helmet.ts and fabric.ts. The local kurta, sari and fallback geometry is generated in wardrobe.ts.

The five additional crowd models below are tevy v1 LOD1 GLBs under CC0 1.0. The local copies are unmodified. The game samples walk and look-around poses and varies clothing colour and build per person. The draped variant omits the hiker pack and straps at runtime. Recheck those index ranges before updating the model. Mira and Tara use independent animation mixers with shared hiker and cyclist assets.

| Model and source | Local file in public/characters | Bytes |
| --- | --- | --- |
| [Casual Walker](https://tevy.dev/models/casual-walker) | casual-walker.glb | 671,280 |
| [Hiker](https://tevy.dev/models/hiker) | hiker.glb | 614,708 |
| [Dog Walker](https://tevy.dev/models/dog-walker) | dog-walker.glb | 600,648 |
| [Cyclist](https://tevy.dev/models/cyclist) | cyclist.glb | 591,668 |
| [Road Worker](https://tevy.dev/models/road-worker) | road-worker.glb | 628,044 |

The pinned URL for each model is its source link followed by /v1/lod1.glb. Download and decoding occur on demand. The street models share textures, geometry and pose data. The local wardrobe also covers distant walkers, pending downloads and failed imports.

## Marine Drive

- Coconut Palm and Indian Almond geometry and foliage were generated with [ProcThreeTree 2.7.0](https://github.com/SamG-Coder/ProcThreeTree/releases/tag/v2.7.0). The [MIT notice](public/trees/ProcThreeTree-LICENSE.txt) ships beside the assets. To regenerate, unpack the release tarball threejs-tree-gen-2.7.0.tgz into .qa/tree so package/src/index.js is present there, then run node tools/bake-trees.mjs with FFmpeg on PATH. Both mesh resolutions share WebP textures. No generator runs in the game.
- Traffic meshes are built locally in motors.ts. The coupé’s quad lamps, vents and rear wing draw on the [BlenderCLI car study](https://github.com/SamG-Coder/BlenderCLI/blob/main/examples/car.py). No Blender executable, script or exported model ships with the game.
- The compressed waterfront uses original geometry inspired by [Art Deco Mumbai’s Queen’s Necklace route](https://artsandculture.google.com/story/explore-the-queen-s-necklace-route-in-mumbai-art-deco-mumbai/3AUxCF9Y7AXUJg?hl=en). The named buildings and cafés are interpretations. Their scale, placement and street layout serve gameplay.
