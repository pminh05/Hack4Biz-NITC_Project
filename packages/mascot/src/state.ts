import type { AvatarMood, AvatarState } from 'open-bot-avatar';

export const BIZZIZ_EVENTS = ['overview', 'analyzing', 'answering', 'awaitingReview', 'reviewed', 'blocked'] as const;
export type BizzizEvent = (typeof BIZZIZ_EVENTS)[number];
export interface BizzizLook {
  state: AvatarState;
  mood: AvatarMood;
}

const TABLE: Record<BizzizEvent, BizzizLook> = {
  overview: { state: 'idle', mood: 'neutral' }, // welcome and overview screens
  analyzing: { state: 'working', mood: 'neutral' }, // [ASM §6.2] the 10 steps are running
  answering: { state: 'thinking', mood: 'neutral' }, // chat waits for the LLM
  awaitingReview: { state: 'waiting', mood: 'neutral' }, // [ASM §6.4-P1] advice waits for the RM
  reviewed: { state: 'done', mood: 'happy' }, // [ASM §6.4-P2] the RM reviewed the advice, not a loan approval
  blocked: { state: 'blocked', mood: 'neutral' }, // error, guardrail stop, or [ASM §6.4-P3] missing consent
};

/** Bizziz's pose for an app moment. */
export function stateFor(event: BizzizEvent, { shortfall }: { shortfall?: boolean } = {}): BizzizLook {
  // [ASM §6.2-Forecast] happy only when the forecast is known to have no shortfall
  if (event === 'overview' && shortfall === false) return { state: 'idle', mood: 'happy' };
  return { ...TABLE[event] };
}
