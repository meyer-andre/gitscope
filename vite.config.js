import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  // The static portfolio does not publish the account service's privacy page.
  publicDir: mode === "portfolio" ? false : "public",
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
}));
