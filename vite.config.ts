/// <reference types="vitest/config" />
import path from "node:path";
import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

const base = process.env.GITHUB_PAGES === "true" ? "/pixeluz/" : "/";
const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

/** Bust favicon / touch-icon caches when package version changes. */
function versionedIconUrls(ver: string): Plugin {
  const query = `?v=${encodeURIComponent(ver)}`;
  return {
    name: "pixeluz-versioned-icon-urls",
    transformIndexHtml(html) {
      return html.replace(/href="([^"]*(?:favicon\.(?:svg|png)|icons\/icon-192\.png))"/g, (full, url: string) => {
        if (url.includes("?v=")) return full;
        return `href="${url}${query}"`;
      });
    },
  };
}

const iconSrc = (path: string) => `${path}?v=${encodeURIComponent(version)}`;

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    versionedIconUrls(version),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      includeAssets: ["favicon.svg", "favicon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-192.png", "icons/icon-maskable-512.png", "offline.html"],
      manifest: {
        name: "Pixeluz",
        short_name: "Pixeluz",
        description: "Pixel art and animation editor for desktop and phone",
        lang: "en",
        theme_color: "#212529",
        background_color: "#212529",
        display: "standalone",
        start_url: base,
        scope: base,
        icons: [
          { src: iconSrc("icons/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
          { src: iconSrc("icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
          { src: iconSrc("icons/icon-maskable-192.png"), sizes: "192x192", type: "image/png", purpose: "maskable" },
          { src: iconSrc("icons/icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,ico,woff2}", "favicon.svg"],
        navigateFallback: "offline.html",
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react";
          if (/[\\/]node_modules[\\/](radix-ui|@radix-ui|@floating-ui)[\\/]/.test(id)) return "radix";
          return undefined;
        },
      },
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
