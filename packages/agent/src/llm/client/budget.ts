// LLM_BUDGET_USD, one cap for every run. A request goes out only while spent plus the calls in flight stay
// under the cap, and it holds an estimate until its real cost is known, so concurrent runs of one process
// cannot pass the cap together (at most one call crosses it, as in sequential use).
// Several instances (Vercel): before each job the orchestrator calls sync() with the spend recorded in the
// shared store (llm_calls). Calls in flight on another instance are not seen, so under heavy concurrency the
// cap can be passed by about one call per instance; that small overrun is accepted.

export type Budget = {
  readonly capUsd: number;
  spentUsd(): number;
  /** Hold a slot for one request; null when the cap is reached. Call the result once with the real cost. */
  reserve(): ((costUsd: number) => void) | null;
  /** Spend recorded by every instance (the store): spent never goes below it. */
  sync(recordedUsd: number): void;
};

/** `spentUsd`: spend already recorded (the store), so the cap survives a restart. */
export function createBudget(capUsd: number, spentUsd = 0): Budget {
  let spent = spentUsd;
  let held = 0;
  let largest = 0; // dearest call seen so far: the estimate a new call holds
  return {
    capUsd,
    spentUsd: () => spent,
    reserve() {
      if (spent + held >= capUsd) return null;
      const estimate = Math.max(largest, capUsd / 20);
      held += estimate;
      let done = false;
      return (cost) => {
        if (done) return;
        done = true;
        held -= estimate;
        spent += cost;
        largest = Math.max(largest, cost);
      };
    },
    // max: a cost settled here may not be stored yet, and the store holds what other instances spent.
    sync(recordedUsd) {
      if (Number.isFinite(recordedUsd)) spent = Math.max(spent, recordedUsd);
    },
  };
}
