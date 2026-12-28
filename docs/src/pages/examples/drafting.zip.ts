import { strToU8, zipSync } from 'fflate';

// Bundle only the example sources at build time, never local settings or node_modules.
const files = import.meta.glob<string>(
  '../../../examples/drafting/{README.md,package.json,bun.lock,composer.ts,cms-draft.ts,draft.ts,editor.ts,samples.ts,index.html,browser.ts,suggest-reply.ts,cms-draft.test.ts,tsconfig.json}',
  { query: '?raw', import: 'default', eager: true },
);

export const GET = () => {
  const entries = Object.entries(files).map(([path, source]) => [
    `drafting/${path.split('/').pop()}`,
    strToU8(source),
  ]);
  if (entries.length !== 13) {
    throw new Error('Missing drafting example sources');
  }
  const archive = zipSync(Object.fromEntries(entries));
  return new Response(new Uint8Array(archive), {
    headers: { 'Content-Type': 'application/zip' },
  });
};
