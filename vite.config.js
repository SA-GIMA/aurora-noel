import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 8766,
    host: '0.0.0.0',
  },
  base: './',               // GitHub Pages 项目页：资源用相对路径
  build: {
    outDir: 'docs',         // 构建产物进 docs/，Pages 直接以 main:/docs 为源
    chunkSizeWarningLimit: 900,
  },
});
