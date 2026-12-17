import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/** Serves the /api functions during `npm run dev`, so no Vercel CLI is needed. */
function devApi(): Plugin {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const route = req.url?.match(/^\/api\/([a-z]+)(?:\?|$)/)?.[1];
        if (!route) return next();
        try {
          const module = await server.ssrLoadModule(`/api/${route}.ts`);
          await module.default(req, res);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Makes .env.local visible to the API handlers. Nothing is exposed to client code.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));
  return { plugins: [react(), devApi()] };
});
