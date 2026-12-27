
// 씨앗 20개 하나하나의 기록 만들기 (발아 순서, 개체 차이, 자라는 정도)
function seedDays(germ, root, shoot, n, salt) {
  let s = 17 + salt * 7919; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const order = Array.from({ length: n }, (_, i) => i).sort(() => rnd() - .5), f = Array.from({ length: n }, () => 0.7 + rnd() * 0.6), fs = Array.from({ length: n }, () => 0.7 + rnd() * 0.6);
  const gday = Array(n).fill(null); germ.forEach((c, k) => { for (let j = 0; j < Math.min(c, n); j++) if (gday[order[j]] == null) gday[order[j]] = k; });
  return germ.map((c, k) => {
    const g = gday.map(d => d != null && d <= k ? 1 : 0);
    const len = (arr, ff) => gday.map((d, i) => { if (!g[i] || arr[k] == null) return null; const age = k - d, m = Math.min(1, 0.45 + 0.2 * age); return Math.max(0.3, Math.round(arr[k] * ff[i] * m * 10) / 10); });
    const roots = len(root, f), shoots = len(shoot, fs), av = a => { const v = a.filter(x => x != null); return v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length * 10) / 10 : null; };
    return { g, roots, shoots, germ: g.reduce((a, b) => a + b, 0), seeds: n, root: av(roots), shoot: av(shoots) };
  });
}
// =====================================================================
// 샘플 모둠 「새싹연구소」 — 실험1 물의 양, 쟁반 A·B·C
// =====================================================================
function buildSample() {
  const start = '2026-12-01';
  const add = n => { const t = new Date(start + 'T12:00:00'); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  const days = [1, 2, 3, 4, 7, 8, 9, 10, 11]; // 1일차부터 (주말 5·6일차는 관찰 못 함)
  const T = {
    A: { cond: '물 5mL (적게)', germ: [0, 3, 8, 11, 14, 14, 15, 15, 15], root: [null, 2.4, 4.1, 6.0, 9.8, 11.0, 12.1, 13.0, 13.6], shoot: [null, null, 1.1, 2.3, 6.0, 7.4, 8.6, 9.5, 10.1], water: 5 },
    B: { cond: '물 15mL (알맞게)', germ: [0, 7, 14, 17, 19, 19, 19, 19, 19], root: [null, 3.1, 6.2, 9.5, 17.8, 20.6, 23.4, 26.0, 28.2], shoot: [null, null, 1.7, 3.8, 10.4, 13.1, 15.2, 16.9, 18.3], water: 15 },
    C: { cond: '물 40mL (많이·잠김)', germ: [0, 2, 5, 7, 10, 11, 12, 12, 12], root: [null, 2.2, 3.0, 4.2, 6.6, 7.4, 8.1, 8.6, 9.0], shoot: [null, null, null, 0.9, 2.8, 3.6, 4.3, 4.8, 5.1], water: 40 },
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
      start, rootDay: 4, trays: Object.entries(T).map(([id, t]) => ({ id, cond: t.cond, seeds: 20 })),
    }),
    an: JSON.stringify({
      submitted: '2026-12-12T10:20',
      rate: '마지막 날 발아율은 쟁반B(물 15mL)가 95%로 가장 높았고, 쟁반A(5mL) 75%, 쟁반C(40mL) 60% 순이었다. 쟁반B는 2일차부터 다른 쟁반보다 빨리 늘었다.',
      root: '뿌리가 솜에 파고들기 전인 4일차에 초기 평균 뿌리 길이를 비교했더니 쟁반B가 가장 길었고 쟁반A, 쟁반C 순이었다. 쟁반C는 물에 잠겨 뿌리가 짧고 굵었다. 쟁반B는 뿌리 끝이 솜 속으로 들어가 잴 수 없었던 씨앗 2개를 빼고 계산했다.',
      shoot: '마지막 날 평균 줄기 길이는 쟁반B 18.0mm, 쟁반A 10.6mm, 쟁반C 4.7mm로 쟁반B가 가장 길었다. 쟁반C는 떡잎이 작고 노르스름했고 줄기도 가늘었다.',
      concl: '가설대로 물이 너무 적거나 너무 많을 때 발아율이 낮았다. 물이 적으면 씨앗이 물을 충분히 흡수하지 못하고, 물에 잠기면 산소가 부족해 호흡을 못 하기 때문이라고 생각한다. 무씨가 잘 발아되려면 탈지면이 촉촉하되 씨앗이 잠기지 않을 만큼의 물이 필요하다.',
      aiUse: '로그순위 검정은 씨앗 하나하나가 싹 튼 날을 모아서 비교하는 방법이라는 설명이 도움이 됐다. 쟁반이 조건마다 하나씩이라 다른 모둠의 같은 실험과 비교해 봐야 한다는 점도 결론의 한계에 넣었다.',
      aiDrop: '씨앗을 100개 이상으로 늘리라는 말은 쟁반 크기와 시간 때문에 할 수 없어서 뺐다. 습도를 재라는 말은 우리 실험의 조작 변인과 관계가 적어서 뺐다.',
      aiLink: 'https://claude.ai/share/sample-ssakteum',
      stat: '발아율은 쟁반B와 쟁반C 사이에서만 우연으로 보기 어려운 차이가 나왔고, 쟁반A와 쟁반B의 차이는 우연일 수도 있었다. 발아 속도는 쟁반B가 다른 두 쟁반보다 뚜렷하게 빨랐다. 뿌리 길이와 줄기 길이는 세 쟁반 모두 서로 뚜렷하게 달랐다. 그래서 물이 조금 적을 때는 싹은 트지만 뿌리가 덜 자라고, 물이 너무 많으면 발아와 생장이 모두 나빠진다고 결론을 고쳤다.',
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
      const sd = (t._sd ||= seedDays(t.germ, t.root, t.shoot, 20, id.charCodeAt(0)))[k];
      const rts = n > 4 ? sd.roots.map(() => null) : (n === 4 && id === 'B' ? sd.roots.map((x, i) => x != null && (i === 2 || i === 9) ? null : x) : sd.roots);
      const rav = (a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null)(rts.filter(x => typeof x === 'number'));
      trays[id] = { g: sd.g, roots: rts, rootNM: rts.filter(x => x === 'x').length, shoots: sd.shoots, shoot: sd.shoot, temp: temps[k], water: k === 3 && id !== 'C' ? t.water + 2 : (k === 0 ? t.water : (id === 'C' ? 10 : Math.round(t.water / 2))), seeds: 20, germ: sd.germ, root: n > 4 ? null : rav,
        seed: obs[id][k], stem: k >= 3 ? (id === 'C' ? '떡잎이 작고 연함' : '떡잎이 벌어짐') : '미발생', etc: id === 'C' && k >= 4 ? '흰 곰팡이 조금' : (k >= 4 ? '떡잎 초록색' : '특이 사항 없음') };
      if ([1, 3, 4, 8].includes(k)) photos.push({ id: pid++, date, cond_id: id, cond_name: '쟁반' + id, url: traySVG(id, t, k), caption: `${n}일차 쟁반${id}` });
    });
    data['d_' + date.replace(/-/g, '')] = JSON.stringify({ time: '08:40', observer: ['하늘', '바다', '솔'][k % 3], trays, note: notes[k] });
  });
  { const g = JSON.parse(data.grow), names = ['하늘', '바다', '솔'], k = [1, 0.86, 1.12], plants = ['무럭이', '쑥쑥이', ''];
    names.forEach((nm, i) => { const logs = g.logs.map((l, j) => ({ date: l.date, h: Math.round(l.h * k[i] * (1 + (j % 2 ? .04 : -.03) * i)), leaf: l.leaf - (i === 1 && j > 1 ? 1 : 0), memo: [l.memo, '', '잎 색이 진해졌다', '물을 주었다'][(j + i) % 4] }));
      data['gm_' + i] = JSON.stringify({ plant: plants[i], logs, by: nm, at: '2026-12-23T20:1' + i });
      logs.forEach(l => photos.push({ id: pid++, date: l.date, cond_id: 'P' + (i + 1), cond_name: '화분·' + nm, url: potSVG(l.h, l.leaf, pid + i * 7), caption: '화분' })); });
    g.logs = []; data.grow = JSON.stringify(g); }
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

// 화분 그림
function potSVG(h, leaf, seed) {
  const H = 300, base = 232, top = base - Math.min(170, h * 2.2); let s = seed * 97 + 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const leaves = Array.from({ length: leaf || 2 }, (_, i) => { const y = base - (base - top) * (0.45 + 0.5 * i / Math.max(1, (leaf || 2) - 1)), dir = i % 2 ? 1 : -1, w = 24 + rnd() * 14;
    return `<ellipse cx="${200 + dir * w * .7}" cy="${y}" rx="${w}" ry="${w * .42}" fill="${i < 2 ? '#7cc04e' : '#3f9b2f'}" transform="rotate(${dir * -22} ${200 + dir * w * .7} ${y})"/>`; }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 ${H}"><rect width="400" height="${H}" fill="#eef3f6"/><rect y="250" width="400" height="50" fill="#d9cdb8"/>
    <path d="M200 ${base}V${top}" stroke="#5b9e3a" stroke-width="5" fill="none"/>${leaves}
    <path d="M140 228h120l-14 62h-92z" fill="#c8693d"/><rect x="132" y="220" width="136" height="16" rx="4" fill="#d97a4a"/><ellipse cx="200" cy="224" rx="62" ry="6" fill="#6b4a2f"/>
    <rect x="330" y="60" width="12" height="190" fill="#fffbe8" stroke="#9a8b55"/>${Array.from({ length: 10 }, (_, i) => `<line x1="330" x2="${i % 5 ? 336 : 340}" y1="${250 - i * 19}" y2="${250 - i * 19}" stroke="#6b5e33"/>`).join('')}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// =====================================================================
// 교사 화면 샘플 — 여러 모둠 (같은 실험을 2모둠씩 해 본 경우 포함)
// =====================================================================
function buildTeacherSample() {
  const start = '2026-12-01', days = [1, 2, 3, 4, 7, 8, 9, 10, 11];
  const add = n => { const t = new Date(start + 'T12:00:00'); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  const names = [['하늘', '바다', '솔'], ['민지', '준호', '서연'], ['도윤', '하은', '지호'], ['예린', '시우', '유나'], ['건우', '수아', '태민'], ['다온', '로운', '채윤'], ['이안', '서진', '나은']];
  // [모둠, 번호, 실험, 주제, 쟁반들[조건, 최종 발아 수, 절반 발아일, 최종 뿌리(mm), 최종 줄기(mm)], 활동 진행 정도]
  const G = [
    ['새싹연구소', 1, 1, '물의 양에 따른 무씨의 발아와 뿌리 생장', [['물 5mL (적게)', 15, 3.4, 13.9, 10.1], ['물 15mL (알맞게)', 19, 2.4, 24.8, 18.3], ['물 40mL (많이·잠김)', 12, 4.6, 9.5, 5.1]], 3],
    ['물방울', 2, 1, '물을 얼마나 주어야 무씨가 잘 자랄까', [['물 10mL', 18, 2.9, 18.2, 14.0], ['물 20mL', 19, 2.6, 22.6, 17.2], ['물 35mL (잠김)', 11, 4.9, 8.1, 6.0]], 3],
    ['햇살조', 3, 2, '빛의 세기에 따른 무씨의 발아와 생장', [['기본 빛 (교실 형광등)', 18, 2.8, 19.5, 12.5], ['약한 빛 (상자로 가림)', 19, 2.7, 27.4, 31.8]], 3],
    ['어둠탐험대', 4, 2, '빛이 약하면 무씨가 더 길게 자랄까', [['강한 빛 (LED 스탠드)', 17, 3.0, 18.7, 11.9], ['약한 빛 (호일로 가림)', 18, 2.9, 25.9, 29.6]], 2],
    ['산성비', 5, 5, '산성 용액이 무씨의 발아에 미치는 영향', [['기본 pH (수돗물, pH 7)', 19, 2.6, 23.1, 16.8], ['산성 pH (묽은 식초, pH 5)', 16, 3.3, 15.2, 10.2], ['산성 pH (식초, pH 3)', 6, 5.8, 4.3, 2.9]], 3],
    ['짠물조', 6, 7, '염분이 무씨 발아에 미치는 영향', [['수돗물', 19, 2.5, 24.0, 17.5], ['소금물 0.5%', 15, 3.6, 12.4, 8.6], ['소금물 1%', 7, 5.5, 5.1, 3.0]], 2],
    ['온도계', 7, 3, '온도에 따른 무씨의 발아 속도', [['교실 (약 20℃)', 18, 2.7, 21.3, 15.1], ['복도 (약 12℃)', 17, 4.4, 10.6, 7.2]], 1],
  ];
  const groups = [], reports = [], photos = []; let pid = 1;
  G.forEach(([nick, no, exp, topic, T, prog], gi) => {
    let sd = gi * 131 + 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const trays = T.map((t, i) => ({ id: 'ABCDEF'[i], cond: t[0], seeds: 20 }));
    const series = T.map(([, fin, t50, root, stem]) => ({
      shoot: days.map(n => n < 3 ? null : Math.round(stem * Math.min(1, (n - 2.3) / 8.7) ** 1.2 * 10) / 10),
      germ: days.map(n => n === 1 ? 0 : Math.round(fin / (1 + Math.exp(-(n - t50) / 0.85)))).map((v, k, a) => k ? Math.max(v, a[k - 1]) : v),
      root: days.map(n => n < 2 ? null : Math.round(root * Math.min(1, (n - 1.3) / 9.7) ** 1.15 * 10) / 10) }));
    series.forEach(sr => { sr.germ[sr.germ.length - 1] = Math.max(...sr.germ); });
    const data = {
      team: JSON.stringify({ no: String(no), members: names[gi].map((nm, i) => ({ sid: `302${String(gi * 3 + i + 1).padStart(2, '0')}`, name: nm, role: ['무씨 환경 관리(물주기, 실험 환경 관리)', '노트북 기록', '워크북 기록'][i] })) }),
      design: JSON.stringify({ exp, topic, problem: '', materials: [], ctrl: ['씨앗 수(20개)', '쟁반 크기', '놓아두는 장소', '관찰 시각'], manip: { 1: '물의 양', 2: '빛의 유무', 3: '온도', 4: '빛의 색', 5: 'pH(산성)', 6: 'pH(염기성)', 7: '염분' }[exp], dep: '발아율',
        hypoIf: { 1: '물이 너무 많거나 적으', 2: '빛이 약하', 3: '온도가 낮으', 4: '녹색광만 비추', 5: '산성이 강하', 6: '염기성이 강하', 7: '염분이 높으' }[exp], hypoThen: '발아율이 낮을', intent: '', steps: [], start, rootDay: 4, trays }),
      an: '{}', grow: '{}', ai: '{}' };
    days.forEach((n, k) => {
      const tr = {};
      trays.forEach((t, i) => { const sd = (series[i]._sd ||= seedDays(series[i].germ, series[i].root, series[i].shoot, 20, gi * 10 + i + 3))[k];
        tr[t.id] = { g: sd.g, roots: n > 4 ? sd.roots.map(() => null) : sd.roots, shoots: sd.shoots, root: n > 4 ? null : sd.root, shoot: sd.shoot, germ: sd.germ, seeds: 20, temp: exp === 3 && i === 1 ? 12 : Math.round((19.5 + rnd()) * 10) / 10 };
        if ([1, 3, 4, 8].includes(k)) photos.push({ id: pid++, group_id: gi + 1, nickname: nick, date: add(n - 1), cond_id: t.id, cond_name: '쟁반' + t.id, url: traySVG(t.id, series[i], k), caption: '' }); });
      data['d_' + add(n - 1).replace(/-/g, '')] = JSON.stringify({ time: '08:40', observer: names[gi][k % 3], trays: tr, note: '' });
    });
    if (prog >= 2) data.an = JSON.stringify({ submitted: '2026-12-12T10:20', rate: '쟁반마다 최종 발아율을 비교했다.', root: '4일차 초기 평균 뿌리 길이를 비교했다.', shoot: '마지막 날 평균 줄기 길이를 비교했다.', concl: '가설과 비교해 결론을 썼다.',
      ...(prog >= 3 ? { stat: '통계 결과를 보고 결론을 다시 썼다.', aiUse: 'p값의 뜻과 발아 속도 비교 방법에 대한 설명', aiDrop: '실험 규모를 크게 늘리라는 제안은 할 수 없어서 뺐다.', aiLink: 'https://claude.ai/share/sample-' + (gi + 1), aiUsed: ['mean', 'compare', 'why', 'check', 'next'].slice(0, 2 + gi % 4) } : {}) });
    if (prog >= 3) { const logs = [[14, 32, 2], [16, 41, 2], [19, 55, 3], [22, 68, 4]].map(([d, h, lf]) => ({ date: add(d - 1), h: Math.round(h * (0.85 + rnd() * .3)), leaf: lf, memo: '' }));
      data.grow = JSON.stringify({ moved: add(13), what: '튼튼한 3개를 한 사람에 하나씩', note: '' });
      names[gi].forEach((nm, mi) => { const ml = logs.map(l => ({ ...l, h: Math.round(l.h * (0.85 + rnd() * .3)) })); data['gm_' + mi] = JSON.stringify({ logs: ml, by: nm, at: '2026-12-23T20:00' });
        ml.forEach(l => photos.push({ id: pid++, group_id: gi + 1, nickname: nick, date: l.date, cond_id: 'P' + (mi + 1), cond_name: '화분·' + nm, url: potSVG(l.h, l.leaf, pid), caption: '' })); }); }
    const RFS = {
      design: ['조작 변인과 통제 변인을 나누는 것이 처음에는 헷갈렸지만 쟁반마다 하나만 다르게 해야 비교할 수 있다는 것을 알았다.', '가설을 세울 때 까닭까지 쓰니까 실험을 왜 하는지 분명해졌다.', '모둠원과 조건을 정하면서 물의 양을 얼마나 다르게 할지 의견이 달라서 이야기를 많이 나누었다.'],
      journal: ['매일 같은 시간에 관찰하는 것이 생각보다 어려웠지만 날마다 뿌리가 길어지는 것이 신기했다.', '뿌리 길이를 자로 재는 것이 어려워서 모눈종이를 깔고 쟀더니 훨씬 정확해졌다.', '뿌리가 솜에 파고들어서 길이를 잴 수 없는 씨앗이 생겼다. 그래서 초기까지만 재는 까닭을 알았다.', '발아한 씨앗을 세다가 헷갈려서 번호를 붙이니 실수가 줄었다.'],
      analysis: ['그래프로 그려 보니 쟁반 사이의 차이가 한눈에 보였다.', '평균만 보면 차이가 커 보였는데 씨앗마다 길이가 많이 달라서 평균만 믿으면 안 된다는 것을 알았다.', '발아율은 비슷했지만 뿌리 길이는 많이 달라서 발아와 생장은 다르게 봐야 한다고 생각했다.'],
      stats: ['p값이 0.05보다 작으면 우연으로 보기 어렵다는 뜻이라는 것을 AI에게 물어보고 이해했다.', 'AI가 실험을 더 크게 하라고 했지만 우리 상황에서는 할 수 없어서 그 부분은 뺐다.', 'AI의 설명을 그대로 쓰지 않고 우리 데이터와 맞는지 확인하면서 고쳐 썼다.'],
      grow: ['화분으로 옮긴 뒤 시들어서 걱정했는데 며칠 지나니 본잎이 나왔다.', '집에서 매일 키를 재면서 식물이 자라는 속도가 날마다 다르다는 것을 알았다.']
    };
    if (prog >= 2) Object.entries(RFS).forEach(([pg, arr], pi) => { if (pg === 'stats' && prog < 3) return; if (pg === 'grow' && prog < 3) return; names[gi].forEach((nm, mi) => { if ((gi + mi + pi) % 3 === 2) return; data[`rf_${pg}_${mi}`] = arr[(gi + mi) % arr.length]; }); });
    const g = { id: gi + 1, nickname: nick, sort: gi, class_id: 1, code: 'SAMPLE', className: '샘플 · 3학년 2반' };
    groups.push({ ...g, photos: photos.filter(p => p.group_id === g.id).length, plan: {}, records: 0 });
    reports.push({ ...g, data, updated_at: '2026-12-12T16:20:00' });
  });
  // 1모둠은 학생 화면 샘플(새싹연구소)과 같은 완성된 활동지로
  const full = buildSample(); reports[0].data = full.report.data;
  const rest = photos.filter(p => p.group_id !== 1).concat(full.photos.map(p => ({ ...p, id: 9000 + p.id, group_id: 1, nickname: '새싹연구소' })));
  groups[0].photos = full.photos.length;
  return { overview: { classes: [{ id: 1, code: 'SAMPLE', name: '샘플 · 3학년 2반' }], groups, dates: [] }, reports, photos: rest };
}
