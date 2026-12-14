import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Evaluation, type CaseData, type ParamsPatch } from '@biz/contracts';
import { repoRoot } from '@biz/data';

// Engine results for the LLM atoms, tests and `pnpm llm:eval`: the prototype engine (matches the
// sample answers 50/50 and 684/684), loaded like ref/prototype/qa.js. P03 is porting it to
// src/steps; P05 passes the ported Evaluation to the jobs, so only dev tooling uses this file.

type Engine = { evaluate(c: unknown, d: unknown, over?: object): unknown };
let engine: Engine | undefined;

export function prototypeEvaluate(data: CaseData, params: ParamsPatch = {}): Evaluation {
  engine ??= new Function(readFileSync(join(repoRoot(), 'ref/prototype/engine_body.js'), 'utf8'))() as Engine;
  return Evaluation.parse(engine.evaluate(data.case, data, params));
}
