import {
  AmbientLight, Color, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute,
  Group, HemisphereLight, Mesh, MeshStandardMaterial, OrthographicCamera, PCFSoftShadowMap, Scene,
  WebGLRenderer,
} from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { floors, height, width } from "../map.js";
import { createKit, furnishFactory } from "./industrialKit.js";
import { crate, forklift, lockers } from "./equipment.js";
import { concrete } from "./factoryFloor.js";
import { createAtlas, surfaces } from "./factorySurfaces.js";

const planWidth = 130.81831;
const planHeight = 141.23242;

function slab(shapes, level, plan, contacts) {
  const geometry = new ExtrudeGeometry(shapes, { depth: level > 1 ? 0.68 : 2.1, bevelEnabled: false, curveSegments: 8 });
  const positions = geometry.attributes.position;
  const uv = [];
  for (let i = 0; i < positions.count; i++) uv.push(positions.getX(i) / planWidth, 1 - positions.getY(i) / planHeight);
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.rotateX(Math.PI / 2);
  const base = new MeshStandardMaterial({ map: concrete(level, plan, contacts, planWidth, planHeight), roughness: 0.98 });
  const sides = new MeshStandardMaterial({ color: 0x3e4b53 });
  const mesh = new Mesh(geometry, [base, sides]);
  mesh.receiveShadow = true;
  return mesh;
}

function extractPlans(svg) {
  const source = new DOMParser().parseFromString(svg, "image/svg+xml");
  const loader = new SVGLoader();
  return floors.map(floor => {
    const layer = source.getElementById(floor.id);
    const plan = [];
    for (const group of layer.children) {
      for (const element of group.querySelectorAll("path,use")) {
        const path = element.localName === "use" ? source.getElementById(element.getAttribute("xlink:href").slice(1)) : element;
        const parsed = loader.parse('<svg xmlns="http://www.w3.org/2000/svg">' + path.outerHTML + '</svg>').paths[0];
        if (!parsed) continue;
        const kind = group.id.split("-")[0];
        // Multi-path stair symbols include a narrow center mark inside the footprint.
        const paths = kind === "Stairs" ? parsed.subPaths.slice(0, 1) : parsed.subPaths;
        const contours = paths.map(line => line.getPoints(6)).filter(points => points.length > 1);
        plan.push({ kind, contours, shapes: kind === "Floor" ? SVGLoader.createShapes(parsed) : [] });
      }
    }
    return plan;
  });
}

function buildLevel(plans, level, atlas) {
  const group = new Group();
  group.scale.set(width / planWidth, 1, height / planHeight);
  const kit = createKit();
  const { box, wall, railing } = kit;
  const floorShapes = plans[level].flatMap(part => part.shapes);
  for (const shape of floorShapes) {
    const outline = shape.getPoints(8);
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      const length = a.distanceTo(b);
      if (length < 0.08) continue;
      if (level === 2 || level === 3) {
        railing(a.x, a.y, b.x, b.y, 0);
        if (length >= 4) kit.catwalk(a, b, level);
      } else {
        wall(a.x, a.y, b.x, b.y, level === 0 ? 2.3 : 3.5, true);
        if (level === 0 && length > 5) {
          kit.pipe(a.x, a.y, b.x, b.y, 2.72, 0.21, 0xb66943);
        }
      }
    }
  }
  for (const { kind, contours } of plans[level]) {
    for (const points of contours) {
      if (kind === "Wall") {
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i];
          wall(a.x, a.y, b.x, b.y, level === 1 ? 3.85 : 2.55);
        }
        continue;
      }
      if (kind === "Floor" || kind === "Building") continue;
      const xs = points.map(p => p.x), zs = points.map(p => p.y);
      const w = Math.max(...xs) - Math.min(...xs), d = Math.max(...zs) - Math.min(...zs);
      const x = Math.min(...xs) + w / 2, z = Math.min(...zs) + d / 2;
      if (w < 0.15 || d < 0.15) continue;
      if (kind === "Stairs") {
        kit.stairs(x, z, w, d);
      } else if (kind === "Ledge") {
        const count = Math.ceil(d / 4);
        for (let i = 0; i < count; i++) {
          const center = z - d / 2 + (i + 0.5) * d / count;
          box(x, center, w, d / count, 0, 0.38, 0x98a09c, 0, surfaces.metal);
          kit.detail(() => {
            for (const side of [-1, 1]) {
              box(x + side * (w / 2 - 0.16), center, d / count, 0.28, 0.38, 0.03, 0xffffff, Math.PI / 2, surfaces.stripe);
            }
          });
        }
      } else if (level === 2 && kind === "Obstacles") {
        lockers(kit, x, z, w, d);
      } else if (kind === "Obstacles" && points.length > 10) {
        forklift(kit, points);
      } else {
        crate(kit, points);
      }
    }
  }
  if (level === 1) furnishFactory(kit);
  group.add(slab(floorShapes, level, plans[level], kit.contacts));
  const structures = kit.finish(atlas);
  structures.name = "structures";
  group.add(structures);
  return group;
}

function disposeLevel(group, atlas) {
  group.traverse(object => {
    if (!object.isMesh) return;
    object.geometry.dispose();
    for (const material of [object.material].flat()) {
      if (material.map !== atlas) material.map?.dispose();
      material.dispose();
    }
  });
}

export function createScene(canvas, source) {
  const plans = extractPlans(source);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 700);
  const sun = new DirectionalLight(0xffe3bd, 2.83);
  sun.position.set(-5, 80, 112);
  sun.target.position.set(65, 0, 70);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -99, right: 99, top: 98, bottom: -98, near: 1, far: 220 });
  sun.shadow.normalBias = 0.052;
  sun.shadow.bias = -0.00015;
  const fill = new HemisphereLight(0xd5e7fc, 0x495761, 1.24);
  const rim = new DirectionalLight(0xc6deff, 0.88);
  rim.position.set(62, 35, -55);
  scene.add(sun, sun.target, fill, rim, new AmbientLight(new Color(0x96a4af), 0.48));
  let level = -1;
  // Keep the ground model for orientation on the upper catwalks and reuse
  // geometry on return visits. Only the active floor casts shadows.
  const atlas = createAtlas();
  const models = new Map();
  function getLevel(index) {
    if (!models.has(index)) models.set(index, buildLevel(plans, index, atlas));
    return models.get(index);
  }
  const ground = getLevel(1);
  const baseColors = new Map();
  ground.traverse(object => {
    if (!object.isMesh) return;
    for (const material of [object.material].flat()) baseColors.set(material, material.color.clone());
  });
  function displayLevel(index) {
    if (level !== -1) scene.remove(getLevel(level));
    const muted = index !== 1;
    const tint = new Color(index === 0 ? 0x414c59 : 0x697784);
    for (const [material, original] of baseColors) {
      material.color.copy(original);
      if (muted) material.color.multiply(tint);
    }
    ground.position.y = index === 0 ? -3.3 : muted ? -index * 3.25 : 0;
    ground.scale.y = muted ? 0.44 : 1;
    const structures = ground.getObjectByName("structures");
    structures.visible = index !== 0;
    structures.castShadow = !muted;
    if (muted) structures.geometry.setDrawRange(0, structures.geometry.userData.overviewCount);
    scene.add(ground);
    if (muted) scene.add(getLevel(index));
    level = index;
    renderer.shadowMap.needsUpdate = true;
  }
  let size = "";

  function draw(view) {
    if (level !== view.floor) displayLevel(view.floor);
    if (size !== view.w + ":" + view.h) {
      size = view.w + ":" + view.h;
      renderer.setSize(view.w, view.h, false);
    }
    const { u, v, yaw, pitch, scale, w, h } = view;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    camera.left = -w / scale / 2;
    camera.right = -camera.left;
    camera.top = h / scale / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    camera.position.set(u + 290 * sin * Math.cos(pitch), 290 * Math.sin(pitch), v + 290 * cos * Math.cos(pitch));
    camera.up.set(-sin * Math.sin(pitch), Math.cos(pitch), -cos * Math.sin(pitch));
    camera.lookAt(u, 0, v);
    // Only draw small hardware when it covers enough screen pixels.
    const geometry = getLevel(level).getObjectByName("structures").geometry;
    const count = scale >= 10 ? geometry.index.count : geometry.userData.overviewCount;
    if (geometry.drawRange.count !== count) {
      geometry.setDrawRange(0, count);
      renderer.shadowMap.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  function dispose() {
    for (const model of models.values()) disposeLevel(model, atlas);
    atlas.dispose();
    models.clear();
    sun.shadow.dispose();
    renderer.dispose();
  }
  return { draw, dispose };
}
