import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

function copyRecipesPlugin() {
  return {
    name: 'copy-recipes-json',
    buildStart() {
      const src = path.resolve(__dirname, 'recipes/recipes.json');
      const destDir = path.resolve(__dirname, 'public/recipes');
      if (fs.existsSync(src)) {
        fs.mkdirSync(destDir, { recursive: true });
        fs.copyFileSync(src, path.join(destDir, 'recipes.json'));
      }
      const cardsSrcDir = path.resolve(__dirname, 'recipes/cards');
      const cardsDestDir = path.join(destDir, 'cards');
      if (fs.existsSync(cardsSrcDir)) {
        fs.mkdirSync(cardsDestDir, { recursive: true });
        for (const name of fs.readdirSync(cardsSrcDir)) {
          if (!name.endsWith('.svg')) continue;
          const from = path.join(cardsSrcDir, name);
          const to = path.join(cardsDestDir, name);
          const srcStat = fs.statSync(from);
          const dstStat = fs.existsSync(to) ? fs.statSync(to) : null;
          if (!dstStat || dstStat.size !== srcStat.size || dstStat.mtimeMs < srcStat.mtimeMs) {
            fs.copyFileSync(from, to);
          }
        }
      }
    }
  };
}

/**
 * Serves the Vercel Functions in /api during `vite dev`, so the app behaves the same locally
 * as in production. Each /api/<name>.ts module exports Web-standard POST/GET handlers.
 */
function devApiPlugin(): Plugin {
  return {
    name: 'dev-api-functions',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
        const m = url.pathname.match(/^\/api\/([\w-]+)\/?$/);
        if (!m) return next();
        const file = path.resolve(__dirname, 'api', `${m[1]}.ts`);
        if (!fs.existsSync(file)) return next();
        try {
          const mod = await server.ssrLoadModule(file);
          const handler = mod[req.method || 'GET'];
          if (typeof handler !== 'function') {
            res.statusCode = 405;
            return res.end('Method not allowed');
          }
          const chunks: Buffer[] = [];
          for await (const c of req) chunks.push(c as Buffer);
          const body = chunks.length ? Buffer.concat(chunks) : undefined;
          const request = new Request(url, {
            method: req.method,
            headers: req.headers as Record<string, string>,
            body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
          });
          const response: Response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (e) {
          server.config.logger.error(String(e));
          res.statusCode = 500;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ error: e instanceof Error ? e.message : 'Server error' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Make .env / .env.local values (e.g. GEMINI_API_KEY) visible to the dev API functions.
  // Project files win for GEMINI_* so a stale key exported in the shell can't shadow them
  // (Vite's loadEnv gives the shell priority, so read the files directly for those).
  const env = loadEnv(mode, process.cwd(), '');
  for (const [k, v] of Object.entries(env)) if (process.env[k] === undefined) process.env[k] = v;
  for (const f of ['.env', '.env.local', `.env.${mode}`, `.env.${mode}.local`]) {
    const p = path.resolve(__dirname, f);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
      const m = line.match(/^\s*(GEMINI_[A-Z_]+)\s*=\s*["']?([^"'\n]*)["']?\s*$/);
      if (m && m[2]) process.env[m[1]] = m[2].trim();
    }
  }

  return {
    plugins: [react(), tailwindcss(), copyRecipesPlugin(), devApiPlugin()],
  };
});
