# analyze · step 2

The case's position and the named causes of the cash gap, each with its evidence in the data. From `buildCtx`, `analysis`, `causes` of [engine_body.js](../../../../../ref/prototype/engine_body.js). [ASM §6.2-Analyze](../../../../../docs/0.%20ASSIGNMENT.md:113)

| In | Out |
| --- | --- |
| `analyze(data, cf)`: `CaseData` and the forecast (causes look at the shortage window) | `{ ctx, an, causes }` = contract `Analysis`, `an.traced` added |

- `ctx`: open receivables and payables, the confirmed receivable matching `cong_no_xac_nhan_vnd`, the funded order, export documents.
- `an`: indicators of [4. DATA_MAPPING](../../../../../docs/4.%20DATA_MAPPING.md) section 5: margins, receivables and payables (open, overdue), DSO, DPO, limit use, CIC, collateral, customer concentration, loss-making orders, 12 months.
- `causes`: late collection, spending ahead of an order, stocking before the season, payables bunched in the gap, structural margin, loss orders, limit almost used; each `{ k, ev, src }`.
- `an.traced`: `arOpen`, `apOpen`, `unused`, `debt` [ASM §6.4-P5](../../../../../docs/0.%20ASSIGNMENT.md:130).

Run: `pnpm atom analyze --case SME0009`.
