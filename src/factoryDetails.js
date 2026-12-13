// Schematic adjustments to Shebuka's Factory.svg, checked against RE3MR 1.7c.
// Coordinates use the original artwork's viewBox, not game X/Z. See CREDITS.md.
// Each opening is [center X, center Y, orientation (0/90), width, type, note].
// Widths follow the local jambs. No door swing or current lock state is implied.
export const symbols = {
  door: "Doorway",
  locked: "Key or keycard",
  breach: "Breachable door",
  vault: "Vault opening",
  drop: "Drop down",
};

const emergencyKey = "Factory emergency exit key";

export const details = {
  Basement: {
    // The southern silo is hollow with a break on its northeast side.
    floor: "M47.2 77.5H54.65V84.8H47.2Z M27.7 70.5H28.6V71.64H27.7Z",
    walls: [
      "M51.65 78.22A3.02 3.02 0 1 0 53.21 79.17",
      // West service passage, Camera Bunker approach and card room.
      "M17.44 72.19V78.58 M23.96 69.31H33.11",
      "M28 71.6V78.52H33.11 M30.6 88.54H33.12 M23.63 94.04V101.5 M30.6 99.8H33.12",
      // East utility hallway and service rooms below the forklift stairs.
      "M100.46 27.15H103.46 M100.46 35.51H103.46",
      "M88.06 36.4V39.29 M76.85 39.54H80.19 M93.65 39.54H95.43",
      "M65.1 75.7H68.13 M89.9 98.77H92.86",
    ],
    // Pillars inside large rooms are distinct from the surrounding walls.
    pillars: [
      [61, 24.5], [86.5, 24.5], [90.4, 24.5], [94.4, 24.5],
      [29.1, 58.8], [29.1, 62.3], [29.1, 65.9],
      [28.6, 90.5], [28.6, 94.5], [28.6, 98.4],
      ...[78.3, 82.2, 86.1].flatMap(x => [[x, 54.3], [x, 60.1]]),
      ...[78.4, 82.35, 86.3, 90.25].flatMap(y => [[85.9, y], [97.1, y]]),
    ],
    openings: [
      [95.84, 10.23, 0, 1.95, "locked", emergencyKey],
      [97.15, 11.84, 90, 1.12], [101.5, 27.15, 0, 1.04], [101.5, 35.51, 0, 1.04],
      [88.06, 38.38, 90, 1.06], [79.65, 39.54, 0, 1], [94.3, 39.54, 0, 1.02],
      [66.1, 75.7, 0, 1.06], [17.44, 76.26, 90, 1.08],
      [31.11, 69.31, 0, 1.07], [32.12, 78.52, 0, 1.04],
      [32.12, 88.54, 0, 1.04], [32.12, 99.8, 0, 1.04],
      [23.63, 96.37, 90, 1.13, "locked", "TerraGroup storage room keycard"],
    ],
  },
  Ground_Floor: {
    // Reconnect the office annex to the north stairs and the east stair lobby
    // to its lower room. Clear the old closed Gate 5 leaf before redrawing it.
    floor: [
      "M20.94 43.7H31.2V45.73H20.94Z M20.94 45.5H21.4V50.6H20.94Z",
      "M92.16 42.76H95.75V49.6H92.16Z",
      "M56.6 99.33H62.99V99.95H56.6Z",
      "M9.66 117.14H13.1V117.85H9.66Z",
    ].join(" "),
    walls: [
      // Forklifts and the recessed entrance to Gate 2.
      "M97.1 31.67L95.05 30.34 M109.3 28.8V35.42H110.1 M113.43 35.42H121.96",
      // Office annex, courtyard facade and east corridor. Keep both stair
      // landings and the corridor ends open. The courtyard has two vaults.
      "M20.94 50.69V43.7H31.13 M26.92 43.7V50.64 M31.13 43.7V45.5H33.24",
      "M23 50.68V69.18 M23 58.51H29.32 M33.24 39.57V69.15 M31.08 65.78H33.24",
      // Central dividing wall, detached end panel, and angled Gate 5 leaves.
      "M68.42 77.14V78.55 M68.42 79.6V82.21 M56.58 99.61L60.1 98.86 M62.99 99.61V96.7",
      // East stair hall, utility rooms and two vestibules to the Customs yard.
      "M92.16 39.56V51.38 M95.75 41.83V51.39",
      "M103.54 59.72H106.68V63.07H103.54Z M103.54 74.98H106.4V81.52H103.54Z",
      // South service recess beside the stairwell and split gate at Gate 0.
      "M30.05 110.16V117.53 M23.8 113.5H30.05 M9.66 117.46L12.89 116.79 M3.13 117.5V119.7",
    ],
    pillars: [
      ...[43.7, 46.4, 51.1, 53.8, 57.9, 60.6].map(y => [19.2, y]),
      ...[79, 91, 103].map(y => [18.65, y]),
      ...[38.2, 50.9].flatMap(x => [9.4, 24, 38.4, 51.6, 63.6, 75.5, 87.5].map(y => [x, y])),
      [68.4, 9.4], [68.4, 24],
    ],
    openings: [
      // Upper perimeter, Gate 3 airlock, forklift hall and east yard.
      [118.61, 4.59, 90, 1.25], [30.61, 9.4, 0, 1.06],
      [97.09, 11.39, 90, 1.23], [97.09, 26.91, 90, 1.1],
      [12.51, 16.54, 90, 1.08], [25.19, 16.54, 90, 1.08],
      [95.3, 19.6, 0, 2, "drop"], [109.3, 30.1, 90, 1.14],
      [111.81, 35.42, 0, 3.25, "vault"], [97.09, 36.91, 90, 1.05, "breach"],
      [100.14, 35.31, 0, 1.14], [94.88, 39.55, 0, 1.06],
      [96.63, 41.8, 0, 1.02], [101.61, 41.8, 0, 1.03],
      [95.75, 49.83, 90, 1.02], [99.21, 51.41, 0, 1.04],
      [103.54, 60.53, 90, 1], [106.68, 60.53, 90, 1],
      [103.54, 76.04, 90, 1.02], [103.54, 78.67, 90, 1.06], [106.4, 78.68, 90, 1.1],
      // Courtyard, offices and the pump stairs.
      [4.09, 45.7, 0, 1.05], [30.83, 39.56, 0, 1.1],
      [33.24, 44.11, 90, 1.1], [32.08, 45.5, 0, 1.04],
      [26.92, 47, 90, 1.06, "breach"], [20.94, 48.15, 90, 1.72, "vault"],
      [23, 62, 90, 1.78, "vault"], [32.14, 65.78, 0, 1.07],
      [33.24, 67.36, 90, 1.18], [31.95, 69.19, 0, 1.07],
      [45.69, 48.26, 90, 1.66], [47.1, 43.22, 0, 1.58],
      [53.71, 42.53, 90, 1.36], [58.14, 39.36, 0, 1.38], [64.87, 39.56, 0, 1.05],
      // West service wall, medical gate, south apron and Gate 0.
      [3.13, 74.91, 90, 1], [3.13, 94.93, 90, 1], [3.13, 110.66, 90, 1], [3.13, 118.6, 90, 1.12],
      [79.2, 80.31, 0, 2, "drop"], [27.5, 115.25, 0, 1.9, "drop"],
      [103.5, 95.14, 90, 1.05], [115.72, 95.11, 90, 1.02, "locked", emergencyKey],
      [58.51, 111.77, 0, 1.13], [6.28, 117.55, 0, 1.08],
      [14.92, 120.04, 90, 1.05], [8.16, 124.8, 90, 1.17], [10.22, 130.11, 0, 1.12],
    ],
  },
  Second_Floor: {
    walls: [
      // Shower cubicles and drop alcove, with an opening from the west.
      "M22.23 55.28V54.4H26.7V57.44H22.23V56.34 M26.7 55.9H25.58",
      // The flight opens to the north corridor, with a wall at the south end.
      "M92.06 49.08H95.6",
    ],
    openings: [
      [28.05, 32.55, 90, 1.32], [31.66, 43.05, 0, 1],
      [19.58, 51.34, 0, 1.04], [18.63, 64.32, 90, 1.55, "vault"],
      [31.66, 65.75, 0, 1], [25, 56.29, 0, 1.75, "drop"],
      [88.19, 41.9, 0, 1.02], [92.06, 50, 90, 1.04],
      [95.6, 50, 90, 1.04], [101.55, 45.94, 0, 1.03],
    ],
  },
  Third_Floor: {
    // Extend the rooms to the west facade. The corridor stays continuous.
    floor: "M23.44 43.17H31.19V65.62H23.44Z",
    walls: [
      "M31 43.17H23.44V65.62H31Z M23.44 49.58H31 M23.44 54.38H31",
      "M28.72 60.49H31 M33.46 43.38V69.32",
    ],
    openings: [
      [33.46, 42.03, 90, 1.66], [31, 47.05, 90, 1.04, "locked", emergencyKey],
      [31, 51.91, 90, 1.04, "breach"], [31, 56.74, 90, 1.04], [31, 61.75, 90, 1.04],
    ],
  },
};
