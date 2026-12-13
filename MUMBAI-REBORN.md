# Age of Astras · Mumbai Reborn

Production roadmap | Phases 4–13 | Proposed scope

**First milestone** — Land on Marine Drive at sunset, walk past a crowded bhel cart, answer a rescue call, skim the bay, bring a stranded civilian back to the promenade and watch the Queen’s Necklace light up. The same sequence should feel good on a phone and a desktop.

Use this playable five-minute route to decide when to expand. A still image can hide sliding feet, repeated faces, popping buildings and a stuttering camera. Review both a continuous recording and matching screenshots.

## Starting point

Phases 1–3 and the free-roam expansion already provide Veer and Tara, the Observatory, two rescue scenarios, five campaign chapters, Astra progression, a phone map, local trains, carts, traffic, day/night and weather. Keep them playable throughout. The [design brief](AgeOfAstras%20-%20Platform%20Implementation.md) defines the wider city. [TASKS.md](TASKS.md) records existing work.

Keep the Three.js browser game, keyboard and touch controls, CrazyGames integration and standalone saves. Keep the heroes original, fully masked and visually distinct. Express mythology through the Astras, with no deity characters. Treat Mumbai as compressed geography. Fixed timetable announcements stay labelled as simulated.

## Order of work

| Phase | Playable result | Depends on | Relative effort |
| --- | --- | --- | --- |
| 4 | Two polished heroes and a believable promenade crowd | Current playable | XL |
| 5 | A detailed Marine Drive route with traffic and storefronts | 4 asset standards | XL |
| 6 | A complete sunset rescue on Marine Drive | 4–5 | L |
| 7 | Responsive, cinematic flight and landings | 6 | L |
| 8 | A playable monsoon crossing | 6–7 | L |
| 9 | Crowds, drivers and emergency calls that react to the hero | 4–8 | L |
| 10 | An explorable underwater Observatory | 4, 6, 7 | L |
| 11 | A connected rescue campaign with cinematic transitions | 7–10 | XL |
| 12 | District-by-district city rollout | 6 approved, 7–11 integrated | XL |
| 13 | Device, save, accessibility and platform verification | Every release candidate | M |

Effort is relative. XL includes substantial asset production or multiple locations. L covers a major system. M covers a focused verification pass. Estimate calendar time after measuring the first rigged character, first street block and first physical-phone run. Asset availability and animation cleanup will drive the schedule.

## Phase 4 · Replace boxy humans first

**4A · Establish the comparison.** Capture the same close-up, walk cycle, rescue carry and overhead crowd on the current build. Record load time, frame times, draw calls, triangles and memory where available. Select a desktop and two reference phones. Add a development switch to compare the old and new characters.

**4B · Prove one civilian.** Use a commercially cleared rigged GLB or commission one. Keep the editable source, licence, credits, texture sizes and export settings in an asset register. Validate scale, hands, face, cloth folds, shoulders, knees and foot contact. Import idle, walk, turn, run and wave clips. Match walking speed to stride. Test the model beside the bhel cart and in the existing Worli rescue before acquiring a crowd pack.

**4C · Build Veer and Tara.** Sculpt fitted, articulated armour over anatomically plausible bodies. Give each a distinct silhouette, articulated gloves, a smooth helmet, brushed metal, inset light channels and a cape with constrained motion. Bind separate assembly pieces to the rig. Blend locomotion, hovering, banking, casting, carrying and landing. Hide obstructing parts in first person. Preserve suit finishes and Skip.

**4D · Populate the street.** Start with six distinct civilian appearances across age, build, clothing and hairstyle. Include office wear, kurtas, sarees and casual clothes. Share compatible animations, vary timing and strides, and use lower-detail meshes and less frequent updates at distance.

**Pass when** both heroes can assemble, fly, pick up and deliver a civilian in both camera modes. Review at arm’s length and in motion. Reject obvious sliding, joint collapse, cape clipping, floating passengers or a line of identical walkers. Keep the current models available during loading or failed downloads.

Primary files — hero.ts, armor.ts, helmet.ts, selection.ts, life.ts, rescue.ts.

## Phase 5 · Build one convincing kilometre of Marine Drive

- Start with one contiguous promenade block. Extend toward roughly one kilometre of real-world inspiration within the compressed map. Keep the existing cart and map destination reachable.
- Model Art Deco curved corners, recessed windows, projecting balconies, shaded entrances, rooftop tanks, laundry and AC units. Use lighter skyline silhouettes behind the playable frontage.
- Give the pavement kerbs, drains, repaired asphalt, road markings, sea walls, benches, lamps, varied palms and multilingual signs reviewed for spelling. Add vendors, utensils, food displays and café seating.
- Replace traffic with detailed silhouettes, separate wheels, glass, lights and simple interiors. Start with a black-and-yellow taxi, private car and BEST bus. Reserve autorickshaws for appropriate suburban routes.
- Establish reusable GLB loading, texture compression, shared materials, repeated-object instancing, distance-based detail and simplified collision shapes. Prefetch along the direction of flight. Retain distant landmarks while nearby detail loads.

**Pass when** a player can walk the block, eat, cross the road, board the promenade and fly back at boost speed. Wheels stay grounded, seats and signs fit, collisions align, and buildings never vanish on approach. Verify the route after a cold load and a return visit.

Primary files — promenade.ts, city.ts, mumbai.ts, life.ts, world.ts, map.ts.

## Phase 6 · Lighting, water and the first playable milestone

- Use physically based materials for skin, fabric, metal, painted concrete, glass and asphalt. Tune exposure and colour before adding bloom, contact shadows, reflections or haze.
- Make the bay move with layered waves, shoreline foam and reflections. Give the Queen’s Necklace a continuous curve at night. Light windows selectively. Give lamps and vehicles believable pools of light within the rendering budget.
- Add surf, traffic, vendors, footsteps and distant horns with distance falloff. Duck ambience during dispatch and announcements. Respect mute immediately.
- Adapt the rescue loop for one short promenade incident. A rising swell strands a civilian on a lower landing. Accept the call, find them, carry them above the seawall and return to the cart. Ignoring the call leaves free roam intact.

**Milestone review** — Record the opening route without cuts on desktop and a phone. Compare noon, sunset and night from the same positions. A player should identify the destination, complete the rescue and resume exploration without developer assistance. Fix the weakest visible element and any performance failure here before expanding the visual treatment.

Primary files — world.ts, main.ts, rescue.ts, platform.ts, promenade.ts.

## Phase 7 · Flight that feels good without a mission

- Tune acceleration, braking, banking, hover precision, dive recovery and camera obstruction first. Add a forgiving landing assist near rescue targets.
- Add optional rolls, speed-dependent field of view, cape drag, air trails, surface dust, a water wake and a weighted landing with a short recovery. Scale effects with speed and altitude.
- Give touch players the same manoeuvres without adding a permanent row of controls. Offer reduced motion with camera shake, rolls and field-of-view pulses disabled.

**Pass when** a tester can launch from Marine Drive, skim the bay, bank over the Sea Link and settle on a marked roof using either control scheme. Repeat while carrying a civilian. Guided flight yields to steering, and first-person play stays readable.

## Phase 8 · Mumbai monsoon

- Extend existing rain and day/night systems through gathering cloud, downpour, lightning, easing rain and drying streets. Add gusts, moving foliage, road spray, wet materials and cloud layers.
- Use a Sea Link crossing as the test. Drivers slow down, pedestrians seek shelter, distant buildings fade and navigation lights remain legible. Keep permanent effects affordable with local particles and cheaper reflections on phones.
- Add thunder with distance delay, rain on armour and sheltered ambience. Provide reduced flashes. Give campaign blackout and storm overrides priority, then restore ambient conditions.

**Pass when** the crossing, blackout and monsoon finale remain navigable in both camera modes. Replay, pause, HQ entry and mission exit leave no stuck weather or looping audio.

## Phase 9 · A city that notices you

- Give nearby residents routines and reactions. They queue, commute, look up, step aside, film a landing, flee danger, cheer a rescue and eventually resume their route. Limit event witnesses by distance and visibility.
- Add bus stops, dabbawalas, suburban autos, harbour fishing boats, birds that scatter and street dogs near vendors. Introduce them where they fit the neighbourhood.
- Add braking, lane queues, horns and pedestrian crossing rules. Keep distant actors inexpensive. Preserve existing collision damage, offer safe respawns and prevent repeated impacts from trapping the player.
- Expand dispatch with a station-platform evacuation and a flyover breakdown. Reuse Accept, Ignore and callback. Limit overlapping calls and vary the next location.

**Pass when** three consecutive incidents resolve without permanently blocking traffic, duplicating crowds or interrupting a campaign. A nearby crowd reacts to a landing while residents across the bay carry on.

## Phase 10 · The underwater Observatory

- Retain the current HQ shortcut and save state. Add a concealed ocean entrance, underwater panorama, marine life, physical suit bays, Astra vault, holographic Mumbai map, training simulator and launch tunnel.
- Connect each station to its existing action. Allow walking or direct tab access. Make the launch sequence skippable and preserve the active objective when returning.
- Scale the room, collision shapes and cameras around both heroes. Keep labels clear of glass reflections. Recheck long mission copy, active and completed states, upgrade buttons and touch safe areas.

**Pass when** all six stations work by keyboard and touch. Enter, upgrade, practise and launch back into a mission. Verify all tabs at 320×568, 390×844, 568×320, 667×375, 844×390, 1024×540, 1280×720 and 1366×768 with no clipped controls or unintended scrolling.

Primary files — haven.ts, campaign.ts, main.ts, observatory.css, mumbai.css.

## Phase 11 · Campaign and cinematic storytelling

Use the scheduled Brahmastra alert as the thread. Preserve chapter IDs, existing unlocks and progression. Add a short, skippable reveal, one distinctive playable decision and a visible aftermath to each chapter.

| Existing chapter | Proposed playable moment |
| --- | --- |
| Smoke Above the Tracks | Choose which platform to clear first as commuters move toward the footbridge. |
| No Visibility | Follow runway lights through haze and restore a safe approach corridor. |
| The Long Night | Prioritise power for a hospital or railway hub, then restore the other. |
| Fault Lines | Alternate precise hovering and fast crossings to reach stranded bridge traffic. |
| Eye of the Monsoon | Combine discovered Astras during the storm and uncover the source of the scheduled alert. |

Give the hospital rescue and tower rescue the same presentation pass. Add subtitles, dialogue ducking, replayable briefings, checkpoint recovery and an HQ debrief. Make optional relic clues reward exploration without blocking the story.

**Pass when** fresh and returning players can finish the whole route, skip every sequence, reload mid-chapter and receive each reward once. Check both heroes and a muted run.

## Phase 12 · Roll the quality bar across Mumbai

Upgrade in waves. Keep unfinished areas playable at their current quality. Open future map areas only after their routes, collisions and destinations work.

| Wave | Districts | Recognisable detail and gameplay test |
| --- | --- | --- |
| A | Marine Drive, Churchgate, Fort, Colaba | Queen’s Necklace, platforms, Rajabai, cafés, Gateway and harbour. Walk from a train to the waterfront. |
| B | Worli, Lower Parel, Mahim, Bandra | World Towers, mill terraces, high-rise rescues, Coastal Road and Sea Link. Fly the storm route. |
| C | Juhu, Versova, airport, Goregaon, Borivali | Beaches, T2, Film City sets, Aarey, Sky City, locals and national park. Follow a northbound train from the air. |
| D | Powai and eastern waterfront | Lake, gardens, mangroves, Sewri and the Atal Setu approach. Verify shoreline and long-distance visibility. |

**Pass each wave** with a street, rooftop, night and rain comparison, one on-foot interaction, a high-speed crossing in both directions and a map return. Confirm unique local sounds, safe landings, working phone markers and stable memory after repeated visits.

## Phase 13 · Performance, accessibility and release readiness

These are proposed internal targets. Measure them from Phase 4 onward. They are not current results or platform requirements.

| Preset | Target on named test hardware | Scale first |
| --- | --- | --- |
| Mobile | 30 fps, 33.3 ms per frame | Render scale, shadow distance, crowd animation frequency, reflections |
| Balanced | 45–60 fps, 22.2–16.7 ms | Crowd density, shadow resolution, weather particles |
| Ultra | 60 fps, 16.7 ms | Contact shadows, reflection quality, far detail |

- Record hardware, browser, preset, download bytes, cold-start time, median and 95th-percentile frame times, memory trend and loading stalls. Set asset and download caps from the measured Phase 4 baseline. Test a ten-minute loop on physical Android, iPhone and desktop. Include a busy platform, storm flight and repeated HQ visits.
- If a preset misses its target, reduce distant detail, reflections and particle density first. Protect nearby character quality, input responsiveness, collision and mission cues. Check for memory growth after streaming districts out.
- Run TypeScript and production build checks. Test standalone and SDK lifecycle, platform mute including PA clips, guest reload, save migration, signed-in sync where available, interrupted loads and network fallback. Verify captions, reduced motion, touch safe areas and both orientations.
- Audit model, texture, font, animation and audio rights and credits. Keep an issue list with measured results and failed devices. Require no unresolved progress blockers, lost saves or inaccessible controls before release.
- Keep the project unpackaged until the owner explicitly requests a ZIP. Run any checks requiring an uploaded build once authorised.

## First implementation handoff · Complete

See the [measured desktop comparison](PHASE-4-RESULTS.md) and [asset register](ASSETS.md).

The pilot covers one rigged civilian at Marine Drive and in the Worli rescue. Review the walk, turn and carry animations at normal play speed. Approve the rig and asset cost before producing the remaining cast.
