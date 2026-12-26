import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import sizes from "./scripts/launch-sizes.json" with { type: "json" };
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "rolla-apple-launch",
      transformIndexHtml() {
        return sizes.flatMap(([w, h, ratio]) =>
          ["portrait", "landscape"].map((orientation) => {
            const width = Number(w) * Number(ratio),
              height = Number(h) * Number(ratio);
            const size =
              orientation === "portrait"
                ? width + "x" + height
                : height + "x" + width;
            return {
              tag: "link",
              injectTo: "head" as const,
              attrs: {
                rel: "apple-touch-startup-image",
                href: "/pwa/launch-" + size + ".png",
                media:
                  "(device-width: " +
                  w +
                  "px) and (device-height: " +
                  h +
                  "px) and (-webkit-device-pixel-ratio: " +
                  ratio +
                  ") and (orientation: " +
                  orientation +
                  ")",
              },
            };
          }),
        );
      },
    },
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src/platform",
      filename: "sw.ts",
      injectRegister: false,
      // Serve public/manifest.webmanifest directly so it passes the same
      // integrity transform as the shell, without a second plugin-generated entry.
      manifest: false,
      injectManifest: {
        globPatterns: [
          "index.html",
          "manifest.webmanifest",
          "pwa/*.png",
          "assets/**/*.{js,css,png}",
        ],
        manifestTransforms: [
          async (entries) => ({
            manifest: await Promise.all(
              entries.map(async (entry) => {
                // A stale CDN response or an HTML fallback must never complete an install.
                const bytes = await readFile("dist/" + entry.url);
                return {
                  ...entry,
                  integrity:
                    "sha256-" +
                    createHash("sha256").update(bytes).digest("base64"),
                };
              }),
            ),
          }),
        ],
      },
    }),
  ],
  test: { environment: "jsdom", setupFiles: ["./tests/setup.ts"] },
});
