# Duskline v6

**[Play solo or co-op in your browser](https://asaha96.github.io/duskline/?v=6)** · [Download solo for offline play](https://github.com/asaha96/duskline/releases/latest/download/Duskline-Solo.html) · [Optional LAN server](https://github.com/asaha96/duskline/releases/latest/download/Duskline.cjs)

A third-person rooftop roguelike for one to four players. Pick one of six heroes, chain jumps and dashes through 25 levels, and build around stackable relics. Beat the Last Conductor at Midnight Exchange to finish the run.

![The last train at sunset](docs/title.png)

## Play online with friends

1. Open the [browser game](https://asaha96.github.io/duskline/?v=6) on desktop and choose **Enter the city → Co-op → Create room**.
2. Choose **Copy link**. Send the link to up to three friends. Opening it joins the lobby directly. You can also type the ten-character code in **Co-op**.
3. Everyone can select a hero in the lobby. The creator chooses **Start run** after everyone arrives. Each reward screen lasts at most five seconds. The first card is selected automatically if time expires.

The creator's tab runs the shared simulation. Keep it open and active. Closing, refreshing or leaving ends the room. The game uses PeerJS Cloud for signaling and WebRTC for peer connections. Invite trusted friends only. Peers can see each other's IP addresses. There is no account, matchmaking or rejoin after launch. Some network and firewall configurations can prevent a connection. Try a different network or the optional LAN server below.

## Ride the last train to dawn

Press **Play music** on the title screen to start the opening theme, or enter the city to start it automatically if sound is enabled. The score shifts as the squad enters combat, encounters a guardian and reaches the credits. The 31 spoken dispatches are embedded in the game. You can turn the narration off separately in Settings.

The sun has stopped over Cinder Heights. Follow the crew’s dispatches through Glasswater Port, the Narrows and Ember Caldera to Midnight Exchange. The 25 stops alternate between five districts. The train departs automatically between reward stops. The route above the reward cards shows your progress. If you pick early, the next dispatch appears again in the arena.

- In a relay, touch three golden signals. The gold arrows point toward off-screen towers. Split up in co-op.
- In a hunt, defeat the three elites. In a lockdown, survive until the clock runs out. In a clear or guardian fight, finish every enemy.
- Guide the tram by staying within eight meters. In a capture mission, hold each gold circle for four seconds. Split the crew to capture both at once.
- In a flood, steer with WASD, hold C to dive and use Space to surface. Look for a gold beam on salvage missions and dive to the key below. Staying submerged costs health every quarter second. Damage climbs from about 8 to 20 HP per second over five seconds. Surface to reset it.
- Use high ground when the tide rises. Escape acid pools and lightning strikes before the circles fill. Low gravity gives you extra air time.
- Hit the golden weak point on an unshielded guardian for 1.75× primary damage, or 2.5× with Sunbreaker. Each guardian has three attack phases. Touch the gold seals to break its shield between phases. One seal appears at the first break and two at the second.
- Walk over green kits to restore up to 32% of maximum health. Gold doubles primary damage and violet doubles skill damage for five seconds. Pickups disappear after 15 seconds.
- After the first level, each stop has a 2% chance to become a zombie round. A guardian arrives with 50% extra health. The first kill starts a shared 90-second timer. If enemies remain when it expires, each defeated enemy has a 50% chance to return. The next kill starts a new window. Clear the room to advance immediately.

## Explore the cast

![Duskline hero selection](docs/select.png)

Click any of the four ability icons on the hero screen to preview the move. Press **E** or **Q** for a quick replay. Choose **3D Models** on the hero screen. Drag to rotate, scroll to zoom, or use the arrow keys to change characters. **Portrait** frames a hero’s face. **Run** loops their stride. Click any of their three ability names to replay the motion from your current angle. Copy the address to share the selected hero and move.

[See Vex up close](https://asaha96.github.io/duskline/?v=6&portrait=1#model-4) · [Watch Kite swing](https://asaha96.github.io/duskline/?v=6&skill=1#model-5) · [Watch Ash use Red Requiem](https://asaha96.github.io/duskline/?v=6&skill=3#model-6) · [Watch Kite in combat](https://asaha96.github.io/duskline/?v=6&combat=1#model-5)

All six heroes use procedural face meshes, animated eyelids and expressions, and layered hair that responds to turns and landings. The gallery and combat share the same skeletal animation code. The gallery keeps movement on the platform and shows the poses without combat targets. In a run, the simulation sends cast counters to each player so a missed snapshot does not erase a short action.

![Kite in the 3D model gallery](docs/kite.png)

## Play solo

Open the browser link above on a desktop with WebGL 2, a keyboard, and a mouse. For offline play, save **Duskline-Solo.html** and open it in Chrome. The file contains all six heroes, the simulation, fonts, art and sound. No installation or server is needed.

## Optional LAN co-op

One person downloads **Duskline.cjs** and installs [Node.js](https://nodejs.org/) 22.16 or newer. In the folder with the downloaded file, run the following command.

```sh
node Duskline.cjs
```

1. Open [localhost on port 4173](http://localhost:4173), enter the city, choose a hero and click **Co-op → Create room**.
2. Copy the invite link. Friends on the same network open it in a browser, and select a hero in the lobby. Only the host needs Node. A four-digit room code also works if everyone is already on the same game server.
3. The host clicks **Start run** once the squad is ready. Everyone gets **five seconds** to pick a reward between levels. The timer names the first card as the automatic pick. The next level starts immediately if everyone chooses early. Leave the terminal open during play and press Control-C there to stop hosting.

Use a trusted network that allows device-to-device traffic. If an invite points to the wrong adapter, use the host's reachable LAN address with the same port and room code. This version uses WebSockets. It runs independently of the online rooms.

![Four-player combat on Cinder Heights](docs/rooftop.png)

## Run from source

```sh
git clone https://github.com/asaha96/duskline.git
cd duskline
npm ci
npm start
```

On macOS you can also open **Play Duskline.command** from the checkout with Node installed. The first installation needs internet access. The Node build needs no external service after that. To run the browser-to-browser edition locally, run `npm run build` and serve `dist/site` over localhost or HTTPS. The invite link uses the public page origin and path.

## Docker

Run these commands from the checkout. The first builds one self-contained image. The second starts the game.

```sh
docker build -t duskline .
docker run --rm -p 4173:4173 duskline
```

For a LAN party with Docker, open the game using the host computer's LAN address instead of localhost before creating the room. You can also set `-e PUBLIC_URL=http://YOUR_LAN_IP:4173` before the image name to specify the invite origin.

## Node hosting model

One Node process serves the browser client and handles WebSocket rooms, combat and drafting on the same port. No database or build service is needed. Each room lives in memory. Restarting the host ends all runs. A disconnected player leaves the run. The game has no public matchmaking, account saves or mid-run reconnection.

| Setting | Purpose |
| --- | --- |
| `PORT` | TCP port for HTTP and WebSockets. Defaults to 4173. |
| `PUBLIC_URL` | Optional external origin for invitations, including scheme and port. |
| `GET /healthz` | Returns HTTP 200 with `ok` while the host is serving. |

Use a single instance. If you run it behind a reverse proxy, forward WebSocket upgrades and serve it at the root of a dedicated origin. Room codes are for finding games. The prototype has no authentication or public-server abuse protection.

## Movement and combat

| Input | Action |
| --- | --- |
| Mouse and WASD | Aim and steer. Click the play area if the cursor is free. |
| Hold left click | Primary attack |
| Right click, E, Q | First skill, second skill, ultimate. Click an icon on the hero screen to preview it. |
| Hold Space | Chain jumps and preserve speed. Release and tap again to jump in midair. Swim up in water. |
| Shift | Dash in the input direction. With no directional key, dash forward. |
| C | Dive in water, slide on land or fast-fall in the air. Release Space to fast-fall. |
| Hold Tab | Inspect relics and active combinations. Combat continues. |
| Escape | Settings and controls. Pauses solo runs only. |
| 1–3 | Take a reward between levels. |

Teal rings launch you. Red rings mark incoming attacks. Get outside the circle or jump above it before the inner ring reaches the edge. Stay within five meters of a fallen ally for two seconds to revive them. If the whole team goes down, the run ends.

## Try these routes

- **Rook** works well for a first run. Roll with E to prime a heavy hit. Pair Mainspring with Spectral Twin for a second phantom shot.
- **Vale** can hover above a fight while her crew heals. Use Jetstream to trigger Cloudburst once you draft it.
- **Brick** can store damage with Ironclad and take it into a crowd. Charge through the group before the blast.
- **Vex** can group enemies with Gravity Well and drain them with Last Rites. Binary Sun pulls stragglers into another blast.
- **Kite** rewards speed. Hold right click, steer into the swing, release near the bottom of the arc and press E to convert velocity into a dive. Live Wire lets you launch straight into another swing.
- **Ash** can refresh Ghost Cut by finishing a target. Parry immediately before a red ring fills to counterattack.

A successful run awards five regular relics after levels 1, 7, 10, 16 and 19 and three powers after levels 4, 13 and 22. A regular relic can stack until it reaches its limit. Powers are unique. Complete a pairing to trigger its bonus automatically. New runs reset everything except audio and mouse settings.

## Development

- `npm run build` creates both downloadable files under `dist/`. The Node build bundles the WebSocket server, client and assets into one file. The HTML build uses the same session and simulation code through an in-memory connection. The separate `dist/site/index.html` is the single-file GitHub Pages version with online co-op. Its models, materials, motion curves, environment and portraits are generated in JavaScript with Three.js. Fonts and libraries are embedded. Opening the menu or playing solo needs no game asset requests. The previous illustrated menu artwork remains in the source archive only.

- `npm test` checks the simulation, six kits, drafting, movement, revives, phase gates and both run endings.
- `npm run balance` runs the seeded comparisons in [the tuning report](BALANCE.md).
- With the game server running, `npm run network` starts a separate automated party and tests the four-player limit and progression. It takes around five minutes.

[Research and developer sources](RESEARCH.md) · [Legacy illustration credits and prompts](ART.md)

The client uses Three.js. The server runs a fixed-step simulation and sends snapshots over WebSockets. Teammate positions and aim use a short interpolation buffer. Local aiming responds directly to mouse movement. The five districts have different layouts. The third and fourth guardians reuse the first two rigs with different attacks. The stakes, timings and builds are an initial tuning pass. The combat benchmark uses scripted players.


## Rebuild the face lighting

All six faces and hairstyles are made from code. The browser uses a small table of contact shadows computed from the same geometry. Normal builds use the included table. To regenerate it after changing the face meshes, run these commands from the repository root with Blender 5.3.1 installed and its executable on your path.

```sh
node tools/heads.js
blender -b --factory-startup --python-exit-code 1 -P tools/occlusion.py -- "$PWD/dist/heads"
cp dist/heads/occlusion.js public/occlusion.js
```

The bake traces 48 rays per sample. Neither Blender nor a voice service is needed to play. The dialogue was recorded with ElevenLabs and travels with every build. No API key is needed.
