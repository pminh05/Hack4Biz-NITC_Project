# forecast · step 3

Weekly cash position for 26 weeks, the factual deficit kept apart from the buffer, the need for funds and the critical date. From `cashflow` of [engine_body.js](../../../../../ref/prototype/engine_body.js). [ASM §6.2-Forecast](../../../../../docs/0.%20ASSIGNMENT.md:114), [§AppA-RefCash](../../../../../docs/0.%20ASSIGNMENT.md:216)

| In | Out |
| --- | --- |
| `forecast(c, weekly, P)`: case row, its `weekly_cashflow_forecast` rows, params | `CashFlow` = contract `Forecast` + `traced` |

- `B(0) = tien_kha_dung_vnd`, `B(k) = B(k−1) + thu(k) − chi(k)`; `fileMatch` says B(k) equals `so_du_cuoi_vnd`.
- `deficit = −min B(k)` when negative; `buffer = max(bufferDays/30 × monthly opex, bufferMin)` (ĐỀ XUẤT); `need = ⌈deficit + buffer⌉` to the million, 0 when no week is negative. `thin`: no negative week but some under the buffer, no loan proposed.
- No `ngay_chi_trong_yeu`: the first day of the first negative week, labelled ASSUMPTION.
- `traced`: `b0`, `minB`, `deficit`, `buffer`, `need`, `firstNeg`, `critical` [ASM §6.4-P5](../../../../../docs/0.%20ASSIGNMENT.md:130).

Run: `pnpm atom forecast --case SME0009` (prints the 26 weeks). Test: 50/50 [practice_t1_cashflow.csv](../../../../../H4B%20S1_Round%202_Topic%201_dataset/ai-working-capital-financing/practice_set/practice_t1_cashflow.csv) on lowest balance, its week and the first negative week.
