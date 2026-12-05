import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE } from './src/site.config';

export default defineConfig({
  site: 'https://chefyang.fun',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !page.includes('/showcase/') && (SITE.affiliateLinks || !page.includes('/affiliate-disclosure/')) })],
});
