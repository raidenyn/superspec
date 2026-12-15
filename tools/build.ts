import {
  lstatSync,
  mkdirSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { analyze } from './graph.ts';
import { isOwnedOutputPath, OWNED_TREES } from './output.ts';
import { render, type Output } from './render.ts';
import { load } from './source.ts';

export class BuildError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BuildError';
  }
}

/** An output path resolved to an absolute, symlink-free destination. */
type PlannedFile = {
  /** Repository-relative path reported to the caller. */
  path: string;
  /** Absolute path that will be written. */
  target: string;
  text: string;
};

/**
 * Resolve `path` through every existing ancestor. Missing trailing components
 * are reattached unchanged, so a symlinked ancestor is still detected when the
 * final directory does not exist yet.
 */
function canonicalize(path: string): string {
  const parts: string[] = [];
  let cursor = resolve(path);
  for (;;) {
    try {
      const real = realpathSync(cursor);
      return parts.length === 0 ? real : join(real, ...parts.reverse());
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
      const parent = dirname(cursor);
      if (parent === cursor) {
        return resolve(path);
      }
      parts.push(basename(cursor));
      cursor = parent;
    }
  }
}

/** True when `child` is `parent` itself or lies below it. */
function isWithin(parent: string, child: string): boolean {
  const path = relative(parent, child);
  // `..stage` is a file name inside `parent`, not parent traversal: only an
  // exact `..` or a `..` segment followed by the platform separator leaves it.
  return path === '' || (path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path));
}

/** An obsolete file below an owned tree that a rebuild removes. */
type StaleFile = {
  path: string;
  target: string;
};

type BuildPlan = {
  planned: PlannedFile[];
  stale: StaleFile[];
};

function assertRepositoryPath(path: string): void {
  if (
    path.length === 0 ||
    isAbsolute(path) ||
    path.split('/').some((part) => part === '..' || part === '')
  ) {
    throw new BuildError(`${path}: the build only writes inside the repository`);
  }
}

/** Reject an existing symlink or non-file at the final output path. */
function assertWritableTarget(path: string, target: string): void {
  let stats;
  try {
    stats = lstatSync(target);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return;
    }
    throw error;
  }
  if (stats.isSymbolicLink()) {
    throw new BuildError(`${path}: refusing to write through a symbolic link`);
  }
  if (!stats.isFile()) {
    throw new BuildError(`${path}: the output path is not a regular file`);
  }
}

/**
 * Find every file in an owned tree that the clean output does not emit. Only
 * trees the build owns are scanned; a symlink anywhere in the walk fails the
 * preflight instead of being followed or replaced.
 */
function scanStale(canonicalRoot: string, expected: Set<string>): StaleFile[] {
  const stale: StaleFile[] = [];

  const walk = (directory: string, prefix: string): void => {
    const stats = lstatSync(directory);
    if (stats.isSymbolicLink()) {
      throw new BuildError(`${prefix}: refusing to traverse a symbolic link`);
    }
    if (!stats.isDirectory()) {
      throw new BuildError(`${prefix}: owned output tree path is not a directory`);
    }
    const entries = readdirSync(directory, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      const path = `${prefix}/${entry.name}`;
      if (!isOwnedOutputPath(path)) {
        throw new BuildError(
          `${path}: the build only writes the generated schema and reserved documentation trees`,
        );
      }
      const target = join(directory, entry.name);
      let childStats;
      try {
        childStats = lstatSync(target);
      } catch (error) {
        throw new BuildError(`${path}: cannot inspect owned output: ${(error as Error).message}`);
      }
      if (childStats.isSymbolicLink()) {
        throw new BuildError(`${path}: refusing to remove through a symbolic link`);
      }
      if (childStats.isDirectory()) {
        walk(target, path);
        continue;
      }
      if (!childStats.isFile()) {
        throw new BuildError(`${path}: owned output path is not a regular file`);
      }
      if (!expected.has(path)) {
        let canonicalTarget: string;
        try {
          canonicalTarget = canonicalize(target);
        } catch (error) {
          throw new BuildError(`${path}: cannot resolve owned output: ${(error as Error).message}`);
        }
        if (canonicalTarget !== target) {
          throw new BuildError(`${path}: refusing to remove through a symbolic link`);
        }
        stale.push({ path, target });
      }
    }
  };

  for (const tree of OWNED_TREES) {
    const directory = join(canonicalRoot, tree);
    let canonicalDirectory: string;
    try {
      canonicalDirectory = canonicalize(directory);
    } catch (error) {
      throw new BuildError(`${tree}: cannot resolve owned output tree: ${(error as Error).message}`);
    }
    if (canonicalDirectory !== directory) {
      throw new BuildError(`${tree}: refusing to traverse a symbolic link`);
    }
    let stats;
    try {
      stats = lstatSync(directory);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        continue;
      }
      throw error;
    }
    if (stats.isSymbolicLink()) {
      throw new BuildError(`${tree}: refusing to traverse a symbolic link`);
    }
    if (!stats.isDirectory()) {
      throw new BuildError(`${tree}: owned output tree path is not a directory`);
    }
    walk(directory, tree);
  }

  return stale;
}

/**
 * Validate every output and every removal before anything is written: only the
 * schema tree and the reserved documentation trees are owned, no path may
 * traverse a symlink, no two outputs may resolve to one file, and stale files
 * inside owned trees are found without touching unrelated paths.
 */
function plan(output: Output, root: string): BuildPlan {
  const canonicalRoot = canonicalize(root);
  const owners = new Map<string, string>();
  const planned: PlannedFile[] = [];

  for (const [path, text] of output.files) {
    assertRepositoryPath(path);
    if (!isOwnedOutputPath(path)) {
      throw new BuildError(
        `${path}: the build only writes the generated schema and reserved documentation trees`,
      );
    }
    const target = join(canonicalRoot, path);
    let canonicalTarget: string;
    try {
      canonicalTarget = canonicalize(target);
    } catch (error) {
      throw new BuildError(`${path}: cannot resolve output path: ${(error as Error).message}`);
    }
    if (canonicalTarget !== target) {
      throw new BuildError(`${path}: refusing to write through a symbolic link`);
    }
    assertWritableTarget(path, target);
    const owner = owners.get(target);
    if (owner) {
      throw new BuildError(`${path}: collides with ${owner} at ${target}`);
    }
    owners.set(target, path);
    planned.push({ path, target, text });
  }

  const expected = new Set(planned.map((file) => file.path));
  const stale = scanStale(canonicalRoot, expected);
  return { planned, stale };
}

/**
 * Write the owned outputs below `root`: the generated schema and the published
 * documentation. Every path and removal is validated before the first write.
 * Stale files are removed only inside the owned trees; unrelated files,
 * including hand-authored docs outside reserved trees, are left alone. Removed
 * paths are reported unless the caller supplies a reporter.
 */
export function publish(
  output: Output,
  root: string,
  reportRemoved: (path: string) => void = (path) => {
    process.stdout.write(`Removed ${path}\n`);
  },
): string[] {
  const { planned, stale } = plan(output, root);
  for (const file of planned) {
    mkdirSync(dirname(file.target), { recursive: true });
    writeFileSync(file.target, file.text);
  }
  for (const file of stale) {
    rmSync(file.target);
    reportRemoved(file.path);
  }
  return planned.map((file) => file.path);
}

/**
 * Staging must stay outside the checkout. Compare both lexical and canonical
 * paths so neither `--out src` nor a symlinked parent can reach repository
 * files, and refuse a directory that contains the project.
 */
function assertStagingTarget(target: string, projectRoot: string): void {
  const lexicalRoot = resolve(projectRoot);
  const lexicalTarget = resolve(target);
  const canonicalRoot = canonicalize(lexicalRoot);
  const canonicalTarget = canonicalize(lexicalTarget);

  for (const [root, candidate] of [
    [lexicalRoot, lexicalTarget],
    [canonicalRoot, canonicalTarget],
  ] as const) {
    if (isWithin(root, candidate)) {
      throw new BuildError(
        '--out must be outside the project root; use a staging directory outside the checkout',
      );
    }
    if (isWithin(candidate, root)) {
      throw new BuildError(
        '--out must not contain the project root; use a staging directory outside the checkout',
      );
    }
  }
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
 * place; with it, a clean staging directory outside the checkout is replaced
 * and the outputs written there. Returns the repository-relative paths written.
 */
export function main(argv: string[], root = process.cwd()): string[] {
  const out = parseArguments(argv);
  const projectRoot = resolve(root);
  const output = render(analyze(load(projectRoot)));

  if (out === undefined) {
    return publish(output, projectRoot);
  }

  const target = resolve(out);
  assertStagingTarget(target, projectRoot);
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
