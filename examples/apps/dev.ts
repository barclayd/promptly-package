import { POST } from './api/generate';

const assets = [
  'index.html',
  'app.js',
  'app.css',
  'presets.js',
  'inter-latin.woff2',
  'OFL.txt',
];
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: Number(process.env.PORT ?? 3030),
  maxRequestBodySize: 32000,
  fetch: (request) => {
    const path = new URL(request.url).pathname;
    if (path === '/api/generate') {
      return POST(request);
    }
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (!assets.includes(file)) {
      return new Response('Not found', { status: 404 });
    }
    return new Response(Bun.file(new URL(`./public/${file}`, import.meta.url)));
  },
});
console.log(`Template gallery at ${server.url}`);
