<script setup>
import { ref } from "vue";
import { containsPosition, readCapture } from "../map.js";
import { t } from "./language.js";

const emit = defineEmits(["capture"]);
const sample = "2026-01-12[14-28]_21.00, 1.50, 39.00_0, 0, 0, 1_15.00 (0).png";
const dialog = ref(null);
const input = ref(null);
const filename = ref("");
const error = ref("");

function open() {
  error.value = "";
  dialog.value.showModal();
  input.value.focus();
}

function setFilename(value) {
  filename.value = value;
  error.value = "";
}

function chooseFile(event) {
  const file = event.target.files[0];
  if (file) setFilename(file.name);
  event.target.value = "";
}

function submit() {
  try {
    const capture = readCapture(filename.value);
    if (!containsPosition(capture)) throw new Error("These coordinates fall outside the Factory map.");
    emit("capture", { ...capture, sample: filename.value.trim() === sample });
    dialog.value.close();
  } catch (cause) {
    error.value = cause.message;
  }
}

defineExpose({ open });
</script>

<template>
  <dialog id="review" ref="dialog" aria-labelledby="review-title">
    <form id="capture-form" @submit.prevent="submit">
      <div class="dialog-title">
        <h2 id="review-title">{{ t("Review a capture") }}</h2>
        <button id="close" type="button" :aria-label="t('Close dialog')" @click="dialog.close()">×</button>
      </div>
      <p>{{ t("Choose a saved Factory screenshot after a raid, or paste its filename. Only the filename is used, on this device.") }}</p>
      <label for="filename">{{ t("Screenshot filename") }}</label>
      <input id="filename" ref="input" v-model="filename" type="text" placeholder="YYYY-MM-DD[HH-MM]_…" autocomplete="off" spellcheck="false">
      <div class="input-actions">
        <label for="file" class="file-label">{{ t("Choose PNG…") }}</label>
        <input id="file" type="file" accept=".png,image/png" @change="chooseFile">
        <button id="sample" type="button" class="link-button" @click="setFilename(sample)">{{ t("Use sample") }}</button>
      </div>
      <p id="error" role="alert">{{ t(error) }}</p>
      <button type="submit" class="accent">{{ t("Show on Factory map") }}</button>
    </form>
  </dialog>
</template>
