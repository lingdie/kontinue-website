import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { root, validTag, workingContent } from './editions.mjs';

const id = process.argv[2];
if (!id || !validTag.test(id) || process.argv.length !== 3) {
  console.error('Usage: npm run docs:snapshot -- v0.1.0-dev.5');
  process.exit(1);
}
const dir = join(root, 'versions');
await mkdir(dir, { recursive: true });
try {
  const source = JSON.stringify(await workingContent(), null, 2) + '\n';
  await writeFile(join(dir, id + '.json'), source, { flag: 'wx' });
  console.log('Saved documentation snapshot ' + id);
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.error('Snapshot ' + id + ' already exists. Choose a new version.');
  process.exitCode = 1;
}
