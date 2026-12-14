// Every route of /api/v1, one per ENDPOINTS entry of @biz/contracts. None disburses, signs or approves a
// loan [ASM §6.4-P2].
import { caseRoutes } from './cases.ts';
import { opsRoutes } from './ops.ts';
import { reviewRoutes } from './review.ts';
import { runRoutes } from './runs.ts';

export const ROUTES = [...caseRoutes, ...runRoutes, ...reviewRoutes, ...opsRoutes];
