// =====================================================================
// 샘플 모둠 「새싹연구소」 — 모든 화면을 미리 볼 수 있는 완성 예시 데이터
// (난수는 고정 씨앗을 써서 언제나 같은 데이터가 나와요)
// =====================================================================
function buildSample() {
  let seed = 20261201; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const norm = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const r1 = v => Math.round(v * 10) / 10;
  const DATES = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07', '2026-12-08'];
  const dn = d => Math.round((new Date(d + 'T00:00:00') - new Date(DATES[0] + 'T00:00:00')) / 864e5);
  const CONDS = [
    { id: 'c1', name: '적게', value: '', water: 3, isBase: false, note: '바닥지가 겨우 젖을 정도', germDay: [1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 6], rate: .30 },
    { id: 'c2', name: '보통', value: '', water: 6, isBase: true, note: '촉촉하지만 물이 고이지 않음', germDay: [1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 6], rate: .52 },
    { id: 'c3', name: '많이', value: '', water: 12, isBase: false, note: '바닥에 물이 살짝 고임', germDay: [1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 6, 7], rate: .26 },
  ];
  const SEEDS = 20, temps = [19.8, 20.4, 20.1, 19.6, 18.9, 20.2], hums = [46, 44, 47, 45, 41, 43];
  // 씨앗마다 싹 튼 날과 자라는 속도
  CONDS.forEach(c => { c.seeds = c.germDay.map(g => ({ g, r: Math.max(.08, c.rate + norm() * .11), s: Math.max(.03, c.rate * .55 + norm() * .06) })); });
  const records = [], photos = [];
  let rid = 1, pid = 1;
  DATES.forEach((d, di) => {
    const day = dn(d);
    CONDS.forEach(c => {
      const germ = c.seeds.filter(s => s.g <= day);
      const lens = germ.map(s => r1(Math.max(.1, .15 + s.r * (day - s.g + .4))));
      const stems = day >= 3 ? germ.filter(s => day - s.g >= 2).map(s => r1(Math.max(.1, s.s * (day - s.g - 1.2)))) : [];
      const cot = germ.filter(s => day - s.g >= 3).length, hair = germ.filter(s => day - s.g >= 1).length;
      const water = day === 0 ? c.water * 1.5 : (d === '2026-12-04' ? c.water + 3 : c.water);
      const mold = c.id === 'c3' && day >= 6 ? '조금' : '없음';
      const memo = { 0: '씨앗 20알을 핀셋으로 간격을 두고 놓음', 1: c.id === 'c3' ? '씨앗이 물에 잠겨 부풀었지만 껍질만 벌어진 것이 많음' : '뿌리가 껍질 밖으로 나오기 시작함', 2: '뿌리가 굽음, 뿌리털 보임', 3: c.id === 'c1' ? '가장자리 바닥지가 마르기 시작함, 금요일이라 3mL 더 줌' : '금요일이라 3mL 더 줌', 6: c.id === 'c3' ? '가장자리에 흰 곰팡이 조금, 떡잎이 벌어짐' : '떡잎이 벌어짐, 줄기가 초록색', 7: '떡잎이 초록색으로 커짐' }[day] || '';
      records.push({ id: rid++, date: d, cond_id: c.id, cond_name: c.name, is_base: c.isBase, water_ml: water, seeds: SEEDS, germinated: germ.length, lengths: lens, stems, memo, excluded: false,
        extra: { time: '08:40', temp: temps[di], hum: hums[di], paper: c.id === 'c1' && day >= 3 ? '마름' : c.id === 'c3' ? '촉촉' : '보통', mold, cot, hair } });
      if ([0, 2, 6, 7].includes(day)) photos.push({ id: pid++, date: d, cond_id: c.id, cond_name: c.name, url: dishSVG(c, day, CONDS.indexOf(c)), caption: day === 0 ? '0일차 세팅' : '', _truth: germ.length });
    });
  });
  photos.reverse();
  const plan = {
    question: '물의 양에 따라 무씨의 발아율과 뿌리 길이는 어떻게 달라질까?', variable: '물의 양', unit: 'mL', seedsPerDish: SEEDS,
    conditions: CONDS.map(({ id, name, value, water, isBase, note }) => ({ id, name, value, water, isBase, note })),
    members: [{ name: '하늘', role: '모둠장', task: '진행·시간 관리, 물 주기 확인' }, { name: '바다', role: '측정', task: '실과 자로 뿌리 길이 재기' }, { name: '솔', role: '기록', task: '태블릿에 관찰 기록 입력' }, { name: '별', role: '사진', task: '자를 옆에 두고 위에서 사진 찍기' }],
    problem: { observe: '집에서 화분에 물을 너무 많이 줬더니 씨앗이 싹 트지 않고 썩었다. 반대로 물을 잊은 화분은 싹이 늦게 났다.', wonder: '물이 너무 적어도, 너무 많아도 싹이 잘 안 나는 걸까? 알맞은 물의 양이 있을까?', why: '텃밭이나 학교 화단에 씨앗을 뿌릴 때 물을 얼마나 줘야 하는지 알 수 있다.' },
    hypothesis: { ifPart: '만약 물의 양이 보통(6mL)보다 적거나 많으면', thenPart: '발아율이 낮고 뿌리가 짧을 것이다.', reason: '씨앗이 싹 트려면 물을 흡수해야 하지만, 물에 잠기면 산소가 부족해 호흡을 못 한다고 배웠다. 그래서 알맞은 양이 가장 잘 자랄 것이다.', predict: '발아율과 뿌리 길이 모두 보통 > 적게 > 많이 순서일 것이다. 그래프는 보통이 가장 위에 있는 모양일 것이다.' },
    materials: MATERIALS.map(([name, qty, use], i) => ({ name, qty: i === 1 ? '3개' : i === 0 ? '60알 + 여유 20알' : qty, use, have: i !== 5 })),
    ctrl: CONTROLS.map(([name, how]) => ({ name, how: name === '물의 양' ? how : name === '온도와 두는 장소' ? '과학실 뒤 선반에 세 접시를 나란히, 히터에서 1m 이상 떨어뜨림' : how, on: name !== '물의 양' })),
    dep: ['germ', 'root', 'cot', 'hair', 'speed'], depHow: '뿌리가 껍질 밖으로 1mm 이상 보이면 싹 튼 것으로 본다. 뿌리 길이는 껍질 끝에서 뿌리 끝까지 실을 얹어 표시한 뒤 자로 0.1cm 단위까지 잰다. 같은 사람(바다)이 잰다.',
    design: { startDate: DATES[0], days: 7, dishes: 1, place: '과학실 뒤 선반 (창가에서 떨어진 그늘)', time: '매일 아침 8:40', procedure: [...PROC], measure: '매일 아침 싹 튼 수를 세고, 싹 튼 씨앗의 뿌리를 모두 잰다. 3일차부터 줄기 길이도 잰다. 온습도계 값을 적고 접시마다 사진을 찍는다.', safety: '곰팡이가 핀 접시는 장갑을 끼고 다루고, 실험 뒤 손을 씻는다. 남은 씨앗은 먹지 않는다.' },
    waterRule: { base: 6, extra: 2, weekendExtra: 3, note: '주사기로 바닥지 가장자리에 천천히' },
    exclude: '곰팡이가 접시의 절반 이상을 덮은 경우, 접시를 엎은 경우', locked_at: '2026-11-28 14:20', updated_at: '2026-11-28 14:20', controls: ''
  };
  const D = {
    eth_0: '1', eth_1: '1', eth_2: '1', eth_3: '1', eth_4: '1', team_motto: '새싹연구소 — 작은 씨앗의 변화도 놓치지 않는 꼼꼼한 연구팀',
    pre_json: JSON.stringify({ 0: [3, 2, 3, 3, 2, 2, 4, 3], 1: [2, 2, 3, 2, 1, 2, 3, 2], 2: [3, 3, 4, 3, 2, 3, 4, 3], 3: [2, 2, 3, 3, 2, 2, 3, 2] }),
    post_json: JSON.stringify({ 0: [4, 4, 4, 4, 3, 4, 5, 4], 1: [4, 3, 4, 4, 3, 4, 4, 4], 2: [4, 4, 5, 4, 4, 4, 5, 4], 3: [3, 4, 4, 4, 3, 4, 4, 4] }),
    pre_hope: '하늘: 실험을 처음부터 끝까지 직접 설계해 보고 싶다 / 바다: 길이를 정확히 재고 싶다 / 솔: 통계가 뭔지 알고 싶다 / 별: AI를 과학에 어떻게 쓰는지 궁금하다',
    bg_ans_json: JSON.stringify({ 0: 1, 1: 2, 2: 1, 3: 1, 4: 1 }), bg_quiz: '5',
    bg_note: '씨앗이 물을 흡수하면(흡수) 부풀면서 씨껍질이 약해지고, 지베렐린이라는 식물 호르몬이 만들어져 저장 양분(녹말)을 당으로 분해하는 효소가 일한다. 씨앗은 이 당을 호흡에 써서 자랄 에너지를 얻는다. 물에 잠기면 산소가 부족해 호흡을 제대로 못 하고, 곰팡이나 세균이 늘어 썩기 쉽다.',
    bg_src: '중학교 과학 교과서 「식물과 에너지」 단원 / 국립농업과학원 농사로 「종자의 발아 조건」',
    tutor_after: '처음엔 “물을 많이 주면 잘 자랄까?”였는데, 튜터가 “잘 자란다는 걸 무엇으로 잴 건가요?”라고 물어서 발아율과 뿌리 길이를 재기로 했다. 물의 양도 적게·보통·많이 3가지로 나누고 mL로 정했다.',
    dz_reflect: 'AI가 조건마다 접시가 1개라 한 접시에 문제가 생기면 데이터가 없어진다고 해서 예비 씨앗을 준비했다. 반복 접시를 늘리지는 못한 것은 보고서 한계에 쓰기로 했다. 측정하는 사람을 바다로 정해 통제변인에 넣었다.',
    su_0: '1', su_1: '1', su_2: '1', su_3: '1', su_4: '1', su_5: '1', su_6: '1', su_7: '1', su_done: '1', su_memo: '처음 적실 물은 계획보다 1.5배(4.5, 9, 18mL) 주었다. 바닥지가 완전히 젖도록 하기 위해서다.',
    jr_20261201: '본 것: 세 접시 모두 씨앗 20알을 놓았다. 많이 조건은 바닥에 물이 살짝 고였다.\n비교: 아직 차이는 없다.\n생각: 많이 조건의 씨앗이 물에 잠겨 있어서 걱정된다.\n궁금한 것: 내일 어느 접시가 먼저 싹 틀까?',
    jr_20261202: '본 것: 보통 조건에서 뿌리가 나온 씨앗이 8개, 적게 4개, 많이 3개였다. 많이 조건은 씨앗이 크게 부풀었지만 껍질만 벌어진 것이 많았다.\n비교: 보통이 가장 빨랐다.\n생각: 많이 조건은 물에 잠겨 산소가 부족해서 늦는 것 같다.\n궁금한 것: 적게 조건은 물이 부족해서 늦는 걸까?',
    jr_20261203: '본 것: 뿌리가 굽어 자라고, 돋보기로 보니 하얀 뿌리털이 솜털처럼 보였다. 보통 조건 뿌리가 가장 길었다(1cm 넘는 것이 많음).\n비교: 어제보다 세 조건 모두 싹 튼 수가 늘었다.\n생각: 뿌리털은 물을 흡수하는 넓이를 늘린다고 배운 것과 연결된다.\n궁금한 것: 뿌리털이 많은 조건이 더 빨리 자랄까?',
    jr_20261204: '본 것: 적게 조건 가장자리 바닥지가 마르기 시작했다. 금요일이라 세 접시 모두 계획보다 3mL 더 주었다.\n비교: 적게 조건만 바닥지가 말랐다.\n생각: 주말 동안 마르지 않을지 걱정이다.\n궁금한 것: 월요일에 적게 조건이 멈춰 있을까?',
    jr_20261207: '본 것: 주말 뒤 떡잎이 벌어진 씨앗이 많아졌다. 많이 조건 가장자리에 흰 곰팡이가 조금 생겼다(제외 기준인 절반은 아님).\n비교: 보통 조건은 줄기가 초록색, 많이 조건은 노르스름했다.\n생각: 곰팡이는 물이 고여서 생긴 것 같다.\n궁금한 것: 곰팡이가 더 퍼질까?',
    jr_20261208: '본 것: 보통 조건은 떡잎이 초록색으로 커지고 뿌리가 4cm 넘는 것도 있었다.\n비교: 세 조건의 차이가 가장 뚜렷했다.\n생각: 우리 가설대로 보통이 가장 잘 자란 것 같지만 통계로 확인해야 한다.\n궁금한 것: 이 차이가 우연은 아닐까?',
    jrfb_json: JSON.stringify({ '2026-12-02': '- 조건마다 싹 튼 수를 **숫자로** 비교했어요. 좋아요!\n- “산소가 부족해서”는 생각(해석)이에요. 그렇게 생각한 근거(물이 고인 모습)를 본 것에 함께 적어 두면 더 좋아요.\n- 껍질만 벌어진 씨앗이 몇 개인지 세어 두면 내일과 비교할 수 있어요.\n- 내일은 적게 조건 바닥지가 얼마나 젖어 있는지도 살펴봐요.' }),
    q_note: '평일 기록은 빠진 날이 없다(12월 5~6일은 주말). 금요일에 물을 3mL 더 준 것은 계획대로라 그대로 두었다. 보통 조건 8일차에 4cm가 넘는 뿌리는 이상값 후보로 나왔지만 사진에서도 길게 보여 실제 값으로 판단하고 그대로 두었다. 많이 조건 곰팡이는 제외 기준(절반 이상)이 아니어서 분석에 넣었다.', q_done: '1',
    data_note: '7일차에 보통 조건의 발아율(95%)이 가장 높았고, 적게(70%)와 많이(60%) 순이었다. 뿌리 평균 길이도 보통이 가장 길었다. 많이 조건은 처음 이틀 동안 싹이 늦게 텄다.',
    res_graph: '발아율 그래프에서 보통 조건은 2일차에 이미 75%로 가장 빨리 올라갔고, 많이 조건은 계속 가장 아래에 있었다. 뿌리 길이 그래프는 3일차부터 세 선이 벌어지기 시작했고 7일차에 보통이 약 3.1cm로 가장 길었다. 신뢰구간 막대가 보통과 다른 두 조건 사이에서 거의 겹치지 않았다.',
    stat_q1: '7일차 뿌리 길이를 일원분산분석으로 비교하니 p < .001로 0.05보다 작아 세 조건의 차이가 우연이라고 보기 어렵다. 효과크기 η²도 커서(약 0.50) 뿌리 길이 흩어짐의 상당 부분이 물의 양 차이로 설명된다. 사후 비교에서는 보통과 적게, 보통과 많이 사이에 차이가 있었다. 발아율은 카이제곱 검정에서 p가 0.05보다 작게 나왔다.',
    stat_q2: '보통과 많이 조건의 평균 뿌리 길이는 약 1.8cm 차이가 나서 눈으로도 확실히 보이는 차이다. 발아율도 35%p 차이라 실제 생장에서도 의미가 크다.',
    stat_q3: '보통 조건 7일차에 4cm가 넘는 뿌리가 있었지만 사진으로 확인해 실제 값이라 그대로 두었다. 보통 조건은 일찍 싹 튼 씨앗과 늦게 싹 튼 씨앗이 섞여 SD가 가장 컸다.',
    stat_q4: '조건마다 접시가 1개라서 접시 위치나 바닥지 차이 같은 우연이 섞였을 수 있다. 주말에는 관찰하지 못해 발아 날짜가 정확하지 않다.',
    aian_reflect: '발아 속도(MGT)까지 비교해 준 것은 우리가 놓친 부분이라 도움이 됐다. 하지만 “물이 많을수록 뿌리가 짧아진다는 것이 증명되었다”는 주장은 조건이 3개뿐이고 접시도 하나씩이라 ‘증명’이라고 할 수 없다고 판단했다.',
    aiv_json: JSON.stringify({ 0: { v: '맞음', why: '데이터 표에서 보통 95%, 적게 70%, 많이 60%로 맞다. 카이제곱 p도 0.05보다 작다.' }, 1: { v: '맞음', why: '3-3 통계에서 ANOVA p<.001, 사후 비교에서도 보통이 가장 길었다.' }, 2: { v: '일부 맞음', why: 'MGT는 보통이 가장 작지만 주말 공백 때문에 실제 날짜는 조금 다를 수 있다.' }, 3: { v: '틀림', why: '적게(3mL)도 보통보다 짧았으므로 “많을수록 짧다”는 단순한 관계가 아니다. 접시 하나씩이라 증명이라 할 수 없다.' } }),
    res_obs: '1일차에 보통 조건은 8알, 적게 4알, 많이 3알이 싹 텄다. 많이 조건은 씨앗이 크게 부풀었지만 껍질만 벌어진 것이 많았다. 3일차부터 뿌리털과 굽은 뿌리가 보였고, 6일차에는 보통 조건의 떡잎이 초록색으로 벌어졌다. 많이 조건은 줄기가 노르스름했고 가장자리에 곰팡이가 조금 생겼다.',
    err_src: '조건마다 접시가 하나뿐이어서 접시 위치(창가 쪽과 안쪽)의 차이가 섞였을 수 있다. 주말(5~6일)에는 관찰하지 못해 그 사이 싹 튼 씨앗의 날짜를 정확히 모른다. 굽은 뿌리를 실로 잴 때 0.1~0.2cm 정도 오차가 생길 수 있다. 금요일에 물을 더 준 것도 영향을 주었을 수 있다.',
    bio_explain: '씨앗은 물을 흡수해야 효소가 일해서 저장 양분을 분해하고, 그 양분으로 호흡해 에너지를 얻어 자란다. 적게 조건은 바닥지가 말라 물 흡수가 부족해서 발아와 생장이 늦었다. 많이 조건은 씨앗이 물에 잠겨 산소가 부족했기 때문에 호흡이 잘 일어나지 않아 발아가 늦고 뿌리가 짧았으며, 고인 물 때문에 곰팡이도 생겼다. 보통 조건은 물과 산소가 모두 충분해 가장 잘 자랐다.',
    hyp_check: '가설대로 보통 조건이 발아율과 뿌리 길이 모두 가장 높았다. 하지만 우리는 적게 > 많이 순서를 예상했는데, 뿌리 길이는 적게와 많이의 차이가 크지 않았다.',
    r_title: '물의 양에 따른 무씨의 발아율과 뿌리 생장 비교', r_motive: '집에서 화분에 물을 너무 많이 줬을 때 씨앗이 썩은 경험이 있어서, 알맞은 물의 양이 있는지 궁금했다.',
    concl_hyp: '가설 “물의 양이 보통보다 적거나 많으면 발아율이 낮고 뿌리가 짧을 것이다”는 지지되었다. 보통 조건의 발아율(95%)과 평균 뿌리 길이가 가장 높았고, 통계적으로도 의미 있는 차이였다.',
    conclusion: '무씨는 바닥지가 촉촉하지만 물이 고이지 않는 정도(우리 실험에서 6mL)에서 가장 잘 싹 트고 뿌리도 길게 자랐다. 물이 너무 적으면 물 흡수가 부족하고, 너무 많으면 산소가 부족해 발아와 생장이 늦어진다.',
    limits: '조건마다 접시를 2~3개로 늘려 반복하면 접시 위치에 따른 우연을 줄일 수 있다. 주말에도 관찰할 수 있도록 타임랩스 카메라를 쓰면 발아 날짜를 정확히 알 수 있다. 물의 양을 4~5단계로 더 촘촘히 나누면 가장 알맞은 양을 더 정확히 찾을 수 있다.',
    next: '물의 양처럼 환경이 씨앗에 영향을 준다면, 부모에게서 물려받은 특징(유전)은 어떻게 나타날까? 2단계 「틔」에서 완두콩으로 멘델의 실험을 해 보고 싶다.',
    ai_use: '문답 튜터로 탐구 질문을 구체화했고, 설계 점검을 받아 측정자를 통제변인에 넣었다. 사진 판독 결과를 우리 기록과 비교했고, 분석 도우미의 주장 4개 중 1개는 틀렸다고 판단했다. 보고서 피드백을 받아 통계 해석에 효과크기를 추가했다.',
    fb_plan: '1차 피드백에서 ‘통계 해석’이 2점이었다. p값만 썼기 때문이다. 그래서 효과크기 η²와 실제 차이(cm, %p)를 추가했다. ‘과학적 설명’에 산소와 호흡을 넣었다. 2차 피드백에서 합계가 13점에서 17점으로 올랐다.',
    aifb_hist: JSON.stringify([{ at: '12-10', total: 13 }, { at: '12-11', total: 17 }]),
    poster_ok: '1', reflect: '하늘이가 날마다 시간을 챙겼고, 바다가 길이를 모두 재서 측정 방법이 같았다. 솔이가 입력하고 별이가 사진을 찍어서 역할이 겹치지 않았다. 의견이 다를 때 데이터를 보고 정하는 방법을 배웠다.',
    post_grow: '하늘: 변인을 통제하는 법을 알았다 / 바다: 0.1cm까지 정확히 재는 습관 / 솔: p값과 효과크기를 함께 읽게 됐다 / 별: AI 답을 그대로 믿지 않고 확인하게 됐다',
    post_ai: '튜터가 답을 안 알려 줘서 처음엔 답답했지만 스스로 생각하게 됐다. 사진 판독에서 AI가 껍질만 벌어진 씨앗도 셌을 때 우리 기준이 더 정확하다는 걸 알았다.',
  };
  D.aidz_json = JSON.stringify({ items: [
    { criterion: '탐구 질문', level: '잘함', comment: '조작변인(물의 양)과 종속변인(발아율, 뿌리 길이)이 질문에 모두 드러나요.', question: '‘물의 양’을 몇 mL씩 다르게 할지 질문을 읽는 사람도 알 수 있을까요?' },
    { criterion: '가설과 근거', level: '잘함', comment: '흡수와 산소 부족이라는 배경 지식을 근거로 들었어요.', question: '적게와 많이 중 어느 쪽이 더 나쁠지도 예상할 수 있을까요?' },
    { criterion: '조작변인과 조건', level: '잘함', comment: '3mL, 6mL, 12mL로 조건 간격이 분명하고 기준 조건이 정해져 있어요.', question: '6mL를 ‘보통’으로 정한 근거는 무엇인가요?' },
    { criterion: '종속변인과 측정 방법', level: '잘함', comment: '‘1mm 이상’이라는 발아 기준과 실로 재는 방법이 구체적이에요.', question: '떡잎 전개율은 언제부터 셀까요?' },
    { criterion: '통제변인', level: '보완', comment: '측정하는 사람이 바뀌면 길이가 달라질 수 있는데 통제변인에 없어요.', question: '누가 재도 같은 값이 나오게 하려면 무엇을 같게 해야 할까요?' },
    { criterion: '반복과 표본 수', level: '보완', comment: '씨앗은 20알로 충분하지만 조건마다 접시가 1개예요.', question: '한 접시에 곰팡이가 퍼지면 그 조건의 데이터는 어떻게 될까요?' },
    { criterion: '안전과 제외 기준', level: '잘함', comment: '곰팡이 절반 이상이라는 제외 기준을 실험 전에 정했어요.', question: '곰팡이 접시를 다룰 때 무엇을 준비할까요?' }],
    strengths: ['탐구 질문에 변인이 분명하게 드러나 있어요.', '발아 기준과 측정 방법이 구체적이에요.'], priority: '조건마다 접시가 1개뿐이라는 점을 어떻게 보완할지 정해요.' });
  D.aian_json = JSON.stringify({ claims: [
    { claim: '보통(6mL) 조건의 발아율이 가장 높았어요.', evidence: '7일차 발아율 보통 95%, 적게 70%, 많이 60%', caution: '카이제곱 검정 결과와 기대빈도를 함께 확인해요.' },
    { claim: '보통 조건의 평균 뿌리 길이가 다른 두 조건보다 길었어요.', evidence: '일원분산분석 p<.001, η² 큼', caution: '사후 비교로 어느 조건끼리 다른지 확인해요.' },
    { claim: '보통 조건이 가장 빨리 싹 텄어요.', evidence: 'MGT가 세 조건 중 가장 작음', caution: '주말 관찰 공백이 MGT 계산에 영향을 줘요.' },
    { claim: '물이 많을수록 뿌리가 짧아진다는 것이 증명되었어요.', evidence: '많이 조건의 평균 뿌리 길이가 가장 짧음', caution: '조건이 3개뿐이고 접시가 하나씩이에요.' }],
    patterns: ['3일차부터 조건 사이 뿌리 길이 차이가 벌어져요.', '많이 조건은 초기 발아가 특히 늦어요.'], next_checks: ['적게와 많이 조건의 뿌리 길이 차이가 의미 있는지 사후 비교 확인하기', '곰팡이가 생긴 뒤 많이 조건의 생장이 멈췄는지 보기'] });
  D.aifb_json = JSON.stringify({ criteria: [
    { name: '질문·가설·결론의 일관성', level: 4, good: '결론이 탐구 질문에 정확히 답하고 가설 지지 여부를 밝혔어요.', improve: '결론에 6mL가 ‘우리 접시와 바닥지에서’라는 조건을 덧붙이면 더 정확해요.', question: '다른 크기의 접시라면 알맞은 물의 양도 같을까요?' },
    { name: '데이터 근거', level: 4, good: '발아율 95%, 60%처럼 수치를 근거로 들었어요.', improve: '뿌리 길이도 평균값을 결론에 넣어 보세요.', question: '가장 설득력 있는 숫자는 무엇인가요?' },
    { name: '통계 해석', level: 3, good: 'p값과 효과크기를 함께 썼어요.', improve: '카이제곱 검정의 기대빈도가 작은 칸이 있는지도 언급해요.', question: '씨앗이 20알일 때 카이제곱 결과를 얼마나 믿을 수 있을까요?' },
    { name: '과학적 설명', level: 3, good: '물 흡수, 산소, 호흡을 연결해 설명했어요.', improve: '적게 조건에서 효소가 일하지 못하는 까닭을 조금 더 설명해요.', question: '물이 부족하면 씨앗 안의 효소는 어떻게 될까요?' },
    { name: '한계와 개선', level: 3, good: '반복 접시와 타임랩스처럼 구체적인 개선을 제시했어요.', improve: '측정 오차(실로 재기)의 크기를 어떻게 줄일지도 적어요.', question: '두 사람이 같은 뿌리를 재면 얼마나 다를까요?' }],
    overall: '데이터와 통계를 근거로 결론을 낸 탄탄한 보고서예요. 통계의 조건과 측정 오차를 조금 더 다루면 완성도가 높아져요.' });
  D.aiph_json = JSON.stringify(Object.fromEntries(photos.filter(p => p.date !== DATES[0]).slice(0, 5).map((p, k) => [p.id, { ai: sampleAI('photo', { _photo: p }).json, judge: k === 1 ? 'AI가 틀림' : '일치', why: k === 1 ? 'AI는 껍질만 벌어진 씨앗 2개도 셌지만 우리 기준(뿌리 1mm)으로는 아니다.' : '사진을 확대해 세어 보니 같았다.', at: p.date }])));
  const log = [
    ['tutor', '물을 많이 주면 무씨가 잘 자랄까요?', '좋은 궁금증이에요! 그런데 “잘 자란다”는 걸 무엇으로 확인할 수 있을까요? 눈으로 세거나 자로 잴 수 있는 것을 떠올려 봐요.', '2026-11-24 10:05'],
    ['tutor', '싹 튼 씨앗 수랑 뿌리 길이를 재면 될 것 같아요.', '아주 좋아요. 발아율과 뿌리 길이는 숫자로 비교할 수 있어요. 그럼 “많이”는 얼마나 많은 건가요? 몇 가지 조건으로 나눠서 비교하면 좋을까요?', '2026-11-24 10:08'],
    ['tutor', '적게, 보통, 많이 세 가지로 하고 mL로 정할게요.', '조건을 숫자로 정하니 누구나 똑같이 따라 할 수 있겠네요. 마지막으로, 물의 양 말고 결과에 영향을 줄 수 있는 것은 무엇이 있을까요? 그것들은 어떻게 할 건가요?', '2026-11-24 10:12'],
    ['design', '설계서 점검', '(설계 점검 결과 7개 기준)', '2026-11-27 11:30'],
    ['photo', '사진 (12-02 보통)', '(사진 판독 결과)', '2026-12-02 09:10'],
    ['journal', '1일차 관찰 일지', '(관찰 일지 피드백)', '2026-12-02 09:20'],
    ['analysis', '요약 통계 분석', '(주장 4개)', '2026-12-09 10:40'],
    ['feedback', '보고서 피드백 1차', '(루브릭 13점)', '2026-12-10 11:00'],
    ['feedback', '보고서 피드백 2차', '(루브릭 17점)', '2026-12-11 10:50'],
  ].map(([kind, q, a, at], i) => ({ id: 100 - i, kind, q, a, ok: true, created_at: at })).reverse().reverse();
  log.sort((a, b) => a.created_at < b.created_at ? 1 : -1);
  return { me: { role: 'student', group: { id: 0, nickname: '새싹연구소', className: '샘플 · 3학년 2반' } }, plan, records, photos, report: { data: D, submitted_at: null, updated_at: '2026-12-11 10:55' }, ai: { status: { on: true, model: '샘플', limit: 60 }, log } };
}

// 접시 사진 대신 그린 그림 (SVG)
function dishSVG(c, day, ci) {
  let s2 = 7 + ci * 31 + day * 3; const rnd = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
  const cols = ['#2563eb', '#0ea5e9', '#1e3a8a'];
  const W = 400, H = 300, all = [...c.seeds, ...Array.from({ length: Math.max(0, 20 - c.seeds.length) }, () => ({ g: 99, r: 0 }))];
  const order = all.map((x, k) => [rnd(), k]).sort((a, b) => a[0] - b[0]).map(x => all[x[1]]);
  const items = order.map((sd, k) => ({ x: 52 + (k % 5) * 72 + rnd() * 12, y: 50 + Math.floor(k / 5) * 50 + rnd() * 8, ...sd }));
  const wet = c.id === 'c3' ? '#d6e6f5' : c.id === 'c1' && day >= 3 ? '#efe7d4' : '#e6efe0';
  const body = items.map(it => {
    const age = day - it.g, L = it.g <= day ? Math.max(3, (0.15 + it.r * (age + .4)) * 15) : 0, ang = (rnd() - .5) * 1.4 + 1.3;
    let root = '';
    if (L) { const ex = it.x + Math.cos(ang) * L * .85, ey = it.y + Math.sin(ang) * L * .85, cx = it.x + Math.cos(ang - .8) * L * .55, cy = it.y + Math.sin(ang - .8) * L * .55, d = `M${it.x} ${it.y}Q${cx} ${cy} ${ex} ${ey}`;
      root = `<path d="${d}" stroke="#8f8566" stroke-width="4.6" fill="none" stroke-linecap="round" opacity=".55"/><path d="${d}" stroke="#fffdf3" stroke-width="3" fill="none" stroke-linecap="round"/>` + (age >= 1 ? `<path d="${d}" stroke="#fffdf3" stroke-width="7" fill="none" stroke-dasharray="1 3" opacity=".7"/>` : ''); }
    const cc = c.id === 'c3' ? '#b9cf5e' : '#5fb83e';
    const cot = age >= 3 ? `<ellipse cx="${it.x - 6}" cy="${it.y - 5}" rx="7" ry="4.2" fill="${cc}" stroke="#3f7d2a" stroke-width=".6" transform="rotate(-25 ${it.x - 6} ${it.y - 5})"/><ellipse cx="${it.x + 6}" cy="${it.y - 5}" rx="7" ry="4.2" fill="${cc}" stroke="#3f7d2a" stroke-width=".6" transform="rotate(25 ${it.x + 6} ${it.y - 5})"/>` : '';
    return root + `<ellipse cx="${it.x}" cy="${it.y}" rx="${day >= 1 ? 5.6 : 4.6}" ry="${day >= 1 ? 4.6 : 3.8}" fill="#9b6a3f" stroke="#5e3a1c" stroke-width="1"/>` + cot;
  }).join('');
  const mold = c.id === 'c3' && day >= 6 ? `<g opacity=".75">${Array.from({ length: 9 }, () => `<circle cx="${30 + rnd() * 50}" cy="${200 + rnd() * 70}" r="${3 + rnd() * 6}" fill="#fff"/>`).join('')}</g>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#3c4a5c"/><rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="18" fill="${wet}" stroke="#d7dde6" stroke-width="5"/>${body}${mold}
    <rect x="20" y="${H - 34}" width="190" height="12" fill="#fffbe8" stroke="#9a8b55"/>${Array.from({ length: 13 }, (_, k) => `<line x1="${24 + k * 14}" y1="${H - 34}" x2="${24 + k * 14}" y2="${H - (k % 5 ? 28 : 25)}" stroke="#6b5e33" stroke-width="1"/>`).join('')}
    <rect x="${W - 132}" y="20" width="112" height="30" rx="6" fill="#fff"/><text x="${W - 76}" y="41" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="700" fill="${cols[ci]}">${c.name} ${c.water}mL · ${day}일</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// 샘플 모드의 AI 응답
let SMP_TURN = 0;
function sampleAI(kind, p = {}) {
  const at = new Date().toISOString().slice(0, 16).replace('T', ' '), wrap = (text, json) => ({ text, json, model: '샘플', log: { id: Date.now(), kind, q: p.q || (p.context || '').slice(0, 200), a: text, ok: true, created_at: at } });
  if (kind === 'tutor') { const R = ['좋은 생각이에요. 그 생각을 실험으로 확인하려면 무엇을 바꾸고, 무엇을 재야 할까요? 하나씩 말해 줄래요?', '측정할 것을 정했네요! 그럼 모둠원 누가 재도 같은 값이 나오려면 어떤 기준이 필요할까요?', '가설의 근거로 1-3에서 읽은 내용 중 무엇을 쓸 수 있을까요? “물에 잠기면 산소가…” 같은 내용이 떠오르나요?', '아주 탄탄해졌어요. 마지막으로, 결과가 가설과 다르게 나오면 무엇을 배울 수 있을지도 생각해 봐요.'];
    const t = R[SMP_TURN++ % R.length]; return wrap(t, null); }
  if (kind === 'design') { const j = JSON.parse(REPORT.data.aidz_json || '{}'); return wrap(JSON.stringify(j), j); }
  if (kind === 'photo') { const ph = p._photo || {}, tr = ph._truth ?? 0, est = tr + (ph.id % 3 === 1 ? 2 : 0);
    const j = { seeds_visible: 20, germinated_estimate: est, features: [tr ? `뿌리가 나온 씨앗이 약 ${est}개 보여요.` : '아직 뿌리가 나온 씨앗이 보이지 않아요.', tr > 10 ? '굽은 뿌리와 흰 뿌리털이 보여요.' : '씨앗이 부풀어 있어요.', ph.cond_id === 'c3' ? '바닥지에 물이 고인 부분이 보여요.' : '바닥지가 고르게 젖어 있어요.'],
      cautions: ['겹친 씨앗은 사진만으로 세기 어려워요.', '껍질만 벌어진 씨앗과 뿌리가 1mm 나온 씨앗을 구별하기 어려워요.'], confidence: est === tr ? '보통' : '낮음', tip: '뚜껑을 열고 바로 위에서, 그림자가 지지 않게 찍어요.' };
    return wrap(JSON.stringify(j), j); }
  if (kind === 'journal') return wrap('- 조건끼리 **숫자로** 비교한 점이 좋아요.\n- “~것 같다”는 생각이에요. 그렇게 생각한 근거(본 것)를 바로 앞에 적어 두면 더 설득력 있어요.\n- 뿌리 길이를 대략이라도 cm로 적어 보세요.\n- 내일은 떡잎 색깔이 조건마다 다른지 살펴봐요.', null);
  if (kind === 'analysis') { const j = JSON.parse(REPORT.data.aian_json || '{}'); return wrap(JSON.stringify(j), j); }
  if (kind === 'feedback') { const j = JSON.parse(REPORT.data.aifb_json || '{}'); return wrap(JSON.stringify(j), j); }
  if (kind === 'explain') return wrap(`“${p.q || ''}”에 대해 무씨 실험으로 설명해 볼게요. 씨앗은 물을 흡수하면 효소가 일하기 시작해 저장 양분을 분해하고, 그 양분으로 호흡해서 자랄 에너지를 얻어요. 그래서 물과 산소가 모두 필요해요.\n\n확인 질문: 물에 잠긴 씨앗은 왜 늦게 싹 틀까요?`, null);
  return wrap('샘플 응답이에요.', null);
}
