import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://bass-cargo.com',
  output: 'static',
  trailingSlash: 'ignore',
  build: {
    inlineStylesheets: 'auto',
  },
});
