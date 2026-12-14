import { existsSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The repo root: the nearest folder above `from` that holds pnpm-workspace.yaml. */
export function repoRoot(from = dirname(fileURLToPath(import.meta.url))): string {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'pnpm-workspace.yaml'))) return dir;
    if (dirname(dir) === dir) throw new Error(`pnpm-workspace.yaml not found above ${from}`);
  }
}

let loaded = false;

/** Load the root .env once with Node's built-in loader. Variables already set in the environment are kept. */
export function loadEnv(): void {
  if (loaded) return;
  loaded = true;
  const file = join(repoRoot(), '.env');
  if (existsSync(file)) process.loadEnvFile(file);
}

/** DATASET_PATH from .env, resolved against the repo root. */
export function datasetPath(): string {
  loadEnv();
  const path = process.env.DATASET_PATH;
  if (!path) throw new Error('DATASET_PATH is not set: copy .env.example to .env');
  return isAbsolute(path) ? path : resolve(repoRoot(), path);
}
