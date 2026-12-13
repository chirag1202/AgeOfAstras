# AgeOfAstras — Game design and platform implementation

## Mumbai is the playable world

AgeOfAstras is a third-person 3D action-puzzle game set across present-day Mumbai. One caped hero explores a fictionalized version of the city, responds to emergencies, and discovers celestial weapons. An alert on his phone says someone has scheduled a Brahmastra invocation. Finding out who set it and where it will happen takes him across the city. The mythology comes through the weapons and their histories. No deities appear.

### Exploring the city

Build Mumbai as connected, revisitable neighborhoods. From a rooftop, the player can spot an incident, choose a landing point and glide toward it. At street level, residents point out shortcuts and problems the player couldn't see from above. A market lane, railway footbridge or passage under a flyover can serve as a route between missions and later become the site of a crisis.

Between calls, the player can follow a lead on the phone map, explore a side street for a relic clue, or revisit a familiar landmark with a new ability. For example, a station rooftop visible on the first glide becomes reachable once the hero learns to lift his cape with Vayavyastra. Story missions grant the astras required to progress. Optional discoveries unlock new ways to use them.

### Mumbai landmark map

The hero's phone opens to a north-up view of Mumbai from Colaba to Borivali. Show the full city from the first mission, with the Arabian Sea to the west, the harbour to the east and forest in the north. Compress travel distances while preserving the coastline, the order of neighborhoods and the relative positions of landmarks.

At city scale, draw the Sea Link across the water, Marine Drive as a glowing crescent, the skyline as a band of towers, the national park as a forested area and Film City as a studio complex. Keep all five named and visible even before their districts open. Use the same silhouettes in the 3D world when the player is within sight of them. From a Worli rooftop, for example, the player should be able to face the bridge, turn inland and recognize the towers on the map.

| Area | Landmarks on the map | How players recognize the area |
| --- | --- | --- |
| Colaba and Fort | Gateway of India, Taj Mahal Palace, Colaba Causeway, Kala Ghoda, Chhatrapati Shivaji Maharaj Terminus (CSMT) | Harbour ferries, a waterfront arch and a station clock tower |
| Back Bay | Nariman Point, Marine Drive, Wankhede Stadium, Girgaon Chowpatty, Malabar Hill | The Queen's Necklace lights trace the curve of the bay at night |
| Central Mumbai | Mahalaxmi Racecourse, Dhobi Ghat, Lower Parel and Worli skyline, Worli Sea Face | Towers rise above mill chimneys, laundry terraces and the oval racecourse |
| Mahim Bay | Bandra–Worli Sea Link, Bandra Fort, Bandstand, Shivaji Park | Cable towers span the bay between the Worli and Bandra shores |
| Western suburbs | Carter Road, Juhu Beach, Versova Beach, Mumbai airport | Beachfront promenades and aircraft descending over the suburbs |
| Goregaon East | Film City, Aarey Colony | Studio lots and outdoor sets give way to wooded hills |
| Northern Mumbai | Sanjay Gandhi National Park, Kanheri Caves, Borivali park entrance | A broad forest canopy, winding trails and rock-cut caves |
| Eastern suburbs | Powai Lake, Hiranandani Gardens, Vihar Lake, Vikhroli mangroves | Lakeside towers and a branching tidal shoreline |
| Eastern waterfront | Sewri mudflats, Mumbai end of Atal Setu | A long bridge runs east across the harbour toward Navi Mumbai |

Zooming in reveals individual places, railway lines, local streets and incident markers. Tapping a landmark shows its name, district and accessibility. Allow waypoints in playable areas. Shade future districts and label them as unavailable. Keep story clues hidden until discovered, even when the landmark itself is visible. Let players pan and zoom with touch or mouse and recenter on the hero.

Keep the landmark directory separate from mission scripts. Each place has a stable ID, map position or outline, district, display name and optional links to viewpoints, missions and discoveries. Use lightweight map artwork for distant districts and load detailed 3D scenery as the player approaches playable areas.

### Opening campaign

| Mission | Place and objective | What carries forward |
| --- | --- | --- |
| 01 · The Second Alert | Divert floodwater outside a hospital, let an ambulance through and recall Varunastra. | Keep Varunastra, receive a lead at the railway station and uncover the scheduled Brahmastra alert. |
| 02 · Smoke Above the Tracks | Clear smoke with Vayavyastra and use Arjuna's bow to create a crossing for stranded commuters. | Use wind-assisted glides to reach higher rooftops and the bow to cross gaps. |
| 03 · Under the Flyover | Free a blocked service gate with Bhima's gada and use Varunastra to keep the passage clear. | Revisit blocked routes with the gada and investigate further leads across Mumbai. |

These missions open the citywide campaign. Plan for four playable astras across Mumbai, with the remaining two to be designed around later districts. The scheduled Brahmastra invocation ties the investigations together.

## First playable build — one district and Mission 01

Build one explorable neighborhood with a rooftop start, market lane, hospital approach and pump yard. Give the player a choice of street and rooftop routes. Teach the player to preview, invoke and recall Varunastra during the hospital rescue. Keep the hero's movement, cape and camera available throughout the district, including outside mission boundaries.

After the ambulance arrives, save the outcome and return control to the player in the same neighborhood. Show the railway lead on the phone map and let the player continue exploring. The railway mission and later districts are planned for subsequent builds. Keep mission triggers, objectives and completion separate from city traversal so each new incident can use the same streets and controls.

**Acceptance check.** Reach the hospital by either route, finish the rescue, then glide or walk back to the market. Verify that the city remains playable, the railway lead is visible and returning to the hospital does not restart Mission 01.

**Map acceptance check.** On desktop and a landscape phone, open the map from the starting rooftop. Find all five signature landmarks without overlapping labels, zoom to a secondary landmark, then recenter and set a reachable waypoint. Confirm future areas are clearly marked. After Mission 01, verify the railway lead appears on the same map and survives reload.

## CrazyGames web build

- For a TypeScript web build, load the official HTML5 v3 SDK before game code in the CrazyGames entry point and await `window.CrazyGames.SDK.init()` before any SDK calls. Use a platform adapter so local builds and future mobile wrappers boot independently of the SDK. If the SDK fails on CrazyGames, log the failure and allow the rescue to load so it can be diagnosed and played.
- Call `gameplayStart()` when the player first controls the hero and whenever play resumes after a break. Call `gameplayStop()` on pause, return to menu or a results screen that suspends play. Keep gameplay active when a mission flows directly into city exploration. Avoid duplicate events and ignore browser focus changes alone.
- Keep ads out of the first playable build. Review submission requirements before adding monetization.
- Package with relative asset URLs. Load the rooftop, hero, and first rescue assets ahead of gameplay. Defer later neighborhoods and optional presentation assets. Test a production ZIP in the CrazyGames preview and inspect the SDK event logs.

### Audio muting in the first playable build

After SDK initialization, read `SDK.game.settings.muteAudio` before playing any sound. Subscribe once with `SDK.game.addSettingsChangeListener(listener)` and apply changes immediately to the master audio output, including rain, music, dialogue, effects, and menu sounds. Remove the listener with `SDK.game.removeSettingsChangeListener(listener)` on teardown.

Mute whenever either CrazyGames or the player requests silence. Save only the player's own audio preference. When CrazyGames lifts its mute, restore the player's chosen settings.

**Acceptance check.** Launch the local SDK build with `?muteAudio=true` and verify silence from the first frame. Toggle the platform mute during the rescue and confirm the in-game control cannot override it. Repeat with the player muted and verify platform unmute leaves the game silent.

### Progress saving in the first playable build

Enable **Progress Save** for the Data module in the CrazyGames submission settings. Use `SDK.data` for guests and signed-in players. The SDK manages guest storage and account sync. Reserve direct `localStorage` access for standalone web builds through the same storage interface.

- After SDK initialization, read `SDK.data.getItem("ageOfAstras.save")` before choosing the starting checkpoint. Parse and validate the versioned JSON record. Start on the rooftop if the key is absent.
- Use `SDK.data.setItem("ageOfAstras.save", JSON.stringify(save))` at checkpoints, on discoveries, on mission completion, and when the player changes audio preferences. Include the district and last safe checkpoint, active and completed missions, available leads, discovered relics, unlocked astras and audio settings. Save each mission outcome, rewards and new map leads together.
- If loading fails or the record is unreadable, preserve the existing save and offer a retry before enabling writes. If saving fails, keep progress in memory, show an unsaved-progress warning, and retry at the next save opportunity.

**Acceptance check.** In CrazyGames Preview, reload as a guest during Mission 01 and again while exploring after it. Confirm the correct checkpoint, Varunastra unlock, completion status, railway lead and audio preference survive. Verify signed-in progress on a second device after sync. Simulate a failed read and confirm a fresh game cannot overwrite the existing record.

## Mobile path

- Support landscape touch from day one. Use left-thumb movement, right-side camera drag, and explicit Glide, Aim/Cast, and Recall controls. Verify that movement and camera input work simultaneously. Route touch and keyboard/mouse into the same gameplay actions.
- Use authored flood routes, a capped render resolution, and scalable rain and lighting. Test the complete rescue in mobile Safari and Chrome on physical devices. Check safe areas, resume after backgrounding, legible prompts, and sustained frame pacing.
- Reuse the web build in an Android/iOS wrapper if device tests pass. Use the same gameplay code with a separate platform adapter for native lifecycle and storage. Verify performance and store requirements before committing to this path as the release strategy.

## HUD for the first playable build

Build the Varunastra indicator and mission alerts with the game's existing UI stack. The HUD reads the invocation state from gameplay and shows Ready, Previewing, Active, and Recalled. Check that each state is readable during the rescue on a phone. Keep the Rive runtime, CLI, and assets out of the first playable build.

## Rive decision after the second mission

Revisit Rive after the railway rescue is playable, once the hero's phone and astra selection have seen real play. Consider it only if several recurring interfaces would benefit from shared interactive animation, such as the phone's incident cards, the astra selector, relic discoveries, and mission results. A single indicator stays in the game's UI.

If the interfaces justify a trial, use Rive CLI to prototype a reusable component and compare it with the existing UI on CrazyGames and on a phone. Check readability, download size, frame pacing, and export terms before adopting it. The game owns input and gameplay state. The 3D renderer owns movement, cape animation, and flood effects.

## References

- [Mumbai landmarks and waterfront](https://maharashtratourism.gov.in/districts/mumbai-city/)
- [Marine Drive and Back Bay](https://www.incredibleindia.gov.in/en/maharashtra/mumbai/marine-drive)
- [Film City location and surrounding districts](https://maharashtra.gov.in/Site/upload/WhatsNew/EOI_26072021.pdf#page=5)

- [CrazyGames SDK setup](https://docs.crazygames.com/sdk/intro/)
- [CrazyGames gameplay lifecycle](https://docs.crazygames.com/sdk/game/)
- [CrazyGames audio settings](https://docs.crazygames.com/sdk/game/#game-settings)
- [CrazyGames Data module and save configuration](https://docs.crazygames.com/sdk/data/)
- [CrazyGames technical requirements](https://docs.crazygames.com/requirements/technical/)
- [Rive CLI documentation](https://rive.app/docs/cli/overview)
- [Rive plans and export terms](https://rive.app/pricing)
