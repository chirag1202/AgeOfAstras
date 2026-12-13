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
