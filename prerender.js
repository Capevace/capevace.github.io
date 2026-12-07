import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const clientDir = path.resolve(distDir, 'client');
const publicDir = path.resolve(__dirname, 'public');

const routes = [
  { path: '/', output: 'index.html' },
  { path: '/about', output: 'about/index.html' },
  { path: '/projects', output: 'projects/index.html' },
  { path: '/research', output: 'research/index.html' },
  { path: '/privacy', output: 'privacy/index.html' },
  { path: '/contact', output: 'contact/index.html' },
];

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error'
});

try {
  const { render } = await vite.ssrLoadModule('/entry-server.tsx');
  const { metaFor, headTags } = await vite.ssrLoadModule('/components/seo.ts');
  /** server-rendered app HTML per route, for the text-mode files below */
  const rendered = {};
  
  for (const route of routes) {
    const appHtml = await render(route.path);
    rendered[route.path] = appHtml;
    
    const templatePath = path.resolve(clientDir, 'index.html');
    let template = fs.readFileSync(templatePath, 'utf-8');
    
    template = template.replace(/<script type="module">.*?<\/script>/s, '');
    template = template.replace(/<link rel="stylesheet" href="[^"]*index\.css"[^>]*>/g, '');
    
    // the client build is copied to the site root below, so asset URLs stay /assets/…
    
    // Per-route title, description, canonical, Open Graph / Twitter, JSON-LD
    const meta = metaFor(route.path);
    template = template.replace(/<title>.*?<\/title>/s, `<title>${meta.title}</title>`);
    template = template.replace('<!--head-meta-->', headTags(route.path));

    const finalHtml = template.replace(
      '<div id="root"></div>',
      `<div id="root">${appHtml}</div>`
    );
    
    const outputPath = path.resolve(distDir, route.output);
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    fs.writeFileSync(outputPath, finalHtml);
    
    console.log(`✅ Static HTML generated at: ${outputPath}`);
    console.log(`📦 File size: ${(fs.statSync(outputPath).size / 1024).toFixed(2)} KB`);
  }
  
  // Serve the client build (JS/CSS chunks, public/ files) from the site root,
  // next to the prerendered pages, then drop the intermediate folder
  for (const entry of fs.readdirSync(clientDir)) {
    if (entry === 'index.html') continue;
    fs.cpSync(path.resolve(clientDir, entry), path.resolve(distDir, entry), { recursive: true });
  }
  fs.rmSync(clientDir, { recursive: true, force: true });
  console.log('✅ Client build copied to the site root');

  fs.copyFileSync(
    path.resolve(distDir, 'index.html'),
    path.resolve(distDir, '404.html')
  );
  console.log('✅ 404.html created for SPA fallback');

  // sitemap.xml: the canonical HTML pages only. The Markdown twins are
  // alternates of those (linked from each page's <head> and from llms.txt),
  // not separate pages to index.
  const { SITE_URL } = await vite.ssrLoadModule('/components/seo.ts');
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(
    path.resolve(distDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
      .map((r) => `  <url><loc>${SITE_URL}${r.path === '/' ? '/' : r.path}</loc><lastmod>${today}</lastmod></url>`)
      .join('\n')}\n</urlset>\n`,
  );

  if (fs.existsSync(publicDir)) {
    fs.cpSync(publicDir, distDir, { recursive: true });
  }

  // Text mode for agents: a Markdown twin of every page (/about.md, …) and the
  // discovery files (llms.txt, llms-full.txt, humans.txt, robots.txt,
  // .well-known/security.txt), all from the same data as the pages
  const { buildTextMode } = await vite.ssrLoadModule('/components/textmode.ts');
  const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf-8'));
  const textFiles = buildTextMode({ rendered, deps: { ...pkg.dependencies, ...pkg.devDependencies } });
  for (const [file, content] of Object.entries(textFiles)) {
    const out = path.resolve(distDir, file);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, content);
  }
  console.log(`✅ Text mode: ${Object.keys(textFiles).join(', ')}`);

} catch (error) {
  console.error('❌ Prerender failed:', error);
  process.exit(1);
} finally {
  await vite.close();
}
