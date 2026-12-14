// QA harness: runs the same engine body the prototype embeds against the official practice set.
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const ds = process.argv[2]; // dataset dir
const body = fs.readFileSync(path.join(dir, 'engine_body.js'), 'utf8');
const E = new Function(body)();
const all = JSON.parse(fs.readFileSync(path.join(dir, 'all_cases.json'), 'utf8'));
const weeklyAll = JSON.parse(fs.readFileSync(path.join(dir, 'weekly_all.json'), 'utf8'));
const pt = JSON.parse(fs.readFileSync(path.join(dir, 'practice_tables.json'), 'utf8'));
const byId = Object.fromEntries(all.cases.map((c) => [c.case_id, c]));

function csv(f) {
  const t = fs.readFileSync(f, 'utf8').replace(/^﻿/, '').trim().split(/\r?\n/);
  const h = t[0].split(',');
  return t.slice(1).map((l) => { const v = l.split(','); return Object.fromEntries(h.map((k, i) => [k, v[i]])); });
}
const pc = csv(path.join(ds, 'practice_set/practice_t1_cashflow.csv'));
const pe = csv(path.join(ds, 'practice_set/practice_t1_eligibility.csv'));

// 1) Cash position vs practice set [ASM §AppA-RefCash]
let cfOk = 0, cfBad = [];
for (const r of pc) {
  const c = byId[r.case_id];
  const cf = E.cashflow(c, pt.weekly.filter((w) => w.sme_id === c.sme_id), E.params());
  const ok = cf.minB === Number(r.so_du_thap_nhat_vnd) && cf.minWeek === Number(r.tuan_so_du_thap_nhat) && String(cf.firstNeg ?? '') === String(r.tuan_am_dau_tien ?? '').replace(/^$/, '');
  if (ok) cfOk++; else cfBad.push([r.case_id, cf.minB, r.so_du_thap_nhat_vnd, cf.minWeek, r.tuan_so_du_thap_nhat, cf.firstNeg, r.tuan_am_dau_tien]);
}
console.log('CASHFLOW', cfOk + '/' + pc.length, cfBad.slice(0, 5));

// 2) Eligibility vs practice set phu_hop [ASM §AppA]
const prod = Object.fromEntries(all.products.map((p) => [p.ma_san_pham, p]));
let eOk = 0, eBad = [];
for (const r of pe) {
  const fails = E.appA(byId[r.case_id], prod[r.ma_san_pham]);
  const mine = fails.length === 0 ? 1 : 0;
  if (mine === Number(r.phu_hop)) eOk++; else eBad.push([r.case_id, r.ma_san_pham, r.phu_hop, r.ly_do, fails.map((f) => f.code + ' ' + f.text).join(' | ')]);
}
console.log('ELIGIBILITY', eOk + '/' + pe.length);
eBad.slice(0, 20).forEach((x) => console.log('  ', x.join(' :: ')));

// 3) Whole-file check: B(k) matches so_du_cuoi_vnd for every case [A-07]
const wk = {};
weeklyAll.forEach((w) => { (wk[w.sme_id] = wk[w.sme_id] || []).push(w); });
let fm = 0;
all.cases.forEach((c) => { if (E.cashflow(c, wk[c.sme_id] || [], E.params()).fileMatch) fm++; });
console.log('B(k) == so_du_cuoi_vnd for', fm + '/' + all.cases.length, 'cases');
fs.writeFileSync(path.join(dir, 'qa_result.json'), JSON.stringify({ cashflow: [cfOk, pc.length], eligibility: [eOk, pe.length], fileMatch: [fm, all.cases.length] }));
