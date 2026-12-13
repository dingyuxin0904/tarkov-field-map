import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  base: "./",
  plugins: [vue()],
  build: {
    rolldownOptions: {
      output: {
        // Let the browser reuse the engine when only the scene or map data changes.
        codeSplitting: {
          groups: [
            { name: "three-core", test: /three[\\/]build[\\/]three\.core\.js/ },
            { name: "three-renderer", test: /three[\\/]build[\\/]three\.module\.js/ },
          ],
        },
      },
    },
  },
  server: { host: "127.0.0.1" },
});
