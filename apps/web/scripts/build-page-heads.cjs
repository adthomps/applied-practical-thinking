#!/usr/bin/env node
// Gives each public page its own HTML file in dist, with its title, description and picture. The
// site sets these in the browser, but apps that preview a link do not run scripts, so every link
// looked like the home page. Cloudflare Pages serves dist/labs/x.html at /labs/x, and still serves
// index.html for any address without a file. Run after vite build.
const fs = require('fs');
const path = require('path');
const { SITE_ORIGIN, STATIC_ROUTES, contentPages } = require('./generate-sitemap.cjs');

const DIST = path.join(__dirname, '..', 'dist');

const escapeHtml = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The address of a page's picture, or undefined. Previews cannot show SVG, so its PNG copy is used. */
function socialImage(image, distRoot) {
  if (!image) return undefined;
  if (/^https:\/\//.test(image)) return image;
  const file = image.replace(/\.(svg|webp)$/i, '.png');
  return fs.existsSync(path.join(distRoot, file)) ? `${SITE_ORIGIN}${file}` : undefined;
}

/** index.html with one page's own details in its head. */
function withHead(html, { title, documentTitle, description, image, type, route }) {
  const set = (source, attribute, key, content) => {
    const tag = `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`;
    const existing = new RegExp(`<meta ${attribute}="${key}"[^>]*>`);
    return existing.test(source) ? source.replace(existing, () => tag) : source.replace('</head>', () => `  ${tag}\n  </head>`);
  };
  const url = `${SITE_ORIGIN}${route}`;
  let page = html.replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(documentTitle)}</title>`);
  page = page.replace('</head>', () => `  <link rel="canonical" href="${escapeHtml(url)}" />\n  </head>`);
  if (description) {
    page = set(page, 'name', 'description', description);
    page = set(page, 'property', 'og:description', description);
  }
  page = set(page, 'property', 'og:title', title);
  page = set(page, 'property', 'og:type', type);
  page = set(page, 'property', 'og:url', url);
  if (image) {
    page = set(page, 'property', 'og:image', image);
    page = set(page, 'name', 'twitter:card', 'summary_large_image');
  }
  return page;
}

/** The details the page itself sets in the browser, from the same source. */
async function loadRouteMetadata() {
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: path.join(__dirname, '..', 'vite.config.ts'),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    optimizeDeps: { disabled: true },
    logLevel: 'error',
  });
  try {
    return await server.ssrLoadModule('/hooks/usePageMetadata.ts');
  } finally {
    await server.close();
  }
}

async function buildPageHeads(distRoot = DIST) {
  const { resolveRouteMetadata, buildDocumentTitle } = await loadRouteMetadata();
  const html = fs.readFileSync(path.join(distRoot, 'index.html'), 'utf8');
  const pages = new Map(
    STATIC_ROUTES.filter((route) => route !== '/').map((route) => [route, { ...resolveRouteMetadata(route), type: 'website' }]),
  );
  for (const { route, item } of contentPages()) {
    if (pages.has(route)) continue;
    pages.set(route, {
      title: item.title,
      // A trip has a story and a cover instead of a description and a thumbnail.
      description: item.description || item.story || resolveRouteMetadata(route).description,
      image: item.cover ? `/content/trips/${item.slug}/${item.cover}` : item.thumbnail,
      type: 'article',
    });
  }
  for (const [route, page] of pages) {
    const file = path.join(distRoot, `${route}.html`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(
      file,
      withHead(html, { ...page, route, documentTitle: buildDocumentTitle(page.title), image: socialImage(page.image, distRoot) }),
    );
  }
  return pages.size;
}

if (require.main === module) {
  buildPageHeads().then(
    (count) => {
      console.log(`Wrote ${count} page heads`);
      process.exit(0);
    },
    (error) => {
      console.error(error);
      process.exit(1);
    },
  );
}

module.exports = { socialImage, withHead };
