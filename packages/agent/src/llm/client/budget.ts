// LLM_BUDGET_USD, one cap for every run of the process. A request goes out only while spent plus the calls
// in flight stay under the cap, and it holds an estimate until its real cost is known, so concurrent runs
// cannot pass the cap together (at most one call crosses it, as in sequential use).

export type Budget = {
  readonly capUsd: number;
  spentUsd(): number;
  /** Hold a slot for one request; null when the cap is reached. Call the result once with the real cost. */
  reserve(): ((costUsd: number) => void) | null;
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
  };
}
