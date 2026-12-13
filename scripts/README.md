# Rebuilding the map snapshots

The checked-in location files are build inputs. Normal development, CI and
the local server do not refresh them. Factory has its own reviewed data in
`map.js`, `src/points.js`, `src/factoryDetails.js` and `src/resources.json`.

## Inputs for the 2026-12-13 import

Use an empty directory outside the repository. Save the following files there.

- Save [the pinned map configuration](https://raw.githubusercontent.com/the-hideout/tarkov-dev/a2e6f5a1505ed725ca55620ce41c363d6f4ecded/src/data/maps.json)
  as `pinned.json`.
- Save [maps](https://json.tarkov.dev/regular/maps),
  [maps_en](https://json.tarkov.dev/regular/maps_en),
  [maps_zh](https://json.tarkov.dev/regular/maps_zh),
  [items_en](https://json.tarkov.dev/regular/items_en) and
  [items_zh](https://json.tarkov.dev/regular/items_zh) using the endpoint
  names with a `.json` extension. Use one consistent snapshot. The regular
  data endpoints change over time.
- From [the pinned SVG repository](https://github.com/the-hideout/tarkov-dev-svg-maps/tree/5a8b6115d1c0cf56f2ebaac1a96fa5ae3074d178)
  use the original files `Customs.svg`, `GroundZero.svg`, `Interchange.svg`,
  `Labs.svg`, `Lighthouse.svg`, `Reserve.svg`, `Shoreline.svg`,
  `StreetsOfTarkov.svg`, `Terminal.svg` and `Woods.svg`. Review any new revision
  before importing it. SVG documents become part of the page DOM.

Run the following commands from the repository root with Node.js 22.12 or later.
Replace the example directory with the directory containing the inputs.

```sh
node scripts/build-atlas.mjs ../map-snapshot
npm test
npm run test:browser
```

The generator writes `src/atlas/*.json` and `public/maps/*.svg`. It checks
floor IDs, rejects unexpected interactive SVG markup and normalizes whitespace.
The viewer loads online tiles on demand. The repository contains no tile archive.

[layouts.mjs](./layouts.mjs) contains the local sketches. Coordinates relative
to each anchor run toward negative X and positive Z before rotation.
[levels.mjs](./levels.mjs) specifies the extra floor IDs and building footprints.
The [review log](../MAP-REVIEW.md) identifies the sources and scope of each change.

## Review a refresh

Check category assignments, changes to exit access, level heights, bounds,
remote tile transforms and transfer destinations. Recheck the edge cases in
[map credits](../public/CREDITS.md) and inspect marker alignment in the browser.
CI substitutes a test image for online tiles. Verify the actual images separately
and update coverage counts, credits and progress before committing.
