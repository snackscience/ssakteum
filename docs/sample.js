// =====================================================================
// 샘플 모둠 「새싹연구소」 — 실험1 물의 양, 쟁반 A·B·C
// =====================================================================
function buildSample() {
  const start = '2026-12-01';
  const add = n => { const t = new Date(start + 'T12:00:00'); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  const days = [1, 2, 3, 4, 7, 8, 9, 10, 11]; // 1일차부터 (주말 5·6일차는 관찰 못 함)
  const T = {
    A: { cond: '물 5mL (적게)', germ: [0, 3, 8, 11, 14, 14, 15, 15, 15], root: [null, 2.4, 4.1, 6.0, 9.8, 11.0, 12.1, 13.0, 13.6], water: 5 },
    B: { cond: '물 15mL (알맞게)', germ: [0, 7, 14, 17, 19, 19, 19, 19, 19], root: [null, 3.1, 6.2, 9.5, 17.8, 20.6, 23.4, 26.0, 28.2], water: 15 },
    C: { cond: '물 40mL (많이·잠김)', germ: [0, 2, 5, 7, 10, 11, 12, 12, 12], root: [null, 2.2, 3.0, 4.2, 6.6, 7.4, 8.1, 8.6, 9.0], water: 40 },
  };
  const obs = {
    A: ['씨앗이 조금 부풀었다', '하얀 어린뿌리가 2~3mm 나왔다', '뿌리털이 솜털처럼 보인다', '가장자리 탈지면이 말라 뿌리가 짧다', '떡잎이 벌어지기 시작', '떡잎이 연두색', '뿌리 끝이 갈색으로 마름', '줄기가 가늘다', '떡잎 일부가 시듦'],
    B: ['씨앗이 크게 부풀었다', '뿌리가 가장 많이 나왔다', '뿌리가 굽어 자람, 뿌리털 많음', '떡잎이 껍질을 벗기 시작', '떡잎이 벌어지고 초록색', '줄기가 곧게 섬', '뿌리가 쟁반 바닥을 따라 길게 자람', '떡잎이 크고 진한 초록', '본잎 끝이 살짝 보임'],
    C: ['씨앗이 물에 잠겨 있다', '껍질만 벌어진 씨앗이 많다', '뿌리가 짧고 굵다', '물 냄새가 조금 난다', '가장자리에 흰 곰팡이 조금', '떡잎이 노르스름', '곰팡이가 약간 퍼짐', '뿌리가 거의 자라지 않음', '떡잎이 작고 연함'],
  };
  const temps = [19.8, 20.4, 20.1, 19.6, 18.9, 20.2, 20.5, 19.9, 20.3];
  const notes = ['쟁반 세 개에 무씨를 20개씩 놓고 물을 5, 15, 40mL씩 주었다. 쟁반C는 씨앗이 물에 잠겼다.',
    '쟁반B가 가장 먼저 많이 발아했다. 쟁반C는 껍질만 벌어지고 뿌리가 안 나온 씨앗이 많았다. 물에 잠겨 산소가 부족했을까?',
    '교과서에서 씨앗도 호흡을 한다는 내용을 찾았다. 쟁반C는 산소가 부족해서 발아가 늦는 것 같다.',
    '금요일이라 주말 동안 마르지 않게 쟁반A·B에 물을 2mL씩 더 주었다. 모둠 논의: 쟁반A는 물이 부족해 보인다.',
    '주말 뒤 쟁반B의 떡잎이 많이 벌어졌다. 쟁반C에 곰팡이가 조금 생겼다(장갑 끼고 관찰).',
    '쟁반B의 뿌리가 가장 길다. 추가 탐구 질문: 물의 양을 20mL, 25mL로 더 나누면 어떨까?',
    '쟁반A 뿌리 끝이 갈색으로 마른다. 물 부족 때문인지 확인하려고 사진을 비교했다.',
    '세 쟁반의 차이가 가장 뚜렷하다. AI 피드백을 받으려고 데이터를 정리했다.',
    '관찰 마지막 날. 가설대로 알맞은 물(15mL)에서 발아율과 뿌리 길이가 가장 컸다.'];
  const data = {
    team: JSON.stringify({ no: '3', members: [{ sid: '30201', name: '하늘', role: '무씨 환경 관리(물주기, 실험 환경 관리)' }, { sid: '30214', name: '바다', role: '노트북 기록' }, { sid: '30223', name: '솔', role: '워크북 기록' }] }),
    design: JSON.stringify({
      exp: 1, topic: '물의 양에 따른 무씨의 발아와 뿌리 생장 비교',
      problem: '집에서 화분에 물을 너무 많이 줬더니 씨앗이 싹 트지 않고 썩었다. 반대로 물을 잊은 화분은 싹이 늦게 났다. 무씨가 잘 발아되는 알맞은 물의 양이 있을까?',
      materials: ['쟁반 3개', '무씨 60개(각 쟁반 20개씩)', '탈지면', '자', '핀셋', '비커', '루페', '워크북', '노트북, 스마트폰', '주사기(물 양 재기)'],
      ctrl: ['씨앗 수(20개)', '쟁반 크기와 탈지면', '놓아두는 장소(과학실 뒤 선반)', '관찰 시각(아침 8:40)'], manip: '물의 양', dep: '발아율',
      hypoIf: '물의 양이 너무 적거나 너무 많으', hypoThen: '알맞은 양일 때보다 발아율이 낮을',
      intent: '씨앗이 발아하려면 물이 필요하지만, 물에 잠기면 산소가 부족할 것이라고 생각했다. 물의 양을 세 단계로 나누어 알맞은 물의 양을 찾으려고 했다.',
      steps: ['쟁반 A·B·C에 탈지면을 깔고 각각 물 5mL, 15mL, 40mL를 준다.', '무씨를 쟁반마다 20개씩 핀셋으로 간격을 두고 놓는다.', '세 쟁반을 같은 선반에 나란히 둔다.', '매일 아침 같은 시각에 발아 수를 세고 뿌리 길이를 잰다.', '눈금자와 함께 위에서 사진을 찍고 관찰 일지에 기록한다.'],
      start, trays: Object.entries(T).map(([id, t]) => ({ id, cond: t.cond, seeds: 20 })),
    }),
    an: JSON.stringify({
      rate: '마지막 날 발아율은 쟁반B(물 15mL)가 95%로 가장 높았고, 쟁반A(5mL) 75%, 쟁반C(40mL) 60% 순이었다. 쟁반B는 2일차부터 다른 쟁반보다 빨리 늘었다.',
      root: '마지막 날 평균 뿌리 길이는 쟁반B 24.8mm, 쟁반A 13.9mm, 쟁반C 9.5mm였다. 쟁반C는 물에 잠겨 뿌리가 거의 자라지 않았다.',
      speed: '일평균 생장 속도는 쟁반B가 약 2.5mm/일로 가장 빨랐고, 쟁반C는 약 0.8mm/일로 가장 느렸다.',
      concl: '가설대로 물이 너무 적거나 너무 많을 때 발아율이 낮았다. 물이 적으면 씨앗이 물을 충분히 흡수하지 못하고, 물에 잠기면 산소가 부족해 호흡을 못 하기 때문이라고 생각한다. 무씨가 잘 발아되려면 탈지면이 촉촉하되 씨앗이 잠기지 않을 만큼의 물이 필요하다.',
      aiUse: '로그순위 검정은 씨앗 하나하나가 싹 튼 날을 모아서 비교하는 방법이라는 설명이 도움이 됐다. 쟁반이 조건마다 하나씩이라 다른 모둠의 같은 실험과 비교해 봐야 한다는 점도 결론의 한계에 넣었다.',
      aiDrop: '씨앗을 100개 이상으로 늘리라는 말은 쟁반 크기와 시간 때문에 할 수 없어서 뺐다. 습도를 재라는 말은 우리 실험의 조작 변인과 관계가 적어서 뺐다.',
      aiLink: 'https://claude.ai/share/sample-ssakteum',
      stat: '발아율은 쟁반B와 쟁반C 사이에서만 우연으로 보기 어려운 차이가 나왔고, 쟁반A와 쟁반B의 차이는 우연일 수도 있었다. 발아 속도는 쟁반B가 다른 두 쟁반보다 뚜렷하게 빨랐다. 뿌리 길이는 세 쟁반 모두 서로 뚜렷하게 달랐다. 그래서 물이 조금 적을 때는 싹은 트지만 뿌리가 덜 자라고, 물이 너무 많으면 발아와 생장이 모두 나빠진다고 결론을 고쳤다.',
    }),
    grow: JSON.stringify({ moved: '2026-12-14', what: '쟁반B에서 튼튼한 3개', note: '뿌리가 길어서 흙을 깊게 팠다. 떡잎이 진한 초록색이었다.',
      logs: [{ date: '2026-12-15', h: 32, leaf: 2, memo: '화분에 옮긴 다음 날, 조금 시들었다' }, { date: '2026-12-17', h: 41, leaf: 2, memo: '다시 꼿꼿하게 섰다' }, { date: '2026-12-20', h: 55, leaf: 3, memo: '본잎이 하나 나왔다' }, { date: '2026-12-23', h: 68, leaf: 4, memo: '본잎이 두 장, 잎이 거칠다' }] }),
    ai: JSON.stringify({ rounds: [{ date: '2026-12-11', fb: '잘한 점: ① 쟁반 세 개로 물의 양을 단계적으로 나눈 점 ② 매일 같은 시각에 기록한 점\n보완할 점: ① 쟁반마다 하나씩이라 우연의 영향이 있을 수 있어요. 어떻게 보완할까요? ② 결론에 발아율 숫자를 넣어 보세요. ③ 주말(5·6일차) 관찰 공백이 결과에 어떤 영향을 줬을까요?',
      change: '결론에 발아율(95%, 75%, 60%)을 넣었다. 한계에 쟁반이 하나씩이라는 점과 주말 공백을 적기로 했다.', reject: '쟁반을 더 늘리라고 했지만 선반 공간이 부족해 이번에는 하지 않았다.' }] }),
  };
  const photos = []; let pid = 1;
  days.forEach((n, k) => {
    const date = add(n - 1), trays = {};
    Object.entries(T).forEach(([id, t]) => {
      const rt = t.root[k], roots = rt == null ? [null, null, null, null, null] : [0, 1, 2, 3, 4].map(j => Math.max(0.5, Math.round((rt + (((j * 37 + id.charCodeAt(0) * 3) % 9) - 4) * rt * 0.06) * 10) / 10));
      const avg = rt == null ? null : Math.round(roots.reduce((a, b) => a + b, 0) / 5 * 10) / 10;
      trays[id] = { roots, temp: temps[k], water: k === 3 && id !== 'C' ? t.water + 2 : (k === 0 ? t.water : (id === 'C' ? 10 : Math.round(t.water / 2))), seeds: 20, germ: t.germ[k], root: avg,
        seed: obs[id][k], stem: k >= 3 ? (id === 'C' ? '떡잎이 작고 연함' : '떡잎이 벌어짐') : '미발생', etc: id === 'C' && k >= 4 ? '흰 곰팡이 조금' : (k >= 4 ? '떡잎 초록색' : '특이 사항 없음') };
      if ([1, 3, 4, 8].includes(k)) photos.push({ id: pid++, date, cond_id: id, cond_name: '쟁반' + id, url: traySVG(id, t, k), caption: `${n}일차 쟁반${id}` });
    });
    data['d_' + date.replace(/-/g, '')] = JSON.stringify({ time: '08:40', observer: ['하늘', '바다', '솔'][k % 3], trays, note: notes[k] });
  });
  return { me: { role: 'student', group: { id: 0, nickname: '새싹연구소', className: '샘플 · 3학년 2반' } }, report: { data }, photos: photos.reverse() };
}

// 쟁반 사진 대신 그린 그림
function traySVG(id, t, k) {
  let s = 7 + id.charCodeAt(0) * 13 + k * 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const W = 400, H = 300, g = t.germ[k], L = (t.root[k] || 0) * 1.6, bg = id === 'C' ? '#d6e6f5' : id === 'A' && k >= 3 ? '#f1ecdf' : '#eef3f6';
  const seeds = Array.from({ length: 20 }, (_, i) => ({ x: 52 + (i % 5) * 72 + rnd() * 12, y: 52 + Math.floor(i / 5) * 50 + rnd() * 8, on: i < g }));
  const body = seeds.map(p => {
    let r = '';
    if (p.on && L) { const a = 1.2 + (rnd() - .5) * 1.2, len = L * (0.6 + rnd() * 0.6), ex = p.x + Math.cos(a) * len, ey = p.y + Math.sin(a) * len, cx = p.x + Math.cos(a - .7) * len * .6, cy = p.y + Math.sin(a - .7) * len * .6, d = `M${p.x} ${p.y}Q${cx} ${cy} ${ex} ${ey}`;
      r = `<path d="${d}" stroke="#8f8566" stroke-width="4.4" fill="none" stroke-linecap="round" opacity=".5"/><path d="${d}" stroke="#fffdf3" stroke-width="2.8" fill="none" stroke-linecap="round"/>`; }
    const cot = p.on && k >= 4 ? `<ellipse cx="${p.x - 6}" cy="${p.y - 5}" rx="7" ry="4" fill="${id === 'C' ? '#c2d36a' : '#5fb83e'}" transform="rotate(-25 ${p.x - 6} ${p.y - 5})"/><ellipse cx="${p.x + 6}" cy="${p.y - 5}" rx="7" ry="4" fill="${id === 'C' ? '#c2d36a' : '#5fb83e'}" transform="rotate(25 ${p.x + 6} ${p.y - 5})"/>` : '';
    return r + `<ellipse cx="${p.x}" cy="${p.y}" rx="5.4" ry="4.4" fill="#9b6a3f" stroke="#5e3a1c"/>` + cot;
  }).join('');
  const mold = id === 'C' && k >= 4 ? Array.from({ length: 8 }, () => `<circle cx="${30 + rnd() * 50}" cy="${200 + rnd() * 60}" r="${3 + rnd() * 6}" fill="#fff" opacity=".8"/>`).join('') : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#3c4a5c"/><rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="10" fill="${bg}" stroke="#cfd8e3" stroke-width="5"/>${body}${mold}
    <rect x="20" y="${H - 34}" width="190" height="12" fill="#fffbe8" stroke="#9a8b55"/>${Array.from({ length: 13 }, (_, i) => `<line x1="${24 + i * 14}" y1="${H - 34}" x2="${24 + i * 14}" y2="${H - (i % 5 ? 28 : 25)}" stroke="#6b5e33"/>`).join('')}
    <rect x="${W - 120}" y="20" width="100" height="30" rx="6" fill="#fff"/><text x="${W - 70}" y="41" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="700" fill="#1d4ed8">쟁반${id}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
