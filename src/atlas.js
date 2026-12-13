import * as factory from "../map.js";
import { points, resourcePoints } from "./points.js";
import { makeProjection } from "./projection.js";

export const factoryMap = {
  key: "factory", ground: 1, floors: factory.floors, svg: "./factory.svg",
  points, width: factory.width, height: factory.height,
  project: factory.project, unproject: factory.unproject, containsPosition: factory.containsPosition,
  floorAt: p => factory.floorAt(p.y), landmarks: factory.landmarks,
};

export function buildMap(data) {
  const projection = makeProjection(data);
  const { project, floorAt } = projection;
  const landmarks = data.labels.map(([name, x, z, floor], i) =>
    ({ id: "landmark-" + i, kind: "landmark", name, x, z, floor }));
  const exits = data.exits.map((exit, i) => {
    const sides = ["PMC", "Scav"].filter(side => exit.centers[side]);
    const faction = sides.join(" / ");
    return { ...exit, id: "exit-" + i, kind: "exit", sides, faction, factionLabel: faction };
  });
  const transits = data.transits.map(({ name, position: [x, y, z], target, edge }, i) =>
    ({ id: "transit-" + i, kind: "transit", x, z, name, floor: floorAt({ x, y, z }), target, edge }));
  const details = data.details.map((area, index) => ({
    ...area, ...project(area), angle: (area.angle || 0) + 180 - data.rotation,
    floor: data.floors.findIndex(floor => floor.code === area.code), id: "passage-" + index,
  }));
  const passages = details.map(({ x, z, floor, name, id }) => ({
    x, z, floor, name, id, kind: "passage", description: "Approximate layout. Check door and passage conditions in game.",
  }));
  const all = [...exits, ...transits, ...landmarks, ...passages, ...resourcePoints(data.resources, floorAt)];
  return { ...data, ...projection, landmarks, details, points: all.map(p => ({ ...p, ...project(p) })) };
}
