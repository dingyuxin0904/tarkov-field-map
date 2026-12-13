import { computed, onMounted, onUnmounted, ref, shallowRef } from "vue";
import { height, project, unproject, width } from "../map.js";

export const maxZoom = 12;
const portrait = (w, h) => w < 600 && h > w * 1.3;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function screenPoint(view, point, elevation = 0) {
  const dx = point.u - view.u, dz = point.v - view.v;
  return {
    x: view.w / 2 + view.scale * (dx * Math.cos(view.yaw) - dz * Math.sin(view.yaw)),
    y: view.h / 2 + view.scale * ((dx * Math.sin(view.yaw) + dz * Math.cos(view.yaw)) * Math.sin(view.pitch)
      - elevation * Math.cos(view.pitch)),
  };
}

export function planePoint(view, x, y) {
  const dx = (x - view.w / 2) / view.scale;
  const dz = (y - view.h / 2) / (view.scale * Math.sin(view.pitch));
  return {
    u: view.u + dx * Math.cos(view.yaw) + dz * Math.sin(view.yaw),
    v: view.v - dx * Math.sin(view.yaw) + dz * Math.cos(view.yaw),
  };
}

export function useMapViewport(chart, floor, placing, addPin) {
  const size = shallowRef({ w: 1, h: 1 });
  const mode = ref("3d");
  const zoom = ref(1);
  const center = ref({ u: 62, v: 65 });
  const angle = ref(null);
  const tilt = ref(null);
  const pointers = new Map();
  let anchor;
  let observer;

  const view = computed(() => {
    const { w, h } = size.value;
    const three = mode.value === "3d";
    const tall = portrait(w, h);
    const yaw = three ? angle.value ?? (tall ? -1.06 : 0.54) : 0;
    const pitch = three ? tilt.value ?? (tall ? 1.08 : 0.73) : Math.PI / 2;
    const availableWidth = w - (w < 600 ? 36 : 92);
    const scale = Math.max(0.1, Math.min(availableWidth / (three ? (tall ? 144 : 182) : 140),
      (h - (w < 600 ? 120 : 96)) / (three ? (tall ? 173 : 121) : 148))) * zoom.value;
    return { ...center.value, w, h, scale, yaw, pitch, floor: floor.value };
  });

  function setCenter(u, v) {
    center.value = { u: clamp(u, -5, width + 5), v: clamp(v, -5, height + 5) };
  }

  function fit() {
    zoom.value = 1;
    angle.value = null;
    tilt.value = null;
    center.value = mode.value === "3d" ? { u: 62, v: 65 } : { u: width / 2, v: height / 2 };
  }

  function focusPoint(point) {
    const { u, v } = project(point);
    zoom.value = Math.max(zoom.value, 1.75);
    setCenter(u, v);
  }

  function zoomBy(factor, x = view.value.w / 2, y = view.value.h / 2) {
    const before = planePoint(view.value, x, y);
    zoom.value = clamp(zoom.value * factor, 0.55, maxZoom);
    const after = planePoint(view.value, x, y);
    setCenter(center.value.u + before.u - after.u, center.value.v + before.v - after.v);
  }

  function local(event) {
    const rect = chart.value.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function wheel(event) {
    const { x, y } = local(event);
    zoomBy(event.deltaY < 0 ? 1.16 : 1 / 1.16, x, y);
  }

  function start(event) {
    if (event.button !== 0 && event.button !== 2) return;
    chart.value.setPointerCapture(event.pointerId);
    const point = local(event);
    pointers.set(event.pointerId, point);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      anchor = { distance: Math.hypot(a.x - b.x, a.y - b.y), rotation: Math.atan2(b.y - a.y, b.x - a.x) };
    } else {
      anchor = { ...point, view: view.value, rotate: event.button === 2 || event.shiftKey };
    }
  }

  function move(event) {
    if (!pointers.has(event.pointerId)) return;
    const point = local(event);
    pointers.set(event.pointerId, point);
    if (pointers.size === 2 && anchor.distance) {
      const [a, b] = [...pointers.values()];
      const distance = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      const rotation = Math.atan2(b.y - a.y, b.x - a.x);
      if (mode.value === "3d") angle.value = view.value.yaw + rotation - anchor.rotation;
      zoomBy(distance / anchor.distance, (a.x + b.x) / 2, (a.y + b.y) / 2);
      anchor = { distance, rotation };
      return;
    }
    if (pointers.size !== 1 || !anchor.view) return;
    const { x, y, view: origin, rotate } = anchor;
    if (rotate && mode.value === "3d") {
      angle.value = origin.yaw + (point.x - x) * 0.007;
      tilt.value = clamp(origin.pitch + (point.y - y) * 0.006, 0.36, 1.48);
    } else {
      const target = planePoint(origin, origin.w / 2 + x - point.x, origin.h / 2 + y - point.y);
      setCenter(target.u, target.v);
    }
  }

  function end(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (placing.value && event.type === "pointerup" && !anchor.rotate && anchor.view) {
      const { x, y } = local(event);
      if (Math.hypot(x - anchor.x, y - anchor.y) < 6) addPin(unproject(planePoint(view.value, x, y)));
    }
    anchor = {};
  }

  function keydown(event) {
    const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (Object.hasOwn(keys, event.key)) {
      const [x, y] = keys[event.key];
      const target = planePoint(view.value, view.value.w / 2 + x * 36, view.value.h / 2 + y * 36);
      setCenter(target.u, target.v);
    } else if (event.key === "+" || event.key === "=") zoomBy(1.35);
    else if (event.key === "-") zoomBy(1 / 1.35);
    else if (event.key === "Home") fit();
    else if (event.key === "Enter" && placing.value) addPin(unproject(center.value));
    else return;
    event.preventDefault();
  }

  onMounted(() => {
    function measure() {
      size.value = { w: chart.value.clientWidth, h: chart.value.clientHeight };
    }
    measure();
    observer = new ResizeObserver(measure);
    observer.observe(chart.value);
  });
  onUnmounted(() => observer.disconnect());

  return { view, mode, zoom, fit, focusPoint, zoomBy, wheel, start, move, end, keydown, angle };
}
