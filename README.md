# AgeOfAstras
A modern mythological action-puzzle game where one man wields celestial weapons to stop disasters in the present day.

## Play in Mumbai

Use Node.js 22.12 or newer. Run `npm ci` and `npm run dev`, then open the local URL. Add `?sdk&muteAudio=true` to test CrazyGames local mode. Run `npm run build` to create the production web game in `dist`. Serve it over HTTP or upload the contents as a ZIP with index.html at its root.

Select Veer or Tara on the home screen. Watch the armor assemble or select Skip. Use Pause → Change hero during play to switch without restarting the mission.

Press F to lift off and hover. Move to fly over Worli and the water, then descend over land to touch down. The phone shows your altitude, movement mode and mission status. Walk forward off the roof to glide. Approach the flooded road, preview the channel, invoke Varunastra, then recall it after the ambulance reaches the hospital. Explore Worli to collect three fragments. The pause menu lets you return to the rooftop or replay the rescue.

| Action | Desktop | Touch |
| --- | --- | --- |
| Move and look | WASD and drag | Left stick and drag the scene |
| Jump or toggle glide | Space | Feather |
| Toggle powered flight | F | Bird |
| Ascend or descend in flight | Hold Space or Shift | Hold up or down |
| Phone HUD and city dispatch | P | Phone |
| Preview, invoke, recall | E | Waves |
| Change camera | V | Eye |
| Map | M | Map icon |
| Pause | Esc | Pause icon |

The hospital mission starts in Worli. Open the map to fly to the Sea Link, Antilia, the Gateway of India, Mumbai Airport or Coastal Road. Select Ocean House or Palm Villa to land near a glowing entrance. Walk inside to switch to first person, then go around the coffee table to reach the kitchen or bedroom. Walk back through the front door to leave. On mobile, tap the radar or map button, pinch to zoom, and tap a label to fly or set a waypoint. Full map restores the overview. City atlas shows the wider region and future districts. Movement input takes over steering. Use Pause → Return to rooftop to head back. The hero starts with 100 HP. Moving street cars deal 32 damage, buses deal 50 and high-speed flight into buildings deals 18. At zero HP the hero returns to the checkpoint with full health. Mumbai is a compressed game map with stylized landmarks. See [tasks and release checks](TASKS.md).

## Marine Drive sunset rescue

Answer the incoming call or use **Call dispatch** on the phone. On touch, tap **BOOST** once to guide your flight to Kabir. Tap **STOP** or move the stick to take over. On desktop, hold **R**. When the pickup lights up, tap the waves button or press **E**. Boost back to the bhel puri cart and set Kabir down to earn 200 XP.

## Worli tower rescue

Open the phone (P), choose **Worli · Tower fire** and accept the call. Hold R or the BOOST button to approach the marked balcony. Use A/D or the stick while boosting to steer through gold rings. Press E or tap the waves button when it lights up to secure the civilian. Boost back to the rooftop cross and use the same action to set them down. Repeat for all three, then cast Varunastra from the pad. The 150-second target grants bonus XP. You can still finish in overtime. The phone shows saved rescues, rank and best time. In free flight, hold R to accelerate or Shift to dive into a shockwave landing.

## Observatory campaign

Use **H** or **HQ** to visit the headquarters over the Arabian Sea. Walk between the six pedestals, use **E** or the waves button for the console and choose Missions. Fly to the first core, choose the unlocked Astra with **Q** or the Prana button, then press **G** or Fly to signal to reach each objective. Manual movement cancels guided flight. Cast with **E** or waves. A cast in the gold timing window earns 50 extra XP.

The five chapters follow a train emergency, an airport smoke cloud, a grid outage, a Sea Link fracture and a monsoon. Discoveries, completed objectives, three upgrade tracks, suit finishes and ten hidden relics save automatically. Resume from Missions after a reload. The Armour tab grants one point per 150 XP without spending reputation. The Vault gives a relic clue and lets you practise unlocked effects without spending Prana.

## Mumbai free roam

Open the map with M and select a guided flight. Try Borivali station, Churchgate, Marine Drive or Colaba cafés. In free roam, approach a food cart and press E or tap the waves button to restore 25 health and 40 Prana. Servings have a shared 15-second cooldown. A game day lasts 12 minutes. Tap the clock to skip to morning, midday, dusk or night.

The city compresses geography and travel times. Departure boards and English voice clips use selected scheduled services on the game clock. Aircraft and train animations loop independently. There is no live feed. Keep timetable.json and public/pa clips in sync by service number.

Schedule references include Western Railway [up](https://wr.indianrailways.gov.in/wr-view/HQ/Head%20Quarter/1777701330288-UP%20AC%20PTT%20%2001.05.2026.pdf) and [down](https://wr.indianrailways.gov.in/wr-view/HQ/Head%20Quarter/1777701279370-DN%20AC%20%20PTT%20%20%2001.05.2026.pdf) AC timetables, [Emirates](https://www.emirates.com/in/english/destinations/bom/dxb/flights-from-mumbai-to-dubai/) and [Air India](https://www.airindia.com/en-in/mumbai-to-london-flight-schedule).

## Mumbai Reborn · Civilian pilot

Fly to Marine Drive to see Kabir by the bhel puri cart. The default call leads to the pier. Use the tower fire option for the balcony rescue. In development, add `?civilian=legacy` to compare the original model. See [measurements and test commands](PHASE-4-RESULTS.md) and the [asset register](ASSETS.md).

The [Phase 4 rollout](PHASE-4-RESULTS.md) adds new suits for both heroes, five shared crowd models and sari and kurta variants. Try the Churchgate and Borivali guided flights to see the platform crowds.

## Performance and save checks

The normal standalone build uses this browser's local storage. Keep the same origin when checking a saved game. CrazyGames uses SDK v3 Data. Enable Progress Save on the platform. A failed read leaves the original record untouched. The retry button reloads for a fresh read, or retries an unsaved write in memory. A delayed platform response can complete a pending first save if the slot was empty. An existing platform record takes precedence on reload.

Use Node 22.12 or newer with Chrome installed. Run each check separately without other GPU-heavy work.

- Run `node tools/save-check.mjs` to check the production storage adapter in temporary browser profiles with a simulated SDK.
- Run `npm run build` before `node tools/flight-check.mjs --pairs=5`. This serves the output locally and runs five pairs of cold and warm visits for desktop and touch emulation. It verifies the saved rescue count and XP after each handoff. Individual traces and results.json stay under .qa.
- Run `node tools/mobile-check.mjs` against the same build to check rotation, multi-touch, cancellation, camera changes, the map and automatic resolution adjustment.
- In development, open `?profile` and inspect the Performance panel for the astra measures. The frame breakdown keeps up to 600 frames. The city, storage, save, selection and playable milestones also work in production. All measurements stay in the browser.
- For the development checks, serve the game at localhost port 4188 or set GAME_URL. Try `node tools/sunset-check.mjs --mobile`, `node tools/landing-check.mjs --mobile`, `node tools/civilian-check.mjs rig` and `node tools/crowd-check.mjs blocked`. Omit --mobile for desktop.
