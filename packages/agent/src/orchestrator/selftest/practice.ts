// The engine against the official practice set: 50/50 cash flows [ASM §AppA-RefCash], 684/684 Appendix A
// pairs [ASM §AppA], and B(k) equal to so_du_cuoi_vnd on every case [ASM §6.4-P5]. One case per load.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { byLang, type CaseData, type Params } from '@biz/contracts';
import { datasetPath, listCases } from '@biz/data';
import { eligibility, forecast } from '../../steps/index.ts';
import { ownRows } from '../../steps/values.ts';
import type { SelfTest } from '../types.ts';

export type PracticeCheck = SelfTest & { passed: number; total: number };

/** Rows of a practice_set CSV (first columns only: ly_do may hold commas). */
function practice(file: string): Record<string, string>[] {
  const text = readFileSync(join(dirname(datasetPath()), '..', 'practice_set', file), 'utf8');
  const [head, ...lines] = text.replace(/^﻿/, '').trim().split(/\r?\n/);
  const keys = head!.split(',');
  return lines.map((l) => {
    const v = l.split(',');
    return Object.fromEntries(keys.map((k, i) => [k, v[i] ?? '']));
  });
}

const T = byLang({
  en: {
    off: 'mismatches',
    flows: ['Cash flow against the answer key', 'min B(k), lowest week, first week below zero'],
    pairs: ['Appendix A against the answer key', 'case × product pairs, column phu_hop'],
    file: ['B(k) matches so_du_cuoi_vnd', 'every case in the dataset'],
  },
  vi: {
    off: 'lệch',
    flows: ['Dòng tiền so đáp án mẫu', 'min B(k), tuần thấp nhất, tuần âm đầu'],
    pairs: ['Phụ lục A so đáp án mẫu', 'cặp hồ sơ × sản phẩm, cột phu_hop'],
    file: ['B(k) khớp so_du_cuoi_vnd', 'toàn bộ hồ sơ trong dữ liệu'],
  },
});

const check = (id: string, label: string, detail: string, passed: number, total: number, wrong: string[]): PracticeCheck => ({
  id, label, pass: total > 0 && passed === total, passed, total,
  detail: `${passed}/${total} · ${detail}${wrong.length ? ` · ${T().off}: ${wrong.slice(0, 5).join(', ')}` : ''}`,
});

/** full = false skips the 1350-case B(k) scan (about 3 s). */
export function practiceChecks(load: (caseId: string) => CaseData, P: Params, full = true): PracticeCheck[] {
  const cache = new Map<string, CaseData>();
  const get = (id: string) => cache.get(id) ?? cache.set(id, load(id)).get(id)!;
  const cf = (d: CaseData) => forecast(d.case, ownRows(d.case, d.weekly), P);

  const flows = practice('practice_t1_cashflow.csv');
  const badFlow = flows.filter((r) => {
    const f = cf(get(r.case_id!));
    return f.minB !== Number(r.so_du_thap_nhat_vnd) || f.minWeek !== Number(r.tuan_so_du_thap_nhat) || String(f.firstNeg ?? '') !== r.tuan_am_dau_tien;
  }).map((r) => r.case_id!);

  const pairs = practice('practice_t1_eligibility.csv');
  const elig = new Map<string, ReturnType<typeof eligibility>>();
  const of = (id: string) => elig.get(id) ?? elig.set(id, eligibility(get(id).case, get(id).products)).get(id)!;
  const badPair = pairs.filter((r) => Number(of(r.case_id!).find((x) => x.id === r.ma_san_pham)?.eligible) !== Number(r.phu_hop))
    .map((r) => `${r.case_id} ${r.ma_san_pham}`);

  const out = [
    check('practice-cashflow', T().flows[0]!, T().flows[1]!, flows.length - badFlow.length, flows.length, badFlow),
    check('practice-eligibility', T().pairs[0]!, T().pairs[1]!, pairs.length - badPair.length, pairs.length, badPair),
  ];
  if (full) {
    const ids = listCases().map((c) => c.sme_id);
    const badFile = ids.filter((id) => !cf(cache.get(id) ?? load(id)).fileMatch);
    out.push(check('practice-filematch', T().file[0]!, T().file[1]!, ids.length - badFile.length, ids.length, badFile));
  }
  return out;
}
