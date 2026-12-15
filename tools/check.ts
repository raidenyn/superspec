import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { measure, type Report } from './budget.ts';
import { verifyCopy } from './fixture.ts';
import type { Graph } from './graph.ts';
import { analyze, SCHEMA_MANIFEST } from './graph.ts';
import type { Output } from './render.ts';
import { render } from './render.ts';
import { DOC_TREES, load, type Project } from './source.ts';

/** Every repository tree the build owns and the check compares. */
const OWNED_TREES = [
  'openspec/schemas/superspec',
  ...DOC_TREES.map((tree) => `docs/${tree}`),
] as const;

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

function isOwnedPath(path: string): boolean {
  return (
    path.startsWith('openspec/schemas/superspec/') ||
    DOC_TREES.some((tree) => path.startsWith(`docs/${tree}/`))
  );
}

/** Files present in the owned trees, keyed by repository-relative path. */
function scanOwnedFiles(root: string, diagnostics: string[]): Map<string, 'file' | 'unsafe'> {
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
      diagnostics.push(`${prefix}: symbolic link inside an owned output tree`);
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
        diagnostics.push(`${path}: symbolic link inside an owned output tree`);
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
  const present = scanOwnedFiles(root, diagnostics);

  for (const [path, expected] of output.files) {
    if (!isOwnedPath(path)) {
      diagnostics.push(`${path}: rendered output is outside the owned output trees`);
      continue;
    }
    const state = present.get(path);
    if (state === 'unsafe') {
      continue;
    }
    if (state === undefined) {
      const source = sourceFor(path, project, output);
      diagnostics.push(
        `${path}: missing generated output${source === undefined ? '' : ` for ${source}`}; run pnpm build`,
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
export async function diagnose(root: string): Promise<string[]> {
  const projectRoot = resolve(root);
  const diagnostics: string[] = [];

  let project: Project;
  try {
    project = load(projectRoot);
  } catch (error) {
    diagnostics.push(`load: ${messageOf(error)}`);
    return diagnostics;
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
    diagnostics.push(...(await verifyCopy(output)));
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
): Promise<number> {
  const diagnostics = await diagnose(root);
  for (const diagnostic of diagnostics) {
    report(diagnostic);
  }
  return diagnostics.length === 0 ? 0 : 1;
}

function parseArguments(argv: string[]): string | undefined {
  let root: string | undefined;
  for (const argument of argv) {
    if (argument === '--') {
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
  return root;
}

async function runCli(argv: string[], root = process.cwd()): Promise<number> {
  const argument = parseArguments(argv);
  return check(resolve(root, argument ?? '.'));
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
