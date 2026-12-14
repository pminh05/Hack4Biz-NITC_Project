import { z } from 'zod';
import { LlmCall } from './llm.ts';

/** The ten agent steps, in order (step = index + 1). Steps 2–9 are the engine blocks of P03. */
export const StepName = z.enum([
  'consent', // 1 [ASM §6.4-P3]
  'analyze', // 2 [ASM §6.2-Analyze]
  'forecast', // 3 [ASM §6.2-Forecast]
  'eligibility', // 4 [ASM §AppA]
  'feasibility', // 5 [ASM §6.2-Evaluate]
  'rank', // 6 [ASM §6.2-Evaluate]
  'gate', // 7 [ASM §2-Q4]
  'scope', // 8 [ASM §6.3]
  'recommend', // 9 [ASM §6.2-Recommend]
  'review', // 10 [ASM §6.4-P1]
]);
export type StepName = z.infer<typeof StepName>;
export const STEP_NAMES = StepName.options;

export const StepStatus = z.enum(['pending', 'running', 'done', 'failed']);
export type StepStatus = z.infer<typeof StepStatus>;

/** One step of one run: timing and a short, masked summary of what went in and out. */
export const StepTrace = z.object({
  step: z.number().int().min(1).max(10),
  name: StepName,
  ms: z.number().int().min(0),
  inputSummary: z.string(),
  outputSummary: z.string(),
  status: StepStatus,
});
export type StepTrace = z.infer<typeof StepTrace>;

export const RunStatus = z.enum(['running', 'done', 'failed']);
export type RunStatus = z.infer<typeof RunStatus>;

export const RunTrace = z.object({
  runId: z.string(),
  caseId: z.string(),
  status: RunStatus,
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().nullable(),
  steps: z.array(StepTrace),
  llmCalls: z.array(LlmCall),
  // LLM_BUDGET_USD and the spend of every run so far (the cap is shared, not per run).
  budgetUsd: z.number().min(0).optional(),
  spentUsd: z.number().min(0).optional(),
});
export type RunTrace = z.infer<typeof RunTrace>;
