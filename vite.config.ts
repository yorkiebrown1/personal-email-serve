import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import { defineConfig, PluginOption } from "vite";

import sparkPlugin from "@github/spark/spark-vite-plugin";
import createIconImportProxy from "@github/spark/vitePhosphorIconProxyPlugin";
import { resolve } from 'path'

const projectRoot = process.env.PROJECT_ROOT || import.meta.dirname

const serverHost = process.env.VITE_HOST || '0.0.0.0'
const serverPort = Number(process.env.VITE_PORT || process.env.PORT || 5173)

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // DO NOT REMOVE
    createIconImportProxy() as PluginOption,
    sparkPlugin() as PluginOption,
  ],
  server: {
    host: serverHost,
    port: serverPort,
    strictPort: true,
  },
  preview: {
    host: serverHost,
    port: serverPort,
  },
  resolve: {
    alias: {
      '@': resolve(projectRoot, 'src')
    }
  },
});
