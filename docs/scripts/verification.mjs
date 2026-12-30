// Keep the production host's IndexNow proof out of source control and previews.
import { writeFile } from 'node:fs/promises';

const key = process.env.INDEXNOW_KEY;
if (key) {
  if (!/^[a-f0-9]{32}$/.test(key)) throw new Error('Invalid IndexNow key');
  await writeFile(new URL(`../dist/${key}.txt`, import.meta.url), key);
}
