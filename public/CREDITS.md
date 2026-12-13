# Map credits

## Additional locations

See the [location review and source table](https://github.com/dingyuxin0904/tarkov-field-map/blob/main/MAP-REVIEW.md)
for the community references used to check floor layouts. The additional walls,
doorways, stair marks and dashed connections are approximate sketches. They
do not indicate current door states or guarantee passage. The five new levels
cover selected areas in Woods and Lighthouse. Optional detailed views on
Ground Zero, Customs, Interchange and Reserve use Tarkov.dev tiles.

Shebuka and the [Tarkov.dev SVG Maps contributors](https://github.com/the-hideout/tarkov-dev-svg-maps/tree/5a8b6115d1c0cf56f2ebaac1a96fa5ae3074d178)
created the plans for Customs, Ground Zero, Interchange, The Lab, Lighthouse,
Reserve, Shoreline, Streets of Tarkov, Terminal and Woods. The local copies use
location filenames and normalized whitespace. The viewer adjusts scale, colors,
stroke widths, floor visibility and opacity. These SVG plans and adaptations
retain [CC BY-NC-SA 4.0](./MAP-LICENSE.md) and the
[upstream usage conditions](https://github.com/the-hideout/tarkov-dev-svg-maps/blob/5a8b6115d1c0cf56f2ebaac1a96fa5ae3074d178/README.md).

The 2026-12-13 import uses the [Tarkov.dev map configuration](https://github.com/the-hideout/tarkov-dev/blob/a2e6f5a1505ed725ca55620ce41c363d6f4ecded/src/data/maps.json)
for dimensions, rotations, floor ranges, tile references and landmarks.
The MIT notice below applies to this configuration. [Tarkov.dev data](https://json.tarkov.dev/regular/maps)
provides the exit centers, sides, transits, locks and possible loot positions.
The viewer combines public English and Chinese labels with local translations.
See [the input list](https://github.com/dingyuxin0904/tarkov-field-map/blob/main/scripts/README.md) in the source repository.

Online floor imagery is served by [Tarkov.dev](https://tarkov.dev/).
Its configuration credits [TarkovBOT.eu](https://tarkovbot.eu/) for Icebreaker,
Tarkov.dev for The Lab and The Labyrinth, and Shebuka for Customs and Reserve.
The browser requests visible tiles directly. The bundled SVG license applies
only to the vector plans and their adaptations. Online images remain with their
respective authors.

- We combined nearby same-name exit triggers and retained separate side
  centers where available. Three unrelated out-of-bounds exits in the Ground
  Zero source are excluded. A few valid exits lie just beyond a plan boundary.
  The [Lab](https://escapefromtarkov.fandom.com/wiki/The_Lab) displays PMC access.
- [Terminal](https://escapefromtarkov.fandom.com/wiki/Terminal) has a story
  exit. Its marker uses the pier door lock because the snapshot lacks the
  boarding trigger.
- The 16 Icebreaker decks use an estimated 185 m square and height bands.
  The Lab and Customs level 3 fall back to older, partial SVG plans on a tile
  error. Alignment on the fallback Lab drawing is approximate.
- We constrained the Shoreline upper levels to the resort and corrected
  the Scav Checkpoint and helipad elevation assignments. Ramps, hills,
  stacked decks and interiors may still have floor mismatches. The additional
  sketches cover selected doors and passages only. All overlay drawings
  retain the [CC BY-NC-SA 4.0 terms](./MAP-LICENSE.md).
- Possible loot and container locations follow the rounding and grouping rules
  described for Factory. Door lock points show associated keys or cards. All
  markers describe a public snapshot and may differ from a particular raid.

## Factory artwork

Shebuka and the Tarkov.dev SVG Maps contributors created the Factory floor plan.
The repository includes the original SVG at revision
`5a8b6115d1c0cf56f2ebaac1a96fa5ae3074d178`. The viewer scales the plan and
changes the visibility and opacity of its floor groups at runtime. The viewer
also adjusts the floor colors, boundary outlines and wall stroke widths for
legibility. The adapted map retains the CC BY-NC-SA 4.0 license.

- [Original Factory artwork](https://github.com/the-hideout/tarkov-dev-svg-maps/blob/5a8b6115d1c0cf56f2ebaac1a96fa5ae3074d178/Factory.svg)
- [Upstream usage conditions, including the restriction on cheating software](https://github.com/the-hideout/tarkov-dev-svg-maps/blob/5a8b6115d1c0cf56f2ebaac1a96fa5ae3074d178/README.md)
- [Creative Commons Attribution-NonCommercial-ShareAlike 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- [Included map license](./MAP-LICENSE.md)

### Floor detail overlay

On 2026-12-13 we compared the four levels with
[RE3MR's Factory 2D map v1.7C](https://reemr.se/factory/), linked from the
[Japanese Tarkov Wiki](https://wikiwiki.jp/eft/FACTORY). We adapted selected
wall lines, floor boundaries, supports, doors, vaults and drops to the
coordinate system of the bundled SVG. The overlay and adapted plan share the
[CC BY-NC-SA 4.0 license](https://creativecommons.org/licenses/by-nc-sa/4.0/).
Credit goes to RE3MR and the original SVG authors. The application includes no
copy of the reference raster. The geometry is schematic. Symbols do not report
door state, swing direction or guaranteed access. Blank areas may still contain
obstacles.

## Factory points of interest

The 2026-12-13 snapshot uses [Tarkov.dev map data](https://json.tarkov.dev/regular/maps)
and [item names](https://json.tarkov.dev/regular/items_en). Coordinates are
rounded to two decimals. Locations outside the calibrated bounds and loose
spawn records containing only promotional posters were omitted. Each loose
location includes up to three examples. Shared cabinet coordinates are grouped
in the interface. Heights give approximate floors for containers and loose items.

The [Factory Wiki](https://escapefromtarkov.fandom.com/wiki/Factory) and
[Tarkov.help extraction guide](https://tarkov.help/en/map/factory/extractions)
informed the original access notes and route selection. Points represent
entrances or approximate triggers. The marker for Courtyard Gate is placed at
the plan edge because the reported center is beyond the artwork.

The 2026-12-13 review uses the [Wiki extraction table](https://wikiwiki.jp/eft/FACTORY)
for the eight sites and their sides. We checked the four lock locations and
the two Gate 3 centers against [Tarkov.dev](https://json.tarkov.dev/regular/maps).
The all-sides view retains the Scav center at Gate 3. The PMC filter uses the
PMC center in the same bay.

- The Wiki includes both sides for Smugglers' Passage. The daytime data lists
  only PMC. We mark Scav access with a question mark. The exit requires a
  note with code word Ark.
- Gate 2 is present in the daytime data. The Wiki table and the RE3MR map
  omit it from their extraction lists, so it appears as a landmark.
- The reviewed map and Wiki do not mark a key requirement for Gate 0.
  Other guides differ. Check the exit list and door state in each raid.

## Calibration and landmarks

Factory bounds, rotation, floor height ranges and a selection of landmark
coordinates come from the [Tarkov.dev map configuration](https://github.com/the-hideout/tarkov-dev/blob/cb95cc7b7da8562944d79e4d06b2a7744dbe0128/src/data/maps.json).
The Factory artwork and these numerical coordinates have separate licenses.

The following notice applies to the upstream map configuration.

MIT License

Copyright (c) 2019 Oskar Risberg

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Escape from Tarkov is a trademark of Battlestate Games. Tarkov Field Map is an
independent community project.

## @lucide/vue

ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## vue

The MIT License (MIT)

Copyright (c) 2018-present, Yuxi (Evan) You

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
