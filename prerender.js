import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const clientDir = path.resolve(distDir, 'client');
const publicDir = path.resolve(__dirname, 'public');

// Create a Vite dev server to compile and load the TSX files
const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error'
});

try {
  // Use Vite's SSR loader to compile and import the entry-server
  const { render } = await vite.ssrLoadModule('/entry-server.tsx');
  
  // Render the app to HTML
  const appHtml = await render();
  
  // Read the client index.html template
  const templatePath = path.resolve(clientDir, 'index.html');
  let template = fs.readFileSync(templatePath, 'utf-8');
  
  // Remove the vite module preload polyfill to avoid issues
  template = template.replace(/<script type="module">.*?<\/script>/s, '');
  
  // Remove the CSS link tag since CSS is bundled in JS and we use Tailwind CDN
  template = template.replace(/<link rel="stylesheet" href="[^"]*index\.css"[^>]*>/g, '');
  
  // Fix asset paths - change from absolute to relative since files are in client/
  template = template.replace(/src="\/assets\//g, 'src="client/assets/');
  
  // Inject the rendered HTML into the template, replacing the empty root div
  const finalHtml = template.replace(
    '<div id="root"></div>',
    `<div id="root">${appHtml}</div>`
  );
  
  // Write the final HTML file to dist root
  const outputPath = path.resolve(distDir, 'index.html');
  fs.writeFileSync(outputPath, finalHtml);

  // Copy public assets (like /server.png) into dist root
  if (fs.existsSync(publicDir)) {
    fs.cpSync(publicDir, distDir, { recursive: true });
  }
  
  console.log(`✅ Static HTML generated at: ${outputPath}`);
  console.log(`📦 File size: ${(fs.statSync(outputPath).size / 1024).toFixed(2)} KB`);
  
} catch (error) {
  console.error('❌ Prerender failed:', error);
  process.exit(1);
} finally {
  await vite.close();
}
