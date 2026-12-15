import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Keeps `app.html` as the Vite source entry (served at `/` in dev mode)
 * and publishes the compiled bundle to both `dist/` (for GitHub Actions Pages)
 * and the repo root (`index.html` + `assets/`, for branch-based GitHub Pages).
 */
function dualPagesPlugin(): Plugin {
  return {
    name: 'dual-github-pages',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          req.url = '/app.html';
        }
        next();
      });
    },
    closeBundle() {
      const rootDir = import.meta.dirname;
      const distDir = path.join(rootDir, 'dist');
      const builtAppHtml = path.join(distDir, 'app.html');
      const distIndexHtml = path.join(distDir, 'index.html');

      if (fs.existsSync(builtAppHtml)) {
        fs.renameSync(builtAppHtml, distIndexHtml);
      }

      if (fs.existsSync(distIndexHtml)) {
        fs.copyFileSync(distIndexHtml, path.join(rootDir, 'index.html'));
      }

      // public/ files (logo, favicon) also need to sit next to the root index.html
      for (const f of fs.readdirSync(distDir)) {
        const src = path.join(distDir, f);
        if (fs.statSync(src).isFile()) {
          if (!f.endsWith('.html')) fs.copyFileSync(src, path.join(rootDir, f));
        } else if (f !== 'assets') {
          fs.rmSync(path.join(rootDir, f), { recursive: true, force: true });
          fs.cpSync(src, path.join(rootDir, f), { recursive: true });
        }
      }

      const distAssets = path.join(distDir, 'assets');
      const rootAssets = path.join(rootDir, 'assets');
      if (fs.existsSync(distAssets)) {
        fs.rmSync(rootAssets, { recursive: true, force: true });
        fs.cpSync(distAssets, rootAssets, { recursive: true });
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), dualPagesPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(import.meta.dirname, 'app.html'),
    },
  },
});
