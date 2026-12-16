import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FAST_TESTS = [
  'tests/budget.test.ts',
  'tests/graph.test.ts',
  'tests/planning.test.ts',
  'tests/review.test.ts',
  'tests/routing.test.ts',
  'tests/source.test.ts',
];

function run(command: string, args: string[]): Promise<number> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { cwd: ROOT, stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code, signal) => {
      resolvePromise(code ?? (signal === null ? 1 : 0));
    });
  });
}

const codes = await Promise.all([
  run(process.execPath, [join(ROOT, 'node_modules/typescript/bin/tsc'), '--noEmit']),
  run(process.execPath, ['--test', ...FAST_TESTS]),
  run(process.execPath, [join(ROOT, 'tools/check.ts'), '--fast']),
]);
process.exitCode = codes.some((code) => code !== 0) ? 1 : 0;
