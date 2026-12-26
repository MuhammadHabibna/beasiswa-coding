import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import vercel from '@astrojs/vercel';

export default defineConfig({
  site: 'https://beacode.vercel.app',
  output: 'server',
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  adapter: vercel({
    webAnalytics: { enabled: false },
  }),
  security: {
    allowedDomains: [
      { hostname: 'beacode.web.id', protocol: 'https' },
      { hostname: 'www.beacode.web.id', protocol: 'https' },
      { hostname: 'beacode.vercel.app', protocol: 'https' },
      { hostname: '**.vercel.app', protocol: 'https' },
      { hostname: 'localhost', protocol: 'http' },
      { hostname: '127.0.0.1', protocol: 'http' },
    ],
  },
  integrations: [tailwind()],
});
