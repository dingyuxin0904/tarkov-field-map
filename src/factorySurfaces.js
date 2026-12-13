import { CanvasTexture, SRGBColorSpace } from "three";

// All floors share one generated color atlas. Keep the UVs a few pixels inside
// each plate so its neighbors do not bleed through at the inspection scale.
const size = 2048;

function tile(x, y, w, h, pad = 5) {
  return { x, y, w, h, u: (x + pad) / size, v: 1 - (y + h - pad) / size,
    du: (w - 2 * pad) / size, dv: (h - 2 * pad) / size };
}

export const surfaces = {
  tanks: Array.from({ length: 10 }, (_, i) => tile(i % 2 * 1024, Math.floor(i / 2) * 288, 1024, 288)),
  wall: tile(0, 1440, 768, 304),
  cargo: tile(768, 1440, 768, 304),
  metal: tile(1536, 1440, 512, 304),
  roof: tile(0, 1744, 384, 304),
  vent: tile(384, 1744, 384, 304),
  stripe: tile(768, 1744, 512, 152),
  plate: tile(768, 1896, 512, 152),
  tread: tile(1280, 1744, 512, 304),
  cross: tile(1792, 1744, 256, 256),
  plain: tile(1792, 2000, 256, 48, 14),
};

function generator(seed) {
  return () => {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  };
}

function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function rivet(ctx, x, y) {
  rect(ctx, "#1c1a18bb", x - 2, y - 2, 4, 5);
  rect(ctx, "#ede0ba", x - 1, y - 2, 2, 2);
}

// Streaks originate at joints. Short, broken edges appear where paint has flaked off.
function corrosion(ctx, random, width, y, count, depth) {
  for (let i = 0; i < count; i++) {
    const x = random() * width, length = random() ** 3 * depth;
    const stain = ctx.createLinearGradient(0, y, 0, y + length + 2);
    stain.addColorStop(0, "#793816a6");
    stain.addColorStop(1, "#81491e00");
    rect(ctx, stain, x, y, 1 + random() * 10, length);
    rect(ctx, "#512d1b8a", x, y - random() * 3, 1 + random() * 7, 1 + random() * 5);
  }
}

function tank(ctx, random, index) {
  const boiler = index >= 6, blue = index % 2;
  const paint = boiler ? "#918b7c" : blue ? "#618888" : "#c1bba4";
  const ink = blue || boiler ? "#f6eacb" : "#25383b";
  rect(ctx, paint, 0, 0, 1024, 288);
  rect(ctx, "#334647", 0, 225, 1024, 63);
  rect(ctx, boiler ? "#593529" : "#9f4d2e", 0, 8, 1024, 29);
  rect(ctx, "#e1bd72", 0, 39, 1024, 3);
  rect(ctx, "#bf853e", 0, 217, 1024, 4);
  for (let row = 0; row < 3; row++) {
    const y = row * 90;
    for (let x = row % 2 ? -64 : 0; x < 1024; x += 128) {
      rect(ctx, "rgba(38,27,20," + random() * 0.13 + ")", x, y, 128, 90);
      rect(ctx, "#23252673", x, y, 1.6, 90);
      rect(ctx, "#fffbd257", x + 2, y, 1, 90);
      for (let a = 7; a < 90; a += 16) rivet(ctx, x + 5, y + a);
    }
    rect(ctx, "#211f1bdd", 0, y, 1024, 2);
    rect(ctx, "#fff1cba6", 0, y + 2, 1024, 1);
    corrosion(ctx, random, 1024, y + 3, 85, 66);
  }
  for (const x of [138, 650]) {
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.font = "900 76px Arial, sans-serif";
    ctx.fillText(String(index + 1).padStart(2, "0"), x, 165, 91);
    ctx.font = "bold 12px monospace";
    ctx.fillText(boiler ? "BOILER" : "SILO", x, 105);
    rect(ctx, ink, x - 44, 170, 88, 2);
    rect(ctx, "#202a29", x + 142, 109, 42, 34);
    rect(ctx, "#efad46", x + 145, 112, 36, 7);
    for (let j = 0; j < 4; j++) rect(ctx, "#d3c7ad", x + 145, 123 + j * 5, 24 + random() * 11, 2);
    for (let i = 0; i < 26; i++) rect(ctx, ink, x + 246, 51 + i * 6, i % 5 ? 8 : 16, 2);
  }
  for (let i = 0; i < 1600; i++) {
    rect(ctx, i % 3 ? "#332e2547" : "#f2dfb447", random() * 1024, random() * 288, 1 + random() * 3, random() * 3);
  }
  corrosion(ctx, random, 1024, 10, 220, 128);
  corrosion(ctx, random, 1024, 225, 90, 48);
}

function patina(ctx, random) {
  // Several frequencies of the same noise field give broad discoloration,
  // uneven patches and fine grit. Baking once keeps the fragment shader simple.
  const noise = document.createElement("canvas");
  noise.width = noise.height = 512;
  const source = noise.getContext("2d");
  const image = source.createImageData(512, 512);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = random() * 255;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  source.putImageData(image, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  for (const [span, opacity] of [[32, 0.38], [112, 0.29], [409, 0.26], [512, 0.14]]) {
    ctx.globalAlpha = opacity;
    const step = span === 512 ? 512 : size;
    for (let x = 0; x < size; x += step) {
      for (let y = 0; y < size; y += step) ctx.drawImage(noise, 0, 0, span, span, x, y, step, step);
    }
  }
  ctx.restore();
}

export function createAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { alpha: false });
  const random = generator(5319);
  function paint({ x, y, w, h }, color, draw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    rect(ctx, color, 0, 0, w, h);
    draw(w, h);
    ctx.restore();
  }
  surfaces.tanks.forEach((plate, i) => paint(plate, "#aaa", () => tank(ctx, random, i)));
  paint(surfaces.wall, "#c2bfb3", (w, h) => {
    rect(ctx, "#646e68", 0, 174, w, h);
    rect(ctx, "#965a37", 0, 165, w, 6);
    for (let x = 24; x < w; x += 180) {
      rect(ctx, "#3237388a", x, 0, 3, h);
      rect(ctx, "#e7dfc7a0", x + 3, 0, 2, h);
      for (const y of [24, 147, 267]) rivet(ctx, x + 16, y);
    }
    corrosion(ctx, random, w, 6, 108, 150);
    corrosion(ctx, random, w, 168, 40, 52);
  });
  paint(surfaces.cargo, "#d3d3ca", (w, h) => {
    for (let x = 16; x < w; x += 38) {
      rect(ctx, "#767979", x, 10, 5, h - 20);
      rect(ctx, "#aeaea8", x + 5, 10, 12, h - 20);
      rect(ctx, "#fdfbf1", x + 17, 10, 4, h - 20);
    }
    corrosion(ctx, random, w, 7, 134, 102);
    corrosion(ctx, random, w, h - 20, 136, 45);
  });
  paint(surfaces.metal, "#d2d0c6", (w, h) => {
    corrosion(ctx, random, w, 5, 70, 95);
    for (let i = 0; i < 500; i++) rect(ctx, "#38231544", random() * w, random() * h, random() * 8, random() * 4);
  });
  paint(surfaces.roof, "#9d9c90", (w, h) => {
    ctx.translate(w / 2, h / 2);
    ctx.scale(w / h, 1);
    for (let i = 0; i < 16; i++) {
      ctx.rotate(Math.PI / 8);
      rect(ctx, "#2c3638", 0, 0, 2, w);
      rect(ctx, "#e2ddcd", 2, 0, 2, w);
      for (let j = 30; j < w; j += 24) rivet(ctx, 6, j);
    }
    // Oil at the hatch seal and runoff collected against the outer lip.
    const grime = ctx.createRadialGradient(0, 0, 0, 0, 0, h / 2);
    grime.addColorStop(0.33, "#291d13e3");
    grime.addColorStop(0.46, "#60341839");
    grime.addColorStop(0.68, "#21171000");
    grime.addColorStop(0.9, "#45271153");
    grime.addColorStop(1, "#171b1bce");
    rect(ctx, grime, -w / 2, -h / 2, w, h);
    for (let i = 0; i < 300; i++) {
      const a = random() * Math.PI * 2, radius = (i % 2 ? 51 : 128) + random() * 15;
      rect(ctx, "#6b301676", radius * Math.cos(a), radius * Math.sin(a), 1 + random() * 3, 2 + random() * 4);
    }
  });
  paint(surfaces.vent, "#252c30", (w, h) => {
    for (let y = 10; y < h; y += 20) {
      rect(ctx, "#86908b", 8, y, w - 16, 5);
      rect(ctx, "#465453", 8, y + 5, w - 16, 6);
    }
  });
  paint(surfaces.stripe, "#272625", (w, h) => {
    ctx.transform(1, 0, -0.62, 1, 0, 0);
    for (let x = 0; x < w + 100; x += 100) rect(ctx, "#eab149", x, 0, 49, h);
  });
  paint(surfaces.plate, "#2a3434", (w, h) => {
    rect(ctx, "#dba045", 10, 10, 18, h - 20);
    ctx.fillStyle = "#e7e4d3";
    ctx.font = "bold 73px monospace";
    ctx.fillText("FCTU  4062", 46, 87);
    for (let x = 50; x < w - 26; x += 8) rect(ctx, "#ede0ca", x, 104, random() * 7, 25);
  });
  paint(surfaces.tread, "#6c7778", (w, h) => {
    for (let x = 0; x < w; x += 14) rect(ctx, "#253032", x, 0, 8, h);
    for (let y = 0; y < h; y += 28) rect(ctx, "#9ca29a", 0, y, w, 4);
  });
  paint(surfaces.cross, "#e2dfcf", () => {
    rect(ctx, "#aa3024", 92, 24, 72, 208);
    rect(ctx, "#aa3024", 24, 92, 208, 72);
  });
  patina(ctx, random);
  rect(ctx, "#ffffff", 1792, 2000, 256, 48);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
