// Heights are in metres. Restrict each band to its actual buildings so a hill
// outside a basement or rooftop keeps its ground-level classification.
const zone = (low, high, ...bounds) => ({ height: [low, high], bounds });
const chalet = [[-143, 71], [-105, 118]];
const plant = [[[22, -662], [59, -587]], [[-136, -762], [-57, -725]], [[-205, -706], [-169, -629]]];
const level = (code, name, frame, ...extents) => ({ code, name, frame, extents, id: "plan-" + code, schematic: true });

export function addLevels(key, floors) {
  if (key === "woods") {
    floors.unshift(level("B1", "Bunkers", null,
      zone(-30, -11, [[437, 53], [454, 77]]),
      zone(-10, 6, [[-400, 4], [-380, 27]]),
      zone(13, 23, [[214, -718], [240, -699]]),
      zone(0, 11, [[-289, -429], [-262, -402]])));
  }
  if (key === "lighthouse") {
    floors.unshift(
      level("B2", "Chalet lower basement", [-125, 95, 65, 60], zone(26, 35, chalet)),
      level("B1", "Basement and side tunnel", null, zone(35, 38.8, chalet),
        zone(0, 10, [[-119, 302], [-48, 386]])));
    floors.push(
      level("2F", "Second floor", null, zone(7.6, 12, ...plant), zone(42, 46, chalet),
        zone(20.6, 25, [[-98, -106], [-66, -49]]), zone(4.8, 9.5, [[313, 472], [350, 529]]),
        zone(16, 23, [[335, 530], [365, 559]])),
      level("3F", "Plant rooftops", [-75, -677, 320, 232], zone(12, 18, ...plant)));
  }
  if (key === "streets-of-tarkov") {
    floors.find(f => f.code === "2F").extents.push(
      zone(5, 9, [[-88, 42], [-35, 82], "Pinewood"], [[260, 365], [281, 394], "Concordia 64"]));
  }
  if (key === "icebreaker") {
    // The keycard readers in the aft accommodation sit just below the
    // deck boundaries in the source. Limit this correction to the cabins.
    for (const [index, low, high] of [[9, 24.5, 25.3], [10, 27.2, 28.3], [11, 30, 31.4]]) {
      floors[index].extents.push(zone(low, high, [[-12, 21], [12, 47]]));
    }
  }
}
