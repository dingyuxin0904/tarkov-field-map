import { CanvasTexture, SRGBColorSpace } from "three";

export function concrete(floor, contours, contacts, planWidth, planHeight) {
  const canvas = document.createElement("canvas");
  const size = floor === 1 ? 2048 : 1024;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  let seed = 47;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pixels = ctx.createImageData(size, size);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const gray = 136 + (random() - 0.5) * 36;
    pixels.data[i] = gray + 1;
    pixels.data[i + 1] = gray;
    pixels.data[i + 2] = gray - 3;
    pixels.data[i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  ctx.scale(size / planWidth, size / planHeight);
  for (let x = 0; x < 132; x += 4.5) {
    for (let z = 0; z < 142; z += 4.5) {
      ctx.fillStyle = "rgba(43,47,49," + random() * 0.19 + ")";
      ctx.fillRect(x, z, 4.5, 4.5);
      ctx.strokeStyle = "rgba(32,36,38,.4)";
      ctx.lineWidth = 0.07;
      ctx.strokeRect(x, z, 4.5, 4.5);
      if (random() < 0.25) {
        ctx.lineWidth = 0.062;
        let a = x, b = z + random() * 4;
        ctx.beginPath();
        ctx.moveTo(a, b);
        for (let j = 0; j < 12; j++) {
          a += random() * 0.4;
          b += random() * 0.5 - 0.32;
          ctx.lineTo(a, b);
        }
        ctx.stroke();
      }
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
  if (floor >= 2) {
    // Steel mesh between the support rails, with a solid office floor.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, planWidth, planHeight);
    ctx.rect(20, 40, 13, 30);
    ctx.clip("evenodd");
    ctx.fillStyle = "#273e48a3";
    for (let x = 0; x < planWidth; x += 0.32) ctx.fillRect(x, 0, 0.14, planHeight);
    ctx.fillStyle = "#dbd3b955";
    for (let z = 0; z < planHeight; z += 0.76) ctx.fillRect(0, z, planWidth, 0.16);
    ctx.restore();
  }
  if (floor === 0) {
    // Drain channels are clipped to the tunnel slab by its existing geometry.
    for (const z of [24, 48, 72, 96, 120]) {
      ctx.fillStyle = "#252b29";
      ctx.fillRect(0, z, planWidth, 0.6);
      ctx.fillStyle = "#8b897d";
      for (let x = 0; x < planWidth; x += 0.43) ctx.fillRect(x, z + 0.05, 0.18, 0.5);
    }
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
    // Broken pairs of dark wheel marks stop the long lanes looking freshly painted.
    ctx.save();
    for (const x of [38.8, 71.7, 82.4, 104.5]) {
      for (const offset of [-0.83, 0.83]) {
        for (let n = 0; n < 42; n++) {
          ctx.fillStyle = "rgba(26,29,28," + random() * 0.086 + ")";
          ctx.fillRect(x + offset + random() * 0.22, 12 + random() * 76, 0.32, 1 + random() * 6);
        }
      }
    }
    ctx.restore();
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
  for (let i = 0; i < 190; i++) {
    const x = random() * planWidth, z = random() * planHeight;
    ctx.fillStyle = i % 4 ? "#25231a47" : "#66381e45";
    for (let j = 0; j < 18; j++) {
      ctx.beginPath();
      ctx.ellipse(x + random() * 1.8, z + random() * 0.8, random() ** 3 * 0.39, random() * 0.21, 0, 0, 2 * Math.PI);
      ctx.fill();
    }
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
  // Include the actual equipment footprints, including rotated pallets and trucks.
  ctx.beginPath();
  for (const { x, z, radius, w, d, yaw } of contacts) {
    if (radius) {
      ctx.moveTo(x + radius, z);
      ctx.arc(x, z, radius, 0, Math.PI * 2);
    } else {
      ctx.save();
      ctx.translate(x, z);
      ctx.rotate(-yaw);
      ctx.rect(-w / 2, -d / 2, w, d);
      ctx.restore();
    }
  }
  for (const [width, color] of [[2.4, "#1818141d"], [1.35, "#0d161d34"], [0.71, "#08121a4b"], [0.36, "#090e12ab"]]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
