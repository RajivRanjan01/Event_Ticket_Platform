import path from "path";
import react from "@vitejs/plugin-react-swc";
import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const server = {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": {
        target: env.VITE_API_ORIGIN || "http://127.0.0.1:18080",
        changeOrigin: true,
      },
    },
  };
  return {
    plugins: [react()],
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
    server,
    preview: server,
  };
});
