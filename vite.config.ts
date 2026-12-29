import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { schemeBootScript } from "@siiway/ui-core";

import { cloudflare } from "@cloudflare/vite-plugin";

// The same storage key the app's UiProvider keeps the choice under.
const THEME_OPTIONS = { storageKey: "glint_theme_mode" } as const;

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  define: {
    __GLINT_DEV_BYPASS__: JSON.stringify(
      command === "serve" && !isPreview && process.env.DEV_BYPASS === "true",
    ),
    __GLINT_DEV_BYPASS_HOSTS__: JSON.stringify(
      (process.env.DEV_BYPASS_HOSTS ?? "")
        .split(",")
        .map((host) => host.trim())
        .filter(Boolean),
    ),
  },
  plugins: [
    {
      name: "glint:local-auth",
      configResolved(config) {
        if (config.define?.__GLINT_DEV_BYPASS__ !== "true") return;
        const host = config.server.host ?? "localhost";
        if (
          host !== false &&
          host !== "localhost" &&
          host !== "127.0.0.1" &&
          host !== "::1" &&
          !process.env.DEV_BYPASS_HOSTS
        ) {
          throw new Error(
            "DEV_BYPASS requires a loopback server address or DEV_BYPASS_HOSTS",
          );
        }
      },
    },
    react(),
    cloudflare(),
    {
      name: "glint:scheme",
      transformIndexHtml: () => [
        {
          tag: "script",
          children: schemeBootScript(THEME_OPTIONS),
          injectTo: "head" as const,
        },
      ],
    },
  ],
  server: {
    allowedHosts: [
      "vite.krnl64.win",
      ...(process.env.DEV_BYPASS_HOSTS?.split(",")
        .map((host) => host.trim())
        .filter(Boolean) ?? []),
    ],
  },
}));
