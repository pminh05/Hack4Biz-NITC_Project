# @biz/data

Reads the [dataset](../../H4B%20S1_Round%202_Topic%201_dataset/ai-working-capital-financing/data/working_capital.sqlite) read-only with `node:sqlite`, one case at a time. The path comes from `DATASET_PATH` in the root `.env`, relative to the repo root ([.env.example](../../.env.example)).

| Export | In | Out |
| --- | --- | --- |
| `loadCase(smeId)` | `SME0009` | `CaseData`: the case row, its `weekly`, `ar`, `ap`, `orders`, `docs`, `monthly` rows, and the 25 `products`. Unknown id: `CaseNotFoundError` |
| `listCases()` | | `CaseSummary[]` for all 1350 cases: ids, type, industry, province, advice scope. No figures |
| `openDataset(path?)` | file path | `{ loadCase, listCases, close }` on another file |
| `loadEnv()`, `datasetPath()`, `repoRoot()` | | loads the root `.env` once with `process.loadEnvFile` |

Rules:

- Every per-case query has `WHERE sme_id = ?`; `listCases` is the only read across cases [ASM §Crit-Penalty](../../docs/0.%20ASSIGNMENT.md:193).
- Company name, tax id, customer and supplier names never leave this package. `customer_code` (`KH-01`) and `supplier_code` (`NCC-01`) stand in for them, as in the prototype [ASM §6.4-P4](../../docs/0.%20ASSIGNMENT.md:129).
- The case row is exactly the row of [all_cases.json](../../ref/prototype/all_cases.json); all 1350 rows match, so no join with `sme_profiles` is needed.
- Rows keep the dataset order and the shape the prototype engine reads; B(k) comes only from `weekly` [ASM §AppA-RefCash](../../docs/0.%20ASSIGNMENT.md:216).

Run on its own:

```sh
pnpm exec tsx -e "import('@biz/data').then((d) => console.log(d.loadCase('SME0009').weekly.length))"
pnpm vitest run --project @biz/data
```

`engine-shape.test.ts` feeds `loadCase` data to the prototype engine (loaded with `new Function`, as [qa.js](../../ref/prototype/qa.js) does) and parses the result with every step schema of `@biz/contracts`.
