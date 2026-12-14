import { z } from 'zod';

/**
 * Case state, step 1 to step 10:
 * none → consented [ASM §6.4-P3] → running → draft → pending → approved | returned → running …
 * The customer sees the recommendation only when approved [ASM §6.4-P1]. "approved" means the RM
 * approved the advice, never a loan [ASM §6.4-P2].
 */
export const CaseStatus = z.enum(['none', 'consented', 'running', 'draft', 'pending', 'approved', 'returned']);
export type CaseStatus = z.infer<typeof CaseStatus>;
