// `pnpm build:vercel`: the Build Output API v3 folder that `vercel deploy --prebuilt` uploads (see DEPLOY.md).
//   static/          the web app (Vite build), SPA fallback to /index.html
//   functions/api.func  the Fastify API (apps/api/src/vercel.ts) bundled by esbuild into index.mjs, with the
//                    prompts, the dataset SQLite, the practice set, and PGlite (the self-test's scratch store)
// No secret goes in: env vars are read at run time from the Vercel project settings.
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { datasetPath, repoRoot } from '@biz/data';
import { build, type Plugin } from 'esbuild';

const root = repoRoot();
const out = join(root, '.vercel', 'output'); // only output/: .vercel/project.json (the CLI's link) stays
const func = join(out, 'functions', 'api.func');
const json = (file: string, v: unknown) => writeFileSync(file, `${JSON.stringify(v, null, 2)}\n`);

/** packages/agent/src/llm/prompt.ts reads ../../prompts/ next to its source; in the bundle they sit in ./prompts/. */
const promptDir: Plugin = {
  name: 'prompt-dir',
  setup(b) {
    b.onLoad({ filter: /[\\/]packages[\\/]agent[\\/]src[\\/]llm[\\/]prompt\.ts$/ }, (args) => {
      const src = readFileSync(args.path, 'utf8');
      const from = "new URL('../../prompts/', import.meta.url)";
      if (!src.includes(from)) throw new Error(`prompt.ts no longer has ${from}: update tools/build-vercel.ts`);
      return { contents: src.replace(from, "new URL('./prompts/', import.meta.url)"), loader: 'ts' };
    });
  },
};

function size(path: string): number {
  const s = statSync(path);
  return s.isDirectory() ? readdirSync(path).reduce((n, f) => n + size(join(path, f)), 0) : s.size;
}
const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

rmSync(out, { recursive: true, force: true });
mkdirSync(func, { recursive: true });

// 1. Web: same-origin /api/v1, so the static build needs no API URL.
execSync('pnpm --filter @biz/web build', { cwd: root, stdio: 'inherit' });
cpSync(join(root, 'apps', 'web', 'dist'), join(out, 'static'), { recursive: true });

// 2. API: one ESM file. Node built-ins (node:sqlite included) stay imports; PGlite is copied whole below because
// it loads its .wasm and .data files next to its own modules.
await build({
  entryPoints: [join(root, 'apps', 'api', 'src', 'vercel.ts')],
  outfile: join(func, 'index.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  external: ['node:*', '@electric-sql/pglite'],
  // CommonJS dependencies (fastify, postgres) call require() for built-ins.
  banner: { js: "import { createRequire as __bizRequire } from 'node:module'; const require = __bizRequire(import.meta.url);" },
  plugins: [promptDir],
  legalComments: 'none',
  logLevel: 'warning',
});

// 3. Files the API reads at run time, at the paths vercel.ts and @biz/data expect.
cpSync(join(root, 'packages', 'agent', 'prompts'), join(func, 'prompts'), { recursive: true, filter: (f) => !/\.(test|spec)\./.test(f) });
const dataset = datasetPath();
cpSync(dataset, join(func, 'dataset', 'data', 'working_capital.sqlite'));
cpSync(join(dirname(dataset), '..', 'practice_set'), join(func, 'dataset', 'practice_set'), { recursive: true, filter: (f) => !f.endsWith('.md') });
const pglite = realpathSync(join(root, 'packages', 'agent', 'node_modules', '@electric-sql', 'pglite'));
cpSync(pglite, join(func, 'node_modules', '@electric-sql', 'pglite'), { recursive: true, filter: (f) => !/\.(map|d\.c?ts)$/.test(f) });
// @biz/data finds "the repo root" by this file: in the function, that is the function folder (no .env there).
writeFileSync(join(func, 'pnpm-workspace.yaml'), '# Marks the function folder as the root for @biz/data (repoRoot). Not a workspace.\n');

// 4. Function and routing config (Build Output API v3).
json(join(func, '.vc-config.json'), {
  runtime: 'nodejs24.x', // node:sqlite without a flag
  handler: 'index.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false, // Fastify reads the raw request
  maxDuration: 300, // a run continues after its response (waitUntil); LLM fallbacks can take minutes
  regions: ['sin1'], // next to Supabase ap-southeast-1
});
json(join(out, 'config.json'), {
  version: 3,
  routes: [
    { src: '^/assets/(.*)$', headers: { 'cache-control': 'public, max-age=31536000, immutable' }, continue: true },
    { src: '^/api/(.*)$', dest: '/api?__path=$1' }, // vercel-url.ts gives the API its original URL back
    { handle: 'filesystem' },
    { src: '^/(.*)$', dest: '/index.html' }, // client routes (/app/...) load the SPA
  ],
});

const total = size(func);
console.log(`\n.vercel/output ready: static ${mb(size(join(out, 'static')))}, api.func ${mb(total)} unzipped (limit 250 MB)`);
console.log(`  index.mjs ${mb(size(join(func, 'index.mjs')))}, dataset ${mb(size(join(func, 'dataset')))}, pglite ${mb(size(join(func, 'node_modules')))}`);
if (total > 250 * 1024 * 1024) throw new Error('api.func is over the 250 MB function limit');
