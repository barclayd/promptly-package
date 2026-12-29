import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { zipSync } from 'fflate';

// This allowlist intentionally excludes local settings, caches and credentials.
const sources = [
  'README.md',
  'LICENSE',
  'package.json',
  'tsconfig.json',
  'bun.lock',
  'vercel.json',
  'dev.ts',
  '.gitignore',
  'handler.ts',
  'api/generate.ts',
  'generate.test.ts',
  'public/index.html',
  'public/app.css',
  'public/app.js',
  'public/presets.js',
  'public/inter-latin.woff2',
  'public/OFL.txt',
];

export const GET = () => {
  const directory = resolve(process.cwd(), '../examples/apps');
  const entries = sources.map((path) => [
    `apps/${path}`,
    readFileSync(resolve(directory, path)),
  ]);
  const archive = zipSync(Object.fromEntries(entries));
  return new Response(new Uint8Array(archive), {
    headers: { 'Content-Type': 'application/zip' },
  });
};
