# Tarkov Field Map

Explore 13 Tarkov locations across 60 interactive 2D levels. Find extractions,
transits, landmarks and possible loot locations. Save personal pins and review
screenshots using their filenames. The map runs locally in the browser.

[Development progress and map interface research](./PROGRESS.md)

## Run locally

Use Node.js 22.12 or later. Install the locked dependencies and start the local
production build.

```sh
npm ci
npm start
```

Open [the local map](http://127.0.0.1:4173). The server binds to loopback.
Set the `PORT` environment variable to choose another port.

## Explore the map

- The interface opens in Simplified Chinese. Select **English** or **简体中文**
  in the header to switch languages. The browser remembers the selection.
- Select the location name in the header to change maps. Bookmark a location
  using its URL fragment, such as `#customs` or `#ground-zero`. A transit
  card links to the corresponding destination. Factory opens by default.
- Drag to pan and scroll or pinch to zoom up to 12× on small maps or 64× on large ones. Select a floor or hold
  Alt and scroll. With the map focused, use the arrows, plus, minus and Home.
  **Fit map** restores the original view.
- **Doors & passages** opens a list of schematic corrections on each map
  beyond Factory. Pick an entry to zoom to its floor. Mint dashes indicate
  short connections. Amber bars indicate stairs. Open **Map key** for symbols.
- Choose **Hide all** to inspect the base plan. **Show all** restores the point layers.
- **Online detail** optionally loads a more detailed tile set for ten levels
  across Ground Zero, Customs, Interchange and Reserve. These levels open
  with local plans. When zooming, the previous view stays in place as
  the new tiles arrive. Areas that fail to load keep the available preview
  or local drawing.
- On Factory, expand **Map key** for doorways, locks, breachable doors, vaults and drops.
  Zoom in to read individual thresholds.
- Select **All**, **PMC** or **Scav** under **Exit faction**. This filters
  extraction labels, counts and search results across floors. Shared sites
  appear under either side. Transit and resource layers remain independent.
- Choose a category to browse all floors. Use its eye button to toggle visibility.
  Search for a location, container or example item. Selecting a result switches
  floors and focuses the point. Zoom in to separate crowded markers. The list
  retains every point even when nearby icons are hidden.
- Select a marker to see its floor, coordinates, nearest landmark and any
  access conditions. Use **Add pin here** to save the position.
- Choose **Place pin**, then click the plan or press Enter to pin the center
  of the current view. **Undo pin** removes the last pin on the selected floor.
  The browser keeps pins locally by location between visits.
- Choose **Review capture → Use sample** and submit the form to try an
  example. For a saved capture from the selected map, enter its original filename
  or choose the PNG. The browser uses its name without reading the image.
  Each location remembers its most recent manual review until the page reloads.

## Optional screenshot folder updates

1. Open the viewer on localhost or HTTPS in desktop Edge or Chrome. Select
   the correct location. The filename alone cannot identify the raid map.
2. Open **Review capture** and use **Choose folder and start**. Grant read
   access to the game's Screenshots directory. Wait for the status strip.
   Existing files are skipped so a previous raid does not set the starting point.
3. Open **Floating map** if desired. A new in-game PNG with valid in-bounds
   coordinates updates both views, including the estimated floor. The manual
   review shortcut and sharing checkbox are independent of this mode.
4. Choose **Stop** to end the watch and clear the automatic marker. The
   folder can be reused until you disconnect, switch maps or reload.
   Watching is off by default and never resumes automatically.

The browser checks names in the selected folder only. It uses file modification
times to order shots with the same capture time. Invalid names, nested folders
and older captures are ignored. The marker shows the last accepted screenshot
position and stays there until the next sample. No key listener outside the
map is required. Browser throttling or suspension can delay updates.

The application never writes, deletes or uploads screenshots. Online tile
requests can reveal the part of the map in view. See [game integration](#game-integration)
for the authorization status and [technical notes](./MAP-REVIEW.md) for the
observer and polling fallback.

## Post-raid review and floating reference

Choose the map first. In **Review capture**, choose multiple PNGs or use
**Choose folder** to read a single snapshot of top-level PNG names and
modification times. The newest valid in-bounds capture appears first, ordered
by filename time and then file modification time. Step between captures with
the arrows. The counter includes skipped invalid and out-of-bounds names.
Coordinates alone cannot reliably distinguish different raids or maps.

In supported desktop browsers the folder stays available in memory. Open
the review dialog and click **Review latest** to read it again. **Disconnect**,
changing maps or reloading drops the handle. The fallback picker requires a
fresh selection each time. Closing the batch bar clears that map's capture.
Old screenshots can stay in place. The viewer checks file modification
times only when multiple filenames have the same capture time.

In **Review capture**, click **Set shortcut** and press a key such as F8
or Shift + R. The browser remembers this choice. With the main map or
floating map focused after a raid, press the shortcut for one more scan.
The map recenters on the newest valid position, even when the capture
is unchanged. A brief message identifies the result, date, time and floor.
If the scan finds no valid screenshot, the previous point stays in place.
It ignores typing, open dialogs and held-key repeats. If the game has focus,
the map receives no key event. No global keyboard listener is installed.
Use **Remove shortcut** to clear the saved key.

On desktop Edge or Chrome, use **Floating map** to open a separate reference
view. Try localhost or HTTPS. The browser controls window placement and
exclusive fullscreen applications can obscure the window. Pan, zoom, filter
extractions and switch floors independently. **Show the review point on
the floating map** is off by default. Enable it in **Review capture** to
center each selected post-raid sample in both views. Click the floating
timestamp to return to its floor and location. Personal pins and camera
controls remain separate. Changing maps closes the window and turns off
sharing.

## Coverage and interpretation

| Location | Levels | Exit markers | Transfers | Loot locations |
| --- | ---: | ---: | ---: | ---: |
| Factory | 4 | 8 | 3 | 235 |
| Ground Zero | 4 | 6 | 1 | 614 |
| Customs | 5 | 22 | 4 | 846 |
| Woods | 2 | 18 | 4 | 722 |
| Interchange | 3 | 7 | 2 | 1,364 |
| Shoreline | 4 | 18 | 4 | 1,163 |
| Reserve | 6 | 11 | 3 | 1,285 |
| Lighthouse | 5 | 11 | 4 | 1,446 |
| Streets of Tarkov | 6 | 19 | 3 | 2,023 |
| The Lab | 3 | 7 | 1 | 656 |
| The Labyrinth | 1 | 2 | 0 | 204 |
| Terminal | 1 | 1 | 0 | 15 |
| Icebreaker | 16 | 1 | 0 | 78 |

Counts describe the included snapshot. Day, night, level brackets and event
variants share a location entry. Exit markers include shared, conditional and
story exits. Terminal marks the pier door on the approach to the boat.
Confirm availability, requirements and allowed sides in each raid. Factory
retains its separate overlay. The [map review](./MAP-REVIEW.md) describes
51 additional sites on twelve maps. The new Woods basement and four added
Lighthouse floors cover selected buildings. Walls, doors and heights are
approximate.

The build includes 11 SVG plans. The Labyrinth, Icebreaker, Customs level 4
and Reserve levels 2–5 need internet access for the floor image. The Lab and
Customs level 3 prefer online imagery and use older local drawings when
unavailable. The browser requests visible tiles from `assets.tarkov.dev`.
The main and floating maps load the center first and reuse recent images.
Each document holds up to 96 recent images in addition to its visible layers.
The browser handles disk caching under the provider's HTTP cache rules.
A new region can still take several seconds to finish loading.
The provider can see the requested location, floor, zoom and tile area.
The viewer keeps filenames, screenshot contents, pins and parsed coordinates
on the device. Search and point lists still work if tile requests fail.

The Factory snapshot covers 8 extraction sites, 3 transits, 12 landmarks,
160 container locations and 75 loose-loot locations. Two cabinets have four
drawers each, giving 166 individual containers. The sidebar counts locations
across all floors. Container and loot data indicate possible spawns. Check
the in-raid exit list and door state. The Wiki lists 6 PMC and 4 Scav sites,
including Gate 3 and the conditional Smugglers' Passage in both lists. The
question mark flags conflicting data for Scavs at the latter. Gate 2 remains
a landmark pending confirmation.

The map layers schematic corrections over the bundled Factory SVG. Dark lines indicate
walls, filled shapes indicate obstacles and amber areas mark stairs. The
ground floor remains faintly visible for reference on other levels. The
plan reflects the credited map revision and can differ from the current game.
See [data sources and limitations](./public/CREDITS.md).

## Coordinate interpretation

A supported raid filename contains a date, a local time, an X/Y/Z position,
a four-component rotation and a final numeric field. The map uses X and Z
for horizontal placement and Y to estimate the floor. The filename alone
does not identify the raid map. Select the matching location before review.
Bounds checks reject out-of-range coordinates. Different maps can have
overlapping coordinates. Heights and building footprints give approximate
floors, especially on hills, stairs, ramps and Icebreaker decks.

## Game integration

This viewer supports manual review and an optional read-only screenshot
folder watch. It has no game process access, file modifications, network
interception, log reading, automatic key presses or screenshot capture.
There is no movement information between screenshots.

BSG documents screenshot coordinates for bug reports. Permission to use them
for live third-party tracking has not been verified. See the
[BSG screenshot guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3602524010)
and [game license agreement](https://www.escapefromtarkov.com/legals/license_agreement).

## Development

The interface uses Vue 3, Lucide and Vite. Start a local
development server with hot reload, or build the static site into `dist/`.

```sh
npm run dev
npm run build
```

The build includes the local artwork and attribution. A static web
server can serve the files directly. `server.mjs` previews the build locally
on the same origin as earlier releases, so existing browser pins remain available.

`map.js` contains the filename parser and Factory projection.
`src/App.vue` resolves location hashes and loads each snapshot on demand.
`src/MapWorkspace.vue` coordinates floor selection and local pins.
`src/atlas.js` and `src/projection.js` assemble location data and convert coordinates.
`src/useMapViewport.js` handles panning, zooming and coordinate conversion.
`src/MapArtwork.vue` switches SVG floor groups. `src/TileFloor.vue` displays
incoming tiles over the previous view. `src/tileGrid.js` selects visible
tiles in order of distance to the center. `src/tileLoader.js` manages
requests, cancellation and image reuse.
`src/factoryDetails.js` stores additions in the original SVG coordinate system.
`src/FactoryDetails.vue` draws the selected floor's corrections and `src/OpeningSymbol.vue`
provides the same symbols for the plan and its key.
`src/points.js` combines the local resource snapshot with routes and landmarks.
`src/MapMarkers.vue` handles projected labels and collision checks.
See [snapshot instructions](./scripts/README.md) to refresh the additional maps.

Run the production asset and coordinate tests, then the browser regression suite.

```sh
npm test
npx playwright install chromium
npm run test:browser
```

GitHub Actions runs both suites on pushes and pull requests. Keep changes,
tests, documentation and commit messages in English. Use focused commits
such as `fix: preserve the last valid capture`.

## Attribution

The bundled SVGs and their presentations are licensed under CC BY-NC-SA 4.0.
See [map credits and source revisions](./public/CREDITS.md) and the
[map license](./public/MAP-LICENSE.md).
