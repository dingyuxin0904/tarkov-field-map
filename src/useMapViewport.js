import { computed, onMounted, onUnmounted, ref, shallowRef } from "vue";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function screenPoint(view, point) {
  return {
    x: view.w / 2 + (point.u - view.u) * view.scale,
    y: view.h / 2 + (point.v - view.v) * view.scale,
  };
}

export function planePoint(view, x, y) {
  return {
    u: view.u + (x - view.w / 2) / view.scale,
    v: view.v + (y - view.h / 2) / view.scale,
  };
}

export function useMapViewport(chart, placing, addPin, map) {
  const { width, height, project, unproject } = map;
  const mapCenter = { u: width / 2, v: height / 2 };
  const maxZoom = Math.max(width, height) > 380 ? 64 : 12;
  const size = shallowRef({ w: 1, h: 1 });
  const zoom = ref(1);
  const center = shallowRef(mapCenter);
  const pointers = new Map();
  let anchor;
  let observer;
  let lastFrame;

  const view = computed(() => {
    const { w, h } = size.value;
    const compact = (chart.value?.ownerDocument.defaultView || window).matchMedia("(max-width: 760px)").matches;
    // Leave room for the floor rail even when the open sidebar narrows the chart.
    const availableWidth = w - (compact ? 36 : 120);
    const availableHeight = h - (w < 600 ? 120 : 96);
    const scale = Math.max(0.1, Math.min(availableWidth / (width * 1.06), availableHeight / (height * 1.04))) * zoom.value;
    return { ...center.value, w, h, scale, compact };
  });

  function setCenter(u, v) {
    center.value = { u: clamp(u, -5, width + 5), v: clamp(v, -5, height + 5) };
  }

  function fit() {
    zoom.value = 1;
    center.value = mapCenter;
    lastFrame = undefined;
  }

  function frameLevel(frame) {
    // Keep a manual pan or zoom when moving between floors in the same building.
    const atFit = zoom.value === 1 && center.value === mapCenter;
    if (!atFit && (lastFrame?.center !== center.value || lastFrame?.zoom !== zoom.value)) return;
    fit();
    if (!frame) return;
    const [x, z, w, h] = frame;
    const { scale, compact } = view.value;
    const available = size.value;
    const target = Math.min((available.w - (compact ? 50 : 125)) / w, (available.h - 120) / h);
    zoom.value = clamp(target / scale, 1, maxZoom);
    center.value = project({ x, z });
    lastFrame = { center: center.value, zoom: zoom.value };
  }

  function focusPoint(point) {
    const { u, v } = project(point);
    if (point.kind === "passage") {
      const { w, h, scale } = view.value;
      const target = Math.min((w - 64) / 60, (h - 150) / 62);
      zoom.value = clamp(target * zoom.value / scale, 1, maxZoom);
    } else zoom.value = Math.max(zoom.value, Math.min(8, Math.max(1.75, width / 155)));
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
    if (event.button !== 0 || pointers.size >= 2) return;
    chart.value.setPointerCapture(event.pointerId);
    const point = local(event);
    pointers.set(event.pointerId, point);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      anchor = { distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
    } else {
      anchor = { ...point, view: view.value };
    }
  }

  function move(event) {
    if (!pointers.has(event.pointerId)) return;
    const point = local(event);
    pointers.set(event.pointerId, point);
    if (pointers.size === 2 && anchor.distance) {
      const [a, b] = [...pointers.values()];
      const distance = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      zoomBy(distance / anchor.distance, (a.x + b.x) / 2, (a.y + b.y) / 2);
      anchor = { distance };
      return;
    }
    if (pointers.size !== 1 || !anchor.view) return;
    const { x, y, view: origin } = anchor;
    const target = planePoint(origin, origin.w / 2 + x - point.x, origin.h / 2 + y - point.y);
    setCenter(target.u, target.v);
  }

  function end(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (placing.value && event.type === "pointerup" && anchor.view) {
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

  return { view, maxZoom, zoom, fit, frameLevel, focusPoint, zoomBy, wheel, start, move, end, keydown };
}
