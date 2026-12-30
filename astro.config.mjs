import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://rubyat.me',
  build: { inlineStylesheets: 'always', format: 'directory' },
  trailingSlash: 'ignore',
});
