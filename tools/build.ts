import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { analyze } from './graph.ts';
import { render, type Output } from './render.ts';
import { load } from './source.ts';

export class BuildError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BuildError';
  }
}

/**
 * Write the owned outputs below `root`: the generated schema and the published
 * documentation. Unrelated files, including hand-authored docs, are left alone.
 */
export function publish(output: Output, root: string): string[] {
  const written: string[] = [];
  for (const [path, text] of output.files) {
    if (isAbsolute(path) || path.split('/').includes('..')) {
      throw new BuildError(`${path}: the build only writes inside the repository`);
    }
    const target = join(root, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
    written.push(path);
  }
  return written;
}

function parseArguments(argv: string[]): string | undefined {
  let out: string | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--out') {
      const value = argv[index + 1];
      if (value === undefined || value.length === 0 || value.startsWith('--')) {
        throw new BuildError('--out requires a directory');
      }
      out = value;
      index += 1;
      continue;
    }
    throw new BuildError(`unknown argument "${String(argument)}"`);
  }
  return out;
}

/**
 * Build the project at `root`. Without `--out` the owned outputs are written in
 * place; with it, a clean staging directory is replaced and the outputs written
 * there. Returns the repository-relative paths written.
 */
export function main(argv: string[], root = process.cwd()): string[] {
  const out = parseArguments(argv);
  const projectRoot = resolve(root);
  const output = render(analyze(load(projectRoot)));

  if (out === undefined) {
    return publish(output, projectRoot);
  }

  const target = resolve(out);
  const containsRoot = relative(target, projectRoot);
  if (
    target === projectRoot ||
    (!containsRoot.startsWith('..') && !isAbsolute(containsRoot))
  ) {
    throw new BuildError('--out must not contain the project root; use a staging directory');
  }
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  return publish(output, target);
}

const invoked = process.argv[1];
if (invoked !== undefined && resolve(invoked) === fileURLToPath(import.meta.url)) {
  try {
    const written = main(process.argv.slice(2));
    process.stdout.write(`Wrote ${written.length} files\n`);
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    process.exitCode = 1;
  }
}
