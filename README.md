# first chair

Ski Heavenly at true scale, in the browser. Ride the chair up, talk to people, ski any of 130 real Lake Tahoe runs, take a sled, or do flips in the trick park.

**[Play it](https://opentoken-projects.vercel.app/first-chair/)** · **[On OpenToken](https://opentoken2.vercel.app/p/first-chair)**

Want to change something? Fork it and open a pull request. If the game still starts, it merges by itself and is live a couple of minutes later. More in [AGENTS.md](AGENTS.md).

## Where things are

Plain JavaScript modules and three.js. No build step.

| | |
|---|---|
| `main.js` | starts everything and draws each frame |
| `game.js` | runs, races, points, keys, the camera |
| `challenge.js` | share a finish time or race a friend’s target on the same run |
| `ride.js` | how skis and the sled move over snow |
| `air.js`, `park.js` | tricks, and the three jumps on Groove Park |
| `skier.js`, `body.js` | bodies and how they move |
| `tumble.js` | falls: a jointed body that hits, tumbles and slides |
| `live.js` | everybody else who is playing |
| `walk.js`, `folk.js`, `voices.js` | the lift tops, lodges and people to talk to |
| `terrain.js`, `trees.js`, `rocks.js`, `built.js`, `place.js` | the mountain, trees, stones, lifts and lodges |
| `style.css`, `ui.js`, `map.js`, `bigmap.js` | what is written on the picture, and the maps |

On `localhost`, `window.G` has the game's insides, and `G.play(seconds)` runs it ahead.

## Please keep

- The camera is steady: no shake, sway or tilt.
- The mountain is measured. Trees, runs and lifts stand where they really are, so don't move or invent them.
- Test on a phone-sized screen too.

## Sources

The code is MIT. The data has its own terms:

- Elevation and aerial pictures: USGS, public domain. Trees: USGS laser scans, USDA NAIP and modified Copernicus Sentinel data 2020–2026.
- Runs, lifts and buildings: © OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/).
- `voice/`: made with ElevenLabs, not for commercial use.
- [three.js](https://threejs.org), MIT.

Fan-made. Not affiliated with Heavenly or Vail Resorts.
