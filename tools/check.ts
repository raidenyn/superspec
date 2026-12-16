import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { measure, type Report } from './budget.ts';
import { verifyCopy } from './fixture.ts';
import type { Graph } from './graph.ts';
import { analyze } from './graph.ts';
import {
  isOwnedOutputPath,
  OWNED_TREES,
  SCHEMA_MANIFEST,
} from './output.ts';
import type { Output } from './render.ts';
import { render } from './render.ts';
import { load, type Project } from './source.ts';

export class CheckError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CheckError';
  }
}

type DiagnosticSink = (diagnostic: string) => void;

function writeStderr(diagnostic: string): void {
  process.stderr.write(`${diagnostic}\n`);
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The first path component below `root` that is a symbolic link, if any. */
function findSymlinkAncestor(root: string, path: string): string | undefined {
  const parts = path.split('/');
  let current = resolve(root);
  let prefix = '';
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index];
    if (part === undefined) {
      continue;
    }
    prefix = prefix.length === 0 ? part : `${prefix}/${part}`;
    current = join(current, part);
    let stats;
    try {
      stats = lstatSync(current);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT' || code === 'ENOTDIR') {
        return undefined;
      }
      return undefined;
    }
    if (stats.isSymbolicLink()) {
      return prefix;
    }
    if (!stats.isDirectory() && index < parts.length - 1) {
      return undefined;
    }
  }
  return undefined;
}

/** Files present in the owned trees, keyed by repository-relative path. */
function scanOwnedFiles(
  root: string,
  diagnostics: string[],
  blocked: ReadonlySet<string>,
): Map<string, 'file' | 'unsafe'> {
  const found = new Map<string, 'file' | 'unsafe'>();

  const walk = (directory: string, prefix: string): void => {
    let stats;
    try {
      stats = lstatSync(directory);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return;
      }
      diagnostics.push(`${prefix}: cannot read owned output tree: ${messageOf(error)}`);
      return;
    }
    if (stats.isSymbolicLink()) {
      if (!blocked.has(prefix)) {
        diagnostics.push(`${prefix}: symbolic link inside an owned output tree`);
      }
      found.set(prefix, 'unsafe');
      return;
    }
    if (!stats.isDirectory()) {
      diagnostics.push(`${prefix}: owned output tree path is not a directory`);
      found.set(prefix, 'unsafe');
      return;
    }

    let entries;
    try {
      entries = readdirSync(directory, { withFileTypes: true });
    } catch (error) {
      diagnostics.push(`${prefix}: cannot read owned output tree: ${messageOf(error)}`);
      return;
    }
    entries.sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      const path = `${prefix}/${entry.name}`;
      const target = join(directory, entry.name);
      let childStats;
      try {
        childStats = lstatSync(target);
      } catch (error) {
        diagnostics.push(`${path}: cannot inspect owned output: ${messageOf(error)}`);
        continue;
      }
      if (childStats.isSymbolicLink()) {
        if (!blocked.has(path)) {
          diagnostics.push(`${path}: symbolic link inside an owned output tree`);
        }
        found.set(path, 'unsafe');
      } else if (childStats.isDirectory()) {
        walk(target, path);
      } else if (childStats.isFile()) {
        found.set(path, 'file');
      } else {
        diagnostics.push(`${path}: owned output is not a regular file`);
        found.set(path, 'unsafe');
      }
    }
  };

  for (const tree of OWNED_TREES) {
    const symlink = findSymlinkAncestor(root, tree);
    if (symlink !== undefined && blocked.has(symlink)) {
      continue;
    }
    walk(join(root, tree), tree);
  }
  return found;
}

function sourceFor(path: string, project: Project, output: Output): string | undefined {
  if (path === SCHEMA_MANIFEST) {
    return 'src/workflow.yaml';
  }
  for (const [id, destination] of output.destinations) {
    if (destination.kind !== 'file' || destination.path !== path) {
      continue;
    }
    const unit = project.units.get(id);
    if (unit !== undefined) {
      return `src/${unit.path}`;
    }
  }
  return undefined;
}

/** Compare the clean render with the owned generated schema and documentation trees. */
function compareOutputs(
  root: string,
  project: Project,
  output: Output,
  diagnostics: string[],
): void {
  const blocked = new Set<string>();
  const reportSymlink = (path: string, symlink: string): void => {
    if (blocked.has(symlink)) {
      return;
    }
    blocked.add(symlink);
    diagnostics.push(
      `${symlink}: symbolic link in an owned output path (ancestor of ${path})`,
    );
  };

  for (const tree of OWNED_TREES) {
    const symlink = findSymlinkAncestor(root, tree);
    if (symlink !== undefined) {
      reportSymlink(tree, symlink);
    }
  }
  for (const path of output.files.keys()) {
    const symlink = findSymlinkAncestor(root, path);
    if (symlink !== undefined) {
      reportSymlink(path, symlink);
    }
  }

  const present = scanOwnedFiles(root, diagnostics, blocked);

  for (const [path, expected] of output.files) {
    if (!isOwnedOutputPath(path)) {
      diagnostics.push(`${path}: rendered output is outside the owned output trees`);
      continue;
    }
    if (findSymlinkAncestor(root, path) !== undefined) {
      continue;
    }

    let stats;
    try {
      stats = lstatSync(join(root, path));
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        const source = sourceFor(path, project, output);
        diagnostics.push(
          `${path}: missing generated output${source === undefined ? '' : ` for ${source}`}; run pnpm build`,
        );
      } else if (code === 'ENOTDIR') {
        diagnostics.push(
          `${path}: generated output path has a non-directory ancestor; remove it and run pnpm build`,
        );
      } else {
        diagnostics.push(`${path}: cannot inspect generated output: ${messageOf(error)}`);
      }
      continue;
    }

    if (stats.isSymbolicLink()) {
      continue;
    }
    if (stats.isDirectory()) {
      diagnostics.push(
        `${path}: expected generated file but found a directory; remove it and run pnpm build`,
      );
      continue;
    }
    if (!stats.isFile()) {
      diagnostics.push(
        `${path}: expected generated file but found a non-regular file; remove it and run pnpm build`,
      );
      continue;
    }

    let actual: string;
    try {
      actual = readFileSync(join(root, path), 'utf8');
    } catch (error) {
      diagnostics.push(`${path}: cannot read generated output: ${messageOf(error)}`);
      continue;
    }
    if (actual !== expected) {
      const source = sourceFor(path, project, output);
      diagnostics.push(
        `${path}: stale generated output differs from ${source ?? 'the clean build'}; run pnpm build`,
      );
    }
  }

  for (const [path, state] of present) {
    if (state === 'file' && !output.files.has(path)) {
      diagnostics.push(
        `${path}: unexpected orphan file in an owned output tree; remove it or add its source and run pnpm build`,
      );
    }
  }
}

function budgetSource(report: Report, project: Project): string {
  if (report.source === 'readme') {
    return 'README.md';
  }
  if (report.source === 'artifact') {
    const artifact = project.workflow.artifacts.find((candidate) => candidate.id === report.id);
    if (artifact === undefined) {
      return `artifact ${report.id}`;
    }
    const instruction = project.units.get(artifact.instruction.id);
    const template = project.units.get(artifact.template.id);
    const locations = [instruction?.path, template?.path].filter(
      (path): path is string => path !== undefined,
    );
    return `artifact ${report.id} (${locations.map((path) => `src/${path}`).join(', ')})`;
  }
  const unit = project.units.get(report.id);
  return unit === undefined ? report.id : `src/${unit.path} (${report.id})`;
}

function budgetDiagnostic(report: Report, project: Project): string {
  return `${budgetSource(report, project)}: ${report.metric} actual ${report.actual} exceeds limit ${report.limit} (excess ${report.excess})`;
}

/**
 * Collect every diagnostic for `root` without writing to the checkout: load the
 * authored sources, build the graph, render the clean output, compare it with
 * the owned schema and reserved documentation trees, enforce the budgets and
 * validate the copy-only OpenSpec delivery.
 */
export async function diagnose(
  root: string,
  options: { cli?: boolean } = {},
): Promise<string[]> {
  const projectRoot = resolve(root);
  const diagnostics: string[] = [];

  let project: Project;
  try {
    project = load(projectRoot);
  } catch (error) {
    diagnostics.push(`load: ${messageOf(error)}`);
    return diagnostics;
  }

  if (project.readme === undefined) {
    diagnostics.push('README.md: missing hand-authored README');
  }

  let graph: Graph;
  try {
    graph = analyze(project);
  } catch (error) {
    diagnostics.push(`graph: ${messageOf(error)}`);
    return diagnostics;
  }

  let output: Output;
  try {
    output = render(graph);
  } catch (error) {
    diagnostics.push(`render: ${messageOf(error)}`);
    return diagnostics;
  }

  try {
    compareOutputs(projectRoot, project, output, diagnostics);
  } catch (error) {
    diagnostics.push(`output comparison: ${messageOf(error)}`);
  }

  try {
    for (const report of measure(graph, output)) {
      if (report.actual > report.limit) {
        diagnostics.push(budgetDiagnostic(report, project));
      }
    }
  } catch (error) {
    diagnostics.push(`budget measurement: ${messageOf(error)}`);
  }

  try {
    diagnostics.push(...(await verifyCopy(output, options)));
  } catch (error) {
    diagnostics.push(`copy validation: ${messageOf(error)}`);
  }

  return diagnostics;
}

/**
 * Run the static acceptance check for `root` and report diagnostics to
 * standard error. Returns zero only when every stage passes.
 */
export async function check(
  root: string,
  report: DiagnosticSink = writeStderr,
  options: { cli?: boolean } = {},
): Promise<number> {
  const diagnostics = await diagnose(root, options);
  for (const diagnostic of diagnostics) {
    report(diagnostic);
  }
  return diagnostics.length === 0 ? 0 : 1;
}

function parseArguments(argv: string[]): { root: string | undefined; cli: boolean } {
  let root: string | undefined;
  let cli = true;
  for (const argument of argv) {
    if (argument === '--') {
      continue;
    }
    if (argument === '--fast') {
      cli = false;
      continue;
    }
    if (argument.startsWith('-')) {
      throw new CheckError(`unknown argument "${argument}"`);
    }
    if (root !== undefined) {
      throw new CheckError(`unexpected argument "${argument}"`);
    }
    root = argument;
  }
  return { root, cli };
}

async function runCli(argv: string[], root = process.cwd()): Promise<number> {
  const { root: argument, cli } = parseArguments(argv);
  return check(resolve(root, argument ?? '.'), writeStderr, { cli });
}

const invoked = process.argv[1];
if (invoked !== undefined && resolve(invoked) === fileURLToPath(import.meta.url)) {
  runCli(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error: unknown) => {
      process.stderr.write(`${messageOf(error)}\n`);
      process.exitCode = 1;
    },
  );
}
