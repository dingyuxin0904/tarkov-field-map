# Map review · 2026-12-13

## Scope

The first column links to the interactive Chinese community map used to compare
floor coverage, connections and room placement. The next column links to the
Japanese Wiki or the map creator. Version labels identify individual reference
drawings, not game builds. Mirrors and authors sometimes publish different
revisions. The review compared each location visually and checked selected
areas at higher zoom against public lock, exit and container positions.
It is not a survey of every wall or proof of traversability in the current patch.

| Location | Drawing reference | Sites | Coverage and remaining limitations |
| --- | --- | ---: | --- |
| [Ground Zero](https://www.eftarkov.com/map/653e6760052c01c1c805532f) | [RE3MR 0.3C, xTycho 2024](https://wikiwiki.jp/eft/GROUND%20ZERO) | 2 | B1 utility rooms and science office approach on 2F. Other garage lanes retain the source plan. |
| [Customs](https://www.eftarkov.com/map/56f40101d2720b2a4d8b45d6) | [RE3MR 1.1e and dorm plans](https://wikiwiki.jp/eft/CUSTOMS) | 6 | Gas station rear rooms and both dorm corridors, including the west annex on 1F and 2F. The local 4F view has no counterpart in the Chinese viewer. |
| [Woods](https://www.eftarkov.com/map/5704e3c2d2720bac5b8b4567) | [Glory4lyfe (asset 655), RE3MR 1.7](https://wikiwiki.jp/eft/WOODS) | 4 | Added B1 for ZB-014, ZB-016, Scav bunker and the mountain bunker. The four sketches do not connect underground. |
| [Interchange](https://www.eftarkov.com/map/5714dbc024597771384a510d) | [RE3MR 0.2D](https://wikiwiki.jp/eft/INTERCHANGE) | 5 | Parking landing, KIBA vestibule and three upper escalator banks. The three Wiki floors correspond to G, 1F and 2F. The two adjacent KIBA locks share a threshold symbol. |
| [Reserve](https://www.eftarkov.com/map/5704e5fad2720bc05b8b4567) | [Jindouz 2.9, RE3MR underground 1.0c](https://wikiwiki.jp/eft/RESERVE) | 2 | D-2 junction and White Pawn stair hall on B1. Other tunnel branches follow the existing plan. |
| [Shoreline](https://www.eftarkov.com/map/5704e554d2720bac5b8b456e) | [Monki / Jindouz 3.3.2, RE3MR resort 1.0B](https://wikiwiki.jp/eft/SHORELINE) | 4 | 2F skybridge, west 203–205 and east 206 and 306 corridors. Other wings use the source layout. |
| [The Lab](https://www.eftarkov.com/map/5b0fc42d86f7744a585f9105) | [Monkimonkimonk, unversioned](https://wikiwiki.jp/eft/THE%20LAB) | 2 | 1F atrium landings and 2F balcony entry. The local fallback may lack newer partitions. |
| [Lighthouse](https://www.eftarkov.com/map/5704e4dad2720bb55b8b4567) | [Jindouz 2.60, RE3MR 1.7](https://wikiwiki.jp/eft/LIGHTHOUSE) | 17 | Added B2, B1, 2F and 3F sketches at the chalet, tunnel, resort, island and treatment plant. Upper views cover selected buildings only. |
| [Streets of Tarkov](https://www.eftarkov.com/map/5714dc692459777137212e12) | [Jindouz 6.4.8](https://wikiwiki.jp/eft/STREETS%20OF%20TARKOV) | 2 | Pinewood 215 and Concordia 64. Scoped the 2F height correction to the two wings. Other apartment interiors remain partial. |
| [The Labyrinth](https://www.eftarkov.com/map/6733700029c367a3d40b02af) | [RE3MR 0.7](https://reemr.se/labyrinth/) / [Wiki](https://wikiwiki.jp/eft/THE%20LABYRINTH) | 1 | Central junction by the observation room. Hazards, changing doors and peripheral rooms have no dynamic state. |
| [Icebreaker](https://www.eftarkov.com/map/69af492a4819ea4ba10a69c5) | [RE3MR 1.7](https://wikiwiki.jp/eft/ICEBREAKER) | 4 | Helipad and aft cabin corridors on D09–D11. Matched by room and deck landmarks. The two viewers split decks differently. |
| [Terminal](https://www.eftarkov.com/map/65cc8f81a9aac3e77d0cfd3e) | [RE3MR 1.2](https://wikiwiki.jp/eft/TERMINAL) | 2 | Pier door and Black Division checkpoint. The boat marker represents the pier approach. |

## Interpreting the sketches

The new layer contains 51 selected sites, 81 door symbols and additional stair
and passage marks. The 53 locked thresholds each align to a published lock on
the same floor within 0.25 map metres after projection. This tolerance tests
coordinate transforms against the snapshot, not the accuracy of the source
or the surrounding walls. Other openings are approximate. A dashed line marks
a short connection. It may require a key and does not guarantee an open route.
The general key layer includes safes, containers and vehicle locks as well.

The local drawings use original schematic paths in [layouts](./scripts/layouts.mjs)
and local height ranges in [levels](./scripts/levels.mjs). The application
does not ship the comparison sites' maps or JavaScript. Refer to the
[credits](./public/CREDITS.md) for the underlying plans and data licenses.

## Directory selection and reference window

The Chinese viewer's [public script](https://www.eftarkov.com/assets/js/interactive-map.js?v=1796229648)
separates folder choice from a timer and from game log access. A granted
directory handle can be remembered in IndexedDB. Its optional two-second
scan checks for new files, compares modification times and extracts a position
from the filename. A new screenshot provides a new sample. There is no
movement data between captures in that method.

This viewer uses a [read-only directory picker](https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker)
for one-shot requests and an optional watch. Both use a handle held in
memory for the current map only. In watch mode, the initial listing records
existing names. Later changes are matched against that set. In each burst,
the latest valid capture time wins, with modification time as a tiebreaker.
Only one scan runs at a time. Cancellation discards pending results.

The viewer uses [FileSystemObserver](https://developer.chrome.com/blog/file-system-observer)
where available, with a recovery scan every 30 seconds. If the observer is
unavailable or fails, a two-second timer checks for changes. Regaining focus
or returning to the page also triggers a check. Background timer throttling
can delay updates. The [floating window](https://developer.chrome.com/docs/web-platform/document-picture-in-picture/)
shares accepted samples with the main view while watching. Manual review
continues to use its separate opt-in control. The viewer does not register
global keys, take screenshots, read logs or change any files.

A community site's implementation does not establish authorization by BSG.
See the [license agreement](https://www.escapefromtarkov.com/legals/license_agreement)
and the [upstream usage restrictions](https://github.com/the-hideout/tarkov-dev-svg-maps/blob/5a8b6115d1c0cf56f2ebaac1a96fa5ae3074d178/README.md).
