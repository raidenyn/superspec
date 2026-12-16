import { DOC_TREES } from './source.ts';

/** Repository directory of the distributed schema. */
export const SCHEMA_DIR = 'openspec/schemas/superspec';
/** Repository path of the generated manifest that carries the instructions. */
export const SCHEMA_MANIFEST = `${SCHEMA_DIR}/schema.yaml`;

/** Every repository tree the build owns. */
export const OWNED_TREES = [
  SCHEMA_DIR,
  ...DOC_TREES.map((tree) => `docs/${tree}`),
] as const;

/** True only for paths inside the generated schema or reserved doc trees. */
export function isOwnedOutputPath(path: string): boolean {
  return (
    path.startsWith(`${SCHEMA_DIR}/`) ||
    DOC_TREES.some((tree) => path.startsWith(`docs/${tree}/`))
  );
}
