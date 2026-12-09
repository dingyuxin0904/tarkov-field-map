import { onMounted, onUnmounted, ref } from "vue";
import { height, project, width } from "../map.js";

const initialCamera = () => ({ u: width / 2, v: height / 2, zoom: 1 });

export function useMapViewport(chart, placingPin, placePin) {
  const zoom = ref(1);
  let camera = initialCamera();
  let drag = null;
  let resizeObserver;

  function paint() {
    const element = chart.value;
    if (!element) return;
    const ratio = element.clientWidth / Math.max(1, element.clientHeight);
    const viewportHeight = Math.max(height, width / Math.max(ratio, 0.01)) * 1.1 / camera.zoom;
    const viewportWidth = viewportHeight * ratio;
    camera.u = Math.max(0, Math.min(width, camera.u));
    camera.v = Math.max(0, Math.min(height, camera.v));
    element.setAttribute("viewBox", [
      camera.u - viewportWidth / 2, camera.v - viewportHeight / 2, viewportWidth, viewportHeight,
    ].join(" "));
    zoom.value = camera.zoom;
  }

  function zoomBy(factor, at = camera) {
    const nextZoom = Math.min(7, Math.max(0.75, camera.zoom * factor));
    const scale = camera.zoom / nextZoom;
    camera = { u: at.u + (camera.u - at.u) * scale, v: at.v + (camera.v - at.v) * scale, zoom: nextZoom };
    paint();
  }

  function fit() {
    camera = initialCamera();
    paint();
  }

  function focusPoint(position) {
    camera = { ...project(position), zoom: Math.max(camera.zoom, 1.75) };
    paint();
  }

  function atPointer(event) {
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(chart.value.getScreenCTM().inverse());
    return { u: point.x, v: point.y };
  }

  function onWheel(event) {
    zoomBy(event.deltaY < 0 ? 1.15 : 1 / 1.15, atPointer(event));
  }

  function onKeydown(event) {
    const step = 8 / camera.zoom;
    switch (event.key) {
      case "ArrowLeft": camera.u -= step; break;
      case "ArrowRight": camera.u += step; break;
      case "ArrowUp": camera.v -= step; break;
      case "ArrowDown": camera.v += step; break;
      case "+": case "=": event.preventDefault(); zoomBy(1.35); return;
      case "-": event.preventDefault(); zoomBy(1 / 1.35); return;
      case "Home": event.preventDefault(); fit(); return;
      case "Enter":
        event.preventDefault();
        if (placingPin.value) placePin(camera);
        return;
      default: return;
    }
    event.preventDefault();
    paint();
  }

  function onPointerDown(event) {
    if (event.button !== 0 || !event.isPrimary) return;
    chart.value.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: { ...camera }, scale: chart.value.getScreenCTM().a };
  }

  function onPointerMove(event) {
    if (drag?.id !== event.pointerId || placingPin.value) return;
    camera.u = drag.start.u - (event.clientX - drag.x) / drag.scale;
    camera.v = drag.start.v - (event.clientY - drag.y) / drag.scale;
    paint();
  }

  function onPointerUp(event) {
    if (drag?.id !== event.pointerId) return;
    if (placingPin.value && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) placePin(atPointer(event));
    drag = null;
  }

  function onLostPointerCapture() {
    drag = null;
  }

  onMounted(() => {
    paint();
    resizeObserver = new ResizeObserver(paint);
    resizeObserver.observe(chart.value);
  });
  onUnmounted(() => resizeObserver.disconnect());

  return { zoom, zoomBy, fit, focusPoint, onWheel, onKeydown, onPointerDown, onPointerMove, onPointerUp, onLostPointerCapture };
}
