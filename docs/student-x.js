// =====================================================================
// 무씨 발아 탐구 — 추가 활동 (설문 · 배경 지식 · AI 기능 · 품질 점검 · 해석 · 포스터 · 샘플 모드)
// student.js 다음에 불러와요.
// =====================================================================

/* ---------------- AI 공통 ---------------- */
const AI_KIND_NAME = { tutor: '문답 튜터', design: '설계 점검', photo: '사진 판독', journal: '관찰 일지 피드백', analysis: '분석 도우미', feedback: '보고서 피드백', explain: '개념 설명' };
const usedToday = () => AI.log.filter(l => (l.created_at || '').slice(0, 10) === todayKST()).length;
function aiLine() {
  if (SAMPLE_MODE) return '샘플 응답을 보여 줘요';
  return AI.status?.on ? `AI 연결됨 · 오늘 ${usedToday()}/${AI.status.limit}회 사용` : 'AI 키가 아직 없어서 규칙 기반 점검으로 대신해요 (선생님이 연결하면 AI가 답해요)';
}
const aiWait = msg => `<div class="ai-wait"><span class="dots"><i></i><i></i><i></i></span>${esc(msg)}</div>`;
async function askAI(kind, payload = {}) {
  if (SAMPLE_MODE) { await new Promise(r => setTimeout(r, 700)); const r = sampleAI(kind, payload); AI.log.unshift(r.log); return r; }
  const body = { kind, ...payload }; delete body._photo; delete body._sm;
  const r = await api('/api/ai', { method: 'POST', body });
  if (r.fallback) return r;
  if (r.relay) {
    let out;
    try { out = await relayCall(r.relay); } catch (e) { out = { text: '', err: e.message }; }
    const s2 = await api('/api/ai/save', { method: 'POST', body: { ...r.save, text: out.text || '', model: out.model || '', err: out.err || '' } });
    if (s2.log) AI.log.unshift(s2.log);
    return s2;
  }
  if (r.log) AI.log.unshift(r.log);
  return r;
}
function planText() {
  const P = PLAN, H = P.hypothesis || {}, D = P.design || {};
  return [`탐구 질문: ${P.question || '(비어 있음)'}`, `관찰·궁금증: ${P.problem?.observe || ''} / ${P.problem?.wonder || ''}`,
    `가설: 만약 ${H.ifPart || '?'} → ${H.thenPart || '?'} / 근거: ${H.reason || '(없음)'} / 예상: ${H.predict || ''}`,
    `조작변인: ${P.variable || '(없음)'} (${P.unit || ''}) 조건: ${P.conditions.map(c => `${c.name}${c.value ? '=' + c.value : ''}${c.water != null ? ' 물' + c.water + 'mL' : ''}${c.isBase ? '[기준]' : ''}`).join(', ')}`,
    `종속변인: ${(P.dep || []).map(k => DEP[k]?.[0]).join(', ')} / 측정 기준: ${P.depHow || '(없음)'}`,
    `통제변인: ${(P.ctrl || []).filter(c => c.on).map(c => `${c.name}(${c.how})`).join('; ')}`,
    `규모: 조건 ${P.conditions.length}개 × 접시 ${D.dishes || 1}개 × 씨앗 ${P.seedsPerDish || '?'}알, 기간 ${D.days || '?'}일, 시작 ${D.startDate || '?'}, 장소 ${D.place || '?'}`,
    `물 주기: 기본 ${P.waterRule?.base ?? '?'}mL, 마르면 +${P.waterRule?.extra ?? '?'}, 금요일 +${P.waterRule?.weekendExtra ?? '?'}`,
    `과정: ${(D.procedure || []).filter(filled).join(' → ')}`, `측정·기록: ${D.measure || ''}`, `제외 기준: ${P.exclude || '(없음)'}`, `안전: ${D.safety || '(없음)'}`].join('\n');
}
const LV = { '잘함': 'ok', '보완': 'wait', '부족': 'ex' };
function designReviewHTML(j) {
  if (!j) return '';
  return `${j._local ? '<div class="tip">AI 키가 없어 <b>규칙 기반 점검</b> 결과예요. 선생님이 AI를 연결하면 더 자세한 피드백을 받아요.</div>' : ''}
    <div class="tbl-wrap"><table class="tbl"><tr><th>기준</th><th style="width:70px">수준</th><th>살펴볼 점</th><th>스스로 답해 볼 질문</th></tr>
    ${(j.items || []).map(it => `<tr><td class="l"><b>${esc(it.criterion)}</b></td><td><span class="tag ${LV[it.level] || ''}">${esc(it.level || '')}</span></td><td class="l">${esc(it.comment || '')}</td><td class="l small">${esc(it.question || '')}</td></tr>`).join('')}</table></div>
    ${(j.strengths || []).length ? `<div class="explain"><b>잘한 점</b><ul>${j.strengths.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    ${j.priority ? `<div class="result"><b>가장 먼저 고칠 것</b><br>${esc(j.priority)}</div>` : ''}`;
}
function localDesignReview() {
  const P = PLAN, H = P.hypothesis || {}, D = P.design || {}, iss = designIssues(), has = page => iss.filter(x => x[1] === page).length;
  const lvl = (bad, warn) => bad ? '부족' : warn ? '보완' : '잘함';
  const items = [
    { criterion: '탐구 질문', level: lvl(!filled(P.question), iss.some(x => /탐구 질문/.test(x[0]))), comment: filled(P.question) ? `“${P.question}”` : '탐구 질문이 비어 있어요.', question: '질문만 읽어도 무엇을 바꾸고 무엇을 재는지 알 수 있나요?' },
    { criterion: '가설과 근거', level: lvl(!filled(H.ifPart) || !filled(H.thenPart), !filled(H.reason)), comment: filled(H.reason) ? '근거가 적혀 있어요. 배경 지식과 연결되는지 확인해요.' : '가설의 근거가 비어 있어요.', question: '왜 그렇게 예상했나요? 배운 내용이나 경험 중 무엇이 근거인가요?' },
    { criterion: '조작변인과 조건', level: lvl(P.conditions.length < 2, P.conditions.filter(c => c.isBase).length !== 1), comment: `조건 ${P.conditions.length}개: ${P.conditions.map(c => c.name).join(', ')}`, question: '조건 사이 간격(예: 물의 양 차이)은 결과 차이를 볼 만큼 충분한가요?' },
    { criterion: '종속변인과 측정 방법', level: lvl(!(P.dep || []).length, !filled(P.depHow)), comment: filled(P.depHow) ? '측정 기준이 정해져 있어요.' : '‘싹 텄다’의 기준이나 길이 재는 방법이 없어요.', question: '모둠원 누가 재도 같은 값이 나오게 하려면 어떤 기준이 필요할까요?' },
    { criterion: '통제변인', level: lvl((P.ctrl || []).filter(c => c.on).length < 3, (P.ctrl || []).some(c => c.on && clashes(c.name))), comment: `같게 할 것 ${(P.ctrl || []).filter(c => c.on).length}개`, question: '접시를 두는 자리(창가 쪽, 안쪽)가 결과에 영향을 줄 수 있을까요?' },
    { criterion: '반복과 표본 수', level: lvl((Number(P.seedsPerDish) || 0) < 5, (Number(P.seedsPerDish) || 0) < 10 || (Number(D.dishes) || 1) < 2), comment: `접시당 ${P.seedsPerDish || '?'}알 × 조건마다 ${D.dishes || 1}접시`, question: '한 접시에 문제가 생기면(곰팡이 등) 그 조건의 데이터는 어떻게 되나요?' },
    { criterion: '안전과 제외 기준', level: lvl(!filled(P.exclude) && !filled(D.safety), !filled(P.exclude) || !filled(D.safety)), comment: filled(P.exclude) ? `제외 기준: ${P.exclude}` : '분석에서 뺄 기준이 없어요.', question: '실험 전에 제외 기준을 정해 두면 왜 공정할까요?' },
  ];
  const strengths = items.filter(i => i.level === '잘함').slice(0, 2).map(i => `${i.criterion}이(가) 잘 정리되어 있어요.`);
  return { items, strengths, priority: iss[0] ? iss[0][0] : '큰 문제는 없어요. 모둠원끼리 설계서를 소리 내어 읽으며 마지막으로 확인해요.' };
}

/* ---------------- 1-2 / 4-4 설문 ---------------- */
const SURVEY = [
  '나는 과학 탐구 질문을 스스로 만들 수 있다.', '나는 변인을 통제한 공정한 실험을 설계할 수 있다.', '나는 실험 데이터를 정확하게 측정하고 기록할 수 있다.',
  '나는 표와 그래프로 데이터를 정리하고 해석할 수 있다.', '나는 평균, 표준편차, p값 같은 통계로 결과를 비교할 수 있다.', '나는 AI가 준 답이 맞는지 근거를 찾아 확인할 수 있다.',
  '나는 과학 탐구 활동이 재미있다.', '나는 데이터를 근거로 결론을 말할 수 있다.'];
const SV_SHORT = ['질문 만들기', '실험 설계', '측정·기록', '표·그래프', '통계 비교', 'AI 검증', '흥미', '근거 결론'];
const memberList = () => PLAN.members.map((m, i) => ({ i, name: m.name || `모둠원 ${i + 1}` })).filter((m, i) => filled(PLAN.members[i].name));
function surveyDone(kind) { const d = jget(kind + '_json', {}), ms = memberList(); return ms.length > 0 && ms.every(m => (d[m.i] || []).filter(v => v >= 1).length === SURVEY.length); }
function surveyTable(kind) {
  const d = jget(kind + '_json', {}), ms = memberList(), dis = kind === 'post' && REPORT.submitted_at && false ? 'disabled' : '';
  if (!ms.length) return '<div class="tip warn">먼저 <a href="#team">1-1 모둠 구성</a>에서 모둠원 이름을 적어요.</div>';
  return `<div class="tbl-wrap"><table class="tbl survey"><tr><th class="l">문항 (1 전혀 아니다 ~ 5 매우 그렇다)</th>${ms.map(m => `<th>${esc(m.name)}</th>`).join('')}</tr>
    ${SURVEY.map((q, k) => `<tr><td class="l">${k + 1}. ${esc(q)}</td>${ms.map(m => `<td><div class="lik" data-sv="${kind}" data-m="${m.i}" data-k="${k}">${[1, 2, 3, 4, 5].map(v => `<button type="button" class="${(d[m.i] || [])[k] === v ? 'on' : ''}" ${dis}>${v}</button>`).join('')}</div></td>`).join('')}</tr>`).join('')}</table></div>`;
}
function bindSurvey() {
  $$('.lik').forEach(box => box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const kind = box.dataset.sv, d = jget(kind + '_json', {}), m = box.dataset.m, k = +box.dataset.k;
    d[m] ||= Array(SURVEY.length).fill(0); d[m][k] = +b.textContent; jset(kind + '_json', d);
    box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    const st = $('#svState'); if (st) st.outerHTML = svState(kind);
  });
}
const svState = kind => `<span id="svState" class="tag ${surveyDone(kind) ? 'ok' : 'wait'}">${surveyDone(kind) ? '모두 응답함' : '응답 중'}</span>`;
VIEWS.pre = function () {
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>1-2 사전 설문 ${svState('pre')}</h1></div>
    <div class="lead">탐구를 시작하기 전 <b>지금 내 모습</b>을 솔직하게 골라요. 점수가 아니라 성장을 보려는 거예요. 4단계 끝에 같은 문항으로 <b>사후 설문</b>을 해서 비교해요.</div></div>
    <div class="sec"><h3>탐구 역량 자기 평가</h3>${surveyTable('pre')}</div>
    <div class="sec"><h3>이번 탐구에서 기대하는 것</h3>${fl('모둠원 각자 한 줄씩 (이름: 기대)')}${rta('pre_hope', '예: 지민: 통계를 제대로 써 보고 싶다 / 서준: AI를 실험에 어떻게 쓰는지 알고 싶다', 3)}</div>`;
  bindSurvey();
};

/* ---------------- 1-3 배경 지식 탐구 ---------------- */
const QUIZ = [
  ['씨앗이 싹 트기 시작할 때 가장 먼저 필요한 것은?', ['햇빛', '물', '비료', '흙'], 1, '씨앗은 물을 흡수해 부풀면서(흡수) 효소가 움직이기 시작해요. 햇빛은 싹 튼 뒤 광합성에 필요해요.'],
  ['무씨에서 가장 먼저 껍질 밖으로 나오는 부분은?', ['떡잎', '줄기', '어린뿌리(유근)', '본잎'], 2, '대부분의 쌍떡잎식물은 어린뿌리가 먼저 나와 물을 흡수하고 몸을 고정해요.'],
  ['물을 너무 많이 줘서 씨앗이 잠기면 싹이 잘 트지 않는 까닭은?', ['씨앗이 녹아서', '산소가 부족해서', '온도가 올라가서', '빛이 막혀서'], 1, '물에 잠기면 공기(산소)가 부족해 호흡을 못 하고 썩거나 곰팡이가 생길 수 있어요.'],
  ['무씨의 떡잎은 몇 장일까?', ['1장', '2장', '3장', '4장'], 1, '무는 쌍떡잎식물이라 떡잎이 2장이고, 하트 모양으로 벌어져요.'],
  ['공정한 실험을 위해 꼭 해야 하는 것은?', ['조건을 여러 개 한꺼번에 바꾼다', '바꾸는 조건 하나 말고는 모두 같게 한다', '결과가 좋은 접시만 기록한다', '씨앗 수를 접시마다 다르게 한다'], 1, '조작변인 하나만 바꾸고 나머지(통제변인)는 같게 해야 차이의 원인을 알 수 있어요.'],
];
function seedSVG() {
  return `<svg viewBox="0 0 520 220" class="seedsvg" role="img" aria-label="무씨 발아 구조">
    <g transform="translate(40,40)"><ellipse cx="60" cy="70" rx="46" ry="36" fill="#c8946a" stroke="#8b5e34" stroke-width="3"/><ellipse cx="60" cy="70" rx="34" ry="25" fill="#f3e2b8"/><path d="M38 72c8-14 28-16 44-4" stroke="#7aa33f" stroke-width="5" fill="none" stroke-linecap="round"/>
      <text x="60" y="130" text-anchor="middle" font-size="13" font-weight="700" fill="#0b2545">① 씨앗 (물 흡수 전)</text></g>
    <path d="M170 110h28" stroke="#9aa8bf" stroke-width="3" marker-end="url(#ar2)"/>
    <g transform="translate(210,30)"><ellipse cx="50" cy="60" rx="40" ry="30" fill="#d9a77b" stroke="#8b5e34" stroke-width="3"/><path d="M60 85c4 30-6 60 4 90" stroke="#f4f1e6" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M60 85c4 30-6 60 4 90" stroke="#c9c2a3" stroke-width="1.5" fill="none"/>
      <text x="80" y="160" font-size="12" fill="#33415c">어린뿌리(유근)</text><text x="50" y="22" text-anchor="middle" font-size="12" fill="#33415c">씨껍질</text>
      <text x="40" y="200" text-anchor="middle" font-size="13" font-weight="700" fill="#0b2545">② 뿌리가 나옴 = 발아</text></g>
    <path d="M325 110h28" stroke="#9aa8bf" stroke-width="3" marker-end="url(#ar2)"/>
    <g transform="translate(370,10)"><path d="M60 70c-30-30-58-10-50 6 8 14 38 10 50-6z" fill="#6cc04a"/><path d="M60 70c30-30 58-10 50 6-8 14-38 10-50-6z" fill="#6cc04a"/><path d="M60 72v70" stroke="#e8f2c8" stroke-width="6"/><path d="M60 142c2 20-4 36 2 52" stroke="#f4f1e6" stroke-width="5" fill="none"/>
      <path d="M58 160l-12 4M62 168l12 3M58 178l-12 2" stroke="#d6d0b4" stroke-width="1.4"/><text x="118" y="70" font-size="12" fill="#33415c">떡잎 2장</text><text x="70" y="110" font-size="12" fill="#33415c">줄기(배축)</text><text x="72" y="178" font-size="12" fill="#33415c">뿌리털</text>
      <text x="60" y="212" text-anchor="middle" font-size="13" font-weight="700" fill="#0b2545">③ 떡잎이 벌어짐</text></g>
    <defs><marker id="ar2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#9aa8bf"/></marker></defs></svg>`;
}
VIEWS.bg = function () {
  const ans = jget('bg_ans_json', {}), D = REPORT.data, checked = D.bg_quiz != null && D.bg_quiz !== '';
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>1-3 배경 지식 탐구</h1></div><div class="lead">가설의 근거가 될 지식을 먼저 쌓아요. 그림과 설명을 읽고, 확인 퀴즈를 풀고, 더 조사한 내용을 정리해요.</div></div>
    <div class="sec"><h3>무씨는 어떻게 싹 틀까?</h3>${seedSVG()}
      <div class="grid2"><div class="explain"><b>발아에 필요한 조건</b><ul><li><b>물</b>: 씨앗이 물을 흡수하면 부풀고, 저장된 양분을 쓰는 효소가 일하기 시작해요.</li><li><b>알맞은 온도</b>: 너무 낮거나 높으면 효소가 잘 일하지 못해요.</li><li><b>산소</b>: 씨앗도 호흡으로 에너지를 얻어요. 물에 잠기면 산소가 부족해요.</li></ul></div>
      <div class="explain"><b>발아 뒤에 일어나는 일</b><ul><li>어린뿌리가 자라며 <b>뿌리털</b>이 생겨 물을 더 잘 흡수해요.</li><li>줄기(배축)가 자라 떡잎을 들어 올리고, 떡잎이 벌어져요.</li><li>떡잎이 초록색이 되면 <b>빛</b>으로 광합성을 시작해요.</li></ul></div></div></div>
    <div class="sec"><h3>확인 퀴즈 ${checked ? `<span class="tag ok">${D.bg_quiz}/${QUIZ.length}</span>` : ''}</h3>
      ${QUIZ.map(([q, os, a, why], k) => `<div class="quiz" data-k="${k}"><div class="qq">${k + 1}. ${esc(q)}</div><div class="qo">${os.map((o, j) => `<button type="button" class="${ans[k] === j ? 'on' : ''} ${checked ? (j === a ? 'right' : ans[k] === j ? 'wrong' : '') : ''}" data-j="${j}">${esc(o)}</button>`).join('')}</div>
        ${checked ? `<div class="qwhy ${ans[k] === a ? 'ok' : ''}">${ans[k] === a ? '정답!' : '다시 생각해 봐요.'} ${esc(why)}</div>` : ''}</div>`).join('')}
      <div class="row"><button class="btn pri" id="qCheck">${checked ? '다시 채점' : '채점하기'}</button>${checked ? '<button class="btn" id="qReset">다시 풀기</button>' : ''}</div></div>
    <div class="sec"><h3>더 조사하기</h3>${fl('조사한 내용 정리', '책, 교과서, 믿을 만한 누리집에서 찾은 내용을 우리 말로 정리해요. 가설의 근거로 쓸 내용이면 더 좋아요.')}${rta('bg_note', '예: 씨앗이 물을 흡수하면 지베렐린이라는 호르몬이 만들어져 저장 양분을 분해한다. 물이 너무 많으면 산소가 부족해 발아율이 떨어진다는 연구가 있다.', 5)}
      ${fl('참고 자료', '책 제목·쪽수, 누리집 이름과 주소')}${rta('bg_src', '예: 중학교 과학 2 교과서 120쪽 / 국립농업과학원 농업기술길잡이', 2)}</div>
    <div class="sec"><h3>AI에게 개념 물어보기 <span class="mai">AI</span></h3><div class="lead">궁금한 개념을 물어보면 무씨 실험 예로 짧게 설명해 줘요. 답은 교과서로 다시 확인해요.</div>
      <div class="row"><input class="in" id="exQ" placeholder="예: 지베렐린이 뭐예요? / 쌍떡잎식물과 외떡잎식물의 차이는?" style="flex:1"><button class="btn pri" id="exGo">물어보기</button></div><div class="muted small" style="margin-top:4px">${aiLine()}</div><div id="exOut"></div></div>`;
  $$('.quiz').forEach(qz => qz.onclick = e => { const b = e.target.closest('button'); if (!b) return; const a2 = jget('bg_ans_json', {}); a2[qz.dataset.k] = +b.dataset.j; jset('bg_ans_json', a2); qz.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#qCheck').onclick = () => { const a2 = jget('bg_ans_json', {}); REPORT.data.bg_quiz = String(QUIZ.filter((q, k) => a2[k] === q[2]).length); repDirty(); VIEWS.bg(); };
  const rs = $('#qReset'); if (rs) rs.onclick = () => { REPORT.data.bg_quiz = ''; jset('bg_ans_json', {}); VIEWS.bg(); };
  bindExplain();
};
function bindExplain() {
  const go = $('#exGo'); if (!go) return;
  go.onclick = async () => {
    const q = $('#exQ').value.trim(); if (!q) return toast('궁금한 것을 적어요.');
    const out = $('#exOut'); out.innerHTML = aiWait('설명을 준비하고 있어요…');
    try { const r = await askAI('explain', { q, context: '무씨 발아 탐구 중 학생 질문' });
      out.innerHTML = r.fallback ? '<div class="tip">AI가 아직 연결되지 않았어요. <a href="#guide">무씨 키우기 안내</a>와 교과서를 찾아보거나 선생님께 질문해요.</div>' : `<div class="ai-bubble"><b>싹싹이</b>${mdLite(r.text)}</div>`; }
    catch (e) { out.innerHTML = `<div class="tip warn">${esc(e.message)}</div>`; }
  };
}
const mdLite = t => '<div>' + esc(t || '').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^\s*[-*•]\s+/gm, '• ').replace(/\n/g, '<br>') + '</div>';

/* ---------------- 1-4 AI 문답 튜터 ---------------- */
const TUTOR_STARTERS = ['우리 탐구 질문이 괜찮은지 봐 주세요.', '조작변인을 무엇으로 할지 고민돼요.', '가설의 근거를 어떻게 써야 할지 모르겠어요.', '종속변인을 어떻게 재야 할까요?'];
function tutorHistory() { return AI.log.filter(l => l.kind === 'tutor').slice().reverse(); }
VIEWS.tutor = function () {
  const hist = tutorHistory();
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>1-4 AI 문답 튜터 <span class="mai">AI</span></h1></div>
      <div class="lead">튜터 <b>싹싹이</b>는 답을 알려 주지 않고 <b>질문</b>으로 생각을 넓혀 줘요. 우리 설계서 내용을 보고 대화해요. 대화는 자동으로 <a href="#ailog">AI 활용 기록</a>에 남아요.</div>
      <div class="muted small">${aiLine()}</div></div>
    <div class="sec chat"><div class="chat-log" id="chatLog">
      <div class="msg ai"><b>싹싹이</b>안녕하세요, ${esc(ME.group.nickname)} 연구팀! 무씨 발아 실험에서 무엇이 궁금한가요? 지금 생각한 탐구 질문이 있다면 그대로 적어 줘도 좋아요.</div>
      ${hist.map(h => `<div class="msg me">${esc(h.q)}</div><div class="msg ai"><b>싹싹이</b>${mdLite(h.a)}</div>`).join('')}</div>
      <div class="chips" style="margin:10px 0">${TUTOR_STARTERS.map(s => `<button class="chip" data-st="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <div class="chat-in"><textarea class="in" id="chatQ" rows="2" placeholder="생각을 적어요. (Enter 보내기 · Shift+Enter 줄바꿈)"></textarea><button class="btn pri" id="chatGo">보내기</button></div></div>
    <div class="sec"><h3>대화한 뒤 정리</h3>${fl('튜터와 이야기하며 바뀐 생각', '처음 질문과 지금 질문을 비교해 적어요. 이 내용을 바탕으로 1-5에서 탐구 질문을 우리 말로 써요.')}${rta('tutor_after', '예: 처음엔 “물을 주면 잘 자랄까?”였는데, 물의 양을 3가지로 나누고 발아율과 뿌리 길이를 재기로 했다.', 3)}
      <a class="btn" href="#problem">1-5 문제 인식과 가설로 가기 →</a></div>`;
  const log = $('#chatLog'); log.scrollTop = log.scrollHeight;
  const send = async (text) => {
    const q = (text ?? $('#chatQ').value).trim(); if (!q) return; $('#chatQ').value = '';
    log.insertAdjacentHTML('beforeend', `<div class="msg me">${esc(q)}</div><div class="msg ai pending">${aiWait('생각하는 중…')}</div>`); log.scrollTop = log.scrollHeight;
    const history = tutorHistory().slice(-6).flatMap(h => [{ role: 'user', text: h.q }, { role: 'model', text: h.a }]);
    let ans;
    try { const r = await askAI('tutor', { q, history, context: planText() }); ans = r.fallback ? localTutor(q) : r.text; if (r.fallback) AI.log.unshift({ id: Date.now(), kind: 'tutor', q, a: ans, created_at: new Date().toISOString().slice(0, 16).replace('T', ' '), local: true }); }
    catch (e) { ans = '⚠ ' + e.message; }
    log.querySelector('.pending').outerHTML = `<div class="msg ai"><b>싹싹이</b>${mdLite(ans)}</div>`; log.scrollTop = log.scrollHeight;
  };
  $('#chatGo').onclick = () => send();
  $('#chatQ').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } };
  $$('[data-st]').forEach(b => b.onclick = () => send(b.dataset.st));
};
function localTutor(q) {
  const P = PLAN, H = P.hypothesis || {};
  if (!filled(P.variable)) return '좋은 시작이에요. 무씨가 싹 트는 데 영향을 줄 것 같은 것(물, 빛, 온도, 바닥 재료 등) 중에서 **한 가지만** 골라 바꾼다면 무엇을 고를 건가요? 그걸 고른 이유도 말해 줄래요?';
  if (!filled(P.question)) return `조작변인을 ‘${P.variable}’(으)로 정했네요. 그럼 ${P.variable}을(를) 바꿨을 때 무씨의 **무엇이** 달라지는지 어떻게 확인할 수 있을까요? 눈으로 세거나 자로 잴 수 있는 것을 떠올려 봐요.`;
  if (!(P.dep || []).length || !filled(P.depHow)) return '측정할 것을 정했다면, 모둠원 누가 재도 **같은 값**이 나오려면 어떤 기준이 필요할까요? 예를 들어 ‘싹 텄다’는 언제부터라고 볼까요?';
  if (!filled(H.reason)) return '가설을 세웠네요! 그렇게 예상한 **근거**는 무엇인가요? 1-3 배경 지식에서 읽은 내용 중 연결되는 것이 있나요?';
  if ((Number(P.seedsPerDish) || 0) < 10) return '접시 하나에 씨앗을 몇 알 놓을지 생각해 봤나요? 씨앗이 5알이면 한 알 차이가 발아율 20%나 돼요. 결과가 우연에 덜 흔들리게 하려면 어떻게 할까요?';
  return `탐구 질문 “${P.question}”이 꽤 구체적이에요. 마지막으로 하나만 생각해 봐요. ${P.variable} 말고도 결과에 영향을 줄 수 있는 것 중, 우리가 놓친 것은 없을까요? 접시를 두는 **자리**는 어떨까요?`;
}

/* ---------------- 2-4 AI 사진 판독 ---------------- */
let APH = null;
VIEWS.aiphoto = function () {
  const res = jget('aiph_json', {}), list = PHOTOS.filter(p => p.cond_id);
  if (!APH || !list.some(p => p.id == APH)) APH = list[0]?.id;
  const cur = list.find(p => p.id == APH), r = cur && res[cur.id];
  const rec = cur && RECORDS.find(x => x.date === cur.date && x.cond_id === cur.cond_id);
  const judged = Object.values(res).filter(x => x.judge), agree = judged.filter(x => x.judge === '일치').length;
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>2-4 AI 사진 판독 <span class="mai">AI</span></h1></div>
      <div class="lead">AI가 접시 사진에서 <b>싹 튼 수와 특징</b>을 읽어요. 우리 기록과 비교해서 <b>누가 맞는지 직접 판단</b>해요. AI도 틀릴 수 있어요!</div><div class="muted small">${aiLine()}</div>
      <div class="sumbox" style="margin-top:10px"><div>판독한 사진<b>${Object.keys(res).length}장</b></div><div>판단 완료<b>${judged.length}장</b></div><div>AI와 일치<b>${judged.length ? Math.round(100 * agree / judged.length) + '%' : '–'}</b></div><div>올린 사진<b>${list.length}장</b></div></div></div>
    ${!list.length ? '<div class="sec"><p class="muted">조건을 정해 올린 사진이 없어요. <a href="#photos">사진 기록</a>에서 먼저 올려요.</p></div>' : `
    <div class="sec"><h3>사진 고르기</h3><div class="thumbs">${list.map(p => `<button class="thumb ${p.id == APH ? 'on' : ''} ${res[p.id] ? 'done' : ''}" data-ph="${p.id}"><img src="${esc(p.url)}" alt=""><span>${dLabel(p.date)} · ${esc(p.cond_name)}</span>${res[p.id]?.judge ? `<i>${esc(res[p.id].judge)}</i>` : ''}</button>`).join('')}</div></div>
    <div class="sec"><div class="grid2 aph">
      <div><img class="aph-img" src="${esc(cur.url)}" alt=""><div class="muted small">${fmtDate(cur.date)} · ${dLabel(cur.date)} · ${esc(cur.cond_name)}${cur.caption ? ' · ' + esc(cur.caption) : ''}</div></div>
      <div><h3 style="margin-top:0">판독 결과</h3>
        <div class="tbl-wrap"><table class="tbl"><tr><th></th><th>우리 기록</th><th>AI 판독</th></tr>
          <tr><td class="l">놓은 씨앗</td><td>${rec?.seeds ?? '–'}</td><td>${r?.ai?.seeds_visible ?? '–'}</td></tr>
          <tr><td class="l"><b>싹 튼 수</b></td><td><b>${rec?.germinated ?? '–'}</b></td><td><b>${r?.ai?.germinated_estimate ?? '–'}</b></td></tr>
          <tr><td class="l">AI 확신</td><td>–</td><td>${esc(r?.ai?.confidence || '–')}</td></tr></table></div>
        ${r?.ai ? `<div class="explain"><b>AI가 본 특징</b><ul>${(r.ai.features || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${(r.ai.cautions || []).length ? `<b>사진만으로 어려운 점</b><ul>${r.ai.cautions.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${r.ai.tip ? `<div class="small muted">📷 ${esc(r.ai.tip)}</div>` : ''}</div>` : ''}
        <button class="btn pri" id="aphGo">${r?.ai ? '🤖 다시 판독' : '🤖 AI로 판독하기'}</button>
        ${r?.ai ? `<div style="margin-top:14px">${fl('우리의 판단', 'AI와 우리 기록 중 무엇이 맞나요? 사진을 확대해서 다시 세어 봐요.')}
          <div class="seg" id="aphJ">${['일치', 'AI가 틀림', '우리 기록을 고쳐야 함', '판단하기 어려움'].map(o => `<button type="button" class="${r.judge === o ? 'on' : ''}">${o}</button>`).join('')}</div>
          ${fl('판단한 까닭')}<textarea class="in" id="aphWhy" rows="2" placeholder="예: AI는 껍질만 벌어진 씨앗도 싹 튼 것으로 셌다. 우리 기준(뿌리 1mm 이상)으로는 12개가 맞다.">${esc(r.why || '')}</textarea></div>` : ''}
      </div></div></div>`}`;
  $$('[data-ph]').forEach(b => b.onclick = () => { APH = b.dataset.ph; VIEWS.aiphoto(); });
  const img = $('.aph-img'); if (img) img.onclick = () => lightbox(cur.url, cur.cond_name);
  const go = $('#aphGo'); if (go) go.onclick = async () => {
    go.disabled = true; go.textContent = '판독 중…';
    try {
      const ctx = `조건: ${cur.cond_name}, ${dLabel(cur.date)}(${cur.date}), 접시에 놓은 씨앗: ${rec?.seeds ?? PLAN.seedsPerDish}알. 우리 모둠 싹 튼 기준: ${PLAN.depHow || '뿌리가 껍질 밖으로 보이면'}.`;
      const out = await askAI('photo', { photoId: cur.id, context: ctx, ref: 'photo:' + cur.id, _photo: cur });
      if (out.fallback) { toast('AI가 연결되지 않아 사진 판독을 할 수 없어요. 선생님께 AI 연결을 부탁해요.'); go.disabled = false; go.textContent = '🤖 AI로 판독하기'; return; }
      const all = jget('aiph_json', {}); all[cur.id] = { ...(all[cur.id] || {}), ai: out.json || { features: [out.text] }, at: todayKST() }; jset('aiph_json', all); saveRepNow(); VIEWS.aiphoto();
    } catch (e) { toast(e.message); go.disabled = false; go.textContent = '🤖 AI로 판독하기'; }
  };
  const j = $('#aphJ'); if (j) {
    j.onclick = e => { const b = e.target.closest('button'); if (!b) return; j.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); const all = jget('aiph_json', {}); all[cur.id].judge = b.textContent; jset('aiph_json', all); };
    $('#aphWhy').oninput = e => { const all = jget('aiph_json', {}); all[cur.id].why = e.target.value; jset('aiph_json', all); };
  }
};

/* ---------------- 2-5 관찰 일지 ---------------- */
const jrKey = d => 'jr_' + d.replace(/-/g, '');
VIEWS.journal = function () {
  const days = [...new Set([...recDates(), todayKST()])].sort().reverse(), fb = jget('jrfb_json', {});
  const n = days.filter(d => filled(REPORT.data[jrKey(d)])).length;
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>2-5 관찰 일지 <span class="tag ${n >= 3 ? 'ok' : 'wait'}">${n}일 작성</span></h1></div>
      <div class="lead">숫자로 적기 어려운 변화를 글로 남겨요. <b>본 것(사실)</b>과 <b>생각한 것(해석)</b>을 나눠 쓰면 좋은 일지가 돼요. 3일 이상 써요.</div>
      <div class="explain"><b>좋은 관찰 일지의 4가지</b><ul><li><b>본 것</b>: 색, 모양, 길이, 개수 — “떡잎이 연두색으로 벌어졌다”</li><li><b>비교</b>: 어제와, 다른 조건과 — “많이 조건은 아직 껍질만 벌어졌다”</li><li><b>생각</b>: 왜 그럴까? — “물이 고여 산소가 부족한 것 같다”</li><li><b>궁금한 것</b>: 내일 확인할 것</li></ul></div></div>
    ${days.map(d => `<div class="sec jr"><div class="row"><h3 style="margin:0">${dLabel(d)} · ${fmtDate(d)} (${wday(d)})</h3><span style="flex:1"></span>${PHOTOS.filter(p => p.date === d).slice(0, 4).map(p => `<img class="jr-th" src="${esc(p.url)}" alt="" data-src="${esc(p.url)}">`).join('')}</div>
      ${rta(jrKey(d), '본 것: \n비교: \n생각: \n궁금한 것: ', 5)}
      <div class="row"><button class="btn sm" data-jfb="${d}">🤖 AI 피드백</button><span class="muted small">${aiLine()}</span></div>
      <div class="jfb" id="jfb_${d.replace(/-/g, '')}">${fb[d] ? `<div class="ai-bubble"><b>싹싹이</b>${mdLite(fb[d])}</div>` : ''}</div></div>`).join('')}`;
  $$('.jr-th').forEach(i => i.onclick = () => lightbox(i.dataset.src, ''));
  $$('[data-jfb]').forEach(b => b.onclick = async () => {
    const d = b.dataset.jfb, txt = REPORT.data[jrKey(d)] || ''; if (txt.trim().length < 15) return toast('일지를 조금 더 쓰고 피드백을 받아요.');
    const box = $('#jfb_' + d.replace(/-/g, '')); box.innerHTML = aiWait('일지를 읽고 있어요…');
    try { const r = await askAI('journal', { context: `조작변인: ${PLAN.variable}, 조건: ${PLAN.conditions.map(c => c.name).join(', ')}\n${dLabel(d)} 관찰 일지:\n${txt}`, ref: 'journal:' + d });
      const t = r.fallback ? localJournal(txt) : r.text; const all = jget('jrfb_json', {}); all[d] = t; jset('jrfb_json', all);
      box.innerHTML = `<div class="ai-bubble"><b>${r.fallback ? '자동 점검' : '싹싹이'}</b>${mdLite(t)}</div>`; }
    catch (e) { box.innerHTML = `<div class="tip warn">${esc(e.message)}</div>`; }
  });
};
function localJournal(t) {
  const out = [];
  out.push(/\d/.test(t) ? '- 수치를 넣어 기록했어요. 좋아요!' : '- 개수나 길이처럼 **숫자와 단위**를 하나 이상 넣어 보세요.');
  out.push(/생각|같다|때문|왜/.test(t) ? '- 생각(해석)을 적었어요. 그 생각이 **본 것** 중 무엇에서 나왔는지 한 번 더 적어 보세요.' : '- 본 것만 적었어요. **왜 그런지** 내 생각을 한 줄 더해 보세요.');
  out.push(/보다|비해|어제|조건/.test(t) ? '- 다른 조건이나 어제와 비교했어요.' : '- **어제** 또는 **다른 조건**과 비교하는 문장을 넣어 보세요.');
  out.push('- 내일 확인할 것을 하나 정해 두면 관찰이 이어져요.');
  return out.join('\n');
}

/* ---------------- 2-6 데이터 품질 점검 ---------------- */
function qualityIssues() {
  const out = [], P = PLAN, dates = recDates();
  if (dates.length) {
    const s = new Date(startDate() + 'T00:00:00'), e = new Date(dates[dates.length - 1] + 'T00:00:00');
    for (let t = new Date(s); t <= e; t.setDate(t.getDate() + 1)) { const d = t.toISOString().slice(0, 10), w = t.getDay();
      if (!dates.includes(d) && w !== 0 && w !== 6) out.push({ lv: 'warn', d, c: '전체', t: '기록이 없는 평일이에요.', fix: '지어내서 채우지 말고 빈칸으로 두고, 보고서 한계에 적어요.' }); }
  }
  P.conditions.forEach(c => {
    const mine = RECORDS.filter(r => r.cond_id === c.id).sort((a, b) => a.date < b.date ? -1 : 1);
    mine.forEach((r, k) => {
      const pr = mine[k - 1];
      if (pr && r.germinated != null && pr.germinated != null && r.germinated < pr.germinated) out.push({ lv: 'bad', d: r.date, c: c.name, t: `싹 튼 수가 전날(${pr.germinated})보다 줄었어요(${r.germinated}).`, fix: '누적으로 세었는지 확인하고, 실수라면 관찰 기록에서 고쳐요.' });
      if (r.germinated != null && r.lengths.length > r.germinated) out.push({ lv: 'warn', d: r.date, c: c.name, t: `뿌리 길이 ${r.lengths.length}개가 싹 튼 수(${r.germinated})보다 많아요.`, fix: '싹 튼 씨앗만 재요.' });
      if (r.lengths.length >= 4) { const q1 = S.quant(r.lengths, .25), q3 = S.quant(r.lengths, .75), iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
        const odd = r.lengths.filter(v => v < lo || v > hi); if (odd.length && iqr > 0) out.push({ lv: 'info', d: r.date, c: c.name, t: `이상값 후보: ${odd.map(v => v.toFixed(1)).join(', ')}cm (나머지와 많이 달라요)`, fix: '사진으로 다시 확인해요. 잘못 잰 것이 아니면 지우지 말고 그대로 둬요.' }); }
      const plan = c.water ?? P.waterRule?.base; if (plan != null && r.water_ml != null && plan > 0 && Math.abs(r.water_ml - plan) / plan > .5 && r.water_ml !== 0) out.push({ lv: 'info', d: r.date, c: c.name, t: `준 물(${r.water_ml}mL)이 계획(${plan}mL)과 많이 달라요.`, fix: '금요일 추가나 마른 날이면 괜찮아요. 까닭을 메모에 적어요.' });
      if (r.excluded) out.push({ lv: 'info', d: r.date, c: c.name, t: '분석에서 뺀 기록이에요.' + (r.memo ? ` (메모: ${r.memo})` : ''), fix: '설계서의 제외 기준에 맞는지 확인해요.' });
    });
  });
  dates.forEach(d => { if (!RECORDS.some(r => r.date === d && r.extra?.temp != null)) out.push({ lv: 'info', d, c: '전체', t: '온도 기록이 없어요.', fix: '온습도계 값을 적어요.' }); });
  return out.sort((a, b) => a.d < b.d ? -1 : 1);
}
VIEWS.quality = function () {
  const iss = qualityIssues(), cnt = k => iss.filter(x => x.lv === k).length, D = REPORT.data;
  const recN = RECORDS.length, exp = recDates().length * PLAN.conditions.length;
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>2-6 데이터 품질 점검</h1></div><div class="lead">분석하기 전에 데이터를 점검해요. 컴퓨터가 <b>빠진 날, 앞뒤가 안 맞는 값, 이상값 후보</b>를 찾아 줘요. 고칠지, 그대로 둘지는 우리가 판단해요.</div>
      <div class="sumbox" style="margin-top:10px"><div>기록 칸 채움<b>${exp ? Math.round(100 * recN / exp) : 0}%</b></div><div>꼭 확인<b style="color:#c2410c">${cnt('bad')}개</b></div><div>살펴보기<b style="color:#b45309">${cnt('warn')}개</b></div><div>참고<b>${cnt('info')}개</b></div></div></div>
    <div class="sec"><h3>자동 점검 결과</h3>${iss.length ? `<div class="tbl-wrap"><table class="tbl"><tr><th>수준</th><th>날짜</th><th>조건</th><th>발견한 것</th><th>이렇게 해요</th></tr>
      ${iss.map(x => `<tr><td><span class="tag ${x.lv === 'bad' ? 'ex' : x.lv === 'warn' ? 'wait' : ''}">${{ bad: '꼭 확인', warn: '살펴보기', info: '참고' }[x.lv]}</span></td><td><a href="#records?d=${x.d}">${dLabel(x.d)}</a></td><td>${esc(x.c)}</td><td class="l">${esc(x.t)}</td><td class="l small">${esc(x.fix || '')}</td></tr>`).join('')}</table></div>` : '<div class="tip">발견된 문제가 없어요. 깔끔한 데이터예요! 👍</div>'}
      <div class="explain"><b>이상값은 지우면 안 될까?</b><ul><li>잘못 잰 것이 <b>확실할 때만</b> 고쳐요(사진으로 확인).</li><li>실제로 그렇게 자랐다면 그것도 소중한 데이터예요. 그대로 두고 해석에서 이야기해요.</li><li>결과가 마음에 들지 않는다고 지우는 것은 데이터 조작이에요.</li></ul></div></div>
    <div class="sec"><h3>점검 정리</h3>${fl('발견한 문제와 처리 방법', '무엇을 고쳤고, 무엇을 그대로 두었는지, 그 까닭은')}${rta('q_note', '예: 12월 3일 많이 조건의 싹 튼 수가 줄어든 것은 세는 실수여서 사진으로 다시 세어 고쳤다. 보통 조건의 4.2cm는 사진에서도 길어서 그대로 두었다.', 4)}
      <label class="ck ${D.q_done === '1' ? 'on' : ''}" style="margin-top:10px"><input type="checkbox" data-r="q_done" ${D.q_done === '1' ? 'checked' : ''}><span><b>데이터 점검을 마쳤어요</b><small>이제 3단계 분석으로 가요.</small></span></label></div>`;
  $$('.ck input').forEach(c => c.addEventListener('change', () => c.closest('.ck').classList.toggle('on', c.checked)));
};

/* ---------------- 3-4 AI 분석 도우미 · 검증 ---------------- */
function statSummary() {
  const recs = okRecs(), dates = [...new Set(recs.map(r => r.date))].sort(), last = dates[dates.length - 1];
  if (!last) return null;
  const C = PLAN.conditions.map((c, i) => { const r = recOf(last, c.id), mine = recs.filter(x => x.cond_id === c.id).sort((a, b) => a.date < b.date ? -1 : 1);
    const sp = S.germSpeed(mine.map(x => dayN(x.date)), mine.map(x => x.germinated), r?.seeds ?? mine[0]?.seeds ?? 0);
    const pts = mine.filter(x => x.lengths.length).map(x => [dayN(x.date), S.mean(x.lengths)]), reg = S.reg(pts.map(p => p[0]), pts.map(p => p[1]));
    return { name: c.name, base: c.isBase, water: c.water, seeds: r?.seeds, germ: r?.germinated, rate: r ? MEASURES.germ.get(r) : null, lens: r ? r.lengths : [], mean: r && r.lengths.length ? S.mean(r.lengths) : null, sd: r && r.lengths.length > 1 ? S.sd(r.lengths) : null, mgt: sp.mgt, t50: sp.t50, slope: reg?.slope, r2: reg?.r2 }; });
  const ok = C.filter(c => c.lens.length >= 2);
  let test = null;
  if (ok.length === 2) { const w = S.welch(ok[0].lens, ok[1].lens); test = { kind: 'welch', text: `웰치 t검정: t(${fx(w.df, 1)})=${fx(w.t, 2)}, p=${w.p < .001 ? '<.001' : w.p.toFixed(3)}, d=${fx(w.d, 2)}`, p: w.p }; }
  else if (ok.length >= 3) { const A = S.anova(ok.map(c => c.lens)); test = { kind: 'anova', text: `일원분산분석: F(${A.d1},${A.d2})=${fx(A.F, 2)}, p=${A.p < .001 ? '<.001' : A.p.toFixed(3)}, η²=${fx(A.eta2, 3)}`, p: A.p, eta: A.eta2 }; }
  const chi = S.chiSq(C.filter(c => c.germ != null && c.seeds).map(c => [c.germ, c.seeds - c.germ]));
  return { last, day: dayN(last), C, test, chi };
}
function summaryText(sm) {
  return `[실험] 조작변인: ${PLAN.variable}, 탐구 질문: ${PLAN.question}\n[가설] ${PLAN.hypothesis.ifPart} ${PLAN.hypothesis.thenPart}\n[${sm.day}일차 요약 · 제외 기록 뺌]\n` +
    sm.C.map(c => `- ${c.name}${c.base ? '(기준)' : ''}${c.water != null ? ` 물 ${c.water}mL` : ''}: 발아율 ${fx(c.rate, 1)}% (${c.germ}/${c.seeds}), 평균 뿌리 ${fx(c.mean, 2)}cm (SD ${fx(c.sd, 2)}, n=${c.lens.length}), MGT ${fx(c.mgt, 2)}일, T50 ${c.t50 != null ? fx(c.t50, 1) + '일' : '미도달'}, 생장 속도 ${fx(c.slope, 2)}cm/일 (R² ${fx(c.r2, 2)})`).join('\n') +
    `\n[검정] 뿌리 길이 ${sm.test ? sm.test.text : '검정 불가'}\n[검정] 발아율 ${sm.chi && !sm.chi.same ? `카이제곱 χ²(${sm.chi.df})=${fx(sm.chi.chi2, 2)}, p=${sm.chi.p < .001 ? '<.001' : sm.chi.p.toFixed(3)}, V=${fx(sm.chi.V, 2)}${sm.chi.minE < 5 ? ' (기대빈도 5 미만 칸 있음)' : ''}` : '검정 불가'}`;
}
function localAnalysis(sm) {
  const byMean = sm.C.filter(c => c.mean != null).sort((a, b) => b.mean - a.mean), byRate = sm.C.filter(c => c.rate != null).sort((a, b) => b.rate - a.rate);
  const claims = [];
  if (byRate.length >= 2) claims.push({ claim: `${byRate[0].name} 조건의 발아율이 가장 높았어요.`, evidence: `${byRate[0].name} ${fx(byRate[0].rate, 1)}% vs ${byRate[byRate.length - 1].name} ${fx(byRate[byRate.length - 1].rate, 1)}%`, caution: sm.chi && !sm.chi.same ? `카이제곱 p=${sm.chi.p < .001 ? '<.001' : sm.chi.p.toFixed(3)} — ${sm.chi.p < .05 ? '우연으로 보기 어려운 차이' : '우연일 수도 있는 차이'}예요.` : '검정 결과를 함께 확인해요.' });
  if (byMean.length >= 2) claims.push({ claim: `${byMean[0].name} 조건의 평균 뿌리 길이가 가장 길었어요.`, evidence: `${byMean[0].name} ${fx(byMean[0].mean, 2)}cm vs ${byMean[byMean.length - 1].name} ${fx(byMean[byMean.length - 1].mean, 2)}cm`, caution: sm.test ? `${sm.test.text} — 효과크기도 함께 봐요.` : '검정할 값이 부족해요.' });
  const sp = sm.C.filter(c => c.mgt != null).sort((a, b) => a.mgt - b.mgt);
  if (sp.length >= 2) claims.push({ claim: `${sp[0].name} 조건이 가장 빨리 싹 텄어요.`, evidence: `MGT ${sp[0].name} ${fx(sp[0].mgt, 2)}일, ${sp[sp.length - 1].name} ${fx(sp[sp.length - 1].mgt, 2)}일`, caution: '관찰 간격(주말)이 있으면 실제 발아 날짜와 다를 수 있어요.' });
  const sds = sm.C.filter(c => c.sd != null).sort((a, b) => b.sd - a.sd);
  if (sds.length) claims.push({ claim: `${sds[0].name} 조건은 뿌리 길이가 가장 제각각이었어요.`, evidence: `SD ${fx(sds[0].sd, 2)}cm`, caution: '씨앗마다 싹 튼 날이 달랐는지 사진으로 확인해요.' });
  return { claims, patterns: [], next_checks: ['기준 조건과 각 조건의 차이가 언제부터 벌어졌는지 그래프에서 확인하기', '제외한 기록이 결과에 영향을 줬는지 생각해 보기'] };
}
VIEWS.aian = function () {
  const sm = statSummary(), res = jget('aian_json', null), ver = jget('aiv_json', {});
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>3-4 AI 분석 도우미 · 검증 <span class="mai">AI</span></h1></div>
      <div class="lead">우리 데이터의 <b>요약 통계</b>를 AI에게 보여 주고, AI가 찾은 <b>주장</b>을 하나씩 <b>우리가 검증</b>해요. AI의 주장이 데이터로 뒷받침되는지, 지나친 해석은 없는지 판단하는 것이 핵심이에요.</div><div class="muted small">${aiLine()}</div></div>
    ${!sm ? '<div class="sec"><p class="muted">분석할 기록이 아직 없어요.</p></div>' : `
    <div class="sec"><h3>① AI에게 보낼 요약 <span class="tag">${dLabel(sm.last)} 기준</span></h3><div class="lead">사진이나 이름 없이 숫자만 보내요.</div><pre class="sumtxt">${esc(summaryText(sm))}</pre>
      <button class="btn pri" id="anGo">🤖 AI에게 분석 받기</button></div>
    <div class="sec"><h3>② AI의 주장 검증하기</h3>${res ? `${res._local ? '<div class="tip">AI 키가 없어 <b>규칙 기반 자동 분석</b>을 보여 줘요. 그래도 똑같이 검증해요.</div>' : ''}
      <div class="tbl-wrap"><table class="tbl aiv"><tr><th style="width:30px">#</th><th>AI의 주장</th><th>AI가 든 근거</th><th style="width:150px">우리 판정</th><th>우리 근거 (표·그래프·통계에서)</th></tr>
      ${(res.claims || []).map((c, i) => `<tr><td>${i + 1}</td><td class="l"><b>${esc(c.claim)}</b><div class="small muted">⚠ ${esc(c.caution || '')}</div></td><td class="l small">${esc(c.evidence || '')}</td>
        <td><select class="in sm" data-v="${i}"><option value="">고르기</option>${['맞음', '일부 맞음', '틀림', '확인 불가'].map(o => `<option ${ver[i]?.v === o ? 'selected' : ''}>${o}</option>`).join('')}</select></td>
        <td><textarea class="in" rows="2" data-w="${i}" placeholder="예: 데이터 표에서 보통 95%, 많이 60%로 맞다. 하지만 p값만으로 인과를 단정할 수 없다.">${esc(ver[i]?.why || '')}</textarea></td></tr>`).join('')}</table></div>
      ${(res.patterns || []).length ? `<div class="explain"><b>AI가 본 경향</b><ul>${res.patterns.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${(res.next_checks || []).length ? `<div class="explain"><b>더 확인해 볼 것</b><ul>${res.next_checks.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}` : '<p class="muted">위에서 AI 분석을 먼저 받아요.</p>'}</div>
    <div class="sec"><h3>③ AI 활용 성찰</h3>${fl('AI 분석에서 도움이 된 점과 믿기 어려웠던 점', '보고서의 ‘AI 활용’에 쓰여요')}${rta('aian_reflect', '예: 발아 속도 차이는 우리가 못 본 부분이라 도움이 됐다. 하지만 “물이 많으면 반드시 뿌리가 짧다”는 주장은 접시가 하나뿐이라 단정할 수 없다고 판단했다.', 3)}</div>`}`;
  const go = $('#anGo'); if (go) go.onclick = async () => {
    go.disabled = true; go.textContent = '분석 중…';
    try { const r = await askAI('analysis', { context: summaryText(sm), _sm: sm });
      const j = r.fallback ? { ...localAnalysis(sm), _local: true } : (r.json || { claims: [], patterns: [r.text] });
      jset('aian_json', j); jset('aiv_json', {}); saveRepNow(); VIEWS.aian(); }
    catch (e) { toast(e.message); go.disabled = false; go.textContent = '🤖 AI에게 분석 받기'; }
  };
  $$('[data-v]').forEach(s => s.onchange = () => { const v = jget('aiv_json', {}); v[s.dataset.v] = { ...(v[s.dataset.v] || {}), v: s.value }; jset('aiv_json', v); });
  $$('[data-w]').forEach(t => t.oninput = () => { const v = jget('aiv_json', {}); v[t.dataset.w] = { ...(v[t.dataset.w] || {}), why: t.value }; jset('aiv_json', v); });
};

/* ---------------- 3-5 분석과 해석 ---------------- */
const INTERP_QS = [
  ['res_obs', '관찰한 변화 정리', '날짜에 따라 조건마다 어떻게 달라졌는지, 사진과 관찰 일지를 근거로'],
  ['err_src', '오차와 다른 요인', '측정 실수, 씨앗마다의 차이, 온도·빛, 주말 관찰 공백 등 결과에 영향을 줬을 수 있는 것'],
  ['bio_explain', '과학적 설명 — 왜 이런 결과가 나왔을까?', '1-3 배경 지식(물 흡수, 산소, 효소, 호흡)을 이용해 결과의 원인을 설명해요'],
  ['hyp_check', '가설과 비교', '가설에서 예상한 것과 실제 결과가 같은 점, 다른 점'],
];
VIEWS.interp = function () {
  const sm = statSummary(), D = REPORT.data;
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>3-5 분석과 해석</h1></div><div class="lead">표 · 그래프 · 통계 · AI 검증에서 찾은 것을 모아 <b>우리 말로 해석</b>해요. 여기 쓴 내용은 결과 보고서에 그대로 이어져요.</div></div>
    ${sm ? `<div class="sec"><h3>핵심 수치 <span class="tag">${dLabel(sm.last)}</span></h3><div class="tbl-wrap"><table class="tbl"><tr><th>조건</th><th>발아율</th><th>평균 뿌리</th><th>SD</th><th>MGT</th><th>생장 속도</th></tr>
      ${sm.C.map((c, i) => `<tr><td class="l"><span style="color:${condColor(i)}">●</span> ${esc(c.name)}${c.base ? ' <span class="tag base">기준</span>' : ''}</td><td>${fx(c.rate, 1)}%</td><td>${fx(c.mean, 2)} cm</td><td>${fx(c.sd, 2)}</td><td>${fx(c.mgt, 2)}일</td><td>${fx(c.slope, 2)} cm/일</td></tr>`).join('')}</table></div>
      <div class="kv" style="margin-top:8px"><dt>뿌리 길이 검정</dt><dd>${esc(sm.test?.text || '–')}</dd><dt>발아율 검정</dt><dd>${sm.chi && !sm.chi.same ? `χ²(${sm.chi.df}) = ${fx(sm.chi.chi2, 2)}, ${pFmt(sm.chi.p)}, V = ${fx(sm.chi.V, 2)}` : '–'}</dd></div></div>` : ''}
    <div class="sec"><h3>이미 쓴 답 <span class="small muted">(고치려면 그 화면으로)</span></h3><div class="kv"><dt><a href="#data">표에서 찾은 규칙</a></dt><dd>${esc(D.data_note || '–')}</dd><dt><a href="#graphs">그래프 해석</a></dt><dd>${esc(D.res_graph || '–')}</dd><dt><a href="#stats">통계적으로 의미 있는 차이?</a></dt><dd>${esc(D.stat_q1 || '–')}</dd><dt><a href="#aian">AI 검증 성찰</a></dt><dd>${esc(D.aian_reflect || '–')}</dd></div></div>
    <div class="sec"><h3>해석 쓰기</h3>${INTERP_QS.map(([k, q, h]) => `${fl(q, esc(h))}${rta(k, '', 4)}`).join('')}</div>
    <div class="sec"><h3>개념이 헷갈리면 <span class="mai">AI</span></h3><div class="row"><input class="in" id="exQ" placeholder="예: 효과크기 η²가 0.4면 큰 건가요? / 씨앗이 호흡을 하나요?" style="flex:1"><button class="btn pri" id="exGo">물어보기</button></div><div id="exOut"></div></div>`;
  bindExplain();
};

/* ---------------- 4-2 AI 보고서 피드백 ---------------- */
function reportText() {
  return REPORT_SECTIONS.map(([, t, qs]) => `## ${t}\n` + qs.map(([k, q]) => `- ${q}: ${REPORT.data[k] || '(비어 있음)'}`).join('\n')).join('\n') + `\n## 설계\n${planText()}`;
}
function localFeedback() {
  const D = REPORT.data, len = k => (D[k] || '').trim().length, num = k => /\d/.test(D[k] || '');
  const lv = (good, ok) => good ? 4 : ok ? 3 : 2;
  return { _local: true, criteria: [
    { name: '질문·가설·결론의 일관성', level: lv(len('concl_hyp') > 40 && /지지|맞|틀|일치/.test(D.concl_hyp || ''), len('conclusion') > 20), good: len('conclusion') ? '결론을 적었어요.' : '', improve: '결론이 탐구 질문에 대한 답이 되는지, 가설이 지지되었는지 분명히 밝혀요.', question: '탐구 질문을 다시 읽고, 결론 첫 문장이 그 질문의 답인가요?' },
    { name: '데이터 근거', level: lv(num('res_obs') && num('conclusion'), num('res_obs') || num('res_graph')), good: num('res_obs') ? '수치를 근거로 들었어요.' : '', improve: '결론 문장에 발아율(%)이나 평균 길이(cm) 같은 수치를 넣어요.', question: '가장 중요한 숫자 두 개를 고른다면 무엇인가요?' },
    { name: '통계 해석', level: lv(/p\s*[<=]|p값/.test(D.stat_q1 || '') && /효과|d\s*=|η|에타/.test((D.stat_q1 || '') + (D.stat_q2 || '')), /p/.test(D.stat_q1 || '')), good: '', improve: 'p값과 효과크기를 함께 쓰고, 실제 크기(cm, %)로 의미를 설명해요.', question: 'p값이 작다는 것과 차이가 크다는 것은 어떻게 다른가요?' },
    { name: '과학적 설명', level: lv(len('bio_explain') > 80 && /산소|효소|흡수|호흡/.test(D.bio_explain || ''), len('bio_explain') > 30), good: len('bio_explain') ? '원인을 설명하려고 했어요.' : '', improve: '물 흡수, 산소, 효소, 호흡 같은 개념으로 결과의 원인을 설명해요.', question: '물이 너무 많을 때 씨앗 안에서는 무슨 일이 일어날까요?' },
    { name: '한계와 개선', level: lv(len('limits') > 60 && len('err_src') > 40, len('limits') > 20), good: '', improve: '반복 수, 측정 방법, 관찰 공백 같은 구체적인 한계와 개선 방법을 짝지어 써요.', question: '다시 한다면 가장 먼저 바꿀 한 가지는?' },
  ], overall: '규칙 기반 점검이에요. 각 기준의 질문에 답하며 보고서를 다듬어 보세요.' };
}
VIEWS.aifb = function () {
  const fb = jget('aifb_json', null), hist = jget('aifb_hist', []), [d, t] = reportProgress();
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>4-2 AI 보고서 피드백 <span class="mai">AI</span></h1></div>
      <div class="lead">결과 보고서를 <b>5가지 루브릭</b>으로 점검받고, 무엇을 고칠지 <b>반영 계획</b>을 세워요. 고친 뒤 다시 받아 점수 변화를 비교해요. 제출 전에 해요.</div><div class="muted small">${aiLine()} · 보고서 ${d}/${t}칸 작성</div>
      <div class="row" style="margin-top:10px"><button class="btn pri" id="fbGo" ${d < 4 ? 'disabled' : ''}>🤖 보고서 피드백 받기</button>${d < 4 ? '<span class="muted small">보고서를 4칸 이상 써야 받을 수 있어요.</span>' : ''}<a class="btn" href="#report">보고서로 가기</a></div></div>
    ${fb ? `<div class="sec"><h3>루브릭 결과 ${fb._local ? '<span class="tag">규칙 기반</span>' : ''}</h3>
      <div class="rubric">${(fb.criteria || []).map(c => `<div class="rb"><div class="rb-h"><b>${esc(c.name)}</b><span class="lv l${c.level}">${'●'.repeat(c.level)}${'○'.repeat(4 - c.level)}</span></div>
        ${c.good ? `<div class="small"><b style="color:#13a46a">잘한 점</b> ${esc(c.good)}</div>` : ''}<div class="small"><b style="color:#b45309">보완</b> ${esc(c.improve)}</div><div class="small muted">💭 ${esc(c.question || '')}</div></div>`).join('')}</div>
      ${fb.overall ? `<div class="result">${esc(fb.overall)}</div>` : ''}
      ${hist.length > 1 ? `<div class="fl">점수 변화</div>${lineChart({ xs: hist.map((h, i) => `${i + 1}회 (${h.at})`), series: [{ name: '루브릭 합계 (20점)', color: '#7c5cdb', ys: hist.map(h => h.total) }], yLabel: '합계', yMax: 20 })}` : ''}</div>` : ''}
    <div class="sec"><h3>반영 계획</h3>${fl('피드백을 보고 고칠 것과 고친 결과', '어떤 기준을, 어떻게 고쳤는지. 고치지 않기로 했다면 그 까닭도.')}${rta('fb_plan', '예: 통계 해석에 효과크기(η²=0.42)를 추가했다. 과학적 설명에 산소 부족과 호흡을 넣었다.', 4)}</div>`;
  const go = $('#fbGo'); if (go) go.onclick = async () => {
    go.disabled = true; go.textContent = '읽는 중…';
    try { const r = await askAI('feedback', { context: reportText() });
      const j = r.fallback ? localFeedback() : (r.json || { criteria: [], overall: r.text });
      (j.criteria || []).forEach(c => c.level = Math.max(1, Math.min(4, Math.round(Number(c.level) || 1))));
      const h = jget('aifb_hist', []); h.push({ at: todayKST().slice(5), total: (j.criteria || []).reduce((s, c) => s + c.level, 0) }); REPORT.data.aifb_hist = JSON.stringify(h.slice(-10));
      jset('aifb_json', j); saveRepNow(); VIEWS.aifb(); }
    catch (e) { toast(e.message); go.disabled = false; go.textContent = '🤖 보고서 피드백 받기'; }
  };
};

/* ---------------- 4-3 발표 포스터 ---------------- */
VIEWS.poster = function () {
  const P = PLAN, H = P.hypothesis, D = REPORT.data, sm = statSummary();
  const g1 = recDates().length ? (() => { const s = seriesFor('germ'); return lineChart({ xs: s.xs, series: s.series, yLabel: '발아율 (%)' }); })() : '';
  const g2 = recDates().length ? (() => { const s = seriesFor('root'); return lineChart({ xs: s.xs, series: s.series, yLabel: '평균 뿌리 길이 (cm)', fine: 0.1 }); })() : '';
  V().innerHTML = `<div class="sec noprint"><div class="doc-head"><h1>4-3 발표 포스터</h1><div class="acts"><button class="btn navy" onclick="print()">인쇄 / PDF</button></div></div>
      <div class="lead">설계서와 보고서 내용으로 <b>한 장 포스터</b>를 자동으로 만들었어요. 빈 곳이 있으면 해당 화면에서 채우면 여기에도 바로 반영돼요. 가로 방향으로 인쇄해요.</div>
      <label class="ck ${D.poster_ok === '1' ? 'on' : ''}" style="margin-top:8px"><input type="checkbox" data-r="poster_ok" ${D.poster_ok === '1' ? 'checked' : ''}><span><b>포스터를 확인했어요</b><small>발표 준비 완료</small></span></label></div>
    <article class="poster">
      <header><div class="pt-eye">싹·틔·움 1단계 「싹」 무씨 발아 탐구 · ${esc(ME.group.className)}</div><h1>${esc(D.r_title || P.question || '탐구 제목')}</h1><div class="pt-by">${esc(ME.group.nickname)} — ${P.members.filter(m => m.name).map(m => esc(m.name)).join(', ')}</div></header>
      <div class="pt-grid">
        <section><h2>탐구 질문과 가설</h2><p><b>Q.</b> ${esc(P.question || '')}</p><p><b>가설</b> ${esc(H.ifPart || '')} ${esc(H.thenPart || '')}</p><p class="small">근거: ${esc(H.reason || '')}</p>
          <h2>실험 방법</h2><p>조작변인 <b>${esc(P.variable || '')}</b> · 종속변인 ${(P.dep || []).map(k => DEP[k]?.[0]).join(', ')}<br>통제변인 ${(P.ctrl || []).filter(c => c.on && c.name).map(c => esc(c.name)).join(', ')}</p>${layoutSVG()}</section>
        <section><h2>결과</h2>${g1}${g2}${sm ? `<table class="tbl small"><tr><th>조건</th><th>발아율</th><th>평균 뿌리</th><th>MGT</th></tr>${sm.C.map(c => `<tr><td>${esc(c.name)}</td><td>${fx(c.rate, 0)}%</td><td>${fx(c.mean, 1)}cm</td><td>${fx(c.mgt, 1)}일</td></tr>`).join('')}</table><p class="small">${esc(sm.test?.text || '')}</p>` : ''}</section>
        <section><h2>결론</h2><p>${esc(D.conclusion || '')}</p><h2>과학적 설명</h2><p>${esc(D.bio_explain || '')}</p><h2>한계와 다음 탐구</h2><p>${esc(D.limits || '')}</p><p class="small">다음 질문: ${esc(D.next || '')}</p>
          <h2>AI 활용</h2><p class="small">문답 튜터 ${AI.log.filter(l => l.kind === 'tutor').length}회 · 설계 점검 ${AI.log.filter(l => l.kind === 'design').length}회 · 사진 판독 ${Object.keys(jget('aiph_json', {})).length}장 · 분석 검증 ${(jget('aian_json', {}).claims || []).length}개 주장 — AI 답은 우리 데이터로 확인했어요.</p></section>
      </div></article>`;
  $$('.ck input').forEach(c => c.addEventListener('change', () => c.closest('.ck').classList.toggle('on', c.checked)));
};

/* ---------------- 4-4 성찰과 사후 설문 ---------------- */
VIEWS.post = function () {
  const pre = jget('pre_json', {}), post = jget('post_json', {}), ms = memberList();
  const avg = (d, k) => { const v = ms.map(m => (d[m.i] || [])[k]).filter(x => x >= 1); return v.length ? S.mean(v) : null; };
  const hasBoth = surveyDone('pre') && surveyDone('post');
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>4-4 성찰과 사후 설문 ${svState('post')}</h1></div><div class="lead">탐구를 마친 지금의 내 모습을 골라요. 1-2 사전 설문과 같은 문항이에요.</div></div>
    <div class="sec"><h3>탐구 역량 자기 평가 (사후)</h3>${surveyTable('post')}</div>
    ${hasBoth ? `<div class="sec"><h3>우리 모둠의 변화</h3>${barPair(SV_SHORT.map((n, k) => ({ name: n, a: avg(pre, k), b: avg(post, k) })))}<div class="fh">모둠원 평균 · 회색 사전, 초록 사후</div></div>` : ''}
    <div class="sec"><h3>성찰</h3>${fl('모둠 활동 성찰', '역할을 어떻게 나눴고, 협력하며 무엇을 배웠는지')}${rta('reflect', '', 3)}
      ${fl('가장 많이 성장한 점', '모둠원 각자 한 줄씩')}${rta('post_grow', '', 3)}
      ${fl('AI 활용 성찰', 'AI가 도움이 된 순간, AI를 믿지 않고 확인한 순간')}${rta('post_ai', '', 3)}</div>`;
  bindSurvey();
};
function barPair(items) {
  const W = 720, H = 240, L = 40, B = 40, bw = (W - L - 10) / items.length, y = v => H - B - (v - 0) / 5 * (H - B - 14);
  return `<svg viewBox="0 0 ${W} ${H}" class="chart">${[1, 2, 3, 4, 5].map(v => `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#e5eaf2"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#5c6b84">${v}</text>`).join('')}
    ${items.map((it, i) => { const x = L + i * bw + bw * .18, w = bw * .3; return `${it.a != null ? `<rect x="${x}" y="${y(it.a)}" width="${w}" height="${H - B - y(it.a)}" fill="#c3ccd9" rx="3"/>` : ''}${it.b != null ? `<rect x="${x + w + 3}" y="${y(it.b)}" width="${w}" height="${H - B - y(it.b)}" fill="#13a46a" rx="3"/><text x="${x + w * 1.5 + 3}" y="${y(it.b) - 4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0b6b45">${fx(it.b, 1)}</text>` : ''}
      <text x="${x + w + 1}" y="${H - B + 16}" text-anchor="middle" font-size="11" fill="#33415c">${esc(it.name)}</text>`; }).join('')}</svg>`;
}

/* ---------------- AI 활용 기록 ---------------- */
VIEWS.ailog = function () {
  const by = {}; AI.log.forEach(l => (by[l.kind] ||= []).push(l));
  V().innerHTML = `<div class="sec"><div class="doc-head"><h1>AI 활용 기록</h1><div class="acts"><button class="btn round" id="aiUse">보고서 ‘AI 활용’ 칸에 요약 넣기</button></div></div>
      <div class="lead">우리 모둠이 AI를 쓴 기록이 자동으로 남아요. 보고서와 발표에서 <b>AI를 어떻게, 얼마나 썼는지</b> 근거가 돼요.</div>
      <div class="sumbox" style="margin-top:10px">${Object.keys(AI_KIND_NAME).map(k => `<div>${AI_KIND_NAME[k]}<b>${(by[k] || []).length}회</b></div>`).join('')}</div></div>
    <div class="sec"><h3>전체 기록</h3>${AI.log.length ? AI.log.map(l => `<details class="alog"><summary><span class="tag">${AI_KIND_NAME[l.kind] || l.kind}</span> <span class="muted small">${esc(l.created_at || '')}</span> ${esc((l.q || '').slice(0, 70))}</summary>
      <div class="small"><b>보낸 내용</b><pre>${esc(l.q || '')}</pre><b>AI 답</b><pre>${esc(l.a || '')}</pre></div></details>`).join('') : '<p class="muted">아직 AI를 쓰지 않았어요.</p>'}</div>`;
  $('#aiUse').onclick = () => {
    const cnt = k => (by[k] || []).length, D = REPORT.data;
    const txt = `사용한 AI: 싹싹이(Gemini 기반 학교용 도우미). 문답 튜터 ${cnt('tutor')}회로 탐구 질문을 다듬었고, 설계 점검 ${cnt('design')}회를 받아 설계서를 고쳤다(${(D.dz_reflect || '').slice(0, 80)}). 사진 판독 ${Object.keys(jget('aiph_json', {})).length}장을 우리 기록과 비교했다. 분석 도우미의 주장 ${(jget('aian_json', {}).claims || []).length}개를 데이터로 검증했다(${(D.aian_reflect || '').slice(0, 80)}). 보고서 피드백 ${cnt('feedback')}회를 받아 반영했다. AI 답은 그대로 쓰지 않고 우리 데이터와 교과서로 확인했다.`;
    if (filled(D.ai_use) && !confirm('지금 적은 AI 활용 내용을 이 요약으로 바꿀까요?')) return;
    REPORT.data.ai_use = txt; repDirty(); toast('보고서의 AI 활용 칸에 넣었어요.');
  };
};

/* ---------------- 샘플 모드 서버 흉내 ---------------- */
async function sampleApi(path, opt = {}) {
  const m = (opt.method || 'GET').toUpperCase(), b = opt.body || {}, now = new Date().toISOString().slice(0, 19).replace('T', ' ');
  if (path === '/api/plan' && m === 'PUT') return { updated_at: now };
  if (path === '/api/report' && m === 'PUT') return { ok: true, updated_at: now };
  if (path === '/api/records/bulk') return (b.items || []).map((it, k) => { const c = PLAN.conditions.find(x => x.id === it.cond_id) || {}; const old = RECORDS.find(r => r.date === it.date && r.cond_id === it.cond_id);
    const n = v => v === '' || v == null ? null : +v; return { id: old?.id || Date.now() + k, date: it.date, cond_id: it.cond_id, cond_name: c.name, is_base: !!c.isBase, water_ml: n(it.water_ml), seeds: n(it.seeds), germinated: n(it.germinated),
      lengths: (it.lengths || []).map(Number), stems: (it.stems || []).map(Number), memo: it.memo || '', excluded: !!it.excluded, extra: Object.fromEntries(Object.entries(it.extra || {}).map(([k2, v]) => [k2, ['temp', 'hum', 'cot', 'hair'].includes(k2) ? n(v) : v])) }; });
  if (path === '/api/photos' && m === 'POST') { const c = PLAN.conditions.find(x => x.id === b.cond_id); return { id: Date.now(), date: b.date, cond_id: b.cond_id || '', cond_name: c?.name || '', url: b.data, caption: b.caption || '' }; }
  if (/^\/api\/photos\/\d+$/.test(path)) return { ok: true };
  if (path === '/api/plan/lock' || path === '/api/report/submit') throw new Error('샘플에서는 제출할 수 없어요.');
  if (path === '/api/logout') return { ok: true };
  return {};
}
