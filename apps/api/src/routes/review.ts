// Step 10, the RM: approve the advice (never a loan [ASM §6.4-P2]) or return it with a reason, and the
// note to the customer, logged as an edit with before, after, who and when [ASM §6.4-P1].
import { route } from '../route.ts';

export const reviewRoutes = [
  // approve → the SME side sees the dossier; return → REASON_REQUIRED without a reason, else Bizziz reruns
  route('review', ['CONSENT_REQUIRED', 'INVALID_STATE', 'REASON_REQUIRED', 'NOT_FOUND'], (o, { params, body, role }) =>
    o.review(params.id, body, role)),
  route('note', ['CONSENT_REQUIRED', 'INVALID_STATE', 'NOT_FOUND'], (o, { params, body, role }) => o.note(params.id, body.note, role)),
];
