import { z } from 'zod';

// The LLM only explains figures the code computed; it never computes or invents one [ASM §Crit-SD].

/** The four jobs the LLM is allowed to do. */
export const LlmJob = z.enum(['explainHealth', 'draftDossier', 'ask', 'classifyFlag']);
export type LlmJob = z.infer<typeof LlmJob>;

/** Guardrail checks: [ASM §6.4-P4] masking, [ASM §6.4-P5] numbers, [ASM §6.4-P2] banned words, JSON schema. */
export const GuardCheck = z.enum(['mask', 'numbers', 'banned', 'schema']);
export const GuardVerdict = z.object({
  pass: z.boolean(),
  failures: z.array(z.object({ check: GuardCheck, detail: z.string() })),
});
export type GuardVerdict = z.infer<typeof GuardVerdict>;

/** One LLM call, as recorded in the store. */
export const LlmCall = z.object({
  job: LlmJob,
  caseId: z.string(),
  model: z.string(),
  fallbackUsed: z.boolean(), // a fallback model answered
  mode: z.enum(['live', 'mock']),
  promptVersion: z.string(),
  tokensIn: z.number().int().min(0),
  tokensOut: z.number().int().min(0),
  costUsd: z.number().min(0),
  ms: z.number().int().min(0),
  guard: GuardVerdict,
  usedTemplate: z.boolean(), // guard failed or the call errored: the code-written sentence was used
  error: z.string().optional(),
  at: z.iso.datetime(),
});
export type LlmCall = z.infer<typeof LlmCall>;

// Job outputs (response_format JSON).

// [ASM §2-Q1] [ASM §2-Q2] short until-when, how-much, why.
export const HealthExplanation = z.object({
  title: z.string().min(1),
  sentences: z.array(z.string().min(1)).min(2).max(4),
});
export type HealthExplanation = z.infer<typeof HealthExplanation>;

// [ASM §6.2-Recommend] rationale, risks, benefits, and a draft note for the RM.
export const DossierDraft = z.object({
  rationale: z.string().min(1),
  risks: z.array(z.string()),
  benefits: z.array(z.string()),
  rmNote: z.string(),
});
export type DossierDraft = z.infer<typeof DossierDraft>;

// [ASM §2-Q3] answer plus the ids of the traced figures it quotes.
export const AskAnswer = z.object({
  answer: z.string().min(1),
  numberIds: z.array(z.string()),
});
export type AskAnswer = z.infer<typeof AskAnswer>;

// [ASM §6.4-P1] accountant flag, classified for the RM.
export const FlagCategory = z.enum(['so_lieu_sai', 'thieu_du_lieu', 'khac']);
export const FlagClass = z.object({ category: FlagCategory, summary: z.string().min(1) });
export type FlagClass = z.infer<typeof FlagClass>;
