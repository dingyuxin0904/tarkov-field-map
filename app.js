import { containsPosition, floorAt, floors, height, landmarks, project, readCapture, unproject, width } from "./map.js";

const get = (id) => document.getElementById(id);
const chart = get("chart");
const review = get("review");
const captureInput = get("filename");
const ns = "http://www.w3.org/2000/svg";
const pinKey = "tarkov-field-map.factory.pins.v1";
const sample = "2026-01-12[14-28]_21.00, 1.50, 39.00_0, 0, 0, 1_15.00 (0).png";
const defaultCamera = () => ({ u: width / 2, v: height / 2, zoom: 1 });
let camera = defaultCamera();
let selectedFloor = 1;
let capture = null;
let focusName = "";
let placingPin = false;
let drag = null;
let pins = [];
let artwork = null;

function svgNode(tag, attrs) {
  const node = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

function loadPins() {
  try {
    const saved = JSON.parse(localStorage.getItem(pinKey) || "[]");
    if (Array.isArray(saved)) pins = saved.filter((p) => p && Number.isFinite(p.x) &&
      Number.isFinite(p.z) && containsPosition(p) && Number.isInteger(p.floor) && floors[p.floor]);
  } catch { /* Storage can be unavailable in private browsing. */ }
}

function savePins() {
  try {
    localStorage.setItem(pinKey, JSON.stringify(pins));
  } catch {
    get("map-status").textContent = "Pins will last for this session only.";
  }
}

function setCamera() {
  const ratio = chart.clientWidth / Math.max(1, chart.clientHeight);
  const viewportHeight = Math.max(height, width / Math.max(ratio, 0.01)) * 1.1 / camera.zoom;
  const viewportWidth = viewportHeight * ratio;
  camera.u = Math.max(0, Math.min(width, camera.u));
  camera.v = Math.max(0, Math.min(height, camera.v));
  chart.setAttribute("viewBox", [camera.u - viewportWidth / 2, camera.v - viewportHeight / 2, viewportWidth, viewportHeight].join(" "));
  get("zoom-in").disabled = camera.zoom >= 7;
  get("zoom-out").disabled = camera.zoom <= 0.75;
}

function zoomBy(factor, at = camera) {
  const zoom = Math.min(7, Math.max(0.75, camera.zoom * factor));
  const scale = camera.zoom / zoom;
  camera = { u: at.u + (camera.u - at.u) * scale, v: at.v + (camera.v - at.v) * scale, zoom };
  setCamera();
}

function atPointer(event) {
  const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(chart.getScreenCTM().inverse());
  return { u: p.x, v: p.y };
}

function focusPoint(position) {
  camera = { ...project(position), zoom: Math.max(camera.zoom, 1.75) };
  setCamera();
}

function setPinMode(value) {
  placingPin = value;
  get("pin-mode").setAttribute("aria-pressed", String(value));
  chart.classList.toggle("placing", value);
  get("map-status").textContent = value ? "Click the plan to place a pin. Esc cancels." : "Drag to pan · Scroll to zoom";
}

function drawPins() {
  const group = get("pins");
  group.replaceChildren();
  pins.forEach((pin, index) => {
    if (pin.floor !== selectedFloor) return;
    const { u, v } = project(pin);
    const dot = svgNode("circle", { cx: u, cy: v, r: 1.3, fill: "#ffb079", stroke: "#39251e", "stroke-width": 0.4 });
    const title = svgNode("title", {});
    title.textContent = "Pin " + (index + 1);
    dot.append(title);
    group.append(dot);
  });
  get("undo-pin").disabled = !pins.some((pin) => pin.floor === selectedFloor);
}

function drawFix() {
  const group = get("fix");
  group.replaceChildren();
  if (!capture || floorAt(capture.y) !== selectedFloor) return;
  const { u, v } = project(capture);
  group.append(
    svgNode("circle", { cx: u, cy: v, r: 3.2, fill: "#d9ff75", "fill-opacity": 0.26, stroke: "#eaff97", "stroke-width": 0.32 }),
    svgNode("circle", { cx: u, cy: v, r: 1.15, fill: "#eaff97", stroke: "#263321", "stroke-width": 0.4 })
  );
}

function selectFloor(index) {
  selectedFloor = index;
  const current = floors[index];
  get("floor-name").textContent = get("map-floor").textContent = current.name;
  chart.setAttribute("aria-label", "Factory floor plan · " + current.name);
  for (const [i, floor] of floors.entries()) {
    get("floors").children[i].setAttribute("aria-pressed", String(i === index));
    const layer = artwork?.getElementById(floor.id);
    if (!layer) continue;
    const context = i === 1 && index !== 1;
    layer.style.display = i === index || context ? "" : "none";
    layer.style.opacity = context ? "0.2" : "1";
    if (context) artwork.prepend(layer);
  }
  const visible = landmarks.filter((item) => item.floor === index);
  get("landmark-count").textContent = String(visible.length);
  get("labels").replaceChildren();
  get("landmarks").replaceChildren();
  for (const item of visible) {
    const { u, v } = project(item);
    const label = svgNode("text", { x: u, y: v - 1.8, class: "map-label", "text-anchor": "middle" });
    label.textContent = item.name;
    const dot = svgNode("circle", { cx: u, cy: v, r: focusName === item.name ? 1.2 : 0.65, class: "map-point" });
    get("labels").append(label, dot);
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.name;
    button.addEventListener("click", () => {
      focusName = item.name;
      focusPoint(item);
      selectFloor(index);
      get("map-status").textContent = item.name + " · " + current.name;
    });
    const row = document.createElement("li");
    row.append(button);
    get("landmarks").append(row);
  }
  drawPins();
  drawFix();
}

for (const [index, floor] of floors.entries()) {
  const button = document.createElement("button");
  button.textContent = floor.code;
  button.title = floor.name;
  button.setAttribute("aria-label", floor.name);
  button.addEventListener("click", () => { setPinMode(false); selectFloor(index); });
  get("floors").append(button);
}

get("zoom-in").onclick = () => zoomBy(1.35);
get("zoom-out").onclick = () => zoomBy(1 / 1.35);
get("fit").onclick = () => { camera = defaultCamera(); setCamera(); };
chart.addEventListener("wheel", (event) => {
  event.preventDefault();
  zoomBy(event.deltaY < 0 ? 1.15 : 1 / 1.15, atPointer(event));
}, { passive: false });
chart.addEventListener("keydown", (event) => {
  const move = 8 / camera.zoom;
  switch (event.key) {
    case "ArrowLeft": camera.u -= move; break;
    case "ArrowRight": camera.u += move; break;
    case "ArrowUp": camera.v -= move; break;
    case "ArrowDown": camera.v += move; break;
    case "+": case "=": zoomBy(1.35); break;
    case "-": zoomBy(1 / 1.35); break;
    case "Home": camera = defaultCamera(); break;
    case "Enter": if (placingPin) addPin(camera); break;
    default: return;
  }
  event.preventDefault();
  setCamera();
});
chart.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !event.isPrimary) return;
  chart.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: { ...camera }, scale: chart.getScreenCTM().a };
});
chart.addEventListener("pointermove", (event) => {
  if (drag?.id !== event.pointerId || placingPin) return;
  camera.u = drag.start.u - (event.clientX - drag.x) / drag.scale;
  camera.v = drag.start.v - (event.clientY - drag.y) / drag.scale;
  setCamera();
});
chart.addEventListener("pointerup", (event) => {
  if (drag?.id !== event.pointerId) return;
  if (placingPin && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) addPin(atPointer(event));
  drag = null;
});
chart.addEventListener("lostpointercapture", () => { drag = null; });

function addPin(point) {
  const position = unproject(point);
  if (!containsPosition(position)) {
    get("map-status").textContent = "Choose a point within the Factory plan.";
    return;
  }
  pins.push({ ...position, floor: selectedFloor });
  setPinMode(false);
  drawPins();
  savePins();
}
get("pin-mode").onclick = () => { setPinMode(!placingPin); chart.focus(); };
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && placingPin) setPinMode(false); });
get("undo-pin").onclick = () => {
  const index = pins.findLastIndex((p) => p.floor === selectedFloor);
  if (index >= 0) pins.splice(index, 1);
  drawPins();
  savePins();
};

get("review-button").onclick = () => {
  get("error").textContent = "";
  review.showModal();
  captureInput.focus();
};
get("close").onclick = () => review.close();
get("sample").onclick = () => { captureInput.value = sample; get("error").textContent = ""; };
get("file").onchange = (event) => {
  if (event.target.files.length) captureInput.value = event.target.files[0].name;
  get("error").textContent = "";
  event.target.value = "";
};
get("capture-form").onsubmit = (event) => {
  event.preventDefault();
  try {
    const candidate = readCapture(captureInput.value);
    if (!containsPosition(candidate)) throw new Error("These coordinates fall outside the Factory map.");
    capture = candidate;
    get("capture-time").textContent = (captureInput.value.trim() === sample ? "Sample · " : "") + capture.date + " · " + capture.time;
    for (const axis of ["x", "y", "z"]) get("coord-" + axis).textContent = capture[axis].toFixed(2);
    get("locate").disabled = false;
    get("locate").click();
    review.close();
  } catch (error) {
    get("error").textContent = error.message;
  }
};
get("locate").onclick = () => {
  if (!capture) return;
  setPinMode(false);
  selectFloor(floorAt(capture.y));
  focusPoint(capture);
  get("map-status").textContent = "Capture at " + capture.time + " · " + floors[selectedFloor].name;
};

loadPins();
selectFloor(1);
new ResizeObserver(setCamera).observe(chart);
try {
  const response = await fetch("./factory.svg");
  if (!response.ok) throw new Error("Map unavailable");
  const documentSvg = new DOMParser().parseFromString(await response.text(), "image/svg+xml");
  if (documentSvg.documentElement.localName !== "svg") throw new Error("Invalid map artwork");
  artwork = document.importNode(documentSvg.documentElement, true);
  artwork.setAttribute("width", width);
  artwork.setAttribute("height", height);
  artwork.setAttribute("preserveAspectRatio", "none");
  get("art").append(artwork);
  selectFloor(selectedFloor);
  setPinMode(false);
} catch {
  get("map-status").textContent = "Floor plan could not load. Reload to try again.";
}
