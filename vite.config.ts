import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import { defineConfig, PluginOption } from "vite";

import sparkPlugin from "@github/spark/spark-vite-plugin";
import createIconImportProxy from "@github/spark/vitePhosphorIconProxyPlugin";
import { resolve } from 'path'

const projectRoot = process.env.PROJECT_ROOT || import.meta.dirname

const serverHost = process.env.VITE_HOST || '0.0.0.0'
const rawPort = process.env.VITE_PORT || process.env.PORT
const parsedPort = rawPort ? Number.parseInt(rawPort, 10) : NaN
const serverPort = Number.isFinite(parsedPort) ? parsedPort : 5173
const sharedServerConfig = {
  host: serverHost,
  port: serverPort,
  // Fail fast if the expected port is already bound so remote UI access stays predictable
  strictPort: true,
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // DO NOT REMOVE
    createIconImportProxy() as PluginOption,
    sparkPlugin() as PluginOption,
  ],
  server: { ...sharedServerConfig },
  preview: { ...sharedServerConfig },
  resolve: {
    alias: {
      '@': resolve(projectRoot, 'src')
    }
  },
});
