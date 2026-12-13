<script setup>
import { onBeforeUnmount, shallowRef } from "vue";
import { PictureInPicture2, X } from "@lucide/vue";
import ReferencePlan from "./ReferencePlan.vue";
import { t } from "./language.js";

defineProps({ initialFloor: Number, initialFaction: String, capture: Object, notice: String, watching: Boolean });
const emit = defineEmits(["notice", "shortcut"]);
const target = shallowRef(null);
let disposed = false;
let opening = false;

async function toggle() {
  if (target.value) return target.value.close();
  if (opening) return;
  if (!window.documentPictureInPicture?.requestWindow) {
    emit("notice", "Use a recent Edge or Chrome desktop browser for the floating map.");
    return;
  }
  opening = true;
  let pip;
  try {
    pip = await window.documentPictureInPicture.requestWindow({ width: 500, height: 510 });
    if (disposed) return pip.close();
    const doc = pip.document;
    doc.documentElement.lang = document.documentElement.lang;
    doc.title = t("Reference map");
    for (const style of document.querySelectorAll('link[rel="stylesheet"], style')) {
      if (style.closest("svg")) continue;
      const copy = style.cloneNode(true);
      if (style.href) copy.href = style.href;
      doc.head.append(copy);
    }
    const onKey = event => emit("shortcut", event);
    doc.addEventListener("keydown", onKey);
    pip.addEventListener("pagehide", () => {
      doc.removeEventListener("keydown", onKey);
      if (target.value === pip) target.value = null;
    }, { once: true });
    target.value = pip;
  } catch {
    pip?.close();
    emit("notice", "Could not open the floating map. Try a separate desktop tab.");
  } finally {
    opening = false;
  }
}

onBeforeUnmount(() => {
  disposed = true;
  target.value?.close();
});
</script>

<template>
  <button class="reference-toggle" :title="t(target ? 'Close floating map' : 'Floating map')"
    :aria-label="t(target ? 'Close floating map' : 'Floating map')" :aria-pressed="!!target" @click="toggle">
    <X v-if="target" :size="17" /><PictureInPicture2 v-else :size="18" />
    <span>{{ t(target ? "Close floating map" : "Floating map") }}</span>
  </button>
  <Teleport v-if="target" :to="target.document.body">
    <ReferencePlan :initial-floor="initialFloor" :initial-faction="initialFaction" :capture="capture" :notice="notice" :watching="watching" />
  </Teleport>
</template>
