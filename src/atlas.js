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
  const all = [...exits, ...transits, ...landmarks, ...resourcePoints(data.resources, floorAt)];
  return { ...data, ...projection, landmarks, points: all.map(p => ({ ...p, ...project(p) })) };
}
