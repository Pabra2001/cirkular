import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const output = join(project, '.wrangler/worker-preview/public');
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: project, encoding: 'utf8' });
const publicDirectories = /^(?:app|assets|cirkular-case-study|cirkular-plugin|cirkular-world|marketplace|media|now|radio|tv|wire)\//;
const publicRootFiles = /^[^/.][^/]*\.(?:css|html|js|sh|zip)$/;

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of tracked.split('\0')) {
  if (!publicDirectories.test(name) && !publicRootFiles.test(name)) continue;
  const destination = join(output, name);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(join(project, name), destination);
}
