// app.sqlite tables: the 7 of ref/prototype/canvas/Contract.dc.html plus llm_calls and step_traces.
// Hard rules live in triggers, so no code path can break them:
// - audit (and every other log table) is append-only;
// - an approved run and its step traces never change again [ASM §6.4-P1].

const APPEND_ONLY = ['audit', 'reviews', 'edits', 'params', 'llm_calls'];

const appendOnly = (t: string) => `
CREATE TRIGGER IF NOT EXISTS ${t}_no_update BEFORE UPDATE ON ${t} BEGIN SELECT RAISE(ABORT, '${t} is append-only'); END;
CREATE TRIGGER IF NOT EXISTS ${t}_no_delete BEFORE DELETE ON ${t} BEGIN SELECT RAISE(ABORT, '${t} is append-only'); END;`;

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS case_state (
  case_id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  consent_at TEXT,
  scopes TEXT,
  submit_date TEXT NOT NULL DEFAULT '',
  run_id TEXT,
  done_run_id TEXT,
  rm_note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS runs (
  run_id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL,
  status TEXT NOT NULL,
  origin TEXT NOT NULL,
  prev_status TEXT NOT NULL,
  params TEXT NOT NULL,
  result_json TEXT,
  explanation_json TEXT,
  draft_json TEXT,
  type TEXT,
  need REAL,
  top_id TEXT,
  error TEXT,
  created_at TEXT NOT NULL,
  finished_at TEXT,
  review TEXT,
  approved_at TEXT,
  approved_by TEXT,
  rm_note TEXT
);
CREATE INDEX IF NOT EXISTS runs_by_case ON runs (case_id, created_at);
CREATE TABLE IF NOT EXISTS step_traces (
  run_id TEXT NOT NULL,
  step INTEGER NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL,
  ms INTEGER NOT NULL DEFAULT 0,
  input_summary TEXT NOT NULL DEFAULT '',
  output_summary TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (run_id, step)
);
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL, run_id TEXT NOT NULL,
  action TEXT NOT NULL, reason TEXT NOT NULL DEFAULT '', actor TEXT NOT NULL, at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS edits (
  id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL, run_id TEXT,
  field TEXT NOT NULL, before_text TEXT NOT NULL, after_text TEXT NOT NULL, actor TEXT NOT NULL, at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS flags (
  flag_id TEXT PRIMARY KEY, case_id TEXT NOT NULL, run_id TEXT,
  text TEXT NOT NULL, category TEXT, summary TEXT, actor TEXT NOT NULL, at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, actor TEXT NOT NULL, role TEXT NOT NULL,
  case_id TEXT, action TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS params (
  id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT NOT NULL, value TEXT NOT NULL, changed_by TEXT NOT NULL, at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS llm_calls (
  id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL, run_id TEXT, job TEXT NOT NULL,
  cost_usd REAL NOT NULL, call_json TEXT NOT NULL, at TEXT NOT NULL
);
${APPEND_ONLY.map(appendOnly).join('\n')}
CREATE TRIGGER IF NOT EXISTS runs_frozen_update BEFORE UPDATE ON runs WHEN OLD.approved_at IS NOT NULL
  BEGIN SELECT RAISE(ABORT, 'an approved run is frozen'); END;
CREATE TRIGGER IF NOT EXISTS runs_frozen_delete BEFORE DELETE ON runs WHEN OLD.approved_at IS NOT NULL
  BEGIN SELECT RAISE(ABORT, 'an approved run is frozen'); END;
CREATE TRIGGER IF NOT EXISTS steps_frozen_update BEFORE UPDATE ON step_traces
  WHEN (SELECT approved_at FROM runs WHERE run_id = OLD.run_id) IS NOT NULL
  BEGIN SELECT RAISE(ABORT, 'an approved run is frozen'); END;
CREATE TRIGGER IF NOT EXISTS steps_frozen_delete BEFORE DELETE ON step_traces
  WHEN (SELECT approved_at FROM runs WHERE run_id = OLD.run_id) IS NOT NULL
  BEGIN SELECT RAISE(ABORT, 'an approved run is frozen'); END;
`;
