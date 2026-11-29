import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// On your laptop (npm run dev), API calls go through this proxy to the live
// backend, so the browser never makes a cross-site request and CORS can't block it.
// The deployed site calls the API directly (allowed by the backend's CORS list).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.VITE_API_URL || "https://educycle-backend.fastapicloud.dev";
  return {
    plugins: [react()],
    server: {
      proxy: {
        "/api": { target, changeOrigin: true, secure: true },
      },
    },
  };
});
