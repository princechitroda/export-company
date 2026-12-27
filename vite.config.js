import { defineConfig } from 'vite';
import { company } from './src/data/company.js';
import { renderHead, renderPage } from './src/page/page.js';

/** Write the page into index.html from the data files, so search engines and slow phones get it without any script. */
const page = {
  name: 'page',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace('<!--head-->', () => renderHead(company)).replace('<!--page-->', () => renderPage(company)),
  },
};

/** Start fetching the 3D code with the page itself instead of after the first script has run. */
const preloadStage = {
  name: 'preload-stage',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      const stage = Object.values(bundle ?? {}).find((f) => f.type === 'chunk' && f.name === 'stage');
      return stage ? [{ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `./${stage.fileName}` }, injectTo: 'head' }] : html;
    },
  },
};

// Relative paths, so the build works under the GitHub Pages project path and on a domain of its own.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900 },
  plugins: [page, preloadStage],
});
