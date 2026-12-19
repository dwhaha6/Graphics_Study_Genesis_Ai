'use strict';
/* ================= 공통 도구 ================= */
const NS = 'http://www.w3.org/2000/svg';
function E(tag, a, p, txt) { const e = document.createElementNS(NS, tag); if (a) for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); if (txt != null) e.textContent = txt; return e; }
function H(tag, a, p, html) { const e = document.createElement(tag); if (a) for (const k in a) { if (k === 'class') e.className = a[k]; else if (k === 'style') e.style.cssText = a[k]; else e.setAttribute(k, a[k]); } if (p) p.appendChild(e); if (html != null) e.innerHTML = html; return e; }
function SVG(host, w, h) { host.innerHTML = ''; return E('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: 'dsvg' }, host); }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function f(v, d = 2) { if (!isFinite(v)) return '—'; const r = Math.abs(v) < 0.5 * Math.pow(10, -d) ? 0 : v; return r.toFixed(d); }
function nice(r, n) { const raw = r / n, p = Math.pow(10, Math.floor(Math.log10(raw))), q = raw / p; return (q < 1.5 ? 1 : q < 3 ? 2 : q < 7 ? 5 : 10) * p; }
function ticks(a, b, n) { const s = nice(b - a, n || 5); const o = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + 1e-9 * Math.abs(s); v += s) o.push(+v.toPrecision(12)); return { s, o }; }
function tfmt(v, s) { const d = Math.max(0, -Math.floor(Math.log10(s) + 1e-9)); return v.toFixed(Math.min(d, 4)); }
function tex(el, s, disp) { if (window.katex) { try { katex.render(s, el, { throwOnError: false, displayMode: !!disp, strict: 'ignore' }); return; } catch (e) { } } el.textContent = s; }
// 아래첨자 라벨: parts = ['횡오차 e', ['y'], ' (m)']
function lab(g, x, y, parts, a) { const t = E('text', Object.assign({ x, y }, a || {}), g); for (const p of parts) { if (Array.isArray(p)) E('tspan', { 'baseline-shift': 'sub', 'font-size': '0.75em' }, t, p[0]); else if (typeof p === 'object' && p.sup) E('tspan', { 'baseline-shift': 'super', 'font-size': '0.75em' }, t, p.sup); else E('tspan', {}, t, p); } return t; }
function arrowDef(svg, id, color) { const d = E('defs', {}, svg); const m = E('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, d); E('path', { d: 'M0,0 L10,5 L0,10 z', fill: color }, m); return `url(#${id})`; }
let CPN = 0;
class Plot {
  constructor(svg, o) {
    this.svg = svg; this.o = Object.assign({ xn: 5, yn: 4, xl: '', yl: '' }, o);
    this.ax = E('g', {}, svg); const id = 'cp' + (CPN++); const d = E('defs', {}, svg); const cp = E('clipPath', { id }, d);
    E('rect', { x: o.x, y: o.y, width: o.w, height: o.h }, cp);
    this.bg = E('g', { 'clip-path': `url(#${id})` }, svg);
    this.dg = E('g', { 'clip-path': `url(#${id})` }, svg); this.og = E('g', {}, svg); this.set(o.xr, o.yr);
  }
  set(xr, yr) { this.xr = xr.slice(); this.yr = yr.slice(); this.axes(); }
  X(v) { const o = this.o; return o.x + (v - this.xr[0]) / (this.xr[1] - this.xr[0]) * o.w; }
  Y(v) { const o = this.o; return o.y + o.h - (v - this.yr[0]) / (this.yr[1] - this.yr[0]) * o.h; }
  ix(px) { const o = this.o; return this.xr[0] + (px - o.x) / o.w * (this.xr[1] - this.xr[0]); }
  iy(py) { const o = this.o; return this.yr[0] + (o.y + o.h - py) / o.h * (this.yr[1] - this.yr[0]); }
  axes() {
    const g = this.ax, o = this.o; g.innerHTML = '';
    E('rect', { x: o.x, y: o.y, width: o.w, height: o.h, fill: '#fff', stroke: '#cfd5dc' }, g);
    const tx = ticks(this.xr[0], this.xr[1], o.xn), ty = ticks(this.yr[0], this.yr[1], o.yn);
    for (const v of tx.o) { const x = this.X(v); E('line', { x1: x, x2: x, y1: o.y, y2: o.y + o.h, stroke: '#eef0f3' }, g); if (!o.noxt) E('text', { x, y: o.y + o.h + 15, 'text-anchor': 'middle', class: 'tk' }, g, tfmt(v, tx.s)); }
    for (const v of ty.o) { const y = this.Y(v); E('line', { x1: o.x, x2: o.x + o.w, y1: y, y2: y, stroke: '#eef0f3' }, g); if (!o.noyt) E('text', { x: o.x - 6, y: y + 4, 'text-anchor': 'end', class: 'tk' }, g, tfmt(v, ty.s)); }
    if (this.yr[0] < 0 && this.yr[1] > 0) { const y = this.Y(0); E('line', { x1: o.x, x2: o.x + o.w, y1: y, y2: y, stroke: '#adb5bd' }, g); }
    if (o.zx && this.xr[0] < 0 && this.xr[1] > 0) { const x = this.X(0); E('line', { x1: x, x2: x, y1: o.y, y2: o.y + o.h, stroke: '#adb5bd' }, g); }
    if (o.xl) E('text', { x: o.x + o.w / 2, y: o.y + o.h + 32, 'text-anchor': 'middle', class: 'al' }, g, o.xl);
    if (o.yl) { const yx = o.x - (o.ylo || 42); E('text', { x: yx, y: o.y + o.h / 2, 'text-anchor': 'middle', class: 'al', transform: `rotate(-90 ${yx} ${o.y + o.h / 2})` }, g, o.yl); }
    if (o.title) { if (Array.isArray(o.title)) lab(g, o.x, o.y - 7, o.title, { class: 'lb', fill: '#1f2328' }); else E('text', { x: o.x, y: o.y - 7, class: 'lb', fill: '#1f2328' }, g, o.title); }
  }
  clear() { this.dg.innerHTML = ''; this.og.innerHTML = ''; }
  d(pts) { let s = ''; let pen = false; for (const p of pts) { if (!p || !isFinite(p[1]) || !isFinite(p[0])) { pen = false; continue; } const yy = clamp(this.Y(p[1]), -5000, 5000); s += (pen ? 'L' : 'M') + this.X(p[0]).toFixed(1) + ',' + yy.toFixed(1); pen = true; } return s; }
  line(pts, a, g) { return E('path', Object.assign({ d: this.d(pts), fill: 'none', 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, a), g || this.dg); }
  dot(x, y, a, g) { return E('circle', Object.assign({ cx: this.X(x), cy: clamp(this.Y(y), -5000, 5000), r: 4 }, a), g || this.dg); }
}
function svgPt(svg, ev) { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
function drag(el, svg, cb, start) {
  el.addEventListener('pointerdown', ev => {
    ev.preventDefault(); ev.stopPropagation(); el.setPointerCapture(ev.pointerId); if (start) start(svgPt(svg, ev));
    const mv = e => cb(svgPt(svg, e), e);
    const up = () => { try { el.releasePointerCapture(ev.pointerId); } catch (e) { } el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
}
const q = (sl, s) => sl.querySelector(s);
const C = (sl, n) => sl.querySelector(`[data-c="${n}"]`);
const O = (sl, n, t) => { const o = sl.querySelector(`[data-o="${n}"]`); if (o) o.textContent = t; };
const KK = (sl, n) => sl.querySelector(`[data-k="${n}"]`);
function loop(fn) { let id = null, last = null; const tick = ts => { if (last == null) last = ts; const dt = Math.min(0.05, (ts - last) / 1000); last = ts; if (fn(dt) === false) { id = null; last = null; return; } id = requestAnimationFrame(tick); }; return { start() { if (id == null) { last = null; id = requestAnimationFrame(tick); } }, stop() { if (id != null) cancelAnimationFrame(id); id = null; last = null; }, get on() { return id != null; } }; }
const COL = { b: '#1f6feb', o: '#e8590c', g: '#2b8a3e', r: '#c92a2a', v: '#7048e8', gray: '#868e96', ink: '#1f2328' };
// 표 2-4
const TAB = { V: [2, 4, 6, 8, 10, 12, 14], KR: [0.68, 1.26, 1.76, 2.18, 2.52, 2.78, 2.97], TR: [0.103, 0.096, 0.091, 0.0857, 0.081, 0.075, 0.069], TH: [0.014, 0.010, 0.009, 0.007, 0.006, 0.006, 0.005] };
function interp(xs, ys, x) { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) { const r = (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[i - 1] + r * (ys[i] - ys[i - 1]); } return ys[ys.length - 1]; }

const DEMO = {};

/* ================= 1. 자전거 모델 ================= */
DEMO.bike = function (sl) {
  const W = 700, Hh = 510, VH = 312, S = 11, L = 2.7;
  // 식별 결과(논문 2.2.6, 표 2-4): 속도 루프와 속도별 조향 루프
  const FT = DATA.step.fits, SV = [2, 4, 6, 8, 10, 12, 14];
  const KV = FT['8'].lon.K, TV = FT['8'].lon.tau;
  const KRs = SV.map(v => FT[v].lat.K), TRs = SV.map(v => FT[v].lat.tau), THs = SV.map(v => FT[v].lat.theta);
  const Kr = v => v < 2 ? KRs[0] * v / 2 : interp(SV, KRs, v);
  // 가속도 한계: 8 m/s 평지 스로틀 표의 양 끝 평균 (제동 쪽 u ≤ 0.09, 가속 쪽 u ≥ 0.40)
  const T8 = DATA.thr8, mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const AMIN = mean(T8.filter(p => p[0] <= 0.09).map(p => p[1])), AMAX = mean(T8.filter(p => p[0] >= 0.40).map(p => p[1]));

  const svg = SVG(q(sl, '#bike-svg'), W, Hh); svg.style.overflow = 'hidden';
  const arr = arrowDef(svg, 'bk-ar', COL.o);
  const cp = E('clipPath', { id: 'bk-clip' }, E('defs', {}, svg)); E('rect', { x: 0, y: 0, width: W, height: VH, rx: 10 }, cp);
  E('rect', { x: 0, y: 0, width: W, height: VH, fill: '#f8f9fa', stroke: '#d9dde2', rx: 10 }, svg);
  const view = E('g', { 'clip-path': 'url(#bk-clip)' }, svg);
  const grid = E('g', {}, view);
  const trail = E('path', { fill: 'none', stroke: COL.o, 'stroke-width': 2.5, opacity: 0.75 }, view);
  const circ = E('circle', { fill: 'none', stroke: COL.b, 'stroke-dasharray': '6 5', 'stroke-width': 1.5 }, view);
  const rl = E('line', { stroke: COL.b, 'stroke-dasharray': '3 4' }, view);
  const cen = E('circle', { r: 4, fill: COL.b }, view);
  const rt = E('text', { class: 'lb', fill: COL.b }, view);
  const car = E('g', {}, view);
  E('rect', { x: -1.0 * S, y: -1.0 * S, width: 4.7 * S, height: 2.0 * S, rx: 5, fill: '#e9ecef', stroke: '#495057', 'stroke-width': 1.5 }, car);
  for (const sy of [-0.8, 0.8]) E('rect', { x: -0.36 * S, y: sy * S - 0.14 * S, width: 0.72 * S, height: 0.28 * S, rx: 2, fill: '#212529' }, car);
  const fw = [-0.8, 0.8].map(sy => { const g = E('g', {}, car); E('rect', { x: -0.36 * S, y: -0.14 * S, width: 0.72 * S, height: 0.28 * S, rx: 2, fill: '#212529' }, g); g._sy = sy; return g; });
  const vline = E('line', { x1: 0, y1: 0, stroke: COL.o, 'stroke-width': 3, 'marker-end': arr }, car);
  E('circle', { r: 3.5, fill: COL.ink }, car);
  const vlab = E('text', { class: 'lb', fill: COL.o }, car, 'v');
  E('text', { x: 14, y: VH - 12, class: 'tk' }, view, '격자 한 칸은 5 m · 화면이 차를 따라감 · 검은 점이 뒷바퀴 축 가운데 (x, y)');

  // 아래: 출력 a, κ의 최근 6초
  const NH = 300, cx0 = 66, cw = W - cx0 - 8, sh = 70;
  const strips = [
    { key: 'a', top: VH + 14, yr: [-12, 15], tk: [-10, 0, 10], col: COL.o, name: '가속도 a (m/s²)', fd: 0 },
    { key: 'k', top: VH + 14 + sh + 18, yr: [-0.24, 0.24], tk: [-0.2, 0, 0.2], col: COL.b, name: '곡률 κ (1/m)', fd: 1 },
  ];
  for (const s of strips) {
    s.Y = v => s.top + sh - (clamp(v, s.yr[0], s.yr[1]) - s.yr[0]) / (s.yr[1] - s.yr[0]) * sh;
    E('rect', { x: cx0, y: s.top, width: cw, height: sh, fill: '#fff', stroke: '#d9dde2', rx: 4 }, svg);
    for (const t of s.tk) {
      E('line', { x1: cx0, x2: cx0 + cw, y1: s.Y(t), y2: s.Y(t), stroke: t === 0 ? '#adb5bd' : '#eef0f3', 'stroke-dasharray': t === 0 ? '4 4' : '' }, svg);
      E('text', { x: cx0 - 6, y: s.Y(t) + 4, 'text-anchor': 'end', class: 'tk' }, svg, t.toFixed(s.fd));
    }
    E('text', { x: cx0 + 6, y: s.top - 4, class: 'lb', fill: s.col }, svg, s.name);
    s.path = E('path', { fill: 'none', stroke: s.col, 'stroke-width': 2 }, svg);
    s.dot = E('circle', { r: 3.5, fill: s.col }, svg);
  }
  E('text', { x: cx0 + cw, y: strips[0].top - 4, 'text-anchor': 'end', class: 'tk' }, svg, '최근 6초 · 오른쪽 끝이 지금');

  const cu = C(sl, 'u'), cd = C(sl, 'd');
  let st, tr, hist, buf;
  const reset = () => {
    const d = +cd.value; st = { x: 0, y: 0, psi: 0, v: 8, r: Kr(8) * d, a: 0, k: Kr(8) * d / 8 };
    tr = []; hist = []; buf = new Array(8).fill(d);
  };
  reset();
  // 한 프레임(0.02 s)을 0.005 s씩 4번 나눠 계산
  function step(u, d) {
    const h = 0.005;
    for (let i = 0; i < 4; i++) {
      const v = st.v;
      buf.push(d); buf.shift();
      const de = buf[buf.length - 1 - Math.round(interp(SV, THs, v) / h)];
      const a = clamp((KV * u - v) / TV, AMIN, AMAX);
      st.r += (Kr(v) * de - st.r) / interp(SV, TRs, v) * h;
      const k = st.r / Math.max(v, 0.3);
      st.x += v * Math.cos(st.psi) * h; st.y += v * Math.sin(st.psi) * h; st.psi += v * k * h;
      st.v = Math.max(0, v + a * h); st.a = a; st.k = k;
    }
    tr.push([st.x, st.y]); if (tr.length > 1600) tr.shift();
    hist.push([st.a, st.k]); if (hist.length > NH) hist.shift();
  }
  const tx = (x, y) => [W / 2 + (x - st.x) * S, VH / 2 - (y - st.y) * S];
  function draw() {
    const u = +cu.value, d = +cd.value; O(sl, 'u', f(u, 3)); O(sl, 'd', f(d, 2) + ' rad');
    grid.innerHTML = '';
    const x0 = st.x - W / 2 / S, x1 = st.x + W / 2 / S, y0 = st.y - VH / 2 / S, y1 = st.y + VH / 2 / S;
    for (let gx = Math.ceil(x0 / 5) * 5; gx <= x1; gx += 5) { const [px] = tx(gx, 0); E('line', { x1: px, x2: px, y1: 0, y2: VH, stroke: '#e3e6ea' }, grid); }
    for (let gy = Math.ceil(y0 / 5) * 5; gy <= y1; gy += 5) { const [, py] = tx(0, gy); E('line', { x1: 0, x2: W, y1: py, y2: py, stroke: '#e3e6ea' }, grid); }
    let s = ''; for (let i = 0; i < tr.length; i++) { const [px, py] = tx(tr[i][0], tr[i][1]); s += (i ? 'L' : 'M') + px.toFixed(1) + ',' + py.toFixed(1); } trail.setAttribute('d', s);
    car.setAttribute('transform', `translate(${W / 2},${VH / 2}) rotate(${-st.psi * 180 / Math.PI})`);
    for (const g of fw) g.setAttribute('transform', `translate(${L * S},${g._sy * S}) rotate(${-d * 180 / Math.PI})`);
    const vl = 14 + st.v * 3.2; vline.setAttribute('x2', vl); vlab.setAttribute('x', vl + 6); vlab.setAttribute('y', -6);
    const k = st.k;
    if (st.v > 0.05 && Math.abs(k) > 1 / 400) {
      const R = 1 / k, cxw = st.x - R * Math.sin(st.psi), cyw = st.y + R * Math.cos(st.psi); const [cx, cy] = tx(cxw, cyw);
      circ.setAttribute('cx', cx); circ.setAttribute('cy', cy); circ.setAttribute('r', Math.abs(R) * S); circ.style.display = '';
      cen.setAttribute('cx', cx); cen.setAttribute('cy', cy); cen.style.display = '';
      rl.setAttribute('x1', cx); rl.setAttribute('y1', cy); rl.setAttribute('x2', W / 2); rl.setAttribute('y2', VH / 2); rl.style.display = '';
      rt.setAttribute('x', (cx + W / 2) / 2 + 6); rt.setAttribute('y', (cy + VH / 2) / 2 - 6); rt.textContent = `R = ${f(Math.abs(R), 1)} m`; rt.style.display = '';
    } else { circ.style.display = 'none'; cen.style.display = 'none'; rl.style.display = 'none'; rt.style.display = 'none'; }
    for (const [j, sp] of strips.entries()) {
      let p = '';
      for (let i = 0; i < hist.length; i++) { const X = cx0 + cw * (1 - (hist.length - 1 - i) / (NH - 1)); p += (i ? 'L' : 'M') + X.toFixed(1) + ',' + sp.Y(hist[i][j]).toFixed(1); }
      sp.path.setAttribute('d', p);
      const last = hist.length ? hist[hist.length - 1][j] : (j ? st.k : st.a);
      sp.dot.setAttribute('cx', cx0 + cw); sp.dot.setAttribute('cy', sp.Y(last));
    }
    const set = (n, t) => { const e = KK(sl, n); if (e) e.textContent = t; };
    set('a', f(st.a, 2)); set('k', f(k, 4)); set('R', st.v > 0.05 && Math.abs(k) > 1 / 400 ? `(R = ${f(Math.abs(1 / k), 1)} m)` : '(직진)');
    set('xd', f(st.v * Math.cos(st.psi), 2)); set('yd', f(st.v * Math.sin(st.psi), 2)); set('pd', f(st.v * k, 3)); set('vd', f(st.a, 2));
    const ps = ((st.psi + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    KK(sl, 'st').innerHTML = `x = <b>${f(st.x, 1)}</b> m, y = <b>${f(st.y, 1)}</b> m, ψ = <b>${f(ps * 180 / Math.PI, 0)}</b>°, v = <b>${f(st.v, 1)}</b> m/s<br><span class="mut">스로틀이 맞추려는 속도 ≈ 35.6 × ${f(u, 3)} = ${f(KV * u, 1)} m/s</span>`;
  }
  let acc = 0;
  const lp = loop(dt => {
    acc += dt; const u = +cu.value, d = +cd.value;
    while (acc >= 0.02) { acc -= 0.02; step(u, d); }
    draw();
  });
  let playing = true;
  const pb = q(sl, '[data-b="play"]');
  pb.onclick = () => { playing = !playing; pb.textContent = playing ? '⏸ 정지' : '▶ 재생'; playing ? lp.start() : lp.stop(); };
  q(sl, '[data-b="reset"]').onclick = () => { cu.value = 0.225; reset(); draw(); };
  q(sl, '[data-b="zero"]').onclick = () => { cd.value = 0; draw(); };
  q(sl, '[data-b="hold"]').onclick = () => { cu.value = Math.round(st.v / KV / 0.005) * 0.005; draw(); };
  cu.oninput = draw; cd.oninput = draw;
  draw();
  return { show() { if (playing) lp.start(); }, hide() { lp.stop(); } };
};

/* ================= 2. 비선형: 스로틀 표 ================= */
DEMO.thr = function (sl) {
  const pts = DATA.thr8;
  const svg = SVG(q(sl, '#thr-svg'), 720, 420);
  const P = new Plot(svg, { x: 62, y: 16, w: 640, h: 350, xr: [0, 1], yr: [-12, 17], xl: '스로틀 u (입력)', yl: '가속도 a (m/s²) (출력)', xn: 10, yn: 6 });
  P.line(pts, { stroke: '#ced4da', 'stroke-width': 1.5 }, P.bg);
  for (const [u, a] of pts) E('circle', { cx: P.X(u), cy: P.Y(a), r: 3, fill: '#868e96' }, P.bg);
  const uh = 8 / 35.59;
  E('line', { x1: P.X(uh), x2: P.X(uh), y1: P.o.y, y2: P.o.y + P.o.h, stroke: COL.g, 'stroke-dasharray': '4 4' }, P.bg);
  E('text', { x: P.X(uh) + 5, y: P.o.y + 16, class: 'tk', fill: COL.g }, P.ax, '속도 유지 스로틀 (a = 0)');
  E('text', { x: P.o.x + P.o.w - 8, y: P.o.y + P.o.h - 10, 'text-anchor': 'end', class: 'tk' }, P.ax, '회색 점: Genesis 측정값 (8 m/s, 평지)');
  const ai = u => interp(pts.map(p => p[0]), pts.map(p => p[1]), u);
  function slope(u0) { const w = pts.filter(p => Math.abs(p[0] - u0) <= 0.0251); let mx = 0, my = 0; for (const p of w) { mx += p[0]; my += p[1]; } mx /= w.length; my /= w.length; let sxy = 0, sxx = 0; for (const p of w) { sxy += (p[0] - mx) * (p[1] - my); sxx += (p[0] - mx) ** 2; } const b = sxy / sxx; return { b, a0: my + b * (u0 - mx) }; }
  const cu = C(sl, 'u0'), cdu = C(sl, 'du');
  function upd() {
    const u0 = +cu.value, du = +cdu.value; O(sl, 'u0', f(u0, 3)); O(sl, 'du', f(du, 3));
    P.clear();
    const { b, a0 } = slope(u0);
    E('rect', { x: P.X(u0), y: P.o.y, width: P.X(u0 + du) - P.X(u0), height: P.o.h, fill: COL.b, opacity: 0.07 }, P.dg);
    P.line([[u0 - 0.4, a0 - b * 0.4], [u0 + 0.4, a0 + b * 0.4]], { stroke: COL.b, 'stroke-width': 2.4 });
    const u1 = Math.min(1, u0 + du), at = ai(u1), al = a0 + b * (u1 - u0);
    P.line([[u1, at], [u1, al]], { stroke: COL.r, 'stroke-width': 3 });
    P.dot(u0, a0, { r: 6, fill: COL.ink });
    P.dot(u1, at, { r: 6, fill: '#fff', stroke: COL.ink, 'stroke-width': 2 });
    P.dot(u1, al, { r: 6, fill: COL.b });
    E('text', { x: P.X(u0) - 8, y: P.Y(a0) - 10, 'text-anchor': 'end', class: 'lb' }, P.og, '동작점 u₀');
    const dt = at - a0, dl = al - a0, err = Math.abs(dt) > 1e-6 ? Math.abs(dt - dl) / Math.abs(dt) * 100 : NaN;
    KK(sl, 'out').innerHTML = `동작점 가속도 a(u₀) = <span class="v">${f(a0, 2)}</span> m/s²<br>접선 기울기 = <span class="v">${f(b, 1)}</span> (m/s²)/스로틀<br>실제 Δa (흰 점) = <span class="v">${f(dt, 2)}</span> m/s²<br>직선 예측 Δa (파란 점) = <span class="v">${f(dl, 2)}</span> m/s²<br>선형 근사 오차 (빨간 선) = <b class="${err < 10 ? 'c-g' : 'c-r'}">${isFinite(err) ? f(err, 1) + ' %' : '—'}</b>`;
  }
  cu.oninput = upd; cdu.oninput = upd;
  sl.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const [a, c] = b.dataset.p.split(','); cu.value = a; cdu.value = c; upd(); });
  upd();
};

/* ================= 3. 1차 시스템 ================= */
DEMO.first = function (sl) {
  const du = 0.02;
  const svg = SVG(q(sl, '#first-svg'), 610, 330);
  const arr = arrowDef(svg, 'fo-ar', COL.o);
  const P = new Plot(svg, { x: 62, y: 14, w: 530, h: 270, xr: [0, 2.5], yr: [0, 0.8], xl: '시간 t (s)', yl: '속도 변화 Δv (m/s)', yn: 4 });
  const meas = DATA.step.curves['lon_8'];
  for (let k = 0; k < meas.length; k += 2) E('circle', { cx: P.X(0.02 * (k + 1)), cy: P.Y(meas[k] * du), r: 2.6, fill: '#adb5bd' }, P.bg);
  const cK = C(sl, 'K'), cT = C(sl, 'tau'), cc = C(sl, 'tc');
  function upd() {
    const K = +cK.value, tau = +cT.value, tc = +cc.value; O(sl, 'K', f(K, 2)); O(sl, 'tau', f(tau, 3) + ' s'); O(sl, 'tc', f(tc, 2) + ' s');
    P.clear(); const yf = K * du;
    P.line([[0, yf], [2.5, yf]], { stroke: COL.gray, 'stroke-dasharray': '6 4', 'stroke-width': 1.4 });
    P.line([[0, 0.632 * yf], [tau, 0.632 * yf], [tau, 0]], { stroke: COL.g, 'stroke-dasharray': '4 4', 'stroke-width': 1.4 });
    P.line([[0, 0], [tau, yf]], { stroke: COL.v, 'stroke-dasharray': '5 4', 'stroke-width': 1.6 });
    const pts = []; for (let i = 0; i <= 250; i++) { const t = i * 0.01; pts.push([t, yf * (1 - Math.exp(-t / tau))]); }
    P.line(pts, { stroke: COL.b, 'stroke-width': 2.8 });
    const yc = yf * (1 - Math.exp(-tc / tau)), m = (yf - yc) / tau, h = 0.3;
    E('line', { x1: P.X(tc), y1: P.Y(yc), x2: P.X(tc + h), y2: P.Y(yc + m * h), stroke: COL.o, 'stroke-width': 3, 'marker-end': arr }, P.og);
    P.dot(tc, yc, { r: 5.5, fill: COL.o }, P.og);
    E('text', { x: P.X(tau) + 5, y: P.Y(0.632 * yf) + 16, class: 'tk', fill: COL.g }, P.og, `t = τ에서 63 % (${f(0.632 * yf, 2)} m/s)`);
    E('text', { x: P.X(2.45), y: P.Y(yf) - 6, 'text-anchor': 'end', class: 'tk' }, P.og, `최종값 KΔu = ${f(yf, 3)} m/s`);
    E('text', { x: P.X(tau) + 4, y: P.Y(yf) + 15, class: 'tk', fill: COL.v }, P.og, '처음 기울기 그대로면 τ초에 도착');
    E('text', { x: P.o.x + P.o.w - 10, y: P.o.y + P.o.h - 30, 'text-anchor': 'end', class: 'tk' }, P.og, '회색 점: Genesis 측정값 (8 m/s, 스로틀 +0.02)');
    E('text', { x: P.o.x + P.o.w - 10, y: P.o.y + P.o.h - 12, 'text-anchor': 'end', class: 'tk', fill: COL.o }, P.og, `t = ${f(tc, 2)} s의 기울기 = (KΔu − Δv)/τ = ${f(m, 3)} m/s²`);
  }
  [cK, cT, cc].forEach(c => c.oninput = upd);
  sl.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const [a, c] = b.dataset.p.split(','); cK.value = a; cT.value = c; upd(); });
  upd();
};

/* ================= 4. 2차 시스템 ================= */
DEMO.spring = function (sl) {
  const m = 550, z0 = 0.05, T = 3;
  const as = SVG(q(sl, '#spring-anim'), 200, 430);
  E('rect', { x: 0, y: 0, width: 200, height: 430, fill: '#f8f9fa', rx: 10, stroke: '#d9dde2' }, as);
  E('line', { x1: 20, x2: 180, y1: 405, y2: 405, stroke: '#495057', 'stroke-width': 2 }, as);
  E('circle', { cx: 100, cy: 375, r: 28, fill: '#343a40' }, as); E('circle', { cx: 100, cy: 375, r: 10, fill: '#adb5bd' }, as);
  E('text', { x: 100, y: 424, 'text-anchor': 'middle', class: 'tk' }, as, '바퀴 (고정)');
  const sp = E('polyline', { fill: 'none', stroke: COL.b, 'stroke-width': 2.5 }, as);
  const dpo = E('rect', { x: 128, width: 18, fill: '#dee2e6', stroke: '#495057' }, as);
  const dpr = E('line', { x1: 137, x2: 137, stroke: '#495057', 'stroke-width': 3 }, as);
  const box = E('g', {}, as);
  E('rect', { x: 35, y: -70, width: 130, height: 70, rx: 6, fill: '#ced4da', stroke: '#343a40', 'stroke-width': 1.5 }, box);
  E('text', { x: 100, y: -40, 'text-anchor': 'middle', class: 'lb' }, box, '차체 m');
  E('text', { x: 100, y: -22, 'text-anchor': 'middle', class: 'tk' }, box, '550 kg');
  E('line', { x1: 10, x2: 190, y1: 190, y2: 190, stroke: COL.g, 'stroke-dasharray': '4 4' }, as);
  E('text', { x: 12, y: 184, class: 'tk', fill: COL.g }, as, '평형 위치');
  E('text', { x: 52, y: 362, class: 'tk', fill: COL.b, 'text-anchor': 'end' }, as, 'k');
  E('text', { x: 152, y: 300, class: 'tk' }, as, 'c');
  const ZS = 1400; // px per m (과장)
  function drawBox(z) {
    const yb = 190 - z * ZS; box.setAttribute('transform', `translate(0,${yb})`);
    const top = yb, bot = 347, n = 10, pts = [[80, bot]]; for (let i = 1; i < n; i++) { const yy = bot + (top - bot) * i / n; pts.push([i % 2 ? 62 : 98, yy]); } pts.push([80, top]);
    sp.setAttribute('points', pts.map(p => p.join(',')).join(' '));
    const mid = (top + bot) / 2; dpo.setAttribute('y', mid - 5); dpo.setAttribute('height', bot - mid + 5); dpr.setAttribute('y1', top); dpr.setAttribute('y2', mid + 10);
  }
  const ps = SVG(q(sl, '#spring-svg'), 560, 300);
  const P = new Plot(ps, { x: 58, y: 14, w: 490, h: 240, xr: [0, T], yr: [-6, 6], xl: '시간 t (s)', yl: '차체 위치 z (cm)', yn: 6 });
  const pp = SVG(q(sl, '#spring-pole'), 250, 222);
  const PP = new Plot(pp, { x: 36, y: 18, w: 204, h: 160, xr: [-40, 5], yr: [-15, 15], xn: 4, yn: 3, zx: true, title: '극점 (s 평면)' });
  E('text', { x: 236, y: 216, 'text-anchor': 'end', class: 'tk' }, pp, '실수부 σ');
  const cK = C(sl, 'k'), cC = C(sl, 'c'); cC.max = 22000;
  let zs = [], tAnim = 0, playing = false;
  function sim(k, c) { const dt = 0.001, out = []; let z = z0, v = 0; for (let i = 0; i <= T / dt; i++) { if (i % 5 === 0) out.push([i * dt, z]); const fz = (zz, vv) => -(c * vv + k * zz) / m; const k1z = v, k1v = fz(z, v), k2z = v + 0.5 * dt * k1v, k2v = fz(z + 0.5 * dt * k1z, v + 0.5 * dt * k1v), k3z = v + 0.5 * dt * k2v, k3v = fz(z + 0.5 * dt * k2z, v + 0.5 * dt * k2v), k4z = v + dt * k3v, k4v = fz(z + dt * k3z, v + dt * k3v); z += dt / 6 * (k1z + 2 * k2z + 2 * k3z + k4z); v += dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v); } return out; }
  const cur = E('g', {}, ps);
  function upd() {
    const k = +cK.value, c = +cC.value; O(sl, 'k', k.toLocaleString() + ' N/m'); O(sl, 'c', c.toLocaleString() + ' N·s/m');
    zs = sim(k, c); P.clear();
    P.line(zs.map(p => [p[0], p[1] * 100]), { stroke: COL.b, 'stroke-width': 2.5 });
    const wn = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m)), fn = wn / 2 / Math.PI;
    if (z < 1) { const env = []; for (let i = 0; i <= 300; i++) { const t = i * 0.01; env.push([t, z0 * 100 * Math.exp(-z * wn * t)]); } P.line(env, { stroke: COL.o, 'stroke-dasharray': '5 4', 'stroke-width': 1.3 }); P.line(env.map(p => [p[0], -p[1]]), { stroke: COL.o, 'stroke-dasharray': '5 4', 'stroke-width': 1.3 }); }
    PP.clear(); let poles, txt;
    if (z < 1) { const wd = wn * Math.sqrt(1 - z * z); poles = [[-z * wn, wd], [-z * wn, -wd]]; txt = `${f(-z * wn, 2)} ± ${f(wd, 2)}j`; }
    else { const r = Math.sqrt(z * z - 1); poles = [[-wn * (z - r), 0], [-wn * (z + r), 0]]; txt = `${f(poles[0][0], 2)}, ${f(poles[1][0], 2)}`; }
    for (const [x, y] of poles) { const X = PP.X(clamp(x, -40, 5)), Y = PP.Y(y); E('path', { d: `M${X - 6},${Y - 6}L${X + 6},${Y + 6}M${X - 6},${Y + 6}L${X + 6},${Y - 6}`, stroke: COL.r, 'stroke-width': 2.6 }, PP.dg); }
    const kind = c === 0 ? '감쇠 없음: 끝없이 흔들림' : z < 0.999 ? '부족감쇠: 흔들리다가 멈춤' : z < 1.001 ? '임계감쇠: 흔들림 없이 가장 빨리 멈춤' : '과감쇠: 흔들림 없이 천천히 돌아옴';
    let s = `ω<sub>n</sub> = √(k/m) = <span class="v">${f(wn, 2)}</span> rad/s<br>f<sub>n</sub> = ω<sub>n</sub>/2π = <span class="v">${f(fn, 2)}</span> Hz<br>ζ = c/(2√(km)) = <span class="v">${f(z, 2)}</span><br>`;
    if (z < 1) { const fd = fn * Math.sqrt(1 - z * z), rat = Math.exp(-2 * Math.PI * z / Math.sqrt(1 - z * z)); s += `실제 진동 f<sub>d</sub> = <span class="v">${f(fd, 2)}</span> Hz<br>한 번 흔들릴 때 진폭 × <span class="v">${f(rat, 3)}</span>${rat > 0.001 ? ` (≈ 1/${f(1 / rat, 1)})` : ''}<br>`; }
    s += `극점 = <span class="v">${txt}</span><br><b>${kind}</b>`;
    KK(sl, 'out').innerHTML = s; drawCur();
  }
  function zAt(t) { const i = clamp(Math.round(t / 0.005), 0, zs.length - 1); return zs[i][1]; }
  function drawCur() { cur.innerHTML = ''; const z = zAt(tAnim); E('line', { x1: P.X(tAnim), x2: P.X(tAnim), y1: P.o.y, y2: P.o.y + P.o.h, stroke: COL.o, 'stroke-width': 1.2 }, cur); E('circle', { cx: P.X(tAnim), cy: P.Y(z * 100), r: 5.5, fill: COL.o }, cur); drawBox(z); }
  const pb = q(sl, '[data-b="play"]');
  const lp = loop(dt => { tAnim += dt; if (tAnim >= T) { tAnim = T; drawCur(); playing = false; pb.textContent = '▶ 재생'; return false; } drawCur(); });
  pb.onclick = () => { if (playing) { lp.stop(); playing = false; pb.textContent = '▶ 재생'; } else { if (tAnim >= T - 1e-6) tAnim = 0; playing = true; pb.textContent = '⏸ 정지'; lp.start(); } };
  cK.oninput = upd; cC.oninput = upd;
  sl.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const [a, c] = b.dataset.p.split(','); cK.value = a; const k = +a; cC.value = c === 'crit' ? Math.round(2 * Math.sqrt(k * m)) : c === 'over' ? Math.round(4 * Math.sqrt(k * m)) : c; tAnim = 0; upd(); });
  upd();
  return { hide() { lp.stop(); playing = false; pb.textContent = '▶ 재생'; } };
};

/* ================= 5. 푸리에: 감는 기계 ================= */
DEMO.fourier = function (sl) {
  const T = 3, N = 1500, ts = Array.from({ length: N }, (_, k) => k * T / N);
  const st = SVG(q(sl, '#four-t'), 640, 150);
  const PT = new Plot(st, { x: 40, y: 18, w: 590, h: 100, xr: [0, T], yr: [0, 2.1], xl: '', yn: 2, title: ['시간 신호 g(t)'] });
  E('text', { x: 630, y: 11, 'text-anchor': 'end', class: 'tk' }, st, '가로축: 시간 t (s)');
  const sw = SVG(q(sl, '#four-w'), 330, 300);
  E('rect', { x: 0, y: 0, width: 330, height: 300, fill: '#fff', stroke: '#cfd5dc', rx: 8 }, sw);
  const cx = 165, cy = 150, sc = 62;
  E('line', { x1: 10, x2: 320, y1: cy, y2: cy, stroke: '#dee2e6' }, sw); E('line', { x1: cx, x2: cx, y1: 10, y2: 290, stroke: '#dee2e6' }, sw);
  E('circle', { cx, cy, r: sc, fill: 'none', stroke: '#e9ecef', 'stroke-dasharray': '3 3' }, sw);
  E('text', { x: 10, y: 20, class: 'lb' }, sw, '원에 감은 모양');
  const wp = E('path', { fill: 'none', stroke: COL.b, 'stroke-width': 1.1, opacity: 0.75 }, sw);
  const cl = E('line', { x1: cx, y1: cy, stroke: COL.r, 'stroke-width': 2 }, sw);
  const cm = E('circle', { r: 7, fill: COL.r, stroke: '#fff', 'stroke-width': 2 }, sw);
  const sf = SVG(q(sl, '#four-f'), 480, 440);
  const PF = new Plot(sf, { x: 58, y: 24, w: 405, h: 360, xr: [0, 5], yr: [0, 1.05], xl: '감는 빠르기 f (Hz)', yl: '무게중심까지 거리 |ĝ(f)|/T', title: '주파수별 무게중심 거리' });
  const c2 = C(sl, 'on2'), c3 = C(sl, 'on3'), cf = C(sl, 'f');
  let g = [], spec = [];
  function gsig() { const a2 = c2.checked ? 0.5 : 0, a3 = c3.checked ? 0.4 : 0; g = ts.map(t => 1 + a2 * Math.cos(2 * Math.PI * 2 * t) + a3 * Math.cos(2 * Math.PI * 3 * t)); }
  function cmass(fr) { let re = 0, im = 0; for (let k = 0; k < N; k++) { const ph = 2 * Math.PI * fr * ts[k]; re += g[k] * Math.cos(ph); im -= g[k] * Math.sin(ph); } return [re / N, im / N]; }
  function rebuild() { gsig(); PT.clear(); PT.line(ts.map((t, k) => [t, g[k]]), { stroke: COL.ink, 'stroke-width': 1.8 }); spec = []; for (let i = 0; i <= 250; i++) { const fr = i * 0.02, [a, b] = cmass(fr); spec.push([fr, Math.hypot(a, b)]); } upd(); }
  const fm = E('g', {}, sf);
  function upd() {
    const fr = +cf.value; O(sl, 'f', f(fr, 2) + ' Hz');
    let s = ''; for (let k = 0; k < N; k++) { const ph = 2 * Math.PI * fr * ts[k], x = g[k] * Math.cos(ph), y = -g[k] * Math.sin(ph); s += (k ? 'L' : 'M') + (cx + x * sc).toFixed(1) + ',' + (cy - y * sc).toFixed(1); } wp.setAttribute('d', s);
    const [a, b] = cmass(fr); cm.setAttribute('cx', cx + a * sc * 2.2); cm.setAttribute('cy', cy - b * sc * 2.2); cl.setAttribute('x2', cx + a * sc * 2.2); cl.setAttribute('y2', cy - b * sc * 2.2);
    PF.clear(); PF.line(spec, { stroke: COL.b, 'stroke-width': 2.4 });
    fm.innerHTML = ''; E('line', { x1: PF.X(fr), x2: PF.X(fr), y1: PF.o.y, y2: PF.o.y + PF.o.h, stroke: COL.r, 'stroke-dasharray': '4 3' }, fm); E('circle', { cx: PF.X(fr), cy: PF.Y(Math.hypot(a, b)), r: 6, fill: COL.r }, fm);
    let hint = '';
    if (Math.abs(fr) < 0.15) hint = '0 Hz는 감지 않은 것이라 무게중심이 신호 평균(1)에 있음';
    else if (Math.abs(fr - 2) < 0.12 && c2.checked) hint = '신호 속 2 Hz와 맞아서 무게중심이 한쪽으로 쏠림';
    else if (Math.abs(fr - 3) < 0.12 && c3.checked) hint = '신호 속 3 Hz와 맞아서 무게중심이 한쪽으로 쏠림';
    else hint = '신호 속 주파수와 달라서 곡선이 골고루 퍼지고, 무게중심은 거의 0';
    KK(sl, 'out').innerHTML = `f = <span class="v">${f(fr, 2)}</span> Hz<br>무게중심 거리 = <span class="v">${f(Math.hypot(a, b), 3)}</span><br>${hint}<br><span class="mut">(빨간 점은 잘 보이도록 2.2배 키워 그림)</span>`;
  }
  c2.onchange = rebuild; c3.onchange = rebuild; cf.oninput = upd;
  const sb = q(sl, '[data-b="sweep"]');
  const lp = loop(dt => { let v = +cf.value + dt * 0.6; if (v >= 5) { cf.value = 5; upd(); sb.textContent = '▶ 0→5 Hz 훑기'; return false; } cf.value = v; upd(); });
  sb.onclick = () => { if (lp.on) { lp.stop(); sb.textContent = '▶ 0→5 Hz 훑기'; } else { if (+cf.value >= 4.99) cf.value = 0; sb.textContent = '⏸ 멈춤'; lp.start(); } };
  rebuild();
  return { hide() { lp.stop(); sb.textContent = '▶ 0→5 Hz 훑기'; } };
};

/* ================= 6. 라플라스: e^{st} ================= */
DEMO.laplace = function (sl) {
  const ss = SVG(q(sl, '#lap-s'), 340, 340);
  const P = new Plot(ss, { x: 48, y: 22, w: 280, h: 270, xr: [-4, 2], yr: [-12, 12], xl: '실수부 σ (줄어듦/커짐)', yl: '허수부 ω (흔들림)', zx: true, xn: 6, yn: 6, title: 's 평면 (점을 끌어서 옮길 수 있음)' });
  E('rect', { x: P.X(-4), y: P.o.y, width: P.X(0) - P.X(-4), height: P.o.h, fill: COL.g, opacity: 0.07 }, P.bg);
  E('rect', { x: P.X(0), y: P.o.y, width: P.X(2) - P.X(0), height: P.o.h, fill: COL.r, opacity: 0.08 }, P.bg);
  E('line', { x1: P.X(0), x2: P.X(0), y1: P.o.y, y2: P.o.y + P.o.h, stroke: COL.v, 'stroke-width': 3, opacity: 0.6 }, P.bg);
  E('text', { x: P.X(-2), y: P.o.y + P.o.h - 8, 'text-anchor': 'middle', class: 'tk', fill: COL.g }, P.og, '왼쪽: 줄어듦');
  E('text', { x: P.X(1), y: P.o.y + P.o.h - 8, 'text-anchor': 'middle', class: 'tk', fill: COL.r }, P.og, '오른쪽: 커짐');
  E('text', { x: P.X(0) + 4, y: P.o.y + 12, class: 'tk', fill: COL.v }, P.og, 'σ = 0: 푸리에');
  const ghost = E('circle', { r: 6, fill: 'none', stroke: COL.b, 'stroke-dasharray': '2 2' }, ss);
  const pt = E('circle', { r: 9, fill: COL.b, stroke: '#fff', 'stroke-width': 2, class: 'drag' }, ss);
  const sw = SVG(q(sl, '#lap-w'), 400, 200);
  const PW = new Plot(sw, { x: 46, y: 22, w: 340, h: 140, xr: [0, 3], yr: [-1, 1], xl: '시간 t (s)', yn: 4, title: ['실수부: e', { sup: 'σt' }, ' cos ωt'] });
  let s = { a: -2.52, w: 0 };
  function upd() {
    pt.setAttribute('cx', P.X(s.a)); pt.setAttribute('cy', P.Y(s.w)); ghost.setAttribute('cx', P.X(s.a)); ghost.setAttribute('cy', P.Y(-s.w)); ghost.style.display = Math.abs(s.w) > 0.05 ? '' : 'none';
    const M = Math.max(1, Math.exp(s.a * 3)) * 1.08; PW.set([0, 3], [-M, M]); PW.clear();
    const y = [], e1 = [], e2 = []; for (let i = 0; i <= 600; i++) { const t = i * 0.005, en = Math.exp(s.a * t); y.push([t, en * Math.cos(s.w * t)]); e1.push([t, en]); e2.push([t, -en]); }
    PW.line(e1, { stroke: COL.o, 'stroke-dasharray': '5 4', 'stroke-width': 1.3 }); PW.line(e2, { stroke: COL.o, 'stroke-dasharray': '5 4', 'stroke-width': 1.3 });
    PW.line(y, { stroke: COL.b, 'stroke-width': 2.4 });
    let t1 = s.a < -0.02 ? `줄어듦: 시간상수 1/|σ| = <span class="v">${f(1 / Math.abs(s.a), 2)}</span> s` : s.a > 0.02 ? '<b class="c-r">점점 커짐 (발산)</b>' : '크기가 그대로 유지됨';
    let t2 = Math.abs(s.w) > 0.05 ? `흔들림: ω/2π = <span class="v">${f(Math.abs(s.w) / 2 / Math.PI, 2)}</span> Hz` : '흔들림 없음 (실수축 위)';
    KK(sl, 'out').innerHTML = `s = <span class="v">${f(s.a, 2)} ${s.w >= 0 ? '+' : '−'} ${f(Math.abs(s.w), 2)}j</span><br>${t1}<br>${t2}<br><span class="mut">주황 점선은 크기 e<sup>σt</sup> (포락선)</span>`;
  }
  drag(pt, ss, p => { s.a = clamp(P.ix(p.x), -4, 2); s.w = clamp(P.iy(p.y), -12, 12); if (Math.abs(s.w) < 0.25) s.w = 0; upd(); });
  sl.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const [a, w] = b.dataset.p.split(','); s = { a: +a, w: +w }; upd(); });
  const lis = [...sl.querySelectorAll('.steps li')]; let idx = 0;
  function steps() { lis.forEach((li, i) => { li.classList.toggle('show', i <= idx); li.classList.toggle('cur', i === idx); }); }
  q(sl, '[data-b="next"]').onclick = () => { idx = Math.min(lis.length - 1, idx + 1); steps(); };
  q(sl, '[data-b="first"]').onclick = () => { idx = 0; steps(); };
  steps(); upd();
};

/* ================= 7. 극점·영점 ================= */
DEMO.pz = function (sl) {
  const ss = SVG(q(sl, '#pz-s'), 520, 400);
  const P = new Plot(ss, { x: 50, y: 22, w: 455, h: 330, xr: [-14, 4], yr: [-12, 12], xl: '실수부 σ', yl: '허수부 ω', zx: true, xn: 9, yn: 6, title: 's 평면: × 극점, ○ 영점 (끌어서 옮길 수 있음)' });
  E('rect', { x: P.X(0), y: P.o.y, width: P.X(4) - P.X(0), height: P.o.h, fill: COL.r, opacity: 0.07 }, P.bg);
  E('text', { x: P.X(2), y: P.o.y + 14, 'text-anchor': 'middle', class: 'tk', fill: COL.r }, P.og, '불안정');
  const sy = SVG(q(sl, '#pz-y'), 600, 270);
  const PY = new Plot(sy, { x: 56, y: 20, w: 530, h: 210, xr: [0, 3], yr: [0, 1.2], xl: '시간 t (s)', title: '계단 응답 y(t)', yn: 5 });
  const PRE = [
    { n: '속도 루프 −2.52', p: [[-2.52, 0]], z: null },
    { n: '조향 요 레이트 −11.7', p: [[-11.67, 0]], z: null },
    { n: '서스펜션 −2.86±9.09j', p: [[-2.86, 9.09]], z: null },
    { n: '느린 + 빠른 (−1, −10)', p: [[-1, 0], [-10, 0]], z: null },
    { n: '+ 좌반면 영점', p: [[-1.5, 3]], z: -1 },
    { n: '+ 우반면 영점', p: [[-2, 0], [-4, 0]], z: 2 },
    { n: '조향→횡오차 (0, 0, −11.7)', p: [[0, 0], [0, 0], [-11.67, 0]], z: null, fixed: true },
    { n: '불안정 (+0.5)', p: [[0.5, 0]], z: null },
  ];
  const pw = KK(sl, 'presets'); let st;
  PRE.forEach((pr, i) => { const b = H('button', { class: 'btn' }, pw, pr.n); b.onclick = () => load(i); });
  const mk = E('g', {}, ss);
  function load(i) { const pr = PRE[i]; st = { p: pr.p.map(x => x.slice()), z: pr.z, fixed: !!pr.fixed }; pw.querySelectorAll('.btn').forEach((b, j) => b.classList.toggle('on', j === i)); upd(); }
  function polyMul(a, b) { const r = new Array(a.length + b.length - 1).fill(0); for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) r[i + j] += a[i] * b[j]; return r; }
  function resp(T) {
    let D = [1]; for (const [a, w] of st.p) { if (w > 0) { const m2 = a * a + w * w; D = polyMul(D, m2 < 1e-9 ? [0, 0, 1] : [1, -2 * a / m2, 1 / m2]); } else D = polyMul(D, Math.abs(a) < 1e-9 ? [0, 1] : [1, -1 / a]); }
    let Nn = [1]; if (st.z != null) Nn = Math.abs(st.z) < 1e-9 ? [0, 1] : [1, -1 / st.z];
    const n = D.length - 1, lead = D[n]; const a = D.map(x => x / lead), b = Nn.map(x => x / lead);
    const steps = 2000, dt = T / steps; let x = new Array(n).fill(0); const out = [[0, 0]];
    const fx = xx => { const d = new Array(n); for (let i = 0; i < n - 1; i++) d[i] = xx[i + 1]; let s = 1; for (let i = 0; i < n; i++) s -= a[i] * xx[i]; d[n - 1] = s; return d; };
    const yv = xx => { let s = 0; for (let i = 0; i < b.length && i < n; i++) s += b[i] * xx[i]; return s; };
    for (let k = 1; k <= steps; k++) { const k1 = fx(x), k2 = fx(x.map((v, i) => v + 0.5 * dt * k1[i])), k3 = fx(x.map((v, i) => v + 0.5 * dt * k2[i])), k4 = fx(x.map((v, i) => v + dt * k3[i])); x = x.map((v, i) => v + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); if (k % 4 === 0) out.push([k * dt, yv(x)]); }
    return out;
  }
  function upd() {
    mk.innerHTML = '';
    const stable = st.p.every(([a]) => a < -1e-6);
    let T = 3; if (stable) { const mn = Math.min(...st.p.map(([a]) => Math.abs(a))); T = clamp(5 / mn, 1, 8); }
    let dom = -1, best = Infinity; st.p.forEach(([a], i) => { if (Math.abs(a) < best - 1e-9) { best = Math.abs(a); dom = i; } });
    st.p.forEach(([a, w], i) => {
      const col = st.p.length > 1 && i === dom ? COL.o : COL.r;
      const ws = w > 0 ? [w, -w] : [0];
      ws.forEach((wy, j) => {
        const X = P.X(a), Y = P.Y(wy) + (st.fixed && a === 0 && w === 0 ? (i === 0 ? -5 : 5) : 0);
        const g = E('g', { class: st.fixed ? '' : 'drag' }, mk);
        E('circle', { cx: X, cy: Y, r: 12, fill: 'transparent' }, g);
        E('path', { d: `M${X - 7},${Y - 7}L${X + 7},${Y + 7}M${X - 7},${Y + 7}L${X + 7},${Y - 7}`, stroke: col, 'stroke-width': 3.2 }, g);
        if (!st.fixed) drag(g, ss, p => { st.p[i][0] = clamp(P.ix(p.x), -14, 4); if (w > 0 || st.p[i][1] > 0) st.p[i][1] = clamp(Math.abs(P.iy(p.y)), 0.05, 12); upd(); });
      });
    });
    if (st.z != null) { const X = P.X(st.z), Y = P.Y(0); const g = E('g', { class: 'drag' }, mk); E('circle', { cx: X, cy: Y, r: 8, fill: '#fff', stroke: COL.b, 'stroke-width': 3 }, g); drag(g, ss, p => { st.z = clamp(P.ix(p.x), -14, 4); if (Math.abs(st.z) < 0.15) st.z = st.z < 0 ? -0.15 : 0.15; upd(); }); }
    const y = resp(T); let mn = 0, mx = 1; for (const [, v] of y) { if (isFinite(v)) { mn = Math.min(mn, v); mx = Math.max(mx, v); } }
    const pad = (mx - mn) * 0.08; PY.set([0, T], [mn - pad, mx + pad]); PY.clear();
    if (stable) PY.line([[0, 1], [T, 1]], { stroke: COL.gray, 'stroke-dasharray': '5 4', 'stroke-width': 1.2 });
    PY.line(y, { stroke: COL.b, 'stroke-width': 2.6 });
    let rows = st.p.map(([a, w], i) => {
      const pz = w > 0 ? `${f(a, 2)} ± ${f(w, 2)}j` : f(a, 2);
      let d = Math.abs(a) < 1e-6 ? '원점: 적분기라 계속 커짐' : a > 0 ? '<b class="c-r">우반면: 발산</b>' : `시간상수 ${f(1 / Math.abs(a), 3)} s`;
      if (w > 0) d += ` · 진동 ${f(w / 2 / Math.PI, 2)} Hz`;
      return `<tr><td>${st.p.length > 1 && i === dom ? '<b class="c-o">지배극</b>' : '극점'}</td><td class="num" style="text-align:left">${pz}</td><td>${d}</td></tr>`;
    }).join('');
    if (st.z != null) rows += `<tr><td>영점</td><td class="num" style="text-align:left">${f(st.z, 2)}</td><td>${st.z < 0 ? '좌반면: 처음 반응이 빨라지고 넘침이 커질 수 있음' : '<b class="c-r">우반면: 처음에 반대로 감</b>'}</td></tr>`;
    KK(sl, 'out').innerHTML = `<table class="eqtable">${rows}</table>${stable ? '<span class="mut">회색 점선은 최종값 1 (G(0) = 1로 맞춤)</span>' : '<span class="mut">불안정해서 최종값이 없음</span>'}`;
  }
  load(0);
};

/* ================= 8. 조향 사슬 ================= */
DEMO.chain = function (sl) {
  const du = 0.02, Tm = 2;
  const mk = (id, title, ymax) => { const s = SVG(q(sl, id), 360, 196); return new Plot(s, { x: 50, y: 22, w: 296, h: 140, xr: [0, Tm], yr: [0, ymax], xl: '시간 t (s)', yn: 4, title }); };
  const PR = mk('#chain-r', ['① 요 레이트 r (rad/s)'], 0.065), PP = mk('#chain-p', ['② 방향 오차 e', ['ψ'], ' (rad)'], 0.13), PYy = mk('#chain-y', ['③ 횡오차 e', ['y'], ' (m)'], 1.7);
  const cv = C(sl, 'v');
  function fns(v) { const K = interp(TAB.V, TAB.KR, v), tau = interp(TAB.V, TAB.TR, v), th = interp(TAB.V, TAB.TH, v), A = K * du;
    const r = t => t < th ? 0 : A * (1 - Math.exp(-(t - th) / tau));
    const p = t => { const s = t - th; return s < 0 ? 0 : A * (s - tau * (1 - Math.exp(-s / tau))); };
    const y = t => { const s = t - th; return s < 0 ? 0 : v * A * (s * s / 2 - tau * s + tau * tau * (1 - Math.exp(-s / tau))); };
    return { K, tau, th, r, p, y }; }
  function upd() {
    const v = +cv.value; O(sl, 'v', f(v, 1) + ' m/s');
    const F = fns(v), ts = Array.from({ length: 201 }, (_, i) => i * Tm / 200);
    PR.clear(); PP.clear(); PYy.clear();
    PR.line(ts.map(t => [t, F.r(t)]), { stroke: COL.b, 'stroke-width': 2.6 });
    PP.line(ts.map(t => [t, F.p(t)]), { stroke: COL.o, 'stroke-width': 2.6 });
    PYy.line(ts.map(t => [t, F.y(t)]), { stroke: COL.r, 'stroke-width': 2.6 });
    E('text', { x: PR.X(1.95), y: PR.Y(0.006), 'text-anchor': 'end', class: 'tk' }, PR.og, '1차: 금방 일정해짐');
    E('text', { x: PP.X(0.08), y: PP.Y(0.12), class: 'tk' }, PP.og, '한 번 적분: 직선으로 늘어남');
    E('text', { x: PYy.X(0.08), y: PYy.Y(1.58), class: 'tk' }, PYy.og, '두 번 적분: 포물선으로 늘어남');
    KK(sl, 'out').innerHTML = `K<sub>r</sub> = <b>${f(F.K, 2)}</b>, τ<sub>r</sub> = <b>${f(F.tau, 3)}</b> s, θ<sub>r</sub> = <b>${f(F.th * 1000, 1)}</b> ms · 1 s 뒤: r = <b>${f(F.r(1), 3)}</b>, e<sub>ψ</sub> = <b>${f(F.p(1), 3)}</b> rad, e<sub>y</sub> = <b class="c-r">${f(F.y(1), 2)}</b> m · 2 s 뒤 e<sub>y</sub> = <b class="c-r">${f(F.y(2), 2)}</b> m`;
    const pn = KK(sl, 'pnow'); if (pn) tex(pn, `\\quad\\text{지금: }P(s)=\\dfrac{${f(v * F.K, 2)}\\,e^{-${f(F.th, 3)}s}}{s^2(${f(F.tau, 3)}s+1)},\\ \\text{극점 }0,0,${f(-1 / F.tau, 1)}`);
  }
  cv.oninput = upd; upd();
};

/* ================= 9. 컨볼루션 ================= */
DEMO.conv = function (sl) {
  const dt = 0.005, N = 801, ts = Array.from({ length: N }, (_, i) => i * dt);
  const INS = { '계단': t => t >= 0.5 ? 1 : 0, '짧은 펄스': t => (t >= 0.5 && t < 0.55) ? 20 : 0, '사각 0.5 s': t => (t >= 0.5 && t < 1.0) ? 1 : 0, '사각 1 s': t => (t >= 0.5 && t < 1.5) ? 1 : 0 };
  const KS = { '1차 시스템': tau => t => t < 0 ? 0 : Math.exp(-t / tau) / tau, '사각 (이동 평균)': () => t => (t >= 0 && t < 0.5) ? 2 : 0 };
  let inN = '계단', kN = '1차 시스템';
  const mkb = (host, obj, getc, setc) => { const h = KK(sl, host); h.innerHTML = ''; h.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px'; Object.keys(obj).forEach(k => { const b = H('button', { class: 'btn' + (k === getc() ? ' on' : '') }, h, k); b.onclick = () => { setc(k); h.querySelectorAll('.btn').forEach(x => x.classList.toggle('on', x === b)); rebuild(); }; }); };
  mkb('ins', INS, () => inN, v => inN = v); mkb('ks', KS, () => kN, v => kN = v);
  const svg = SVG(q(sl, '#conv-svg'), 900, 470);
  const P1 = new Plot(svg, { x: 50, y: 22, w: 830, h: 120, xr: [0, 4], yr: [0, 1.25], yn: 2, noxt: false, title: ['① 입력 u(λ)(파랑), 뒤집어서 옮긴 울림 h(t − λ)(주황, 모양만)'] });
  const P2 = new Plot(svg, { x: 50, y: 178, w: 830, h: 95, xr: [0, 4], yr: [0, 1], yn: 2, title: ['② 둘을 곱한 u(λ)·h(t − λ). 초록 넓이가 지금 출력 y(t)'] });
  const P3 = new Plot(svg, { x: 50, y: 310, w: 830, h: 120, xr: [0, 4], yr: [0, 1.2], xl: '시간 (s)', yn: 3, title: ['③ 출력 y(t): 위의 초록 넓이를 시간마다 찍은 것'] });
  const cT = C(sl, 'tau'), ct = C(sl, 't');
  let u = [], h = [], y = [], pmax = 1, hmax = 1;
  function rebuild() {
    const tau = +cT.value; O(sl, 'tau', f(tau, 2) + ' s');
    const uf = INS[inN], hf = KS[kN](tau); u = ts.map(uf); h = ts.map(hf); hmax = Math.max(...h);
    y = new Array(N).fill(0); for (let n = 0; n < N; n++) { let s = 0; for (let k = 0; k <= n; k++) if (u[k]) s += u[k] * h[n - k]; y[n] = s * dt; }
    pmax = 1e-9; for (let n = 0; n < N; n += 4) for (let k = 0; k <= n; k++) { const v = u[k] * h[n - k]; if (v > pmax) pmax = v; }
    const ym = Math.max(...y); P3.set([0, 4], [0, Math.max(0.3, ym * 1.15)]); P2.set([0, 4], [0, pmax * 1.1]);
    upd();
  }
  function upd() {
    const t = +ct.value, n = Math.round(t / dt); O(sl, 't', f(t, 2) + ' s');
    P1.clear(); P2.clear(); P3.clear();
    if (inN === '짧은 펄스') { E('line', { x1: P1.X(0.525), x2: P1.X(0.525), y1: P1.Y(0), y2: P1.Y(1.15), stroke: COL.b, 'stroke-width': 3, 'marker-end': arrowDef(svg, 'cv-a' + Math.random().toString(36).slice(2), COL.b) }, P1.dg); E('text', { x: P1.X(0.56), y: P1.Y(1.05), class: 'tk', fill: COL.b }, P1.og, '임펄스 (넓이 1)'); }
    else P1.line(ts.map((tt, i) => [tt, u[i]]), { stroke: COL.b, 'stroke-width': 2.6 });
    const fl = []; for (let i = 0; i <= n; i++) fl.push([ts[i], h[n - i] / hmax]); P1.line(fl, { stroke: COL.o, 'stroke-width': 2.4 });
    E('line', { x1: P1.X(t), x2: P1.X(t), y1: P1.o.y, y2: P1.o.y + P1.o.h, stroke: COL.ink, 'stroke-dasharray': '3 3' }, P1.dg);
    E('text', { x: P1.X(t) + 4, y: P1.o.y + 12, class: 'tk' }, P1.og, 'λ = t (지금)');
    let dpath = `M${P2.X(0)},${P2.Y(0)}`; for (let i = 0; i <= n; i++) dpath += `L${P2.X(ts[i]).toFixed(1)},${P2.Y(u[i] * h[n - i]).toFixed(1)}`; dpath += `L${P2.X(ts[n])},${P2.Y(0)}Z`;
    E('path', { d: dpath, fill: COL.g, opacity: 0.35, stroke: COL.g, 'stroke-width': 1.5 }, P2.dg);
    P3.line(ts.map((tt, i) => [tt, y[i]]), { stroke: '#adb5bd', 'stroke-dasharray': '5 4', 'stroke-width': 1.4 });
    P3.line(ts.slice(0, n + 1).map((tt, i) => [tt, y[i]]), { stroke: COL.g, 'stroke-width': 2.8 });
    P3.dot(t, y[n], { r: 6, fill: COL.g });
    KK(sl, 'out').innerHTML = `지금 t = <b>${f(t, 2)}</b> s<br>y(t) = 초록 넓이 = <span class="v">${f(y[n], 3)}</span>`;
  }
  cT.oninput = rebuild; ct.oninput = upd;
  const pb = q(sl, '[data-b="play"]');
  const lp = loop(d => { let v = +ct.value + d * 0.7; if (v >= 4) { ct.value = 4; upd(); pb.textContent = '▶ 재생'; return false; } ct.value = v; upd(); });
  pb.onclick = () => { if (lp.on) { lp.stop(); pb.textContent = '▶ 재생'; } else { if (+ct.value >= 3.99) ct.value = 0; pb.textContent = '⏸ 정지'; lp.start(); } };
  rebuild();
  return { hide() { lp.stop(); pb.textContent = '▶ 재생'; } };
};

/* ================= 10. 이동 평균 (실제 데이터) ================= */
DEMO.ma = function (sl) {
  const v = DATA.d3.v, a = DATA.d3.a, n = v.length, ts = v.map((_, k) => k * 0.02);
  const svg = SVG(q(sl, '#ma-svg'), 900, 450);
  const vmin = Math.min(...v), vmax = Math.max(...v), pv = (vmax - vmin) * 0.15;
  const P1 = new Plot(svg, { x: 56, y: 22, w: 830, h: 150, xr: [0, ts[n - 1]], yr: [vmin - pv, vmax + pv], yn: 3, title: ['Blender 기준 속도 v (m/s) · 점 하나가 한 프레임(0.02 s)'] });
  const amin = Math.min(...a), amax = Math.max(...a), pa = (amax - amin) * 0.1;
  const P2 = new Plot(svg, { x: 56, y: 212, w: 830, h: 190, xr: [0, ts[n - 1]], yr: [amin - pa, amax + pa], xl: '시간 (s)', yn: 4, title: ['가속도 (m/s²) · 회색: 그대로 차분한 값, 주황: N프레임 이동 평균 a*'] });
  P1.line(ts.map((t, k) => [t, v[k]]), { stroke: '#adb5bd', 'stroke-width': 1.4 }, P1.bg);
  for (let k = 0; k < n; k++) E('circle', { cx: P1.X(ts[k]), cy: P1.Y(v[k]), r: 2.4, fill: COL.ink }, P1.bg);
  const ck = C(sl, 'k'); let N = 5;
  const nh = KK(sl, 'ns'); [1, 3, 5, 9, 15].forEach(x => { const b = H('button', { class: 'btn' + (x === N ? ' on' : '') }, nh, 'N = ' + x); b.onclick = () => { N = x; nh.querySelectorAll('.btn').forEach(y => y.classList.toggle('on', y === b)); upd(); }; });
  const ksvg = SVG(q(sl, '#ma-k'), 240, 90);
  function ma(k) { const h = (N - 1) / 2; let s = 0, c = 0; for (let j = -h; j <= h; j++) { const i = k + j; if (i >= 0 && i < n) { s += a[i]; c++; } } return s / c; }
  function upd() {
    const k = +ck.value; O(sl, 'k', String(k)); const h = (N - 1) / 2;
    P1.clear(); P2.clear();
    const x0 = ts[Math.max(0, k - h)] - 0.01, x1 = ts[Math.min(n - 1, k + h)] + 0.01;
    for (const P of [P1, P2]) E('rect', { x: P.X(x0), y: P.o.y, width: P.X(x1) - P.X(x0), height: P.o.h, fill: COL.o, opacity: 0.13 }, P.dg);
    P2.line(ts.map((t, i) => [t, a[i]]), { stroke: '#adb5bd', 'stroke-width': 1.6 });
    for (let i = Math.max(0, k - h); i <= Math.min(n - 1, k + h); i++) P2.dot(ts[i], a[i], { r: 3.5, fill: '#495057' });
    P2.line(ts.map((t, i) => [t, ma(i)]), { stroke: COL.o, 'stroke-width': 2.8 });
    P2.dot(ts[k], ma(k), { r: 6.5, fill: COL.o, stroke: '#fff', 'stroke-width': 2 });
    ksvg.innerHTML = ''; E('text', { x: 0, y: 12, class: 'lb' }, ksvg, `h: 높이 1/${N}인 막대 ${N}개`);
    const bw = Math.min(26, 220 / N); for (let i = 0; i < N; i++) E('rect', { x: 10 + i * (bw + 2), y: 82 - 60 / Math.max(N, 1) * 1.0 * (N <= 5 ? 1 : 1), width: bw, height: 60 / N, fill: COL.o }, ksvg);
    E('line', { x1: 6, x2: 234, y1: 82, y2: 82, stroke: '#adb5bd' }, ksvg);
    const vals = []; for (let i = Math.max(0, k - h); i <= Math.min(n - 1, k + h); i++) vals.push(a[i] < 0 ? `(${f(a[i], 2)})` : f(a[i], 2));
    const raw = Math.max(...a.map(Math.abs)), sm = Math.max(...a.map((_, i) => Math.abs(ma(i))));
    KK(sl, 'out').innerHTML = `프레임 ${k}의 a* = (${vals.length <= 5 ? vals.join(' + ') : vals.slice(0, 3).join(' + ') + ' + …'}) / ${vals.length}<br>= <span class="v">${f(ma(k), 2)}</span> m/s² (평균 전 값: ${f(a[k], 2)})<br>이 구간의 최대 |a|: 평균 전 <b>${f(raw, 1)}</b>, 평균 후 <b class="c-o">${f(sm, 1)}</b>`;
  }
  ck.oninput = upd; upd();
};

/* ================= 11. 시스템 식별 ================= */
DEMO.ident = function (sl) {
  const R = { lon: { K: [20, 50, 0.01], tau: [0.05, 1.0, 0.001], th: [0, 0.1, 0.001], x: 3, name: '스로틀 → 속도', yl: 'Δv / Δu (m/s)' }, lat: { K: [0.2, 3.5, 0.005], tau: [0.01, 0.3, 0.0005], th: [0, 0.05, 0.0005], x: 1.5, name: '조향 → 요 레이트', yl: 'Δr / Δδ (1/s)' } };
  let mode = 'lon', v = 8;
  const s1 = SVG(q(sl, '#id-svg'), 760, 318), s2 = SVG(q(sl, '#id-res'), 760, 120);
  const P = new Plot(s1, { x: 62, y: 16, w: 680, h: 260, xr: [0, 3], yr: [0, 40], xl: '시간 t (s)', yl: '', yn: 5 });
  const PR = new Plot(s2, { x: 62, y: 10, w: 680, h: 80, xr: [0, 3], yr: [-1, 1], yn: 2, title: '' });
  E('text', { x: 66, y: 24, class: 'tk' }, s2, '측정 − 모델 (차이)');
  const cK = C(sl, 'K'), cT = C(sl, 'tau'), cH = C(sl, 'th');
  const mh = KK(sl, 'modes'), sh = KK(sl, 'speeds');
  Object.keys(R).forEach(m => { const b = H('button', { class: 'btn' + (m === mode ? ' on' : '') }, mh, R[m].name); b.onclick = () => { mode = m; mh.querySelectorAll('.btn').forEach(x => x.classList.toggle('on', x === b)); setup(true); }; });
  TAB.V.forEach(x => { const b = H('button', { class: 'btn' + (x === v ? ' on' : '') }, sh, x + ' m/s'); b.onclick = () => { v = x; sh.querySelectorAll('.btn').forEach(y => y.classList.toggle('on', y === b)); setup(true); }; });
  let y = [], ts = [], K0 = 1;
  function setup(guess) {
    const r = R[mode]; for (const [c, k] of [[cK, 'K'], [cT, 'tau'], [cH, 'th']]) { c.min = r[k][0]; c.max = r[k][1]; c.step = r[k][2]; }
    y = DATA.step.curves[`${mode}_${v}`]; ts = y.map((_, k) => 0.02 * (k + 1)); K0 = y.slice(-20).reduce((s, x) => s + x, 0) / 20;
    P.o.yl = r.yl; P.set([0, r.x], [0, K0 * 1.15]); PR.set([0, r.x], [-1, 1]);
    if (guess) doGuess(); else upd();
  }
  function doGuess() { const r = R[mode]; cK.value = K0 * 0.8; cT.value = mode === 'lon' ? 0.7 : 0.2; cH.value = mode === 'lon' ? 0.04 : 0.03; upd(); }
  function doFit() { const ft = DATA.step.fits[v][mode]; cK.value = ft.K; cT.value = ft.tau; cH.value = ft.theta; upd(); }
  const model = (t, K, tau, th) => t < th ? 0 : K * (1 - Math.exp(-(t - th) / tau));
  function upd() {
    const K = +cK.value, tau = +cT.value, th = +cH.value; O(sl, 'K', f(K, 2)); O(sl, 'tau', f(tau, 3) + ' s'); O(sl, 'th', f(th * 1000, 1) + ' ms');
    P.clear(); PR.clear(); const xm = R[mode].x;
    for (let k = 0; k < y.length; k++) if (ts[k] <= xm + 1e-9) E('circle', { cx: P.X(ts[k]), cy: P.Y(y[k]), r: 3, fill: '#868e96' }, P.dg);
    P.line([[0, 0.632 * K], [th + tau, 0.632 * K], [th + tau, 0]], { stroke: COL.g, 'stroke-dasharray': '4 4', 'stroke-width': 1.4 });
    P.line([[0, K], [xm, K]], { stroke: COL.gray, 'stroke-dasharray': '6 4', 'stroke-width': 1.2 });
    const pts = []; for (let i = 0; i <= 400; i++) { const t = i * xm / 400; pts.push([t, model(t, K, tau, th)]); } P.line(pts, { stroke: COL.b, 'stroke-width': 2.6 });
    E('text', { x: P.X(th + tau) + 5, y: P.Y(0.632 * K) + 15, class: 'tk', fill: COL.g }, P.og, `63 % 지점: t = θ + τ = ${f((th + tau) * 1000, 0)} ms`);
    E('text', { x: P.o.x + P.o.w - 8, y: P.o.y + P.o.h - 10, 'text-anchor': 'end', class: 'tk' }, P.og, `회색 점: 측정값 (${R[mode].name}, ${v} m/s) · 파란 선: 모델`);
    let se = 0, mr = 0; const res = []; for (let k = 0; k < y.length; k++) { const e = y[k] - model(ts[k], K, tau, th); se += e * e; res.push([ts[k], e]); if (ts[k] <= xm) mr = Math.max(mr, Math.abs(e)); }
    const rm = Math.sqrt(se / y.length) / K0 * 100; const lim = Math.max(mr * 1.15, K0 * 0.01); PR.set([0, xm], [-lim, lim]); PR.clear();
    PR.line(res.filter(p => p[0] <= xm), { stroke: COL.r, 'stroke-width': 1.8 });
    const ft = DATA.step.fits[v][mode];
    KK(sl, 'out').innerHTML = `맞춤 오차 RMSE = <b class="${rm < 1 ? 'c-g' : 'c-r'}">${f(rm, rm < 1 ? 3 : 1)} %</b> <span class="mut">(최종값 대비)</span><br><b>최소제곱 결과</b> (표 2-4)<br>K = ${f(ft.K, 3)}, τ = ${f(ft.tau, 4)} s, θ = ${f(ft.theta * 1000, 1)} ms<br><span class="mut">이때 RMSE = ${f(ft.rmse * 100, 3)} %</span>`;
  }
  [cK, cT, cH].forEach(c => c.oninput = upd);
  q(sl, '[data-b="fit"]').onclick = doFit; q(sl, '[data-b="guess"]').onclick = doGuess;
  setup(true);
};

/* ================= 12. 식별 결과 해석 ================= */
/* ================= 13. 경로 오차 ================= */
DEMO.err = function (sl) {
  const W = 760, Hh = 350, S = 38;
  const svg = SVG(q(sl, '#err-svg'), W, Hh); svg.style.overflow = 'hidden';
  const aB = arrowDef(svg, 'er-b', '#495057'), aO = arrowDef(svg, 'er-o', COL.o), aR = arrowDef(svg, 'er-r', COL.r);
  E('rect', { x: 0, y: 0, width: W, height: Hh, fill: '#f8f9fa', stroke: '#d9dde2', rx: 10 }, svg);
  const X = x => (x + 0.5) * S, Y = y => Hh / 2 - y * S, ix = px => px / S - 0.5, iy = py => (Hh / 2 - py) / S;
  const path = []; for (let x = 0; x <= 19.01; x += 0.5) path.push([x, 1.8 * Math.sin(x / 3.0)]);
  E('polyline', { points: path.map(p => X(p[0]) + ',' + Y(p[1])).join(' '), fill: 'none', stroke: '#adb5bd', 'stroke-width': 3 }, svg);
  for (const p of path) E('circle', { cx: X(p[0]), cy: Y(p[1]), r: 2.6, fill: '#868e96' }, svg);
  E('text', { x: 12, y: 22, class: 'tk' }, svg, '회색 선: 기준 경로 (점을 이은 선분)');
  const car = E('g', { class: 'drag' }, svg);
  E('rect', { x: -1.0 * S, y: -0.95 * S, width: 4.6 * S, height: 1.9 * S, rx: 6, fill: '#e7f0fe', 'fill-opacity': 0.55, stroke: COL.b, 'stroke-width': 2 }, car);
  const dyn = E('g', { 'pointer-events': 'none' }, svg);
  E('circle', { r: 5, fill: COL.ink }, car);
  const nose = E('circle', { r: 9, fill: '#fff', stroke: COL.b, 'stroke-width': 3, class: 'drag' }, svg);
  let st = { x: 6.0, y: 2.7, psi: 0.25 };
  const cv = C(sl, 'v');
  function near() { let best = { d: 1e9 }; for (let i = 0; i < path.length - 1; i++) { const [ax, ay] = path[i], [bx, by] = path[i + 1]; const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; let t = ((st.x - ax) * dx + (st.y - ay) * dy) / l2; t = clamp(t, 0, 1); const px = ax + t * dx, py = ay + t * dy, d = Math.hypot(st.x - px, st.y - py); if (d < best.d) { const l = Math.sqrt(l2); best = { d, px, py, tx: dx / l, ty: dy / l }; } } return best; }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  function upd() {
    const v = +cv.value; O(sl, 'v', f(v, 1) + ' m/s');
    car.setAttribute('transform', `translate(${X(st.x)},${Y(st.y)}) rotate(${-st.psi * 180 / Math.PI})`);
    const nx = st.x + 4.0 * Math.cos(st.psi), ny = st.y + 4.0 * Math.sin(st.psi); nose.setAttribute('cx', X(nx)); nose.setAttribute('cy', Y(ny));
    const b = near(), n = [-b.ty, b.tx], ey = n[0] * (st.x - b.px) + n[1] * (st.y - b.py), psis = Math.atan2(b.ty, b.tx), ep = wrap(st.psi - psis), eyd = v * Math.sin(ep);
    dyn.innerHTML = '';
    E('line', { x1: X(b.px), y1: Y(b.py), x2: X(b.px + n[0] * 1.2), y2: Y(b.py + n[1] * 1.2), stroke: '#495057', 'stroke-width': 2, 'marker-end': aB }, dyn);
    E('text', { x: X(b.px + n[0] * 1.35) + 4, y: Y(b.py + n[1] * 1.35), class: 'lb', fill: '#495057' }, dyn, 'n');
    E('line', { x1: X(b.px), y1: Y(b.py), x2: X(st.x), y2: Y(st.y), stroke: COL.v, 'stroke-width': 3 }, dyn);
    E('circle', { cx: X(b.px), cy: Y(b.py), r: 6, fill: COL.o }, dyn);
    E('text', { x: X(b.px) + 8, y: Y(b.py) + 18, class: 'lb', fill: COL.o }, dyn, 'p*');
    lab(dyn, (X(b.px) + X(st.x)) / 2 + 8, (Y(b.py) + Y(st.y)) / 2, ['e', ['y'], ` = ${f(ey, 2)} m`], { class: 'lb', fill: COL.v });
    E('line', { x1: X(st.x), y1: Y(st.y), x2: X(st.x + 3.2 * b.tx), y2: Y(st.y + 3.2 * b.ty), stroke: COL.g, 'stroke-dasharray': '6 4', 'stroke-width': 2 }, dyn);
    lab(dyn, X(st.x + 3.3 * b.tx) + 4, Y(st.y + 3.3 * b.ty) + 4, ['경로 방향 ψ*'], { class: 'tk', fill: COL.g });
    const r = 1.6, a0 = psis, a1 = st.psi; let arc = ''; for (let i = 0; i <= 20; i++) { const a = a0 + (wrap(a1 - a0)) * i / 20; arc += (i ? 'L' : 'M') + X(st.x + r * Math.cos(a)) + ',' + Y(st.y + r * Math.sin(a)); }
    E('path', { d: arc, fill: 'none', stroke: COL.b, 'stroke-width': 2 }, dyn);
    const am = a0 + wrap(a1 - a0) / 2; lab(dyn, X(st.x + 2.0 * Math.cos(am)) + 4, Y(st.y + 2.0 * Math.sin(am)), ['e', ['ψ']], { class: 'lb', fill: COL.b });
    const vs = 0.22, vx = st.x + v * vs * Math.cos(st.psi), vy = st.y + v * vs * Math.sin(st.psi);
    if (v > 0.1) E('line', { x1: X(st.x), y1: Y(st.y), x2: X(vx), y2: Y(vy), stroke: COL.o, 'stroke-width': 3, 'marker-end': aO }, dyn);
    if (Math.abs(eyd) > 0.05) { E('line', { x1: X(vx), y1: Y(vy), x2: X(vx - n[0] * eyd * vs), y2: Y(vy - n[1] * eyd * vs), stroke: '#ced4da', 'stroke-dasharray': '3 3' }, dyn); E('line', { x1: X(st.x), y1: Y(st.y), x2: X(st.x + n[0] * eyd * vs), y2: Y(st.y + n[1] * eyd * vs), stroke: COL.r, 'stroke-width': 3, 'marker-end': aR }, dyn); }
    E('text', { x: X(vx) + 6, y: Y(vy) - 4, class: 'lb', fill: COL.o }, dyn, 'v');
    KK(sl, 'out').innerHTML = `<b>횡오차</b> e<sub>y</sub> = n<sup>T</sup>(p − p*) = <span class="v">${f(ey, 2)}</span> m <span class="mut">(${ey >= 0 ? '경로 왼쪽' : '경로 오른쪽'})</span><br><b>방향 오차</b> e<sub>ψ</sub> = ψ − ψ* = <span class="v">${f(ep, 3)}</span> rad (${f(ep * 180 / Math.PI, 1)}°)<br><b>속도 오차</b> e<sub>v</sub> = v − v* = ${f(v, 1)} − 8 = <span class="v">${f(v - 8, 1)}</span> m/s<br><span class="c-r"><b>옆으로 멀어지는 빠르기</b></span> ė<sub>y</sub> = v sin e<sub>ψ</sub> = <span class="v">${f(eyd, 2)}</span> m/s<br><span class="mut">근사 v·e<sub>ψ</sub> = ${f(v * ep, 2)} m/s</span>`;
  }
  let off = [0, 0];
  drag(car, svg, p => { st.x = clamp(ix(p.x) - off[0], 0, 19); st.y = clamp(iy(p.y) - off[1], -4.2, 4.2); upd(); }, p => { off = [ix(p.x) - st.x, iy(p.y) - st.y]; });
  drag(nose, svg, p => { st.psi = Math.atan2(iy(p.y) - st.y, ix(p.x) - st.x); upd(); });
  cv.oninput = upd; upd();
};

/* ================= 14. FF vs FF+FB ================= */
DEMO.fffb = function (sl) {
  const v = 8, dt = 0.02, Ns = 500, L = 2.7, k1 = 1.35, k2 = 0.21;
  const ref = [{ x: 0, y: 0, p: -0.573, k: 0 }];
  for (let i = 1; i <= Ns + 60; i++) { const t = i * dt, r = ref[i - 1]; const k = 0.09 * Math.sin(2 * Math.PI * t / 5); ref.push({ x: r.x + v * Math.cos(r.p) * dt, y: r.y + v * Math.sin(r.p) * dt, p: r.p + v * k * dt, k }); }
  ref[0].k = 0;
  const xs = ref.map(r => r.x), ys = ref.map(r => r.y), xmin = Math.min(...xs) - 3, xmax = Math.max(...xs) + 3, ymid = (Math.min(...ys) + Math.max(...ys)) / 2;
  const W = 800, Hh = 300, S = W / (xmax - xmin);
  const svg = SVG(q(sl, '#ff-svg'), W, Hh);
  E('rect', { x: 0, y: 0, width: W, height: Hh, fill: '#f8f9fa', stroke: '#d9dde2', rx: 10 }, svg);
  const X = x => (x - xmin) * S, Y = y => Hh / 2 - (y - ymid) * S;
  E('polyline', { points: ref.slice(0, Ns).map(r => X(r.x) + ',' + Y(r.y)).join(' '), fill: 'none', stroke: '#adb5bd', 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
  E('text', { x: 12, y: 20, class: 'tk' }, svg, '회색 선: 기준 경로 (8 m/s로 10초)');
  const gFF = E('path', { fill: 'none', stroke: COL.o, 'stroke-width': 2.6 }, svg), gFB = E('path', { fill: 'none', stroke: COL.b, 'stroke-width': 2.6 }, svg);
  const carDot = E('circle', { r: 6, fill: COL.ink }, svg);
  const s2 = SVG(q(sl, '#ff-e'), 800, 160);
  const PE = new Plot(s2, { x: 56, y: 18, w: 730, h: 110, xr: [0, 10], yr: [-1, 1], xl: '시간 (s)', yn: 4, title: ['횡오차 e', ['y'], ' (m) · 주황: FF만, 파랑: FF + FB'] });
  const cm = C(sl, 'm');
  function sim(fb, m) {
    let x = 0, y = 0, p = -0.573, i0 = 0; const out = [];
    for (let s = 0; s < Ns; s++) {
      let best = { d: 1e9 }; for (let i = Math.max(0, i0 - 5); i < Math.min(ref.length - 1, i0 + 60); i++) { const a = ref[i], b = ref[i + 1]; const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy; let t = clamp(((x - a.x) * dx + (y - a.y) * dy) / l2, 0, 1); const px = a.x + t * dx, py = a.y + t * dy, d = Math.hypot(x - px, y - py); if (d < best.d) { const l = Math.sqrt(l2); best = { d, i, px, py, tx: dx / l, ty: dy / l, k: a.k + t * (b.k - a.k) }; } }
      i0 = best.i; const n = [-best.ty, best.tx], ey = n[0] * (x - best.px) + n[1] * (y - best.py), ep = Math.atan2(Math.sin(p - Math.atan2(best.ty, best.tx)), Math.cos(p - Math.atan2(best.ty, best.tx)));
      let d = Math.atan(L * best.k); if (fb) d -= k1 * ep + k2 * ey; d = clamp(d, -0.6, 0.6);
      out.push({ x, y, ey, t: s * dt });
      const kap = m * Math.tan(d) / L; x += v * Math.cos(p) * dt; y += v * Math.sin(p) * dt; p += v * kap * dt;
    }
    return out;
  }
  let R = {}, anim = { on: false, mode: 'fb', n: 0 };
  const pth = (arr, n) => arr.slice(0, n).map((r, i) => (i ? 'L' : 'M') + X(r.x).toFixed(1) + ',' + Y(r.y).toFixed(1)).join('');
  function draw() {
    const nF = anim.on && anim.mode === 'ff' ? anim.n : (R.ffShown ? Ns : 0), nB = anim.on && anim.mode === 'fb' ? anim.n : (R.fbShown ? Ns : 0);
    gFF.setAttribute('d', nF ? pth(R.ff, nF) : ''); gFB.setAttribute('d', nB ? pth(R.fb, nB) : '');
    const cur = anim.on ? R[anim.mode][Math.min(anim.n, Ns - 1)] : null; if (cur) { carDot.style.display = ''; carDot.setAttribute('cx', X(cur.x)); carDot.setAttribute('cy', Y(cur.y)); } else carDot.style.display = 'none';
    let mx = 0.3; for (const k of ['ff', 'fb']) if ((k === 'ff' ? nF : nB)) for (const r of R[k]) mx = Math.max(mx, Math.abs(r.ey));
    PE.set([0, 10], [-mx * 1.1, mx * 1.1]); PE.clear();
    if (nF) PE.line(R.ff.slice(0, nF).map(r => [r.t, r.ey]), { stroke: COL.o, 'stroke-width': 2.3 });
    if (nB) PE.line(R.fb.slice(0, nB).map(r => [r.t, r.ey]), { stroke: COL.b, 'stroke-width': 2.3 });
    const mFF = Math.max(...R.ff.map(r => Math.abs(r.ey))), mFB = Math.max(...R.fb.map(r => Math.abs(r.ey)));
    KK(sl, 'out').innerHTML = `차가 표가 예상한 회전의 <b>${f(+cm.value * 100, 0)} %</b>만큼 돈다고 가정<br>최대 |e<sub>y</sub>|: <b class="c-o">FF만 ${R.ffShown ? f(mFF, 2) + ' m' : '(주행 전)'}</b> · <b class="c-b">FF + FB ${R.fbShown ? f(mFB, 2) + ' m' : '(주행 전)'}</b>`;
  }
  function recompute() { O(sl, 'm', f(+cm.value * 100, 0) + ' %'); const m = +cm.value; const fs = R.ffShown, bs = R.fbShown; R = { ff: sim(false, m), fb: sim(true, m), ffShown: fs, fbShown: bs }; draw(); }
  const lp = loop(d => { anim.n += Math.round(d / dt * 2.5) || 1; if (anim.n >= Ns) { anim.on = false; R[anim.mode + 'Shown'] = true; draw(); return false; } draw(); });
  const mb = sl.querySelectorAll('[data-m]');
  const setMode = m => { anim.mode = m; mb.forEach(b => b.classList.toggle('on', b.dataset.m === m)); };
  mb.forEach(b => b.onclick = () => { setMode(b.dataset.m); run(); });
  function run() { lp.stop(); anim.on = true; anim.n = 0; R[anim.mode + 'Shown'] = false; lp.start(); }
  q(sl, '[data-b="run"]').onclick = run;
  cm.oninput = recompute;
  setMode('ff'); R.ffShown = true; R.fbShown = true; recompute();
  return { hide() { lp.stop(); if (anim.on) { anim.on = false; R[anim.mode + 'Shown'] = true; draw(); } } };
};

/* ================= 15. 그림 2-6 ================= */
DEMO.fig26 = function (sl) {
  const box = q(sl, '#f26');
  const G = [
    { n: '기준 주행 (Blender)', c: '#495057', r: [[0, 0, 12.3, 100]], t: '기준점마다 기준 속도 v*, 목표 가속도 a*(5프레임 평균), 목표 곡률 κ*(5프레임 앞), 기준 자세 θ*·φ*, 경로와 방향 ψ*, 그 점의 Mₛ를 내보낸다.' },
    { n: '피드포워드: 표 역조회', c: COL.b, r: [[18.6, 0, 15.6, 21], [18.6, 28.8, 15.6, 22]], t: '"이 속도와 경사에서 a*를 내려면 스로틀이 얼마?", "κ*를 내려면 조향이 얼마?"를 측정해 둔 표에서 거꾸로 찾는다(식 2-3). 아래 식의 파란 부분이다.' },
    { n: '오차 계산', c: COL.v, r: [[18.6, 66.5, 17, 16]], t: '차의 상태와 기준 경로로 e_v, e_ψ, e_y를 계산한다(식 2-4, 슬라이드 14).' },
    { n: '피드백: 속도 PI · 조향 PID', c: COL.o, r: [[40.8, 15, 12.2, 16], [40.8, 46.5, 12.2, 22.5]], t: '오차로 보정량 Δu_thr, Δδ를 계산한다(식 2-5, 2-6의 주황 부분). 조건부 적분은 입력이 한계에 걸리면 적분을 멈추는 방식이다.' },
    { n: '게인 스케줄', c: COL.g, r: [[38.8, 74.5, 14.4, 21.5]], t: '지금 속도와 그 점의 Mₛ에 맞춰, 미리 계산해 둔 게인 6개를 보간한다(D3, D4).' },
    { n: '합치기와 한계 (포화)', c: COL.r, r: [[58.3, 3, 23.6, 42.5]], t: 'FF와 FB를 더한 뒤 스로틀 ±1, 조향각 ±0.61 rad, 조향 변화율 ±2 rad/s를 넘지 않게 자른다.' },
    { n: 'Genesis 차량 → 되돌아오는 선 (폐루프)', c: '#0b7285', r: [[84.4, 3, 13.2, 55], [15.6, 95, 84, 5]], t: '0.02초마다 입력을 받아 새 상태를 돌려준다. 그 상태가 다시 오차 계산으로 들어가는 고리가 폐루프(닫힌 고리)다.' },
  ];
  const divs = []; G.forEach(g => g.r.forEach(r => { const d = H('div', { class: 'hot', style: `left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%;border-color:${g.c};background:${g.c}1a` }, box); d._g = g; divs.push(d); }));
  const hb = KK(sl, 'hb');
  G.forEach(g => { const b = H('button', { class: 'btn', style: `text-align:left;border-radius:8px;border-left:5px solid ${g.c}` }, hb, g.n); b.onclick = () => { const on = !b.classList.contains('on'); hb.querySelectorAll('.btn').forEach(x => x.classList.remove('on')); divs.forEach(d => d.style.display = 'none'); if (on) { b.classList.add('on'); divs.filter(d => d._g === g).forEach(d => d.style.display = 'block'); KK(sl, 'out').innerHTML = `<b style="color:${g.c}">${g.n}</b><br>${g.t}`; } else KK(sl, 'out').innerHTML = '<span class="mut">버튼을 누르면 그림에 그 부분이 표시된다.</span>'; }; });
  KK(sl, 'out').innerHTML = '<span class="mut">버튼을 누르면 그림에 그 부분이 표시된다.</span>';
};

/* ================= 16. 정리 ================= */
/* ================= 서론 영상 ================= */
DEMO.intro = function (sl) {
  const v = q(sl, 'video');
  return { show() { try { v.currentTime = 0; const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }, hide() { v.pause(); } };
};

/* ================= 진행 (슬라이드 넘기기) ================= */
const TOPICS = window.DECK_TOPICS || ['① 시스템', '② 미분방정식', '③ 푸리에·라플라스', '④ 극점·영점', '⑤ 응답·컨볼루션', '⑥ 시스템 식별', '⑦ 오차·FF/FB', '정리'];
const AGSUB = window.DECK_AGSUB || ['상태·입력·출력, 선형과 비선형', '1차 시스템(속도), 2차 시스템(서스펜션)', '원에 감기, e^st, 미분이 s 곱하기가 되는 이유', '극점 위치와 응답 모양, 조향 전달함수', '임펄스 응답, 5프레임 이동 평균', '측정한 계단 응답에 맞추기, K와 τ 읽기', '오차 세 개, FF와 FB, 그림 2-6', '세 가지 예로 한 번에'];
const slides = [...document.querySelectorAll('.slide')];
const deck = document.getElementById('deck'), stage = document.getElementById('stage'), notes = document.getElementById('notes');
let cur = -1; const inst = {};
slides.forEach((s, i) => { H('div', { class: 'sno' }, s, `슬라이드 ${i} / ${slides.length - 1}`); });
const tn = document.getElementById('topics');
TOPICS.forEach((t, i) => { const b = H('button', {}, tn, t); b.onclick = () => go(slides.findIndex(s => +s.dataset.topic === i)); });
const ag = document.getElementById('agenda');
if (ag) TOPICS.slice(0, 7).forEach((t, i) => { const d = H('div', {}, ag, `<em>슬라이드 ${slides.findIndex(s => +s.dataset.topic === i)}~</em><b>${t}</b><span>${AGSUB[i]}</span>`); d.onclick = () => go(slides.findIndex(s => +s.dataset.topic === i)); });
function fit() { const r = stage.getBoundingClientRect(); const s = Math.min((r.width - 20) / 1280, (r.height - 20) / 720); deck.style.transform = `scale(${s})`; deck.style.left = ((r.width - 1280 * s) / 2) + 'px'; deck.style.top = ((r.height - 720 * s) / 2) + 'px'; }
function go(i) {
  i = clamp(i, 0, slides.length - 1); if (i === cur) return;
  if (cur >= 0) { slides[cur].classList.remove('on'); const o = inst[cur]; if (o && o.hide) o.hide(); }
  cur = i; const s = slides[i]; s.classList.add('on');
  const dn = s.dataset.demo;
  if (dn && !(i in inst)) { try { inst[i] = DEMO[dn](s) || {}; } catch (e) { console.error(dn, e); inst[i] = {}; } }
  if (inst[i] && inst[i].show) inst[i].show();
  if (notes) { const nt = s.querySelector('.note'); notes.innerHTML = `<div class="nslide">슬라이드 ${i} · 노트</div>` + (nt ? nt.innerHTML : ''); notes.scrollTop = 0; }
  document.getElementById('count').textContent = `${i} / ${slides.length - 1}`;
  const tp = +s.dataset.topic; tn.querySelectorAll('button').forEach((b, j) => { b.classList.toggle('on', j === tp); b.classList.toggle('done', j < tp); });
  history.replaceState(null, '', '#' + i);
}
document.getElementById('prev').onclick = () => go(cur - 1);
document.getElementById('next').onclick = () => go(cur + 1);
const tb = document.getElementById('tnote');
const toggleNotes = () => { if (!notes || !tb) return; notes.classList.toggle('hide'); tb.classList.toggle('on', !notes.classList.contains('hide')); fit(); };
if (tb) tb.onclick = toggleNotes;
document.addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); go(cur + 1); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1); }
  else if (e.key === 'n' || e.key === 'N' || e.key === 'ㅜ') toggleNotes();
});
window.addEventListener('resize', fit);
function boot() {
  if (window.renderMathInElement) { try { renderMathInElement(deck, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false, strict: 'ignore' }); } catch (e) { console.error(e); } }
  fit(); const h = parseInt((location.hash || '#0').slice(1)); go(isFinite(h) ? h : 0);
}
if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
