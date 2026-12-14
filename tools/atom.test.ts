import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { atomFiles, discover } from './atom.ts';

const root = mkdtempSync(join(tmpdir(), 'atom-'));
const put = (file: string, text: string) => {
  mkdirSync(join(root, file, '..'), { recursive: true });
  writeFileSync(join(root, file), text);
};
put('packages/agent/src/steps/forecast/index.ts', "export const atom = { name: 'forecast', run: ({ smeId }: { smeId: string }) => smeId };\n");
put('packages/agent/src/steps/forecast/helper.ts', "export const atom = { name: 'not-an-index', run: () => 0 };\n");
put('packages/data/src/index.ts', "export const loadCase = () => 'no atom here';\n");
put('packages/ui/src/index.ts', "import 'missing-package';\nexport const atom = { name: 'ui', run: () => 0 };\n");
afterAll(() => rmSync(root, { recursive: true, force: true }));
const rel = (files: string[]) => files.map((f) => f.replaceAll('\\', '/').split('/packages/')[1]);

describe('atom discovery', () => {
  it('finds only index.ts files that export atom', () => {
    expect(rel(atomFiles(root))).toEqual(['agent/src/steps/forecast/index.ts', 'ui/src/index.ts']);
  });

  it('imports them by name and reports the ones that fail to load', async () => {
    const { atoms, broken } = await discover(root);
    expect([...atoms.keys()]).toEqual(['forecast']);
    expect(await atoms.get('forecast')!.atom.run({ smeId: 'SME0009' } as never)).toBe('SME0009');
    expect(broken.map((b) => b.file.replaceAll('\\', '/'))).toEqual(['packages/ui/src/index.ts']);
  });

  it('finds nothing when there are no packages', () => {
    expect(atomFiles(join(root, 'missing'))).toEqual([]);
  });
});
