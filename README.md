# Tarkov Field Map

Explore Factory on a four-level interactive 2D floor plan. Find extractions,
transits, landmarks and possible loot locations. Save personal pins and review
a post-raid screenshot using its filename. The map runs locally in the browser.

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
- Drag to pan and scroll or pinch to zoom up to 12×. Select a floor or hold
  Alt and scroll. With the map focused, use the arrows, plus, minus and Home.
  **Fit map** restores the original view.
- Choose **Hide all** to inspect walls, stairs and openings without resource
  or extraction labels. **Show all** restores the point layers.
- Expand **Map key** for doorways, locks, breachable doors, vaults and drops.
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
  The browser keeps pins locally between visits.
- Choose **Review capture → Use sample → Show on Factory map** to try a
  synthetic example. For a saved Factory capture, enter its original filename
  or choose the PNG. The browser uses its name without reading the image.
  Each new selection replaces the last capture marker. Invalid input preserves
  the previous marker.

## Coverage and interpretation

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
does not identify the raid map. Select captures from Factory. A point outside
Factory's calibrated bounds is rejected, while other maps can have overlapping
coordinates. Height-based floor selection is approximate on stairs and ramps.

## Game integration

This release uses manual input for planning and post-raid review. Game process
access, game file changes, network interception, automatic screenshot capture
and directory monitoring are outside this release. The map shows the location
at the selected capture time. It does not read live movement.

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

The build includes the Factory artwork and its attribution. A static web
server can serve the files directly. `server.mjs` previews the build locally
on the same origin as earlier releases, so existing browser pins remain available.

`map.js` contains the filename parser and Factory projection.
`src/App.vue` coordinates map state, floor selection and local pins.
`src/useMapViewport.js` handles panning, zooming and coordinate conversion.
`src/FactoryArtwork.vue` loads the SVG once and switches its floor groups.
`src/factoryDetails.js` stores additions in the original SVG coordinate system.
`src/FactoryDetails.vue` draws the selected floor's corrections and `src/OpeningSymbol.vue`
provides the same symbols for the plan and its key.
`src/points.js` combines the local resource snapshot with routes and landmarks.
`src/MapMarkers.vue` handles projected labels and collision checks.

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

The bundled SVG and its presentation in the map are licensed under CC BY-NC-SA 4.0.
See [map credits and source revisions](./public/CREDITS.md) and the
[map license](./public/MAP-LICENSE.md).
