import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

// GitHub Pages:
// Repositório: gestao-senac-al
// URL final: https://iallyschinke.github.io/gestao-senac-al/
export default defineConfig(() => {
  return {
    base: "/gestao-senac-al/",
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== "true",
      watch: process.env.DISABLE_HMR === "true" ? null : {},
    },
  };
});
