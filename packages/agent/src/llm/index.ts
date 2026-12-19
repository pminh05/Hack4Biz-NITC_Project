// LLM layer of Bizziz (P04): OpenRouter client, guard, and the four jobs the LLM may do.
// The LLM explains figures the code computed; it never computes one [ASM §Crit-SD].
export { createBudget, createLlm, llmConfig, type Budget, type ChatReply, type ChatRequest, type Llm, type LlmConfig, type LlmOptions, type Message } from './client/index.ts';
export {
  checkBanned, checkCodes, checkNumbers, DISCLAIMER, disclaimer, fold, guardText, leaks, mask, maskDict, withDisclaimer,
  type GuardOptions, type MaskDict, type NumberLike,
} from './guard/index.ts';
export { brief, dossierFacts, healthFacts, type DossierInput, type Fact, type HealthInput } from './facts.ts';
export { loadPrompt, type Prompt, type PromptId } from './prompt.ts';
export { runJob, type JobContext, type JobResult, type JobSpec } from './job.ts';
export { explainHealth, healthTemplate } from './explain-health/index.ts';
export { draftDossier, dossierTemplate } from './draft-dossier/index.ts';
export { ask, askTools, AWAITING_RM, intentOf, visibleFacts, type AskInput, type AskResult, type AskView } from './ask/index.ts';
export { classifyFlag, flagTemplate } from './classify-flag/index.ts';
