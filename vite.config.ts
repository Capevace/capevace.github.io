import path from "path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  return {
    server: {
      port: 3000,
      host: "0.0.0.0",
      allowedHosts: ["localhost", "127.0.0.1", "matmac"],
    },
    assetsInclude: ["**/*.glb"],
    plugins: [tailwindcss(), react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
        // just-bash (MS-DOS Prompt) imports gzip helpers from node:zlib; the browser gets a stub
        "node:zlib": path.resolve(__dirname, "components/apps/terminal/shims/node-zlib.ts"),
      },
    },
    build: {
      sourcemap: !!process.env.SOURCEMAP,
      rollupOptions: {
        output: {
          // Ensure consistent naming
          entryFileNames: "assets/[name].js",
          chunkFileNames: "assets/[name].js",
          assetFileNames: "assets/[name][extname]",
        },
      },
    },
  };
});
