# Phase 4A and 4B · Kabir

Open the map and select Marine Drive. Look to the right of the bhel puri cart. Use the phone callback to start the tower rescue. Kabir and Mira exchanged slots so the first balcony always shows the new character. All three survivors still need delivery.

## Desktop comparison

The pre-change Marine Drive landing had 218 renderer calls, 1,119,128 triangles, 48 textures and 17 ms median / 19 ms p95. The rigged version adds a skinned mesh and contact disc. Relative to the empty spot, that costs two calls and 28,021 triangles. The comparison below puts the old rescue model at the same location for a like-for-like test.

| View | Simple median / p95 ms | Rigged median / p95 ms | Calls simple → rigged | Triangles simple → rigged | Textures simple → rigged |
| --- | --- | --- | --- | --- | --- |
| Bhel cart | 17 / 17 | 17 / 18 | 232 → 220 | 1,120,460 → 1,147,149 | 48 → 52 |
| Balcony close-up | 17 / 19 | 17 / 17 | 208 → 196 | 1,112,232 → 1,137,465 | 49 → 53 |
| Carry | 17 / 18 | 17 / 18 | 354 → 323 | 1,146,366 → 1,172,883 | 64 → 68 |
| Borivali overhead | 17 / 17 | 17 / 19 | 34 → 34 | 927,650 → 927,650 | 64 → 68 |

Chrome 158 headless on Windows with Adreno X1-45, 960×540 viewport and 1296×729 canvas. Forty frame intervals per view, measured outside video capture. Counts are single-frame renderer snapshots. Camera and smoke vary during live flight. The station uses a fixed overhead camera with the player still at the rescue pad. This checks the distant crowd without duplicating the rig.

Navigation through automated hero selection took 4.41 s simple and 4.39 s rigged on localhost. The model loads later. The GLB and two Basis files total 2,374,378 bytes before transport compression, plus lazy-loaded JS chunks. Cart JS heap snapshots were 105 and 116 MiB respectively. Heap includes browser test activity and excludes GPU memory. The sample cannot establish sustained performance, physical mobile results or the cost of six characters. Keep a single close-range rig until lower-detail meshes and sustained phone testing are available.

## Reproduce

Run Vite with Chrome installed. Set GAME_URL to the server URL with a trailing slash if it differs from http://localhost:4188/. The development switch is ?civilian=legacy. The normal game uses the GLB and keeps the simpler character available if the asset fails.

- Run `node tools/civilian-check.mjs legacy video` and `node tools/civilian-check.mjs rig video` separately. Omit video for a quick check. The script moves the player to the final approach for repeatability. It uses close-up test cameras for the cart and balcony. The paired 25 fps recordings use a fixed game time step during capture.
- Run `node tools/civilian-check.mjs blocked` to simulate a missing GLB. The expected network error leaves the simple model active. The test proceeds through pickup and delivery.
- The .qa directory holds local measurements, stills and frames. The [asset register](ASSETS.md) records licences, sizes, tooling and model provenance.

The walk uses approximately 1.3 game metres per second based on the planted foot’s motion. The jog and passenger poses are derived animations, and the turn rotates the model in place. Further polish should address foot locking on turns and distinct facial expressions before expanding the cast.

## Phase 4C and 4D · City rollout

Veer has a sun-wheel core, layered blue shoulder plates and a midnight cape. Tara has swept shoulder fins, a lotus core and a garnet cape. Both use custom bone hierarchies, an articulated undersuit, separate rigid armour pieces, animated fingers and a moving cloth surface. Animation is procedural. The capes do not simulate collisions with the world.

The city uses five shared GLB characters and two additional garment variants. Crowd motion uses 32 walk poses and 32 looking-around poses per model, sampled into a texture shared by the crowd. Lower detail begins at 34 game metres for coarse pointers and 61 otherwise. Beyond 160 metres, people are culled. The simpler locally generated characters also cover loading failures. Wardrobe layers may intersect arms in some poses and the same faces can recur.

Both Veer on desktop and Tara in an 844×390 touch simulation finished all three pickups and the final cast in a production preview. Each run recorded 450 XP and three rescues. The short desktop sample measured a 17 ms median at the cart and during the first carry. Physical phone and sustained thermal tests remain open.

Run node tools/crowd-check.mjs and node tools/crowd-check.mjs blocked against Vite for the platform, market, Marine Drive, T2 and Sky City camera checks. These cameras move independently of the player and the HUD continues to show the player location.
