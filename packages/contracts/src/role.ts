import { z } from 'zod';

/**
 * Who is acting. owner and accountant are the SME side (customer app); rm is the VPBank
 * relationship manager who reviews the advice [ASM §6.4-P1]; ops runs parameters and tests.
 */
export const Role = z.enum(['owner', 'accountant', 'rm', 'ops']);
export type Role = z.infer<typeof Role>;
