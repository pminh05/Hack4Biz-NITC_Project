import { z } from 'zod';
import { CaseData } from './case.ts';
import { ParamsPatch } from './params.ts';

/** What `pnpm atom <name> --case SME0009 [--params '{…}']` hands to a block. */
export const AtomInput = z.object({
  smeId: z.string(),
  data: CaseData,
  params: ParamsPatch,
});
export type AtomInput = z.infer<typeof AtomInput>;

/** A block that runs on its own: each block's index.ts exports `atom = { name, run }`. */
export interface Atom<Out = unknown> {
  name: string;
  run(input: AtomInput): Out | Promise<Out>;
}
