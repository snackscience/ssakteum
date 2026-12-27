// =====================================================================
// 싹틔움 프로젝트 · 무씨 발아 관찰하기 — 학생 화면 (활동지 구조)
// 데이터는 모둠별 문서 하나(REPORT.data)에 저장해요.
//   team · design · an · grow · ai : JSON 문자열
//   d_YYYYMMDD : 그날 관찰 일지 JSON
// =====================================================================

/* ---------------- 활동지 내용 ---------------- */
const EXPS = [
  [1, '물의 양', '보통(100mL) / 많은 양'],
  [2, '빛의 유무', '약한 빛 / 기본 빛 / 강한 빛'],
  [3, '온도', '낮은 온도 / 기본 온도 / 높은 온도'],
  [4, '빛의 색', '백색광 / 녹색광'],
  [5, 'pH(산성)', '기본 pH / 산성 pH'],
  [6, 'pH(염기성)', '기본 pH / 염기성 pH'],
  [7, '염분', '수돗물 / 염분이 높은 경우'],
];
const ROLES = ['무씨 환경 관리(물주기, 실험 환경 관리)', '노트북 기록', '워크북 기록'];
const MATERIALS = ['쟁반', '무씨 40개(각 쟁반 20개씩)', '자', '핀셋', '비커', '루페', '워크북', '노트북, 스마트폰'];
const SAFETY = ['실험에 사용하는 씨앗과 재배 용액은 먹거나 맛보지 않습니다.', '곰팡이가 발생한 씨앗은 맨손으로 만지거나 냄새를 맡지 않습니다.', '실험이 끝나면 실험 기구와 주변을 정리하고 손을 깨끗하게 씻습니다.'];
const CAUTIONS = ['가능한 한 매일 같은 시각에 관찰합니다.', '어린뿌리가 2mm 이상 나온 씨앗을 발아한 것으로 판단합니다.', '뿌리 길이는 뿌리가 솜에 파고들기 전, 정한 날까지만 잽니다. 뿌리 끝이 솜 속으로 들어가 안 보이는 씨앗은 칸을 비워 둡니다(앱이 ‘못 잼’으로 셉니다).', '초기 평균 뿌리 길이와 평균 줄기 길이는 발아한 씨앗 중 잰 씨앗만으로 계산합니다.', '사진은 동일한 방향과 거리에서 눈금자와 함께 촬영합니다.', '아직 관찰할 수 없는 항목은 ‘미발생’으로 기록합니다.'];
const OBS = [['seed', '씨앗 및 뿌리의 변화'], ['stem', '줄기 및 떡잎의 변화'], ['etc', '색깔 및 기타 특징']];
const NUMS = [['temp', '온도(℃)', 0.1], ['water', '오늘 공급한 물 또는 용액의 양(mL)', 0.1]];
const TRAY_IDS = ['A', 'B', 'C', 'D', 'E', 'F'];

const PAGES = [
  ['home', '처음 화면', 0],
  ['guide', '활동 안내', 1], ['team', '팀 구성 및 역할', 1], ['theory', '이론적 배경', 1], ['design', '탐구 설계', 1],
  ['journal', '관찰 일지', 2], ['table', '누적 관찰 기록표', 2], ['analysis', '탐구 데이터 분석', 2], ['stats', '통계 분석', 2],
  ['grow', '화분 옮기기 · 성장 기록', 3],
];
const STEPS = [
  [1, '활동 안내 · 모둠 구성 · 실험 설계', '1차시'],
  [2, '무씨 발아 관찰하기', '약 2주'],
  [3, '화분으로 옮기고 집에서 기록하기', '이후'],
];
const STEP_SHORT = ['준비와 설계', '발아 관찰', '화분 기록'];
const TITLE = Object.fromEntries(PAGES.map(p => [p[0], p[1]]));
const FLOW = PAGES.filter(p => p[2]).map(p => p[0]);

/* ---------------- 상태 ---------------- */
let ME, REPORT, PHOTOS = [], SAMPLE_MODE = false;
let D = {};          // team, design, an, grow, ai
let DAYS = {};       // 'YYYY-MM-DD' → 일지
const V = () => $('#view');
const filled = v => v != null && String(v).trim() !== '';
const pj = (s, d) => { try { const v = JSON.parse(s); return v ?? d; } catch (e) { return d; } };
const dkey = d => 'd_' + d.replace(/-/g, '');

function loadDoc() {
  const R = REPORT.data || {};
  D.team = pj(R.team, {}); D.design = pj(R.design, {}); D.an = pj(R.an, {}); D.grow = pj(R.grow, {}); D.ai = pj(R.ai, {});
  DAYS = {};
  Object.keys(R).forEach(k => { const m = k.match(/^d_(\d{4})(\d{2})(\d{2})$/); if (m) DAYS[`${m[1]}-${m[2]}-${m[3]}`] = pj(R[k], {}); });
  D.gm = {}; Object.keys(R).forEach(k => { const m = k.match(/^gm_(\d+)$/); if (m) D.gm[m[1]] = pj(R[k], {}); });
  D.rf = {}; Object.keys(R).forEach(k => { if (/^rf_[a-z]+_\d+$/.test(k)) D.rf[k] = String(R[k]); });
  ensureDoc();
  SAVED = docData();
}
let SAVED = {}, LASTPULL = 0;
async function pullFresh(force) {
  if (SAMPLE_MODE || saving || (!force && Date.now() - LASTPULL < 20000)) return;
  LASTPULL = Date.now();
  try {
    const r = await api('/api/report'), S = r.data || {}, local = docData(), merged = {};
    let changed = false;
    new Set([...Object.keys(S), ...Object.keys(local)]).forEach(k => {
      const mine = local[k] !== undefined && local[k] !== SAVED[k];   // 내가 고친 뒤 아직 안 보낸 칸은 그대로
      merged[k] = mine ? local[k] : (S[k] !== undefined ? S[k] : local[k]);
      if (!mine && S[k] !== undefined && S[k] !== local[k]) changed = true;
    });
    if (!changed) return;
    REPORT.data = merged; loadDoc(); SAVED = { ...S };
    const a = document.activeElement; if (!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) { const y = scrollY; route(); scrollTo(0, y); }
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pullFresh(true); });
function ensureDoc() {
  const T = D.team; T.no ||= ''; T.members ||= ROLES.map(r => ({ sid: '', name: '', role: r }));
  const G = D.design;
  G.exp ??= null; G.topic ??= ''; G.problem ??= ''; G.materials ||= MATERIALS.slice(); G.extra ??= '';
  G.ctrl ||= ['', '', '', '']; G.manip ??= ''; G.dep ??= ''; G.hypoIf ??= ''; G.hypoThen ??= ''; G.intent ??= '';
  G.steps ||= ['', '', '', '', '']; G.start ??= '';
  G.trays ||= [{ id: 'A', cond: '', seeds: 20 }, { id: 'B', cond: '', seeds: 20 }];
  D.an.rate ??= ''; D.an.root ??= ''; D.an.speed ??= ''; D.an.concl ??= '';
  D.grow.moved ??= ''; D.grow.logs ||= [];
  D.ai.rounds ||= [];
}
function docData() {
  const o = { team: JSON.stringify(D.team), design: JSON.stringify(D.design), an: JSON.stringify(D.an), grow: JSON.stringify(D.grow), ai: JSON.stringify(D.ai) };
  Object.entries(DAYS).forEach(([d, v]) => { o[dkey(d)] = JSON.stringify(v); });
  Object.entries(D.gm || {}).forEach(([i, v]) => { o['gm_' + i] = JSON.stringify(v); });
  Object.entries(D.rf || {}).forEach(([k, v]) => { o[k] = v; });
  return o;
}

/* ---------------- 저장 ---------------- */
let saveT = null, saving = false, again = false;
function setSave(st, extra = '') {
  const el = $('#saveSt'); if (!el) return;
  el.className = 'ab-pill save ' + st;
  el.textContent = { idle: '저장할 내용 없음', dirty: '저장 대기 중…', saving: '저장 중…', saved: '저장됨' + extra, error: '저장 대기 · 곧 다시 보내요' }[st];
}
/* 자동 저장: 고친 뒤 1.2초 지나면 바뀐 칸만 서버로 보내요.
   못 보낸 내용은 이 기기에 임시로 보관했다가, 인터넷이 돌아오거나 다시 열면 이어서 보내요. */
let retryN = 0, retryT = null;
const pendKey = () => 'ssak_pending_' + (ME && ME.group ? ME.group.id : 'x');
const pendingPatch = () => { const all = docData(), patch = {}; Object.keys(all).forEach(k => { if (all[k] !== SAVED[k]) patch[k] = all[k]; }); return patch; };
function keepLocal() { if (SAMPLE_MODE || !ME) return; try { const p = pendingPatch(); if (Object.keys(p).length) localStorage.setItem(pendKey(), JSON.stringify({ at: Date.now(), patch: p })); else localStorage.removeItem(pendKey()); } catch (e) {} }
function dirty() { setSave('dirty'); clearTimeout(saveT); saveT = setTimeout(saveNow, 1200); clearTimeout(dirty._k); dirty._k = setTimeout(keepLocal, 300); }
async function saveNow() {
  clearTimeout(saveT); clearTimeout(retryT);
  if (SAMPLE_MODE) { setSave('saved', ' (샘플·저장 안 함)'); return; }
  if (saving) { again = true; return; }
  saving = true; setSave('saving');
  try {
    const patch = pendingPatch();
    if (Object.keys(patch).length) { keepLocal(); await api('/api/report', { method: 'PUT', body: { patch } }); Object.assign(SAVED, patch); }
    retryN = 0; keepLocal(); setSave('saved'); Object.keys(patch).forEach(k => { if (k.startsWith('rf_')) { const st = $('#rfst_' + k.slice(3)); if (st) st.textContent = '저장됨'; } });
  }
  catch (e) {
    const permanent = /너무 길어요|예전 버전|제출한/.test(e.message);
    setSave('error'); toast(permanent ? e.message : '저장하지 못했어요. 내용은 이 기기에 보관했고 곧 다시 보내요.'); keepLocal();
    if (!permanent && retryN < 8) { const wait = [3, 6, 10, 20, 30, 60, 60, 60][retryN++] * 1000; retryT = setTimeout(saveNow, wait); }
  }
  saving = false; if (again) { again = false; saveNow(); }
}
const flushSave = () => { if (SAMPLE_MODE) return; keepLocal(); if (Object.keys(pendingPatch()).length) saveNow(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
window.addEventListener('pagehide', flushSave);
window.addEventListener('online', () => { retryN = 0; flushSave(); });
window.addEventListener('beforeunload', e => { keepLocal(); if (Object.keys(pendingPatch()).length && !SAMPLE_MODE) { saveNow(); e.preventDefault(); e.returnValue = ''; } });
function restoreLocal() {
  if (SAMPLE_MODE) return;
  let P; try { P = JSON.parse(localStorage.getItem(pendKey()) || 'null'); } catch (e) {}
  if (!P || !P.patch || Date.now() - P.at > 14 * 864e5) { try { localStorage.removeItem(pendKey()); } catch (e) {} return; }
  const S = REPORT.data || {}, keys = Object.keys(P.patch).filter(k => P.patch[k] !== S[k]);
  if (!keys.length) { try { localStorage.removeItem(pendKey()); } catch (e) {} return; }
  const base = { ...SAVED }; keys.forEach(k => REPORT.data[k] = P.patch[k]); loadDoc(); SAVED = base;
  toast('저장하지 못했던 내용을 찾아서 이어서 저장해요.'); dirty();
}

// data-k="design.topic" 처럼 경로로 묶어요 (숫자는 data-num)
function getPath(obj, path) { return path.split('.').reduce((o, k) => o == null ? o : o[k], obj); }
function setPath(obj, path, val) { const ks = path.split('.'); let o = obj; ks.slice(0, -1).forEach(k => { o[k] ??= {}; o = o[k]; }); o[ks[ks.length - 1]] = val; }
function bind(root = V(), onChange) {
  $$('[data-k]', root).forEach(el => {
    const ev = el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      let v = el.type === 'checkbox' ? el.checked : el.value;
      if (el.dataset.num != null) v = v === '' ? null : Number(v);
      if (el.type === 'radio') { if (!el.checked) return; v = el.dataset.num != null ? Number(el.value) : el.value; }
      setPath(D, el.dataset.k, v); dirty(); onChange && onChange(el);
    });
  });
}
const tx = (k, ph = '', rows = 3) => `<textarea class="in" rows="${rows}" data-k="${k}" placeholder="${esc(ph)}">${esc(getPath(D, k) ?? '')}</textarea>`;
const ip = (k, ph = '', type = 'text', extra = '') => `<input class="in" type="${type}" data-k="${k}" ${type === 'number' ? 'data-num' : ''} placeholder="${esc(ph)}" value="${esc(getPath(D, k) ?? '')}" ${extra}>`;

/* ---------------- 계산 ---------------- */
const trays = () => D.design.trays || [];
const trayCond = t => filled(t.cond) ? t.cond : '조건을 아직 안 적었어요';
const TCOL = ['#2563eb', '#0ea5e9', '#1e3a8a', '#60a5fa', '#6366f1', '#0891b2'];
const tcol = i => TCOL[i % TCOL.length];
const dayList = () => Object.keys(DAYS).filter(d => Object.values(DAYS[d].trays || {}).some(t => t && (t.germ != null || t.root != null || t.shoot != null || filled(t.seed)))).sort();
const startDate = () => D.design.start || dayList()[0] || todayKST();
const dayNo = d => Math.round((new Date(d + 'T00:00:00') - new Date(startDate() + 'T00:00:00')) / 864e5) + 1;
const rateOf = t => t && t.germ != null && t.seeds ? Math.round(1000 * t.germ / t.seeds) / 10 : null;
function trayStats(id) {
  const ds = dayList(), pts = ds.map(d => ({ d, n: dayNo(d), v: (DAYS[d].trays || {})[id] || {} }));
  const last = [...pts].reverse().find(p => p.v.germ != null);
  const roots = pts.filter(p => p.n <= rootDayMax() && p.v.root != null && p.v.root > 0);
  const r0 = roots[0], r1 = roots[roots.length - 1];
  const speed = r0 && r1 && r1.n > r0.n ? (r1.v.root - r0.v.root) / (r1.n - r0.n) : null;
  const sh = pts.filter(p => p.v.shoot != null && p.v.shoot > 0), s1 = sh[sh.length - 1];
  return { pts, last, rate: last ? rateOf(last.v) : null, germ: last?.v.germ ?? null, seeds: last?.v.seeds ?? null,
    root: r1 ? r1.v.root : null, r0, r1, speed, shoot: s1 ? s1.v.shoot : null, s1 };
}

/* ---------------- 진행 ---------------- */
function done(r) {
  const T = D.team, G = D.design;
  return ({
    guide: true, theory: true,
    team: filled(T.no) && T.members.some(m => filled(m.name)),
    design: !!G.exp && filled(G.manip) && filled(G.dep) && filled(G.hypoIf) && trays().length >= 2 && trays().every(t => filled(t.cond)),
    journal: dayList().length >= 1, table: dayList().length >= 3,
    analysis: !!D.an.submitted, stats: filled(D.an.stat) && filled(D.an.aiLink),
    grow: D.grow.logs.length > 0 || Object.values(D.gm).some(m => (m.logs || []).length),
  })[r] || false;
}
const stepItems = n => PAGES.filter(p => p[2] === n).map(p => p[0]);
const stepDone = n => stepItems(n).filter(r => !['guide', 'theory'].includes(r)).every(done);
const curStep = () => [1, 2, 3].find(n => !stepDone(n)) || 3;
const nextTodo = () => FLOW.find(r => !done(r)) || 'journal';

/* ---------------- 셸 ---------------- */
function drawMega(route) {
  $('#mega').innerHTML = `<div class="mega-grid four">
    <div class="mg"><div class="mg-h">공통</div><a href="#home" class="${route === 'home' ? 'on' : ''}">처음 화면</a><a href="#guide" class="${route === 'guide' ? 'on' : ''}">활동 안내</a></div>
    ${STEPS.map(([n, t, w]) => `<div class="mg ${n === curStep() ? 'now' : ''}"><div class="mg-h"><span class="lb ${stepDone(n) ? 'done' : ''}">${n}</span>${esc(t)} <small class="muted">${w}</small></div>
      ${PAGES.filter(p => p[2] === n && p[0] !== 'guide').map(([r, tt]) => `<a href="#${r}" class="${r === route ? 'on' : ''}">${esc(tt)}${!['theory'].includes(r) && done(r) ? ' <span class="mck">✓</span>' : ''}</a>`).join('')}</div>`).join('')}
    </div><div class="mega-foot"><span>${esc(ME.group.className)} · ${esc(ME.group.nickname)}${SAMPLE_MODE ? ' · <b>샘플 보기 중</b>' : ''}</span><span style="flex:1"></span>${SAMPLE_MODE && !ME._real ? '<a class="btn sm round" href="./">로그인 화면으로</a>' : '<button class="btn sm round" id="logoutBtn">로그아웃</button>'}</div>`;
  const lo = $('#logoutBtn'); if (lo) lo.onclick = async () => { sessionStorage.removeItem('ssak_sample'); if (!SAMPLE_MODE) await saveNow(); await realApi('/api/logout', { method: 'POST' }).catch(() => {}); location.href = './'; };
}
function toggleMega(on) { const m = $('#mega'); on = on ?? !m.classList.contains('on'); m.classList.toggle('on', on); m.classList.toggle('open', on); $('#menuBtn').classList.toggle('on', on); $('#riMenu').classList.toggle('on', on); }
function shell(route) {
  $$('.rail .ri[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === route));
  $('#riHome').classList.toggle('on', route === 'home');
  $('#riStats').classList.toggle('locked', !D.an.submitted);
  $('#abLesson').textContent = TITLE[route] || '처음 화면';
  const rs = (PAGES.find(p => p[0] === route) || [])[2];
  $('#railStep').innerHTML = `<div class="rs-h">단계</div>${[1, 2, 3].map(n => `<a href="#${stepItems(n).find(r => r !== 'guide') || 'home'}" class="rs ${stepDone(n) ? 'done' : ''} ${n === rs ? 'now' : ''}" title="${n}단계 · ${STEP_SHORT[n - 1]}">${n}</a>`).join('')}<div class="rs-t">${rs ? `${rs}단계<br>${STEP_SHORT[rs - 1]}` : `지금<br>${curStep()}단계`}</div>`;
  document.title = (TITLE[route] || '처음 화면') + ' · 싹틔움 무씨 발아';
  drawMega(route);
}
function pager(route) {
  const i = FLOW.indexOf(route); if (i < 0) return '';
  const pv = FLOW[i - 1], nx = FLOW[i + 1];
  return `<nav class="pager">${pv ? `<a class="pg prev" href="#${pv}"><small>← 이전</small><b>${esc(TITLE[pv])}</b></a>` : '<span></span>'}${nx ? `<a class="pg next" href="#${nx}"><small>다음 →</small><b>${esc(TITLE[nx])}</b></a>` : '<span></span>'}</nav>`;
}
const pageNo = () => { const r = (location.hash || '#home').slice(1).split('?')[0], i = FLOW.indexOf(r), st = (PAGES.find(p => p[0] === r) || [])[2]; return i < 0 ? '' : `<span class="pst">${st}단계 · ${STEP_SHORT[st - 1]}</span> ${String(i + 1).padStart(2, '0')}`; };
const head = (no, title, lead = '', acts = '') => `<div class="phead"><div><div class="pno">${pageNo() || no}</div><h1>${esc(title)}</h1>${lead ? `<p>${lead}</p>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;

/* ---------------- 시작 ---------------- */
const realApi = api;
api = async function (path, opt = {}) { return SAMPLE_MODE ? sampleApi(path, opt) : realApi(path, opt); };
/* 페이지마다 활동 사진 · 생각하고 느낀 점 */
const RPAGES = ['guide', 'team', 'theory', 'design', 'journal', 'table', 'analysis', 'stats', 'grow'];
const rcid = r => 'R' + r.slice(0, 8);
function reflHTML(r) {
  const mem = D.team.members.map((m, i) => i).filter(i => filled(D.team.members[i].name) || i < 3), me = getMe();
  const shared = PHOTOS.filter(p => p.cond_id === rcid(r));
  return `<div class="sec reflsec"><h3>활동 사진 · 생각하고 느낀 점</h3>
    <div class="muted small">모둠원마다 자기 칸에 사진을 올리고 생각과 느낌을 써요. 칸마다 따로 저장돼서 동시에 써도 서로 지워지지 않아요. 사진에는 얼굴이 나오지 않게 해요.</div>
    <div class="rfgrid">${mem.map(i => { const ph = PHOTOS.filter(p => p.cond_id === rcid(r) + i);
      return `<div class="rf ${String(i) === me ? 'mine' : ''}"><div class="rf-h"><i style="background:${PCOL[i % PCOL.length]}"></i><b>${esc(memName(i))}</b><span class="rf-st" id="rfst_${r}_${i}"></span></div>
        <div class="phs">${ph.map(p => `<div class="ph"><img src="${esc(p.url)}" alt="" data-src="${esc(p.url)}"><span>${esc((p.date || '').slice(5))}</span><button class="phdel" data-rdel="${p.id}" aria-label="삭제">×</button></div>`).join('')}</div>
        <label class="btn sm upl">사진 올리기<input type="file" accept="image/*" data-rup="${i}" hidden></label>
        <textarea class="in" rows="3" data-rf="rf_${r}_${i}" placeholder="새로 알게 된 것, 궁금한 것, 어려웠던 점, 느낀 점을 써요.">${esc(D.rf['rf_' + r + '_' + i] || '')}</textarea></div>`; }).join('')}</div>
    ${shared.length ? `<div class="muted small" style="margin-top:8px">모둠 공동 사진</div><div class="phs">${shared.map(p => `<div class="ph"><img src="${esc(p.url)}" alt="" data-src="${esc(p.url)}"><span>${esc((p.date || '').slice(5))}</span><button class="phdel" data-rdel="${p.id}" aria-label="삭제">×</button></div>`).join('')}</div>` : ''}</div>`;
}
function appendExtras(r) {
  $$('#view .reflsec, #view .pager').forEach(e => e.remove());
  if (RPAGES.includes(r)) {
    V().insertAdjacentHTML('beforeend', reflHTML(r));
    $$('#view [data-rf]').forEach(t => t.addEventListener('input', () => { D.rf[t.dataset.rf] = t.value; const st = $('#rfst_' + t.dataset.rf.slice(3)); if (st) st.textContent = SAMPLE_MODE ? '샘플·저장 안 함' : '저장 대기…'; dirty(); }));
    $$('#view .reflsec .ph img').forEach(i => i.onclick = () => lightbox(i.dataset.src, ''));
    $$('#view [data-rdel]').forEach(b => b.onclick = async () => { if (!confirm('이 사진을 지울까요?')) return; try { await api('/api/photos/' + b.dataset.rdel, { method: 'DELETE' }); PHOTOS = PHOTOS.filter(p => String(p.id) !== b.dataset.rdel); appendExtras(r); } catch (e) { toast(e.message); } });
    $$('#view [data-rup]').forEach(inp => inp.onchange = async e => { const f = e.target.files[0]; if (!f) return; const i = inp.dataset.rup; toast('사진을 올리는 중…');
      try { PHOTOS.unshift(await api('/api/photos', { method: 'POST', body: { data: await toDataURL(await shrinkImage(f)), date: todayKST(), cond_id: rcid(r) + i, cond_name: '활동·' + TITLE[r] + '·' + memName(i), caption: TITLE[r] } })); toast('사진을 올렸어요.'); appendExtras(r); } catch (er) { toast(er.message); } });
  }
  if (FLOW.includes(r)) V().insertAdjacentHTML('beforeend', pager(r));
}
let WRAPPED = false;
function wrapViews() { if (WRAPPED) return; WRAPPED = true; Object.keys(VIEWS).forEach(r => { const f = VIEWS[r]; VIEWS[r] = function () { const out = f.apply(this, arguments); appendExtras(r); return out; }; }); }
async function boot() {
  wrapViews();
  const wantSample = new URLSearchParams(location.search).get('sample') === '1' || sessionStorage.getItem('ssak_sample') === '1';
  let real = null, authed = false;
  if (localStorage.getItem('ssak_token')) {
    try { const me = await realApi('/api/me'); authed = me.role === 'student' || me.role === 'teacher'; if (me.role === 'student') { const [report, photos] = await Promise.all([realApi('/api/report'), realApi('/api/photos')]); real = { me, report, photos }; } else if (!wantSample) return location.href = './'; }
    catch (e) { if (!wantSample) { V().innerHTML = `<div class="sec"><p>${esc(e.message)}</p><a class="btn" href="./">처음으로</a></div>`; return; } }
  }
  if (wantSample || !real) {
    if (!wantSample || !authed) { sessionStorage.removeItem('ssak_sample'); return location.href = './'; }
    SAMPLE_MODE = true; sessionStorage.setItem('ssak_sample', '1');
    const s = buildSample(); s.me._real = !!real; ME = s.me; REPORT = s.report; PHOTOS = s.photos;
  } else { ME = real.me; REPORT = real.report; PHOTOS = real.photos; }
  REPORT.data ||= {}; loadDoc(); restoreLocal();
  $('#sampleTg').checked = SAMPLE_MODE; document.body.classList.toggle('sample', SAMPLE_MODE);
  $('#sampleTg').onchange = e => {
    if (e.target.checked) { if (!confirm('샘플 보기를 켤까요?\n완성된 예시 모둠의 활동지를 볼 수 있어요. 샘플에서 고친 내용은 저장되지 않아요.')) return e.target.checked = false; sessionStorage.setItem('ssak_sample', '1'); }
    else { sessionStorage.removeItem('ssak_sample'); if (!real) { location.href = './'; return; } }
    if (new URLSearchParams(location.search).get('sample') === '1') location.href = location.pathname + location.hash; else location.reload();
  };
  $('#menuBtn').onclick = () => toggleMega(); $('#riMenu').onclick = () => toggleMega();
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggleMega(false); });
  window.onhashchange = route; route();
}
const VIEWS = {};
function route_pager() { appendExtras((location.hash || '#home').slice(1).split('?')[0]); }
function route() {
  const r = (location.hash || '#home').slice(1).split('?')[0];
  setTimeout(() => pullFresh(false), 50);
  const fn = VIEWS[r] ? r : 'home';
  toggleMega(false); shell(fn); VIEWS[fn]();
  if (SAMPLE_MODE) V().insertAdjacentHTML('afterbegin', '<div class="sample-bar"><b>샘플 보기</b> · 완성된 예시 모둠(새싹연구소)의 활동지예요. 고쳐 볼 수는 있지만 저장되지 않아요. 위쪽 ‘샘플 보기’ 체크를 풀면 우리 모둠으로 돌아가요.</div>');
  scrollTo(0, 0);
}

/* =====================================================================
   처음 화면
   ===================================================================== */
/* 처음 화면 현황 */
function pageState(r) {
  if (done(r)) return 'done';
  const T = D.team, G = D.design, an = D.an;
  const any = ({
    team: filled(T.no) || T.members.some(m => filled(m.name) || filled(m.sid)),
    design: !!G.exp || filled(G.topic) || filled(G.problem) || trays().some(t => filled(t.cond)) || filled(G.manip) || filled(G.hypoIf),
    journal: Object.keys(DAYS).length > 0, table: dayList().length > 0,
    analysis: ['rate', 'root', 'shoot', 'concl'].some(k => filled(an[k])),
    stats: filled(an.stat) || filled(an.aiUse) || filled(an.aiLink) || (an.aiUsed || []).length > 0,
    grow: filled(D.grow.moved) || PHOTOS.some(isPot),
  })[r];
  return any ? 'doing' : 'todo';
}
function statusHTML() {
  const items = FLOW.filter(r => !['guide', 'theory'].includes(r)), st = items.map(r => [r, pageState(r)]);
  const pct = Math.round(st.reduce((a, [, v]) => a + (v === 'done' ? 1 : v === 'doing' ? .5 : 0), 0) / st.length * 100);
  const ds = dayList(), last = ds[ds.length - 1], lastN = last ? dayNo(last) : 0;
  const miss = last ? Array.from({ length: lastN }, (_, i) => i + 1).filter(n => !ds.some(d => dayNo(d) === n)) : [];
  const lab = { done: '완료', doing: '작성 중', todo: '아직' };
  const lv = last ? (DAYS[last].trays || {}) : {};
  return `<div class="status2">
    <div class="sx"><div class="sx-h"><b>보고서 작성 현황</b><span class="sx-pct">${pct}%</span></div>
      <div class="sx-bar"><i style="width:${pct}%"></i></div>
      <ul class="sx-list">${st.map(([r, v]) => `<li class="${v}"><a href="#${r}"><span class="sx-dot"></span>${esc(TITLE[r])}<span class="sx-tag">${r === 'analysis' && v === 'done' ? '제출함' : lab[v]}</span></a></li>`).join('')}</ul></div>
    <div class="sx"><div class="sx-h"><b>무씨 관찰 현황</b>${last ? `<span class="sx-pct">${lastN}일차</span>` : ''}</div>
      ${last ? `<p class="sx-p"><b>${lastN}일차</b> ${fmtDate(last)}까지 관찰했어요. 기록한 날은 <b>${ds.length}일</b>이에요.${miss.length ? `<br><span class="muted small">기록이 없는 날: ${miss.map(n => n + '일차').join(', ')}</span>` : ''}</p>
        <table class="tbl small sx-t"><tr><th class="l">쟁반</th><th>발아</th><th>뿌리</th><th>줄기</th></tr>${trays().map((t, i) => { const v = lv[t.id] || {}; return `<tr><td class="l"><i class="dot" style="background:${tcol(i)}"></i>${t.id} <span class="muted">${esc(t.cond || '')}</span></td><td>${v.germ != null ? `${v.germ}/${v.seeds ?? t.seeds}` : '–'}</td><td>${v.root != null ? v.root + 'mm' : '–'}</td><td>${v.shoot != null ? v.shoot + 'mm' : '–'}</td></tr>`; }).join('')}</table>
        <div class="muted small">마지막 관찰 날의 값이에요. 사진 ${PHOTOS.filter(p => /^[A-F]$/.test(p.cond_id || '')).length}장${PHOTOS.some(isPot) ? ` · 화분 사진 ${PHOTOS.filter(isPot).length}장` : ''}</div>`
      : `<p class="sx-p muted">아직 관찰 기록이 없어요. ${done('design') ? '<a href="#journal">관찰 일지</a>에서 첫 기록을 남겨 보세요.' : '<a href="#design">탐구 설계</a>를 먼저 마쳐 주세요.'}</p>`}</div></div>`;
}
VIEWS.home = function () {
  const nx = nextTodo(), ds = dayList(), today = todayKST(), cur = curStep(), G = D.design;
  const ex = EXPS.find(e => e[0] === G.exp);
  V().innerHTML = `
  <section class="hero2">
    <div class="eyebrow">SEED to SMART Project · 2026학년도 2학기 싹틔움 프로젝트</div>
    <h1>${esc(ME.group.nickname)}, 무씨가 <b>잘 발아되려면</b><br>어떤 환경이 필요할까요?</h1>
    <div class="meta">${esc(ME.group.className)}${D.team.no ? ` · ${esc(D.team.no)}모둠` : ''}${ex ? ` · 실험${ex[0]} ${esc(ex[1])}` : ''} · 쟁반 ${trays().length}개 · 관찰 ${ds.length}일 · 사진 ${PHOTOS.length}장</div>
    <a class="now-card" href="#${nx}"><span class="lb">지금 할 차례</span><span><b>${esc(TITLE[nx])}</b><div class="muted small">${esc(STEPS[(PAGES.find(p => p[0] === nx) || [, , 1])[2] - 1][1])}</div></span><span class="go">→</span></a>
  </section>
  ${done('design') ? `<a class="today-card" href="#journal?d=${today}"><div><div class="muted small">${fmtDate(today)} · ${dayNo(today)}일차</div><b>${DAYS[today] ? '오늘 관찰 일지 이어 쓰기' : '오늘 관찰 일지 쓰기'}</b></div>
    <div class="tc-trays">${trays().map((t, i) => { const v = (DAYS[today]?.trays || {})[t.id] || {}; return `<span><i style="background:${tcol(i)}"></i>쟁반${t.id} ${v.germ != null ? `${v.germ}/${v.seeds ?? t.seeds}` : '–'}</span>`; }).join('')}</div><span class="go">→</span></a>` : ''}
  ${statusHTML()}
  <div class="steps3">${STEPS.map(([n, t, w]) => { const items = stepItems(n), k = items.filter(r => !['guide', 'theory'].includes(r)), dn = k.filter(done).length;
    return `<div class="step3 ${n === cur ? 'now' : ''} ${stepDone(n) ? 'done' : ''}"><div class="s3h"><span class="s3n">${n}</span><div><div class="muted small">${w}</div><b>${esc(t)}</b></div><span class="s3p">${stepDone(n) ? '완료' : `${dn}/${k.length}`}</span></div>
      <ul>${items.map(r => `<li class="${done(r) && !['guide', 'theory'].includes(r) ? 'ok' : ''} ${r === nx ? 'cur' : ''}"><a href="#${r}">${esc(TITLE[r])}</a></li>`).join('')}</ul></div>`; }).join('')}</div>
  <div class="notice"><b>알림</b> 실명 대신 학번과 이름은 모둠 안에서만 써요. 사진에는 얼굴과 이름표가 나오지 않게 찍어요.</div>`;
};

/* =====================================================================
   01 활동 안내
   ===================================================================== */
VIEWS.guide = function () {
  V().innerHTML = `${head('01', '활동 안내', '싹틔움 프로젝트 「무씨 발아 관찰하기」에서 무엇을 하는지 살펴봐요.')}
  <div class="sec"><table class="kvt">
    <tr><th>주제</th><td>무씨 발아 관찰</td></tr><tr><th>영역</th><td>프로젝트</td></tr>
    <tr><th>성취기준</th><td>[9과02-01] 세포는 생명 활동이 일어나는 기본 단위임을 이해하고, 세포의 구조와 기능의 관계를 추론할 수 있다.<br>[9과02-02] 생물의 유기적 구성 단계를 이해하고, 동물과 식물을 비교하여 분석할 수 있다.</td></tr>
    <tr><th>탐구 질문</th><td><b>무씨가 잘 발아되려면?</b></td></tr>
    <tr><th>학습 목표</th><td>다양한 환경 조건에서 무씨의 발아 및 생장 과정을 관찰하고, 탐구 데이터를 비교·분석하여 발아와 생장에 적합한 환경 조건을 도출할 수 있다.</td></tr>
    <tr><th>준비물</th><td>쟁반, 무씨, 탈지면, 비커, 물, 노트북, 스마트폰, 워크북 등</td></tr></table></div>
  <div class="sec"><h3>지속가능발전목표(SDGs) 연계</h3><div class="sdg">
    <div><span class="sg s2">2</span><b>기아 종식과 지속가능한 농업</b><p>식물의 최적 발아 및 생장 조건을 탐구하여 효율적이고 지속가능한 농업 생산 방법을 모색합니다.</p></div>
    <div><span class="sg s13">13</span><b>기후변화 대응</b><p>온도와 수분 조건에 따른 발아 및 생장 차이를 분석하여 기후변화가 농작물 생산에 미치는 영향을 이해합니다.</p></div>
    <div><span class="sg s15">15</span><b>육상 생태계 보전</b><p>식물의 생장과 환경의 관계를 이해하고 식물의 서식 환경 및 생물다양성 보전의 중요성을 탐색합니다.</p></div></div></div>
  <div class="sec"><h3>진행 과정</h3><div class="muted small" style="margin-bottom:8px">※ 무씨 발아 정도에 따라 활동 기간이 달라질 수 있어요.</div>
    <table class="tbl"><tr><th style="width:60px">구분</th><th>활동 및 내용</th><th>활용 도구</th></tr>
    <tr><td>1</td><td class="l">활동 안내, 모둠 구성, 역할 분배, 실험 설계</td><td>활동지</td></tr>
    <tr><td>2</td><td class="l">무씨 발아 관찰하기 (2주일 정도 예상)</td><td>활동지, 스마트폰, 노트북</td></tr>
    <tr><td>3</td><td class="l">무씨 화분으로 옮기기</td><td>활동지, 스마트폰, 노트북</td></tr>
    <tr><td>4</td><td class="l">집에서 무씨 성장 과정 기록하기</td><td>스마트폰 또는 태블릿</td></tr></table></div>`;
};

/* =====================================================================
   03 팀 구성 및 역할
   ===================================================================== */
VIEWS.team = function () {
  const T = D.team;
  V().innerHTML = `${head('03', '팀 구성 및 역할', '모둠 번호와 모둠원, 역할을 적어요. 무씨 관찰과 무씨 키우기는 모두의 공통 역할이에요.')}
  <div class="sec"><label class="f">모둠 번호</label><div style="max-width:160px">${ip('team.no', '예: 3', 'text')}</div>
    <div class="tbl-wrap" style="margin-top:14px"><table class="tbl form"><tr><th style="width:120px">학번</th><th style="width:150px">이름</th><th>역할</th></tr>
    ${T.members.map((m, i) => `<tr><td>${ip(`team.members.${i}.sid`, '예: 30215')}</td><td>${ip(`team.members.${i}.name`, '이름')}</td><td>${ip(`team.members.${i}.role`, '역할')}</td></tr>`).join('')}</table></div>
    <div class="row" style="margin-top:10px"><button class="btn sm" id="addM">+ 모둠원 추가</button>${T.members.length > 3 ? '<button class="btn sm" id="delM">마지막 모둠원 빼기</button>' : ''}</div>
    <div class="tip">공통 역할: <b>무씨 관찰, 무씨 키우기</b></div></div>`;
  bind();
  $('#addM').onclick = () => { T.members.push({ sid: '', name: '', role: '' }); dirty(); VIEWS.team(); };
  const dm = $('#delM'); if (dm) dm.onclick = () => { T.members.pop(); dirty(); VIEWS.team(); };
};

/* =====================================================================
   04 이론적 배경
   ===================================================================== */
VIEWS.theory = function () {
  V().innerHTML = `${head('04', '이론적 배경', '무씨의 특징과 구조를 알아 두면 관찰한 변화를 설명할 수 있어요.')}
  <div class="sec"><table class="kvt">
    <tr><th>무의 생물학적 특징</th><td>무(<i>Raphanus sativus</i> L.)는 십자화과(배추과)에 속하는 식물로, 씨앗을 통해 번식합니다. 비교적 발아가 빠르고 초기 생장 과정에서 나타나는 변화를 쉽게 관찰할 수 있어 식물의 발아 및 생장 조건을 비교하는 탐구에 적합합니다.</td></tr>
    <tr><th>무씨의 구조</th><td><b>종피</b>: 씨앗의 내부를 보호합니다.<br><b>떡잎</b>: 발아와 초기 생장에 필요한 양분을 저장하고 공급합니다.<br><b>배</b>: 새로운 식물체로 자라는 부분으로 어린뿌리, 어린줄기 등을 포함합니다.</td></tr></table>
    <img class="figure" src="img/seed-diagram.svg?v=5" alt="무씨의 구조와 기능(종피, 떡잎, 어린눈, 어린줄기, 어린뿌리), 종단면과 횡단면, 싹이 트고 자라는 과정, 뿌리와 줄기 길이 재는 곳">
    <details style="margin-top:10px"><summary class="small" style="cursor:pointer;color:var(--pri);font-weight:700">활동지 원래 그림 보기</summary><img class="figure" src="img/seed.jpg" alt="활동지의 무씨 구조 그림"></details></div>
  <div class="sec"><h3>실제 무씨 모습</h3>
    <div class="muted small">위 그림은 구조를 알아보기 쉽게 단순하게 그린 것이에요. 실제 무씨는 아래처럼 생겼어요.</div>
    <figure class="realfig"><img src="https://upload.wikimedia.org/wikipedia/commons/e/ef/Raphanus_sativus_seeds.jpg" alt="무씨 6개를 확대해서 찍은 사진" loading="lazy" onerror="this.closest('figure').style.display='none'">
      <figcaption>무씨 확대 사진. 붉은 갈색이고 겉에 잔그물 무늬가 있어요..<span>사진: Steve Hurst, USDA-NRCS PLANTS Database (퍼블릭 도메인) · <a href="https://commons.wikimedia.org/wiki/File:Raphanus_sativus_seeds.jpg" target="_blank" rel="noopener">위키미디어 공용</a></span></figcaption></figure>
    <img class="figure" src="img/seed-real.svg?v=1" alt="실제 모습에 가깝게 그린 무씨: 겉모습, 씨껍질을 벗겨 꺼낸 배, 종단면, 횡단면" loading="lazy">
    <div class="muted small" style="margin-top:8px">직접 확인해 보세요: 무씨를 물에 하룻밤 불린 뒤 칼로 반을 갈라 돋보기로 보면 접힌 떡잎과 어린뿌리를 볼 수 있어요. 칼을 쓸 때는 선생님과 함께해요.</div></div>
  <div class="sec"><h3>탐구 데이터 계산 방법</h3><div class="formulas">
    <div><b>발아율(%)</b> = 발아한 씨앗 수 ÷ 전체 씨앗 수 × 100</div>
    <div><b>초기 평균 뿌리 길이(mm)</b> = 뿌리 길이의 합 ÷ 측정한 개체 수<div class="muted small">뿌리와 줄기가 만나는 곳부터 뿌리 끝까지 재요. 줄기가 나오기 전에는 씨앗이 붙은 곳부터 재요. 뿌리가 솜에 파고들기 전, 정한 날(기본 3일차)까지만 재고 그날 값으로 비교해요. 뿌리 끝이 안 보이는 씨앗은 칸을 비워 두면 평균에서 빠져요.</div></div>
    <div><b>평균 줄기 길이(mm)</b> = 줄기 길이의 합 ÷ 측정한 개체 수<div class="muted small">뿌리와 줄기가 만나는 곳부터 떡잎이 붙은 곳까지(배축) 재요. 뿌리와 줄기의 경계는 굵기나 색이 달라지는 곳이에요.</div></div></div>
    <div class="tip">쟁반마다 씨앗 20개에 A-1부터 A-20까지 번호를 붙이고, 매일 같은 씨앗을 같은 번호로 재요. 관찰 일지에 씨앗별로 발아와 길이를 적으면 발아율과 평균 길이가 자동으로 계산돼요. 아직 싹이 나지 않은 씨앗은 비워 둬요.</div></div>`;
};

/* =====================================================================
   06 탐구 설계
   ===================================================================== */
VIEWS.design = function () {
  const G = D.design, ex = EXPS.find(e => e[0] === G.exp);
  V().innerHTML = `${head('06', '탐구 설계', '실험을 고르고, 쟁반마다 조건을 정하고, 변인과 가설을 세워요.')}
  <div class="sec"><table class="kvt"><tr><th>탐구 질문</th><td><b>환경 조건에 따라 무씨의 발아와 생장은 어떻게 달라질까?</b></td></tr></table></div>

  <div class="sec"><h3>실험 선택</h3><div class="muted small">우리 모둠이 바꿀 조건(조작 변인)을 하나 골라요.</div>
    <div class="exps">${EXPS.map(([n, t, h]) => `<label class="exp ${G.exp === n ? 'on' : ''}"><input type="radio" name="exp" value="${n}" data-k="design.exp" data-num ${G.exp === n ? 'checked' : ''}><span class="en">실험${n}</span><b>${esc(t)}</b><small class="exh">${esc(h)}</small></label>`).join('')}</div></div>

  <div class="sec"><h3>쟁반 설정</h3><div class="muted small">쟁반마다 실험 조건과 씨앗 수를 정해요. ${ex ? '실험 조건 예시: ' + esc(ex[2]) + ' — 구체적인 값(양, 온도, pH 등)은 모둠이 정해 쟁반 조건에 적어요.' : ''}</div>
    <div class="trays">${trays().map((t, i) => `<div class="tray"><div class="tray-h"><i style="background:${tcol(i)}"></i><b>쟁반${t.id}</b></div>
      <label class="f">실험 조건</label>${ip(`design.trays.${i}.cond`, i === 0 ? '예: 물 10mL' : '예: 물 30mL')}
      <label class="f">씨앗 수(개)</label>${ip(`design.trays.${i}.seeds`, '20', 'number', 'min="1" max="200"')}</div>`).join('')}
      ${trays().length < TRAY_IDS.length ? `<button class="tray add" id="addTray"><span>＋</span>쟁반${TRAY_IDS[trays().length]} 추가</button>` : ''}</div>
    ${trays().length > 2 ? `<button class="btn sm" id="delTray" style="margin-top:10px">쟁반${trays()[trays().length - 1].id} 빼기</button>` : ''}
    <label class="f" style="margin-top:14px">관찰 시작일 (씨앗을 놓은 날 = 1일차)</label><div style="max-width:200px">${ip('design.start', '', 'date')}</div></div>

  <div class="sec"><h3>주제와 문제 인식</h3>
    <label class="f">주제</label>${ip('design.topic', '예: 물의 양에 따른 무씨의 발아와 뿌리 생장 비교')}
    <label class="f">문제 인식</label>${tx('design.problem', '예: 화분에 물을 너무 많이 줬더니 싹이 나지 않았다. 물의 양이 발아에 영향을 줄까?', 3)}</div>

  <div class="sec"><h3>준비물</h3><div class="chips-edit" id="mats">${G.materials.map((m, i) => `<span class="chip-e">${esc(m)}<button data-delmat="${i}" aria-label="빼기">×</button></span>`).join('')}</div>
    <div class="row" style="margin-top:8px"><input class="in" id="matIn" placeholder="모둠별 재료 추가 (예: 상자, 셀로판지, 식초)" style="flex:1"><button class="btn" id="matAdd">추가</button></div></div>

  <div class="sec"><h3>변인</h3><div class="vars3">
    <div><div class="vh">① 통제 변인<small>실험 시 일정하게 유지하는 요인 (여러 가지)</small></div>
      ${G.ctrl.map((c, i) => ip(`design.ctrl.${i}`, ['예: 씨앗 수', '예: 쟁반 크기', '예: 놓아두는 장소', '예: 관찰 시각'][i] || '')).join('')}
      <button class="btn sm" id="addCtrl">+ 추가</button></div>
    <div><div class="vh">② 조작 변인<small>실험 시 변화시키는 요인 (1가지)</small></div>${ip('design.manip', ex ? ex[1] : '예: 물의 양')}</div>
    <div><div class="vh">③ 종속 변인<small>실험 결과, 측정한 값 (1가지)</small></div>${ip('design.dep', '예: 발아율')}</div></div></div>

  <div class="sec"><h3>④ 가설 설정</h3><div class="muted small">(조작 변인)이면, (종속 변인)일 것이다.</div>
    <div class="hypo">${ip('design.hypoIf', '예: 물의 양이 너무 많으면')}<span>이면,</span>${ip('design.hypoThen', '예: 발아율이 낮을')}<span>것이다.</span></div></div>

  <div class="sec"><h3>⑤ 설계한 실험 의도</h3>${tx('design.intent', '이 실험으로 무엇을 알아보려고 하는지, 왜 이렇게 설계했는지 적어요.', 3)}</div>

  <div class="sec"><h3>실험 과정</h3><ol class="steps-in">${G.steps.map((s, i) => `<li>${ip(`design.steps.${i}`, ['예: 쟁반 A·B에 탈지면을 깔고 물을 적신다.', '예: 무씨를 쟁반마다 20개씩 핀셋으로 간격을 두고 놓는다.', '예: 쟁반마다 정한 조건에 맞게 둔다.', '예: 매일 같은 시각에 발아 수와 뿌리 길이를 잰다.', '예: 사진을 찍고 관찰 일지에 기록한다.'][i] || '')}</li>`).join('')}</ol>
    <button class="btn sm" id="addStep">+ 과정 추가</button></div>

  <div class="sec"><h3>관찰 및 측정 시 유의 사항</h3><ul class="cauls">${CAUTIONS.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>
  <div class="sec"><h3>실험 안전</h3><ol class="safe">${SAFETY.map(c => `<li>${esc(c)}</li>`).join('')}</ol></div>`;
  bind(V(), el => { if (el.name === 'exp') { $$('.exp').forEach(l => l.classList.toggle('on', l.querySelector('input').checked)); const e = EXPS.find(x => x[0] === G.exp); if (e && !filled(G.manip)) { G.manip = e[1]; const m = $('[data-k="design.manip"]'); if (m) m.value = e[1]; } } });
  const at = $('#addTray'); if (at) at.onclick = () => { G.trays.push({ id: TRAY_IDS[G.trays.length], cond: '', seeds: 20 }); dirty(); VIEWS.design(); };
  const dt = $('#delTray'); if (dt) dt.onclick = () => {
    const t = trays()[trays().length - 1], used = Object.values(DAYS).some(d => d.trays && d.trays[t.id] && Object.values(d.trays[t.id]).some(filled));
    if (used && !confirm(`쟁반${t.id}에 관찰 기록이 있어요. 쟁반${t.id}를 빼면 기록표와 그래프에서 안 보여요. 뺄까요?`)) return;
    G.trays.pop(); dirty(); VIEWS.design();
  };
  $('#addCtrl').onclick = () => { G.ctrl.push(''); dirty(); VIEWS.design(); };
  $('#addStep').onclick = () => { G.steps.push(''); dirty(); VIEWS.design(); };
  const addMat = () => { const v = $('#matIn').value.trim(); if (!v) return; G.materials.push(v); dirty(); VIEWS.design(); };
  $('#matAdd').onclick = addMat; $('#matIn').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) addMat(); };
  $$('[data-delmat]').forEach(b => b.onclick = () => { G.materials.splice(+b.dataset.delmat, 1); dirty(); VIEWS.design(); });
};

/* =====================================================================
   06 관찰 일지
   ===================================================================== */
VIEWS.journal = function () {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const ds = dayList();
  const date = q.get('d') || (SAMPLE_MODE && ds.length ? ds[ds.length - 1] : todayKST());
  const J = DAYS[date] || { time: '', observer: '', trays: {}, note: '' };
  J.trays ||= {};
  const prevDay = ds.filter(d => d < date).pop();
  ROOTON = dayNo(date) <= rootDayMax();
  const get = (id, k) => (J.trays[id] || {})[k];
  const names = D.team.members.map(m => m.name).filter(filled);
  if (!trays().some(t => t.id === STRAY)) STRAY = (trays()[0] || {}).id || 'A';
  V().innerHTML = `${head('06', '관찰 일지', '날짜를 고르고 쟁반마다 관찰한 것을 적어요. 적는 즉시 자동 저장돼요.', `<a class="btn round" href="#table">누적 기록표 보기</a>`)}
  ${!done('design') ? '<div class="tip warn">먼저 <a href="#design">탐구 설계</a>에서 쟁반마다 실험 조건을 정해 두면 여기에 함께 보여요.</div>' : ''}
  <div class="sec daybar"><div class="row">
    <label class="f" style="margin:0">관찰 날짜</label><input class="in" type="date" id="jDate" value="${date}" style="max-width:180px">
    <span class="tag ok">${dayNo(date)}일차</span><span class="muted">${wday(date)}요일</span>
    <span style="flex:1"></span><a class="btn sm" href="#journal?d=${shiftDate(date, -1)}">← 전날</a><a class="btn sm" href="#journal?d=${todayKST()}">오늘</a><a class="btn sm" href="#journal?d=${shiftDate(date, 1)}">다음날 →</a></div>
    <div class="daychips">${ds.map(d => `<a href="#journal?d=${d}" class="${d === date ? 'on' : ''}">${dayNo(d)}일차</a>`).join('')}${!ds.includes(date) ? `<a class="on" href="#journal?d=${date}">${dayNo(date)}일차 (새 기록)</a>` : ''}
      <a class="addday" href="#journal?d=${dateOfDay(Math.max(dayNo(date), ds.length ? dayNo(ds[ds.length - 1]) : 0) + 1)}">＋ ${Math.max(dayNo(date), ds.length ? dayNo(ds[ds.length - 1]) : 0) + 1}일차 추가</a>
      <span class="gotoday"><input class="in" type="number" min="1" max="60" id="goDayN" placeholder="일차"><button class="btn sm" id="goDay">이동</button></span></div>
    <div class="grid2" style="margin-top:12px"><div><label class="f">관찰 시각</label><input class="in" type="time" data-j="time" value="${esc(J.time || '')}"></div>
    <div><label class="f">관찰자</label><input class="in" data-j="observer" list="obsList" value="${esc(J.observer || '')}" placeholder="이름"><datalist id="obsList">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist></div></div></div>

  <div class="sec"><h3>환경</h3><div class="tbl-wrap"><table class="tbl jt">
    <tr><th class="l">실험 구분</th>${trays().map((t, i) => `<th><i class="dot" style="background:${tcol(i)}"></i>쟁반${t.id}</th>`).join('')}</tr>
    <tr><th class="l">실험 조건</th>${trays().map(t => `<td class="tcd">${esc(trayCond(t))}</td>`).join('')}</tr>
    ${NUMS.map(([k, label, step]) => `<tr><th class="l">${label}</th>${trays().map(t => `<td><input class="in num" type="number" inputmode="decimal" step="${step}" min="0" data-t="${t.id}" data-f="${k}" value="${get(t.id, k) ?? ''}"></td>`).join('')}</tr>`).join('')}
    <tr class="auto"><th class="l">전체 씨앗 수(개)</th>${trays().map(t => `<td>${seedN(t)}</td>`).join('')}</tr>
    <tr class="auto"><th class="l">누적 발아 씨앗 수(개) <small>자동</small></th>${trays().map(t => `<td><b data-sum="germ" data-id="${t.id}"></b></td>`).join('')}</tr>
    <tr class="auto"><th class="l">발아율(%) <small>자동</small></th>${trays().map(t => `<td><b data-sum="rate" data-id="${t.id}"></b></td>`).join('')}</tr>
    <tr class="auto"><th class="l">초기 평균 뿌리 길이(mm) <small>자동</small></th>${trays().map(t => `<td><b data-sum="root" data-id="${t.id}"></b></td>`).join('')}</tr>
    <tr class="auto"><th class="l">평균 줄기 길이(mm) <small>자동</small></th>${trays().map(t => `<td><b data-sum="shoot" data-id="${t.id}"></b></td>`).join('')}</tr>
  </table></div></div>

  <div class="sec"><h3>씨앗별 측정</h3>
    <div class="muted small">쟁반에 씨앗을 4줄 × 5칸으로 놓고, 왼쪽 위부터 <b>A-1, A-2 …</b> 순서로 번호를 정해요. 아래 칸도 쟁반과 같은 순서예요.</div>
    <div class="row" style="margin-top:12px"><div class="ctog" id="smode"><button data-m="one" class="${SMODE === 'one' ? 'on' : ''}">한 쟁반씩</button><button data-m="cmp" class="${SMODE === 'cmp' ? 'on' : ''}">쟁반 나란히 비교</button></div></div>
    <div class="seedtabs">${trays().map((t, i) => `<button class="seedtab ${(SMODE === 'one' ? t.id === STRAY : CMP.has(t.id)) ? 'on' : ''}" data-st="${t.id}"><i class="dot" style="background:${tcol(i)}"></i><b>쟁반${t.id}</b><span data-sum="chip" data-id="${t.id}"></span></button>`).join('')}</div>
    <div class="row" style="margin:10px 0"><span class="muted small">${SMODE === 'one' ? esc(trayCond(trays().find(t => t.id === STRAY) || {})) : '비교할 쟁반을 위에서 눌러 켜고 끌 수 있어요.'}</span><span style="flex:1"></span>
      ${prevDay && SMODE === 'one' ? `<button class="btn sm" id="copyPrev">전날 발아 표시 가져오기</button>` : ''}</div>
    <div class="rootbar ${ROOTON ? '' : 'off'}">${ROOTON
      ? `<b>뿌리 길이는 <input class="in" type="number" min="1" max="30" id="rootDayIn" value="${rootDayMax()}">일차까지 재요.</b> 뿌리 끝이 솜 속으로 들어가 잴 수 없는 씨앗은 칸을 비워 두세요. 발아했는데 비어 있으면 앱이 ‘못 잼’으로 세요.`
      : `<b>오늘은 ${dayNo(date)}일차예요. 뿌리 길이는 <input class="in" type="number" min="1" max="30" id="rootDayIn" value="${rootDayMax()}">일차까지만 재고, 지금은 줄기만 재요.</b> 뿌리가 솜에 파고들면 정확히 재기 어렵기 때문이에요.`}</div>
    <div class="${SMODE === 'one' ? 'seedgrid' : ''}" id="seedGrid">${SMODE === 'one' ? seedCells(J, STRAY) : seedCompare(J)}</div>
    <div class="tip">발아 기준: 어린뿌리가 <b>2mm 이상</b> 나온 씨앗에 ‘발아’를 표시해요. 한 번 발아한 씨앗은 다음 날에도 발아로 남아요. <b>뿌리</b>는 씨앗이 붙은 곳부터 뿌리 끝까지, <b>줄기</b>는 뿌리와 줄기가 만나는 곳부터 떡잎이 붙은 곳까지 mm로 재요. 아직 없으면 비워 둬요. 평균은 발아한 씨앗만으로 자동 계산돼요.</div>
    <div id="jWarn"></div></div>

  <div class="sec"><h3>관찰 내용</h3><div class="tbl-wrap"><table class="tbl jt">
    <tr><th class="l"></th>${trays().map((t, i) => `<th><i class="dot" style="background:${tcol(i)}"></i>쟁반${t.id}</th>`).join('')}</tr>
    ${OBS.map(([k, label]) => `<tr><th class="l">${label}</th>${trays().map(t => `<td><textarea class="in" rows="3" data-t="${t.id}" data-f="${k}" placeholder="아직 없으면 ‘미발생’">${esc(get(t.id, k) || '')}</textarea></td>`).join('')}</tr>`).join('')}
  </table></div></div>

  <div class="sec"><h3>사진</h3><div class="muted small">같은 방향과 거리에서, 눈금자와 함께 찍어요. 얼굴이 나오지 않게 해요.</div>
    <div class="phgrid">${trays().map((t, i) => { const ps = PHOTOS.filter(p => p.date === date && p.cond_id === t.id);
      return `<div class="phcol"><div class="phh"><i class="dot" style="background:${tcol(i)}"></i>쟁반${t.id}</div>
        <div class="phs">${ps.map(p => `<div class="ph"><img src="${esc(p.url)}" alt="" data-src="${esc(p.url)}"><button class="phdel" data-del="${p.id}" aria-label="삭제">×</button></div>`).join('')}</div>
        <label class="btn sm upl">사진 올리기<input type="file" accept="image/*" data-up="${t.id}" hidden></label></div>`; }).join('')}</div></div>

  <div class="sec"><h3>탐구 노트</h3><div class="muted small">관찰 결과 비교 및 해석 · 새롭게 찾아본 내용 · 모둠 논의 및 피드백 · 추가 탐구 질문 · 실험 설계 수정 등</div>
    <textarea class="in" rows="5" data-j="note" placeholder="예: 쟁반A는 뿌리가 길게 자랐지만 쟁반B는 씨앗이 물에 잠겨 발아가 늦었다. 산소가 부족했기 때문일까? 내일은 물을 조금 줄여 보기로 했다.">${esc(J.note || '')}</textarea></div>`;
  const save = () => { DAYS[date] = J; dirty(); };
  $$('[data-j]').forEach(el => el.addEventListener('input', () => { J[el.dataset.j] = el.value; save(); }));
  $$('[data-t]').forEach(el => el.addEventListener('input', () => {
    const t = el.dataset.t, f = el.dataset.f; J.trays[t] ||= {};
    J.trays[t][f] = el.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value;
    save();
  }));
  function warn() {
    const w = [];
    trays().forEach(t => { const v = J.trays[t.id] || {}, pv = prevDay && (DAYS[prevDay].trays || {})[t.id];
      if (v.root != null && pv && pv.root != null && v.root < pv.root * 0.6) w.push(`쟁반${t.id}: 초기 평균 뿌리 길이가 전날(${pv.root}mm)보다 많이 줄었어요. 단위(mm)를 확인해요.`);
      if (v.shoot != null && pv && pv.shoot != null && v.shoot < pv.shoot * 0.6) w.push(`쟁반${t.id}: 평균 줄기 길이가 전날(${pv.shoot}mm)보다 많이 줄었어요. 단위(mm)를 확인해요.`); });
    $('#jWarn').innerHTML = w.length ? `<div class="tip warn">${w.map(esc).join('<br>')}</div>` : '';
  }
  // 씨앗별: 전날 발아 표시 이어받기(아직 손대지 않은 날만)
  trays().forEach(t => { const v = J.trays[t.id] ||= {}; if (!v.g) { const pv = prevDay && (DAYS[prevDay].trays || {})[t.id]; v.g = seedArr(pv?.g, seedN(t)).map(x => x ? 1 : 0); if (!pv?.g && v.germ) v.g = v.g.map((_, i) => i < v.germ ? 1 : 0); } recalcTray(v, t); });
  const paint = () => trays().forEach(t => { const v = J.trays[t.id], n = seedN(t);
    $$(`[data-id="${t.id}"]`).forEach(el => { const k = el.dataset.sum; el.textContent = k === 'germ' ? `${v.germ}` : k === 'rate' ? fx(rateOf(v), 1) : k === 'root' ? (!ROOTON ? '측정 끝' : (v.root == null ? '–' : fx(v.root, 1)) + (v.rootNM > 0 && v.rootMN ? ` (${v.rootGN}개 중 ${v.rootMN}개 잼)` : '')) : k === 'shoot' ? (v.shoot == null ? '–' : fx(v.shoot, 1)) : `${v.germ}/${n} · 뿌리 ${!ROOTON ? '끝' : v.root == null ? '–' : fx(v.root, 1)} · 줄기 ${v.shoot == null ? '–' : fx(v.shoot, 1)}`; }); });
  paint(); warn();
  const mark = (cb, on) => { const c = cb.closest('.sd'); if (c) return c.classList.toggle('on', on); const tr = cb.closest('tr'), t = cb.dataset.tray;
    $$(`[data-tray="${t}"]`, tr).forEach(x => x.closest('td').classList.toggle('on', on)); };
  let bindSeeds = () => {
    $$('#seedGrid [data-sg]').forEach(cb => cb.onchange = () => { const t = cb.dataset.tray, v = J.trays[t], i = +cb.dataset.sg; v.g[i] = cb.checked ? 1 : 0; mark(cb, cb.checked); recalcTray(v, trays().find(x => x.id === t)); paint(); save(); });
    $$('#seedGrid [data-sl]').forEach(el => el.addEventListener('input', () => {
      const t = el.dataset.tray, v = J.trays[t], i = +el.dataset.i, arr = el.dataset.sl, n = seedN(trays().find(x => x.id === t));
      v[arr] = seedArr(v[arr], n); v[arr][i] = el.value === '' ? null : Number(el.value);
      if (el.value !== '' && !v.g[i]) { v.g[i] = 1; const cb = $(`#seedGrid [data-tray="${t}"][data-sg="${i}"]`); if (cb) { cb.checked = true; mark(cb, true); } }
      recalcTray(v, trays().find(x => x.id === t)); paint(); warn(); save(); }));
  };
  const regrid = () => { $('#seedGrid').innerHTML = SMODE === 'one' ? seedCells(J, STRAY) : seedCompare(J); bindSeeds(); paint(); };
  const bindNM = () => $$('#seedGrid [data-nm]').forEach(b => b.onclick = () => {
    const t = b.dataset.tray, v = J.trays[t], i = +b.dataset.i, tr = trays().find(x => x.id === t);
    v.roots = seedArr(v.roots, seedN(tr)); v.roots[i] = v.roots[i] === 'x' ? null : 'x'; if (v.roots[i] === 'x') v.g[i] = 1;
    recalcTray(v, tr); regrid(); save(); });
  const bindSeeds0 = bindSeeds; bindSeeds = () => { bindSeeds0(); bindNM(); };
  bindSeeds();
  const rdi = $('#rootDayIn'); if (rdi) rdi.onchange = () => { const n = Math.max(1, Math.min(30, Math.round(+rdi.value || 3))); D.design.rootDay = n; dirty(); const y = scrollY; route(); scrollTo(0, y); toast(`뿌리 길이는 ${n}일차까지 재요.`); };
  $$('[data-st]').forEach(b => b.onclick = () => {
    if (SMODE === 'one') { STRAY = b.dataset.st; $$('.seedtab').forEach(x => x.classList.toggle('on', x === b)); $('#seedGrid').innerHTML = seedCells(J, STRAY); }
    else { const id = b.dataset.st; CMP.has(id) ? CMP.delete(id) : CMP.add(id); b.classList.toggle('on', CMP.has(id)); $('#seedGrid').innerHTML = seedCompare(J); }
    bindSeeds(); paint(); });
  $$('#smode button').forEach(b => b.onclick = () => { SMODE = b.dataset.m; const y = scrollY; route(); scrollTo(0, y); });
  const cp = $('#copyPrev'); if (cp) cp.onclick = () => { const t = trays().find(x => x.id === STRAY), pv = (DAYS[prevDay].trays || {})[t.id]; if (!pv) return toast('전날 기록이 없어요.');
    const v = J.trays[t.id], pg = pv.g || seedArr([], seedN(t)).map((_, i) => i < (pv.germ || 0) ? 1 : 0); v.g = seedArr(v.g, seedN(t)).map((x, i) => (x || pg[i]) ? 1 : 0);
    recalcTray(v, t); $('#seedGrid').innerHTML = seedCells(J, STRAY); bindSeeds(); paint(); save(); toast('전날 발아한 씨앗을 표시했어요.'); };
  $('#jDate').onchange = e => { if (e.target.value) location.hash = 'journal?d=' + e.target.value; };
  const goD = () => { const n = +$('#goDayN').value; if (n >= 1 && n <= 60) location.hash = 'journal?d=' + dateOfDay(n); else toast('1부터 60 사이의 일차를 적어 주세요.'); };
  $('#goDay').onclick = goD; $('#goDayN').onkeydown = e => { if (e.key === 'Enter') goD(); };
  $$('.ph img').forEach(i => i.onclick = () => lightbox(i.dataset.src, ''));
  $$('[data-del]').forEach(b => b.onclick = async () => {
    if (!confirm('이 사진을 지울까요?')) return;
    try { await api('/api/photos/' + b.dataset.del, { method: 'DELETE' }); PHOTOS = PHOTOS.filter(p => String(p.id) !== b.dataset.del); VIEWS.journal(); } catch (e) { toast(e.message); }
  });
  $$('[data-up]').forEach(inp => inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return; const t = inp.dataset.up; toast('사진을 올리는 중…');
    try { const p = await api('/api/photos', { method: 'POST', body: { data: await toDataURL(await shrinkImage(f)), date, cond_id: t, cond_name: '쟁반' + t, caption: `${dayNo(date)}일차 쟁반${t}` } });
      PHOTOS.unshift(p); toast('사진을 올렸어요.'); VIEWS.journal(); }
    catch (e) { toast(e.message); }
  });
};
let STRAY = 'A', SMODE = 'one', CMP = new Set(['A', 'B', 'C', 'D', 'E', 'F']);
let ROOTON = true;
const rootDayMax = () => Math.max(1, Math.min(30, +D.design.rootDay || 3));
const isNum = x => x != null && x !== '' && isFinite(x);
function rootIn(id, i, val) {
  if (!ROOTON) return `<input class="in" disabled placeholder="끝" aria-label="${id}-${i + 1} 뿌리 측정 끝">`;
  return `<input class="in" type="number" inputmode="decimal" step="0.1" min="0" data-tray="${id}" data-sl="roots" data-i="${i}" value="${isNum(val) ? val : ''}" placeholder="${ROOTON ? '' : '끝'}">`;
}
const seedN = t => Math.max(1, Math.min(40, +(t && t.seeds) || 20));
const seedArr = (a, n) => Array.from({ length: n }, (_, i) => (a || [])[i] ?? null);
function recalcTray(v, t) {
  const n = seedN(t); v.g = seedArr(v.g, n).map(x => x ? 1 : 0); v.seeds = n; v.germ = v.g.reduce((a, b) => a + b, 0);
  ['roots', 'shoots'].forEach(k => { if (v[k]) v[k] = seedArr(v[k], n); });
  const avg = k => { const a = (v[k] || []).filter((x, i) => x != null && x !== '' && isFinite(x) && v.g[i]).map(Number); return a.length ? Math.round(ST.mean(a) * 10) / 10 : null; };
  v.root = avg('roots'); v.shoot = avg('shoots'); v.rootGN = (v.g || []).filter(Boolean).length; v.rootMN = (v.roots || []).filter((x, i) => (v.g || [])[i] && isNum(x)).length; v.rootNM = v.rootGN - v.rootMN;
}
function seedCells(J, id) {
  const t = trays().find(x => x.id === id); if (!t) return '';
  const v = J.trays[id] || {}, n = seedN(t), g = seedArr(v.g, n), r = seedArr(v.roots, n), sh = seedArr(v.shoots, n);
  return Array.from({ length: n }, (_, i) => `<div class="sd ${g[i] ? 'on' : ''}"><div class="sd-h"><b>${id}-${i + 1}</b><label><input type="checkbox" data-tray="${id}" data-sg="${i}" ${g[i] ? 'checked' : ''}> 발아</label></div>
    <div class="sd-in"><label>뿌리${rootIn(id, i, r[i])}</label><label>줄기<input class="in" type="number" inputmode="decimal" step="0.1" min="0" data-tray="${id}" data-sl="shoots" data-i="${i}" value="${sh[i] ?? ''}"></label></div></div>`).join('');
}
// 쟁반 나란히 비교 (번호별 표)
function seedCompare(J) {
  const T = trays().filter(t => CMP.has(t.id)); if (!T.length) return '<p class="muted">비교할 쟁반을 골라 주세요.</p>';
  const n = Math.max(...T.map(seedN)), V2 = id => J.trays[id] || {};
  const cell = (t, i) => { const v = V2(t.id); if (i >= seedN(t)) return `<td colspan="3" class="muted">–</td>`; const g = (v.g || [])[i], r = (v.roots || [])[i], sh = (v.shoots || [])[i];
    return `<td class="cg ${g ? 'on' : ''}"><input type="checkbox" data-tray="${t.id}" data-sg="${i}" ${g ? 'checked' : ''} aria-label="${t.id}-${i + 1} 발아"></td>
      <td class="${g ? 'on' : ''}">${rootIn(t.id, i, r)}</td>
      <td class="${g ? 'on' : ''} sep"><input class="in" type="number" inputmode="decimal" step="0.1" min="0" data-tray="${t.id}" data-sl="shoots" data-i="${i}" value="${sh ?? ''}"></td>`; };
  return `<div class="tbl-wrap"><table class="tbl cmpt"><tr><th rowspan="2">번호</th>${T.map(t => `<th colspan="3" class="sep"><i class="dot" style="background:${tcol(trays().indexOf(t))}"></i>쟁반${t.id} <small class="muted">${esc(t.cond || '')}</small></th>`).join('')}</tr>
    <tr>${T.map(() => '<th>발아</th><th>뿌리</th><th class="sep">줄기</th>').join('')}</tr>
    ${Array.from({ length: n }, (_, i) => `<tr><th>${i + 1}</th>${T.map(t => cell(t, i)).join('')}</tr>`).join('')}
    <tr class="auto"><th>합계·평균</th>${T.map(t => `<td><b data-sum="germ" data-id="${t.id}"></b>/${seedN(t)}</td><td><b data-sum="root" data-id="${t.id}"></b></td><td class="sep"><b data-sum="shoot" data-id="${t.id}"></b></td>`).join('')}</tr>
  </table></div><div class="muted small" style="margin-top:6px">같은 번호끼리 한 줄에 놓여요. 칸에 바로 적어도 저장돼요. 단위는 mm예요.</div>`;
}
function rootAvgTxt(rs, root) { const ok = (rs || []).filter(v => v != null && v !== '' && isFinite(v)); return ok.length ? `평균 ${fx(ST.mean(ok.map(Number)), 1)}mm (${ok.length}개)` : (root != null ? `평균 ${fx(root, 1)}mm` : '평균 –'); }
function dateOfDay(n) { return shiftDate(startDate(), n - 1); }
function shiftDate(d, n) { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }

/* =====================================================================
   07 누적 관찰 기록표
   ===================================================================== */
let CKIND = 'line';
VIEWS.table = function () {
  const ds = dayList(), byNo = {}; ds.forEach(d => { byNo[dayNo(d)] = d; });
  const maxN = Math.max(20, ...ds.map(dayNo));
  const cols = [['germ', '누적 발아 개수(개)'], ['rate', '발아율(%)'], ['root', '초기 평균 뿌리 길이(mm)'], ['shoot', '평균 줄기 길이(mm)']];
  const val = (d, id, k) => { const v = (DAYS[d]?.trays || {})[id]; if (!v) return null; return k === 'rate' ? rateOf({ germ: v.germ, seeds: v.seeds ?? trays().find(t => t.id === id)?.seeds }) : v[k]; };
  const xs = ds.map(d => dayNo(d) + '일'), ser = k => trays().map((t, i) => ({ name: '쟁반' + t.id, color: tcol(i), ys: ds.map(d => val(d, t.id, k)) }));
  V().innerHTML = `${head('07', '누적 관찰 기록표', '관찰 일지에 적은 값이 자동으로 모여요. 고치려면 그날 관찰 일지를 열어요.', '<button class="btn round" id="csv">쟁반별 CSV</button><button class="btn round" id="csvSeed">씨앗별 CSV</button>')}
  <div class="sec"><table class="kvt"><tr><th>모둠</th><td>${esc(D.team.no || '(  )')} 모둠 · ${esc(ME.group.nickname)}</td></tr><tr><th>탐구 주제</th><td>${esc(D.design.topic || '–')}</td></tr>
    <tr><th>쟁반 조건</th><td>${trays().map((t, i) => `<span class="tcond"><i class="dot" style="background:${tcol(i)}"></i>쟁반${t.id}: ${esc(trayCond(t))}</span>`).join('')}</td></tr></table></div>
  <div class="sec"><div class="tbl-wrap"><table class="tbl cum">
    <tr><th rowspan="2">구분</th>${cols.map(c => `<th colspan="${trays().length}">${c[1]}</th>`).join('')}</tr>
    <tr>${cols.map(() => trays().map(t => `<th class="sub">쟁반${t.id}</th>`).join('')).join('')}</tr>
    ${Array.from({ length: maxN }, (_, k) => { const n = k + 1, d = byNo[n];
      return `<tr class="${d ? 'has' : ''}"><th>${d ? `<a href="#journal?d=${d}">${n}일차</a>` : `${n}일차`}</th>${cols.map(([c]) => trays().map(t => { const v = d ? val(d, t.id, c) : null; return `<td>${v == null ? '' : fx(v, c === 'germ' ? 0 : 1)}</td>`; }).join('')).join('')}</tr>`; }).join('')}
  </table></div></div>
  <div class="sec"><div class="row"><h3 style="margin:0">그래프</h3><span class="muted small" style="margin-left:8px">가로축은 관찰 일차예요.</span><span style="flex:1"></span>
    <div class="ctog" id="ckind"><button data-k="line" class="${CKIND === 'line' ? 'on' : ''}">꺾은선</button><button data-k="bar" class="${CKIND === 'bar' ? 'on' : ''}">막대</button></div></div>
    <div style="margin-top:8px">${trays().map((t, i) => `<span class="tcond"><i class="dot" style="background:${tcol(i)}"></i>쟁반${t.id}: ${esc(trayCond(t))}</span>`).join('')}</div></div>
  ${[['root', '초기 평균 뿌리 길이 (cm)', 'cm', 0.1, v => v == null ? null : v / 10, '가는 눈금 한 칸이 0.1cm(1mm)예요.'], ['shoot', '평균 줄기 길이 (cm)', 'cm', 0.1, v => v == null ? null : v / 10, '가는 눈금 한 칸이 0.1cm(1mm)예요.'], ['germ', '누적 발아 개수', '개', 0, v => v, ''], ['rate', '발아율', '%', 0, v => v, '']].map(([k, title, unit, fine, f, note]) =>
    `<div class="sec"><h3>${title}${note ? ` <small class="muted">${note}</small>` : ''}</h3><div class="chart-big">${(CKIND === 'bar' ? groupBarChart : lineChart)({ xs, series: ser(k).map(x => ({ ...x, ys: x.ys.map(f) })), yLabel: unit, fine, height: 380 })}</div></div>`).join('')}`;
  $$('#ckind button').forEach(b => b.onclick = () => { CKIND = b.dataset.k; const y = scrollY; route(); scrollTo(0, y); });
  $('#csvSeed').onclick = () => {
    const rows = [['일차', '날짜', '쟁반', '조건', '씨앗', '발아(1=발아)', '뿌리(mm)', '줄기(mm)']];
    ds.forEach(d => trays().forEach(t => { const v = (DAYS[d].trays || {})[t.id] || {}, n = seedN(t);
      for (let i = 0; i < n; i++) rows.push([dayNo(d), d, t.id, `"${(t.cond || '').replace(/"/g, '""')}"`, `${t.id}-${i + 1}`, (v.g || [])[i] ? 1 : 0, (v.roots || [])[i] === 'x' ? '못잼' : (v.roots || [])[i] ?? '', (v.shoots || [])[i] ?? '']); }));
    const blob = new Blob(['\ufeff' + rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `무씨발아_씨앗별_${ME.group.nickname}.csv`; a.click();
  };
  $('#csv').onclick = () => {
    const rows = [['일차', '날짜', ...cols.flatMap(c => trays().map(t => `${c[1]} 쟁반${t.id}`))]];
    ds.forEach(d => rows.push([dayNo(d), d, ...cols.flatMap(([c]) => trays().map(t => val(d, t.id, c) ?? ''))]));
    const blob = new Blob(['\ufeff' + rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `무씨발아_${ME.group.nickname}.csv`; a.click();
  };
};

/* =====================================================================
   05 탐구 데이터 분석
   ===================================================================== */
let AKIND = 'line';
VIEWS.analysis = function () {
  const st = trays().map(t => ({ t, s: trayStats(t.id) }));
  const vals = { rate: st.map(x => x.s.rate), root: st.map(x => x.s.root == null ? null : x.s.root / 10), shoot: st.map(x => x.s.shoot == null ? null : x.s.shoot / 10) };
  const ach = (k, unit, fine) => AKIND === 'line' ? lineChart({ xs: st.map(x => '쟁반' + x.t.id), series: [{ name: { rate: '발아율', root: '초기 평균 뿌리 길이', shoot: '평균 줄기 길이' }[k], color: TCOL[0], ys: vals[k] }], yLabel: unit, fine, height: 340 }) : (k === 'rate' ? bar(k, unit) : lenBar(k));
  const bar = (k, unit) => barChart({ groups: st.map((x, i) => ({ name: '쟁반' + x.t.id, value: x.s[k], color: tcol(i) })), unit, height: 300, yMax: k === 'rate' ? 100 : null });
  const lenBar = k => groupBarChart({ xs: [k === 'root' ? '뿌리 측정 마지막 날' : '마지막 관찰'], series: st.map((x, i) => ({ name: '쟁반' + x.t.id, color: tcol(i), ys: [x.s[k] == null ? null : x.s[k] / 10] })), yLabel: 'cm', fine: 0.1, height: 340 });
  const wrote = !!D.an.submitted;
  V().innerHTML = `${head('05', '탐구 데이터 분석', '마지막 관찰까지의 값이 자동으로 계산돼요. 숫자를 보고 우리 말로 해석해요.')}
  <div class="sec"><div class="tbl-wrap"><table class="tbl">
    <tr><th class="l">쟁반 (실험 조건)</th><th>발아율(%)</th><th>초기 평균 뿌리 길이(mm)</th><th>평균 줄기 길이(mm)</th></tr>
    ${st.map(({ t, s }, i) => `<tr><td class="l"><i class="dot" style="background:${tcol(i)}"></i><b>쟁반${t.id}</b> <span class="muted">${esc(trayCond(t))}</span></td>
      <td><b>${s.rate == null ? '–' : fx(s.rate, 1) + '%'}</b><div class="muted small">${s.germ ?? '–'}/${s.seeds ?? '–'}개${s.last ? ` · ${s.last.n}일차` : ''}</div></td>
      <td><b>${s.root == null ? '–' : fx(s.root, 1) + ' mm'}</b>${s.r1 ? `<div class="muted small">${s.r1.n}일차</div>` : ''}</td>
      <td><b>${s.shoot == null ? '–' : fx(s.shoot, 1) + ' mm'}</b>${s.s1 ? `<div class="muted small">${s.s1.n}일차</div>` : ''}</td></tr>`).join('')}
  </table></div><div class="formulas small"><div>발아율 = 발아한 씨앗 수 ÷ 전체 씨앗 수 × 100</div><div>평균 길이 = 길이의 합 ÷ 측정한 개체 수 <span class="muted">(발아한 씨앗 중 잰 씨앗만)</span></div><div>초기 평균 뿌리 길이는 ${rootDayMax()}일차까지 잰 마지막 값이에요.</div></div></div>
  <div class="sec"><div class="row"><h3 style="margin:0">그래프</h3><span style="flex:1"></span><div class="ctog" id="akind"><button data-k="line" class="${AKIND === 'line' ? 'on' : ''}">꺾은선</button><button data-k="bar" class="${AKIND === 'bar' ? 'on' : ''}">막대</button></div></div></div>
  <div class="sec"><h3>발아율(%)</h3>${ach('rate', '%', 0)}</div><div class="sec"><h3>초기 평균 뿌리 길이(cm) <small class="muted">가는 눈금 0.1cm</small></h3>${ach('root', 'cm', 0.1)}</div><div class="sec"><h3>평균 줄기 길이(cm) <small class="muted">가는 눈금 0.1cm</small></h3>${ach('shoot', 'cm', 0.1)}</div>
  <div class="sec"><h3>분석 쓰기</h3>
    <label class="f">발아율</label>${tx('an.rate', '예: 쟁반A(물 10mL)의 발아율이 95%로 가장 높았고, 쟁반C(물 40mL)는 60%로 가장 낮았다.', 3)}
    <label class="f">초기 평균 뿌리 길이</label>${tx('an.root', '예: 3일차 초기 평균 뿌리 길이는 쟁반A 8.2mm, 쟁반B 5.1mm였다.', 3)}
    <label class="f">평균 줄기 길이</label>${tx('an.shoot', '예: 마지막 날 평균 줄기 길이는 쟁반B가 가장 길었고, 빛을 가린 쟁반은 줄기가 가늘고 길게 자랐다.', 3)}
    <label class="f">결론 (가설과 비교해요)</label>${tx('an.concl', `가설: ${D.design.hypoIf || '(조작 변인)'}이면, ${D.design.hypoThen || '(종속 변인)'} 것이다. → 결과는 가설과 같았나요? 무씨가 잘 발아되려면 어떤 조건이 필요할까요?`, 4)}</div>
  <div class="submitbar"><div class="sb-msg">${wrote ? `<b>제출했어요</b> <span class="muted small">${esc(String(D.an.submitted).replace('T', ' ').slice(0, 16))} · 고친 뒤 다시 제출할 수 있어요</span>` : '<b>분석 쓰기를 마치면 제출해요</b> <span class="muted small">제출하면 다음 메뉴 ‘통계 분석’이 열려요</span>'}</div>
    <button class="btn" id="anSave">중간 저장</button><button class="btn pri" id="anSubmit">${wrote ? '다시 제출하기' : '제출하기'}</button></div>
  ${wrote ? '<a class="today-card" href="#stats"><div><div class="muted small">분석을 제출했어요</div><b>통계 분석으로 결론 확인하기</b></div><span class="go">→</span></a>' : ''}`;
  bind();
  $('#anSave').onclick = async () => { await saveNow(); if (!$('#saveSt').classList.contains('error')) toast('저장했어요.'); };
  $('#anSubmit').onclick = async () => {
    const miss = [['rate', '발아율'], ['root', '초기 평균 뿌리 길이'], ['shoot', '평균 줄기 길이'], ['concl', '결론']].filter(([k]) => !filled(D.an[k])).map(x => x[1]);
    if (miss.length) return toast(`${miss.join(', ')} 칸을 채워 주세요.`);
    if (!wrote && !confirm('분석을 제출할까요? 제출하면 통계 분석이 열려요. 제출한 뒤에도 고칠 수 있어요.')) return;
    const n = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16); D.an.submitted = n; await saveNow();
    toast(wrote ? '다시 제출했어요.' : '제출했어요. 통계 분석이 열렸어요.'); const y = scrollY; route(); scrollTo(0, y);
  };
  $$('#akind button').forEach(b => b.onclick = () => { AKIND = b.dataset.k; const y = scrollY; route(); scrollTo(0, y); });
};

/* =====================================================================
   통계 분석 (분석 쓰기를 마치면 열림)
   ===================================================================== */
VIEWS.stats = function () {
  const wrote = !!D.an.submitted;
  const A = seedAnalysis(trays(), dayList().map(d => ({ n: dayNo(d), t: DAYS[d].trays || {} })), { rootDay: rootDayMax() });
  V().innerHTML = `${head('08', '통계 분석', '우리가 본 차이가 정말 조건 때문일까요, 아니면 우연일까요? 통계로 확인해 봐요.')}
  ${wrote ? `<div class="sec"><div class="tip" style="margin-top:0">p가 0.05보다 작으면 <b>우연으로 보기 어려운 차이</b>라고 해요. 숫자는 ‘자세히 보기’를 누르면 볼 수 있어요.</div>${statsHTML(A)}</div>
    <div class="sec"><h3>AI와 함께 통계의 의미 찾기</h3>
      <div class="muted small">통계 결과만으로는 뜻을 알기 어려워요. 아래 질문 중 궁금한 것을 골라 <b>복사</b>해서 AI에 붙여 넣어 보세요. 우리 데이터와 통계 결과가 질문 뒤에 자동으로 붙어요. 여러 개를 이어서 물어봐도 좋아요.</div>
      <div class="pcards">${PROMPTS.map(([id, t, sub, q], i) => `<div class="pcard ${(D.an.aiUsed || []).includes(id) ? 'used' : ''}"><div class="pc-h"><span class="pc-n">${i + 1}</span><div><b>${t}</b><div class="muted small">${sub}</div></div></div>
        <p class="pc-q">${esc(q)}</p><div class="row"><button class="btn sm pri" data-cp="${id}">복사하기</button><span class="pc-used small">${(D.an.aiUsed || []).includes(id) ? '✓ 복사함' : ''}</span></div></div>`).join('')}</div>
      <details style="margin-top:10px"><summary class="small" style="cursor:pointer;color:var(--pri);font-weight:700">질문 뒤에 붙는 우리 데이터 보기</summary><pre class="sumtxt">${esc(statsPrompt(A))}</pre></details>
      <h3 style="margin-top:22px">AI 답 정리하고 제출하기</h3>
      <label class="f">AI 답에서 우리에게 필요한 내용</label>${tx('an.aiUse', '예: p값은 “차이가 우연히 생겼을 가능성”이라는 설명. 물에 잠기면 산소가 부족해 호흡을 못 한다는 힌트.', 4)}
      <label class="f">필요하지 않은 내용과 그 까닭</label>${tx('an.aiDrop', '예: 씨앗을 100개로 늘리라는 말은 쟁반 크기 때문에 할 수 없어서 뺐다. 우리 실험에 없는 온도 이야기는 관계가 없어서 뺐다.', 4)}
      <label class="f">AI 대화 내용 링크</label><input class="in" data-k="an.aiLink" type="url" placeholder="https://… (AI 대화의 ‘공유’ 버튼으로 만든 링크)" value="${esc(D.an.aiLink || '')}">
      <div class="muted small" id="linkMsg" style="margin-top:4px"></div>
      <div class="tip">AI의 말이 언제나 맞지는 않아요. 우리 데이터와 교과서로 확인하고, 쓸지 말지는 모둠이 정해요.</div></div>
    <div class="sec"><h3>통계 결과를 보고 결론을 다시 생각해 봐요</h3>${tx('an.stat', '예: 발아율 차이는 우연일 수도 있지만, 발아 속도와 뿌리 길이 차이는 우연으로 보기 어려웠다. 그래서 물의 양은 싹이 트는지보다 얼마나 빨리, 잘 자라는지에 더 큰 영향을 준다고 결론 내렸다.', 5)}</div>`
  : `<div class="lockcard"><b>탐구 데이터 분석을 제출하면 열려요</b><p class="muted small">발아율, 초기 평균 뿌리 길이, 평균 줄기 길이, 결론을 먼저 우리 말로 쓰고 ‘제출하기’를 눌러 주세요. 그다음 통계로 우리 결론이 맞는지 확인해요.</p><a class="btn pri" href="#analysis">분석 쓰러 가기</a></div>`}`;
  bind();
  if (!wrote) return;
  const chk = () => { const v = (D.an.aiLink || '').trim(); $('#linkMsg').textContent = !v ? '' : /^https?:\/\/\S+$/.test(v) ? '링크가 저장됐어요.' : 'https:// 로 시작하는 링크를 붙여 넣어 주세요.'; };
  chk(); $('[data-k="an.aiLink"]').addEventListener('input', chk);
  $$('[data-cp]').forEach(b => b.onclick = async () => {
    const P = PROMPTS.find(x => x[0] === b.dataset.cp), t = P[3] + '\n\n' + statsPrompt(A);
    let ok = true; try { await navigator.clipboard.writeText(t); } catch (e) { ok = false; }
    if (!ok) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); }
    toast(ok ? '복사했어요. AI 채팅 창에 붙여 넣어요.' : '자동 복사가 안 돼요. 아래 ‘우리 데이터 보기’에서 직접 복사해요.');
    const u = (D.an.aiUsed ||= []); if (!u.includes(P[0])) { u.push(P[0]); dirty(); }
    const c = b.closest('.pcard'); c.classList.add('used'); $('.pc-used', c).textContent = '✓ 복사함';
  });
};

/* 통계 분석용 AI 프롬프트 */
const PROMPTS = [
  ['mean', 'p값이 무슨 뜻일까?', '통계 결과의 뜻을 우리 실험으로 이해하기',
   '저는 중학생이고 무씨 발아 탐구를 했어요. 아래 통계 결과에서 p값이 무슨 뜻인지, 우리 실험 결과를 예로 들어 쉽게 설명해 주세요. 어려운 공식은 빼고, 이해를 돕는 비유를 하나 들어 주세요. "우연으로 보기 어려운 차이"와 "우연일 수도 있는 차이"가 우리 쟁반에서는 각각 어떤 것인지도 짚어 주세요.'],
  ['compare', '세 결과가 왜 다를까?', '발아율, 발아 속도, 뿌리 길이 결과를 비교하기',
   '저는 중학생이고 무씨 발아 탐구를 했어요. 아래 결과에서 발아율, 발아 속도, 뿌리 길이, 줄기 길이 검정 결과를 서로 비교해 주세요. 어떤 것은 차이가 뚜렷하고 어떤 것은 아니라면, 그것이 무씨에게 어떤 일이 일어났다는 뜻인지 생각해 볼 수 있게 질문 2~3개로 안내해 주세요.'],
  ['why', '과학적 까닭 찾기', '차이가 생긴 까닭을 과학 원리와 연결하기',
   '저는 중학생이고 무씨 발아 탐구를 했어요. 아래에서 통계로 차이가 확인된 결과가 왜 생겼는지, 씨앗의 물 흡수, 산소와 호흡, 떡잎의 양분, 빛 같은 과학 원리와 연결해서 생각할 수 있게 힌트를 주세요. 정답을 바로 말하지 말고, 우리가 스스로 설명할 수 있게 단계별로 도와주세요.'],
  ['check', '우리 결론 점검하기', '결론이 데이터와 통계로 뒷받침되는지 확인하기',
   '저는 중학생이고 무씨 발아 탐구를 했어요. 아래 우리 모둠의 결론이 데이터와 통계 결과로 뒷받침되는지 확인해 주세요. 통계로 확인되지 않았는데 단정한 부분, 빠진 근거가 있으면 알려 주세요. 결론을 대신 써 주지 말고 고칠 점만 질문으로 알려 주세요.'],
  ['next', '한계와 다음 실험', '결과를 더 믿을 수 있게 만드는 방법 찾기',
   '저는 중학생이고 무씨 발아 탐구를 했어요. 아래 실험과 통계 결과를 보고, 이 실험의 한계 2가지와 결과를 더 믿을 수 있게 만드는 다음 실험 방법을 중학교 과학실에서 할 수 있는 수준으로 제안해 주세요.'],
];
function statsPrompt(A) {
  const G = D.design, ex = EXPS.find(e => e[0] === G.exp), ds = dayList(), T = A.trays || [];
  const p = v => v == null ? '-' : v < .001 ? 'p < 0.001' : 'p = ' + v.toFixed(3);
  return [
    `[탐구 질문] 환경 조건에 따라 무씨의 발아와 생장은 어떻게 달라질까?`,
    `[실험] ${ex ? `실험${ex[0]} ${ex[1]}` : '-'} / 주제: ${G.topic || '-'}`,
    `[가설] ${G.hypoIf || '(조작 변인)'}이면, ${G.hypoThen || '(종속 변인)'} 것이다.`,
    `[쟁반 조건] ${trays().map(t => `쟁반${t.id} ${t.cond || '-'} (씨앗 ${t.seeds ?? '-'}개)`).join(' / ')}`, '',
    '[일차별 기록] (누적 발아 수 / 초기 평균 뿌리 길이 mm / 평균 줄기 길이 mm)',
    ...ds.map(d => `${dayNo(d)}일차: ` + trays().map(t => { const v = (DAYS[d].trays || {})[t.id] || {}; return `쟁반${t.id} ${v.germ ?? '-'}/${v.seeds ?? t.seeds}개, 뿌리 ${v.root ?? '-'}mm, 줄기 ${v.shoot ?? '-'}mm`; }).join(' | ')), '',
    '[요약]', ...T.map(t => `쟁반${t.id}: 최종 발아율 ${t.rate == null ? '-' : t.rate.toFixed(1)}%, 절반 발아 ${t.t50 ? t.t50 + '일차' : '-'}, 평균 발아 일수 ${t.mgt == null ? '-' : t.mgt.toFixed(1)}일, 마지막 뿌리 길이(씨앗 ${t.roots.length}개) ${t.roots.length ? t.roots.join(', ') + 'mm' : '-'}, 마지막 줄기 길이(씨앗 ${t.shoots.length}개) ${t.shoots.length ? t.shoots.join(', ') + 'mm' : '-'}`), '',
    '[통계 결과]',
    `발아율 차이: ${T.length > 2 ? '카이제곱 검정' : '피셔 정확 검정'} ${p(A.germ?.p)}` + (A.germ?.pairs?.length > 1 ? ' (쌍별 피셔: ' + A.germ.pairs.map(x => `${x.a}-${x.b} ${p(x.p)}`).join(', ') + ')' : ''),
    `발아 속도 차이: 로그순위 검정 ${p(A.speed?.p)}` + (A.speed?.pairs?.length > 1 ? ' (쌍별: ' + A.speed.pairs.map(x => `${x.a}-${x.b} ${p(x.p)}`).join(', ') + ')' : ''),
    `뿌리 길이 차이: ${A.root ? (A.root.all ? `일원분산분석 ${p(A.root.p)}` : `t검정 ${p(A.root.p)}, 효과 크기 d = ${A.root.pairs[0].d.toFixed(2)}`) + (A.root.pairs.length > 1 ? ' (쌍별 t검정: ' + A.root.pairs.map(x => `${x.a}-${x.b} ${p(x.p)}`).join(', ') + ')' : '') : '-'}`, '',
    `줄기 길이 차이: ${A.shoot ? (A.shoot.all ? `일원분산분석 ${p(A.shoot.p)}` : `t검정 ${p(A.shoot.p)}, 효과 크기 d = ${A.shoot.pairs[0].d.toFixed(2)}`) + (A.shoot.pairs.length > 1 ? ' (쌍별 t검정: ' + A.shoot.pairs.map(x => `${x.a}-${x.b} ${p(x.p)}`).join(', ') + ')' : '') : '-'}`, '',
    '[우리 모둠의 분석]', `발아율: ${D.an.rate || '-'}`, `뿌리 길이: ${D.an.root || '-'}`, `줄기 길이: ${D.an.shoot || '-'}`, `결론: ${D.an.concl || '-'}`,
  ].join('\n');
}

/* =====================================================================
   화분 옮기기 · 성장 기록
   ===================================================================== */
function movedDay(d) { const m = D.grow.moved; if (!m || !d) return null; return Math.round((new Date(d + 'T00:00:00') - new Date(m + 'T00:00:00')) / 864e5); }
const movedTxt = d => { const n = movedDay(d); return n == null ? '' : n === 0 ? '옮긴 날' : n > 0 ? `옮긴 지 ${n}일째` : `옮기기 ${-n}일 전`; };
const isPot = p => /^P\d*$/.test(p.cond_id || '');
const memName = i => (D.team.members[i] || {}).name || `모둠원 ${+i + 1}`;
const meKey = () => 'ssak_me_' + (ME.group.id ?? 's') + (SAMPLE_MODE ? '_sample' : '');
function getMe() { try { const v = localStorage.getItem(meKey()); return v == null ? null : v; } catch (e) { return null; } }
function setMe(i) { try { localStorage.setItem(meKey(), String(i)); } catch (e) {} }
const PCOL = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6'];
let GVIEW = 'all';
function growOverview(mem, sel) {
  const all = sel.length > 1;
  const L = i => ((D.gm[i] || {}).logs || []).filter(l => l.date);
  const key = d => movedDay(d) ?? d;
  const nums = [...new Set(sel.flatMap(i => L(i).filter(l => l.h != null).map(l => key(l.date))))].sort((a, b) => (typeof a === 'number' && typeof b === 'number') ? a - b : String(a).localeCompare(String(b)));
  const series = sel.map(i => ({ name: memName(i), color: PCOL[i % PCOL.length], ys: nums.map(n => { const l = L(i).find(l => l.h != null && key(l.date) === n); return l ? l.h / 10 : null; }) })).filter(x => x.ys.some(v => v != null));
  const dates = [...new Set(sel.flatMap(i => L(i).map(l => l.date)))].sort();
  const cell = (i, d) => { const l = L(i).find(l => l.date === d); return l ? `${l.h != null ? `<b>${l.h}</b>mm` : '–'}${l.leaf != null ? `<div class="muted small">잎 ${l.leaf}장</div>` : ''}` : '<span class="muted">·</span>'; };
  const memos = sel.flatMap(i => L(i).filter(l => (l.memo || '').trim()).map(l => ({ i, d: l.date, m: l.memo }))).sort((a, b) => a.d.localeCompare(b.d));
  const ph = PHOTOS.filter(p => sel.some(i => p.cond_id === 'P' + (i + 1))).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const phD = {}; ph.forEach(p => (phD[p.date] ||= []).push(p));
  const who = p => +String(p.cond_id).slice(1) - 1;
  return `${series.length ? `<div class="chart-big" style="margin-top:10px">${lineChart({ xs: nums.map(n => typeof n === 'number' ? n + '일째' : String(n).slice(5)), series, yLabel: 'cm', fine: 0.1, height: 320 })}</div><div class="muted small">가로축은 화분으로 옮긴 날부터 센 날수예요. 세로축은 키(cm)예요.</div>` : '<div class="muted small" style="margin-top:10px">아직 키 기록이 없어요.</div>'}
  ${all ? `<div class="memcards">${sel.map(i => { const LL = L(i), last = [...LL].filter(l => l.h != null).pop(), pp = PHOTOS.filter(p => p.cond_id === 'P' + (i + 1)), lp = pp[0];
      return `<div class="memcard" data-gv="${i}"><div class="mc-h"><i style="background:${PCOL[i % PCOL.length]}"></i><b>${esc(memName(i))}</b>${(D.gm[i] || {}).plant ? `<span class="muted small">‘${esc(D.gm[i].plant)}’</span>` : ''}</div>
        ${lp ? `<img src="${esc(lp.url)}" alt="">` : '<div class="mc-noph">사진 없음</div>'}
        <div class="small">${last ? `${fmtDate(last.date)} · 키 ${last.h}mm${last.leaf != null ? ` · 잎 ${last.leaf}장` : ''}` : '기록 없음'}</div><div class="muted small">기록 ${LL.length}번 · 사진 ${pp.length}장 · 눌러서 자세히</div></div>`; }).join('')}</div>` : ''}
  <h4 style="margin:18px 0 6px">${all ? '날짜별 기록 모아 보기' : esc(memName(sel[0])) + '의 기록'}</h4>
  ${dates.length ? `<div class="tbl-wrap"><table class="tbl"><tr><th>날짜</th><th>옮긴 뒤</th>${sel.map(i => `<th><i class="dot" style="background:${PCOL[i % PCOL.length]}"></i>${esc(memName(i))}</th>`).join('')}</tr>
    ${dates.map(d => `<tr><td>${fmtDate(d)}</td><td class="small">${movedTxt(d) || '–'}</td>${sel.map(i => `<td>${cell(i, d)}</td>`).join('')}</tr>`).join('')}</table></div>` : '<div class="muted small">아직 기록이 없어요.</div>'}
  ${memos.length ? `<h4 style="margin:18px 0 6px">관찰한 내용</h4><div class="memos">${memos.map(x => `<div class="memo"><span class="memo-h"><i style="background:${PCOL[x.i % PCOL.length]}"></i>${all ? esc(memName(x.i)) + ' · ' : ''}${fmtDate(x.d)}</span>${esc(x.m)}</div>`).join('')}</div>` : ''}
  <div class="row" style="margin:18px 0 6px"><h4 style="margin:0;flex:1">${all ? '모든 화분 사진' : '화분 사진'} <small class="muted">${ph.length}장</small></h4>${ph.length ? '<button class="btn sm" id="gvShow">슬라이드쇼</button>' : ''}</div>
  ${ph.length ? `<div class="potgrid">${Object.keys(phD).sort().map(d => `<div class="potday"><h4>${fmtDate(d)}<small>${movedTxt(d)}</small></h4><div class="phs">${phD[d].map(p => `<div class="ph"><img src="${esc(p.url)}" alt="" data-src="${esc(p.url)}">${all ? `<em class="phwho" style="background:${PCOL[who(p) % PCOL.length]}">${esc(memName(who(p)))}</em>` : ''}</div>`).join('')}</div></div>`).join('')}</div>` : '<div class="muted small">아직 사진이 없어요.</div>'}`;
}
VIEWS.grow = function () {
  const Gr = D.grow, mem = D.team.members.map((m, i) => i).filter(i => filled(D.team.members[i].name) || i < 3), me = getMe();
  const my = me == null ? null : (D.gm[me] ||= { logs: [] }); if (my) my.logs ||= [];
  const pots = PHOTOS.filter(p => p.cond_id === 'P' + (+me + 1)), byD = {}; pots.forEach(p => (byD[p.date] ||= []).push(p));
  // 모둠원 비교 그래프
  V().innerHTML = `${head('3·4', '화분 옮기기 · 성장 기록', '발아 관찰이 끝나면 무씨를 화분으로 옮기고, 모둠원이 각자 집에서 자기 화분을 기록해요.')}
  <div class="sec"><h3>화분으로 옮기기 <small class="muted">모둠 공동</small></h3><div class="grid2"><div><label class="f">옮긴 날</label>${ip('grow.moved', '', 'date')}</div><div><label class="f">옮긴 쟁반·개수</label>${ip('grow.what', '예: 쟁반B에서 튼튼한 3개를 한 사람에 하나씩')}</div></div>
    <label class="f">옮길 때 관찰한 점</label>${tx('grow.note', '예: 뿌리가 길어서 흙을 깊게 팠다. 떡잎이 초록색이었다.', 2)}</div>
  <div class="sec"><h3>나는 누구인가요?</h3><div class="muted small">이 기기에서 기록할 사람을 골라요. 한 번 고르면 이 기기에서는 기억해 둬요. 내 화분만 기록하고, 다른 모둠원 기록은 아래에서 볼 수 있어요.</div>
    <div class="mepick">${mem.map(i => `<button class="mebtn ${String(i) === me ? 'on' : ''}" data-me="${i}"><i style="background:${PCOL[i % PCOL.length]}"></i>${esc(memName(i))}<small>${((D.gm[i] || {}).logs || []).length}번 기록</small></button>`).join('')}</div>
    ${mem.some(i => !filled(D.team.members[i].name)) ? '<div class="tip">모둠원 이름이 비어 있어요. <a href="#team">팀 구성</a>에서 이름을 적으면 여기에 보여요.</div>' : ''}</div>
  ${my ? `<div class="sec mysec" style="border-left:5px solid ${PCOL[me % PCOL.length]}"><h3>${esc(memName(me))}의 화분</h3>
    <label class="f">내 화분 이름 (선택)</label><input class="in" id="myPlant" value="${esc(my.plant || '')}" placeholder="예: 무럭이" style="max-width:240px">
    ${my.logs.length ? `<div class="tbl-wrap" style="margin-top:10px"><table class="tbl form"><tr><th style="width:150px">날짜</th><th style="width:96px">옮긴 뒤</th><th style="width:96px">키(mm)</th><th style="width:76px">잎 수</th><th>관찰 내용</th><th style="width:100px">그날 사진</th><th style="width:44px"></th></tr>
      ${my.logs.map((g, i) => `<tr><td><input class="in" type="date" data-ml="${i}" data-f="date" value="${esc(g.date || '')}"></td><td class="small">${movedTxt(g.date) || '–'}</td><td><input class="in" type="number" step="1" min="0" data-ml="${i}" data-f="h" value="${g.h ?? ''}"></td><td><input class="in" type="number" step="1" min="0" data-ml="${i}" data-f="leaf" value="${g.leaf ?? ''}"></td><td><input class="in" data-ml="${i}" data-f="memo" value="${esc(g.memo || '')}" placeholder="예: 본잎이 나왔다"></td>
        <td><div class="logph">${(byD[g.date] || []).slice(0, 2).map(p => `<img src="${esc(p.url)}" data-src="${esc(p.url)}" alt="">`).join('') || '<span class="muted small">–</span>'}</div></td><td><button class="btn sm" data-dl="${i}" aria-label="지우기">×</button></td></tr>`).join('')}</table></div>` : '<p class="muted">아직 기록이 없어요.</p>'}
    <button class="btn pri" id="addG" style="margin-top:10px">+ 오늘 기록 추가</button>
    <h4 style="margin:18px 0 6px">내 화분 사진</h4>
    <div class="row"><label class="f" style="margin:0">찍은 날</label><input class="in" type="date" id="potDate" value="${todayKST()}" style="max-width:180px"><label class="btn upl">사진 올리기<input type="file" accept="image/*" id="potUp" hidden></label></div>
    <div class="potgrid">${Object.keys(byD).sort().map(d => `<div class="potday"><h4>${fmtDate(d)}<small>${movedTxt(d)}</small></h4><div class="phs">${byD[d].map(p => `<div class="ph"><img src="${esc(p.url)}" alt="" data-src="${esc(p.url)}"><button class="phdel" data-del="${p.id}" aria-label="삭제">×</button></div>`).join('')}</div></div>`).join('') || '<p class="muted">아직 사진이 없어요.</p>'}</div></div>`
  : '<div class="lockcard"><b>위에서 내 이름을 먼저 골라 주세요</b><p class="muted small">그다음 내 화분의 키, 잎 수, 관찰 내용, 사진을 기록할 수 있어요.</p></div>'}
  <div class="sec"><div class="row"><h3 style="margin:0;flex:1">모둠 화분 한눈에 보기</h3><button class="btn sm" id="pull">다른 모둠원 기록 새로 불러오기</button></div>
    <div class="ctog gview" style="margin-top:10px"><button data-gv="all" class="${GVIEW === 'all' ? 'on' : ''}">전체</button>${mem.map(i => `<button data-gv="${i}" class="${GVIEW === String(i) ? 'on' : ''}"><i style="background:${PCOL[i % PCOL.length]}"></i>${esc(memName(i))}</button>`).join('')}</div>
    ${growOverview(mem, GVIEW === 'all' ? mem : mem.filter(i => String(i) === GVIEW))}
    ${Gr.logs.length ? `<details style="margin-top:12px"><summary class="small" style="cursor:pointer">예전 모둠 공동 기록 ${Gr.logs.length}개 보기</summary><table class="tbl small" style="margin-top:6px"><tr><th>날짜</th><th>키(mm)</th><th>잎</th><th class="l">관찰</th></tr>${Gr.logs.map(l => `<tr><td>${esc(l.date || '')}</td><td>${l.h ?? ''}</td><td>${l.leaf ?? ''}</td><td class="l">${esc(l.memo || '')}</td></tr>`).join('')}</table></details>` : ''}</div>`;
  bind();
  $$('[data-gv]').forEach(b => b.onclick = () => { GVIEW = b.dataset.gv; const y = scrollY; VIEWS.grow(); scrollTo(0, y); });
  const gvb = $('#gvShow'); if (gvb) gvb.onclick = () => { const sel = GVIEW === 'all' ? mem : mem.filter(i => String(i) === GVIEW); const L = PHOTOS.filter(p => sel.some(i => p.cond_id === 'P' + (i + 1))).sort((a, b) => String(a.date).localeCompare(String(b.date))); slideshow(L.map(p => ({ url: p.url, cap: `${memName(+String(p.cond_id).slice(1) - 1)} · ${fmtDate(p.date)} ${movedTxt(p.date)}` })), 0); };
  $$('[data-me]').forEach(b => b.onclick = () => { setMe(b.dataset.me); VIEWS.grow(); toast(`${memName(b.dataset.me)}(으)로 기록해요.`); });
  $$('.ph img, .logph img').forEach(i => i.onclick = e => { e.stopPropagation(); lightbox(i.dataset.src, ''); });
  $('#pull').onclick = async () => {
    if (SAMPLE_MODE) return toast('샘플에서는 새로 불러올 기록이 없어요.');
    await saveNow(); try { const r = await api('/api/report'); const R = r.data || {}; Object.keys(R).forEach(k => { if (/^gm_\d+$/.test(k) && k !== 'gm_' + me) { D.gm[k.slice(3)] = pj(R[k], {}); SAVED[k] = R[k]; } }); PHOTOS = await api('/api/photos'); VIEWS.grow(); toast('새로 불러왔어요.'); } catch (e) { toast(e.message); } };
  if (!my) return;
  const stamp = () => { my.by = memName(me); my.at = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16); };
  $('#myPlant').addEventListener('input', e => { my.plant = e.target.value; stamp(); dirty(); });
  $$('[data-ml]').forEach(el => el.addEventListener(el.type === 'date' ? 'change' : 'input', () => { const g = my.logs[+el.dataset.ml]; g[el.dataset.f] = el.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value; stamp(); dirty(); if (el.dataset.f === 'date') VIEWS.grow(); }));
  $('#addG').onclick = () => { my.logs.push({ date: todayKST(), h: null, leaf: null, memo: '' }); stamp(); dirty(); VIEWS.grow(); };
  $$('[data-dl]').forEach(b => b.onclick = () => { if (!confirm('이 기록을 지울까요?')) return; my.logs.splice(+b.dataset.dl, 1); stamp(); dirty(); VIEWS.grow(); });
  $$('[data-del]').forEach(b => b.onclick = async () => { if (!confirm('이 사진을 지울까요?')) return; try { await api('/api/photos/' + b.dataset.del, { method: 'DELETE' }); PHOTOS = PHOTOS.filter(p => String(p.id) !== b.dataset.del); VIEWS.grow(); } catch (e) { toast(e.message); } });
  $('#potUp').onchange = async e => { const f = e.target.files[0]; if (!f) return; const d = $('#potDate').value || todayKST(); toast('사진을 올리는 중…');
    try { PHOTOS.unshift(await api('/api/photos', { method: 'POST', body: { data: await toDataURL(await shrinkImage(f)), date: d, cond_id: 'P' + (+me + 1), cond_name: '화분·' + memName(me), caption: `${memName(me)} 화분 ${movedTxt(d) || d}` } })); toast('사진을 올렸어요.'); VIEWS.grow(); } catch (er) { toast(er.message); } };
};

/* ---------------- 샘플 모드 서버 흉내 ---------------- */
async function sampleApi(path, opt = {}) {
  const m = (opt.method || 'GET').toUpperCase(), b = opt.body || {};
  if (path === '/api/report' && m === 'PUT') return { ok: true };
  if (path === '/api/photos' && m === 'POST') return { id: Date.now(), date: b.date, cond_id: b.cond_id, cond_name: b.cond_name, url: b.data, caption: b.caption };
  if (/^\/api\/photos\/\d+$/.test(path)) return { ok: true };
  if (path === '/api/logout') return { ok: true };
  return {};
}
