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
  { path: '/contact', output: 'contact/index.html' },
];

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error'
});

try {
  const { render } = await vite.ssrLoadModule('/entry-server.tsx');
  
  for (const route of routes) {
    const appHtml = await render(route.path);
    
    const templatePath = path.resolve(clientDir, 'index.html');
    let template = fs.readFileSync(templatePath, 'utf-8');
    
    template = template.replace(/<script type="module">.*?<\/script>/s, '');
    template = template.replace(/<link rel="stylesheet" href="[^"]*index\.css"[^>]*>/g, '');
    
    template = template.replace(/src="\/assets\//g, 'src="/client/assets/');
    template = template.replace(/href="\/assets\//g, 'href="/client/assets/');
    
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
  
  fs.copyFileSync(
    path.resolve(distDir, 'index.html'),
    path.resolve(distDir, '404.html')
  );
  console.log('✅ 404.html created for SPA fallback');

  if (fs.existsSync(publicDir)) {
    fs.cpSync(publicDir, distDir, { recursive: true });
  }

} catch (error) {
  console.error('❌ Prerender failed:', error);
  process.exit(1);
} finally {
  await vite.close();
}
