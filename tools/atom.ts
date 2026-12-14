// Run one block on its own:  pnpm atom <name> --case SME0009 [--params '{"bufferDays":21}']
// List blocks:               pnpm atom --list
// A block is any packages/*/src/**/index.ts that exports `atom = { name, run }`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { ParamsPatch, type Atom } from '@biz/contracts';
import { loadCase, repoRoot } from '@biz/data';

const EXPORTS_ATOM = /export\s+(?:const|let|var|function)\s+atom\b|export\s*\{[^}]*\batom\b[^}]*\}/;

/** index.ts files under packages/<pkg>/src whose text exports `atom` (only those get imported). */
export function atomFiles(root: string): string[] {
  const packages = join(root, 'packages');
  if (!existsSync(packages)) return [];
  return readdirSync(packages).flatMap((pkg) => {
    const src = join(packages, pkg, 'src');
    if (!existsSync(src)) return [];
    return readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((f) => basename(f) === 'index.ts')
      .map((f) => join(src, f))
      .filter((f) => EXPORTS_ATOM.test(readFileSync(f, 'utf8')));
  });
}

const isAtom = (x: unknown): x is Atom =>
  typeof x === 'object' && x !== null && typeof (x as Atom).name === 'string' && typeof (x as Atom).run === 'function';

export type Found = {
  atoms: Map<string, { atom: Atom; file: string }>;
  broken: { file: string; error: string }[]; // a block that fails to load must not hide the others
};

export async function discover(root: string): Promise<Found> {
  const found: Found = { atoms: new Map(), broken: [] };
  for (const path of atomFiles(root)) {
    const file = relative(root, path);
    try {
      const { atom } = (await import(pathToFileURL(path).href)) as { atom?: unknown };
      if (!isAtom(atom)) throw new Error('atom must be { name: string, run(input) }');
      const seen = found.atoms.get(atom.name);
      if (seen) throw new Error(`atom "${atom.name}" is already defined in ${seen.file}`);
      found.atoms.set(atom.name, { atom, file });
    } catch (e) {
      found.broken.push({ file, error: e instanceof Error ? e.message.split('\n')[0]! : String(e) });
    }
  }
  return found;
}

async function main(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { list: { type: 'boolean' }, case: { type: 'string' }, params: { type: 'string' } },
  });
  const { atoms, broken } = await discover(repoRoot());
  for (const b of broken) console.error(`skipped ${b.file}: ${b.error}`);
  if (values.list) {
    if (!atoms.size) console.log('No atoms yet.');
    for (const [name, { file }] of atoms) console.log(`${name.padEnd(16)} ${file}`);
    return;
  }
  const [name] = positionals;
  if (!name || !values.case) throw new Error("Usage: pnpm atom <name> --case SME0009 [--params '{...}'] | pnpm atom --list");
  const entry = atoms.get(name);
  if (!entry) throw new Error(`Unknown atom "${name}". Run: pnpm atom --list`);
  const parsed = ParamsPatch.safeParse(values.params ? JSON.parse(values.params) : {});
  if (!parsed.success) throw new Error(`Bad --params: ${parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
  const params = parsed.data;
  // [ASM §Crit-Penalty] the block gets the data of exactly one case.
  const out = await entry.atom.run({ smeId: values.case, data: loadCase(values.case), params });
  console.log(JSON.stringify(out, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
