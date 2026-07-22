import { existsSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const stateDir = path.join(root, '.wrangler', 'state', 'v3', 'd1');

function run(command, args, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, ...extraEnv }
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`));
      }
    });
  });
}

if (existsSync(stateDir)) {
  console.log(`Resetting local D1 state: ${stateDir}`);
  rmSync(stateDir, { recursive: true, force: true });
}

await run('pnpm', ['exec', 'wrangler', 'd1', 'migrations', 'apply', 'kincare-db', '--local'], {
  CI: 'true'
});

await run('pnpm', ['exec', 'wrangler', 'd1', 'execute', 'kincare-db', '--local', '--file', 'seed/seed.sql', '-y']);

console.log('Demo reset complete.');
