# params · ops settings

Read and write the business parameters with a history; out of range is refused. [ASM §5.3](../../../../../docs/0.%20ASSIGNMENT.md:93) [ASM §8-D8](../../../../../docs/0.%20ASSIGNMENT.md:156)

- `currentParams(store)` = `DEFAULTS` + the last stored value of each key. `getParams` returns `{ params, defaults }`, so the console keeps no copy of the defaults.
- `setParams(ctx, patch, who)`: ops only; unknown keys and values out of range (`resolveParams`) are `INVALID_INPUT` (422); only changed keys are stored and audited. Returns the params and their impact.
- `restoreDefaults(ctx, actor)`: back to the defaults without the ops check, for the demo reset of every case; changed keys are stored and audited as above.
- `impact(ctx, P)`: for the 7 sample cases, advice type, top product and need with the defaults and with P.
- New params apply to the next run only; approved runs are frozen.

Run: `pnpm atom impact --case SME1136`.
