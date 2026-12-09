# Tarkov Field Map

A local-first interactive map of Factory for route planning and post-raid
review. Explore four floors, focus on landmarks, save personal pins and place
a single capture on the plan using its filename.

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
- Select a floor or a landmark in the sidebar. Drag to pan and scroll to zoom.
  When the map has keyboard focus, use the arrows, plus, minus and Home.
- Choose **Place pin**, then click the plan or press Enter to pin the center
  of the current view. **Undo pin** removes the last pin on the selected floor.
  The browser keeps pins locally between visits.
- Choose **Review capture → Use sample → Show on Factory map** to try a
  synthetic example. For a saved Factory capture, enter its original filename
  or choose the PNG. The browser uses its name without reading the image.
  Each new selection replaces the last capture marker. Invalid input preserves
  the previous marker.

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

The interface uses Vue 3 single-file components and Vite. Start a local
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
`src/useMapViewport.js` handles pointer, wheel and keyboard navigation.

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

The bundled SVG is licensed for noncommercial use under CC BY-NC-SA 4.0.
See [map credits and source revisions](./public/CREDITS.md) and the
[map license](./public/MAP-LICENSE.md).
