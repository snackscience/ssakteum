// 공통 도우미: API, 화면 조각, 통계, SVG 차트
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = ['#2563eb', '#0ea5e9', '#1e3a8a', '#60a5fa', '#6366f1', '#0891b2', '#93c5fd', '#475569', '#1d4ed8', '#7dd3fc'];

// 모든 요청은 Apps Script 웹 앱 하나(API_URL)로 보냅니다. 로그인 토큰은 이 기기(localStorage)에 저장해요.
const TOKEN_KEY = 'ssak_token';
async function api(url, opt = {}) {
  if (!window.API_URL || /붙여/.test(window.API_URL)) throw new Error('config.js 에 Apps Script 웹 앱 주소를 먼저 넣어 주세요.');
  const [path, qs] = url.split('?');
  const payload = { method: opt.method || 'GET', path, query: Object.fromEntries(new URLSearchParams(qs || '')), body: opt.body || {}, token: localStorage.getItem(TOKEN_KEY) || '' };
  let j;
  try {
    const r = await fetch(window.API_URL, { method: 'POST', body: JSON.stringify(payload), redirect: 'follow' }); // text/plain → 사전요청 없음
    j = await r.json();
  } catch (e) { throw new Error('서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'); }
  if (j.status === 401 && !path.includes('/login')) { localStorage.removeItem(TOKEN_KEY); if (!/index\.html$|\/$/.test(location.pathname)) location.href = './'; throw new Error(j.error); }
  if (j.status !== 200) throw new Error(j.error || '문제가 생겼어요. 다시 시도해 주세요.');
  if (j.data && j.data.token) localStorage.setItem(TOKEN_KEY, j.data.token);
  if (path === '/api/logout') localStorage.removeItem(TOKEN_KEY);
  return j.data;
}
function toast(msg) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2200);
}
const todayKST = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const wday = d => WD[new Date(d + 'T00:00:00').getDay()];
const isWeekendNext = d => { const w = new Date(d + 'T00:00:00').getDay(); return w === 5 || w === 6 || w === 0; };
const fmtDate = d => { const [, m, dd] = d.split('-'); return `${+m}/${+dd}(${wday(d)})`; };
const fx = (v, n = 2) => v == null || !isFinite(v) ? '–' : Number(v).toFixed(n);

// ---------- 통계 ----------
const S = {
  mean: a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN,
  sd: a => { if (a.length < 2) return NaN; const m = S.mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); },
  se: a => S.sd(a) / Math.sqrt(a.length),
  tcrit(df) { // 95% 양측 t 임계값(근사)
    const T = { 1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228, 12: 2.179, 15: 2.131, 20: 2.086, 25: 2.06, 30: 2.042, 40: 2.021, 60: 2.0, 120: 1.98 };
    if (df <= 0) return NaN; const ks = Object.keys(T).map(Number); let k = ks.find(x => x >= df) || 120; return df > 120 ? 1.96 : T[k];
  },
  ci(a) { const m = S.mean(a), h = S.tcrit(a.length - 1) * S.se(a); return [m - h, m + h]; },
  // 정규화 불완전 베타 함수 → F 분포 p값
  betacf(a, b, x) { let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d;
    for (let m = 1; m <= 200; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break; } return h; },
  lgamma(z) { const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let x = z, y = z, t = x + 5.5; t -= (x + .5) * Math.log(t); let s = 1.000000000190015; for (const c of g) s += c / ++y; return -t + Math.log(2.5066282746310005 * s / x); },
  ibeta(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(S.lgamma(a + b) - S.lgamma(a) - S.lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * S.betacf(a, b, x) / a : 1 - bt * S.betacf(b, a, 1 - x) / b; },
  fP(F, d1, d2) { return S.ibeta(d2 / (d2 + d1 * F), d2 / 2, d1 / 2); },
  anova(groups) { // groups: [[...], ...]
    const g = groups.filter(a => a.length); const all = g.flat(); const N = all.length, k = g.length;
    if (k < 2 || N - k < 1) return null; const gm = S.mean(all);
    const ssb = g.reduce((s, a) => s + a.length * (S.mean(a) - gm) ** 2, 0);
    const ssw = g.reduce((s, a) => { const m = S.mean(a); return s + a.reduce((t, v) => t + (v - m) ** 2, 0); }, 0);
    const d1 = k - 1, d2 = N - k; const F = (ssb / d1) / (ssw / d2 || 1e-12);
    return { F, d1, d2, p: S.fP(F, d1, d2), eta2: ssb / (ssb + ssw || 1e-12) };
  },
  pText: p => p == null || !isFinite(p) ? '–' : p < .0001 ? '.0001보다 작음' : p.toFixed(4).replace(/^0/, ''),
};

// ---------- SVG 차트 ----------
// 꺾은선: xs = 날짜 라벨 배열, series = [{name,color,ys:[값|null], errs:[반폭|null]}]
function lineChart({ xs, series, yLabel = '', yMin = 0, height = 300, fine = 0 }) {
  const W = 720, H = height, L = 56, R = 34, T = 18, B = 42;
  const vals = series.flatMap(s => s.ys.map((y, i) => y == null ? null : y + (s.errs?.[i] || 0))).filter(v => v != null);
  if (!vals.length || !xs.length) return '<div class="muted small" style="padding:30px;text-align:center">아직 그릴 데이터가 없어요.</div>';
  let yMax = Math.max(...vals); const lo = yMin ?? Math.min(...vals); if (yMax <= lo) yMax = lo + 1;
  const step = Math.max(fine || 0, niceStep((yMax - lo) / 5)); yMax = Math.ceil(yMax / step - 1e-9) * step;
  const X = i => xs.length === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (xs.length - 1);
  const Y = v => T + (H - T - B) * (1 - (v - lo) / (yMax - lo));
  let g = '';
  g += fineGrid(lo, yMax, fine, Y, L, W - R);
  const dec = fine ? 1 : (step < 1 ? 1 : 0);
  for (let i = 0, v = lo; v <= yMax + 1e-9; i++, v = lo + i * step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#dfe4ee"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#7b849b">${v.toFixed(dec)}</text>`;
  const every = Math.ceil(xs.length / 10);
  xs.forEach((x, i) => { if (i % every === 0) g += `<text x="${X(i)}" y="${H - B + 18}" text-anchor="middle" font-size="11" fill="#7b849b">${esc(x)}</text>`; });
  g += `<text x="14" y="${(T + H - B) / 2}" transform="rotate(-90 14 ${(T + H - B) / 2})" text-anchor="middle" font-size="11.5" fill="#46506b">${esc(yLabel)}</text>`;
  for (const s of series) {
    let d = '', pen = false;
    s.ys.forEach((y, i) => { if (y == null) { if (!s.connect) pen = false; return; } d += (pen ? 'L' : 'M') + X(i) + ' ' + Y(y) + ' '; pen = true; });
    g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="6 5"' : ''}/>`;
    s.ys.forEach((y, i) => { if (y == null) return; const e = s.errs?.[i];
      if (e) g += `<line x1="${X(i)}" x2="${X(i)}" y1="${Y(y - e)}" y2="${Y(y + e)}" stroke="${s.color}" stroke-width="1.5" opacity=".6"/>`;
      g += `<circle cx="${X(i)}" cy="${Y(y)}" r="4" fill="#fff" stroke="${s.color}" stroke-width="2.2"><title>${esc(s.name)} ${esc(xs[i])}: ${fx(y, fine ? 1 : 1)}</title></circle>`; });
  }
  const leg = series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}">${g}</svg><div class="legend">${leg}</div></div>`;
}
// 점 그래프 + 평균·95% 신뢰구간 (종이컵 비행체의 조건 비교 그림과 같은 방식)
function dotPlot({ groups, yLabel = '', height = 300, fine = 0 }) {
  const W = 720, H = height, L = 56, R = 16, T = 18, B = 42;
  const all = groups.flatMap(g => g.values); if (!all.length) return '<div class="muted small" style="padding:30px;text-align:center">아직 그릴 데이터가 없어요.</div>';
  const cis = groups.map(g => g.values.length > 1 ? S.ci(g.values) : [S.mean(g.values), S.mean(g.values)]);
  let lo = Math.min(...all, ...cis.map(c => c[0])), hi = Math.max(...all, ...cis.map(c => c[1]));
  if (hi === lo) { hi += .5; lo -= .5; } const pad = (hi - lo) * .12; lo = Math.max(0, lo - pad); hi += pad;
  const step = Math.max(fine || 0, niceStep((hi - lo) / 5));
  if (fine) { lo = Math.floor(lo / fine + 1e-9) * fine; hi = Math.ceil(hi / fine - 1e-9) * fine; }
  const Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo)); const bw = (W - L - R) / groups.length;
  let g = fineGrid(lo, hi, fine, Y, L, W - R); const dec = fine ? 1 : (step < 1 ? 1 : 0);
  for (let i = 0, v0 = Math.ceil(lo / step - 1e-9) * step, v = v0; v <= hi + 1e-9; i++, v = v0 + i * step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#dfe4ee"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#7b849b">${v.toFixed(dec)}</text>`;
  g += `<text x="14" y="${(T + H - B) / 2}" transform="rotate(-90 14 ${(T + H - B) / 2})" text-anchor="middle" font-size="11.5" fill="#46506b">${esc(yLabel)}</text>`;
  groups.forEach((gr, i) => {
    const cx = L + bw * i + bw / 2; let seed = 7 + i * 13; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    gr.values.forEach(v => g += `<circle cx="${cx - bw * .14 + (rnd() - .5) * bw * .32}" cy="${Y(v)}" r="3.6" fill="${gr.color}" opacity=".55"/>`);
    const m = S.mean(gr.values), [a, b] = cis[i], mx = cx + bw * .16;
    g += `<line x1="${mx}" x2="${mx}" y1="${Y(a)}" y2="${Y(b)}" stroke="${gr.color}" stroke-width="2"/><line x1="${mx - 6}" x2="${mx + 6}" y1="${Y(a)}" y2="${Y(a)}" stroke="${gr.color}" stroke-width="2"/><line x1="${mx - 6}" x2="${mx + 6}" y1="${Y(b)}" y2="${Y(b)}" stroke="${gr.color}" stroke-width="2"/>`;
    g += `<rect x="${mx - 6}" y="${Y(m) - 6}" width="12" height="12" rx="2" fill="${gr.color}"><title>${esc(gr.name)} 평균 ${fx(m)}</title></rect>`;
    g += `<text x="${cx}" y="${H - B + 20}" text-anchor="middle" font-size="12" font-weight="700" fill="#1b2440">${esc(gr.name)}</text>`;
  });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}">${g}</svg><div class="legend"><span>● 점: 실제 측정값</span><span>■ 평균</span><span>│ 95% 신뢰구간</span></div></div>`;
}
// 0.1cm 같은 가는 눈금선(fine 간격). 너무 촘촘하면(80칸 넘음) 그리지 않음
function fineGrid(lo, hi, fine, Y, x1, x2) {
  if (!fine || (hi - lo) / fine > 80) return '';
  let g = ''; for (let i = 0, v = Math.ceil(lo / fine - 1e-9) * fine; v <= hi + 1e-9; i++, v = Math.ceil(lo / fine - 1e-9) * fine + i * fine)
    g += `<line x1="${x1}" x2="${x2}" y1="${Y(v)}" y2="${Y(v)}" stroke="#f1f3f8"/>`;
  return g;
}
function niceStep(x) { const p = 10 ** Math.floor(Math.log10(x || 1)); const f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }

// 사진 줄이기 (긴 변 1600px, JPEG)
async function shrinkImage(file, max = 1600) {
  const bmp = await createImageBitmap(file).catch(() => null); if (!bmp) return file;
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .84));
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
}
function lightbox(src, cap) {
  const d = document.createElement('div'); d.className = 'lightbox';
  d.innerHTML = `<div><img src="${esc(src)}" alt=""><div class="lb-cap">${esc(cap || '')}</div></div>`;
  d.onclick = () => d.remove(); document.body.appendChild(d);
}
// 기록 한 줄 요약값
function recStats(r) {
  const L = (r.lengths || []).filter(v => isFinite(v));
  return { n: L.length, mean: L.length ? S.mean(L) : null, rate: r.seeds ? 100 * (r.germinated || 0) / r.seeds : null };
}

const toDataURL = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });

// ---------- 통계 추가: 중앙값, t검정, 카이제곱, 회귀, 발아 속도 ----------
Object.assign(S, {
  sum: a => a.reduce((x, y) => x + y, 0),
  median(a) { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; },
  quant(a, q) { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y), p = (b.length - 1) * q, i = Math.floor(p); return b[i] + (b[Math.min(i + 1, b.length - 1)] - b[i]) * (p - i); },
  cv(a) { const m = S.mean(a); return a.length > 1 && m ? 100 * S.sd(a) / m : NaN; },
  tP(t, df) { return df > 0 && isFinite(t) ? S.ibeta(df / (df + t * t), df / 2, .5) : NaN; }, // 양측
  welch(a, b) { // 두 조건 비교(웰치 t검정) + 코헨 d
    if (a.length < 2 || b.length < 2) return null;
    const va = S.sd(a) ** 2, vb = S.sd(b) ** 2, se = Math.sqrt(va / a.length + vb / b.length);
    const t = (S.mean(a) - S.mean(b)) / (se || 1e-12);
    const df = (va / a.length + vb / b.length) ** 2 / ((va / a.length) ** 2 / (a.length - 1) + (vb / b.length) ** 2 / (b.length - 1) || 1e-12);
    const sp = Math.sqrt(((a.length - 1) * va + (b.length - 1) * vb) / (a.length + b.length - 2));
    return { t, df, p: S.tP(t, df), d: (S.mean(a) - S.mean(b)) / (sp || 1e-12), diff: S.mean(a) - S.mean(b) };
  },
  gammaP(a, x) { // 정규화 하위 불완전 감마
    if (x <= 0) return 0; const gln = S.lgamma(a);
    if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 300; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 3e-14) break; } return sum * Math.exp(-x + a * Math.log(x) - gln); }
    let b = x + 1 - a, c = 1 / 1e-30, d = 1 / b, h = d;
    for (let i = 1; i < 300; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-30) d = 1e-30; c = b + an / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-14) break; }
    return 1 - Math.exp(-x + a * Math.log(x) - gln) * h;
  },
  chiP: (x, df) => 1 - S.gammaP(df / 2, x / 2),
  chiSq(rows) { // rows: [[싹 튼 수, 안 튼 수], ...] 독립성 검정
    rows = rows.filter(r => r[0] + r[1] > 0); if (rows.length < 2) return null;
    const N = S.sum(rows.map(r => r[0] + r[1])), c0 = S.sum(rows.map(r => r[0])), c1 = N - c0; if (!c0 || !c1) return { chi2: 0, df: rows.length - 1, p: 1, minE: 0, V: 0, same: true };
    let chi2 = 0, minE = Infinity;
    rows.forEach(r => { const n = r[0] + r[1]; [[r[0], n * c0 / N], [r[1], n * c1 / N]].forEach(([o, e]) => { chi2 += (o - e) ** 2 / e; minE = Math.min(minE, e); }); });
    const df = rows.length - 1; return { chi2, df, p: S.chiP(chi2, df), minE, V: Math.sqrt(chi2 / N) };
  },
  reg(xs, ys) { // 단순 선형 회귀
    const n = xs.length; if (n < 2) return null; const mx = S.mean(xs), my = S.mean(ys);
    const sxx = S.sum(xs.map(x => (x - mx) ** 2)), sxy = S.sum(xs.map((x, i) => (x - mx) * (ys[i] - my))), syy = S.sum(ys.map(y => (y - my) ** 2));
    if (!sxx) return null; const slope = sxy / sxx; return { slope, intercept: my - slope * mx, r2: syy ? sxy * sxy / (sxx * syy) : 1, n };
  },
  // 날짜별 누적 발아 수 → 평균 발아 일수(MGT), 발아 속도 지수(GSI), T50(절반이 싹 트는 데 걸린 일수)
  germSpeed(days, cum, total) {
    let prev = 0, mgtNum = 0, newSum = 0, gsi = 0;
    days.forEach((t, i) => { const c = cum[i]; if (c == null) return; const nw = Math.max(0, c - prev); prev = Math.max(prev, c); if (t > 0) { mgtNum += nw * t; gsi += nw / t; } newSum += nw; });
    const half = total / 2; let t50 = null;
    for (let i = 0; i < days.length; i++) { if (cum[i] == null) continue; if (cum[i] >= half) { const j = i - 1; t50 = j >= 0 && cum[j] != null && cum[i] > cum[j] ? days[j] + (half - cum[j]) * (days[i] - days[j]) / (cum[i] - cum[j]) : days[i]; break; } }
    return { mgt: newSum ? mgtNum / newSum : null, gsi, t50 };
  },
  // 비율의 95% 신뢰구간(윌슨)
  wilson(k, n) { if (!n) return [NaN, NaN]; const z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [100 * Math.max(0, c - h), 100 * Math.min(1, c + h)]; },
});

// 막대그래프: groups = [{name,color,value,lo,hi}]
function barChart({ groups, yLabel = '', height = 280, yMax = null, unit = '' }) {
  const W = 720, H = height, L = 56, R = 16, T = 18, B = 46;
  const vals = groups.flatMap(g => [g.value, g.hi]).filter(v => v != null && isFinite(v));
  if (!vals.length) return '<div class="muted small" style="padding:30px;text-align:center">아직 그릴 데이터가 없어요.</div>';
  let hi = yMax ?? (Math.max(...vals) * 1.12 || 1); const step = niceStep(hi / 5); hi = Math.ceil(hi / step) * step;
  const Y = v => T + (H - T - B) * (1 - v / hi), bw = (W - L - R) / groups.length;
  let g = '';
  for (let v = 0; v <= hi + 1e-9; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#dfe4ee"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#7b849b">${+v.toFixed(2)}</text>`;
  g += `<text x="14" y="${(T + H - B) / 2}" transform="rotate(-90 14 ${(T + H - B) / 2})" text-anchor="middle" font-size="11.5" fill="#46506b">${esc(yLabel)}</text>`;
  groups.forEach((gr, i) => {
    const cx = L + bw * i + bw / 2, w = Math.min(70, bw * .5);
    if (gr.value != null && isFinite(gr.value)) {
      g += `<rect x="${cx - w / 2}" y="${Y(gr.value)}" width="${w}" height="${Y(0) - Y(gr.value)}" rx="6" fill="${gr.color}" opacity=".85"><title>${esc(gr.name)}: ${fx(gr.value, 1)}${unit}</title></rect>`;
      g += `<text x="${cx}" y="${Y(gr.value) - 6}" text-anchor="middle" font-size="12" font-weight="700" fill="#1b2440">${fx(gr.value, 1)}${unit}</text>`;
      if (gr.lo != null && isFinite(gr.lo)) g += `<line x1="${cx + w / 2 + 8}" x2="${cx + w / 2 + 8}" y1="${Y(gr.lo)}" y2="${Y(gr.hi)}" stroke="#1b2440" stroke-width="1.5"/><line x1="${cx + w / 2 + 4}" x2="${cx + w / 2 + 12}" y1="${Y(gr.lo)}" y2="${Y(gr.lo)}" stroke="#1b2440"/><line x1="${cx + w / 2 + 4}" x2="${cx + w / 2 + 12}" y1="${Y(gr.hi)}" y2="${Y(gr.hi)}" stroke="#1b2440"/>`;
    }
    g += `<text x="${cx}" y="${H - B + 20}" text-anchor="middle" font-size="12" font-weight="700" fill="#1b2440">${esc(gr.name)}</text>`;
  });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}">${g}</svg></div>`;
}

/* ---------- AI 중계 서버 호출 (학교 서버가 서명한 요청을 그대로 전달) ---------- */
async function relayCall(pack) {
  let res;
  try { res = await fetch(pack.url, { method: 'POST', body: JSON.stringify(pack.payload) }); }
  catch (e) { throw new Error('AI 중계 서버에 연결하지 못했어요. 인터넷 연결이나 중계 서버 주소를 확인해 주세요.'); }
  let j; try { j = await res.json(); } catch (e) { throw new Error('AI 중계 서버의 답을 읽지 못했어요. 중계 서버를 ‘모든 사용자’로 배포했는지 확인해 주세요.'); }
  if (j.error) throw new Error(j.error);
  return j;
}
async function sha256hex(s) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join(''); }

/* =====================================================================
   묶음 막대그래프 (일차별 · 쟁반별)
   ===================================================================== */
function groupBarChart({ xs, series, yLabel = '', height = 300, fine = 0 }) {
  const W = 720, H = height, L = 56, R = 16, T = 18, B = 42;
  const vals = series.flatMap(s => s.ys).filter(v => v != null && isFinite(v));
  if (!vals.length || !xs.length) return '<div class="muted small" style="padding:30px;text-align:center">아직 그릴 데이터가 없어요.</div>';
  let hi = Math.max(...vals) || 1; const step = Math.max(fine || 0, niceStep(hi / 5)); hi = Math.ceil(hi / step - 1e-9) * step;
  const Y = v => T + (H - T - B) * (1 - v / hi), gw = (W - L - R) / xs.length, bw = Math.min(26, gw * .8 / series.length);
  let g = fineGrid(0, hi, fine, Y, L, W - R); const dec = fine ? 1 : (step < 1 ? 1 : 0);
  for (let i = 0, v = 0; v <= hi + 1e-9; i++, v = i * step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#dfe4ee"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#7b849b">${v.toFixed(dec)}</text>`;
  g += `<text x="14" y="${(T + H - B) / 2}" transform="rotate(-90 14 ${(T + H - B) / 2})" text-anchor="middle" font-size="11.5" fill="#46506b">${esc(yLabel)}</text>`;
  xs.forEach((x, i) => {
    const c = L + gw * i + gw / 2, x0 = c - bw * series.length / 2;
    series.forEach((s, k) => { const v = s.ys[i]; if (v == null || !isFinite(v)) return;
      g += `<rect x="${x0 + k * bw + 1}" y="${Y(v)}" width="${bw - 2}" height="${Y(0) - Y(v)}" rx="2" fill="${s.color}"><title>${esc(s.name)} ${esc(x)}: ${fx(v, dec || 1)}</title></rect>`; });
    if (i % Math.ceil(xs.length / 12) === 0) g += `<text x="${c}" y="${H - B + 18}" text-anchor="middle" font-size="11" fill="#7b849b">${esc(x)}</text>`;
  });
  const leg = series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}">${g}</svg><div class="legend">${leg}</div></div>`;
}

/* =====================================================================
   통계 검정 (피셔 정확 검정 · 로그순위 검정 · t검정 · 분산분석)
   ===================================================================== */
const ST = (() => {
  const lg = x => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .1208650973866179e-2, -.5395239384953e-5];
    let y = x, t = x + 5.5; t -= (x + .5) * Math.log(t); let s = 1.000000000190015; c.forEach(v => s += v / ++y); return -t + Math.log(2.5066282746310005 * s / x); };
  const lf = n => lg(n + 1);
  function betacf(a, b, x) { let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d;
    for (let m = 1; m <= 200; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break; } return h; }
  function ibeta(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
  function gammaP(a, x) { if (x <= 0) return 0; if (x < a + 1) { let ap = a, s = 1 / a, d = s; for (let i = 0; i < 300; i++) { ap++; d *= x / ap; s += d; if (Math.abs(d) < Math.abs(s) * 1e-12) break; } return s * Math.exp(-x + a * Math.log(x) - lg(a)); }
    let b = x + 1 - a, c = 1e30, d = 1 / b, h = d; for (let i = 1; i < 300; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-30) d = 1e-30; c = b + an / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-12) break; }
    return 1 - Math.exp(-x + a * Math.log(x) - lg(a)) * h; }
  const chiP = (x, df) => df > 0 ? Math.max(0, 1 - gammaP(df / 2, x / 2)) : 1;
  const tP = (t, df) => ibeta(df / (df + t * t), df / 2, .5);
  const fP = (F, d1, d2) => ibeta(d2 / (d2 + d1 * F), d2 / 2, d1 / 2);
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const vari = a => { const m = mean(a); return a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1); };
  // 2×2 피셔 정확 검정 (양측)
  function fisher(a, b, c, d) {
    const n = a + b + c + d, r1 = a + b, c1 = a + c, lo = Math.max(0, c1 - (n - r1)), hi = Math.min(r1, c1);
    const p = x => Math.exp(lf(r1) + lf(n - r1) + lf(c1) + lf(n - c1) - lf(n) - lf(x) - lf(r1 - x) - lf(c1 - x) - lf(n - r1 - c1 + x));
    const p0 = p(a); let s = 0; for (let x = lo; x <= hi; x++) { const px = p(x); if (px <= p0 * (1 + 1e-7)) s += px; } return Math.min(1, s);
  }
  // k×2 카이제곱 (발아/미발아)
  function chi(rows) {
    const N = rows.reduce((s, r) => s + r[0] + r[1], 0), C0 = rows.reduce((s, r) => s + r[0], 0), C1 = N - C0; let x = 0;
    rows.forEach(r => { const n = r[0] + r[1]; [[r[0], n * C0 / N], [r[1], n * C1 / N]].forEach(([o, e]) => { if (e > 0) x += (o - e) ** 2 / e; }); });
    return { x, df: rows.length - 1, p: chiP(x, rows.length - 1) };
  }
  // 로그순위 검정: groups = [{times:[발아한 일차...], n: 전체 씨앗}]
  function logrank(groups) {
    const k = groups.length, ts = [...new Set(groups.flatMap(g => g.times))].sort((a, b) => a - b);
    const O = Array(k).fill(0), E = Array(k).fill(0), V = Array.from({ length: k }, () => Array(k).fill(0));
    ts.forEach(t => {
      const n = groups.map(g => g.n - g.times.filter(x => x < t).length), d = groups.map(g => g.times.filter(x => x === t).length);
      const N = n.reduce((s, v) => s + v, 0), D = d.reduce((s, v) => s + v, 0); if (N < 2 || !D) return;
      for (let i = 0; i < k; i++) { O[i] += d[i]; E[i] += D * n[i] / N;
        for (let j = 0; j < k; j++) V[i][j] += D * (N - D) / (N - 1) * (n[i] / N) * ((i === j ? 1 : 0) - n[j] / N); }
    });
    const m = k - 1, z = O.slice(0, m).map((o, i) => o - E[i]), A = V.slice(0, m).map((r, i) => [...r.slice(0, m), z[i]]);
    for (let c = 0; c < m; c++) { let piv = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r; [A[c], A[piv]] = [A[piv], A[c]];
      if (Math.abs(A[c][c]) < 1e-12) return { x: 0, df: m, p: 1 }; for (let r = 0; r < m; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let q = c; q <= m; q++) A[r][q] -= f * A[c][q]; } }
    const x = z.reduce((s, v, i) => s + v * A[i][m] / A[i][i], 0);
    return { x, df: m, p: chiP(x, m), O, E };
  }
  function welch(a, b) {
    const va = vari(a) / a.length, vb = vari(b) / b.length, se = Math.sqrt(va + vb); if (!se) return { t: 0, df: a.length + b.length - 2, p: 1, d: 0 };
    const t = (mean(a) - mean(b)) / se, df = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1));
    const sp = Math.sqrt(((a.length - 1) * vari(a) + (b.length - 1) * vari(b)) / (a.length + b.length - 2));
    return { t, df, p: tP(Math.abs(t), df), d: sp ? (mean(a) - mean(b)) / sp : 0 };
  }
  function anova(gs) {
    const all = gs.flat(), M = mean(all), k = gs.length, N = all.length;
    const ssb = gs.reduce((s, g) => s + g.length * (mean(g) - M) ** 2, 0), ssw = gs.reduce((s, g) => s + g.reduce((q, v) => q + (v - mean(g)) ** 2, 0), 0);
    const d1 = k - 1, d2 = N - k; if (d2 < 1 || !ssw) return { F: 0, d1, d2, p: 1, eta: 0 };
    const F = (ssb / d1) / (ssw / d2); return { F, d1, d2, p: fP(F, d1, d2), eta: ssb / (ssb + ssw) };
  }
  function corr(x, y) { const n = x.length; if (n < 3) return null; const mx = mean(x), my = mean(y); let sxy = 0, sx = 0, sy = 0;
    for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; }
    if (!sx || !sy) return null; const r = sxy / Math.sqrt(sx * sy), t = r * Math.sqrt((n - 2) / Math.max(1e-12, 1 - r * r)); return { r, n, p: tP(Math.abs(t), n - 2) }; }
  return { fisher, chi, logrank, welch, anova, mean, vari, chiP, corr };
})();

/* 무씨 발아 데이터 분석
   trays: [{id, cond, seeds}], recs: [{n:일차, t:{A:{germ, seeds, roots:[], root}}}] (일차 순) */
function seedAnalysis(trays, recs, opt = {}) {
  const out = { trays: [], ok: trays.length >= 2 };
  trays.forEach(t => {
    let prev = 0, times = [], seeds = t.seeds || 20, last = null, t50 = null;
    recs.forEach(r => { const v = r.t[t.id]; if (!v || v.germ == null) return; seeds = v.seeds ?? seeds;
      const g = Math.max(prev, Math.min(v.germ, seeds)); for (let i = prev; i < g; i++) times.push(r.n); prev = g; last = r.n;
      if (t50 == null && g >= seeds / 2) t50 = r.n; });
    const mgt = times.length ? ST.mean(times) : null;
    // 뿌리 개체값: 마지막으로 2개 이상 잰 날
    const lastVals = (key, maxDay) => { let a = [], day = null; [...recs].filter(r => !maxDay || r.n <= maxDay).reverse().some(r => { const v = r.t[t.id]; const x = (v?.[key] || []).filter(x => x != null && x !== '' && isFinite(x)).map(Number); if (x.length >= 2) { a = x; day = r.n; return true; } return false; }); return [a, day]; };
    const [roots, rootDay] = lastVals('roots', opt.rootDay), [shoots, shootDay] = lastVals('shoots');
    out.trays.push({ id: t.id, cond: t.cond, seeds, germ: prev, rate: seeds ? prev / seeds * 100 : null, times, t50, mgt, last, roots, rootDay, shoots, shootDay });
  });
  const T = out.trays; if (!out.ok) return out;
  // 발아율
  const pairs = []; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) pairs.push([T[i], T[j]]);
  out.germ = { all: T.length > 2 ? ST.chi(T.map(x => [x.germ, x.seeds - x.germ])) : null,
    pairs: pairs.map(([a, b]) => ({ a: a.id, b: b.id, diff: a.rate - b.rate, p: ST.fisher(a.germ, a.seeds - a.germ, b.germ, b.seeds - b.germ) })) };
  out.germ.p = T.length > 2 ? out.germ.all.p : out.germ.pairs[0].p;
  // 발아 속도
  if (T.every(x => x.last != null)) {
    out.speed = { all: ST.logrank(T.map(x => ({ times: x.times, n: x.seeds }))),
      pairs: pairs.map(([a, b]) => ({ a: a.id, b: b.id, p: ST.logrank([{ times: a.times, n: a.seeds }, { times: b.times, n: b.seeds }]).p })) };
    out.speed.p = out.speed.all.p;
  }
  // 뿌리 길이 · 줄기 길이
  [['root', 'roots'], ['shoot', 'shoots']].forEach(([o, k]) => { if (!T.every(x => x[k].length >= 2)) return;
    out[o] = { pairs: pairs.map(([a, b]) => ({ a: a.id, b: b.id, ...ST.welch(a[k], b[k]) })) };
    out[o].all = T.length > 2 ? ST.anova(T.map(x => x[k])) : null;
    out[o].p = T.length > 2 ? out[o].all.p : out[o].pairs[0].p; });
  return out;
}
const pTxt = p => p == null ? '–' : p < .001 ? 'p < 0.001' : 'p = ' + p.toFixed(3);
const sigTag = p => p == null ? '' : p < .05 ? '<span class="sig yes">우연으로 보기 어려운 차이예요</span>' : '<span class="sig no">우연일 수도 있어요</span>';
function statsHTML(A, { teacher = false } = {}) {
  if (!A.ok) return '<p class="muted">쟁반이 2개 이상 있어야 비교할 수 있어요.</p>';
  const T = A.trays, f1 = v => v == null ? '–' : fx(v, 1), pr = list => list.length > 1 ? `<table class="tbl small"><tr><th>비교</th><th>결과</th><th>${teacher ? '' : '자세히'}</th></tr>${list.map(x => `<tr><td>쟁반${x.a} ↔ 쟁반${x.b}</td><td>${x.p < .05 ? '차이 있음' : '차이 뚜렷하지 않음'}</td><td>${pTxt(x.p)}${x.d != null ? ` · d = ${fx(x.d, 2)}` : ''}</td></tr>`).join('')}</table>` : '';
  const card = (no, title, q, body, p, detail) => `<div class="stc"><div class="stc-h"><span class="stc-n">${no}</span><div><b>${title}</b><div class="muted small">${q}</div></div>${sigTag(p)}</div>${body}
    <details ${teacher ? 'open' : ''}><summary>자세히 보기</summary><div class="stc-d">${detail}</div></details></div>`;
  let h = '';
  h += card(1, '발아율 차이', '쟁반마다 싹 튼 씨앗의 비율이 정말 다를까?',
    `<div class="stc-row">${T.map(x => `<span><b>쟁반${x.id}</b> ${f1(x.rate)}% <small>(${x.germ}/${x.seeds})</small></span>`).join('')}</div>`, A.germ.p,
    `${T.length > 2 ? `<p>카이제곱 검정: χ² = ${fx(A.germ.all.x, 2)}, 자유도 ${A.germ.all.df}, ${pTxt(A.germ.all.p)}</p>` : `<p>피셔 정확 검정: ${pTxt(A.germ.p)}</p>`}${pr(A.germ.pairs)}
     <p class="muted small">씨앗 수가 적어서 2개씩 비교할 때는 피셔 정확 검정을 써요. p가 0.05보다 작으면 우연으로 보기 어려운 차이라고 해요.</p>`);
  h += card(2, '발아 속도 차이', '어느 쟁반이 더 빨리 싹 텄을까?',
    `<div class="stc-row">${T.map(x => `<span><b>쟁반${x.id}</b> 절반 발아 ${x.t50 ? x.t50 + '일차' : '아직'} <small>· 평균 ${f1(x.mgt)}일</small></span>`).join('')}</div>`, A.speed?.p,
    A.speed ? `<p>로그순위 검정: χ² = ${fx(A.speed.all.x, 2)}, 자유도 ${A.speed.all.df}, ${pTxt(A.speed.all.p)}</p>${pr(A.speed.pairs)}<p class="muted small">씨앗 하나하나가 며칠째에 싹 텄는지를 모아 쟁반끼리 비교해요. 최종 발아율이 같아도 속도 차이를 알 수 있어요.</p>` : '<p class="muted">관찰 기록이 더 필요해요.</p>');
  const lenCard = (no, o, k, dayK, name) => card(no, `${name} 차이`, `쟁반마다 ${name}가 정말 다를까?`,
    T.every(x => x[k].length >= 2) ? `<div class="stc-row">${T.map(x => `<span><b>쟁반${x.id}</b> 평균 ${f1(ST.mean(x[k]))}mm <small>(${x[k].length}개 · ${x[dayK]}일차)</small></span>`).join('')}</div>` : `<p class="muted small">관찰 일지에서 씨앗별 ${name}를 적으면 비교할 수 있어요.</p>`, A[o]?.p,
    A[o] ? `${A[o].all ? `<p>일원분산분석: F(${A[o].all.d1}, ${A[o].all.d2}) = ${fx(A[o].all.F, 2)}, ${pTxt(A[o].all.p)}, η² = ${fx(A[o].all.eta, 2)}</p>` : `<p>t검정(Welch): t = ${fx(A[o].pairs[0].t, 2)}, 자유도 ${fx(A[o].pairs[0].df, 1)}, ${pTxt(A[o].pairs[0].p)}, 효과 크기 d = ${fx(A[o].pairs[0].d, 2)}</p>`}${pr(A[o].pairs)}
      <p class="muted small">효과 크기 d가 0.8보다 크면 차이가 큰 편이에요.</p>` : `<p class="muted">개체별 ${name}가 필요해요.</p>`);
  h += lenCard(3, 'root', 'roots', 'rootDay', '초기 뿌리 길이');
  h += lenCard(4, 'shoot', 'shoots', 'shootDay', '줄기 길이');
  return h;
}

/* 사진 슬라이드쇼 */
function slideshow(list, start = 0) {
  if (!list.length) return toast('보여 줄 사진이 없어요.');
  let i = start, timer = null;
  const d = document.createElement('div'); d.className = 'slides';
  d.innerHTML = `<div class="sl-top"><span class="sl-cnt"></span><span style="flex:1"></span><button class="sl-b" data-a="play">▶ 자동 넘기기</button><button class="sl-b" data-a="x">닫기 ✕</button></div>
    <button class="sl-nav prev" data-a="p">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="sl-nav next" data-a="n">›</button>`;
  const show = () => { const p = list[i]; $('img', d).src = p.url; $('figcaption', d).textContent = p.cap || ''; $('.sl-cnt', d).textContent = `${i + 1} / ${list.length}`; };
  const go = k => { i = (i + k + list.length) % list.length; show(); };
  const close = () => { clearInterval(timer); document.removeEventListener('keydown', key); d.remove(); };
  const key = e => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Escape') close(); };
  d.onclick = e => { const a = e.target.dataset.a; if (a === 'p') go(-1); else if (a === 'n') go(1); else if (a === 'x') close();
    else if (a === 'play') { if (timer) { clearInterval(timer); timer = null; e.target.textContent = '▶ 자동 넘기기'; } else { timer = setInterval(() => go(1), 3000); e.target.textContent = '❚❚ 멈추기'; } } };
  document.addEventListener('keydown', key); document.body.appendChild(d); show();
}
