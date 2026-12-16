import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { FAST_TESTS, resultCode } from '../tools/check-fast.ts';

test('fast check passes numeric exit codes and fails killed children', async () => {
  assert.equal(resultCode(0), 0);
  assert.equal(resultCode(2), 2);
  assert.equal(resultCode(null), 1);

  const child = spawn(process.execPath, ['-e', 'process.kill(process.pid, "SIGKILL")'], {
    stdio: 'ignore',
  });
  const [code, signal] = (await once(child, 'exit')) as [
    number | null,
    NodeJS.Signals | null,
  ];
  assert.equal(code, null);
  assert.equal(signal, 'SIGKILL');
  assert.equal(resultCode(code), 1);
});

test('fast test list matches package.json test:fast', async () => {
  const pkg = JSON.parse(
    await readFile(new URL('../package.json', import.meta.url), 'utf8'),
  ) as { scripts?: Record<string, string> };
  assert.equal(
    pkg.scripts?.['test:fast'],
    `node --test --test-concurrency=${FAST_TESTS.length} ${FAST_TESTS.join(' ')}`,
  );
});
