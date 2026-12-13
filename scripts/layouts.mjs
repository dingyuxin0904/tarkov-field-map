// Each site has a world-space anchor, then a small original floor sketch in
// metres. Local axes run towards -X and +Z before map rotation. The optional
// rotation applies to the whole building. Keep gaps in walls at open passages.
// No current door state or traversability is inferred from a marker.
const site = (code, name, zh, x, z, geometry) => ({ code, name, zh, x, z, ...geometry });
const woods = [
  site("B1", "ZB-014 inner gate", "ZB-014 内门", 448.62, 65.58, {
    outline: "M-2-9H7V5H10V2H12V8H7V9H-2Z",
    walls: "M-2 0H-.8M.8 0H7M7 0V5", doors: [[0, 0, 0, 1.6, "locked"]],
    passage: "M11 3V6.5H0V-6", stairs: [[11, 3, 90]],
  }),
  site("B1", "ZB-016 stairwell", "ZB-016 楼梯间", -389, 14.5, {
    outline: "M-3-9H6V6H10V2H12V8H6V10H-3Z",
    walls: "M-3 0H-2M-.4 0H6M6 0V6", doors: [[-1.2, 0]],
    passage: "M11 3V7H-1.2V-5", stairs: [[11, 3, 90]],
  }),
  site("B1", "Scav bunker bend", "Scav 地堡转角", 225, -708, {
    angle: 22, outline: "M-10-4H9V5H-7V8H-4V10H-10Z", walls: "M0-4V-3M0-1.4V5M-10 5H-9",
    doors: [[0, -2.2, 90]], passage: "M-5 9H-8.5V-2.2H5", stairs: [[-5, 9, 0]],
  }),
  site("B1", "Mountain bunker", "山地地堡", -272, -414, {
    outline: "M-8-10H-3V-8H2V-10H7V-1L10 0L12-7L11-7.5L12-9L17-7.5L16.5-6L14-6.5L11.5 3L7 2V8H-8Z",
    walls: "M-8-2H-6M-4.6-2H-1M.5-2H3M5-2H7M-3-8V-2M2-8V-2M-8 3H1M3 3H7M-5 3V6M-2 3V5M1 3V5M4 3V7",
    doors: [[-5.3,-2],[-.25,-2],[4,-2],[2,3]], stairs: [[13,-7,15]],
    passage: "M13-6L10.5 1L5 .2H-6",
  }),
];
const chalet = (code, name, zh, outline, walls, stairs, doors, passage) =>
  site(code, name, zh, -125, 95, { outline, walls, stairs, doors, passage });
const lighthouse = [
  chalet("B2", "Chalet lower gallery", "大别墅地下二层", "M-16-16H-9L-4-21L3-14L1-12L-2-14V-6H3V2H-2V4H8V15H3V13H-9V7H-16Z",
    "M-9-16V-5M-9-3V7M-2 2H1", [[-7,-4,0],[4,14,90]], [[-9,-4,90]], "M-13-11V-4H-5V9H4"),
  chalet("B1", "Chalet stair lobby", "大别墅地下一层", "M-9-16L-4-21L3-14L1-12L-2-14V-6H3V2H-2V4H8V15H3V13H-9V7H-16V-5H-9Z",
    "M-9-12H-6V-7M-4-14V-6M-13-5V2H-6M-4 2H-2M-9 2V8M-4 6V13M-4 6H-1M-2 9V12H3",
    [[-9,-4,0],[0,-5,90],[4,14,90]], [[-5,2],[2,12]], "M0-4V0H-5V4L-7 7V12"),
  chalet("1F", "Chalet central stairs", "大别墅中央楼梯", "", "M-6 2V6M-3 2V6H0M-3 6V9M-5 13H3",
    [[-1,-4,0],[1,21,90],[8,13,90]], [[-4.5,6],[1,13]], "M1 21V10H-4.5V0"),
  chalet("2F", "Chalet upper landing", "大别墅上层平台", "M-16-16H-9L-4-21L3-14L1-12L-2-14V-6H3V2H-2V4H8V15H3V13H-9V7H-16Z",
    "M-10-12H-2V-3H-10V-12M-5-6H-2M-9 12H-3", [[0,-4,90],[0,14,90]], [], "M0-3H-5V10"),
  site("B1", "Side tunnel gallery", "侧面隧道连廊", -68, 318, {
    angle: 15, outline: "M-13-4H-4V-10H5V-5H-2V-4H12V11H6V14H35V18H28V38H58V42H24V18H-2V11H-13Z",
    walls: "M-4-4V5M-4 8V11M5 2V11", doors: [[-4,6.5,90,2.5]],
    passage: "M-9 6.5H1V16H26V40H55",
  }),
  site("2F", "Resort upper hall", "度假村二层走廊", -81, -75, {
    outline: "M-9-22H9V-17H12V-12H9V-4H16V2H9V14H12V19H-10V9H-8V-11H-12V-17H-9Z",
    walls: "M-8-12H-2M1-12H9M-3-12V-7M-8-2H-1M2-2H6V-8M-8 6H-2M1 6H9M-3 6V12M-10 13H-4M0 13H8M3 13V19",
    stairs: [[-2,1,90],[4,-4,0],[-9,-18,90]], doors: [[-.6,-12],[.5,-2],[-.5,6],[-2,13]],
    passage: "M-.5-15V-7L.5 0L-.5 8L-2 15",
  }),
  site("2F", "Island conference wing", "灯塔岛会议室翼楼", 333.8, 519.12, {
    angle: 16, outline: "M-15-5H0V-10H5V-17H14V5H-15Z", walls: "M0-5V-1M0 1V5M1 0H9V5M5-10H14",
    doors: [[0,0,90,1.8,"locked"]], stairs: [[12,3,0]], passage: "M-10 0H0L4-3H11",
  }),
  site("2F", "Radar building landing", "雷达楼平台", 355, 545, {
    angle: 18, outline: "M-6-10H13V11H3V5H-6Z", walls: "M-6-1H-4M-2-1H4V-7H10V3H4M4-10V-7M4-1V4.24H-6",
    stairs: [[-1,-7,0]], doors: [[-3,-1],[1.17,4.24,0,1.5,"locked"]], passage: "M-1-6L-3 1H1V5",
  }),
];

// Treatment plant buildings share a 32 by 72 m envelope. The catwalks and
// the office blocks switch sides, so their open bays are drawn separately.
for (const [n, x, z, angle] of [[1, 41, -625, 0], [2, -98, -743, 90], [3, -188, -667, 180]]) {
  const north = n === 2;
  const bays = north ? "M-16-36H16V4H13V-9H2V16H-1V-9H-13V19H-16Z"
    : n === 1 ? "M-16-36H16V1H13V-9H-13V34H-16Z" : "M-16-36H16V-9H-10V36H-16Z";
  const office = north ? "M-16-20H-6V-36M-13-9V-13H-6V-20M2-36V-13M6-36V-28M6-24V-13H11V-18H8M6-23H16M6-30H16"
    : "M-16-27H-10M-7-36V-22M-16-19H-10M-7-19H-5V-12H-16M5-36V-27M5-24V-18H16M5-18V-12H9M12-12H16";
  const entry = [[8.1,-11.2,0], [6.54,-22.9,90], [11.48,-12.84,0]][n-1];
  const roofSteps = [[16,-12,90],[10,-36,0],[16,-11,90]][n-1];
  const wing = "M-16-36H16V36H-16Z";
  lighthouse.push(
    site("1F", "Plant " + n + " hall", n + " 号厂房走廊", x, z, {
      angle, outline: wing, walls: office,
      doors: [[...entry,1.6,"locked"]], stairs: north ? [[6,-9,0],roofSteps] : [[6,-7,90],roofSteps,[-9,-7,90]],
      passage: "M0-33V27",
    }),
    site("2F", "Plant " + n + " catwalk", n + " 号厂房连廊", x, z, {
      angle, outline: bays, walls: north ? office : "M-16-27H-10M-7-36V-28M-7-25V-18M-7-16V-11M-16-18H-11M5-36V-29M5-26V-22H16M5-22V-17M5-14V-11M9-11V-17H16",
      doors: north ? [[6,-26,90],[-6,-16,90]] : [[-7,-26,90],[-7,-17,90],[5,-27.5,90],[5,-15.5,90]],
      stairs: north ? [roofSteps,[-12,18,0],[5,-7,0]] : [roofSteps,[-10,-10,90],[8,-35,0]],
      passage: north ? "M-14 17V-10H0V12M0-10H4V-26H12" : "M-14.5 33V-10.5H1V-31H8",
    }),
    site("3F", "Plant " + n + " roof", n + " 号厂房屋顶", x, z, {
      angle, outline: wing, walls: "M-16-13H-8M8-13H16M-16 12H-8M8 12H16",
      stairs: [roofSteps], passage: north ? "M10-36V-10H0V30" : "M15-11H0V30",
    }),
  );
}

const customs = [
  site("1F", "Gas station back rooms", "加油站后间", 415.41, 35.65, {
    angle: 8, walls: "M-2-2H7M0-2V-.7M0 .7V2.3M0 3.7V5M0 1.5H6",
    doors: [[0,0,90,1.4,"locked"],[0,2.95,90,1.4,"locked"]], passage: "M-2-7V3H0",
  }),
];
// Positions are measured along the rotated corridor from the two hall anchors.
// Include the west annex only on the two levels where it connects.
const threeStorey = [
  [[-1,-13.6],[1.3,15.5],[-16.4,14,0]],
  [[-1.2,-12.7],[1.5,-13],[-1,2.6],[1.4,20.8],[-15.5,14.1,0],[-11.7,14.1,0]],
  [[-1.2,-12.7],[1.3,-5.8],[-1,12.1],[1.3,15.5],[-1.1,21.1]],
];
const twoStorey = [
  [[1.2,-8.6],[1.4,15.4],[-1.1,-9],[-1,16],[3.9,-6.2,0]],
  [[-1.1,-5.2]],
];
const roomDoors = rooms => rooms.map(([u,v,a=90]) => [u,v,a,1.35,"locked"]);
for (const n of [1,2,3]) {
  const code = n + "F";
  customs.push(site(code, "Three-storey dorm hall", "三层宿舍走廊", 176.65, 163, {
    angle: 8, passage: "M0-16V23" + (n < 3 ? "M0 16H-18" : ""),
    stairs: [[0,-15.5,0],[6,-1,90]], doors: roomDoors(threeStorey[n-1]),
    walls: "M-1.2-15V-5M1.35-15V-5M-1.2 1V12M1.35 1V21" + (n < 3 ? "M-19 14H-6M-18 17H-6" : ""),
  }));
  if (n < 3) customs.push(site(code, "Two-storey dorm hall", "两层宿舍走廊", 230.3, 144, {
    angle: 8, passage: "M0-14V23", stairs: [[-5,-.8,0]],
    walls: "M-1.1-13V-3M-1.1 0V13M1.3-13V21", doors: roomDoors(twoStorey[n-1]),
  }));
}

const groundZero = [
  site("B1", "Garage utility rooms", "地下停车场杂物间", 107.05, 50.64, {
    walls: "M-23-4H-10V-10H-5V-16H4V-20M4-16V-14M4-10V0H.8M-.8 0H-10V-1H-17M-5-10V-8H4M-1-8V0",
    doors: [[0,0,0,1.5,"locked"],[4,-12,90,2.5]], passage: "M-17 4H0V-5",
  }),
  site("2F", "Science office entrance", "科学办公室入口", -17.98, 58.55, {
    walls: "M-13 0H-.8M.8 0H2L4-3H7M-2-1V-12M-2 1V12L7 16", doors: [[0,0,0,1.5,"locked"]], passage: "M1 9L0 0V-8",
  }),
];

const interchange = [
  site("G", "Parking ramp landing", "停车场坡道平台", 92, -55, {
    walls: "M-8-13V-7H-6V6H-8V13M5-7V6", stairs: [[-2,0,90],[1,0,90]], passage: "M-.5-4V4",
  }),
  site("1F", "KIBA vestibule", "KIBA 双门入口", -9.44, -33.71, {
    walls: "M0-11V-1M0 1V17H13V-11H0M13 17H25", doors: [[0,0,90,1.9,"locked"]],
    passage: "M-9 0H5V10",
  }),
  ...[51,18,-31].map((x, i) => site("2F", "Mall escalator " + (i+1), "商场扶梯 " + (i+1), x, -55, {
    stairs: [[-1.4,0,90],[1.4,0,90]], passage: "M0-4V6",
  })),
];

const reserve = [
  site("B1", "D-2 tunnel junction", "D-2 通道交叉口", -92, 2, {
    angle: 15, walls: "M-28-23V-7H-7V-1H-10V5H-6V21H-3V33M-23-23V-12H-1V-1H35M-1 15V5H10V10H17V5H40",
    stairs: [[-29,34,0],[-4,31,90]], passage: "M-25-21V-9H-4V2H40M-4 2V17",
  }),
  site("B1", "White Pawn stair hall", "白兵楼地下楼梯厅", -104, 93, {
    angle: 15, walls: "M-23-7H-19V-2M-19 1V6M-14-7V-2H-11M13-7V-2H16M18 0V6",
    stairs: [[-16,-4,90],[15,-4,90]], passage: "M-16-3V0H15V-3",
  }),
];

const shoreline = [
  site("2F", "Resort skybridge", "疗养院空中连廊", -257.5, -96.5, {
    walls: "M-21-1.7H21M-21 1.7H21", passage: "M-25 0H25",
  }),
  site("2F", "West wing 203–205", "西楼 203 至 205", -229.59, -92.91, {
    walls: "M-13 0H-9.3M-7.7 0H-.8M.8 0H4M-5 0V6M-1.8 0V6M-12 0V6",
    doors: [[-8.53,0,0,1.5,"locked"],[0,0,0,1.5,"locked"]], passage: "M-13-2H4",
  }),
  ...[2,3].map(n => site(n+"F", "East wing " + n + "06", "东楼 " + n + "06", -285.84, -92.89, {
    walls: "M-7 0H-5M-3 0H-.8M.8 0H7M-2 0V6M2 0V6M6 0V6",
    doors: [[0,0,0,1.5,"locked"],n===2?[-4.16,0,0,1.5,"locked"]:[8.53,0,0,1.5,"locked"]],
    passage: "M-9-2H12",
  })),
];

const streets = [
  site("2F", "Pinewood 215 hallway", "松木酒店 215 走廊", -67.01, 59.32, {
    angle: 10, walls: "M-17 0H-.8M.8 0H17M0-3.8H17M-17-3.8H-2M-1 0V9H6V4H1V0M-1-4V-16M1-4V-16",
    doors: [[0,0,0,1.5,"locked"]], stairs: [[-19,-3,0]], passage: "M-19-2H17",
  }),
  site("2F", "Concordia 64 landing", "协和公寓 64 号楼梯厅", 272.7, 378.94, {
    walls: "M0-11V-.8M0 .8V2H-2V4M-2 5.6V10H-9M-2 2H-9M2-11V-2H8V-5M2 0H11M2 0V3M2 5V9H11",
    stairs: [[9,-9,90]], doors: [[0,0,90,1.4,"locked"],[-1.87,4.75,90,1.4,"locked"]],
    passage: "M9-8V-1H1V9",
  }),
];

const lab = [
  site("1F", "Central atrium stairs", "中央大厅楼梯", -175, -342, {
    walls: "M-18-10H-12V-6H-6M8-6H12V-10H18M-8-4H-2M3-4H7M-8 4H-2M3 4H7M-8 7H-2M5 9L7 7H13",
    stairs: [[-18,-9,0],[-18,6,0],[9,-9,0],[9,6,0],[-6,12,0],[-6,-15,0]],
    passage: "M-18-7V0H9V4",
  }),
  site("2F", "Upper balcony access", "上层回廊入口", -257.22, -322.93, {
    walls: "M-10-7H13M0-7V-.8M0 .8V6M-5-7V-4H-9V1H-5M-3 1H0M5-2V4M5 6H13",
    doors: [[0,0,90,1.5,"locked"]], stairs: [[-3,-8,0]], passage: "M-3-6V0H4",
  }),
];

const labyrinth = [
  site("1F", "Observation junction", "观察室路口", 9.37, 7.66, {
    walls: "M-11-6H-4V-4H-7V-1.5M-7 .2V6H-2V4M-4-4V-2M-4 0V5M0-8V-.8M0 .8V8M0-6H8V0H6M0 0H4M2 8H13V6",
    doors: [[0,0,90,1.4,"locked"],[-8.16,-.73,0,1.6,"locked"]], passage: "M-2-7V2H13",
  }),
];

const icebreaker = [
  site("D07", "Helipad entry", "直升机坪入口", 0, -65, {
    walls: "M-4 13H-8L-13 8V-5L-6-11H6L13-5V8L8 13H4",
    passage: "M0 16V4", stairs: [[-3,11,90],[3,11,90]],
  }),
];
for (const [deck, readers] of [[9,[[-7.67,-.76],[-7.67,-8.92],[7.67,.13]]], [10,[[-7.67,-9.38],[7.67,9.43],[7.67,-.37]]], [11,[[7.66,-7.02],[-7.67,4.82]]]]) {
  const aft = deck === 11 ? 6 : 8;
  icebreaker.push(site("D"+String(deck).padStart(2,"0"), "Aft cabins " + deck, "船尾住舱 " + deck, 0, 33, {
    walls: "M-10-15H-5V1M-5 6V10M-7.67-12V9M10-15H5V1M5 6V10M7.67-12V9M-5 1H5M-5 " + aft + "H5",
    doors: readers.map(([x,z])=>[x,z,90,1.25,"locked"]), stairs: [[-9,-16,90],[9,-16,90],[0,5,0]],
    passage: "M-9-14H-6.3V3H6.3V-14H9",
  }));
}

const terminal = [
  site("1F", "Pier entrance corridor", "码头入口走廊", -258.76, 340.88, {
    angle: -17, walls: "M-10-2H10M-10 2H10M0-2V-.9M0 .9V2",
    doors: [[0,0,90,1.8,"locked"]], passage: "M-8 0H9",
  }),
  site("1F", "Black Division checkpoint", "黑色分队检查站", 68.96, -156.34, {
    walls: "M0-.8V-4H-7V4H0V.8M-4 4V2M2-4H7V-2M2 4H7V2",
    doors: [[0,0,90,1.6,"locked"]], passage: "M-4 0H10",
  }),
];

export const layouts = {
  "ground-zero": groundZero, customs, woods, interchange, reserve, shoreline, lighthouse,
  "the-lab": lab, "streets-of-tarkov": streets, "the-labyrinth": labyrinth, icebreaker, terminal,
};
