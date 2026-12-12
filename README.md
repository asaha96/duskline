# Duskline v2

**[Play solo in your browser](https://asaha96.github.io/duskline/)** · [Download solo for offline play](https://github.com/asaha96/duskline/releases/latest/download/Duskline-Solo.html) · [Download the co-op host](https://github.com/asaha96/duskline/releases/latest/download/Duskline.cjs)

A third-person rooftop roguelike for one to four players. Pick one of six heroes, chain jumps and dashes through nine waves, and build around stackable relics. Beat the Last Conductor at Midnight Exchange to finish the run.

![Duskline's six-hero selection screen with Rook selected](docs/select.png)

## Explore the cast

Choose **3D Models** on the hero screen. Drag to rotate, scroll to zoom, and choose **Play action** to preview the animation. Use the left and right arrows to cycle through the cast. The gallery uses the same models as combat.

[See Rook](https://asaha96.github.io/duskline/#model-1) · [See Kite](https://asaha96.github.io/duskline/#model-5) · [See the Cinder Imp](https://asaha96.github.io/duskline/#model-7) · [See the Last Conductor](https://asaha96.github.io/duskline/#model-12)

![Kite in the 3D model gallery](docs/kite.png)

## Play solo

Open the browser link above on a desktop with WebGL 2, a keyboard, and a mouse. For offline play, save **Duskline-Solo.html** and open it in Chrome. The file contains all six heroes, the simulation, fonts, art and sound. No installation or server is needed.

## Host co-op

One person downloads **Duskline.cjs** and installs [Node.js](https://nodejs.org/) 22.16 or newer. In the folder with the downloaded file, run the following command.

```sh
node Duskline.cjs
```

1. Open [localhost on port 4173](http://localhost:4173), choose a hero and click **Co-op → Create room**.
2. Copy the invite link. Friends on the same network open it in a browser, select a hero and click **Join**. Only the host needs Node. A four-digit room code also works if everyone is already on the same game server.
3. The host clicks **Start run** once the squad is ready. Everyone gets **eight seconds** to pick a reward between waves. The timer names the first card as the automatic pick. The next wave starts immediately if everyone chooses early. Leave the terminal open during play and press Control-C there to stop hosting.

Use a trusted network that allows device-to-device traffic. If an invite points to the wrong adapter, use the host's reachable LAN address with the same port and room code. The browser-only solo edition runs entirely on your computer. Use the host download for multiplayer.

![Four-player combat on Cinder Heights](docs/rooftop.png)

## Run from source

```sh
git clone https://github.com/asaha96/duskline.git
cd duskline
npm ci
npm start
```

On macOS you can also open **Play Duskline.command** from the checkout with Node installed. The first installation needs internet access. The game needs no external service after that.

## Docker

Run these commands from the checkout. The first builds one self-contained image. The second starts the game.

```sh
docker build -t duskline .
docker run --rm -p 4173:4173 duskline
```

For a LAN party with Docker, open the game using the host computer's LAN address instead of localhost before creating the room. You can also set `-e PUBLIC_URL=http://YOUR_LAN_IP:4173` before the image name to specify the invite origin.

## Hosting model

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
| Right click, E, Q | First skill, second skill, ultimate. Hover icons in hero selection for details. |
| Hold Space | Chain jumps and preserve speed. Release and tap again to jump in midair. |
| Shift | Dash in the input direction. With no directional key, dash forward. |
| C | Slide on the ground or fast-fall in the air. Release Space to fast-fall. |
| Hold Tab | Inspect relics and active combinations. Combat continues. |
| Escape | Settings and controls. Pauses solo runs only. |
| 1–3 | Take a reward between waves. |

Teal rings launch you. Red rings mark incoming attacks. Get outside the circle or jump above it before the inner ring reaches the edge. Stay within five meters of a fallen ally for two seconds to revive them. If the whole team goes down, the run ends.

## Try these routes

- **Rook** works well for a first run. Roll with E to prime a heavy hit. Pair Mainspring with Spectral Twin for a second phantom shot.
- **Vale** can hover above a fight while her crew heals. Use Jetstream to trigger Cloudburst once you draft it.
- **Brick** can store damage with Ironclad and take it into a crowd. Charge through the group before the blast.
- **Vex** can group enemies with Gravity Well and drain them with Last Rites. Binary Sun pulls stragglers into another blast.
- **Kite** rewards speed. Hold right click, steer into the swing, release near the bottom of the arc and press E to convert velocity into a dive. Live Wire lets you launch straight into another swing.
- **Ash** can refresh Ghost Cut by finishing a target. Parry immediately before a red ring fills to counterattack.

You draft five regular relics and three powers during a successful run. A regular relic can stack until it reaches its limit. Powers are unique. Complete a pairing to trigger its bonus automatically. New runs reset everything except audio and mouse settings.

## Development

- `npm run build` creates both downloadable files under `dist/`. The Node build bundles the WebSocket server, client and assets into one file. The HTML build uses the same session and simulation code through an in-memory connection.

- `npm test` checks the simulation, six kits, drafting, movement, revives, phase gates and both run endings.
- `npm run balance` runs the seeded comparisons in [the tuning report](BALANCE.md).
- With the game server running, `npm run network` starts a separate automated party and tests the four-player limit and progression. It takes roughly two minutes.

[Research and developer sources](RESEARCH.md) · [Illustration credits and prompts](ART.md)

The client uses Three.js. The server runs a fixed-step simulation and sends snapshots over WebSockets. Teammate positions and aim use a short interpolation buffer. Local aiming responds directly to mouse movement. The three districts share a rooftop layout and have distinct bosses. The stakes, timings and builds are an initial tuning pass. The combat benchmark uses scripted players.
