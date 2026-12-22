// =====================================================================
// 무씨 발아 탐구 — 학생 화면
// 1차시 탐구 설계 → 2차시 실험 세팅 → 3차시 관찰 기록 → 4차시 데이터 정리 → 5차시 통계 → 6차시 보고서
// =====================================================================
let ME, PLAN, RECORDS = [], PHOTOS = [], REPORT = { data: {} };
const V = () => $('#view');
const condColor = i => COLORS[i % COLORS.length];

/* ---------------- 메뉴 구조 (4단계) ---------------- */
const STAGES = [
  { n: 1, t: '실험 설계하기', k: '설계', d: '모둠 구성 · 배경 지식 · AI 문답 튜터 · 문제 인식과 가설 · 변인 통제 · 실험 설계 · AI 설계 점검',
    items: [['team', '모둠 구성과 연구 약속'], ['pre', '사전 설문'], ['bg', '배경 지식 탐구'], ['tutor', 'AI 문답 튜터'], ['problem', '문제 인식과 가설'], ['vars', '변인 통제'], ['plan', '준비물과 실험 설계'], ['check', 'AI 설계 점검 · 제출']] },
  { n: 2, t: '실험 데이터 모으기', k: '수집', d: '실험 세팅 · 날마다 관찰 기록 · 사진 · AI 사진 판독 · 관찰 일지 · 데이터 품질 점검',
    items: [['setup', '실험 세팅'], ['records', '관찰 기록'], ['photos', '사진 기록'], ['aiphoto', 'AI 사진 판독'], ['journal', '관찰 일지'], ['quality', '데이터 품질 점검']] },
  { n: 3, t: '실험 데이터 분석하기', k: '분석', d: '데이터 표 · 그래프 · 통계 분석 · AI 분석 도우미와 검증 · 분석과 해석',
    items: [['data', '데이터 표'], ['graphs', '그래프'], ['stats', '통계 분석'], ['aian', 'AI 분석 도우미 · 검증'], ['interp', '분석과 해석']] },
  { n: 4, t: '결과 보고서 작성하기', k: '보고', d: '결과 보고서 · AI 보고서 피드백 · 발표 포스터 · 성찰과 사후 설문',
    items: [['report', '결과 보고서'], ['aifb', 'AI 보고서 피드백'], ['poster', '발표 포스터'], ['post', '성찰과 사후 설문']] },
];
const GENERAL = [['home', '처음 화면'], ['goal', '활동 목표'], ['docs', '내 활동 현황'], ['guide', '무씨 키우기 안내'], ['ailog', 'AI 활용 기록']];
const ROUTE_STAGE = {}, ROUTE_TITLE = {}, ROUTE_NO = {};
STAGES.forEach(st => st.items.forEach(([r, t], i) => { ROUTE_STAGE[r] = st.n; ROUTE_TITLE[r] = t; ROUTE_NO[r] = `${st.n}-${i + 1}`; }));
GENERAL.forEach(([r, t]) => ROUTE_TITLE[r] = t);
const FLOW = STAGES.flatMap(st => st.items.map(i => i[0]));
const LESSONS = STAGES; // 예전 이름 호환
let SAMPLE_MODE = false, AI = { status: { on: false }, log: [] };

/* ---------------- 기본값(무씨 키우기에 필요한 것) ---------------- */
const VAR_PRESETS = {
  '물의 양': { unit: 'mL', conds: [['적게', ''], ['보통', ''], ['많이', '']], base: 1 },
  '빛': { unit: '', conds: [['밝은 곳', '교실 창가 그늘'], ['어두운 곳', '호일로 감싸기']], base: 0 },
  '온도': { unit: '°C', conds: [['낮은 온도', '약 10'], ['실온', '약 20'], ['높은 온도', '약 30']], base: 1 },
  '바닥 재료': { unit: '', conds: [['키친타월', ''], ['여과지', ''], ['솜', '']], base: 0 },
  '소금물 농도': { unit: '%', conds: [['맹물', '0'], ['연한 소금물', '0.5'], ['진한 소금물', '1']], base: 0 },
  '씨앗 불림 시간': { unit: '시간', conds: [['안 불림', '0'], ['짧게 불림', '3'], ['오래 불림', '12']], base: 0 },
};
const MATERIALS = [
  ['무씨', '접시 수 × 씨앗 수 + 여유분', '실험 재료 (같은 봉지에서)'],
  ['뚜껑 있는 사각접시', '조건 수 × 반복 수', '씨앗을 키우는 그릇, 마르지 않게'],
  ['키친타월 (또는 여과지)', '접시마다 같은 장수', '물을 머금는 바닥지'],
  ['주사기 (20mL, 1mL 눈금)', '1~2개', '물의 양을 정확히 재기'],
  ['물 (하루 받아 둔 수돗물)', '넉넉히', '모든 접시에 같은 물'],
  ['알루미늄 호일', '필요하면', '빛 막기 (빛을 조작할 때)'],
  ['실과 자 (또는 실 줄자)', '1세트', '굽은 뿌리를 0.1cm 단위로 재기'],
  ['핀셋', '1개', '씨앗을 옮기고 간격 맞추기'],
  ['라벨 스티커·네임펜', '조건 수만큼', '접시 구별 (조건·모둠·날짜)'],
  ['온습도계', '1개', '날마다 온도·습도 기록'],
  ['스마트폰·태블릿', '1대', '자를 옆에 두고 사진 기록'],
  ['위생장갑·물티슈', '조금', '손 위생, 곰팡이 대비'],
];
const CONTROLS = [
  ['씨앗 종류와 크기', '같은 봉지의 무씨, 크기가 비슷한 것만 고르기'],
  ['접시 하나의 씨앗 수', '모든 접시에 같은 수로 놓기'],
  ['접시 종류와 크기', '같은 사각접시, 뚜껑 덮기'],
  ['바닥 재료', '같은 키친타월을 같은 장수로 깔기'],
  ['물의 양', '주사기로 모든 접시에 같은 양'],
  ['온도와 두는 장소', '같은 곳에 나란히, 히터·직사광선 피하기'],
  ['빛', '모든 접시를 같은 밝기에'],
  ['물 주는 시각', '매일 같은 시각에'],
  ['관찰·측정 방법', '같은 시각에, 같은 사람이, 실과 자로'],
];
const DEP = {
  germ: ['발아율', '싹 튼 씨앗 수 ÷ 놓은 씨앗 수 × 100 (%)'],
  root: ['뿌리 길이', '싹 튼 씨앗마다 실로 재서 자로 읽기 (0.1cm)'],
  stem: ['줄기(배축) 길이', '떡잎 아래 줄기 길이 (0.1cm)'],
  cot: ['떡잎 전개율', '떡잎이 벌어진 수 ÷ 놓은 씨앗 수 × 100 (%)'],
  hair: ['뿌리털 관찰률', '뿌리털이 보이는 수 ÷ 싹 튼 수 × 100 (%)'],
  speed: ['발아 속도', '날짜별 싹 튼 수로 평균 발아 일수·T50 계산'],
};
const PROC = [
  '접시마다 조건 이름·모둠·날짜를 적은 라벨을 붙인다.',
  '키친타월을 접시 크기에 맞게 잘라 같은 장수로 깐다.',
  '주사기로 조건에 맞는 양의 물을 바닥지에 고르게 적신다.',
  '무씨를 핀셋으로 겹치지 않게 간격을 두고 놓는다.',
  '뚜껑을 덮고 정해진 장소에 나란히 둔다. (0일차 사진·온도 기록)',
  '매일 같은 시각에 물을 주고 싹 튼 수, 뿌리 길이, 특징을 기록하고 사진을 찍는다.',
  '관찰 기간이 끝나면 데이터를 표와 그래프로 정리하고 통계로 비교한다.',
];
const ROLES = ['모둠장', '기록', '측정', '사진', '물 관리', '자료 조사'];
const SETUP_ITEMS = [
  ['라벨 붙이기', '접시마다 조건 이름 · 모둠 · 날짜'],
  ['바닥지 깔기', '접시 크기에 맞게, 모든 접시에 같은 장수'],
  ['물 적시기', '주사기로 조건별 양을 바닥지에 고르게'],
  ['씨앗 놓기', '핀셋으로 겹치지 않게, 접시마다 같은 수'],
  ['뚜껑 덮기', '빛을 조작하면 호일로 감싸기'],
  ['장소에 두기', '모든 접시를 같은 곳에 나란히 (히터·직사광선 피하기)'],
  ['0일차 사진', '자를 옆에 두고 위에서 수직으로'],
  ['0일차 온도·습도', '관찰 기록 화면에 0일차로 입력'],
];
const STAT_QS = [
  ['stat_q1', '조건 사이에 통계적으로 의미 있는 차이가 있었나요?', 'p값과 효과크기, 그림에서 점이 겹치는 정도를 함께 근거로 써요.'],
  ['stat_q2', '실제 생장에서도 의미 있는 차이인가요?', '평균 차이를 cm, % 단위를 붙여 말해 보세요.'],
  ['stat_q3', '이상값이나 불안정한 기록은 없었나요?', '제외한 기록과 그 이유, 흩어짐(SD)이 큰 조건을 살펴봐요.'],
  ['stat_q4', '통계만으로 설명할 수 없는 한계는 무엇인가요?', '씨앗 수, 측정 방법, 온도·빛 같은 다른 요인을 생각해 봐요.'],
];
const REPORT_SECTIONS = [
  ['rs1', '탐구 개요', [['r_title', '탐구 제목', '설계서의 탐구 질문을 바탕으로 짧고 분명하게'], ['r_motive', '탐구 동기', '1-5 문제 인식에서 무엇을 보고 궁금해졌는지']]],
  ['rs2', '실험 결과', [['res_obs', '관찰한 변화', '날짜에 따라 조건마다 어떻게 달라졌는지, 사진과 기록을 근거로'], ['res_graph', '그래프 해석', '그래프에서 읽은 경향을 수치와 함께']]],
  ['rs3', '통계 해석', STAT_QS],
  ['rs4', '분석과 해석', [['err_src', '오차와 다른 요인', '결과에 영향을 줬을 수 있는 것'], ['bio_explain', '과학적 설명', '물 흡수, 산소, 효소, 호흡 같은 개념으로 원인 설명'], ['hyp_check', '가설과 비교', '예상과 같은 점, 다른 점']]],
  ['rs5', '결론', [['concl_hyp', '가설은 지지되었나요?', '가설 문장을 다시 적고, 데이터가 가설을 지지하는지 판단해요'], ['conclusion', '결론', '탐구 질문에 대한 답을 데이터를 근거로']]],
  ['rs6', '평가와 다음 탐구', [['limits', '한계와 개선점', '다시 한다면 무엇을 바꿀까요?'], ['next', '더 알아보고 싶은 것', '2단계 「틔」(멘델 완두)로 이어질 질문'], ['ai_use', 'AI 활용 기록', '사용한 기능과 횟수, 그대로 쓰지 않고 확인한 부분 · AI 활용 기록 화면에서 자동 요약 가능']]],
];
const REPORT_KEYS = () => REPORT_SECTIONS.flatMap(s => s[2].map(q => q[0])).filter(k => k !== 'ai_use');
const MEASURES = {
  germ: { name: '발아율', unit: '%', dish: true, get: r => r.seeds ? 100 * (r.germinated || 0) / r.seeds : null },
  cot: { name: '떡잎 전개율', unit: '%', dish: true, get: r => r.seeds && r.extra?.cot != null ? 100 * r.extra.cot / r.seeds : null },
  hair: { name: '뿌리털 관찰률', unit: '%', dish: true, get: r => r.germinated && r.extra?.hair != null ? 100 * r.extra.hair / r.germinated : null },
  root: { name: '뿌리 길이', unit: 'cm', seed: true, get: r => (r.lengths || []).filter(v => isFinite(v)) },
  stem: { name: '줄기(배축) 길이', unit: 'cm', seed: true, get: r => (r.stems || []).filter(v => isFinite(v)) },
};

/* ---------------- 설계서 기본값 채우기 ---------------- */
function ensurePlan() {
  const P = PLAN;
  P.conditions ||= [];
  P.conditions.forEach(c => { c.value ??= ''; c.note ??= ''; });
  P.members ||= [{ name: '', role: '모둠장', task: '' }, { name: '', role: '측정', task: '' }];
  P.problem ||= { observe: '', wonder: '', why: '' };
  P.hypothesis ||= { ifPart: '', thenPart: '', reason: '', predict: '' };
  P.materials ||= MATERIALS.map(([name, qty, use]) => ({ name, qty, use, have: false }));
  P.ctrl ||= CONTROLS.map(([name, how]) => ({ name, how, on: true }));
  P.dep ||= ['germ', 'root'];
  P.depHow ??= '';
  P.design ||= {};
  const D = P.design;
  D.startDate ??= ''; D.days ??= 7; D.dishes ??= 1; D.place ??= ''; D.time ??= ''; D.measure ??= ''; D.safety ??= '';
  D.procedure ||= [...PROC];
  P.waterRule ||= { base: null, extra: null, weekendExtra: null, note: '' };
  P.exclude ??= '';
}
const getP = path => path.split('.').reduce((o, k) => o == null ? undefined : o[k], PLAN);
function setP(path, v) { const ks = path.split('.'), last = ks.pop(); const o = ks.reduce((o, k) => o[k] ??= (/^\d+$/.test(k) ? [] : {}), PLAN); o[last] = v; }
// 통제변인 항목이 조작변인과 같은 것인지 (예: 조작변인 '빛' ↔ 통제변인 '빛')
function clashes(name) { const v = (PLAN.variable || '').trim(), n = (name || '').trim(); if (!v || !n) return false; const key = s => s.replace(/\s|와|과|및|종류|크기|두는 장소/g, ''); return n === v || n.startsWith(v) || key(n) === key(v) || (v === '온도' && n.startsWith('온도')) || (v === '바닥 재료' && n === '바닥 재료'); }
const josa = (w, a, b) => { const c = (w || '').charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
const isWaterVar = () => /물의?\s*양/.test(PLAN.variable || '');
const depOn = k => (PLAN.dep || []).includes(k);

/* ---------------- 저장 상태 ---------------- */
const SAVE_TXT = { idle: '저장할 내용 없음', dirty: '저장 대기 중', saving: '저장 중…', saved: '저장됨', error: '저장 실패 · 다시 시도' };
function setSave(st, extra = '') { const el = $('#saveSt'); el.className = 'ab-pill save ' + st; el.textContent = SAVE_TXT[st] + extra; }
let planT, planBusy = false, planAgain = false;
function planDirty() { if (PLAN.locked_at) return; setSave('dirty'); clearTimeout(planT); planT = setTimeout(savePlanNow, 1200); refreshDesignMeta(); }
async function savePlanNow() {
  clearTimeout(planT);
  if (SAMPLE_MODE) { setSave('saved', ' (샘플·저장 안 함)'); return; }
  if (planBusy) { planAgain = true; return; }
  planBusy = true; setSave('saving');
  try {
    PLAN.controls = (PLAN.ctrl || []).filter(c => c.on && c.name).map(c => c.name).join(', ');
    PLAN.question = (PLAN.question || '').trim() ? PLAN.question : PLAN.question;
    const r = await api('/api/plan', { method: 'PUT', body: PLAN });
    PLAN.updated_at = r.updated_at; delete PLAN.fresh;
    setSave('saved', ' ' + (r.updated_at || '').slice(11, 16));
  } catch (e) { setSave('error'); toast(e.message); }
  planBusy = false; if (planAgain) { planAgain = false; savePlanNow(); }
}
let repT, repBusy = false, repAgain = false;
function repDirty() { if (REPORT.submitted_at) return; setSave('dirty'); clearTimeout(repT); repT = setTimeout(saveRepNow, 1200); refreshReportMeta(); }
async function saveRepNow() {
  clearTimeout(repT);
  if (SAMPLE_MODE) { setSave('saved', ' (샘플·저장 안 함)'); return; }
  if (repBusy) { repAgain = true; return; }
  repBusy = true; setSave('saving');
  try { const r = await api('/api/report', { method: 'PUT', body: { data: REPORT.data } }); REPORT.updated_at = r.updated_at; setSave('saved', ' ' + (r.updated_at || '').slice(11, 16)); }
  catch (e) { setSave('error'); toast(e.message); }
  repBusy = false; if (repAgain) { repAgain = false; saveRepNow(); }
}
window.addEventListener('beforeunload', e => { if ($('#saveSt').classList.contains('dirty')) { savePlanNow(); saveRepNow(); e.preventDefault(); e.returnValue = ''; } });

/* ---------------- 진행 상황 ---------------- */
const recDates = () => [...new Set(RECORDS.map(r => r.date))].sort();
const startDate = () => PLAN.design?.startDate || recDates()[0] || todayKST();
const dayN = d => Math.round((new Date(d + 'T00:00:00') - new Date(startDate() + 'T00:00:00')) / 864e5);
const dLabel = d => { const n = dayN(d); return n < 0 ? `시작 ${-n}일 전` : `${n}일차`; };
function itemDone(r) {
  const D = REPORT.data, P = PLAN, ch = designProgress()[2], ok = k => ch[k] && ch[k].every(Boolean);
  const need = Math.max(1, Number(P.design?.days) || 7);
  return ({
    team: ok('sec-members') && ETHICS.every((_, i) => D['eth_' + i] === '1'), pre: surveyDone('pre'), bg: filled(D.bg_note) && D.bg_quiz != null && D.bg_quiz !== '',
    tutor: AI.log.some(l => l.kind === 'tutor') || filled(D.tutor_after), problem: ok('sec-problem') && ok('sec-hypo'), vars: ok('sec-var'), plan: ok('sec-mat') && ok('sec-design'), check: !!P.locked_at,
    setup: D.su_done === '1', records: recDates().length > 0 && dayN(recDates().slice(-1)[0]) >= need, photos: PHOTOS.length >= P.conditions.length, aiphoto: Object.keys(jget('aiph_json', {})).length > 0,
    journal: Object.keys(D).filter(k => /^jr_\d/.test(k) && filled(D[k])).length >= 3, quality: D.q_done === '1',
    data: filled(D.data_note), graphs: filled(D.res_graph), stats: filled(D.stat_q1), aian: Object.keys(jget('aiv_json', {})).length > 0, interp: filled(D.err_src) && filled(D.bio_explain),
    report: !!REPORT.submitted_at, aifb: filled(D.fb_plan), poster: D.poster_ok === '1', post: surveyDone('post') && filled(D.reflect),
  })[r] || false;
}
function stageDone() { const o = {}; STAGES.forEach(st => o[st.n] = st.n === 1 ? !!PLAN.locked_at : st.n === 4 ? !!REPORT.submitted_at && surveyDone('post') : st.items.every(i => itemDone(i[0]))); return o; }
const lessonDone = stageDone;
const currentStage = () => { const d = stageDone(); return (STAGES.find(l => !d[l.n]) || STAGES[3]).n; };
const currentLesson = currentStage;
const nextItem = n => (STAGES[n - 1].items.find(i => !itemDone(i[0])) || STAGES[n - 1].items[0])[0];
const lessonFirstRoute = nextItem;
const jget = (k, d) => { try { return JSON.parse(REPORT.data[k] || '') ?? d; } catch (e) { return d; } };
const jset = (k, v) => { REPORT.data[k] = JSON.stringify(v); repDirty(); };

/* ---------------- 셸: 레일 · 상단바 · 메가 메뉴 ---------------- */
function drawMega(route) {
  const cur = currentStage(), done = stageDone();
  const col = st => `<div class="mg ${st.n === cur ? 'now' : ''}"><div class="mg-h"><span class="lb ${done[st.n] ? 'done' : st.n === cur ? '' : 'ghost'}">${st.n}단계</span>${esc(st.t)}${st.n === cur ? ' <span class="lb">지금</span>' : ''}</div>
    ${st.items.map(([r, t]) => `<a href="#${r}" class="${r === route ? 'on' : ''}"><span class="mno">${ROUTE_NO[r]}</span>${esc(t)}${itemDone(r) ? ' <span class="mck">✓</span>' : ''}${/^ai|tutor/.test(r) ? ' <span class="mai">AI</span>' : ''}</a>`).join('')}</div>`;
  $('#mega').innerHTML = `<div class="mega-grid five">
    <div class="mg"><div class="mg-h">공통</div>${GENERAL.map(([r, t]) => `<a href="#${r}" class="${r === route ? 'on' : ''}">${esc(t)}</a>`).join('')}</div>
    ${STAGES.map(col).join('')}
    </div><div class="mega-foot"><span>${esc(ME.group.className)} · ${esc(ME.group.nickname)}${SAMPLE_MODE ? ' · <b style="color:#b45309">샘플 보기 중</b>' : ''}</span><span class="sp" style="flex:1"></span>${SAMPLE_MODE && !ME._real ? '<a class="btn sm round" href="./">로그인 화면으로</a>' : '<button class="btn sm round" id="logoutBtn">로그아웃</button>'}</div>`;
  const lo = $('#logoutBtn'); if (lo) lo.onclick = async () => { sessionStorage.removeItem('ssak_sample'); if (!SAMPLE_MODE) { await savePlanNow(); await saveRepNow(); } await realApi('/api/logout', { method: 'POST' }).catch(() => {}); location.href = './'; };
}
function toggleMega(on) { const m = $('#mega'); on = on ?? !m.classList.contains('on'); m.classList.toggle('on', on); $('#menuBtn').classList.toggle('on', on); $('#riMenu').classList.toggle('on', on); }
$('#menuBtn').onclick = $('#riMenu').onclick = () => toggleMega();
$('#mega').addEventListener('click', e => { if (e.target.closest('a')) toggleMega(false); });
document.addEventListener('click', e => { if (!e.target.closest('#mega,#menuBtn,#riMenu')) toggleMega(false); });

function shell(route) {
  const cur = currentStage(), ln = ROUTE_STAGE[route];
  $('#riNow').href = '#' + nextItem(cur);
  $('#riHome').classList.toggle('on', route === 'home');
  $('#riNow').classList.toggle('on', ln === cur);
  $('#railStep').textContent = `${cur} / 4 단계`;
  $$('.ri[data-st]').forEach(a => { const n = +a.dataset.st; a.href = '#' + nextItem(n); a.classList.toggle('on', ln === n); a.classList.toggle('done', !!stageDone()[n]); });
  $('#abLesson').textContent = ln ? `${ln}단계 · ${ROUTE_NO[route]} ${ROUTE_TITLE[route]}` : ROUTE_TITLE[route] || '처음';
  document.title = (ROUTE_TITLE[route] || '처음') + ' · 싹틔움 무씨 발아 탐구';
  drawMega(route);
}
// 화면 아래 이전·다음 활동
function pager(route) {
  const i = FLOW.indexOf(route); if (i < 0) return '';
  const pv = FLOW[i - 1], nx = FLOW[i + 1];
  return `<nav class="pager">${pv ? `<a class="pg prev" href="#${pv}"><small>← 이전 · ${ROUTE_NO[pv]}</small><b>${esc(ROUTE_TITLE[pv])}</b></a>` : '<span></span>'}
    ${nx ? `<a class="pg next" href="#${nx}"><small>다음 · ${ROUTE_NO[nx]} →</small><b>${esc(ROUTE_TITLE[nx])}</b></a>` : '<span></span>'}</nav>`;
}

/* ---------------- 시작 ---------------- */
const realApi = api;
api = async function (path, opt = {}) { return SAMPLE_MODE ? sampleApi(path, opt) : realApi(path, opt); };
function loadAll(all) {
  ME = all.me; PLAN = all.plan; RECORDS = all.records; PHOTOS = all.photos; REPORT = all.report; REPORT.data ||= {};
  AI = all.ai || { status: { on: false }, log: [] }; AI.log ||= [];
  RECORDS.forEach(r => { r.stems ||= []; r.extra ||= {}; });
  ensurePlan();
}
async function boot() {
  const wantSample = new URLSearchParams(location.search).get('sample') === '1' || sessionStorage.getItem('ssak_sample') === '1';
  let real = null;
  if (localStorage.getItem('ssak_token')) {
    try { real = await realApi('/api/s/all'); }
    catch (e) {
      if (/없는 기능/.test(e.message)) { const me = await realApi('/api/me'); const [plan, records, photos, report] = await Promise.all([realApi('/api/plan'), realApi('/api/records'), realApi('/api/photos'), realApi('/api/report')]); real = { me, plan, records, photos, report }; }
      else if (!wantSample) { V().innerHTML = `<div class="sec"><p>${esc(e.message)}</p><a class="btn" href="./">처음으로</a></div>`; return; }
    }
  }
  if (real && real.me.role !== 'student' && !wantSample) return location.href = './';
  if (wantSample || !real) {
    if (!wantSample) return location.href = './';
    SAMPLE_MODE = true; sessionStorage.setItem('ssak_sample', '1');
    const smp = buildSample(); smp.me._real = !!(real && real.me.role === 'student'); loadAll(smp);
  } else loadAll(real);
  $('#sampleTg').checked = SAMPLE_MODE;
  document.body.classList.toggle('sample', SAMPLE_MODE);
  $('#sampleTg').onchange = e => {
    if (e.target.checked) { if (!confirm('샘플 보기를 켤까요?\n완성된 예시 모둠의 데이터로 모든 화면을 볼 수 있어요. 샘플에서 고친 내용은 저장되지 않아요.')) return e.target.checked = false; sessionStorage.setItem('ssak_sample', '1'); }
    else { sessionStorage.removeItem('ssak_sample'); if (!(real && real.me.role === 'student')) { location.href = './'; return; } }
    if (new URLSearchParams(location.search).get('sample') === '1') location.href = location.pathname + location.hash; else location.reload();
  };
  window.onhashchange = route; route();
}
const VIEWS = {};
function route() {
  let r = (location.hash || '#home').slice(1).split('?')[0];
  if (r === 'design') { location.replace('#team'); return; }
  const fn = VIEWS[r] ? r : 'home';
  shell(fn);
  VIEWS[fn]();
  if (FLOW.includes(fn) && !$('#view .pager')) V().insertAdjacentHTML('beforeend', pager(fn));
  if (SAMPLE_MODE && !$('#view .sample-bar')) V().insertAdjacentHTML('afterbegin', '<div class="sample-bar">🧪 <b>샘플 보기</b> · 완성된 예시 모둠(새싹연구소)의 데이터예요. 고쳐 볼 수는 있지만 저장되지 않아요. 상단의 ‘샘플 보기’ 체크를 풀면 우리 모둠으로 돌아가요.</div>');
  if (!location.hash.includes('#sec-')) scrollTo(0, 0);
}

// 화면 안 입력 → 설계서/보고서에 바로 반영 + 자동 저장
function onField(e) {
  const t = e.target;
  if (t.dataset.p !== undefined && !PLAN.locked_at) {
    const v = t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? null : +t.value) : t.value;
    setP(t.dataset.p, v);
    if (t.type === 'checkbox') { const row = t.closest('.ed-row,.dep'); if (row) row.classList.toggle(row.classList.contains('dep') ? 'on' : 'off', row.classList.contains('dep') ? t.checked : !t.checked); }
    planDirty();
  }
  if (t.dataset.r !== undefined && !REPORT.submitted_at) { REPORT.data[t.dataset.r] = t.type === 'checkbox' ? (t.checked ? '1' : '') : t.value; repDirty(); }
}
V().addEventListener('input', onField);
V().addEventListener('change', e => { if (e.target.type === 'checkbox' || e.target.tagName === 'SELECT' || e.target.type === 'date') onField(e); });

/* ---------------- 공통 조각 ---------------- */
const DIS = () => PLAN.locked_at ? 'disabled' : '';
const pin = (path, attrs = '') => `<input class="in" data-p="${path}" value="${esc(getP(path) ?? '')}" ${attrs} ${DIS()}>`;
const pta = (path, ph = '', rows = 3) => `<textarea class="in" data-p="${path}" rows="${rows}" placeholder="${esc(ph)}" ${DIS()}>${esc(getP(path) ?? '')}</textarea>`;
const rta = (key, ph = '', rows = 4) => `<textarea class="in" data-r="${key}" rows="${rows}" placeholder="${esc(ph)}" ${REPORT.submitted_at ? 'disabled' : ''}>${esc(REPORT.data[key] || '')}</textarea>`;
const fl = (label, hint = '', auto = '') => `<div class="fl">${esc(label)}${auto ? `<span class="auto">${esc(auto)}</span>` : ''}</div>${hint ? `<div class="fh">${hint}</div>` : ''}`;
const xbtn = (attr) => `<button class="xbtn" ${attr} title="빼기" ${DIS()}>−</button>`;
function docHead({ title, status, done, total, acts }) {
  const pct = total ? Math.round(100 * done / total) : 0;
  return `<div class="sec"><div class="doc-head"><h1>${esc(title)} ${status}</h1><div class="acts">${acts}</div></div>
    <div class="prog"><div class="bar"><i id="progBar" style="width:${pct}%"></i></div><span id="progTxt">${pct}% (${done}/${total}칸)</span></div></div>`;
}
function setProg(done, total) { const pct = total ? Math.round(100 * done / total) : 0; const b = $('#progBar'), t = $('#progTxt'); if (b) b.style.width = pct + '%'; if (t) t.textContent = `${pct}% (${done}/${total}칸)`; }
const filled = v => v != null && String(v).trim() !== '';

/* =====================================================================
   처음 화면
   ===================================================================== */
VIEWS.home = function () {
  const cur = currentStage(), done = stageDone(), L = STAGES[cur - 1];
  const days = recDates().length, today = todayKST(), todayDone = RECORDS.some(r => r.date === today);
  const allItems = FLOW.length, doneItems = FLOW.filter(itemDone).length;
  const ni = nextItem(cur);
  V().innerHTML = `
  <section class="hero2">
    <div class="eyebrow">─ 싹·틔·움 1단계 「싹」 · 무씨 발아 탐구 프로젝트</div>
    <h1>${esc(ME.group.nickname)} 연구팀,<br><b>씨앗 한 알</b>의 변화를 <b>데이터</b>와 <b>AI</b>로 읽어 봐요.</h1>
    <div class="meta">${esc(ME.group.className)} · 활동 ${doneItems}/${allItems} · 관찰 ${days}일 · 사진 ${PHOTOS.length}장 · AI 활용 ${AI.log.length}회</div>
    <a class="now-card" href="#${ni}"><span class="lb">${cur}단계 · 지금 할 차례</span><span><b>${ROUTE_NO[ni]} ${esc(ROUTE_TITLE[ni])}</b><div class="muted small">${esc(L.t)} — ${esc(L.d)}</div></span><span class="go">→</span></a>
  </section>
  <div class="goalbox"><b>프로젝트 최종 목표</b> 무씨를 키우며 스스로 탐구 질문을 만들고, 공정한 실험을 설계하고, 날마다 데이터를 모아 통계와 AI로 분석한 뒤, <b>과학적 근거로 결론을 내리고 보고하는 연구자</b>가 되어 봐요.</div>
  ${PLAN.locked_at && dayN(today) > (Number(PLAN.design?.days) || 7) + 2 ? `<div class="sec" style="margin-top:16px"><h3>관찰 기간이 끝났어요 <span class="tag ok">${days}일 기록</span></h3><div class="lead">${fmtDate(startDate())}부터 ${PLAN.design?.days || 7}일 동안 관찰했어요. 이제 데이터를 점검하고 분석해요.</div><div class="row"><a class="btn pri" href="#quality">2-6 데이터 품질 점검</a><a class="btn" href="#data">3-1 데이터 표</a></div></div>` : PLAN.locked_at ? `<div class="sec" style="margin-top:16px"><h3>오늘 할 일 <span class="tag ${todayDone ? 'ok' : 'wait'}">${todayDone ? '오늘 기록함' : '아직 안 함'}</span></h3>
    <div class="lead">${fmtDate(today)} · ${dLabel(today)}</div>${waterGuide(today)}
    <div class="row" style="margin-top:12px"><a class="btn pri" href="#records">오늘 관찰 기록하기</a><a class="btn" href="#photos">사진 올리기</a><a class="btn" href="#journal">관찰 일지 쓰기</a></div></div>` : ''}
  <div class="stages">${STAGES.map(st => { const n = st.items.filter(i => itemDone(i[0])).length;
    return `<div class="stage ${st.n === cur ? 'now' : ''} ${done[st.n] ? 'done' : ''}">
      <div class="st-h"><span class="st-n">${st.n}</span><div><div class="st-k">${st.n}단계 · ${st.k}</div><div class="st-t">싹틔움 무씨 발아 ${esc(st.t)}</div></div>
        <span class="st-p">${done[st.n] ? '✓ 완료' : `${n}/${st.items.length}`}</span></div>
      <div class="bar"><i style="width:${Math.round(100 * n / st.items.length)}%"></i></div>
      <ol class="st-items">${st.items.map(([r, t]) => `<li class="${itemDone(r) ? 'ok' : ''} ${r === ni ? 'cur' : ''}"><a href="#${r}"><span class="mno">${ROUTE_NO[r]}</span>${esc(t)}${/^ai|tutor/.test(r) ? ' <span class="mai">AI</span>' : ''}</a></li>`).join('')}</ol></div>`; }).join('')}</div>
  <div class="sec" style="margin-top:16px"><h3>탐구 흐름 한눈에 보기</h3>${flowSVG()}</div>
  <div class="notice"><b>알림</b> 실명, 학교, 전화번호 대신 별명을 써요. 사진에는 얼굴과 이름표가 나오지 않게 찍어요. AI의 답은 <b>참고 자료</b>예요. 그대로 옮기지 말고 우리 데이터로 확인해요.</div>`;
};
function flowSVG() {
  const W = 920, bw = 205, gap = 33, cols = ['#0f5fd7', '#13a46a', '#f08a3c', '#7c5cdb'];
  return `<svg viewBox="0 0 ${W} 150" class="flowsvg" role="img" aria-label="4단계 탐구 흐름">
    ${STAGES.map((st, i) => { const x = i * (bw + gap); return `<g><rect x="${x}" y="10" width="${bw}" height="100" rx="16" fill="${cols[i]}" opacity=".1"/><rect x="${x}" y="10" width="${bw}" height="100" rx="16" fill="none" stroke="${cols[i]}" stroke-width="2"/>
      <circle cx="${x + 26}" cy="38" r="15" fill="${cols[i]}"/><text x="${x + 26}" y="43" text-anchor="middle" fill="#fff" font-weight="800" font-size="15">${st.n}</text>
      <text x="${x + 50}" y="43" font-weight="800" font-size="15" fill="#0b2545">${st.t}</text>
      ${st.items.slice(0, 4).map((it, k) => `<text x="${x + 16}" y="${66 + k * 12}" font-size="10.5" fill="#33415c">· ${it[1].slice(0, 16)}</text>`).join('')}
      ${i < 3 ? `<path d="M${x + bw + 6} 60 h${gap - 12}" stroke="#9aa8bf" stroke-width="2.5" marker-end="url(#ar)"/>` : ''}</g>`; }).join('')}
    <defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#9aa8bf"/></marker></defs>
    <text x="${W / 2}" y="138" text-anchor="middle" font-size="12" fill="#5c6b84">AI는 각 단계에서 질문을 던지고 점검하는 조력자 · 판단과 결론은 우리가</text></svg>`;
}
function waterGuide(d) {
  const w = PLAN.waterRule || {}, wk = new Date(d + 'T00:00:00').getDay(), fri = wk === 5;
  const rows = PLAN.conditions.map((c, i) => `<tr><td class="l"><span style="color:${condColor(i)}">●</span> ${esc(c.name)} ${c.isBase ? '<span class="tag base">기준</span>' : ''}</td><td>${c.water ?? w.base ?? '–'} mL${fri && w.weekendExtra != null ? ` <b style="color:#b45309">+${w.weekendExtra}</b>` : ''}</td></tr>`).join('');
  return `<div class="tbl-wrap"><table class="tbl"><tr><th>조건</th><th>오늘 줄 물</th></tr>${rows}</table></div>
    <div class="tip ${fri ? 'warn' : ''}">${fri ? '<b>금요일이에요.</b> 주말 동안 마르지 않게 계획한 만큼 더 주세요. ' : ''}${w.extra != null ? `바닥지가 말라 있으면 ${w.extra}mL 더 줘요. ` : ''}${esc(w.note || '')} 실제로 준 양은 관찰 기록에 그대로 적어요.</div>`;
}

/* =====================================================================
   활동 목표 · 무씨 키우기 안내 · 내 활동 현황
   ===================================================================== */
VIEWS.goal = function () {
  V().innerHTML = `<div class="sec"><h3>활동 목표</h3><div class="lead">무씨 발아 탐구를 마치면 이런 것을 할 수 있어요.</div>
    <ol style="line-height:1.9;margin:8px 0 0;padding-left:20px">
      <li>생활 속 관찰과 배경 지식에서 <b>탐구 문제</b>를 찾고, 근거를 갖춘 <b>가설</b>을 세울 수 있다.</li>
      <li><b>조작변인 · 종속변인 · 통제변인</b>을 구분해 공정한 실험을 설계하고, AI 점검을 받아 스스로 고칠 수 있다.</li>
      <li>날마다 같은 방법으로 <b>측정하고 기록</b>하며, 사진과 관찰 일지로 증거를 남기고 데이터 품질을 점검할 수 있다.</li>
      <li>표와 그래프로 정리하고 <b>평균 · 흩어짐 · 신뢰구간 · 검정 · 효과크기</b>로 비교할 수 있다.</li>
      <li>AI 분석 결과를 그대로 믿지 않고 <b>데이터로 검증</b>할 수 있다.</li>
      <li>데이터를 근거로 <b>결론과 과학적 설명</b>을 쓰고, 한계와 다음 질문을 보고·발표할 수 있다.</li></ol></div>
  <div class="sec"><h3>단계별 흐름</h3><div class="tbl-wrap"><table class="tbl"><tr><th>단계</th><th>활동</th><th>결과물</th><th>AI 역할</th></tr>
    ${STAGES.map(st => `<tr><td><span class="lb">${st.n}단계</span></td><td class="l"><b>싹틔움 무씨 발아 ${esc(st.t)}</b><div class="small muted">${esc(st.d)}</div></td><td class="l">${st.items.map(i => `<a href="#${i[0]}">${ROUTE_NO[i[0]]} ${esc(i[1])}</a>`).join('<br>')}</td>
      <td class="l small">${['탐구 질문을 다듬는 문답, 설계서 루브릭 점검', '접시 사진에서 싹 튼 수·특징 판독(학생 기록과 비교), 관찰 일지 피드백', '요약 통계에서 주장 찾기 → 학생이 근거로 검증', '루브릭 기반 보고서 피드백 → 반영 계획'][st.n - 1]}</td></tr>`).join('')}</table></div>
    <div class="tip">2단계(데이터 모으기)는 하루 수업이 아니라 <b>관찰 기간 동안 날마다</b> 이어서 해요.</div></div>
  <div class="sec"><h3>AI를 이렇게 써요</h3><div class="grid2">
    <div class="explain"><b>AI가 하는 일</b><ul><li>질문을 던져 생각을 넓혀 줘요.</li><li>기준(루브릭)에 따라 빠진 곳을 알려 줘요.</li><li>사진·숫자에서 눈에 띄는 점을 제안해요.</li></ul></div>
    <div class="explain warn"><b>우리가 하는 일</b><ul><li>AI 답을 <b>우리 데이터로 확인</b>해요.</li><li>맞는지 틀린지 판단하고 이유를 적어요.</li><li>최종 문장은 우리가 써요. 사용 기록은 <a href="#ailog">AI 활용 기록</a>에 자동으로 남아요.</li></ul></div></div></div>`;
};
VIEWS.guide = function () {
  V().innerHTML = `<div class="sec guide"><h3>무씨 키우기 안내</h3><div class="lead">실험을 설계하고 세팅할 때 참고해요. 모르는 것은 책이나 믿을 만한 자료로 꼭 다시 확인해요.</div>
    <h4>🌱 씨앗이 싹 트려면</h4><ul><li><b>물</b> — 씨앗이 물을 흡수해 부풀어야 싹 트기 시작해요. 바닥지가 마르면 멈추고, 물에 잠길 만큼 많으면 공기가 부족해 썩거나 곰팡이가 생길 수 있어요.</li>
    <li><b>알맞은 온도</b> — 무씨는 교실 온도 정도에서 잘 싹 트는 편이에요. 너무 춥거나 더우면 늦어지거나 싹 트지 않을 수 있어요.</li>
    <li><b>공기(산소)</b> — 뚜껑은 마르지 않게 덮되, 물이 고이지 않게 해요.</li>
    <li><b>빛</b> — 싹 트는 데 꼭 필요하지는 않지만, 싹 튼 뒤 줄기와 떡잎의 모습에 영향을 줄 수 있어요. (조작변인으로 탐구해 볼 만해요)</li></ul>
    <h4>📏 길이 재는 법 (0.1cm = 1mm 단위)</h4><ul><li>뿌리는 굽어 있어서 자를 바로 대기 어려워요. <b>실을 뿌리 모양대로 얹고</b> 끝을 표시한 뒤, 실을 펴서 자로 재요.</li>
    <li>씨앗(껍질) 끝에서 뿌리 끝까지 재요. 기준을 모둠이 정하고 날마다 같게 해요.</li><li>뿌리털은 길이에 넣지 않아요. 돋보기로 보이는지만 기록해요.</li>
    <li>줄기(배축)는 떡잎 아래부터 뿌리가 시작되는 곳까지예요.</li></ul>
    <h4>📷 사진 찍는 법</h4><ul><li>뚜껑을 열고 <b>위에서 수직으로</b>, 자를 옆에 두고 찍어요.</li><li>날마다 같은 위치, 같은 밝기에서 찍으면 비교하기 좋아요.</li><li>라벨(조건 이름)이 사진에 함께 나오게 해요.</li></ul>
    <h4>💧 물 주기</h4><ul><li>주사기로 바닥지 가장자리에 천천히 줘요. 씨앗 위에 바로 쏘면 씨앗이 움직여요.</li><li>금요일에는 주말 동안 마르지 않게 계획한 만큼 더 줘요.</li><li>실제로 준 양은 계획과 달라도 <b>그대로</b> 적어요. 그게 정직한 데이터예요.</li></ul>
    <h4>🦠 이럴 땐 이렇게</h4><div class="tbl-wrap"><table class="tbl"><tr><th>상황</th><th>할 일</th></tr>
      <tr><td class="l">곰팡이가 피었어요</td><td class="l">사진을 찍고 기록에 ‘곰팡이’를 표시해요. 설계서의 ‘분석에서 뺄 기준’에 해당하면 제외를 체크해요. 만진 뒤 손을 씻어요.</td></tr>
      <tr><td class="l">바닥지가 바싹 말랐어요</td><td class="l">바닥지 상태를 ‘마름’으로 기록하고, 계획의 추가량만큼 물을 준 뒤 그 양도 적어요.</td></tr>
      <tr><td class="l">하루를 빠뜨렸어요</td><td class="l">지난 날짜를 지어내서 채우지 않아요. 빠진 날은 빈칸으로 두고 보고서 한계에 적어요.</td></tr>
      <tr><td class="l">싹 튼 기준이 헷갈려요</td><td class="l">뿌리가 껍질 밖으로 <b>눈에 보이게</b> 나오면 싹 튼 것으로 정하는 경우가 많아요. 모둠 기준을 설계서에 적어요.</td></tr></table></div></div>`;
};
VIEWS.docs = function () {
  const D = REPORT.data;
  V().innerHTML = `<div class="sec"><h3>내 활동 현황</h3><div class="lead">모든 활동의 진행 상황이에요. 줄을 누르면 그 활동으로 가요. 모든 내용은 쓰는 즉시 자동 저장돼요.</div>
    ${STAGES.map(st => `<div class="fl" style="margin-top:14px">${st.n}단계 · 싹틔움 무씨 발아 ${esc(st.t)}</div><div class="tbl-wrap"><table class="tbl"><tr><th style="width:70px">번호</th><th>활동</th><th style="width:110px">상태</th></tr>
      ${st.items.map(([r, t]) => `<tr style="cursor:pointer" onclick="location.hash='${r}'"><td>${ROUTE_NO[r]}</td><td class="l"><b>${esc(t)}</b></td><td>${itemDone(r) ? '<span class="tag ok">완료</span>' : '<span class="tag wait">진행 전</span>'}</td></tr>`).join('')}</table></div>`).join('')}
    <div class="kv" style="margin-top:14px"><dt>탐구 설계서</dt><dd>${PLAN.locked_at ? '제출 ' + esc(PLAN.locked_at) : '작성 중'}</dd><dt>관찰</dt><dd>${recDates().length}일 · 사진 ${PHOTOS.length}장</dd><dt>결과 보고서</dt><dd>${REPORT.submitted_at ? '제출 ' + esc(REPORT.submitted_at) : '작성 중'}</dd><dt>AI 활용</dt><dd>${AI.log.length}회</dd></div></div>`;
};

/* ---------------- 1-1 모둠 구성과 연구 약속 ---------------- */
const ETHICS = [
  ['데이터를 지어내거나 고치지 않아요', '빠진 날은 빈칸으로 두고, 실제로 잰 값만 적어요.'],
  ['개인정보를 지켜요', '실명 대신 별명, 얼굴·이름표가 나온 사진은 올리지 않아요.'],
  ['AI는 참고만 해요', 'AI 답을 그대로 옮기지 않고, 우리 데이터로 확인한 뒤 우리 말로 써요.'],
  ['생명과 안전을 존중해요', '씨앗을 함부로 버리지 않고, 곰팡이 접시는 장갑을 끼고 다뤄요.'],
  ['함께 탐구해요', '역할을 나누고 돌아가며 맡으며, 친구의 의견을 존중해요.'],
];
VIEWS.team = function () {
  const D = REPORT.data, n = ETHICS.filter((_, i) => D['eth_' + i] === '1').length;
  V().innerHTML = `<div id="designPage" data-ids="sec-members">${docHead({ title: '1-1 모둠 구성과 연구 약속', status: itemDone('team') ? '<span class="tag ok">완료</span>' : '<span class="tag wait">작성 중</span>', done: 0, total: 0, acts: '' })}
    ${designSections()['sec-members']}
    <section class="sec"><h3>연구 윤리 약속 <span class="tag ${n === ETHICS.length ? 'ok' : 'wait'}">${n}/${ETHICS.length}</span></h3><div class="lead">모둠원 모두 읽고 함께 약속해요.</div>
      <div class="check-list">${ETHICS.map(([t, h], i) => `<label class="ck ${D['eth_' + i] === '1' ? 'on' : ''}"><input type="checkbox" data-r="eth_${i}" ${D['eth_' + i] === '1' ? 'checked' : ''}><span><b>${esc(t)}</b><small>${esc(h)}</small></span></label>`).join('')}</div>
      ${fl('우리 모둠 이름의 뜻이나 탐구 다짐 (선택)')}${rta('team_motto', '예: 새싹연구소 — 작은 씨앗의 변화도 놓치지 않는 꼼꼼한 연구팀', 2)}</section></div>`;
  $$('.ck input').forEach(c => c.addEventListener('change', () => c.closest('.ck').classList.toggle('on', c.checked)));
  bindDesign(); $('.prog')?.remove();
};

/* ---------------- 1-8 AI 설계 점검 · 제출 ---------------- */
VIEWS.check = function () {
  const P = PLAN, L = !!P.locked_at, [d, t, ch] = designProgress();
  const names = { 'sec-members': ['모둠원과 역할', 'team'], 'sec-problem': ['문제 인식', 'problem'], 'sec-hypo': ['가설 설정', 'problem'], 'sec-mat': ['준비물', 'plan'], 'sec-var': ['변인 통제', 'vars'], 'sec-design': ['실험 설계', 'plan'] };
  const issues = designIssues();
  const rv = jget('aidz_json', null);
  V().innerHTML = `${docHead({ title: '1-8 AI 설계 점검 · 제출', status: L ? '<span class="tag ok">제출함</span>' : '<span class="tag wait">점검 중</span>', done: d, total: t,
      acts: `${L ? '' : '<button class="btn navy" id="submitD">설계서 제출하기</button>'}<button class="btn round" onclick="print()">인쇄 / PDF</button>` })}
    ${L ? `<div class="tip">설계서를 ${esc(P.locked_at)}에 제출했어요. 이제 <a href="#setup">2단계 실험 세팅</a>으로 가요.</div>` : '<div class="tip">제출하기 전에 <b>① 자동 점검</b>과 <b>② AI 루브릭 점검</b>을 받고, 고친 점을 <b>③ 반영 기록</b>에 적어요. 제출해야 관찰 기록을 시작할 수 있어요.</div>'}
    <div class="sec"><h3>① 자동 점검 <span class="tag ${issues.length ? 'wait' : 'ok'}">${issues.length ? issues.length + '개 확인 필요' : '모두 통과'}</span></h3>
      <div class="ck-grid">${Object.entries(ch).map(([id, arr]) => `<a class="ckc ${arr.every(Boolean) ? 'ok' : ''}" href="#${names[id][1]}"><b>${names[id][0]}</b><span>${arr.filter(Boolean).length}/${arr.length}</span></a>`).join('')}</div>
      ${issues.length ? `<ul class="issues">${issues.map(x => `<li><a href="#${x[1]}">${esc(x[0])}</a></li>`).join('')}</ul>` : ''}</div>
    <div class="sec"><h3>② AI 루브릭 점검 <span class="mai">AI</span></h3><div class="lead">설계서를 7가지 기준으로 살펴보고, 고칠 곳을 <b>질문</b>으로 알려 줘요. 고친 문장을 대신 써 주지는 않아요.</div>
      <div class="row"><button class="btn pri" id="aiDesign" ${L ? 'disabled' : ''}>🤖 AI에게 설계서 점검 받기</button><span class="muted small">${aiLine()}</span></div>
      <div id="aiDzOut">${rv ? designReviewHTML(rv) : ''}</div></div>
    <div class="sec"><h3>③ 점검 반영 기록</h3><div class="lead">AI와 자동 점검을 보고 <b>무엇을 고쳤는지, 고치지 않았다면 왜인지</b> 적어요. 보고서의 ‘AI 활용’에 쓰여요.</div>
      ${rta('dz_reflect', '예: AI가 반복 수가 부족하다고 해서 조건마다 접시를 2개로 늘렸다. 측정 기준은 이미 정해서 그대로 두었다.', 3)}</div>
    <div class="sec"><h3>탐구 설계서 미리보기</h3>${designDocHTML()}</div>`;
  $('#aiDesign').onclick = async () => {
    const out = $('#aiDzOut'); out.innerHTML = aiWait('설계서를 읽고 있어요…');
    try { const r = await askAI('design', { context: planText() });
      const j = r.fallback ? localDesignReview() : (r.json || { items: [], strengths: [], priority: r.text });
      if (r.fallback) j._local = true; jset('aidz_json', j); saveRepNow(); out.innerHTML = designReviewHTML(j); }
    catch (e) { out.innerHTML = `<div class="tip warn">${esc(e.message)}</div>`; }
  };
  const sb = $('#submitD'); if (sb) sb.onclick = async () => {
    if (SAMPLE_MODE) return toast('샘플에서는 제출할 수 없어요.');
    if (issues.length && !confirm(`자동 점검에서 ${issues.length}개를 확인해야 해요. 그래도 제출할까요?`)) return;
    if (!confirm(`설계서를 제출할까요? (${d}/${t}칸 작성)\n제출한 뒤에는 고칠 수 없고, 관찰 기록을 시작할 수 있어요.`)) return;
    await savePlanNow(); await saveRepNow();
    try { const r = await api('/api/plan/lock', { method: 'POST' }); PLAN = r; ensurePlan(); toast('설계서를 제출했어요. 이제 실험 세팅을 해요!'); route(); }
    catch (e) { toast(e.message); alert(e.message); }
  };
};
function designIssues() {
  const P = PLAN, H = P.hypothesis || {}, D = P.design || {}, out = [];
  if (!filled(P.question)) out.push(['탐구 질문을 적어요.', 'problem']);
  else if (P.variable && !P.question.includes(P.variable.replace(/의?\s*양$/, ''))) out.push(['탐구 질문에 조작변인(' + P.variable + ')이 드러나지 않아요.', 'problem']);
  if (!filled(H.ifPart) || !filled(H.thenPart)) out.push(['가설을 “만약 ~하면 ~할 것이다”로 완성해요.', 'problem']);
  if (!filled(H.reason)) out.push(['가설의 근거를 적어요.', 'problem']);
  if (P.conditions.length < 2) out.push(['조건이 2개 이상이어야 해요.', 'vars']);
  if (P.conditions.filter(c => c.isBase).length !== 1) out.push(['기준 조건을 하나만 골라요.', 'vars']);
  if (P.conditions.some(c => !filled(c.name))) out.push(['이름이 빈 조건이 있어요.', 'vars']);
  (P.ctrl || []).filter(c => c.on && clashes(c.name)).forEach(c => out.push([`통제변인 ‘${c.name}’이(가) 조작변인과 겹쳐요.`, 'vars']));
  if ((P.ctrl || []).filter(c => c.on).length < 3) out.push(['통제변인을 3개 이상 정해요.', 'vars']);
  if (!(P.dep || []).length) out.push(['종속변인을 하나 이상 골라요.', 'vars']);
  if (!filled(P.depHow)) out.push(['‘싹 텄다’의 기준과 길이 재는 방법을 정해요.', 'vars']);
  if ((Number(P.seedsPerDish) || 0) < 10) out.push(['접시 하나의 씨앗을 10알 이상으로 하면 결과가 덜 흔들려요.', 'plan']);
  if (!filled(D.startDate)) out.push(['씨앗 놓는 날을 정해요.', 'plan']);
  if (!P.conditions.every(c => c.water != null) && P.waterRule.base == null) out.push(['날마다 줄 물의 양을 정해요.', 'plan']);
  if (!filled(P.exclude)) out.push(['분석에서 뺄 데이터 기준을 미리 정해요.', 'plan']);
  if (!filled(D.safety)) out.push(['안전과 위생 수칙을 적어요.', 'plan']);
  return out;
}
function designDocHTML() {
  const P = PLAN, H = P.hypothesis, D = P.design;
  return `<div class="docprev"><div class="kv"><dt>모둠</dt><dd>${esc(ME.group.nickname)} — ${P.members.filter(m => m.name).map(m => esc(m.name) + '(' + esc(m.role) + ')').join(', ') || '–'}</dd>
    <dt>탐구 질문</dt><dd><b>${esc(P.question || '–')}</b></dd><dt>가설</dt><dd>${esc(H.ifPart || '')} ${esc(H.thenPart || '')}<div class="small muted">근거: ${esc(H.reason || '–')}</div></dd>
    <dt>조작변인</dt><dd>${esc(P.variable || '–')} : ${P.conditions.map(c => esc(c.name) + (c.water != null ? ` ${c.water}mL` : '') + (c.isBase ? ' <span class="tag base">기준</span>' : '')).join(' · ')}</dd>
    <dt>종속변인</dt><dd>${(P.dep || []).map(k => DEP[k]?.[0]).join(', ') || '–'}<div class="small muted">${esc(P.depHow || '')}</div></dd>
    <dt>통제변인</dt><dd>${(P.ctrl || []).filter(c => c.on && c.name).map(c => esc(c.name)).join(', ') || '–'}</dd>
    <dt>규모</dt><dd>조건 ${P.conditions.length} × 접시 ${D.dishes || 1} × 씨앗 ${P.seedsPerDish || '–'}알 · ${D.startDate ? fmtDate(D.startDate) : '–'}부터 ${D.days || '–'}일</dd>
    <dt>과정</dt><dd><ol style="margin:0;padding-left:18px">${(D.procedure || []).filter(filled).map(x => `<li>${esc(x)}</li>`).join('')}</ol></dd>
    <dt>측정</dt><dd>${esc(D.measure || '–')}</dd><dt>제외 기준</dt><dd>${esc(P.exclude || '–')}</dd><dt>안전</dt><dd>${esc(D.safety || '–')}</dd></div></div>`;
}
function layoutSVG() {
  const P = PLAN, reps = Math.max(1, Math.min(5, Number(P.design?.dishes) || 1)), conds = P.conditions, n = conds.length;
  if (!n) return '';
  const w = 120, h = 86, gx = 18, gy = 16, W = Math.max(360, reps * (w + gx) + 120), H = n * (h + gy) + 30;
  const seeds = Math.min(30, Number(P.seedsPerDish) || 10), cols = Math.ceil(Math.sqrt(seeds * 1.5));
  return `<svg viewBox="0 0 ${W} ${H}" class="layout" role="img" aria-label="접시 배치도">${conds.map((c, i) => `<g>
    <text x="0" y="${i * (h + gy) + h / 2 + 5}" font-size="13" font-weight="700" fill="${condColor(i)}">${esc((c.name || (i + 1) + '번').slice(0, 7))}</text>
    ${Array.from({ length: reps }, (_, k) => { const x = 100 + k * (w + gx), y = i * (h + gy);
      const dots = Array.from({ length: seeds }, (_, j) => `<circle cx="${x + 12 + (j % cols) * ((w - 24) / Math.max(1, cols - 1))}" cy="${y + 26 + Math.floor(j / cols) * 12}" r="2.6" fill="#8b5e34"/>`).join('');
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#f6faff" stroke="${condColor(i)}" stroke-width="2"/>${dots}<text x="${x + w / 2}" y="${y + h - 8}" text-anchor="middle" font-size="10.5" fill="#33415c">${esc((c.name || '').slice(0, 5))}-${k + 1}${c.water != null ? ' · ' + c.water + 'mL' : ''}</text>`; }).join('')}</g>`).join('')}
    <text x="100" y="${H - 6}" font-size="11" fill="#5c6b84">씨앗 ${seeds}알/접시 · 모든 접시를 같은 장소에 나란히 · 자리를 날마다 바꾸지 않아요</text></svg>`;
}

/* =====================================================================
   1차시 탐구 설계서
   ===================================================================== */
function designProgress() {
  const P = PLAN, H = P.hypothesis || {}, D = P.design || {};
  const checks = {
    'sec-members': [(P.members || []).filter(m => filled(m.name)).length >= 1, (P.members || []).every(m => !filled(m.name) || filled(m.task))],
    'sec-problem': [filled(P.problem?.observe), filled(P.problem?.wonder), filled(P.question)],
    'sec-hypo': [filled(H.ifPart) && filled(H.thenPart), filled(H.reason), filled(H.predict)],
    'sec-mat': [(P.materials || []).filter(m => m.have).length >= Math.ceil((P.materials || []).length / 2)],
    'sec-var': [filled(P.variable), P.conditions.length >= 2 && P.conditions.every(c => filled(c.name)) && P.conditions.filter(c => c.isBase).length === 1, (P.dep || []).length > 0, (P.ctrl || []).filter(c => c.on && filled(c.how)).length >= 3],
    'sec-design': [filled(D.startDate), filled(P.seedsPerDish) && filled(D.days), P.conditions.every(c => c.water != null) || P.waterRule.base != null, (D.procedure || []).filter(filled).length >= 3, filled(D.measure), filled(P.exclude)],
  };
  const all = Object.values(checks).flat();
  return [all.filter(Boolean).length, all.length, checks];
}
function refreshDesignMeta() {
  if (!$('#designPage')) return;
  const [, , ch] = designProgress(), ids = ($('#designPage').dataset.ids || '').split(',').filter(Boolean);
  if (ids.length) { const all = ids.flatMap(id => ch[id]); setProg(all.filter(Boolean).length, all.length); }
  $$('.sec-chips a').forEach(a => { const c = ch[a.getAttribute('href').slice(1)]; a.classList.toggle('ok', !!c && c.every(Boolean)); });
  const sb = $('#sumbox'); if (sb) sb.innerHTML = designSummary();
  const ly = $('#layout'); if (ly) ly.innerHTML = layoutSVG();
}
function designSummary() {
  const P = PLAN, D = P.design, n = P.conditions.length, dishes = n * (Number(D.dishes) || 1), seeds = dishes * (Number(P.seedsPerDish) || 0);
  let end = '–'; if (D.startDate && D.days) { const t = new Date(D.startDate + 'T00:00:00'); t.setDate(t.getDate() + Number(D.days)); end = fmtDate(t.toISOString().slice(0, 10)); }
  return `<div>조건 수<b>${n}개</b></div><div>필요한 접시<b>${dishes}개</b></div><div>필요한 씨앗<b>${seeds}알</b></div><div>관찰 끝나는 날<b>${end}</b></div>`;
}
function designSections() {
  const P = PLAN, L = !!P.locked_at, W = isWaterVar(), unit = P.unit || '';
  return {
    'sec-members': `<section class="sec" id="sec-members"><h3>모둠원과 역할</h3><div class="lead">함께 탐구할 친구와 맡을 역할을 정해요. 역할은 날마다 돌아가며 맡아도 좋아요.</div>
    <div class="ed-head mem"><span>이름</span><span>역할</span><span>맡은 일</span><span></span></div>
    ${P.members.map((m, i) => `<div class="ed-row mem">${pin(`members.${i}.name`, 'placeholder="이름 또는 번호"')}
      <select class="in" data-p="members.${i}.role" ${DIS()}>${ROLES.map(r => `<option ${m.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
      <span class="task">${pin(`members.${i}.task`, 'placeholder="예: 날마다 싹 튼 수 세기, 사진 찍기"')}</span>${xbtn(`data-del="members.${i}"`)}</div>`).join('')}
    ${L ? '' : '<button class="addrow" data-add="members">+ 모둠원 추가</button>'}
    <div class="fh" style="margin-top:8px">역할 예: 모둠장(진행·시간 관리) · 기록(입력) · 측정(길이 재기) · 사진 · 물 관리 · 자료 조사</div>
  </section>`,
    'sec-problem': `<section class="sec" id="sec-problem"><h3>① 문제 인식</h3><div class="lead">무엇을 보고 궁금해졌는지에서 출발해요.</div>
    ${fl('관찰한 현상이나 경험', '예: 화분에 물을 너무 많이 줬더니 싹이 잘 안 났다, 콩나물은 어두운 곳에서 키운다')}${pta('problem.observe', '내가 보거나 겪은 일을 적어요')}
    ${fl('궁금한 점', '관찰에서 생긴 궁금증을 자유롭게')}${pta('problem.wonder', '왜 그럴까? ~하면 어떻게 될까?')}
    ${fl('탐구 질문', '“○○에 따라 무씨의 △△은(는) 어떻게 달라질까?” 꼴로 쓰면 변인이 잘 드러나요')}${pin('question', 'placeholder="예: 물의 양에 따라 무씨의 발아율과 뿌리 길이는 어떻게 달라질까?"')}
    ${L ? '' : '<button class="helper" id="helpQ">✨ 변인으로 질문 문장 만들어 보기</button>'}
    ${fl('이 탐구가 왜 의미 있을까? (선택)')}${pta('problem.why', '예: 텃밭에서 씨앗을 뿌릴 때 물을 얼마나 줘야 할지 알 수 있다', 2)}
  </section>`,
    'sec-hypo': `<section class="sec" id="sec-hypo"><h3>② 가설 설정</h3><div class="lead">탐구 질문에 대한 잠정적인 답이에요. 실험으로 확인할 수 있게 써요.</div>
    <div class="grid2"><div>${fl('만약 ~하면 (조작변인)')}${pin('hypothesis.ifPart', 'placeholder="예: 물의 양이 보통보다 많거나 적으면"')}</div>
      <div>${fl('~할 것이다 (종속변인)')}${pin('hypothesis.thenPart', 'placeholder="예: 발아율이 낮고 뿌리가 짧을 것이다"')}</div></div>
    ${fl('가설의 근거', '배경지식, 경험, 조사한 자료를 바탕으로')}${pta('hypothesis.reason', '예: 씨앗이 싹 트려면 물이 필요하지만 물이 너무 많으면 공기가 부족하다고 배웠다')}
    ${fl('예상 결과', '조건마다 어떤 결과가 나올지, 그래프를 그린다면 어떤 모양일지')}${pta('hypothesis.predict', '예: 보통 > 적게 > 많이 순으로 뿌리가 길 것이다')}
    <div class="tip">가설은 틀려도 괜찮아요. 데이터로 <b>지지되는지 아닌지</b>를 확인하는 것이 탐구예요.</div>
  </section>`,
    'sec-mat': `<section class="sec" id="sec-mat"><h3>① 준비물</h3><div class="lead">무씨 키우기에 필요한 것을 미리 넣어 두었어요. 준비되면 체크하고, 수량과 용도는 우리 실험에 맞게 고쳐요.</div>
    <div class="ed-head mat"><span>✓</span><span>준비물</span><span>수량</span><span>용도</span><span></span></div>
    ${P.materials.map((m, i) => `<div class="ed-row mat ${m.have ? '' : 'off'}"><input type="checkbox" data-p="materials.${i}.have" ${m.have ? 'checked' : ''} ${DIS()}>
      ${pin(`materials.${i}.name`)}<span class="qty">${pin(`materials.${i}.qty`, 'placeholder="수량"')}</span><span class="use">${pin(`materials.${i}.use`, 'placeholder="어디에 쓰나요?"')}</span>${xbtn(`data-del="materials.${i}"`)}</div>`).join('')}
    ${L ? '' : '<button class="addrow" data-add="materials">+ 준비물 추가</button>'}
  </section>`,
    'sec-var': `<section class="sec" id="sec-var"><h3>변인 통제</h3><div class="lead">공정한 실험은 <b>한 가지만 바꾸고</b>, 나머지는 모두 같게 하는 거예요.</div>
    ${fl('조작변인 (일부러 바꾸는 것)')}
    <div class="grid2"><div><select class="in" id="varPreset" ${DIS()}>${Object.keys(VAR_PRESETS).map(k => `<option ${P.variable === k ? 'selected' : ''}>${k}</option>`).join('')}<option value="__" ${VAR_PRESETS[P.variable] ? '' : 'selected'}>직접 입력</option></select></div>
      <div class="grid2" style="gap:8px">${pin('variable', 'placeholder="조작변인 이름"')}${pin('unit', 'placeholder="단위 (예: mL)"')}</div></div>
    ${fl('조건 (조작변인의 수준)', `2~6개 · 하나는 <b>기준 조건(대조군)</b>으로 골라요. 선생님이 모든 모둠의 기준 조건을 모아 비교해요.${W ? '' : ' 조작변인이 물이 아니어도 날마다 줄 물의 양은 적어요.'}`)}
    <div class="ed-head cnd ${W ? 'water' : ''}"><span>조건 이름</span>${W ? '' : `<span>설정값 ${unit ? '(' + esc(unit) + ')' : ''}</span>`}<span>매일 줄 물 (mL)</span><span>기준</span><span>메모</span><span></span></div>
    ${P.conditions.map((c, i) => `<div class="ed-row cnd ${W ? 'water' : ''}">${pin(`conditions.${i}.name`, `placeholder="${i + 1}번째 조건"`)}
      ${W ? '' : pin(`conditions.${i}.value`, 'placeholder="예: 호일로 감쌈"')}
      ${pin(`conditions.${i}.water`, 'type="number" step="0.1" min="0" placeholder="mL"')}
      <label style="display:flex;gap:5px;align-items:center;font-size:13px;font-weight:700"><input type="radio" name="base" data-base="${i}" ${c.isBase ? 'checked' : ''} ${DIS()}>기준</label>
      <span class="cnote">${pin(`conditions.${i}.note`, 'placeholder="예: 바닥지가 촉촉할 정도"')}</span>${xbtn(`data-del="conditions.${i}"`)}</div>`).join('')}
    ${L ? '' : '<button class="addrow" data-add="conditions">+ 조건 추가</button>'}
    ${W ? '<div class="tip">물의 양을 정할 때: 사각접시와 바닥지 크기에 따라 알맞은 양이 달라요. 바닥지가 <b>촉촉하지만 물이 고이지 않는 양</b>을 먼저 시험해 보고 ‘보통’으로 정하면 좋아요.</div>' : ''}

    ${fl('종속변인 (결과로 측정하는 것)', '여러 개 골라도 돼요. 고른 것만 관찰 기록 화면에 나와요.')}
    <div class="dep-grid">${Object.entries(DEP).map(([k, [n, h]]) => `<label class="dep ${depOn(k) ? 'on' : ''}"><input type="checkbox" data-dep="${k}" ${depOn(k) ? 'checked' : ''} ${DIS()}><span><b>${n}</b><small>${h}</small></span></label>`).join('')}</div>
    ${fl('측정 기준과 방법', '언제 ‘싹 텄다’고 볼지, 길이는 어디부터 어디까지 잴지 모둠 기준을 정해요')}${pta('depHow', '예: 뿌리가 껍질 밖으로 1mm 이상 나오면 싹 튼 것으로 본다. 뿌리 길이는 껍질 끝에서 뿌리 끝까지 실로 잰다.')}

    ${fl('통제변인 (같게 하는 것)', '같게 할 것을 체크하고 어떻게 같게 할지 구체적으로 적어요. 조작변인과 같은 항목은 체크를 풀어요.')}
    <div class="ed-head ctl"><span>✓</span><span>같게 할 것</span><span>어떻게 같게 할까?</span><span></span></div>
    ${P.ctrl.map((c, i) => { const clash = clashes(c.name);
      return `<div class="ed-row ctl ${c.on ? '' : 'off'}"><input type="checkbox" data-p="ctrl.${i}.on" ${c.on ? 'checked' : ''} ${DIS()}>
      <span>${pin(`ctrl.${i}.name`)}${clash && c.on ? '<div class="fh" style="color:#b45309;margin:2px 0 0">⚠ 조작변인과 겹쳐요. 체크를 풀어요.</div>' : ''}</span><span class="how">${pin(`ctrl.${i}.how`)}</span>${xbtn(`data-del="ctrl.${i}"`)}</div>`; }).join('')}
    ${L ? '' : '<button class="addrow" data-add="ctrl">+ 통제변인 추가</button>'}
  </section>`,
    'sec-design': `<section class="sec" id="sec-design"><h3>② 실험 설계</h3><div class="lead">언제, 어디서, 몇 개로, 어떤 순서로 할지 정해요.</div>
    <div class="grid3">
      <div>${fl('씨앗 놓는 날 (0일차)')}${pin('design.startDate', 'type="date"')}</div>
      <div>${fl('관찰 기간 (일)')}${pin('design.days', 'type="number" min="1" max="30"')}</div>
      <div>${fl('접시 하나의 씨앗 수')}${pin('seedsPerDish', 'type="number" min="1" max="200"')}</div>
      <div>${fl('조건마다 접시 수 (반복)')}${pin('design.dishes', 'type="number" min="1" max="5"')}</div>
      <div>${fl('두는 장소')}${pin('design.place', 'placeholder="예: 과학실 뒤 선반 (그늘)"')}</div>
      <div>${fl('관찰·물 주는 시각')}${pin('design.time', 'placeholder="예: 매일 아침 8:30"')}</div>
    </div>
    <div class="sumbox" id="sumbox">${designSummary()}</div>
    ${fl('접시 배치도 (자동)', '조건 × 반복만큼 접시를 나란히 둬요. 라벨에 이 이름을 그대로 써요.')}<div id="layout">${layoutSVG()}</div>
    <div class="tip">씨앗 수가 너무 적으면 한두 개의 차이에도 결과가 크게 흔들려요. 접시 하나에 <b>10알 이상</b>을 권해요.</div>

    ${fl('물 주기 규칙', '모든 양은 직접 정해요. 실제로 준 양은 날마다 기록해요.')}
    <div class="grid3">
      <div>${fl('기본으로 주는 양 (mL)')}${pin('waterRule.base', 'type="number" step="0.1" min="0"')}</div>
      <div>${fl('말랐을 때 더 주는 양 (mL)')}${pin('waterRule.extra', 'type="number" step="0.1" min="0"')}</div>
      <div>${fl('금요일(주말 전)에 더 주는 양 (mL)')}${pin('waterRule.weekendExtra', 'type="number" step="0.1" min="0"')}</div>
    </div>
    ${fl('물 주는 방법')}${pin('waterRule.note', 'placeholder="예: 주사기로 바닥지 가장자리에 천천히"')}

    ${fl('실험 과정', '순서대로 적어요. 기본 과정을 우리 실험에 맞게 고쳐요.')}
    ${P.design.procedure.map((s, i) => `<div class="ed-row proc"><span class="no">${i + 1}</span>${pin(`design.procedure.${i}`)}${xbtn(`data-del="design.procedure.${i}"`)}</div>`).join('')}
    ${L ? '' : '<button class="addrow" data-add="design.procedure">+ 과정 추가</button>'}

    ${fl('측정·기록 방법', '무엇을, 무엇으로, 몇 번 잴지')}${pta('design.measure', '예: 매일 싹 튼 수를 세고, 싹 튼 씨앗의 뿌리를 실과 자로 0.1cm 단위까지 잰다. 온습도계 값을 적고 접시마다 사진을 찍는다.')}
    ${fl('분석에서 뺄 데이터 기준', '실험 전에 미리 정해야 공정해요')}${pta('exclude', '예: 곰팡이가 접시의 절반 이상 덮은 경우, 바닥지가 완전히 마른 경우', 2)}
    ${fl('안전과 위생')}${pta('design.safety', '예: 곰팡이가 핀 접시는 맨손으로 만지지 않고, 실험 뒤 손을 씻는다. 남은 씨앗은 먹지 않는다.', 2)}
  </section>`
  };
}
// 설계 단계 한 화면: 제목 + 진행률 + 고른 섹션
function designPage(route, ids, title, lead) {
  const P = PLAN, L = !!P.locked_at, [, , ch] = designProgress(), S2 = designSections();
  const all = ids.flatMap(id => ch[id]), d = all.filter(Boolean).length;
  V().innerHTML = `<div id="designPage" data-ids="${ids.join(',')}">
  ${docHead({ title: `${ROUTE_NO[route]} ${title}`, status: L ? '<span class="tag ok">설계서 제출함</span>' : '<span class="tag wait">작성 중</span>', done: d, total: all.length,
    acts: `<a class="btn round" href="#check">설계서 전체 보기</a>` })}
  <div class="tip">${lead} ${L ? `<br><b>설계서를 ${esc(P.locked_at)}에 제출했어요.</b> 고쳐야 하면 선생님께 말씀드려요.` : '쓰는 즉시 자동 저장돼요.'}</div>
  ${ids.map(id => S2[id]).join('\n')}</div>`;
  bindDesign();
}
VIEWS.problem = () => designPage('problem', ['sec-problem', 'sec-hypo'], '문제 인식과 가설', '관찰에서 궁금증을 찾고, 실험으로 확인할 수 있는 <b>탐구 질문</b>과 <b>가설</b>을 세워요. <a href="#tutor">AI 문답 튜터</a>와 먼저 이야기해 보면 좋아요.');
VIEWS.vars = () => designPage('vars', ['sec-var'], '변인 통제', '공정한 실험의 핵심이에요. <b>한 가지만 바꾸고(조작변인)</b>, 결과를 <b>재고(종속변인)</b>, 나머지는 <b>모두 같게(통제변인)</b> 해요.');
VIEWS.plan = () => designPage('plan', ['sec-mat', 'sec-design'], '준비물과 실험 설계', '무엇으로, 언제, 어디서, 몇 개로, 어떤 순서로 할지 정해요. 아래에 접시 배치도가 자동으로 그려져요.');
function bindDesign() {
  const v = V();
  v.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    const k = b.dataset.add, arr = getP(k);
    if (k === 'members') { if (arr.length >= 6) return toast('모둠원은 6명까지예요.'); arr.push({ name: '', role: ROLES[arr.length % ROLES.length], task: '' }); }
    if (k === 'materials') arr.push({ name: '', qty: '', use: '', have: false });
    if (k === 'ctrl') arr.push({ name: '', how: '', on: true });
    if (k === 'design.procedure') arr.push('');
    if (k === 'conditions') { if (arr.length >= 6) return toast('조건은 6개까지예요.'); const ids = arr.map(c => +String(c.id).slice(1) || 0); arr.push({ id: 'c' + (Math.max(0, ...ids) + 1), name: '', value: '', water: null, isBase: false, note: '' }); }
    planDirty(); rerender();
  });
  v.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const path = b.dataset.del.split('.'), i = +path.pop(), arr = getP(path.join('.'));
    if (path[0] === 'conditions' && arr.length <= 2) return toast('조건은 2개 이상이어야 해요.');
    const wasBase = arr[i]?.isBase; arr.splice(i, 1); if (wasBase && arr[0]) arr[0].isBase = true;
    planDirty(); rerender();
  });
  v.querySelectorAll('[data-base]').forEach(r => r.onchange = () => { PLAN.conditions.forEach((c, j) => c.isBase = j === +r.dataset.base); planDirty(); });
  v.querySelectorAll('[data-dep]').forEach(c => c.onchange = () => {
    const k = c.dataset.dep; PLAN.dep = PLAN.dep.filter(x => x !== k); if (c.checked) PLAN.dep.push(k); c.closest('.dep').classList.toggle('on', c.checked); planDirty(); });
  const vp = $('#varPreset'); if (vp) vp.onchange = () => {
    const k = vp.value; if (k === '__') { PLAN.variable = ''; PLAN.unit = ''; planDirty(); return rerender(); }
    const pr = VAR_PRESETS[k];
    if (PLAN.conditions.some(c => filled(c.name)) && !confirm(`조건을 ‘${k}’ 예시로 바꿀까요? 지금 적은 조건 이름은 바뀌어요.`)) { vp.value = VAR_PRESETS[PLAN.variable] ? PLAN.variable : '__'; return; }
    PLAN.variable = k; PLAN.unit = pr.unit;
    const old = PLAN.conditions;
    PLAN.conditions = pr.conds.map(([n, val], i) => ({ id: 'c' + (i + 1), name: n, value: val, water: old[i]?.water ?? null, isBase: i === pr.base, note: '' }));
    PLAN.ctrl.forEach(c => { c.on = !clashes(c.name); });
    planDirty(); rerender();
  };
  const hq = $('#helpQ'); if (hq) hq.onclick = () => {
    const deps = (PLAN.dep || []).filter(k => k !== 'speed').map(k => DEP[k][0]);
    const joined = deps.length ? deps.reduce((acc, d, i) => i === 0 ? d : acc + josa(acc, '과', '와') + ' ' + d, '') : '△△';
    const q = `${PLAN.variable || '○○'}에 따라 무씨의 ${joined}${josa(joined, '은', '는')} 어떻게 달라질까?`;
    if (filled(PLAN.question) && !confirm('지금 적은 탐구 질문을 바꿀까요?\n\n' + q)) return;
    PLAN.question = q; planDirty(); rerender();
  };
}
function rerender() { const y = scrollY; route(); scrollTo(0, y); }

/* =====================================================================
   2차시 실험 세팅
   ===================================================================== */
VIEWS.setup = function () {
  if (!PLAN.locked_at) return needDesign('실험 세팅');
  const D = REPORT.data, n = SETUP_ITEMS.filter((_, i) => D['su_' + i] === '1').length, sub = !!REPORT.submitted_at;
  const sd = PLAN.design.startDate || todayKST();
  const pics = PHOTOS.filter(p => p.date === sd);
  V().innerHTML = `${docHead({ title: '2-1 실험 세팅', status: D.su_done === '1' ? '<span class="tag ok">완료</span>' : '<span class="tag wait">준비 중</span>', done: n, total: SETUP_ITEMS.length,
      acts: `<button class="btn navy" id="suDone" ${n < SETUP_ITEMS.length || D.su_done === '1' ? 'disabled' : ''}>세팅 완료</button>` })}
    <div class="sec"><h3>우리 모둠 세팅 요약</h3><div class="lead">설계서에서 정한 대로 세팅해요.</div>
      <div class="tbl-wrap"><table class="tbl"><tr><th>조건</th>${isWaterVar() ? '' : `<th>설정값</th>`}<th>처음 적실 물</th><th>씨앗 수</th><th>접시 수</th></tr>
      ${PLAN.conditions.map((c, i) => `<tr><td class="l"><span style="color:${condColor(i)}">●</span> ${esc(c.name)} ${c.isBase ? '<span class="tag base">기준</span>' : ''}</td>${isWaterVar() ? '' : `<td>${esc(c.value || '–')} ${esc(PLAN.unit || '')}</td>`}<td>${c.water ?? PLAN.waterRule.base ?? '–'} mL</td><td>${PLAN.seedsPerDish}알</td><td>${PLAN.design.dishes || 1}개</td></tr>`).join('')}</table></div>
      <div class="kv" style="margin-top:12px"><dt>씨앗 놓는 날</dt><dd>${PLAN.design.startDate ? fmtDate(PLAN.design.startDate) : '–'}</dd><dt>두는 장소</dt><dd>${esc(PLAN.design.place || '–')}</dd><dt>관찰 시각</dt><dd>${esc(PLAN.design.time || '–')}</dd></div></div>
    <div class="sec"><h3>세팅 체크리스트</h3><div class="lead">하나씩 하면서 체크해요.</div>
      <div class="check-list">${SETUP_ITEMS.map(([t, h], i) => `<label class="ck ${D['su_' + i] === '1' ? 'on' : ''}"><input type="checkbox" data-r="su_${i}" ${D['su_' + i] === '1' ? 'checked' : ''} ${sub ? 'disabled' : ''}><span><b>${esc(t)}</b><small>${esc(h)}</small></span></label>`).join('')}</div>
      ${fl('세팅하며 생긴 일 (선택)', '계획과 다르게 한 것이 있으면 꼭 적어요')}${rta('su_memo', '예: 키친타월이 모자라 여과지를 함께 썼다', 3)}</div>
    <div class="sec"><h3>0일차 사진</h3><div class="lead">${fmtDate(sd)} 날짜로 저장돼요. 조건마다 한 장씩 찍어 두면 나중에 비교하기 좋아요.</div>
      ${photoUploader(sd)}
      ${pics.length ? `<div class="gallery" style="margin-top:12px">${pics.map(photoTile).join('')}</div>` : ''}</div>`;
  $$('.ck input').forEach(c => c.addEventListener('change', () => { c.closest('.ck').classList.toggle('on', c.checked); const k = SETUP_ITEMS.filter((_, i) => REPORT.data['su_' + i] === '1').length; setProg(k, SETUP_ITEMS.length); $('#suDone').disabled = k < SETUP_ITEMS.length || REPORT.data.su_done === '1'; }));
  $('#suDone').onclick = () => { REPORT.data.su_done = '1'; repDirty(); saveRepNow(); toast('세팅 완료! 이제 날마다 관찰 기록을 해요.'); location.hash = 'records?d=' + sd; };
  bindPhotos();
};
function needDesign(what) {
  V().innerHTML = `<div class="sec"><h3>${esc(what)}</h3><div class="tip warn" style="margin-top:10px"><b>탐구 설계서를 먼저 제출</b>해야 ${esc(what)}을(를) 할 수 있어요.</div><a class="btn pri" href="#check">1-8 설계 점검 · 제출로 가기</a></div>`;
}

/* =====================================================================
   3차시 관찰 기록
   ===================================================================== */
const PAPER = ['촉촉', '보통', '마름'], MOLD = ['없음', '조금', '많음'];
const QTAGS = ['뿌리가 나옴', '뿌리털 보임', '떡잎이 벌어짐', '껍질이 벗겨짐', '줄기가 초록색', '줄기가 노란색', '뿌리가 굽음', '곰팡이', '썩는 냄새', '물이 고임', '바닥지 마름'];
let DRAFT = {};
VIEWS.records = function () {
  if (!PLAN.locked_at) return needDesign('관찰 기록');
  const date = new URLSearchParams(location.hash.split('?')[1] || '').get('d') || (SAMPLE_MODE && recDates().length ? recDates().slice(-1)[0] : todayKST());
  const prevDate = recDates().filter(d => d < date).pop();
  const envSrc = RECORDS.find(r => r.date === date)?.extra || {};
  DRAFT = { date, env: { time: envSrc.time || '', temp: envSrc.temp ?? '', hum: envSrc.hum ?? '' } };
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>2-2 관찰 기록</h1><div class="acts"><a class="btn round" href="#data">데이터 표 보기</a></div></div>
      <div class="lead">날짜를 고르고 조건(접시)마다 오늘 관찰한 것을 적어요. 같은 날짜를 다시 저장하면 고쳐져요.</div>
      <div class="dbar" style="margin-top:10px"><span class="dnum">${dLabel(date)}</span><input class="in" type="date" id="dpick" value="${date}" style="max-width:180px"><span class="muted">${wday(date)}요일</span>
        <span style="flex:1"></span><button class="btn sm" id="prevD">← 전날</button><button class="btn sm" id="todayD">오늘</button><button class="btn sm" id="nextD">다음날 →</button></div></div>
    <div class="sec"><h3>오늘의 환경 <span class="tag">모든 접시 공통</span></h3>
      <div class="env"><div>${fl('관찰 시각')}<input class="in" type="time" id="e_time" value="${esc(DRAFT.env.time)}"></div>
        <div>${fl('온도 (°C)')}<input class="in" type="number" step="0.1" id="e_temp" value="${DRAFT.env.temp}" placeholder="온습도계"></div>
        <div>${fl('습도 (%)')}<input class="in" type="number" step="1" id="e_hum" value="${DRAFT.env.hum}" placeholder="선택"></div></div>
      <div style="margin-top:12px">${waterGuide(date)}</div></div>
    <div id="ocs">${PLAN.conditions.map((c, i) => obsCard(c, i, date, prevDate)).join('')}</div>
    <div class="savebar"><span id="sbTxt">입력한 내용은 <b>모두 저장</b>을 눌러야 저장돼요.</span><span style="flex:1"></span><button class="btn pri" id="saveAll">모두 저장</button></div>
    <div class="sec" style="margin-top:16px"><h3>지금까지의 기록</h3><div class="lead">줄을 누르면 그 날짜로 가요.</div>${historyTable()}</div>`;
  const go = d => location.hash = 'records?d=' + d;
  const shift = n => { const t = new Date(date + 'T00:00:00'); t.setDate(t.getDate() + n); go(t.toISOString().slice(0, 10)); };
  $('#dpick').onchange = e => go(e.target.value); $('#prevD').onclick = () => shift(-1); $('#nextD').onclick = () => shift(1); $('#todayD').onclick = () => go(todayKST());
  $$('#hist tr[data-d]').forEach(tr => tr.onclick = () => go(tr.dataset.d));
  $$('.oc').forEach(bindObs);
  $('#saveAll').onclick = () => saveObs(date);
  bindPhotos();
};
function obsCard(c, i, date, prevDate) {
  const r = RECORDS.find(x => x.date === date && x.cond_id === c.id) || {}, e = r.extra || {};
  const pr = prevDate && RECORDS.find(x => x.date === prevDate && x.cond_id === c.id);
  const seeds = r.seeds ?? (pr?.seeds ?? PLAN.seedsPerDish * (Number(PLAN.design.dishes) || 1));
  const germ = r.germinated ?? '';
  const nLen = Math.max(3, Number(germ || pr?.germinated || 0), (r.lengths || []).length);
  const lens = (arr, n) => Array.from({ length: Math.max(n, (arr || []).length) }, (_, k) => arr?.[k] ?? '');
  const prevTxt = pr ? `${fmtDate(prevDate)}: 싹 ${pr.germinated ?? '–'}/${pr.seeds ?? '–'}${pr.lengths?.length ? ` · 평균 뿌리 ${fx(S.mean(pr.lengths), 1)}cm` : ''}` : '첫 기록';
  const pics = PHOTOS.filter(p => p.date === date && p.cond_id === c.id);
  const seg = (cls, opts, val, bad) => `<div class="seg ${bad ? 'bad' : ''}" data-seg="${cls}">${opts.map(o => `<button type="button" class="${val === o ? 'on' : ''}">${o}</button>`).join('')}</div>`;
  return `<div class="oc" data-c="${c.id}" data-i="${i}">
    <div class="oc-h"><span class="sw" style="background:${condColor(i)}"></span><b>${esc(c.name)}</b>${c.isBase ? '<span class="tag base">기준</span>' : ''}
      ${r.id ? '<span class="tag ok">저장됨</span>' : '<span class="tag wait">아직 안 씀</span>'}${r.excluded ? '<span class="tag ex">제외</span>' : ''}<span class="prev">어제와 비교 · ${esc(prevTxt)}</span></div>
    <div class="ogrid">
      <div>${fl('오늘 준 물 (mL)')}<input class="in o_w" type="number" step="0.1" min="0" value="${r.water_ml ?? ''}" placeholder="직접 입력">
        <div class="qtags"><button type="button" data-fillw="${c.water ?? PLAN.waterRule.base ?? ''}">계획량 ${c.water ?? PLAN.waterRule.base ?? '–'}</button>${PLAN.waterRule.extra != null ? `<button type="button" data-addw="${PLAN.waterRule.extra}">+${PLAN.waterRule.extra}</button>` : ''}<button type="button" data-fillw="0">안 줌</button></div></div>
      <div>${fl('놓은 씨앗 수')}<input class="in o_s" type="number" min="0" value="${seeds}"></div>
      <div>${fl('싹 튼 씨앗 수', '', '누적')}<input class="in o_g" type="number" min="0" value="${germ}" placeholder="0"></div>
      ${depOn('cot') ? `<div>${fl('떡잎 벌어진 수')}<input class="in o_cot" type="number" min="0" value="${e.cot ?? ''}"></div>` : `<div>${fl('떡잎 벌어진 수', '', '선택')}<input class="in o_cot" type="number" min="0" value="${e.cot ?? ''}"></div>`}
    </div>
    <div class="grid3" style="margin-top:2px">
      <div>${fl('바닥지 상태')}${seg('paper', PAPER, e.paper || '')}</div>
      <div>${fl('곰팡이')}${seg('mold', MOLD, e.mold || '', true)}</div>
      <div>${fl(depOn('hair') ? '뿌리털 보인 수' : '뿌리털 보인 수', '', depOn('hair') ? '' : '선택')}<input class="in o_hair" type="number" min="0" value="${e.hair ?? ''}"></div>
    </div>
    ${fl('뿌리 길이 (cm)', '싹 튼 씨앗마다 한 칸씩 · 0.1cm(1mm) 단위 · 실로 재서 자로 읽기')}
    <div class="lengrid o_len">${lens(r.lengths, nLen).map((v, k) => `<div><input class="in" type="number" step="0.1" min="0" inputmode="decimal" placeholder="0.0" value="${v}"><div class="no">${k + 1}</div></div>`).join('')}
      <div><button type="button" class="btn sm" data-more="o_len" style="width:100%;height:40px">+ 칸</button></div></div>
    ${depOn('stem') ? `${fl('줄기(배축) 길이 (cm)', '떡잎 아래 줄기 · 0.1cm 단위')}<div class="lengrid o_stem">${lens(r.stems, Math.max(3, (r.stems || []).length)).map((v, k) => `<div><input class="in" type="number" step="0.1" min="0" inputmode="decimal" placeholder="0.0" value="${v}"><div class="no">${k + 1}</div></div>`).join('')}
      <div><button type="button" class="btn sm" data-more="o_stem" style="width:100%;height:40px">+ 칸</button></div></div>` : ''}
    ${fl('관찰 메모', '눈에 띄는 특징을 적어요. 아래 단어를 누르면 들어가요.')}<input class="in o_m" value="${esc(r.memo || '')}" placeholder="예: 뿌리털이 보이기 시작함, 떡잎이 벌어짐">
    <div class="qtags">${QTAGS.map(t => `<button type="button" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="row" style="margin-top:12px">
      <label class="small" style="display:flex;gap:6px;align-items:center;font-weight:700"><input type="checkbox" class="o_x" ${r.excluded ? 'checked' : ''}> 분석에서 빼기 <span class="muted" style="font-weight:500">(설계서 기준: ${esc(PLAN.exclude || '–')})</span></label>
      <span style="flex:1"></span><label class="btn sm">📷 사진<input type="file" accept="image/*" class="ph-in" data-date="${date}" data-cond="${c.id}" hidden multiple></label></div>
    ${pics.length ? `<div class="gallery" style="margin-top:10px;grid-template-columns:repeat(auto-fill,minmax(96px,1fr))">${pics.map(photoTile).join('')}</div>` : ''}
  </div>`;
}
function bindObs(el) {
  el.querySelectorAll('[data-seg]').forEach(s => s.onclick = e => { const b = e.target.closest('button'); if (!b) return; const on = !b.classList.contains('on'); s.querySelectorAll('button').forEach(x => x.classList.remove('on')); if (on) b.classList.add('on'); dirtyObs(); });
  el.querySelectorAll('[data-fillw]').forEach(b => b.onclick = () => { $('.o_w', el).value = b.dataset.fillw; dirtyObs(); });
  el.querySelectorAll('[data-addw]').forEach(b => b.onclick = () => { const i = $('.o_w', el); i.value = Math.round(((+i.value || 0) + +b.dataset.addw) * 10) / 10; dirtyObs(); });
  el.querySelectorAll('[data-tag]').forEach(b => b.onclick = () => { const m = $('.o_m', el); if (!m.value.includes(b.dataset.tag)) m.value = (m.value ? m.value.replace(/[,\s]+$/, '') + ', ' : '') + b.dataset.tag; dirtyObs(); });
  el.querySelectorAll('[data-more]').forEach(b => b.onclick = () => { const g = $('.' + b.dataset.more, el), n = g.querySelectorAll('input').length; const d = document.createElement('div'); d.innerHTML = `<input class="in" type="number" step="0.1" min="0" inputmode="decimal" placeholder="0.0"><div class="no">${n + 1}</div>`; b.parentElement.before(d); d.querySelector('input').focus(); });
  $('.o_g', el).addEventListener('change', () => { const g = +$('.o_g', el).value || 0, grid = $('.o_len', el), have = grid.querySelectorAll('input').length; for (let k = have; k < g; k++) $('[data-more="o_len"]', el).click(); });
  el.addEventListener('input', dirtyObs);
}
function dirtyObs() { setSave('dirty'); $('#sbTxt').innerHTML = '<b>저장하지 않은 내용이 있어요.</b>'; }
function collectObs(date) {
  const env = { time: $('#e_time').value, temp: $('#e_temp').value, hum: $('#e_hum').value };
  return $$('.oc').map(el => {
    const segv = k => $(`[data-seg="${k}"] button.on`, el)?.textContent || '';
    const nums = cls => $$(`.${cls} input`, el).map(i => i.value).filter(v => v !== '');
    return { date, cond_id: el.dataset.c, water_ml: $('.o_w', el).value, seeds: $('.o_s', el).value, germinated: $('.o_g', el).value,
      lengths: nums('o_len'), stems: $('.o_stem', el) ? nums('o_stem') : [], memo: $('.o_m', el).value, excluded: $('.o_x', el).checked,
      extra: { ...env, paper: segv('paper'), mold: segv('mold'), cot: $('.o_cot', el).value, hair: $('.o_hair', el).value }, _name: $('.oc-h b', el).textContent };
  });
}
async function saveObs(date) {
  const items = collectObs(date), probs = [];
  items.forEach(it => {
    const s = +it.seeds, g = +it.germinated;
    if (it.germinated !== '' && it.seeds !== '' && g > s) probs.push(`${it._name}: 싹 튼 수(${g})가 놓은 씨앗(${s})보다 많아요.`);
    if (it.extra.cot !== '' && +it.extra.cot > s) probs.push(`${it._name}: 떡잎 벌어진 수가 놓은 씨앗보다 많아요.`);
    if (it.extra.hair !== '' && it.germinated !== '' && +it.extra.hair > g) probs.push(`${it._name}: 뿌리털 보인 수가 싹 튼 수보다 많아요.`);
    if (it.germinated !== '' && it.lengths.length > g) probs.push(`${it._name}: 뿌리 길이 칸(${it.lengths.length})이 싹 튼 수(${g})보다 많아요.`);
    const prev = RECORDS.filter(r => r.cond_id === it.cond_id && r.date < date).pop();
    if (prev && it.germinated !== '' && prev.germinated != null && g < prev.germinated) probs.push(`${it._name}: 어제(${prev.germinated})보다 싹 튼 수가 줄었어요. 누적으로 세었나요?`);
  });
  const hard = probs.filter(p => /많아요\.$/.test(p) && !/칸/.test(p));
  if (hard.length) return alert('다시 확인해 주세요.\n\n' + hard.join('\n'));
  if (probs.length && !confirm('확인해 볼 내용이 있어요.\n\n' + probs.join('\n') + '\n\n그래도 저장할까요?')) return;
  const toSave = items.filter(it => it.germinated !== '' || it.water_ml !== '' || it.lengths.length || it.memo || it.extra.paper || it.extra.mold).map(({ _name, ...x }) => x);
  if (!toSave.length) return toast('적은 내용이 없어요.');
  setSave('saving'); $('#saveAll').disabled = true;
  try {
    let saved;
    try { saved = await api('/api/records/bulk', { method: 'PUT', body: { items: toSave } }); }
    catch (e) { if (!/없는 기능/.test(e.message)) throw e; saved = []; for (const it of toSave) saved.push(await api('/api/records', { method: 'PUT', body: it })); }
    saved.forEach(r => { r.stems ||= []; r.extra ||= {}; RECORDS = RECORDS.filter(x => x.id !== r.id).concat(r); });
    RECORDS.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    setSave('saved', ' ' + new Date().toTimeString().slice(0, 5)); toast(`${saved.length}개 조건을 저장했어요.`); rerender();
  } catch (e) { setSave('error'); toast(e.message); $('#saveAll').disabled = false; }
}
function historyTable() {
  const dates = recDates(); if (!dates.length) return '<p class="muted small">아직 기록이 없어요.</p>';
  return `<div class="tbl-wrap" id="hist"><table class="tbl"><tr><th>날짜</th>${PLAN.conditions.map((c, i) => `<th><span style="color:${condColor(i)}">●</span> ${esc(c.name)}<div class="small muted" style="font-weight:500">물 · 발아율 · 평균 뿌리</div></th>`).join('')}<th>온도</th></tr>
    ${dates.map(d => { const any = RECORDS.find(x => x.date === d); return `<tr style="cursor:pointer" data-d="${d}"><td><b>${dLabel(d)}</b><div class="small muted">${fmtDate(d)}</div></td>${PLAN.conditions.map(c => {
      const r = RECORDS.find(x => x.date === d && x.cond_id === c.id); if (!r) return '<td class="muted">–</td>';
      const rate = MEASURES.germ.get(r); return `<td>${r.excluded ? '<span class="tag ex">제외</span><br>' : ''}${r.water_ml ?? '–'}mL · ${fx(rate, 0)}% · ${r.lengths.length ? fx(S.mean(r.lengths), 1) + 'cm' : '–'}</td>`; }).join('')}<td>${any?.extra?.temp ?? '–'}°C</td></tr>`; }).join('')}
  </table></div>`;
}

/* ---------------- 사진 ---------------- */
const photoTile = p => `<div class="ph" data-src="${esc(p.url)}" data-cap="${esc(dLabel(p.date) + ' · ' + fmtDate(p.date) + ' · ' + (p.cond_name || '') + (p.caption ? ' · ' + p.caption : ''))}"><img src="${esc(p.url)}" loading="lazy" alt="">
  <div class="cap">${esc(p.cond_name || '')}${p.caption ? ' · ' + esc(p.caption) : ''}</div><button class="del" data-id="${p.id}">삭제</button></div>`;
function photoUploader(date) {
  return `<div class="grid3"><div>${fl('조건')}<select class="in" id="phCond">${PLAN.conditions.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}<option value="">전체/기타</option></select></div>
    <div>${fl('설명 (선택)')}<input class="in" id="phCap" placeholder="예: 뿌리털 확대"></div>
    <div>${fl('사진')}<label class="btn pri" style="width:100%">📷 사진 고르기<input type="file" accept="image/*" class="ph-in" data-date="${date}" data-pick="1" hidden multiple></label></div></div>`;
}
function bindPhotos() {
  $$('.ph-in').forEach(inp => inp.onchange = async e => {
    const files = [...e.target.files]; if (!files.length) return;
    const cond = inp.dataset.pick ? $('#phCond').value : inp.dataset.cond, cap = inp.dataset.pick ? $('#phCap').value : '', date = inp.dataset.date;
    let n = 0;
    for (const f of files) {
      toast(`사진 올리는 중… (${++n}/${files.length})`);
      try { PHOTOS.unshift(await api('/api/photos', { method: 'POST', body: { data: await toDataURL(await shrinkImage(f)), date, cond_id: cond, caption: cap } })); }
      catch (er) { toast(er.message); }
    }
    toast('사진을 올렸어요.'); rerender();
  });
  $$('.ph').forEach(p => p.onclick = e => { if (e.target.classList.contains('del')) return; lightbox(p.dataset.src, p.dataset.cap); });
  $$('.ph .del').forEach(b => b.onclick = async () => { if (!confirm('이 사진을 지울까요?')) return; try { await api('/api/photos/' + b.dataset.id, { method: 'DELETE' }); PHOTOS = PHOTOS.filter(p => p.id != b.dataset.id); rerender(); } catch (e) { toast(e.message); } });
}
let photoF = { dates: new Set(), conds: new Set() };
VIEWS.photos = function () {
  const dates = [...new Set(PHOTOS.map(p => p.date))].sort();
  const list = PHOTOS.filter(p => (!photoF.dates.size || photoF.dates.has(p.date)) && (!photoF.conds.size || photoF.conds.has(p.cond_id)));
  const byDate = {}; list.forEach(p => (byDate[p.date] ||= []).push(p));
  const day = todayKST();
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>2-3 사진 기록</h1><div class="acts"><a class="btn round" href="#aiphoto">🤖 AI 사진 판독</a></div></div><div class="lead">우리 모둠 사진만 보여요. 자를 옆에 두고 위에서 찍어요.</div>
      ${PLAN.locked_at ? `<div style="margin-top:8px">${fl('사진 날짜')}<input class="in" type="date" id="phDate" value="${day}" style="max-width:200px"></div>${photoUploader(day)}` : '<div class="tip warn">설계서를 제출하면 사진을 올릴 수 있어요.</div>'}</div>
    <div class="sec"><div class="filter"><b>날짜</b><div class="chips" id="fd"><button class="chip ${!photoF.dates.size ? 'on' : ''}" data-v="">전체</button>${dates.map(d => `<button class="chip ${photoF.dates.has(d) ? 'on' : ''}" data-v="${d}">${dLabel(d)} · ${fmtDate(d)}</button>`).join('')}</div>
      <b>조건</b><div class="chips" id="fc"><button class="chip ${!photoF.conds.size ? 'on' : ''}" data-v="">전체</button>${PLAN.conditions.map(c => `<button class="chip ${photoF.conds.has(c.id) ? 'on' : ''}" data-v="${c.id}">${esc(c.name)}</button>`).join('')}</div></div>
    ${list.length ? Object.keys(byDate).sort().reverse().map(d => `<div class="day-h">${dLabel(d)} · ${fmtDate(d)} <span class="muted small">${byDate[d].length}장</span></div><div class="gallery">${byDate[d].map(photoTile).join('')}</div>`).join('') : '<p class="muted">사진이 없어요.</p>'}</div>`;
  const pd = $('#phDate'); if (pd) pd.onchange = () => $$('.ph-in[data-pick]').forEach(i => i.dataset.date = pd.value);
  const tog = (set, v) => { if (!v) set.clear(); else set.has(v) ? set.delete(v) : set.add(v); VIEWS.photos(); };
  $$('#fd .chip').forEach(b => b.onclick = () => tog(photoF.dates, b.dataset.v));
  $$('#fc .chip').forEach(b => b.onclick = () => tog(photoF.conds, b.dataset.v));
  bindPhotos();
};

/* =====================================================================
   4차시 데이터 표 · 그래프
   ===================================================================== */
const okRecs = () => RECORDS.filter(r => !r.excluded);
const recOf = (d, cid, recs = okRecs()) => recs.find(r => r.date === d && r.cond_id === cid);
VIEWS.data = function () {
  localStorage.setItem('ssak_seen_data_' + ME.group.id, '1');
  const dates = recDates();
  const rows = RECORDS.map(r => { const ci = PLAN.conditions.findIndex(c => c.id === r.cond_id); return { r, ci }; });
  const last = dates[dates.length - 1];
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>3-1 데이터 표</h1><div class="acts"><button class="btn round" id="csv">CSV 내려받기</button><button class="btn round" onclick="print()">인쇄</button></div></div>
      <div class="lead">관찰 기록을 표로 모았어요. 제외 표시한 줄은 통계에서 빠져요. 스프레드시트에서 열려면 CSV로 내려받아요.</div></div>
    ${dates.length ? `<div class="sec"><h3>조건별 요약 <span class="tag">${dLabel(last)} 기준</span></h3><div class="lead">가장 마지막 기록 날짜의 값이에요.</div>
      <div class="tbl-wrap"><table class="tbl"><tr><th>조건</th><th>놓은 씨앗</th><th>싹 튼 수</th><th>발아율</th><th>뿌리 n</th><th>평균 뿌리 (cm)</th><th>SD</th>${depOn('stem') ? '<th>평균 줄기 (cm)</th>' : ''}<th>떡잎 전개율</th><th>준 물 합계</th></tr>
      ${PLAN.conditions.map((c, i) => { const r = recOf(last, c.id); const water = S.sum(okRecs().filter(x => x.cond_id === c.id).map(x => x.water_ml || 0));
        if (!r) return `<tr><td class="l"><span style="color:${condColor(i)}">●</span> ${esc(c.name)}</td><td colspan="${depOn('stem') ? 9 : 8}" class="muted">기록 없음</td></tr>`;
        return `<tr><td class="l"><span style="color:${condColor(i)}">●</span> ${esc(c.name)} ${c.isBase ? '<span class="tag base">기준</span>' : ''}</td><td>${r.seeds ?? '–'}</td><td>${r.germinated ?? '–'}</td><td><b>${fx(MEASURES.germ.get(r), 1)}%</b></td><td>${r.lengths.length}</td><td><b>${fx(S.mean(r.lengths), 1)}</b></td><td>${fx(S.sd(r.lengths), 2)}</td>${depOn('stem') ? `<td>${fx(S.mean(r.stems), 1)}</td>` : ''}<td>${fx(MEASURES.cot.get(r), 1)}%</td><td>${fx(water, 1)} mL</td></tr>`; }).join('')}</table></div></div>
    <div class="sec"><h3>날짜별 전체 기록</h3><div class="tbl-wrap"><table class="tbl" style="font-size:12.5px"><tr><th>일차</th><th>날짜</th><th>조건</th><th>물(mL)</th><th>씨앗</th><th>싹</th><th>발아율</th><th>떡잎</th><th>뿌리털</th><th>뿌리 평균(n)</th>${depOn('stem') ? '<th>줄기 평균</th>' : ''}<th>바닥지</th><th>곰팡이</th><th>온도</th><th>메모</th></tr>
      ${rows.map(({ r, ci }) => `<tr style="${r.excluded ? 'opacity:.5' : ''}"><td>${dayN(r.date)}</td><td>${fmtDate(r.date)}</td><td class="l"><span style="color:${condColor(ci)}">●</span> ${esc(r.cond_name)}${r.excluded ? ' <span class="tag ex">제외</span>' : ''}</td>
        <td>${r.water_ml ?? '–'}</td><td>${r.seeds ?? '–'}</td><td>${r.germinated ?? '–'}</td><td>${fx(MEASURES.germ.get(r), 0)}%</td><td>${r.extra.cot ?? '–'}</td><td>${r.extra.hair ?? '–'}</td>
        <td>${r.lengths.length ? fx(S.mean(r.lengths), 1) + ` (${r.lengths.length})` : '–'}</td>${depOn('stem') ? `<td>${r.stems.length ? fx(S.mean(r.stems), 1) : '–'}</td>` : ''}<td>${esc(r.extra.paper || '–')}</td><td>${esc(r.extra.mold || '–')}</td><td>${r.extra.temp ?? '–'}</td><td class="l">${esc(r.memo)}</td></tr>`).join('')}
    </table></div></div>
    <div class="sec"><h3>표를 보고 정리해요</h3>${fl('표에서 찾은 규칙이나 특징')}${rta('data_note', '예: 3일차부터 보통 조건의 발아율이 가장 높았다', 3)}</div>` : '<div class="sec"><p class="muted">아직 기록이 없어요. <a href="#records">관찰 기록</a>부터 시작해요.</p></div>'}`;
  $('#csv').onclick = downloadCSV;
};
function downloadCSV() {
  const e = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['일차', '날짜', '조건', '기준조건', '준물_mL', '놓은씨앗', '싹튼수', '발아율_%', '떡잎벌어진수', '뿌리털보인수', '뿌리_n', '뿌리평균_cm', '뿌리SD', '뿌리길이목록', '줄기평균_cm', '줄기길이목록', '바닥지', '곰팡이', '온도_C', '습도_%', '관찰시각', '제외', '메모'];
  const lines = RECORDS.map(r => [dayN(r.date), r.date, r.cond_name, r.is_base ? 'O' : '', r.water_ml, r.seeds, r.germinated, MEASURES.germ.get(r)?.toFixed(1), r.extra.cot, r.extra.hair,
    r.lengths.length, r.lengths.length ? S.mean(r.lengths).toFixed(2) : '', r.lengths.length > 1 ? S.sd(r.lengths).toFixed(3) : '', r.lengths.join(' '), r.stems.length ? S.mean(r.stems).toFixed(2) : '', r.stems.join(' '),
    r.extra.paper, r.extra.mold, r.extra.temp, r.extra.hum, r.extra.time, r.excluded ? 'O' : '', r.memo].map(e).join(','));
  const blob = new Blob(['\ufeff' + [head.map(e).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `무씨발아_${ME.group.nickname}.csv`; a.click();
}
function seriesFor(measure, opt = {}) {
  const dates = recDates(), M = MEASURES[measure], recs = okRecs();
  return { xs: dates.map(d => dLabel(d)), dates, series: PLAN.conditions.map((c, i) => {
    const ys = [], errs = [];
    dates.forEach(d => { const r = recOf(d, c.id, recs); if (!r) { ys.push(null); errs.push(null); return; }
      if (M.seed) { const a = M.get(r); ys.push(a.length ? S.mean(a) : null); errs.push(a.length > 1 && opt.ci !== false ? S.tcrit(a.length - 1) * S.se(a) : null); }
      else { ys.push(M.get(r)); errs.push(null); } });
    return { name: c.name + (c.isBase ? ' (기준)' : ''), color: condColor(i), ys, errs };
  }) };
}
VIEWS.graphs = function () {
  localStorage.setItem('ssak_seen_data_' + ME.group.id, '1');
  if (!recDates().length) { V().innerHTML = '<div class="sec"><h3>그래프</h3><p class="muted">아직 기록이 없어요.</p></div>'; return; }
  const g = (m, y, fine) => { const s = seriesFor(m); return lineChart({ xs: s.xs, series: s.series, yLabel: y, fine }); };
  const temp = recDates().map(d => RECORDS.find(r => r.date === d && r.extra?.temp != null)?.extra.temp ?? null);
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>3-2 그래프</h1><div class="acts"><button class="btn round" onclick="print()">인쇄</button></div></div><div class="lead">가로축은 씨앗을 놓은 날부터 지난 날(일차)이에요. 제외 표시한 기록은 빠져요.</div></div>
    <div class="charts2">
      <div class="sec"><h3>발아율 변화</h3><div class="lead">날마다 누적으로 센 싹 튼 비율</div>${g('germ', '발아율 (%)', 0)}</div>
      <div class="sec"><h3>평균 뿌리 길이 변화</h3><div class="lead">점은 평균, 세로 막대는 95% 신뢰구간</div>${g('root', '평균 뿌리 길이 (cm)', 0.1)}</div>
      ${depOn('stem') ? `<div class="sec"><h3>평균 줄기(배축) 길이 변화</h3>${g('stem', '평균 줄기 길이 (cm)', 0.1)}</div>` : ''}
      ${depOn('cot') || RECORDS.some(r => r.extra?.cot != null) ? `<div class="sec"><h3>떡잎 전개율 변화</h3>${g('cot', '떡잎 전개율 (%)', 0)}</div>` : ''}
      ${depOn('hair') ? `<div class="sec"><h3>뿌리털 관찰률 변화</h3>${g('hair', '뿌리털 관찰률 (%)', 0)}</div>` : ''}
      <div class="sec"><h3>온도 변화</h3><div class="lead">온도가 크게 달라진 날 다음에 변화가 있었는지 살펴봐요.</div>${lineChart({ xs: recDates().map(dLabel), series: [{ name: '온도', color: '#f08a3c', ys: temp }], yLabel: '온도 (°C)', yMin: null })}</div>
    </div>
    <div class="sec"><h3>그래프 읽기</h3><div class="explain"><b>이렇게 살펴봐요</b><ul><li>선이 언제부터 서로 벌어지기 시작하나요?</li><li>기준 조건과 비교해 가장 크게 달라진 날은 언제인가요?</li><li>신뢰구간 막대가 서로 겹치나요, 떨어져 있나요?</li><li>물을 더 준 날(금요일 등)이나 온도가 바뀐 날 다음에 변화가 있었나요?</li></ul></div>
      ${fl('그래프 해석', '보고서의 ‘그래프 해석’ 칸에 함께 저장돼요')}${rta('res_graph', '예: 보통 조건의 평균 뿌리 길이는 5일차에 1.4cm로 가장 길었고, 많이 조건은 0.6cm로 가장 짧았다.', 4)}</div>`;
};

/* =====================================================================
   5차시 통계 분석
   ===================================================================== */
let ST = { tab: 'compare', measure: 'root', date: null };
function pFmt(p) { return p == null || !isFinite(p) ? '–' : p < .001 ? 'p < .001' : 'p = ' + p.toFixed(3).replace(/^0/, ''); }
function sigText(p) { return p < .05 ? '<b>0.05보다 작아요.</b> 조건 사이 차이가 우연만으로 생겼다고 보기는 어려워요.' : '<b>0.05보다 커요.</b> 이 데이터만으로는 조건 사이에 차이가 있다고 말하기 어려워요. (차이가 없다는 뜻은 아니에요)'; }
function effText(kind, v) {
  if (v == null || !isFinite(v)) return '';
  const a = Math.abs(v);
  if (kind === 'd') return a < .2 ? '아주 작은' : a < .5 ? '작은' : a < .8 ? '중간' : '큰';
  if (kind === 'eta') return a < .01 ? '아주 작은' : a < .06 ? '작은' : a < .14 ? '중간' : '큰';
  return a < .1 ? '아주 약한' : a < .3 ? '약한' : a < .5 ? '중간' : '강한';
}
VIEWS.stats = function () {
  const dates = [...new Set(okRecs().map(r => r.date))].sort();
  if (!dates.length) { V().innerHTML = '<div class="sec"><h3>통계 분석</h3><p class="muted">분석할 기록이 아직 없어요.</p></div>'; return; }
  if (!ST.date || !dates.includes(ST.date)) ST.date = dates[dates.length - 1];
  const tabs = [['compare', '조건 비교 (길이)'], ['germ', '발아 분석'], ['speed', '생장 속도'], ['desc', '용어 도움말']];
  let body = { compare: statCompare, germ: statGerm, speed: statSpeed, desc: statHelp }[ST.tab](dates);
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>3-3 통계 분석</h1><div class="acts"><button class="btn round" onclick="print()">인쇄</button></div></div>
      <div class="lead">컴퓨터는 계산만 해요. <b>무엇을 뜻하는지는 여러분이 판단</b>해서 아래 해석 질문에 써요. 제외 표시한 기록은 빠져요.</div>
      <div class="tabs" style="margin-top:12px">${tabs.map(([k, t]) => `<button class="tab ${ST.tab === k ? 'on' : ''}" data-t="${k}">${t}</button>`).join('')}</div>${body}</div>
    <div class="sec"><h3>통계 해석 질문</h3><div class="lead">보고서의 ‘통계 해석’에 함께 저장돼요. 숫자를 근거로 직접 써요.</div>
      ${STAT_QS.map(([k, q, h]) => `${fl(q, esc(h))}${rta(k, '', 3)}`).join('')}</div>`;
  $$('.tab[data-t]').forEach(b => b.onclick = () => { ST.tab = b.dataset.t; VIEWS.stats(); });
  const sd = $('#stDate'); if (sd) sd.onchange = () => { ST.date = sd.value; VIEWS.stats(); };
  const sm = $('#stMeasure'); if (sm) sm.onchange = () => { ST.measure = sm.value; VIEWS.stats(); };
};
const dateSel = dates => `<select class="in" id="stDate" style="max-width:220px">${dates.map(d => `<option value="${d}" ${d === ST.date ? 'selected' : ''}>${dLabel(d)} · ${fmtDate(d)}</option>`).join('')}</select>`;
function statCompare(dates) {
  const M = MEASURES[ST.measure] || MEASURES.root;
  const groups = PLAN.conditions.map((c, i) => { const r = recOf(ST.date, c.id); return { name: c.name, color: condColor(i), values: r ? M.get(r) : [] }; });
  const has = groups.filter(g => g.values.length);
  const desc = groups.map(g => { const a = g.values, n = a.length, ci = n > 1 ? S.ci(a) : [NaN, NaN];
    return `<tr><td class="l"><span style="color:${g.color}">●</span> ${esc(g.name)}</td><td>${n}</td><td><b>${fx(S.mean(a), 2)}</b></td><td>${fx(S.median(a), 2)}</td><td>${fx(S.sd(a), 2)}</td><td>${fx(n > 1 ? S.se(a) : NaN, 3)}</td><td>${n ? fx(Math.min(...a), 1) : '–'}</td><td>${n ? fx(Math.max(...a), 1) : '–'}</td><td>${fx(S.cv(a), 1)}%</td><td>${n > 1 ? fx(ci[0], 2) + ' ~ ' + fx(ci[1], 2) : '–'}</td></tr>`; }).join('');
  let test = '';
  const ok = has.filter(g => g.values.length >= 2);
  if (ok.length === 2) {
    const w = S.welch(ok[0].values, ok[1].values);
    test = `<div class="result ${w.p < .05 ? 'sig' : ''}"><b>두 조건 비교 · 웰치 t검정</b><br><b class="big">t(${fx(w.df, 1)}) = ${fx(w.t, 2)}, ${pFmt(w.p)}</b> · 효과크기 d = ${fx(w.d, 2)} (${effText('d', w.d)} 차이)<br>
      평균 차이: ${esc(ok[0].name)} − ${esc(ok[1].name)} = <b>${fx(w.diff, 2)} ${M.unit}</b><br>p값이 ${sigText(w.p)}</div>`;
  } else if (ok.length >= 3) {
    const A = S.anova(ok.map(g => g.values)), pairs = [];
    for (let i = 0; i < ok.length; i++) for (let j = i + 1; j < ok.length; j++) { const w = S.welch(ok[i].values, ok[j].values); pairs.push({ a: ok[i].name, b: ok[j].name, w }); }
    const m = pairs.length;
    test = `<div class="result ${A.p < .05 ? 'sig' : ''}"><b>세 조건 이상 비교 · 일원분산분석(ANOVA)</b><br><b class="big">F(${A.d1}, ${A.d2}) = ${fx(A.F, 2)}, ${pFmt(A.p)}</b> · 효과크기 η² = ${fx(A.eta2, 3)} (${effText('eta', A.eta2)} 효과, 길이 흩어짐의 약 ${fx(A.eta2 * 100, 0)}%를 조건 차이로 설명)<br>p값이 ${sigText(A.p)}</div>
      <div class="fl">어느 조건끼리 다를까? (사후 비교 · 본페로니 보정)</div><div class="fh">비교를 여러 번 하면 우연히 ‘차이 있음’이 나올 가능성이 커져서, p값에 비교 횟수(${m})를 곱해 판단해요.</div>
      <div class="tbl-wrap"><table class="tbl"><tr><th>비교</th><th>평균 차이 (${M.unit})</th><th>t</th><th>보정 p</th><th>d</th><th>판단</th></tr>
      ${pairs.map(({ a, b, w }) => { const pa = Math.min(1, w.p * m); return `<tr><td class="l">${esc(a)} − ${esc(b)}</td><td>${fx(w.diff, 2)}</td><td>${fx(w.t, 2)}</td><td>${pa < .001 ? '< .001' : pa.toFixed(3).replace(/^0/, '')}</td><td>${fx(w.d, 2)}</td><td>${pa < .05 ? '<span class="tag ok">차이 있음</span>' : '<span class="tag">판단 어려움</span>'}</td></tr>`; }).join('')}</table></div>`;
  } else test = '<div class="tip">검정은 두 조건 이상에서 값이 2개 이상씩 있어야 계산돼요.</div>';
  return `<div class="row" style="margin:6px 0 10px;gap:10px"><b class="small">측정값</b><select class="in" id="stMeasure" style="max-width:220px"><option value="root" ${ST.measure === 'root' ? 'selected' : ''}>뿌리 길이 (cm)</option>${depOn('stem') || RECORDS.some(r => r.stems?.length) ? `<option value="stem" ${ST.measure === 'stem' ? 'selected' : ''}>줄기(배축) 길이 (cm)</option>` : ''}</select><b class="small">날짜</b>${dateSel(dates)}</div>
    <div class="fl">기술통계</div><div class="tbl-wrap"><table class="tbl"><tr><th>조건</th><th>n</th><th>평균</th><th>중앙값</th><th>표준편차(SD)</th><th>표준오차(SE)</th><th>최소</th><th>최대</th><th>변동계수</th><th>95% 신뢰구간</th></tr>${desc}</table></div>
    ${dotPlot({ groups: has, yLabel: `${M.name} (${M.unit})`, fine: 0.1 })}${test}
    <div class="explain"><b>먼저 눈으로 확인해요</b><ul><li>점(실제 측정값)이 조건끼리 얼마나 겹치나요?</li><li>평균 차이가 실제로 의미 있을 만큼 큰가요? (단위를 붙여 생각해요)</li><li>흩어짐(SD, 변동계수)이 큰 조건은 사진과 메모를 다시 봐요.</li></ul></div>`;
}
function statGerm(dates) {
  const recs = okRecs(), sd = startDate();
  const rows = PLAN.conditions.map((c, i) => {
    const mine = recs.filter(r => r.cond_id === c.id).sort((a, b) => a.date < b.date ? -1 : 1);
    const r = recOf(ST.date, c.id), seeds = r?.seeds ?? mine[0]?.seeds ?? 0, g = r?.germinated ?? null;
    const sp = S.germSpeed(mine.map(x => dayN(x.date)), mine.map(x => x.germinated), seeds);
    const final = mine.length ? mine[mine.length - 1] : null;
    return { c, i, seeds, g, rate: r ? MEASURES.germ.get(r) : null, ci: g != null && seeds ? S.wilson(g, seeds) : [NaN, NaN], sp, final };
  });
  const chi = S.chiSq(rows.filter(x => x.g != null && x.seeds).map(x => [x.g, x.seeds - x.g]));
  const cum = seriesFor('germ');
  return `<div class="row" style="margin:6px 0 10px;gap:10px"><b class="small">비교할 날짜</b>${dateSel(dates)}</div>
    <div class="tbl-wrap"><table class="tbl"><tr><th>조건</th><th>놓은 씨앗</th><th>싹 튼 수</th><th>발아율</th><th>95% 신뢰구간</th><th>평균 발아 일수 (MGT)</th><th>T50 (절반 발아)</th><th>발아 속도 지수</th></tr>
    ${rows.map(x => `<tr><td class="l"><span style="color:${condColor(x.i)}">●</span> ${esc(x.c.name)}</td><td>${x.seeds || '–'}</td><td>${x.g ?? '–'}</td><td><b>${fx(x.rate, 1)}%</b></td><td>${isFinite(x.ci[0]) ? fx(x.ci[0], 0) + ' ~ ' + fx(x.ci[1], 0) + '%' : '–'}</td><td>${x.sp.mgt != null ? fx(x.sp.mgt, 2) + '일' : '–'}</td><td>${x.sp.t50 != null ? fx(x.sp.t50, 1) + '일' : '아직'}</td><td>${fx(x.sp.gsi, 2)}</td></tr>`).join('')}</table></div>
    <div class="charts2"><div>${barChart({ groups: rows.map(x => ({ name: x.c.name, color: condColor(x.i), value: x.rate, lo: x.ci[0], hi: x.ci[1] })), yLabel: `${dLabel(ST.date)} 발아율 (%)`, yMax: 100, unit: '%' })}</div>
      <div>${lineChart({ xs: cum.xs, series: cum.series, yLabel: '누적 발아율 (%)' })}</div></div>
    ${chi ? `<div class="result ${chi.p < .05 ? 'sig' : ''}"><b>발아한 비율이 조건마다 다른가? · 카이제곱 독립성 검정</b><br>${chi.same ? '모든 조건의 발아 여부가 같아서 검정할 차이가 없어요.' : `<b class="big">χ²(${chi.df}) = ${fx(chi.chi2, 2)}, ${pFmt(chi.p)}</b> · 크라메르 V = ${fx(chi.V, 2)} (${effText('v', chi.V)} 관련)<br>p값이 ${sigText(chi.p)}
      ${chi.minE < 5 ? `<div class="tip warn" style="margin-bottom:0">기대 빈도가 5보다 작은 칸이 있어요(최소 ${fx(chi.minE, 1)}). 씨앗 수가 적어 결과를 조심해서 해석해야 해요.</div>` : ''}`}</div>` : ''}
    <div class="explain"><b>용어</b><ul><li><strong>평균 발아 일수(MGT)</strong>: 싹 튼 씨앗들이 평균 며칠 만에 싹 텄는지. 작을수록 빨리 싹 텄어요.</li><li><strong>T50</strong>: 놓은 씨앗의 절반이 싹 트기까지 걸린 날(사이 날은 비례로 계산).</li><li><strong>발아 속도 지수</strong>: 날마다 새로 싹 튼 수 ÷ 일차를 더한 값. 클수록 빠르고 많이 싹 텄어요.</li><li><strong>95% 신뢰구간</strong>: 같은 실험을 되풀이하면 발아율이 대체로 이 범위에 있을 거라는 추정이에요. 씨앗이 적으면 넓어져요.</li></ul></div>`;
}
function statSpeed() {
  const recs = okRecs();
  const rows = PLAN.conditions.map((c, i) => {
    const pts = recs.filter(r => r.cond_id === c.id && r.lengths.length).map(r => [dayN(r.date), S.mean(r.lengths)]).sort((a, b) => a[0] - b[0]);
    return { c, i, pts, reg: S.reg(pts.map(p => p[0]), pts.map(p => p[1])) };
  });
  const dn = recs.map(r => dayN(r.date)), lo = Math.min(...dn), hi = Math.max(...dn);
  const xsN = Array.from({ length: Math.max(1, hi - lo + 1) }, (_, k) => lo + k); // 날짜 간격을 실제 날수대로
  const series = rows.flatMap(x => [
    { name: x.c.name, color: condColor(x.i), connect: true, ys: xsN.map(d => x.pts.find(p => p[0] === d)?.[1] ?? null) },
    ...(x.reg ? [{ name: x.c.name + ' 추세선', color: condColor(x.i), dash: true, ys: xsN.map(d => Math.max(0, x.reg.intercept + x.reg.slope * d)) }] : [])]);
  return `<div class="lead" style="margin-top:6px">날마다의 평균 뿌리 길이에 직선을 맞춰, 하루에 평균 몇 cm씩 자랐는지(기울기)를 구해요.</div>
    <div class="tbl-wrap"><table class="tbl"><tr><th>조건</th><th>기록한 날</th><th>하루 생장 속도</th><th>추세선 식</th><th>R² (직선에 맞는 정도)</th></tr>
    ${rows.map(x => `<tr><td class="l"><span style="color:${condColor(x.i)}">●</span> ${esc(x.c.name)}</td><td>${x.pts.length}일</td><td><b>${x.reg ? fx(x.reg.slope, 2) + ' cm/일' : '–'}</b></td><td>${x.reg ? `y = ${fx(x.reg.slope, 2)}x ${x.reg.intercept < 0 ? '−' : '+'} ${fx(Math.abs(x.reg.intercept), 2)}` : '–'}</td><td>${x.reg ? fx(x.reg.r2, 2) : '–'}</td></tr>`).join('')}</table></div>
    ${lineChart({ xs: xsN.map(d => d + '일차'), series, yLabel: '평균 뿌리 길이 (cm)', fine: 0.1 })}
    <div class="explain"><b>읽는 법</b><ul><li>기울기가 클수록 뿌리가 빨리 자랐어요.</li><li>R²가 1에 가까우면 날마다 비슷한 속도로 자랐다는 뜻이에요. 작으면 어느 날 갑자기 자라거나 멈췄을 수 있어요.</li><li>싹이 트기 전 날(길이 0)이 많으면 기울기가 작게 나올 수 있어요. 싹 튼 뒤 날짜만 보면 어떻게 달라질지 생각해 봐요.</li></ul></div>`;
}
function statHelp() {
  return `<div class="tbl-wrap" style="margin-top:8px"><table class="tbl"><tr><th>용어</th><th>뜻</th><th>무씨 실험에서는</th></tr>
    <tr><td><b>평균</b></td><td class="l">모든 값을 더해 개수로 나눈 값</td><td class="l">조건의 ‘대표’ 뿌리 길이</td></tr>
    <tr><td><b>중앙값</b></td><td class="l">크기순으로 줄 세웠을 때 가운데 값</td><td class="l">유난히 긴 뿌리 하나에 덜 흔들려요</td></tr>
    <tr><td><b>표준편차(SD)</b></td><td class="l">값들이 평균에서 평균적으로 얼마나 떨어져 있는지</td><td class="l">같은 조건 안에서 뿌리 길이가 얼마나 제각각인지</td></tr>
    <tr><td><b>표준오차(SE)</b></td><td class="l">평균을 얼마나 정확히 알았는지 (SD ÷ √n)</td><td class="l">씨앗이 많을수록 작아져요</td></tr>
    <tr><td><b>95% 신뢰구간</b></td><td class="l">참 평균이 있을 것으로 추정되는 범위</td><td class="l">두 조건의 구간이 거의 안 겹치면 차이가 있을 가능성이 커요</td></tr>
    <tr><td><b>변동계수</b></td><td class="l">SD ÷ 평균 × 100(%)</td><td class="l">길이가 다른 조건끼리 흩어짐을 비교할 때</td></tr>
    <tr><td><b>p값</b></td><td class="l">‘차이가 없다’고 가정했을 때 이만한 차이가 우연히 나올 확률</td><td class="l">보통 0.05보다 작으면 ‘의미 있는 차이’로 봐요. 차이의 크기는 알려 주지 않아요.</td></tr>
    <tr><td><b>효과크기</b></td><td class="l">차이가 얼마나 큰지 (d, η², V)</td><td class="l">p값과 함께 꼭 봐요</td></tr>
    <tr><td><b>t검정</b></td><td class="l">두 집단의 평균 비교</td><td class="l">조건이 2개일 때</td></tr>
    <tr><td><b>분산분석(ANOVA)</b></td><td class="l">세 집단 이상의 평균 비교</td><td class="l">조건이 3개 이상일 때</td></tr>
    <tr><td><b>카이제곱 검정</b></td><td class="l">비율(싹 텄다/안 텄다)이 조건마다 다른지</td><td class="l">발아율 비교</td></tr></table></div>`;
}

/* =====================================================================
   6차시 결과 보고서
   ===================================================================== */
function reportProgress() { const ks = REPORT_KEYS(); return [ks.filter(k => filled(REPORT.data[k])).length, ks.length]; }
function refreshReportMeta() {
  if ($('#reportPage')) { const [d, t] = reportProgress(); setProg(d, t);
    $$('.sec-chips a').forEach(a => { const s = REPORT_SECTIONS.find(x => x[0] === a.getAttribute('href').slice(1)); if (s) a.classList.toggle('ok', s[2].filter(q => q[0] !== 'ai_use').every(q => filled(REPORT.data[q[0]]))); }); }
}
VIEWS.report = function () {
  const P = PLAN, H = P.hypothesis || {}, sub = !!REPORT.submitted_at, [d, t] = reportProgress();
  const last = recDates().filter(x => okRecs().some(r => r.date === x)).pop();
  const keyTable = last ? `<div class="tbl-wrap" style="margin-top:8px"><table class="tbl"><tr><th>조건</th><th>발아율</th><th>평균 뿌리 (cm)</th><th>SD</th>${depOn('stem') ? '<th>평균 줄기 (cm)</th>' : ''}</tr>
    ${P.conditions.map((c, i) => { const r = recOf(last, c.id); return `<tr><td class="l"><span style="color:${condColor(i)}">●</span> ${esc(c.name)}</td><td>${r ? fx(MEASURES.germ.get(r), 1) + '%' : '–'}</td><td>${r ? fx(S.mean(r.lengths), 1) : '–'}</td><td>${r ? fx(S.sd(r.lengths), 2) : '–'}</td>${depOn('stem') ? `<td>${r ? fx(S.mean(r.stems), 1) : '–'}</td>` : ''}</tr>`; }).join('')}</table>
    <div class="fh" style="margin-top:6px">${dLabel(last)} 기준 · 자동으로 만든 표예요.</div></div>` : '<div class="tip">아직 기록이 없어요.</div>';
  const ov = `<div class="kv" style="margin-top:6px"><dt>탐구 질문</dt><dd>${esc(P.question || '–')}</dd><dt>가설</dt><dd>${esc(H.ifPart || '')} ${esc(H.thenPart || '') || '–'}</dd>
    <dt>조작변인</dt><dd>${esc(P.variable || '–')} — ${P.conditions.map(c => esc(c.name) + (c.isBase ? '(기준)' : '')).join(', ')}</dd><dt>종속변인</dt><dd>${(P.dep || []).map(k => DEP[k]?.[0]).filter(Boolean).join(', ') || '–'}</dd>
    <dt>통제변인</dt><dd>${esc((P.ctrl || []).filter(c => c.on && c.name).map(c => c.name).join(', ') || '–')}</dd><dt>실험 기간</dt><dd>${P.design.startDate ? fmtDate(P.design.startDate) : '–'}부터 ${P.design.days || '–'}일 · 기록 ${recDates().length}일</dd></div>`;
  V().innerHTML = `<div id="reportPage">${docHead({ title: '4-1 결과 보고서', status: sub ? '<span class="tag ok">제출함</span>' : '<span class="tag wait">작성 중</span>', done: d, total: t,
      acts: `${sub ? '' : '<button class="btn navy" id="submitR">제출하기</button>'}<button class="btn round" onclick="print()">인쇄 / PDF</button>` })}
    ${sub ? `<div class="tip">보고서를 ${esc(REPORT.submitted_at)}에 제출했어요. 고쳐야 하면 선생님께 말씀드려요.</div>` : ''}
    <nav class="sec-chips">${REPORT_SECTIONS.map(([id, tt, qs]) => `<a href="#${id}" class="${qs.filter(q => q[0] !== 'ai_use').every(q => filled(REPORT.data[q[0]])) ? 'ok' : ''}">${tt}</a>`).join('')}</nav>
    ${REPORT_SECTIONS.map(([id, tt, qs], si) => `<section class="sec" id="${id}"><h3>${si + 1}. ${tt}</h3>
      ${id === 'rs1' ? `<div class="lead">설계서에서 가져온 내용이에요.</div>${ov}` : ''}${id === 'rs2' ? `<div class="lead">마지막 기록 날짜의 핵심 수치예요. <a href="#graphs">그래프</a> · <a href="#data">데이터 표</a></div>${keyTable}` : ''}
      ${id === 'rs3' ? '<div class="lead"><a href="#stats">통계 분석</a> 화면에서 쓴 답이 여기에 함께 보여요.</div>' : ''}${id === 'rs4' ? '<div class="lead"><a href="#interp">3-5 분석과 해석</a>에서 쓴 답이 이어져요.</div>' : ''}${id === 'rs6' ? '<div class="lead"><a href="#aifb">4-2 AI 보고서 피드백</a>을 받고 제출해요.</div>' : ''}
      ${qs.map(([k, q, h]) => `${fl(q, esc(h || ''))}${rta(k, '', 4)}`).join('')}</section>`).join('')}</div>`;
  const sb = $('#submitR'); if (sb) sb.onclick = async () => {
    if (SAMPLE_MODE) return toast('샘플에서는 제출할 수 없어요.');
    const [d2, t2] = reportProgress();
    if (!confirm(`보고서를 제출할까요? (${d2}/${t2}칸 작성)\n제출한 뒤에는 고칠 수 없어요.`)) return;
    await saveRepNow();
    try { await api('/api/report/submit', { method: 'POST' }); REPORT.submitted_at = new Date().toISOString().slice(0, 16).replace('T', ' '); toast('보고서를 제출했어요. 수고했어요!'); route(); } catch (e) { toast(e.message); }
  };
};

// boot() 는 student.html 맨 끝에서 불러요 (student-x.js, sample.js 를 먼저 읽은 뒤)
