// Draws the arrows of a swimlane figure. Each page sets window.LINKS before loading this file:
//   { from, to, kind: 'flow' | 'x', label, fs, ts, ft, tt, mid, lx, ly }
// fs/ts: side of the box the line leaves/enters (top, bottom, left, right; guessed from positions when absent).
// ft/tt: where on that side, 0..1 (default 0.5). mid: x (or y) of the middle leg of a three-leg route; between two
// lanes, gap (0..1, default 0.5) places that leg in the space between them instead; below: px under both boxes. lg: where the label sits in that
// space (default: on the middle leg). lx/ly: label offset in px; width: wrap the label at that width.
// kind 'x' is a dashed hand-over between lanes; 'flow' a solid step arrow.
(function () {
  const fig = document.getElementById('figure');
  const base = fig.getBoundingClientRect();
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'links');
  svg.innerHTML =
    '<defs>' +
    '<marker id="ah-flow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#625E57"/></marker>' +
    '<marker id="ah-x" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#6043D4"/></marker>' +
    '</defs>';
  fig.appendChild(svg);

  const box = (id) => {
    const el = document.getElementById(id);
    if (!el) throw new Error('no box ' + id);
    const r = el.getBoundingClientRect();
    return { l: r.left - base.left, t: r.top - base.top, w: r.width, h: r.height, r: r.right - base.left, b: r.bottom - base.top };
  };
  const at = (b, side, f) => {
    if (side === 'top') return { x: b.l + b.w * f, y: b.t };
    if (side === 'bottom') return { x: b.l + b.w * f, y: b.b };
    if (side === 'left') return { x: b.l, y: b.t + b.h * f };
    return { x: b.r, y: b.t + b.h * f };
  };
  const vertical = (s) => s === 'top' || s === 'bottom';

  const laneOf = (id) => {
    const el = document.getElementById(id).closest('.lane');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { el, t: r.top - base.top, b: r.bottom - base.top };
  };
  for (const k of window.LINKS || []) {
    const A = box(k.from), B = box(k.to);
    const LA = laneOf(k.from), LB = laneOf(k.to);
    // The space between two lanes, top to bottom, when the link crosses from one to the other.
    const between = LA && LB && LA.el !== LB.el && (LA.b <= LB.t ? [LA.b, LB.t] : LB.b <= LA.t ? [LB.b, LA.t] : null);
    const inGap = (f) => (between ? between[0] + (between[1] - between[0]) * f : null);
    let fs = k.fs, ts = k.ts;
    if (!fs || !ts) {
      if (A.r <= B.l) { fs = fs || 'right'; ts = ts || 'left'; }
      else if (B.r <= A.l) { fs = fs || 'left'; ts = ts || 'right'; }
      else if (A.b <= B.t) { fs = fs || 'bottom'; ts = ts || 'top'; }
      else { fs = fs || 'top'; ts = ts || 'bottom'; }
    }
    const a = at(A, fs, k.ft ?? 0.5), b = at(B, ts, k.tt ?? 0.5);
    const isDecision = (id) => document.getElementById(id).classList.contains('decision');
    const level = !vertical(fs) && !vertical(ts) && k.ft === undefined && k.tt === undefined;
    // Into or out of a decision: the box end meets the diamond's tip, so the arrow runs straight.
    if (level && isDecision(k.from) !== isDecision(k.to)) {
      if (isDecision(k.from) && a.y > B.t + 8 && a.y < B.b - 8) b.y = a.y;
      if (isDecision(k.to) && b.y > A.t + 8 && b.y < A.b - 8) a.y = b.y;
    } else if (level && Math.abs(A.t - B.t) < 2)
      // Side by side, boxes of unequal height: the step arrow runs level, at the height of their titles.
      a.y = b.y = A.t + Math.min(40, A.h / 2, B.h / 2);
    let pts;
    if (vertical(fs) && vertical(ts)) {
      const y = k.below !== undefined ? Math.max(A.b, B.b) + k.below : k.mid ?? inGap(k.gap ?? 0.5) ?? (a.y + b.y) / 2;
      pts = Math.abs(a.x - b.x) < 1 ? [a, b] : [a, { x: a.x, y }, { x: b.x, y }, b];
    } else if (!vertical(fs) && !vertical(ts)) {
      const x = k.mid ?? (a.x + b.x) / 2;
      pts = Math.abs(a.y - b.y) < 1 ? [a, b] : [a, { x, y: a.y }, { x, y: b.y }, b];
    } else if (vertical(fs)) pts = [a, { x: a.x, y: b.y }, b];
    else pts = [a, { x: b.x, y: a.y }, b];

    const line = document.createElementNS(NS, 'polyline');
    line.setAttribute('points', pts.map((p) => `${p.x},${p.y}`).join(' '));
    line.setAttribute('fill', 'none');
    const x = k.kind === 'x';
    line.setAttribute('stroke', x ? '#6043D4' : '#625E57');
    line.setAttribute('stroke-width', x ? '1.8' : '2');
    if (x) line.setAttribute('stroke-dasharray', '6 5');
    line.setAttribute('marker-end', `url(#ah-${x ? 'x' : 'flow'})`);
    svg.appendChild(line);

    if (!k.label) continue;
    // The label sits on the longest leg, so the reader sees which line it names; between lanes, in the gap.
    let best = 0, p = pts[0], q = pts[1];
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      if (d > best) { best = d; p = pts[i - 1]; q = pts[i]; }
    }
    if (between && k.lg !== undefined) {
      const y = inGap(k.lg);
      const leg = pts.findIndex((pt, i) => i > 0 && Math.min(pt.y, pts[i - 1].y) <= y && Math.max(pt.y, pts[i - 1].y) >= y && pt.x === pts[i - 1].x);
      const x = leg > 0 ? pts[leg].x : (p.x + q.x) / 2;
      p = q = { x, y };
    } else if (between && pts.length === 2) p = q = { x: a.x, y: inGap(0.5) };
    const tag = document.createElement('div');
    tag.className = 'tag ' + (x ? 'x' : 'y');
    tag.textContent = k.label;
    if (k.width) { tag.style.whiteSpace = 'normal'; tag.style.width = k.width + 'px'; tag.style.textAlign = 'center'; }
    tag.style.left = (p.x + q.x) / 2 + (k.lx || 0) + 'px';
    tag.style.top = (p.y + q.y) / 2 + (k.ly || 0) + 'px';
    fig.appendChild(tag);
  }
  window.FIGURE_READY = true;
})();
