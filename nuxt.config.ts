import type { Plugin } from 'vite';

// Nuxt pages have async setup and can be unmounted while Vue is reloading them.
// Reload the dev document on source/route updates to avoid stale component jobs.
const stableDevReload: Plugin = {
  name: 'ithub-stable-dev-reload',
  apply: 'serve',
  enforce: 'post',
  hotUpdate: {
    order: 'post',
    handler({ file, modules, timestamp }) {
      if (this.environment.name !== 'client' || !/\/(?:app|shared)\/.*\.(vue|ts|js)$/.test(file)) return;
      const invalidated = new Set<typeof modules[number]>();
      for (const module of modules) this.environment.moduleGraph.invalidateModule(module, invalidated, timestamp, true);
      this.environment.hot.send({ type: 'full-reload', path: '*' });
      return [];
    },
  },
  transform(code, id, options) {
    if (options?.ssr || !id.includes('routes.mjs')) return;
    // Nuxt's generated route HMR can receive an undefined failed module
    // and clears the active router before resolving that module.
    const start = code.indexOf('if (import.meta.hot) {\n  import.meta.hot.accept((mod) => {');
    const end = code.indexOf('export function handleHotUpdate', start);
    if (start < 0 || end < 0 || !code.includes('generateRoutes(mod.default || mod)')) return;
    return code.slice(0, start) + 'if (import.meta.hot) import.meta.hot.accept(() => window.location.reload());\n' + code.slice(end);
  },
};


export default defineNuxtConfig({
  modules: ['@pinia/nuxt'],
  vite: { plugins: [stableDevReload] },
  compatibilityDate: '2025-07-15',
  devtools: { enabled: process.env.ITHUB_DEVTOOLS === '1' },
  router: {
    options: {
      linkActiveClass: 'is-active',
      linkExactActiveClass: 'is-exact-active',
    }
  }
})
