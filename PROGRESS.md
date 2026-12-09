# Development progress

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

Category filters, marker details and task-to-location navigation are proposals for a future Factory iteration. Implementation is on hold. The main data work would be to verify each point's floor, coordinates and conditions and confirm the reuse terms for its source. These features can use per-map static data and run in the browser.

### Deployment

The application is available for local preview. Production deployment is pending separate approval.
