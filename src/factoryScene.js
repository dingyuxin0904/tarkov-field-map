import {
  AmbientLight, CanvasTexture, Color, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute,
  Group, HemisphereLight, Mesh, MeshStandardMaterial, OrthographicCamera, PCFSoftShadowMap, Scene,
  SRGBColorSpace, WebGLRenderer,
} from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { floors, height, width } from "../map.js";
import { createKit, furnishFactory } from "./industrialKit.js";

const planWidth = 130.81831;
const planHeight = 141.23242;

function concrete(floor, contours) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  const ctx = canvas.getContext("2d");
  let seed = 47;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pixels = ctx.createImageData(1536, 1536);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const gray = 144 + (random() - 0.5) * 49;
    pixels.data[i] = gray - 4;
    pixels.data[i + 1] = gray;
    pixels.data[i + 2] = gray + 1;
    pixels.data[i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  ctx.scale(1536 / planWidth, 1536 / planHeight);
  for (let x = 0; x < 132; x += 4.5) {
    for (let z = 0; z < 142; z += 4.5) {
      ctx.fillStyle = "rgba(43,47,49," + random() * 0.19 + ")";
      ctx.fillRect(x, z, 4.5, 4.5);
      ctx.strokeStyle = "rgba(48,58,62,.29)";
      ctx.lineWidth = 0.07;
      ctx.strokeRect(x, z, 4.5, 4.5);
    }
  }
  for (let i = 0; i < 330; i++) {
    const x = random() * 131, z = random() * 141, radius = 1.5 + random() * 6;
    const stain = ctx.createRadialGradient(x, z, 0, x, z, radius);
    stain.addColorStop(0, i % 4 ? "#2a292735" : "#ccab6930");
    stain.addColorStop(1, "#4b484000");
    ctx.fillStyle = stain;
    ctx.fillRect(x - radius, z - radius, radius * 2, radius * 2);
  }
  if (floor === 1) {
    for (const [x, z, w, d] of [[40, 11, 32, 19], [45, 51, 22, 37], [89, 72, 12, 18], [4, 80, 22, 32], [86, 4, 28, 11]]) {
      ctx.strokeStyle = "#d9a544";
      ctx.lineWidth = 0.3;
      ctx.strokeRect(x, z, w, d);
      for (let dx = 0; dx < w - 1; dx += 1.35) {
        ctx.beginPath();
        ctx.moveTo(x + dx, z + d);
        ctx.lineTo(x + dx + 0.9, z + d - 1.4);
        ctx.stroke();
      }
    }
    ctx.setLineDash([2.6, 1.5]);
    ctx.strokeStyle = "#ead9af";
    ctx.lineWidth = 0.24;
    for (const x of [37.5, 72.4, 82.8, 103]) {
      ctx.beginPath();
      ctx.moveTo(x, 15);
      ctx.lineTo(x, 94);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = "#e7dac18f";
    ctx.font = "bold 5px sans-serif";
    for (const [label, x, z] of [["03", 16, 20], ["04", 74, 81], ["01", 105, 10], ["05", 55, 97], ["02", 111, 36]]) ctx.fillText(label, x, z);
  }
  // Bake broad contact shadows into the floor. They stay sharp at any camera angle.
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.beginPath();
  for (const { kind, contours: paths } of contours) {
    if (!["Wall", "Floor", "Obstacles"].includes(kind)) continue;
    for (const [start, ...rest] of paths) {
      ctx.moveTo(start.x, start.y);
      for (const point of rest) ctx.lineTo(point.x, point.y);
    }
  }
  for (const thickness of [3.1, 1.9, 1.2, 0.8]) {
    ctx.strokeStyle = "#101a252c";
    ctx.lineWidth = thickness;
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function slab(shapes, level, plan) {
  const geometry = new ExtrudeGeometry(shapes, { depth: level > 1 ? 0.68 : 2.1, bevelEnabled: false, curveSegments: 8 });
  const positions = geometry.attributes.position;
  const uv = [];
  for (let i = 0; i < positions.count; i++) uv.push(positions.getX(i) / planWidth, 1 - positions.getY(i) / planHeight);
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.rotateX(Math.PI / 2);
  const base = new MeshStandardMaterial({ map: concrete(level, plan), roughness: 0.98 });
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
        const contours = parsed.subPaths.map(line => line.getPoints(6)).filter(points => points.length > 1);
        plan.push({ kind, contours, shapes: kind === "Floor" ? SVGLoader.createShapes(parsed) : [] });
      }
    }
    return plan;
  });
}

function buildLevel(plans, level) {
  const group = new Group();
  group.scale.set(width / planWidth, 1, height / planHeight);
  const kit = createKit();
  const { box, wall, railing } = kit;
  const floorShapes = plans[level].flatMap(part => part.shapes);
  group.add(slab(floorShapes, level, plans[level]));
  for (const shape of floorShapes) {
    const outline = shape.getPoints(8);
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      const length = a.distanceTo(b);
      if (length < 0.08) continue;
      if (level === 2 || level === 3) {
        railing(a.x, a.y, b.x, b.y, 0);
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
        const alongX = w > d;
        const steps = Math.ceil(Math.max(w, d) * 1.6);
        for (let j = 0; j < steps; j++) {
          const offset = (j + 0.5) / steps - 0.5;
          box(x + (alongX ? offset * w : 0), z + (alongX ? 0 : offset * d),
            alongX ? w / steps : w, alongX ? d : d / steps, 0, 0.12 + 2 * j / steps,
            j % 2 ? 0xb79355 : 0xe3bd75);
        }
        railing(x - w / 2, z - d / 2, x + (alongX ? w : -w) / 2, z + (alongX ? -d : d) / 2, 0.35);
      } else if (kind === "Ledge") {
        box(x, z, w, d, 0, 0.38, 0x697479);
      } else if (kind === "Obstacles" && points.length > 10) {
        box(x, z, 1.8, 3.1, 0, 1.2, 0xcb8233);
        box(x, z, 1.5, 1.7, 1.2, 1.16, 0x3c5157);
        box(x, z + 0.94, 1.4, 0.26, 0, 3.05, 0x383f45);
        box(x, z, 1.65, 1.85, 2.36, 0.14, 0xffb83f);
      } else if (w < 12 && d < 12) {
        const h = Math.min(3.45, Math.max(1.4, Math.min(w, d) * 0.92));
        box(x, z, w, d, 0, h, 0x556769);
        box(x, z, w + 0.08, d + 0.08, h, 0.19, 0x8e9b94);
        for (const side of [-1, 1]) box(x + side * w * 0.3, z, 0.16, d + 0.15, 0, h + 0.23, 0x46515a);
      }
    }
  }
  if (level === 1) furnishFactory(kit);
  if (level >= 2) {
    for (const shape of floorShapes) {
      const edge = shape.getPoints();
      for (let i = 0; i < edge.length - 1; i++) {
        const a = edge[i], b = edge[i + 1];
        const length = a.distanceTo(b);
        if (length < 4) continue;
        kit.line(a.x, a.y, b.x, b.y, -0.56, 0.24, 0.24, 0x956136);
        for (let j = 0; j < length; j += 7) {
          box(a.x + (b.x - a.x) * j / length, a.y + (b.y - a.y) * j / length,
            0.36, 0.36, -level * 3.25, level * 3.25, 0x59656a);
        }
      }
    }
  }
  const structures = kit.finish();
  structures.name = "structures";
  group.add(structures);
  return group;
}

function disposeLevel(group) {
  group.traverse(object => {
    if (!object.isMesh) return;
    object.geometry.dispose();
    for (const material of [object.material].flat()) {
      material.map?.dispose();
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
  const sun = new DirectionalLight(0xffebc9, 2.28);
  sun.position.set(18, 86, 112);
  sun.target.position.set(65, 0, 70);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -99, right: 99, top: 98, bottom: -98, near: 1, far: 220 });
  sun.shadow.normalBias = 0.09;
  sun.shadow.bias = -0.00015;
  const fill = new HemisphereLight(0xd5e7fc, 0x495761, 1.58);
  scene.add(sun, sun.target, fill, new AmbientLight(new Color(0x96a4af), 0.38));
  let level = -1;
  // Keep the ground model for orientation on the upper catwalks and reuse
  // geometry on return visits. Only the active floor casts shadows.
  const models = new Map();
  function getLevel(index) {
    if (!models.has(index)) models.set(index, buildLevel(plans, index));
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
    renderer.render(scene, camera);
  }

  function dispose() {
    for (const model of models.values()) disposeLevel(model);
    models.clear();
    sun.shadow.dispose();
    renderer.dispose();
  }
  return { draw, dispose };
}
