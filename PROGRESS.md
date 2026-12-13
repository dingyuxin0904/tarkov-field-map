# Development progress

## 2026-12-13

### Procedural model refinement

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

### Factory 3D map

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
