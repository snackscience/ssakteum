/* =====================================================================
   교사용 · 연구대회 분석
   모든 모둠의 무씨 발아 데이터를 모아 보고서에 바로 넣을 표, 그림, 통계 문장,
   탐구 과정 지표, 학생 글 모음을 만들고 엑셀(.xlsx)로 내려받게 해요.
   teacher.html 의 parse, reps, api, EXPN, TCOL, RNAME, PNAME, copyText 를 씁니다.
   ===================================================================== */
let RS_TXT = 'rf';
const r1 = v => v == null || !isFinite(v) ? null : Math.round(v * 10) / 10;
const r2 = v => v == null || !isFinite(v) ? null : Math.round(v * 100) / 100;
const pA = p => p == null ? '–' : p < .001 ? 'p < .001' : 'p = ' + p.toFixed(3).replace(/^0/, '');
const msd = a => a && a.length ? `${fx(ST.mean(a), 1)} ± ${a.length > 1 ? fx(S.sd(a), 1) : '–'} (${a.length})` : '–';
const sdv = a => a && a.length > 1 ? S.sd(a) : null;
const memNames = o => (o.team.members || []).map(m => m && m.name).filter(filled);

/* ---------- 계산 ---------- */
function rsCompute(gs, ph) {
  const rows = [], tests = [], quality = [], process = [], texts = [];
  const exps = {};
  gs.forEach(x => {
    const o = x.o, A = o.A, e = +o.design.exp || 0, rd = Math.max(1, Math.min(30, +o.design.rootDay || 3));
    (exps[e] ||= []).push(x);
    const lastN = o.dl.length ? o.no(o.dl[o.dl.length - 1]) : 0;
    // 쟁반별 결과
    A.trays.forEach((t, i) => {
      const ci = t.seeds ? S.wilson(t.germ, t.seeds) : [null, null];
      rows.push({ x, e, id: t.id, i, cond: t.cond || '', seeds: t.seeds, germ: t.germ, rate: t.rate, lo: ci[0], hi: ci[1], t50: t.t50, mgt: t.mgt,
        roots: t.roots, rootDay: t.rootDay, shoots: t.shoots, shootDay: t.shootDay, times: t.times, last: t.last });
    });
    // 통계 검정 (통계량, 자유도, 효과 크기까지)
    if (A.ok) {
      const T = A.trays, N = T.reduce((s, t) => s + t.seeds, 0), cx = ST.chi(T.map(t => [t.germ, t.seeds - t.germ]));
      const g = T.length > 2 ? { name: '카이제곱 검정', stat: `χ²(${cx.df}, N = ${N}) = ${fx(cx.x, 2)}`, p: cx.p, es: `V = ${fx(N ? Math.sqrt(cx.x / N) : 0, 2)}`, esv: N ? Math.sqrt(cx.x / N) : null }
        : { name: '피셔 정확 검정', stat: `N = ${N}`, p: A.germ.pairs[0].p, es: `φ = ${fx(N ? Math.sqrt(cx.x / N) : 0, 2)}`, esv: N ? Math.sqrt(cx.x / N) : null };
      tests.push({ x, e, k: 'germ', label: '최종 발아율', ...g });
      if (A.speed) tests.push({ x, e, k: 'speed', label: '발아 속도', name: '로그순위 검정', stat: `χ²(${A.speed.all.df}) = ${fx(A.speed.all.x, 2)}`, p: A.speed.all.p, es: '', esv: null });
      [['root', '초기 뿌리 길이'], ['shoot', '줄기 길이']].forEach(([k, label]) => {
        const R = A[k]; if (!R) return;
        if (R.all) tests.push({ x, e, k, label, name: '일원분산분석', stat: `F(${R.all.d1}, ${R.all.d2}) = ${fx(R.all.F, 2)}`, p: R.all.p, es: `η² = ${fx(R.all.eta, 2)}`, esv: R.all.eta });
        else { const q = R.pairs[0]; tests.push({ x, e, k, label, name: '웰치 t검정', stat: `t(${fx(q.df, 1)}) = ${fx(Math.abs(q.t), 2)}`, p: q.p, es: `d = ${fx(Math.abs(q.d), 2)}`, esv: Math.abs(q.d) }); }
      });
    }
    // 데이터 품질
    const warn = [];
    o.trays.forEach(t => { let pg = null, pr = null;
      o.dl.forEach(d => { const v = (o.days[d].trays || {})[t.id] || {}, n = o.no(d);
        if (v.germ != null && pg != null && v.germ < pg) warn.push(`${n}일차 쟁반${t.id} 누적 발아 수가 줄었어요(${pg}→${v.germ})`);
        if (v.germ != null) pg = v.germ;
        if (v.root != null && pr != null && v.root < pr * .6) warn.push(`${n}일차 쟁반${t.id} 평균 뿌리 길이가 크게 줄었어요(${fx(pr, 1)}→${fx(v.root, 1)}mm)`);
        if (v.root != null) pr = v.root;
        const big = (v.roots || []).concat(v.shoots || []).filter(z => isFinite(z) && z !== '' && z != null && +z > 150);
        if (big.length) warn.push(`${n}일차 쟁반${t.id} 150mm가 넘는 값 ${big.length}개(단위 확인)`); }); });
    let germN = 0, measN = 0;
    o.trays.forEach(t => { const ds = o.dl.filter(d => o.no(d) <= rd).reverse(); const d = ds.find(d => ((o.days[d].trays || {})[t.id] || {}).g); if (!d) return; const v = o.days[d].trays[t.id];
      (v.g || []).forEach((gg, i) => { if (gg) { germN++; if (isFinite((v.roots || [])[i]) && (v.roots || [])[i] !== '' && (v.roots || [])[i] != null) measN++; } }); });
    const tempDays = o.dl.filter(d => Object.values(o.days[d].trays || {}).some(v => filled(v.temp))).length;
    quality.push({ x, days: o.dl.length, span: lastN, reg: lastN ? o.dl.length / lastN * 100 : null, germN, measN, meas: germN ? measN / germN * 100 : null, temp: o.dl.length ? tempDays / o.dl.length * 100 : null, warn: [...new Set(warn)] });
    // 탐구 과정
    const mem = memNames(o), rfN = Object.values(o.rf).reduce((s, m) => s + Object.keys(m).length, 0), pages = Object.keys(o.rf).length;
    const gph = ph.filter(p => String(p.group_id) === String(x.g.id)), meas = o.dl.reduce((s, d) => s + Object.values(o.days[d].trays || {}).reduce((w, v) => w + (v.roots || []).concat(v.shoots || []).filter(z => z != null && z !== '' && isFinite(z)).length, 0), 0);
    const potLogs = Object.values(o.gm).reduce((s, m) => s + (m.logs || []).length, 0);
    process.push({ x, mem: mem.length, steps: o.steps, done: o.steps.filter(s => s[1]).length, meas, photos: gph.length, rfN, pages, stat: filled(o.an.stat), aiUsed: (o.an.aiUsed || []).length, aiUse: filled(o.an.aiUse), aiDrop: filled(o.an.aiDrop), aiLink: /^https?:\/\//.test(o.an.aiLink || ''), potLogs, submitted: !!o.an.submitted });
    // 학생 글
    Object.entries(o.rf).forEach(([pg, m]) => Object.entries(m).forEach(([i, t]) => texts.push({ x, kind: 'rf', page: pg, who: (o.team.members || [])[i]?.name || `모둠원 ${+i + 1}`, t })));
    [['concl', '결론'], ['stat', '통계 해석'], ['aiUse', 'AI 답에서 필요한 내용'], ['aiDrop', 'AI 답에서 필요하지 않은 내용']].forEach(([k, n]) => { if (filled(o.an[k])) texts.push({ x, kind: k, page: n, who: '모둠', t: o.an[k] }); });
  });
  // 자료 규모
  const seeds = rows.reduce((s, r) => s + (r.seeds || 0), 0), stu = process.reduce((s, p) => s + p.mem, 0), meas = process.reduce((s, p) => s + p.meas, 0);
  const allDays = gs.flatMap(x => x.o.dl), span = allDays.length ? [allDays.reduce((a, b) => a < b ? a : b), allDays.reduce((a, b) => a > b ? a : b)] : null;
  const classes = [...new Set(gs.map(x => x.g.className))];
  const scale = [['참여 학급', classes.length + '개', classes.join(', ')], ['참여 모둠', gs.length + '모둠', Object.entries(exps).map(([e, xs]) => `${+e ? EXPN[e] : '실험 미선택'} ${xs.length}`).join(', ')], ['참여 학생(이름을 적은 모둠원)', stu + '명', ''],
    ['비교한 쟁반(실험 조건)', rows.length + '개', ''], ['관찰한 무씨', seeds + '개', ''], ['관찰 기간', span ? `${span[0]} ~ ${span[1]}` : '–', ''], ['모둠별 관찰 기록 합계', allDays.length + '일', ''],
    ['개체별 길이 측정값(뿌리·줄기)', meas + '개', ''], ['관찰·활동 사진', ph.length + '장', ''], ['생각하고 느낀 점(성찰 글)', process.reduce((s, p) => s + p.rfN, 0) + '편', '']];
  return { rows, tests, quality, process, texts, exps, scale };
}

/* ---------- 통계 결과 문장(보고서 문체) ---------- */
function rsSentences(C) {
  const out = [];
  Object.entries(C.exps).sort((a, b) => a[0] - b[0]).forEach(([e, xs]) => {
    xs.forEach(x => {
      const T = C.rows.filter(r => r.x === x), ts = C.tests.filter(t => t.x === x), nm = `${x.g.nickname}(${+e ? '실험' + e + ' ' + EXPN[e] : '실험 미선택'})`;
      if (T.length < 2) return;
      const s = [];
      const rateTxt = T.map(r => `쟁반${r.id}${r.cond ? `(${r.cond})` : ''} ${fx(r.rate, 1)}%`).join(', ');
      const g = ts.find(t => t.k === 'germ');
      const post = pairs => { const k = pairs.length, sig = pairs.map(q => ({ ...q, pb: Math.min(1, q.p * k) })).filter(q => q.pb < .05); return sig.length ? ` 사후 비교(본페로니 보정) 결과 ${sig.map(q => `쟁반${q.a}와 쟁반${q.b}(${pA(q.pb)})`).join(', ')} 사이에 유의한 차이가 있었다.` : ' 사후 비교(본페로니 보정)에서는 유의한 쌍이 없었다.'; };
      if (g) s.push(`최종 발아율은 ${rateTxt}였으며, 쟁반 사이에 ${g.p < .05 ? '통계적으로 유의한 차이가 있었다' : '통계적으로 유의한 차이는 없었다'}(${g.name}, ${g.name === '피셔 정확 검정' ? '' : g.stat + ', '}${pA(g.p)}, ${g.es}).` + (T.length > 2 && g.p < .05 ? post(x.o.A.germ.pairs) : ''));
      const sp = ts.find(t => t.k === 'speed');
      if (sp) { const mg = T.map(r => `쟁반${r.id} ${r.mgt == null ? '–' : fx(r.mgt, 1)}`).join(', ');
        s.push(`평균 발아 일수(일)는 ${mg}였고, 발아 속도 차이는 ${sp.p < .05 ? '유의하였다' : '유의하지 않았다'}(로그순위 검정, ${sp.stat}, ${pA(sp.p)}).`); }
      [['root', 'roots', '초기 평균 뿌리 길이', 'rootDay'], ['shoot', 'shoots', '평균 줄기 길이', 'shootDay']].forEach(([k, a, n, dk]) => {
        const t = ts.find(z => z.k === k); if (!t) return;
        const d = T.find(r => r[dk])?.[dk], desc = T.map(r => `쟁반${r.id}(M = ${fx(ST.mean(r[a]), 1)}, SD = ${fx(sdv(r[a]), 1)}, n = ${r[a].length})`).join(', ');
        const hi = [...T].sort((p, q) => ST.mean(q[a]) - ST.mean(p[a]))[0];
        s.push(`${d ? d + '일차 ' : ''}${n}(mm)는 ${desc}로 쟁반${hi.id}가 가장 ${k === 'root' ? '길었으며' : '길었고'}, ${t.p < .05 ? '유의한 차이가 있었다' : '유의한 차이는 없었다'}(${t.name}, ${t.stat}, ${pA(t.p)}, ${t.es}).` + (T.length > 2 && t.p < .05 ? post(x.o.A[k].pairs) : ''));
      });
      if (s.length) out.push({ x, head: nm, s });
    });
  });
  return out;
}

/* ---------- 학생 글 핵심어 ---------- */
const RS_STOP = new Set('그리고 하지만 그래서 그런데 그러나 또한 우리 우리가 우리는 우리의 너무 정말 진짜 조금 많이 매우 아주 것이 것을 것은 것도 수가 수있었다 있었다 있다 없다 했다 하였다 한다 하는 해서 하고 되었다 된다 되어 같다 같은 같이 이번 이렇게 그렇게 이것 그것 저것 때문에 때문 통해 대한 대해 위해 처음 다음 나는 내가 제가 저는 하면 하니 보니 보고 봤다 알게 알았다 생각했다 생각이 생각한다 느꼈다 했는데 있는 없는 많은 다른 모든 각자 오늘 매일 하루 이제 처음 하나 모두 그냥 바로 계속 다시 더 덜 잘 못 안 왜 어떻게 얼마나 세울 나누 보였 보이 했는'.split(' '));
const RS_JOSA = ['마다', '에는', '에서는', '으로는', '에게서', '이라는', '라는', '에서', '으로', '에게', '까지', '부터', '보다', '처럼', '이랑', '하고', '와는', '과는', '이나', '이고', '은', '는', '이', '가', '을', '를', '에', '로', '와', '과', '도', '만', '의', '랑', '나'];
function rsKeywords(list, n = 24) {
  const cnt = {};
  list.forEach(t => String(t).replace(/[^가-힣a-zA-Z0-9\s]/g, ' ').split(/\s+/).forEach(w => {
    if (!/[가-힣]/.test(w)) return;
    if (/(했다|하였다|한다|했고|해서|하고|하니|되었다|됐다|였다|이다|있다|없다|같다|싶다|봤다|았다|었다|겠다)$/.test(w)) return;
    for (const j of RS_JOSA) if (w.length > j.length && w.endsWith(j)) { w = w.slice(0, -j.length); break; }
    if (w.length > 2 && /(한|할|된|될|하는|되는)$/.test(w)) w = w.replace(/(하는|되는|한|할|된|될)$/, '');
    if (w.length < 2 || !/[가-힣]/.test(w) || RS_STOP.has(w) || /(니까|는지|어서|아서|라서|해서|해야|하게|하는|했지|렸지|졌다|였지|었지|았지|는데|었는|였는|이니|다|지|고|면|서|야|게|며|니)$/.test(w)) return; cnt[w] = (cnt[w] || 0) + 1; }));
  return Object.entries(cnt).filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).slice(0, n);
}

/* ---------- 오차막대 막대그래프 (평균 ± 표준오차) ---------- */
function errBarChart({ groups, yLabel = '', height = 320, fine = 0 }) {
  const W = 720, H = height, L = 56, R = 16, T = 18, B = 58;
  const ok = groups.filter(g => g.values.length); if (!ok.length) return '<div class="muted small" style="padding:30px;text-align:center">아직 그릴 데이터가 없어요.</div>';
  const top = Math.max(...ok.map(g => ST.mean(g.values) + (g.values.length > 1 ? S.se(g.values) : 0))) * 1.1 || 1;
  const step = Math.max(fine || 0, niceStep(top / 5)), hi = Math.ceil(top / step) * step, Y = v => T + (H - T - B) * (1 - v / hi), bw = (W - L - R) / groups.length;
  let g = fineGrid(0, hi, fine, Y, L, W - R);
  for (let v = 0; v <= hi + 1e-9; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#dfe4ee"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#7b849b">${v.toFixed(step < 1 ? 1 : 0)}</text>`;
  g += `<text x="14" y="${(T + H - B) / 2}" transform="rotate(-90 14 ${(T + H - B) / 2})" text-anchor="middle" font-size="11.5" fill="#46506b">${esc(yLabel)}</text>`;
  groups.forEach((gr, i) => { const cx = L + bw * i + bw / 2, w = Math.min(46, bw * .62);
    if (gr.values.length) { const m = ST.mean(gr.values), se = gr.values.length > 1 ? S.se(gr.values) : 0;
      g += `<rect x="${cx - w / 2}" y="${Y(m)}" width="${w}" height="${Y(0) - Y(m)}" rx="4" fill="${gr.color}" opacity=".85"><title>${esc(gr.name)} 평균 ${fx(m, 1)} ± ${fx(se, 1)} (n=${gr.values.length})</title></rect>`;
      if (se) g += `<line x1="${cx}" x2="${cx}" y1="${Y(m + se)}" y2="${Y(Math.max(0, m - se))}" stroke="#1b2440" stroke-width="1.6"/><line x1="${cx - 7}" x2="${cx + 7}" y1="${Y(m + se)}" y2="${Y(m + se)}" stroke="#1b2440" stroke-width="1.6"/><line x1="${cx - 7}" x2="${cx + 7}" y1="${Y(Math.max(0, m - se))}" y2="${Y(Math.max(0, m - se))}" stroke="#1b2440" stroke-width="1.6"/>`;
      g += `<text x="${cx}" y="${Y(m + se) - 6}" text-anchor="middle" font-size="10.5" fill="#46506b">${fx(m, 1)}</text>`; }
    g += `<text x="${cx}" y="${H - B + 17}" text-anchor="middle" font-size="11" font-weight="700" fill="#1b2440">${esc(gr.name)}</text>${gr.sub ? `<text x="${cx}" y="${H - B + 32}" text-anchor="middle" font-size="10" fill="#7b849b">${esc(gr.sub)}</text>` : ''}`; });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}">${g}</svg></div>`;
}

/* ---------- 화면 ---------- */
async function researchView() {
  const rid = RID, rs = await reps(); if (rid !== RID) return;
  const gs = rs.map(g => ({ g, o: parse(g) })).filter(x => x.o.trays.length);
  if (!gs.length) return $('#view').innerHTML = empty('아직 탐구 설계를 마친 모둠이 없어요. 모둠이 설계와 관찰을 시작하면 여기에 연구대회용 분석이 만들어져요.');
  const ph = await api('/api/t/photos').catch(() => []); if (rid !== RID) return;
  const C = rsCompute(gs, ph), SEN = rsSentences(C), R = research(gs, ph);
  const expList = Object.keys(C.exps).sort((a, b) => a - b);
  const tcol = r => TCOL[r.i % TCOL.length];
  const gcol = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#0891b2', '#db2777', '#65a30d'];
  let fig = 0, tab = 1;
  const figBox = (title, body, note) => { fig++; return `<figure class="rsfig" data-fig="${fig}"><div class="rsfig-h"><b>그림 ${fig}. ${esc(title)}</b><button class="btn sm noprint" data-png="${fig}">그림 저장(PNG)</button></div>${body}${note ? `<figcaption>${note}</figcaption>` : ''}</figure>`; };
  const tblBox = (title, id, head, body, note) => { const n = tab++; return `<div class="rstbl"><div class="rsfig-h"><b>표 ${n}. ${esc(title)}</b><button class="btn sm noprint" data-tsv="${id}">표 복사</button></div><div class="tbl-wrap"><table class="tbl rstb" id="${id}" data-title="표 ${n}. ${esc(title)}"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${body}</table></div>${note ? `<div class="muted small">${note}</div>` : ''}</div>`; };
  const sigCell = p => p == null ? '–' : `<span class="${p < .05 ? 'rs-sig' : 'muted'}">${pA(p)}${p < .05 ? ' *' : ''}</span>`;

  // 표 1 자료 규모
  const t1 = tblBox('연구 대상 및 자료 규모', 'rsT1', ['항목', '값', '내용'], C.scale.map(([a, b, c]) => `<tr><td class="l">${a}</td><td><b>${esc(b)}</b></td><td class="l small">${esc(c)}</td></tr>`).join(''));
  // 표 2.. 실험별 결과
  const resTables = expList.map(e => {
    const xs = C.exps[e], rows = C.rows.filter(r => r.e === +e);
    const body = xs.map(x => { const T = rows.filter(r => r.x === x); return T.map((r, j) => `<tr>${j === 0 ? `<td class="l" rowspan="${T.length}"><b>${esc(x.g.nickname)}</b><div class="muted small">${esc(x.g.className)}</div></td>` : ''}
      <td class="l"><span style="color:${tcol(r)}">●</span> ${esc(r.id)} ${esc(r.cond)}</td><td>${r.seeds ?? '–'}</td><td><b>${fx(r.rate, 1)}</b><div class="muted small">${r.lo == null ? '' : `${fx(r.lo, 0)}~${fx(r.hi, 0)}`}</div></td>
      <td>${r.t50 ?? '–'}</td><td>${fx(r.mgt, 1)}</td><td>${msd(r.roots)}${r.rootDay ? `<div class="muted small">${r.rootDay}일차</div>` : ''}</td><td>${msd(r.shoots)}${r.shootDay ? `<div class="muted small">${r.shootDay}일차</div>` : ''}</td></tr>`).join(''); }).join('');
    return tblBox(`${+e ? '실험' + e + ' ' + EXPN[e] : '실험 미선택'}: 쟁반(조건)별 발아와 생장`, 'rsT2_' + e, ['모둠', '쟁반 · 조건', '씨앗(개)', '최종 발아율(%)<div class="small">95% 신뢰구간</div>', '절반 발아일(일차)', '평균 발아 일수(일)', '초기 뿌리 길이(mm)<div class="small">평균 ± 표준편차 (n)</div>', '줄기 길이(mm)<div class="small">평균 ± 표준편차 (n)</div>'], body,
      '발아율의 95% 신뢰구간은 윌슨 방법으로 계산했어요. 길이는 발아한 씨앗 중 실제로 잰 개체만 넣었어요(뿌리는 정한 날까지 잰 마지막 값).');
  }).join('');
  // 통계 검정 표
  const tTest = tblBox('모둠별 통계 검정 결과', 'rsT3', ['실험', '모둠', '지표', '검정 방법', '검정 통계량', '유의확률', '효과 크기'],
    C.tests.map(t => `<tr><td class="l small">${+t.e ? EXPN[t.e] : '–'}</td><td class="l">${esc(t.x.g.nickname)}</td><td class="l">${t.label}</td><td class="l small">${t.name}</td><td>${t.stat}</td><td>${sigCell(t.p)}</td><td>${t.es || '–'}</td></tr>`).join(''),
    '* 유의수준 .05에서 유의. 효과 크기: V·φ 0.1 작음, 0.3 중간, 0.5 큼 / d 0.2 작음, 0.5 중간, 0.8 큼 / η² 0.01 작음, 0.06 중간, 0.14 큼.');
  // 검정 요약
  const kinds = [['germ', '최종 발아율'], ['speed', '발아 속도'], ['root', '초기 뿌리 길이'], ['shoot', '줄기 길이']];
  const tSum = tblBox('지표별로 유의한 차이를 찾은 모둠 비율', 'rsT4', ['지표', '검정한 모둠', '유의한 차이(p < .05)', '비율', '평균 효과 크기'],
    kinds.map(([k, n]) => { const a = C.tests.filter(t => t.k === k), s = a.filter(t => t.p < .05), by = {}; a.forEach(t => { if (t.esv == null) return; const ty = t.es.split(' ')[0]; (by[ty] ||= []).push(t.esv); }); const es = Object.entries(by).map(([ty, v]) => `${ty} ${fx(ST.mean(v), 2)}${Object.keys(by).length > 1 ? ` (${v.length}모둠)` : ''}`).join(', '); return `<tr><td class="l">${n}</td><td>${a.length}</td><td>${s.length}</td><td><b>${a.length ? Math.round(s.length / a.length * 100) + '%' : '–'}</b></td><td>${es || '–'}</td></tr>`; }).join(''),
    '최종 발아율 하나만 볼 때보다 발아 속도와 길이를 함께 볼 때 환경의 차이를 더 많이 찾아냈다면, 매일 개체별로 기록한 방식의 효과를 보여 주는 근거가 돼요.');
  // 그림
  const figs = expList.map(e => {
    const xs = C.exps[e], rows = C.rows.filter(r => r.e === +e), maxN = Math.max(1, ...rows.map(r => r.last || 0));
    const days = Array.from({ length: maxN }, (_, i) => i + 1);
    const curve = lineChart({ xs: days.map(d => d + '일차'), series: rows.map((r, k) => ({ name: `${r.x.g.nickname} ${r.id}${r.cond ? ' ' + r.cond : ''}`, color: gcol[xs.indexOf(r.x) % gcol.length], dash: r.i % 2 === 1, connect: true,
      ys: days.map(d => d > (r.last || 0) ? null : Math.round(r.times.filter(t => t <= d).length / (r.seeds || 20) * 1000) / 10) })), yLabel: '누적 발아율(%)', height: 320 });
    const nm = +e ? `실험${e} ${EXPN[e]}` : '실험 미선택';
    const bars = k => errBarChart({ groups: rows.map(r => ({ name: `${r.x.g.nickname} ${r.id}`, sub: r.cond.slice(0, 10), color: tcol(r), values: r[k] })), yLabel: k === 'roots' ? '초기 뿌리 길이(mm)' : '줄기 길이(mm)', height: 320 });
    const dots = k => dotPlot({ groups: rows.filter(r => r[k].length).map(r => ({ name: `${r.x.g.nickname.slice(0, 4)} ${r.id}`, color: tcol(r), values: r[k] })), yLabel: k === 'roots' ? '초기 뿌리 길이(mm)' : '줄기 길이(mm)', height: 320 });
    return `<h3 class="rs-h3">${esc(nm)}</h3>` + figBox(`${nm}: 쟁반별 누적 발아율 변화`, `<div class="chart-big">${curve}</div>`, '모둠마다 색이 다르고, 같은 모둠의 둘째·넷째 쟁반은 점선이에요. 곡선이 빨리 올라갈수록 싹이 빨리 텄어요.')
      + figBox(`${nm}: 쟁반별 초기 뿌리 길이`, `<div class="ctog rs-kind noprint" data-fk="r${e}"><button data-v="bar" class="on">평균 ± 표준오차 막대</button><button data-v="dot">개체별 점 + 95% 신뢰구간</button></div><div class="chart-big" data-fb="r${e}" data-bar="${encodeURIComponent(bars('roots'))}" data-dot="${encodeURIComponent(dots('roots'))}">${bars('roots')}</div>`, '막대 위 선은 표준오차예요.')
      + figBox(`${nm}: 쟁반별 줄기 길이`, `<div class="ctog rs-kind noprint" data-fk="s${e}"><button data-v="bar" class="on">평균 ± 표준오차 막대</button><button data-v="dot">개체별 점 + 95% 신뢰구간</button></div><div class="chart-big" data-fb="s${e}" data-bar="${encodeURIComponent(bars('shoots'))}" data-dot="${encodeURIComponent(dots('shoots'))}">${bars('shoots')}</div>`, '줄기는 마지막으로 2개 이상 잰 날의 값이에요.');
  }).join('');
  // 데이터 품질
  const qTbl = tblBox('모둠별 데이터 품질 점검', 'rsT5', ['모둠', '관찰 기록', '관찰 성실도', '뿌리 측정 완성도', '온도 기록', '확인할 점'],
    C.quality.map(q => `<tr><td class="l">${esc(q.x.g.nickname)}</td><td>${q.days}일 / ${q.span}일</td><td>${q.reg == null ? '–' : Math.round(q.reg) + '%'}</td><td>${q.meas == null ? '–' : `${Math.round(q.meas)}% <span class="muted small">(${q.measN}/${q.germN})</span>`}</td><td>${q.temp == null ? '–' : Math.round(q.temp) + '%'}</td>
      <td class="l small">${q.warn.length ? q.warn.slice(0, 4).map(w => `<div class="rs-warn">⚠ ${esc(w)}</div>`).join('') + (q.warn.length > 4 ? `<div class="muted">외 ${q.warn.length - 4}건</div>` : '') : '<span class="rs-ok">✓ 이상 없음</span>'}</td></tr>`).join(''),
    '관찰 성실도 = 기록한 날 ÷ 시작일부터 마지막 관찰일까지 날수. 뿌리 측정 완성도 = 정한 날까지 발아한 씨앗 중 길이를 잰 비율. 보고서의 “자료의 신뢰도” 서술에 쓸 수 있어요.');
  // 탐구 과정 지표
  const stepNames = gs[0].o.steps.map(s => s[0]);
  const pTbl = tblBox('모둠별 탐구 과정 지표', 'rsT6', ['모둠', '모둠원', ...stepNames, '측정값', '사진', '성찰 글', '통계 해석', 'AI 프롬프트', 'AI 비판적 선별', 'AI 대화 링크', '화분 기록'],
    C.process.map(p => `<tr><td class="l">${esc(p.x.g.nickname)}</td><td>${p.mem}</td>${p.steps.map(s => `<td>${s[1] ? '<span class="rs-ok">✓</span>' : '<span class="muted">–</span>'}</td>`).join('')}<td>${p.meas}</td><td>${p.photos}</td><td>${p.rfN}</td><td>${p.stat ? '✓' : '–'}</td><td>${p.aiUsed}</td><td>${p.aiUse && p.aiDrop ? '✓' : p.aiUse || p.aiDrop ? '△' : '–'}</td><td>${p.aiLink ? '✓' : '–'}</td><td>${p.potLogs}</td></tr>`).join(''),
    'AI 비판적 선별: AI 답에서 “필요한 내용”과 “필요하지 않은 내용”을 모두 적었으면 ✓, 하나만 적었으면 △.');
  const stepRate = stepNames.map((n, i) => ({ name: n, value: Math.round(C.process.filter(p => p.steps[i][1]).length / C.process.length * 100), color: '#2563eb' }));
  const extra = [['통계 해석', p => p.stat], ['AI 선별', p => p.aiUse && p.aiDrop], ['AI 링크', p => p.aiLink], ['성찰 글', p => p.rfN > 0]].map(([n, f]) => ({ name: n, value: Math.round(C.process.filter(f).length / C.process.length * 100), color: '#10b981' }));
  const pFig = figBox('탐구 단계와 활동별 완료 모둠 비율', `<div class="chart-big">${barChart({ groups: [...stepRate, ...extra], unit: '%', yMax: 100, height: 300 })}</div>`, '파란색은 탐구 단계, 초록색은 데이터 해석과 AI 활용 활동이에요.');
  // 학생 글
  const KIND = { rf: '생각하고 느낀 점', concl: '결론', stat: '통계 해석', aiUse: 'AI 답에서 필요한 내용', aiDrop: 'AI 답에서 필요하지 않은 내용' };
  const txtSec = () => { const L = C.texts.filter(t => t.kind === RS_TXT), kw = rsKeywords(L.map(t => t.t)), mx = kw.length ? kw[0][1] : 1;
    return `<div class="ctog noprint" id="rsTxtK" style="flex-wrap:wrap">${Object.entries(KIND).map(([k, n]) => `<button data-k="${k}" class="${RS_TXT === k ? 'on' : ''}">${n} <small>${C.texts.filter(t => t.kind === k).length}</small></button>`).join('')}</div>
      ${kw.length ? `<h4 style="margin:14px 0 6px">많이 나온 낱말 <small class="muted">2번 이상</small></h4><div class="rs-kw">${kw.map(([w, c]) => `<span style="font-size:${12 + Math.round(c / mx * 12)}px;opacity:${.55 + c / mx * .45}">${esc(w)}<sub>${c}</sub></span>`).join('')}</div>` : ''}
      <div class="rs-txts">${L.length ? L.map(t => `<div class="rs-txt"><div class="muted small">${esc(t.x.g.nickname)} · ${esc(t.who)}${t.kind === 'rf' ? ' · ' + esc(RNAME[t.page] || t.page) : ''}</div>${esc(t.t).replace(/\n/g, '<br>')}</div>`).join('') : '<p class="muted">아직 쓴 글이 없어요.</p>'}</div>`; };

  $('#view').innerHTML = `
  <div class="card rs-top"><div class="row"><h2 style="flex:1;margin:0">연구대회 분석</h2>
    <button class="btn sm" id="rsCopyAll">보고서용 전체 글 복사</button><button class="btn pri sm" id="rsXlsx">엑셀로 내려받기(.xlsx)</button><button class="btn sm" onclick="print()">인쇄·PDF</button></div>
    <div class="sub">모든 모둠의 기록으로 보고서에 바로 넣을 표, 그림, 통계 문장을 만들었어요. 표는 ‘표 복사’로 한글·엑셀에 붙여 넣고, 그림은 PNG로 저장해 쓰세요. 엑셀 파일에는 모든 표와 씨앗별 원자료가 시트별로 들어 있어요.</div>
    <nav class="rs-nav noprint">${['자료 규모', '핵심 발견', '결과 표', '그림', '통계 문장', '자료 신뢰도', '탐구 과정', '학생 글'].map((n, i) => `<a href="#research" data-go="rs${i}">${i + 1}. ${n}</a>`).join('')}</nav></div>
  <div class="card" id="rs0"><h3>1. 자료 규모</h3>${t1}</div>
  <div class="card" id="rs1"><div class="row"><h3 style="flex:1;margin:0">2. 자동으로 찾은 핵심 발견</h3><button class="btn sm noprint" id="rsCpFind">요약 글 복사</button></div>
    <div class="finds">${R.finds.map((f, i) => `<div class="find"><div class="fh"><span class="fn">${i + 1}</span><b>${f.t}</b></div><p>${f.p}</p>${f.ev ? `<div class="ev">근거: ${f.ev}</div>` : ''}</div>`).join('')}</div></div>
  <div class="card" id="rs2"><h3>3. 결과 표</h3>${resTables}${tTest}${tSum}</div>
  <div class="card" id="rs3"><h3>4. 그림</h3>${figs}</div>
  <div class="card" id="rs4"><div class="row"><h3 style="flex:1;margin:0">5. 통계 결과 문장 <small class="muted">보고서 문체</small></h3><button class="btn sm noprint" id="rsCpSen">문장 복사</button></div>
    <div class="muted small">검정 통계량, 유의확률, 효과 크기를 넣어 자동으로 쓴 문장이에요. 조건 이름과 숫자를 확인한 뒤 보고서에 붙여 넣으세요.</div>
    ${SEN.map(b => `<div class="rs-sen"><b>${esc(b.head)}</b>${b.s.map(t => `<p>${esc(t)}</p>`).join('')}</div>`).join('') || '<p class="muted">쟁반이 2개 이상이고 관찰 기록이 있는 모둠이 아직 없어요.</p>'}</div>
  <div class="card" id="rs5"><h3>6. 자료의 신뢰도</h3>${qTbl}</div>
  <div class="card" id="rs6"><h3>7. 탐구 과정 지표 <small class="muted">교육적 효과의 근거</small></h3>${pFig}${pTbl}</div>
  <div class="card" id="rs7"><h3>8. 학생 글 모아 보기</h3><div id="rsTxt">${txtSec()}</div></div>`;

  // 동작
  $$('.rs-nav [data-go]').forEach(a => a.onclick = e => { e.preventDefault(); $('#' + a.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $$('[data-tsv]').forEach(b => b.onclick = () => copyText(tblText($('#' + b.dataset.tsv)), '표를 복사했어요. 한글이나 엑셀에 붙여 넣으세요.'));
  $$('[data-png]').forEach(b => b.onclick = () => savePng(b.closest('.rsfig')));
  $$('.rs-kind').forEach(c => c.querySelectorAll('button').forEach(b => b.onclick = () => { c.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); const box = $(`[data-fb="${c.dataset.fk}"]`); box.innerHTML = decodeURIComponent(box.dataset[b.dataset.v]); }));
  $('#rsCpFind').onclick = () => copyText(R.text, '핵심 발견을 복사했어요.');
  const senText = () => SEN.map(b => `[${b.head}]\n` + b.s.join(' ')).join('\n\n');
  $('#rsCpSen').onclick = () => copyText(senText(), '통계 문장을 복사했어요.');
  $('#rsCopyAll').onclick = () => copyText(['■ 자료 규모', tblText($('#rsT1')), '', '■ 핵심 발견', R.text, '', '■ 통계 결과', senText(), '', '■ 지표별 유의한 차이', tblText($('#rsT4')), '', '■ 자료의 신뢰도', tblText($('#rsT5'))].join('\n'), '보고서용 글을 복사했어요.');
  const bindTxt = () => $$('#rsTxtK [data-k]').forEach(b => b.onclick = () => { RS_TXT = b.dataset.k; $('#rsTxt').innerHTML = txtSec(); bindTxt(); });
  bindTxt();
  $('#rsXlsx').onclick = () => { try { rsExcel(gs, C, SEN); toast('엑셀 파일을 만들었어요.'); } catch (e) { console.error(e); toast('엑셀 파일을 만들지 못했어요.'); } };
}

/* ---------- 표 → 탭 구분 글 ---------- */
function tblText(tb) {
  if (!tb) return '';
  return (tb.dataset.title ? tb.dataset.title + '\n' : '') + [...tb.rows].map(tr => [...tr.cells].map(c => c.innerText.replace(/\s*\n\s*/g, ' ').trim()).join('\t')).join('\n');
}
// rowspan 이 있는 표를 2차원 배열로 펼쳐요
function tblArray(tb) {
  const out = [], hold = {};
  [...tb.rows].forEach((tr, r) => { const row = []; let c = 0;
    const fill = () => { while (hold[c] && hold[c].left > 0) { row[c] = ''; hold[c].left--; c++; } };
    [...tr.cells].forEach(cell => { fill(); row[c] = cell.innerText.replace(/\s*\n\s*/g, ' ').trim(); const rs = +cell.rowSpan || 1; if (rs > 1) hold[c] = { left: rs - 1 }; c++; });
    fill(); out.push(row); });
  return out;
}

/* ---------- 그림 → PNG ---------- */
function savePng(figEl) {
  const svg = figEl.querySelector('.chart-big svg, svg'); if (!svg) return toast('저장할 그림이 없어요.');
  const title = figEl.querySelector('.rsfig-h b').textContent, leg = [...figEl.querySelectorAll('.legend span')].map(s => ({ t: s.textContent, c: s.querySelector('i')?.style.background || '#333' }));
  const vb = svg.viewBox.baseVal, sc = 2, W = vb.width, legRows = Math.ceil(leg.length / 3), H = vb.height + 40 + legRows * 20 + 10;
  const cl = svg.cloneNode(true); cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); cl.setAttribute('width', W); cl.setAttribute('height', vb.height);
  cl.querySelectorAll('title').forEach(t => t.remove());
  const img = new Image(), url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(cl)], { type: 'image/svg+xml' }));
  img.onload = () => {
    const cv = document.createElement('canvas'); cv.width = W * sc; cv.height = H * sc; const g = cv.getContext('2d'); g.scale(sc, sc);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#0f1e3d'; g.font = '700 15px Pretendard, "Noto Sans KR", "Malgun Gothic", sans-serif'; g.fillText(title, 16, 26);
    g.drawImage(img, 0, 36, W, vb.height);
    g.font = '12px Pretendard, "Noto Sans KR", "Malgun Gothic", sans-serif';
    leg.forEach((l, i) => { const x = 60 + (i % 3) * 220, y = vb.height + 52 + Math.floor(i / 3) * 20; g.fillStyle = l.c; g.fillRect(x, y - 9, 10, 10); g.fillStyle = '#1b2440'; g.fillText(l.t.slice(0, 26), x + 16, y); });
    URL.revokeObjectURL(url);
    cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = title.replace(/[\\/:*?"<>|.]/g, ' ').replace(/\s+/g, ' ').trim() + '.png'; a.click(); }, 'image/png');
  };
  img.onerror = () => toast('그림을 저장하지 못했어요.');
  img.src = url;
}

/* ---------- 엑셀(.xlsx) 만들기 (외부 라이브러리 없이) ---------- */
function rsExcel(gs, C, SEN) {
  const sheets = [];
  const add = (name, rows, widths) => sheets.push({ name, rows, widths });
  add('자료규모', [['항목', '값', '내용'], ...C.scale], [28, 22, 50]);
  add('결과요약', [['학급', '모둠', '실험', '쟁반', '조건', '씨앗(개)', '발아(개)', '최종 발아율(%)', '95% 신뢰구간 하한', '95% 신뢰구간 상한', '절반 발아일(일차)', '평균 발아 일수(일)', '뿌리 측정일', '뿌리 n', '뿌리 평균(mm)', '뿌리 표준편차', '줄기 측정일', '줄기 n', '줄기 평균(mm)', '줄기 표준편차'],
    ...C.rows.map(r => [r.x.g.className, r.x.g.nickname, EXPN[r.e] || '', r.id, r.cond, r.seeds, r.germ, r1(r.rate), r1(r.lo), r1(r.hi), r.t50, r2(r.mgt), r.rootDay, r.roots.length, r1(r.roots.length ? ST.mean(r.roots) : null), r2(sdv(r.roots)), r.shootDay, r.shoots.length, r1(r.shoots.length ? ST.mean(r.shoots) : null), r2(sdv(r.shoots))])], [10, 12, 12, 6, 18]);
  add('통계검정', [['실험', '모둠', '지표', '검정 방법', '검정 통계량', '유의확률', '유의(p<.05)', '효과 크기'], ...C.tests.map(t => [EXPN[t.e] || '', t.x.g.nickname, t.label, t.name, t.stat, t.p == null ? null : +t.p.toFixed(4), t.p < .05 ? '유의' : '', t.es])], [12, 12, 14, 14, 24, 10, 10, 12]);
  add('통계문장', [['모둠', '문장'], ...SEN.flatMap(b => b.s.map(s => [b.head, s]))], [26, 120]);
  add('자료신뢰도', [['모둠', '관찰 기록(일)', '관찰 기간(일)', '관찰 성실도(%)', '발아 씨앗', '길이 잰 씨앗', '뿌리 측정 완성도(%)', '온도 기록(%)', '확인할 점'], ...C.quality.map(q => [q.x.g.nickname, q.days, q.span, r1(q.reg), q.germN, q.measN, r1(q.meas), r1(q.temp), q.warn.join(' / ')])], [12, 10, 10, 10, 10, 10, 12, 10, 80]);
  const stepNames = gs[0].o.steps.map(s => s[0]);
  add('탐구과정', [['모둠', '모둠원 수', ...stepNames.map(n => n + ' 완료'), '측정값 수', '사진 수', '성찰 글 수', '통계 해석', 'AI 프롬프트 사용 수', 'AI 필요한 내용', 'AI 필요하지 않은 내용', 'AI 대화 링크', '화분 기록 수', '분석 제출'],
    ...C.process.map(p => [p.x.g.nickname, p.mem, ...p.steps.map(s => s[1] ? 1 : 0), p.meas, p.photos, p.rfN, p.stat ? 1 : 0, p.aiUsed, p.aiUse ? 1 : 0, p.aiDrop ? 1 : 0, p.aiLink ? 1 : 0, p.potLogs, p.submitted ? 1 : 0])], [12]);
  const KIND = { rf: '생각하고 느낀 점', concl: '결론', stat: '통계 해석', aiUse: 'AI 답에서 필요한 내용', aiDrop: 'AI 답에서 필요하지 않은 내용' };
  add('학생글', [['모둠', '쓴 사람', '종류', '페이지', '글'], ...C.texts.map(t => [t.x.g.nickname, t.who, KIND[t.kind], t.kind === 'rf' ? (RNAME[t.page] || t.page) : '', t.t])], [12, 10, 18, 16, 100]);
  const raw = [['학급', '모둠', '실험', '쟁반', '조건', '일차', '날짜', '온도', '물(mL)', '씨앗', '발아(1=발아)', '뿌리(mm)', '줄기(mm)']];
  gs.forEach(x => x.o.dl.forEach(d => x.o.trays.forEach(t => { const v = (x.o.days[d].trays || {})[t.id] || {}, n = v.seeds ?? t.seeds ?? 20;
    for (let i = 0; i < n; i++) { const rt = (v.roots || [])[i], sh = (v.shoots || [])[i];
      raw.push([x.g.className, x.g.nickname, EXPN[x.o.design.exp] || '', t.id, t.cond || '', x.o.no(d), d, v.temp ?? '', v.water ?? '', `${t.id}-${i + 1}`, v.g ? (v.g[i] ? 1 : 0) : '', rt != null && rt !== '' && isFinite(rt) ? +rt : '', sh != null && sh !== '' && isFinite(sh) ? +sh : '']); } })));
  add('원자료(씨앗별)', raw, [10, 12, 12, 6, 18, 6, 12]);
  const blob = xlsxBlob(sheets), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `무씨발아_연구대회분석_${todayKST()}.xlsx`; a.click();
}
function xlsxBlob(sheets) {
  const X = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const col = n => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const sheetXml = sh => {
    const cols = (sh.widths || []).length ? `<cols>${sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : '';
    const rows = sh.rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => { const ref = col(ci) + (ri + 1), st = ri === 0 ? ' s="1"' : '';
      if (v == null || v === '') return ri === 0 ? `<c r="${ref}"${st}/>` : '';
      if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${st}><v>${v}</v></c>`;
      return `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${X(v)}</t></is></c>`; }).join('')}</row>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${rows}</sheetData></worksheet>`;
  };
  const files = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${X(s.name.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDBEAFE"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)])];
  return zipStore(files.map(([n, t]) => [n, new TextEncoder().encode(t)]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
// 압축하지 않는 zip (stored)
function zipStore(files, type) {
  const crcT = zipStore.t ||= (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const parts = [], central = []; let off = 0;
  const u16 = (v, a, o) => { a[o] = v & 255; a[o + 1] = (v >>> 8) & 255; }, u32 = (v, a, o) => { a[o] = v & 255; a[o + 1] = (v >>> 8) & 255; a[o + 2] = (v >>> 16) & 255; a[o + 3] = (v >>> 24) & 255; };
  files.forEach(([name, data]) => {
    const nb = new TextEncoder().encode(name), c = crc(data), h = new Uint8Array(30 + nb.length);
    u32(0x04034b50, h, 0); u16(20, h, 4); u16(0x0800, h, 6); u16(0, h, 8); u16(0, h, 10); u16(0x21, h, 12); u32(c, h, 14); u32(data.length, h, 18); u32(data.length, h, 22); u16(nb.length, h, 26); u16(0, h, 28); h.set(nb, 30);
    const cd = new Uint8Array(46 + nb.length);
    u32(0x02014b50, cd, 0); u16(20, cd, 4); u16(20, cd, 6); u16(0x0800, cd, 8); u16(0, cd, 10); u16(0, cd, 12); u16(0x21, cd, 14); u32(c, cd, 16); u32(data.length, cd, 20); u32(data.length, cd, 24); u16(nb.length, cd, 28); u32(off, cd, 42); cd.set(nb, 46);
    parts.push(h, data); central.push(cd); off += h.length + data.length; });
  const cdLen = central.reduce((s, x) => s + x.length, 0), end = new Uint8Array(22);
  u32(0x06054b50, end, 0); u16(files.length, end, 8); u16(files.length, end, 10); u32(cdLen, end, 12); u32(off, end, 16);
  return new Blob([...parts, ...central, end], { type });
}
