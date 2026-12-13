import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute,
  Matrix4, Mesh, MeshStandardMaterial, Vector3,
} from "three";

// Batch the small architectural details into a single static mesh per level.
export function createKit() {
  const cube = new BoxGeometry();
  const round = new CylinderGeometry(0.5, 0.5, 1, 28);
  const vertices = [];
  const colors = [];
  const normals = [];
  const indices = [];
  const matrix = new Matrix4();
  const vertex = new Vector3();
  const color = new Color();

  function add(shape, x, y, z, w, h, d, paint, yaw = 0, roll = 0) {
    const start = vertices.length / 3;
    color.set(paint);
    matrix.makeRotationY(yaw);
    if (roll) matrix.multiply(new Matrix4().makeRotationZ(roll));
    const { position, normal } = shape.attributes;
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i);
      vertex.set(vertex.x * w, vertex.y * h, vertex.z * d).applyMatrix4(matrix);
      vertices.push(vertex.x + x, vertex.y + y, vertex.z + z);
      const shade = 0.79 + 0.21 * Math.min(1, (vertex.y + h / 2) / 2);
      colors.push(color.r * shade, color.g * shade, color.b * shade);
      vertex.fromBufferAttribute(normal, i).applyMatrix4(matrix);
      normals.push(vertex.x, vertex.y, vertex.z);
    }
    for (const i of shape.index.array) indices.push(start + i);
  }

  function box(x, z, w, d, base, h, paint, yaw = 0) {
    add(cube, x, base + h / 2, z, w, h, d, paint, yaw);
  }

  function tube(x, z, radius, base, h, paint) {
    add(round, x, base + h / 2, z, radius * 2, h, radius * 2, paint);
  }

  function line(x, z, endX, endZ, base, h, thickness, paint) {
    const length = Math.hypot(endX - x, endZ - z);
    if (length < 0.005) return;
    box((x + endX) / 2, (z + endZ) / 2, length + 0.03, thickness, base, h, paint, Math.atan2(z - endZ, endX - x));
  }

  function pipe(x, z, endX, endZ, y, r, paint) {
    const length = Math.hypot(endX - x, endZ - z);
    const yaw = Math.atan2(z - endZ, endX - x);
    add(round, (x + endX) / 2, y, (z + endZ) / 2, r * 2, length, r * 2, paint, yaw, Math.PI / 2);
    for (let n = 0.6; n < length; n += 5.2) {
      add(round, x + n * Math.cos(yaw), y, z - n * Math.sin(yaw), r * 2.32, 0.22, r * 2.32, 0x50545a, yaw, Math.PI / 2);
    }
  }

  function wall(x, z, endX, endZ, h, exterior = false) {
    const thickness = exterior ? 0.68 : 0.42;
    line(x, z, endX, endZ, 0, h, thickness, exterior ? 0x67747c : 0x92968d);
    line(x, z, endX, endZ, h, 0.16, thickness + 0.14, 0xc1c2b5);
    line(x, z, endX, endZ, 0, 0.65, thickness + 0.09, 0x394954);
    const length = Math.hypot(endX - x, endZ - z);
    if (length < 4) return;
    for (let i = 0; i < length; i += 5) {
      const px = x + (endX - x) * i / length;
      const pz = z + (endZ - z) * i / length;
      box(px, pz, thickness + 0.29, thickness + 0.29, 0, h + 0.19, 0x46535a);
      box(px, pz, thickness + 0.32, thickness + 0.32, h + 0.19, 0.13, 0x99a4a7);
    }
  }

  function container(x, z, length, depth, y, paint) {
    const side = length > depth;
    const across = side ? depth : length;
    const along = side ? length : depth;
    const h = 2.85;
    box(x, z, length, depth, y, h, paint);
    for (let j = -along / 2 + 0.25; j < along / 2; j += 0.57) {
      box(x + (side ? j : 0), z + (side ? 0 : j), side ? 0.12 : across + 0.12,
        side ? across + 0.12 : 0.12, y + 0.1, h, paint);
    }
    for (const mult of [-1, 1]) {
      const u = (across / 2) * mult;
      box(x + (side ? 0 : u), z + (side ? u : 0), side ? along : 0.15, side ? 0.15 : along, y + h, 0.16, paint);
      for (const edge of [-1, 1]) {
        box(x + length / 2 * mult, z + depth / 2 * edge, 0.21, 0.21, y, h + 0.21, 0x586064);
      }
    }
    box(x + length * 0.25, z + depth * 0.25, 0.95, 0.46, y + h + 0.12, 0.04, 0xc8bfa3);
  }

  function silo(x, z, r, h, paint) {
    tube(x, z, r + 0.32, 0, 0.7, 0x303d44);
    tube(x, z, r, 0.65, h - 0.65, paint);
    for (const y of [1.2, h * 0.52, h - 0.45]) tube(x, z, r + 0.09, y, 0.24, 0x515c5c);
    tube(x, z, r + 0.1, h, 0.22, 0xb9b9a7);
    tube(x, z, r - 0.19, h + 0.22, 0.15, paint);
    tube(x, z, r * 0.63, h + 0.36, 0.16, 0x939992);
    tube(x, z, r * 0.26, h + 0.52, 0.26, 0x47525a);
    tube(x, z, r * 0.19, h + 0.77, 0.09, 0x98a69e);
    const ladder = z + r;
    for (const dx of [-0.39, 0.39]) box(x + dx, ladder, 0.1, 0.16, 0.4, h + 0.8, 0xe4b054);
    for (let y = 0.6; y < h + 1; y += 0.69) box(x, ladder, 0.9, 0.12, y, 0.08, 0xe4b054);
  }

  function railing(x, z, endX, endZ, y) {
    const count = Math.ceil(Math.hypot(endX - x, endZ - z) / 2.4);
    for (let i = 0; i <= count; i++) {
      box(x + (endX - x) * i / count, z + (endZ - z) * i / count, 0.12, 0.12, y, 1.25, 0xf5ac36);
    }
    for (const dy of [0.59, 1.19]) line(x, z, endX, endZ, y + dy, 0.13, 0.13, 0xfabe55);
  }

  function finish() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
    geometry.setIndex(indices);
    cube.dispose();
    round.dispose();
    const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.79, metalness: 0.16 });
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  return { box, tube, pipe, line, wall, container, silo, railing, finish };
}

// Indicative heights and details give the floor plan depth without covering its routes.
export function furnishFactory(kit) {
  const { box, tube, pipe, wall, railing, silo, container } = kit;
  const blue = 0x327087, rust = 0xa3533a, steel = 0x76858a;
  for (const z of [59.4, 70.4, 81.1]) {
    silo(50.96, z, 3.48, 9.5, 0x929582);
    silo(61.2, z, 2.84, 7.5, 0x638083);
    pipe(51, z, 61, z, 6.55, 0.42, 0xad6740);
  }
  for (const x of [56.7, 65.46]) {
    silo(x, 18, 2.65, 11.4, 0x88918c);
    silo(x, 24.5, 2.65, 11.4, 0x7e8684);
    pipe(x, 18, x, 24.5, 12.65, 0.32, 0xcc7941);
  }
  for (const [x, z, w, d, y, color] of [
    [7, 93, 3.3, 10.8, 0, blue], [11.1, 93.2, 3.3, 10.8, 0, rust],
    [7, 93.6, 3.3, 10.8, 3.1, 0x42657c], [16.9, 99.9, 10.8, 3.2, 0, 0x597573],
    [19, 106.1, 10, 3.1, 0, blue], [19.4, 109.8, 10, 3, 0, rust],
    [17.6, 110, 9.5, 3, 3.1, blue], [29, 100.1, 3.2, 10.2, 0, 0x916948],
    [99.2, 16.5, 3.1, 10.6, 0, rust], [110.4, 12.3, 9.5, 3.2, 0, blue],
    [9.4, 46.1, 9.4, 3.4, 0, 0x607879], [9.4, 50.4, 9.4, 3.4, 0, 0x986348],
    [112, 77.1, 3.3, 10.8, 0, blue], [116, 77.1, 3.3, 10.8, 0, rust],
    [35, 11.8, 10, 3, 0, blue], [35, 15.6, 10, 3, 0, 0x617066],
  ]) container(x, z, w, d, y, color);

  // Office block with an open top and a glazed upper facade.
  for (const x of [23, 33]) {
    wall(x, 40.3, x, 68.9, 7.8);
    for (let z = 41; z < 68; z += 3.2) {
      for (const y of [2, 5.5]) {
        box(x, z + 1.3, 0.54, 2.5, y, 1.66, 0x253e4b);
        box(x, z + 1.3, 0.59, 2.59, y, 0.14, 0xc6c6ae);
        box(x, z + 1.3, 0.61, 0.1, y, 1.65, 0x758c90);
      }
    }
  }
  for (const z of [40.3, 47, 55, 63, 69]) wall(23, z, 33, z, 5.6);
  box(34.55, 54.6, 3, 29, 3.52, 0.35, steel);
  railing(36, 40, 36, 69, 3.85);
  for (const z of [41, 48, 55, 62, 68]) box(35.75, z, 0.4, 0.5, 0, 3.6, 0x444f52);
  // Overhead pipes, service bridges and railings.
  for (const x of [46, 69, 85]) {
    for (const z of [41, 54, 69, 82, 94]) {
      box(x, z, 1.15, 1.35, 0, 0.7, 0x394651);
      box(x, z, 0.56, 0.62, 0.7, 6, steel);
      box(x, z, 1.94, 0.65, 6.7, 0.28, 0x46545d);
    }
    pipe(x - 0.44, 41, x - 0.44, 94, 7.37, 0.39, 0xb5673b);
    pipe(x + 0.45, 41, x + 0.45, 94, 7.21, 0.23, 0x849ea1);
  }
  for (const z of [34, 90]) {
    for (let x = 26; x < 95; x += 13.5) {
      box(x, z, 0.63, 0.63, 0, 6.2, 0x54636b);
      box(x, z, 0.83, 2.75, 6.18, 0.38, steel);
    }
    pipe(26, z, 94, z, 7.13, 0.55, 0x798f90);
    pipe(26, z + 1, 94, z + 1, 6.99, 0.33, rust);
  }
  for (const [x, z, w, d] of [[80, 19, 6, 6], [102, 47, 5.5, 8], [18, 59, 5.4, 9], [40, 81, 5, 6]]) {
    box(x, z, w, d, 0, 2.8, 0x586a70);
    box(x, z, w + 0.3, d + 0.3, 2.8, 0.22, 0x9daba7);
    tube(x, z, 1.86, 3.02, 0.2, 0x25353d);
    for (let i = 0; i < 5; i++) box(x, z, 3.4, 0.22, 3.22, 0.08, 0x657a7b, i * Math.PI / 5);
    tube(x, z, 0.53, 3.3, 0.18, 0x9da19a);
  }
  // The medical tent has a canvas canopy and a cross visible from above.
  box(95.2, 81.3, 8, 10, 0, 3.25, 0x758266);
  for (let i = 0; i < 8; i++) {
    box(91.7 + i, 81.3, 1.04, 10.4, 3.24, 1.6 - Math.abs(i - 3.5) * 0.36, 0x97a283);
  }
  box(95.2, 81.3, 3.8, 3.8, 4.7, 0.1, 0xd9d6c2);
  box(95.2, 81.3, 3, 1, 4.81, 0.05, 0xb53c33);
  box(95.2, 81.3, 1, 3, 4.81, 0.05, 0xb53c33);
}
