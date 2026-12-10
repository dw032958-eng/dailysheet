import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// 两种构建：
//   npm run build         -> dist/        多文件，适合 GitHub Pages
//   npm run build:single  -> dist-single/ 单文件 HTML，双击就能用，可拷贝分发
export default defineConfig(({ mode }) => {
  const single = mode === "single";
  return {
    base: "./",
    build: {
      outDir: single ? "dist-single" : "dist",
      emptyOutDir: true,
      target: "es2020",
      assetsInlineLimit: single ? 100_000_000 : 4096,
    },
    plugins: single ? [viteSingleFile()] : [],
    server: { port: 5173, open: false },
  };
});
