# AgeOfAstras
A modern mythological action-puzzle game where one man wields celestial weapons to stop disasters in the present day.

## Play the Worli prototype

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

## Worli tower rescue

After choosing a hero, answer the incoming dispatch call or ignore it and call back from the phone (P). Hold R or the BOOST button to approach the marked balcony. Use A/D or the stick while boosting to steer through gold rings. Press E or tap the waves button when it lights up to secure the civilian. Boost back to the rooftop cross and use the same action to set them down. Repeat for all three, then cast Varunastra from the pad. The 150-second target grants bonus XP. You can still finish in overtime. The phone shows saved rescues, rank and best time. In free flight, hold R to accelerate or Shift to dive into a shockwave landing.

## Observatory campaign

Use **H** or **HQ** to visit the headquarters over the Arabian Sea. Walk between the six pedestals, use **E** or the waves button for the console and choose Missions. Fly to the first core, choose the unlocked Astra with **Q** or the Prana button, then press **G** or Fly to signal to reach each objective. Manual movement cancels guided flight. Cast with **E** or waves. A cast in the gold timing window earns 50 extra XP.

The five chapters follow a train emergency, an airport smoke cloud, a grid outage, a Sea Link fracture and a monsoon. Discoveries, completed objectives, three upgrade tracks, suit finishes and ten hidden relics save automatically. Resume from Missions after a reload. The Armour tab grants one point per 150 XP without spending reputation. The Vault gives a relic clue and lets you practise unlocked effects without spending Prana.

## Mumbai free roam

Open the map with M and select a guided flight. Try Borivali station, Churchgate, Marine Drive or Colaba cafés. In free roam, approach a food cart and press E or tap the waves button to restore 25 health and 40 Prana. Servings have a shared 15-second cooldown. A game day lasts 12 minutes. Tap the clock to skip to morning, midday, dusk or night.

The city compresses geography and travel times. Departure boards and English voice clips use selected scheduled services on the game clock. Aircraft and train animations loop independently. There is no live feed. Keep timetable.json and public/pa clips in sync by service number.

Schedule references include Western Railway [up](https://wr.indianrailways.gov.in/wr-view/HQ/Head%20Quarter/1777701330288-UP%20AC%20PTT%20%2001.05.2026.pdf) and [down](https://wr.indianrailways.gov.in/wr-view/HQ/Head%20Quarter/1777701279370-DN%20AC%20%20PTT%20%20%2001.05.2026.pdf) AC timetables, [Emirates](https://www.emirates.com/in/english/destinations/bom/dxb/flights-from-mumbai-to-dubai/) and [Air India](https://www.airindia.com/en-in/mumbai-to-london-flight-schedule).

## Mumbai Reborn · Civilian pilot

Fly to Marine Drive to see Kabir by the bhel puri cart. Answer dispatch to rescue him first at Worli. In development, add `?civilian=legacy` to compare the original model. See [measurements and test commands](PHASE-4-RESULTS.md) and the [asset register](ASSETS.md).

The [Phase 4 rollout](PHASE-4-RESULTS.md) adds new suits for both heroes, five shared crowd models and sari and kurta variants. Try the Churchgate and Borivali guided flights to see the platform crowds.
