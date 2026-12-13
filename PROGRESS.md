# Development progress

## 2026-12-13

### Faster online map zoom

- Main and floating views now keep one preview level, fill gaps as each
  tile arrives and mask old outlines under transparent areas. Missing
  regions can still use the available preview or local drawing.
- Wait for real dimensions, coalesce changes for 85 ms with a 450 ms
  deadline, request the center first and discard obsolete work. Each
  document keeps 96 recent images. The browser manages the disk cache.
- Compared with `e8b3c32` in Edge using 12 centered wheel steps spaced
  25 ms apart and a simulated 360 ms tile delay. At 1536 × 864, Customs
  requested 42 tiles (previously 118), The Lab 48 (140) and The Labyrinth
  24 (76). At 3840 × 2160, The Lab requested 135 (938).
- In a separate Customs simulation, all tiles took 180 ms except one
  fixed 1400 ms response. From the first wheel step, the first visible
  detail at the final zoom changed from 1.70 s to 0.59 s. Full completion
  changed from 1.71 s to 1.79 s, including the settling delay.
- A live five-step sample at 1536 × 864 showed the first new tiles in
  about one second on Customs and The Lab. The last tiles arrived after
  2.9 s and 7.7 s respectively. Repeating the same zoom issued no new
  requests. Results depend on the provider and network.
- In a native Edge picture-in-picture check on The Lab, assigning SVG
  image URLs after mounting eliminated duplicate requests in the opener.
  Zooming the floating map six steps produced 20 tile request events
  (previously 81) and left the main zoom unchanged. Browser request events
  can include cache hits.
- Passed 22 Node tests and 34 Edge browser tests, including partial
  outages, reuse, rapid zoom, cancellation and floating floor changes.
  No deployment.

### Optional read-only screenshot directory watch

- Added explicit start, stop and disconnect controls for the current map.
  Existing filenames form the initial baseline. Newly added files can
  update the main view and the floating map together. No global hotkey,
  automatic screenshot capture, screenshot modifications or deletions.
- Added browser change notifications, two-second fallback checks, a
  missed-event recovery scan and cancellation on map changes. Automatic
  positions stay out of per-map review history.
- Passed 20 Node tests and 31 browser tests. Verified a native Edge
  picture-in-picture window with synthetic files in an isolated browser
  directory. Tests cover burst ordering, temporary file errors, permission
  loss, cancellation, fallback polling, switching maps and preserving files.
- No live game session or real screenshot folder was used. Permission for
  in-raid use under the BSG agreement remains unconfirmed. No deployment.

### Latest position feedback

- Updated the review shortcut to distinguish a changed position from the
  last displayed capture. Both outcomes recenter the map and show the date,
  time and floor. Optional floating review follows the same selection.
- Added browser coverage for a panned view, a second capture within the
  same minute, a failed scan and the floating view's update message.
- Passed 18 Node tests and 27 browser tests using synthetic captures.

### Focused shortcut and optional post-raid markers

- Added a locally saved review shortcut for either focused map document.
  A key press requests one scan of an explicitly selected folder. Input
  fields, held keys, open dialogs and other applications are excluded.
- Preserved existing screenshots. Unique filename times need no file object.
  Duplicated times use modification times to order the captures.
- Added an opt-in review point in the floating view with the selected time,
  floor and a recenter control. No global hotkeys, automated in-raid tracking
  or file deletion. Changing maps resets the sharing choice.
- Passed 18 Node tests and 26 Playwright tests. Verified an F8 refresh in
  a native Edge picture-in-picture window with a simulated screenshot folder.
  No game session, real screenshots or external server was used.

### Map review, floating reference and post-raid batches

- Compared the other twelve locations with the community maps in the
  [review log](./MAP-REVIEW.md). Added 51 searchable sketches with 81
  door symbols. A projection test checks all 53 key and keycard symbols
  against same-floor lock data. Coverage remains partial.
- Added local floor sketches for Woods B1 and Lighthouse B2, B1, 2F and 3F.
  The atlas now has 60 levels. Migrated older surface pins, corrected selected
  Streets and Icebreaker height ranges and added ten optional detail views.
- Added an independent Document Picture-in-Picture reference window and
  one-shot folder and multi-file selection for post-raid review. Folder
  selection is read-only and temporary. Further scans require a click.
- Passed 17 Node tests and 24 Playwright tests locally on Edge. Tested
  folder behavior with synthetic inputs and the floating document in
  headless Edge. Exclusive fullscreen and game sessions were not tested.
  No deployment or server changes.

### All 13 locations in the 2D viewer

- Added the twelve locations beyond Factory and a bilingual switcher with
  bookmarkable map links. The 55 level views include 16 Icebreaker decks.
  Game mode and level variants share a location. See [coverage](./README.md).
- Loaded map snapshots on demand. The snapshot includes 131 exit markers,
  29 transfer links, 291 landmarks, 256 key or lock locations and 10,651
  possible loot and container positions. Filters retain different extraction
  centers per side. Search, category controls and pin storage work per map.
- Added 10 local SVGs and an online tile renderer. The Lab and Customs level 3
  retain partial vector fallbacks. Twenty-two other levels require internet for
  their imagery. Point lists remain available during tile outages. The tile
  host receives visible map areas. The browser keeps capture data local.
- Corrected several outdoor elevation assignments. Small upper floors open
  at a useful zoom when entering from the full map. Manual views persist
  across floor changes. Terminal shows a pier approach and Icebreaker uses
  approximate alignment. See [credits and limitations](./public/CREDITS.md)
  and [snapshot maintenance](./scripts/README.md).
- Verified 14 Node tests and 19 browser tests on Edge. Separately loaded all
  26 online layers against the live tile provider using the local production
  preview. All 208 requested image tiles loaded at the tested viewport.
  Deployment remains pending approval.

### Factory passage review and extraction filters

- Compared the four SVG levels with [RE3MR 1.7C](https://reemr.se/factory/)
  and the [Factory Wiki](https://wikiwiki.jp/eft/FACTORY). Added a separate
  SVG overlay in the source coordinate system. The base file, world projection
  and pin storage format are unchanged.
- Corrected the west basement approach, storage room access and silo opening.
  Added ground-floor office partitions, supports, yard and gate openings,
  the east vestibules and the broken central divider. Reviewed the locker
  room drop, east platform and third-floor office corridor.
- Added 78 schematic symbols across four levels, including existing thresholds
  that were hard to distinguish at fit scale. The map key explains doorways,
  locks, breachable doors, vaults, drops and stairs. These edits have not been
  surveyed in game.
- Added All, PMC and Scav filters with matching search results, counts and
  badges. Gate 3 uses separate trigger centers by side. Smugglers' Passage
  shows uncertain Scav access and Gate 2 remains a landmark. See the
  [source comparison](./public/CREDITS.md).
- Verified 10 Node tests and 12 Edge browser tests against the production
  build, including overlay registration, filtering and narrow screens.
  Production deployment still needs separate approval.

### 2D floor plan only

- Removed the 3D viewer, procedural models, camera controls, Three.js dependency
  and renderer bundles. The app now opens directly on the ground-floor SVG.
- Fixed the ground-floor wall group inheriting the fill for solid obstacles.
  Open wall paths now use strokes only, with adjusted contrast and line weight.
  The original artwork and point coordinates remain unchanged.
- Retained four floors, 12× zoom, bilingual search, layer filters, local pins
  and manual capture review. The ground floor stays dimmed on other levels.
- Verified the production build, 8 Node tests and 9 browser tests in Edge.
  Coverage includes a single SVG request, wall rendering across all floors,
  pan, zoom, mobile layout, marker selection, pin storage and capture review.
- Production deployment remains pending separate approval.

### Procedural model refinement (superseded)

- Kept the Vue and Three.js map independent of the Blender study. The browser
  builds the structures from the existing plan and an original texture atlas.
  No game integration, external assets or server-side rendering were added.
- Added numbered silo skins, welded seams, hatch hardware, ladder cages, vents,
  handrails, flanged pipe runs and service lines. Vessel numbers, materials
  and equipment heights are illustrative.
- Updated the office, catwalks, lockers, stairs, cargo yard, forklifts,
  ventilation units, medical tent and tunnel surfaces. Moved decorative
  equipment clear of wall lines and openings spotted during visual review.
  The calibrated plan, points and screenshot projection are unchanged.
- Increased the zoom limit from 8× to 12×. Each floor batches its hardware
  into an indexed mesh. The overview skips the final range of fine details.
  In a local Edge check the ground-floor structures used one draw per color
  pass at both scales, with 87,732 triangles in the overview and 156,252 in
  close-up, compared with 62,204 at both scales before this change. These
  counts exclude the floor slab and shadow pass.
- Verified the production build, 9 Node tests and 9 browser tests in Edge,
  including all four 3D levels, zoom detail, 2D fallback and capture review.
  Deployment still requires separate approval.

### Factory 3D map (superseded)

- Rebuilt the map interface with a Three.js cutaway and a switchable SVG plan.
  The four levels share camera controls, point selection and local storage.
- Added layer visibility, cross-floor search and details for 8 exits, 3 transits,
  11 landmarks, 160 possible container locations and 75 loose-loot locations.
  The [data notes](./public/CREDITS.md) explain the snapshot and approximations.
- Search accepts Chinese and English together. Partial container names match
  the container itself, and full layer names match the entire group.
- Preserved Simplified Chinese and English, existing pins, and manual
  post-raid capture review. The browser builds the scene from static assets.
- Verified 8 Node tests and 8 Playwright tests locally. Coverage includes
  projection round trips, 3D orbit, floor navigation, marker coordinates,
  local capture handling, mobile layout and WebGL fallback.

Task navigation and additional maps remain future work. Production deployment
is pending separate approval.

## 2026-12-09

### Available on main

| Milestone | What players can use | Commit |
| --- | --- | --- |
| Personal Factory map | Explore four floors, focus on landmarks, save pins in the browser and place a post-raid screenshot on the map using its filename. | [866af03](https://github.com/dingyuxin0904/tarkov-field-map/commit/866af03) |
| Vue 3 and Vite migration | The same map and existing pins work in the Vue interface. Vite produces a static site that can be served directly by a web server. | [2f66863](https://github.com/dingyuxin0904/tarkov-field-map/commit/2f66863) |
| Simplified Chinese | The map opens in Chinese and remembers the selected language. Switching to English preserves the current floor, pins and capture marker. | [b13d2bc](https://github.com/dingyuxin0904/tarkov-field-map/commit/b13d2bc) |

At `b13d2bc`, all six coordinate and static-serving tests and all five browser tests passed. The browser suite covers floor navigation, screenshot review, pin persistence and language switching. [GitHub Actions results](https://github.com/dingyuxin0904/tarkov-field-map/actions/runs/48331274679)

### Map interface research

The Chinese Wiki's Labyrinth and Factory maps associate markers with a floor, coordinates, a category and a description. The left panel filters markers, the central map displays them, and the right panel connects tasks to locations. Selecting an extraction point on the Labyrinth map opens its conditions. [Labyrinth reference](https://www.eftarkov.com/map/6733700029c367a3d40b02af) · [Factory reference](https://www.eftarkov.com/map/55f2d3fd4bdc2d5f408b4567)

At this stage the research covered category filters, marker details and task-to-location navigation. Implementation was deferred.

### Deployment

The application is available for local preview. Production deployment is pending separate approval.
