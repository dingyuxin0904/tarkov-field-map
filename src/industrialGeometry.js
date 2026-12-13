import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Matrix3, Matrix4,
  Mesh, MeshStandardMaterial, Vector3,
} from "three";
import { surfaces } from "./factorySurfaces.js";

// Keep a compact list of transforms until the final buffer sizes are known.
// The whole floor, including all hardware and markings, uses one draw call.
export function createBatch() {
  const cube = new BoxGeometry();
  const cylinders = new Map();
  const solids = [], details = [], contacts = [];
  const gable = new CylinderGeometry(0.5, 0.5, 1, 3, 1, false, Math.PI / 2);
  let target = solids;
  let vertexCount = 0, indexCount = 0;

  function cylinder(radius, open = false) {
    const sides = radius >= 2 ? 48 : radius >= 0.6 ? 24 : radius >= 0.16 ? 12 : 6;
    const key = open ? -sides : sides;
    if (!cylinders.has(key)) cylinders.set(key, new CylinderGeometry(0.5, 0.5, 1, sides, 1, open));
    return cylinders.get(key);
  }

  function add(shape, x, y, z, w, h, d, paint, yaw = 0, roll = 0, surface = surfaces.plain) {
    target.push({ shape, x, y, z, w, h, d, paint, yaw, roll, surface });
    vertexCount += shape.attributes.position.count;
    indexCount += shape.index.count;
  }

  function detail(build) {
    const previous = target;
    target = details;
    build();
    target = previous;
  }

  function box(x, z, w, d, base, h, paint, yaw = 0, surface, roll = 0) {
    if (base === 0 && w * d >= 0.8 && h > 0.4) contacts.push({ x, z, w, d, yaw });
    add(cube, x, base + h / 2, z, w, h, d, paint, yaw, roll, surface);
  }

  function tube(x, z, radius, base, h, paint, surface) {
    if (base === 0 && radius >= 1) contacts.push({ x, z, radius });
    add(cylinder(radius), x, base + h / 2, z, radius * 2, h, radius * 2, paint, 0, 0, surface);
  }

  // Rotate a triangular prism along the ridge, with the wide face at the eaves.
  function roof(x, z, width, depth, base, rise, paint) {
    add(gable, x, base + rise / 3, z, rise * 4 / 3, depth, width * 2 / Math.sqrt(3),
      paint, Math.PI / 2, Math.PI / 2, surfaces.metal);
  }

  function line(x, z, endX, endZ, base, h, thickness, paint, surface) {
    const length = Math.hypot(endX - x, endZ - z);
    if (length < 0.005) return;
    box((x + endX) / 2, (z + endZ) / 2, length + 0.02, thickness, base, h, paint,
      Math.atan2(z - endZ, endX - x), surface);
  }

  function rod(x, y, z, endX, endY, endZ, radius, paint, surface, open = false) {
    const dx = endX - x, dy = endY - y, dz = endZ - z;
    const length = Math.hypot(dx, dy, dz);
    if (length < 0.005) return;
    add(cylinder(radius, open), x + dx / 2, y + dy / 2, z + dz / 2, radius * 2, length,
      radius * 2, paint, Math.atan2(-dz, dx), -Math.atan2(Math.hypot(dx, dz), dy), surface);
  }

  function finish(atlas) {
    const vertices = new Float32Array(vertexCount * 3);
    const normals = new Int16Array(vertexCount * 3);
    const colors = new Uint8Array(vertexCount * 3);
    const coords = new Float32Array(vertexCount * 2);
    const indices = vertexCount > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
    const rotation = new Matrix4(), tilt = new Matrix4(), scale = new Vector3();
    const normalMatrix = new Matrix3(), point = new Vector3(), color = new Color();
    let vertex = 0, index = 0;

    function bake({ shape, x, y, z, w, h, d, paint, yaw, roll, surface }) {
      const { position, normal, uv } = shape.attributes;
      color.set(paint);
      rotation.makeRotationY(yaw);
      if (roll) rotation.multiply(tilt.makeRotationZ(roll));
      rotation.scale(scale.set(w, h, d));
      normalMatrix.getNormalMatrix(rotation);
      for (const i of shape.index.array) indices[index++] = vertex + i;
      for (let i = 0; i < position.count; i++, vertex++) {
        point.fromBufferAttribute(position, i).applyMatrix4(rotation);
        const offset = vertex * 3;
        const shade = 1 - Math.min(0.35, Math.max(0, -point.y * 0.16));
        vertices[offset] = point.x + x;
        vertices[offset + 1] = point.y + y;
        vertices[offset + 2] = point.z + z;
        colors[offset] = Math.round(color.r * shade * 255);
        colors[offset + 1] = Math.round(color.g * shade * 255);
        colors[offset + 2] = Math.round(color.b * shade * 255);
        point.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
        normals[offset] = Math.round(point.x * 32767);
        normals[offset + 1] = Math.round(point.y * 32767);
        normals[offset + 2] = Math.round(point.z * 32767);
        coords[vertex * 2] = surface.u + uv.getX(i) * surface.du;
        coords[vertex * 2 + 1] = surface.v + uv.getY(i) * surface.dv;
      }
    }

    solids.forEach(bake);
    const overviewCount = index;
    details.forEach(bake);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(vertices, 3));
    geometry.setAttribute("normal", new BufferAttribute(normals, 3, true));
    geometry.setAttribute("color", new BufferAttribute(colors, 3, true));
    geometry.setAttribute("uv", new BufferAttribute(coords, 2));
    geometry.setIndex(new BufferAttribute(indices, 1));
    geometry.userData.overviewCount = overviewCount;
    cube.dispose();
    gable.dispose();
    for (const shape of cylinders.values()) shape.dispose();
    const material = new MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: 0.68, metalness: 0.19 });
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  return { box, tube, line, rod, roof, detail, contacts, finish };
}
