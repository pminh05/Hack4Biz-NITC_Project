// Drives the Main artboard logic outside the canvas runtime.
const fs = require('fs');
const B = __dirname + '/';
const src = fs.readFileSync(B + 'main_script.js', 'utf8');
const tpl = fs.readFileSync(B + 'main_tpl.html', 'utf8');
class DCLogic { constructor(props) { this.props = props || {}; this.state = {}; } setState(p) { const v = typeof p === 'function' ? p(this.state) : p; this.state = Object.assign({}, this.state, v); } }
const Component = new Function('DCLogic', 'setInterval', 'clearInterval', src + '\nreturn Component;')(DCLogic, (f) => ({ f }), () => {});
const markup = tpl.slice(tpl.indexOf('<x-dc>'), tpl.indexOf('</x-dc>'));
const errors = [];
let unresolved = new Map();
function get(o, path) { return path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o); }
// walk markup with sc-for and sc-if scopes
function checkHoles(vals, tag) {
  const re = /<sc-for list="\{\{([\w.]+)\}\}" as="(\w+)"[^>]*>|<\/sc-for>|<sc-if value="\{\{([\w.]+)\}\}"[^>]*>|<\/sc-if>|\{\{\s*([\w.$]+)\s*\}\}/g;
  const scopes = [{}]; const ifs = []; let m;
  const resolve = (p) => { const head = p.split('.')[0]; for (let i = scopes.length - 1; i >= 0; i--) if (head in scopes[i]) return get(scopes[i], p); return get(vals, p); };
  while ((m = re.exec(markup))) {
    const live = ifs.every(Boolean);
    if (m[1]) { const list = resolve(m[1]); if (live && !Array.isArray(list)) note(tag, m[1] + ' (list not array)'); const sc = {}; sc[m[2]] = Array.isArray(list) && list.length ? list[0] : undefined; sc.__empty = !(Array.isArray(list) && list.length); scopes.push(sc); ifs.push(!sc.__empty); }
    else if (m[0] === '</sc-for>') { scopes.pop(); ifs.pop(); }
    else if (m[3]) { const v = resolve(m[3]); if (live && v === undefined) note(tag, m[3] + ' (if undefined)'); ifs.push(!!v); }
    else if (m[0] === '</sc-if>') ifs.pop();
    else if (m[4]) { if (/^(true|false|\d+)$/.test(m[4])) continue; const v = resolve(m[4]); if (live && (v === undefined || v === null || (typeof v === 'number' && isNaN(v)))) note(tag, m[4]); if (live && typeof v === 'string' && /undefined|NaN|\[object/.test(v)) note(tag, m[4] + ' = "' + v + '"'); }
  }
}
function note(tag, p) { if (!unresolved.has(p)) unresolved.set(p, new Set()); unresolved.get(p).add(tag); }
const c = new Component(process.env.LAYOUT ? { layout: process.env.LAYOUT } : {});
const V = () => { try { return c.renderVals(); } catch (e) { errors.push(JSON.stringify({ role: c.state.role, kh: c.state.kh, rm: c.state.rm, ops: c.state.ops, caseId: c.state.caseId }) + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); return null; } };
function check(tag) { const v = V(); if (v) checkHoles(v, tag); return v; }
// finish agent run synchronously
function drain() { let guard = 0; while (c._t && guard++ < 20) c._t.f(); }
const ids = ['SME0009', 'SME1091', 'SME0007', 'SME1136', 'SME1123', 'SME0119', 'SME1301'];
const summary = {};
for (const id of ids) {
  c.state = c.seed(); c._t = null;
  let v = V(); v.demo.pickCase({ target: { value: id } }); v = check(id + ' welcome');
  if (c.state.caseId !== id) errors.push(id + ' pickCase failed');
  if (!v.app.s.welcome && !c.state.cs[id].consentAt) errors.push(id + ' should open on welcome, got ' + c.state.kh);
  // gated screens before consent fall back
  for (const k of ['home', 'cash', 'plan', 'docs', 'ask', 'check']) { v.app.go[k](); v = check(id + ' early ' + k); if (!c.state.cs[id].consentAt && (v.app.s.home || v.app.s.plan || v.app.s.docs)) errors.push(id + ' ' + k + ' open before consent'); }
  v.app.go.connect(); v = check(id + ' connect');
  if (!v.app.connect.done) {
    v.app.connect.toggleUse(); v = check(id + ' data use');
    v.app.connect.sources[2].tog({ target: { checked: false } }); v = check(id + ' connect off');
    if (v.app.connect.canGive || !v.app.connect.blocked) errors.push(id + ' consent gate failed');
    v.app.connect.sources[2].tog({ target: { checked: true } }); v = V();
    if (!v.app.connect.canGive) errors.push(id + ' cannot give after all on');
    v.app.connect.give(); v = check(id + ' after give');
    if (!v.app.s.check) errors.push(id + ' expected check after consent, got ' + c.state.kh);
  }
  v.app.go.check(); v = check(id + ' check');
  v.app.check.rows.forEach((r) => r.v.open()); v = check(id + ' check trace'); v.trace.close(); v = V();
  if (c.state.cs[id].run !== 'done') {
    v.app.check.toggleFlag(); v = V(); v.app.check.setFlag({ target: { value: 'Phải thu KH-01 cần kiểm lại' } }); v = V(); v.app.check.sendFlag(); v = V();
    v.app.check.setSubmit({ target: { value: '' } }); v = V();
    v.app.check.start(); v = check(id + ' analyzing');
    if (!v.app.s.analyzing) errors.push(id + ' expected analyzing, got ' + c.state.kh);
    c._t && c._t.f(); c._t && c._t.f(); check(id + ' analyzing mid');
    drain(); v = check(id + ' after run');
    if (!v.app.s.home) errors.push(id + ' expected home after run, got ' + c.state.kh);
  }
  for (const k of ['home', 'cash', 'plan', 'ask']) { v.app.go[k](); v = check(id + ' tab ' + k); }
  v.app.go.cash(); v = V(); v.app.cash.tiles.forEach((t) => t.f.open()); v = V(); v.app.cash.toggleWeeks(); v = check(id + ' all weeks'); v.app.cash.weeks.slice(0, 3).forEach((w) => w.open()); v = V(); v.trace.close(); v = V(); v.app.cash.toggleWeeks(); v = V();
  v.app.go.ask(); v = V(); for (let i = 0; i < 6; i++) { V().app.ask.chips[i].pick(); check(id + ' ask'); } v = V();
  v.app.go.home(); v = V(); v.app.ask.homeChips[0].pick(); v = check(id + ' home chips');
  const st0 = c.state.cs[id].status;
  v.app.go.docs(); v = check(id + ' docs early');
  if (st0 !== 'approved' && (v.app.s.docs || v.app.plan.ready)) errors.push(id + ' plan/docs visible before approval (' + st0 + ')');
  v.app.go.plan(); v = check(id + ' plan wait');
  if (st0 !== 'approved' && !v.app.plan.wait) errors.push(id + ' plan not waiting before approval');
  if (st0 === 'returned') { v.app.plan.rerun(); drain(); v = check(id + ' rerun from kh'); }
  // guide
  v.guide.steps.forEach((g) => { if (!g.label) errors.push(id + ' guide label'); });
  if (v.ui.framed && c.state.cs[id].status === 'pending' && !v.guide.needRM) errors.push(id + ' guide should point to RM');
  // RM flow
  v.tabs[1].pick(); v = check(id + ' rm r1');
  v.rmFilters.forEach((f) => { f.pick(); check(id + ' rm filter'); });
  v = V(); v.rmFilters[0].pick(); v = V();
  v.queue.find((q) => q.id === id).open(); v = check(id + ' rm r2');
  if (v.ui.mobile) {
    if (!v.r2Tabs || v.r2Tabs.length !== 3) errors.push(id + ' r2 tabs missing on mobile');
    for (const k of [1, 2, 0]) { v.r2Tabs[k].pick(); v = check(id + ' r2 tab ' + k); const shown = [v.scr.health, v.scr.reco, v.scr.docs || v.scr.plan].filter(Boolean).length; if (c.state.cs[id].run === 'done' && shown !== 1) errors.push(id + ' r2 tab ' + k + ' shows ' + shown + ' sections'); }
  } else if (c.state.cs[id].run === 'done' && !(v.scr.health && v.scr.reco)) errors.push(id + ' desktop r2 should show all sections');
  if (c.state.cs[id].status === 'returned') { v.r2.rerun(); drain(); v = check(id + ' r2 rerun'); }
  if (v.r2.canAct) {
    v.r2.toggleReturn(); v = V(); v.r2.setReturn({ target: { value: 'abc' } }); v = V(); if (!v.r2.cannotReturn) errors.push(id + ' short return reason allowed');
    v.r2.setReturn({ target: { value: '' } }); v = V(); v.r2.toggleReturn(); v = V();
    v.r2.setNote({ target: { value: 'Nên gặp chuyên viên trước ngày 10/12' } }); v = V(); v.r2.saveNote(); v = check(id + ' r2 note');
    if (!v.r2.hasEdits) errors.push(id + ' edit not logged');
    v.r2.approve();
  }
  v = check(id + ' r2 approved');
  v.preview.open(); v = check(id + ' preview -> kh');
  if (!v.isKH || !v.app.s.plan) errors.push(id + ' preview should open customer plan');
  // back to customer
  v.tabs[1].pick(); v = V(); v.tabs[0].pick(); v = check(id + ' kh after approve');
  if (!v.app.s.plan || !v.app.plan.ready) errors.push(id + ' expected ready plan after approve, got ' + c.state.kh);
  for (let i = 0; i < 6; i++) { V().app.ask.chips[i].pick(); check(id + ' ask2'); } v = V();
  if (v.app.ask.chat.length < 6) errors.push(id + ' ask chat has ' + v.app.ask.chat.length);
  v.app.ask.chat.forEach((m) => { if (!m.a) errors.push(id + ' empty answer for ' + m.q); });
  v.app.go.plan(); v = V();
  if (v.app.plan.offer) v.app.plan.offer.amountF.open();
  v.app.plan.toggleExcluded(); v = check(id + ' excluded'); v.app.plan.toggleExcluded(); v = V();
  v.app.plan.askWhy(); v = check(id + ' ask why'); v.app.go.plan(); v = V();
  v.app.go.docs(); v = check(id + ' docs');
  if (!v.app.s.docs) errors.push(id + ' docs did not open after approval');
  if (v.app.docs.isLoan) { const before = v.app.docs.readyN; const t = v.app.docs.docs.find((d) => d.canTog); if (t) { t.tog(); v = check(id + ' doc tog'); if (v.app.docs.readyN !== before + 1) errors.push(id + ' doc toggle not counted'); } v.app.docs.share(); v = check(id + ' share'); if (!v.toast.show) errors.push(id + ' share no toast'); v.toast.close(); }
  else { const a = v.app.docs.acts[0]; if (a) { a.tog(); v = check(id + ' act tog'); if (v.app.docs.actsN !== 1) errors.push(id + ' act toggle not counted'); } }
  v = V(); v.app.go.home(); v = check(id + ' home approved');
  if (v.ui.framed && !v.guide.allDone) errors.push(id + ' guide not done: ' + v.guide.steps.filter((g) => !g.done).map((g) => g.label).join(', '));
  // frames
  v.demo.frames.forEach((f) => { f.pick(); check(id + ' frame ' + f.label); });
  v = V(); v.demo.frames[0].pick(); v = V();
  const r = c.eng().evaluate(c.ds().cases.find((x) => x.case_id === id), c.ds(), {});
  v.app.go.plan(); v = V();
  summary[id] = { type: v.app.plan.type, title: v.app.plan.title || (v.app.plan.offer && v.app.plan.offer.name + ' ' + v.app.plan.offer.amount), top: r.top && r.top.id, alert: v.app.home.alert.title, docs: v.app.docs.isLoan ? v.app.docs.readyN + '/' + v.app.docs.total : 'plan ' + v.app.docs.actsTotal, others: v.app.plan.others.length };
}
// ops
c.state = c.seed();
let v = V(); v.tabs[2].pick(); v = check('ops params');
v.opsP.params.forEach((p) => p.options.forEach((o) => { o.pick(); check('ops ' + p.label + ' ' + o.label); }));
v = V(); const impact = v.opsP.impact.map((x) => x.id + ':' + x.diff); v.opsP.reset(); v = V();
// specific: submit 15/12 makes S4 late
v.opsP.params.find((p) => p.label.indexOf('Ngày nộp') === 0).options[2].pick(); v = V();
const s4late = v.opsP.impact.find((x) => x.id === 'SME1136');
v.opsP.reset(); v = V();
v.onav.tests.go(); v = check('ops tests');
const tests = v.opsT.tests.map((t) => t.code + ' ' + t.label + ' | ' + t.detail);
v.onav.log.go(); v = check('ops log');
v.reset(); V();
console.log('ERRORS', errors.length); errors.slice(0, 20).forEach((e) => console.log(' ', e));
console.log('UNRESOLVED', unresolved.size); [...unresolved].slice(0, 40).forEach(([p, t]) => console.log(' ', p, '<-', [...t].slice(0, 3).join(', ')));
console.log(JSON.stringify(summary, null, 1));
console.log('impact after last option', impact.join(' '));
console.log('S4 submit 15/12:', JSON.stringify(s4late));
console.log(tests.join('\n'));
