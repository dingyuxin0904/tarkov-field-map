<script setup>
import { onMounted, onUnmounted, ref, watch } from "vue";

const props = defineProps({ view: { type: Object, required: true }, visible: Boolean });
const emit = defineEmits(["error", "ready"]);
const canvas = ref(null);
const controller = new AbortController();
let scene;
let frame;

function render() {
  if (!scene || frame || !props.visible) return;
  frame = requestAnimationFrame(() => {
    frame = null;
    try {
      scene.draw(props.view);
      emit("ready");
    } catch (error) {
      console.error(error);
      emit("error");
    }
  });
}

watch(() => [props.view, props.visible], render);
onMounted(async () => {
  try {
    const [module, response] = await Promise.all([
      import("./factoryScene.js"),
      fetch("./factory.svg", { signal: controller.signal }),
    ]);
    if (!response.ok) throw new Error("Factory plan unavailable");
    const source = await response.text();
    if (controller.signal.aborted) return;
    scene = module.createScene(canvas.value, source);
    render();
  } catch (error) {
    if (controller.signal.aborted) return;
    console.error(error);
    emit("error");
  }
});

onUnmounted(() => {
  controller.abort();
  cancelAnimationFrame(frame);
  scene?.dispose();
});
</script>

<template>
  <canvas v-show="visible" ref="canvas" class="scene" aria-hidden="true" @webglcontextlost.prevent="emit('error')" />
</template>
