/**
 * 싹·틔·움 탐구 — Google Apps Script 백엔드
 * 이 스크립트는 구글 시트에 붙여서(확장 프로그램 → Apps Script) 씁니다.
 * 데이터는 이 시트의 탭에, 사진은 구글 드라이브 폴더에 저장됩니다.
 *
 * 교사 계정: 배포 후 웹페이지에서 '교사'로 처음 로그인할 때 입력한 아이디·비밀번호가 교사 계정이 됩니다.
 *           비밀번호 변경: 교사 화면 「학급·모둠 관리」 맨 아래 '교사 계정'. 잊었을 때: 함수 resetTeacher 실행 후 다시 첫 로그인
 * 스크립트 속성 PHOTO_FOLDER_ID: (선택) 사진 폴더 ID. 비우면 '싹틔움 사진' 폴더를 자동으로 만듭니다.
 */

var TABLES = {
  classes:  ['id', 'code', 'name', 'created_at'],
  groups:   ['id', 'class_id', 'nickname', 'pin_hash', 'sort', 'pin'],
  plans:    ['group_id', 'data', 'locked_at', 'updated_at'],
  records:  ['id', 'group_id', 'date', 'cond_id', 'cond_name', 'is_base', 'water_ml', 'seeds', 'germinated', 'lengths', 'memo', 'excluded', 'updated_at', 'stems', 'extra'],
  photos:   ['id', 'group_id', 'date', 'cond_id', 'cond_name', 'file_id', 'url', 'caption', 'created_at'],
  reports:  ['group_id', 'data', 'submitted_at', 'updated_at', 'data2', 'data3', 'data4', 'data5', 'data6'],
  ai_log:   ['id', 'group_id', 'kind', 'input', 'output', 'model', 'ok', 'created_at', 'ref'],
  sessions: ['token', 'role', 'group_id', 'created_at']
};
var SESSION_DAYS = 120;

/* ================= 진입점 ================= */
function doGet() {
  return out_({ ok: true, app: 'ssakteum', note: '이 주소는 웹페이지(GitHub Pages)의 config.js 에 넣어 쓰는 API 주소예요.' });
}
function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ status: 400, error: '요청 형식이 잘못됐어요.' }); }
  try {
    var res = route_(req.method || 'GET', req.path || '', req.query || {}, req.body || {}, req.token || '');
    return out_({ status: 200, data: res });
  } catch (err) {
    if (err && err.status) return out_({ status: err.status, error: err.message });
    console.error(err && err.stack || err);
    return out_({ status: 500, error: '서버에서 문제가 생겼어요. 잠시 후 다시 시도해 주세요.' });
  }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(status, msg) { var e = new Error(msg); e.status = status; throw e; }

/* ================= 표(시트) ================= */
var _cache = {}, _hdr = {};
function sheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, TABLES[name].length).setValues([TABLES[name]]);
    sh.getRange(1, 1, sh.getMaxRows(), TABLES[name].length).setNumberFormat('@'); // 날짜가 자동 변환되지 않게 모두 텍스트
    sh.setFrozenRows(1);
  } else if (!_hdr[name]) {
    // 예전 버전 시트에 새 열이 없으면 머리글을 덧붙임
    var cols = TABLES[name], have = sh.getLastColumn();
    if (have < cols.length) {
      sh.getRange(1, have + 1, 1, cols.length - have).setValues([cols.slice(have)]);
      sh.getRange(1, have + 1, sh.getMaxRows(), cols.length - have).setNumberFormat('@');
    }
    _hdr[name] = 1;
  }
  return sh;
}
function rows_(name) {
  if (_cache[name]) return _cache[name];
  var sh = sheet_(name), cols = TABLES[name], last = sh.getLastRow();
  var out = [];
  if (last >= 2) {
    var vals = sh.getRange(2, 1, last - 1, cols.length).getValues();
    for (var i = 0; i < vals.length; i++) {
      if (vals[i].join('') === '') continue;
      var o = { _row: i + 2 };
      for (var j = 0; j < cols.length; j++) o[cols[j]] = vals[i][j] === '' ? null : String(vals[i][j]);
      out.push(o);
    }
  }
  return (_cache[name] = out);
}
function toRow_(name, o) { return TABLES[name].map(function (c) { return o[c] == null ? '' : String(o[c]); }); }
function insert_(name, o) {
  var sh = sheet_(name);
  var r = sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, TABLES[name].length).setNumberFormat('@').setValues([toRow_(name, o)]);
  delete _cache[name];
  return o;
}
function update_(name, row, o) {
  sheet_(name).getRange(row, 1, 1, TABLES[name].length).setValues([toRow_(name, o)]);
  delete _cache[name];
}
function removeWhere_(name, pred) {
  var sh = sheet_(name), list = rows_(name).filter(pred);
  list.map(function (r) { return r._row; }).sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
  delete _cache[name];
  return list;
}
function nextId_(name) { var m = 0; rows_(name).forEach(function (r) { m = Math.max(m, Number(r.id) || 0); }); return m + 1; }
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { _cache = {}; return fn(); } finally { lock.releaseLock(); }
}

/* ================= 도우미 ================= */
function now_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'); }
function parse_(s, d) { try { return s == null || s === '' ? d : JSON.parse(s); } catch (e) { return d; } }
function hash_(s) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'ssakteum::' + s, Utilities.Charset.UTF_8);
  return raw.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function num_(v) { return v === '' || v == null || !isFinite(Number(v)) ? null : Number(v); }
function isDate_(d) { return /^\d{4}-\d{2}-\d{2}$/.test(d || ''); }
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function pin_() { var s = ''; for (var i = 0; i < 6; i++) s += Math.floor(Math.random() * 10); return s; }

/* ================= 세션 ================= */
function newSession_(role, groupId) {
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  withLock_(function () { insert_('sessions', { token: token, role: role, group_id: groupId || '', created_at: String(Date.now()) }); });
  CacheService.getScriptCache().put('s:' + token, JSON.stringify({ role: role, group_id: groupId || null }), 21600);
  return token;
}
function session_(token) {
  if (!token) return null;
  var c = CacheService.getScriptCache().get('s:' + token);
  if (c) return JSON.parse(c);
  var s = rows_('sessions').filter(function (r) { return r.token === token; })[0];
  if (!s || Date.now() - Number(s.created_at) > SESSION_DAYS * 864e5) return null;
  var o = { role: s.role, group_id: s.group_id ? Number(s.group_id) : null };
  CacheService.getScriptCache().put('s:' + token, JSON.stringify(o), 21600);
  return o;
}
// 틀린 시도만 세어요. 10분 동안 10번 틀리면 잠시 막고, 맞게 들어오면 다시 0으로.
function failCheck_(key) { return Number(CacheService.getScriptCache().get('f:' + key) || 0) >= 10; }
function failAdd_(key) { var c = CacheService.getScriptCache(), n = Number(c.get('f:' + key) || 0) + 1; c.put('f:' + key, String(n), 600); }
function failReset_(key) { CacheService.getScriptCache().remove('f:' + key); }
function tooMany_(key) {
  var cache = CacheService.getScriptCache(), n = Number(cache.get('t:' + key) || 0) + 1;
  cache.put('t:' + key, String(n), 600);
  return n > 10;
}

/* ================= 라우터 ================= */
function route_(method, path, q, b, token) {
  var S = session_(token);
  var m;
  var needS = function () { if (!S || S.role !== 'student') fail_(401, '학생 로그인이 필요해요.'); return S.group_id; };
  var needT = function () { if (!S || S.role !== 'teacher') fail_(401, '교사 로그인이 필요해요.'); };

  // ---- 로그인 ----
  if (path === '/api/login/student' && method === 'POST') return loginStudent_(b);
  if (path === '/api/login/teacher' && method === 'POST') return loginTeacher_(b);
  if (path === '/api/logout') {
    if (token) withLock_(function () { removeWhere_('sessions', function (r) { return r.token === token; }); });
    CacheService.getScriptCache().remove('s:' + token);
    return { ok: true };
  }
  if (path === '/api/me') return me_(S);

  // ---- 학생 ----
  if (path === '/api/s/all') { var gA = needS(); return { me: me_(S), plan: getPlan_(gA), records: myRecords_(gA), photos: rows_('photos').filter(function (r) { return Number(r.group_id) === gA; }).map(photo_).sort(byPhoto_), report: getReport_(gA), ai: { status: aiStatus_(), log: aiMyLog_(gA) } }; }
  if (path === '/api/records/bulk' && method === 'PUT') return saveRecords_(needS(), b);
  if (path === '/api/plan' && method === 'GET') return getPlan_(needS());
  if (path === '/api/plan' && method === 'PUT') return savePlan_(needS(), b);
  if (path === '/api/plan/lock') return lockPlan_(needS());
  if (path === '/api/records' && method === 'GET') return myRecords_(needS());
  if (path === '/api/records' && method === 'PUT') return saveRecord_(needS(), b);
  if ((m = path.match(/^\/api\/records\/(\d+)$/)) && method === 'DELETE') { var g2 = needS(); withLock_(function () { removeWhere_('records', function (r) { return r.id === m[1] && Number(r.group_id) === g2; }); }); return { ok: true }; }
  if (path === '/api/photos' && method === 'GET') { var g3 = needS(); return rows_('photos').filter(function (r) { return Number(r.group_id) === g3; }).map(photo_).sort(byPhoto_); }
  if (path === '/api/photos' && method === 'POST') return savePhoto_(needS(), b);
  if ((m = path.match(/^\/api\/photos\/(\d+)$/)) && method === 'DELETE') return deletePhotos_(function (r) { return r.id === m[1] && Number(r.group_id) === needS(); });
  if (path === '/api/report' && method === 'GET') return getReport_(needS());
  if (path === '/api/report' && method === 'PUT') return saveReport_(needS(), b);
  if (path === '/api/report/submit') return submitReport_(needS());
  if (path === '/api/ai' && method === 'POST') return ai_(needS(), b);
  if (path === '/api/ai/save' && method === 'POST') return aiSave_(needS(), b);
  if (path === '/api/ai/log') return aiMyLog_(needS());

  // ---- 교사 ----
  if (path.indexOf('/api/t/') === 0) needT();
  if (path === '/api/t/overview') return overview_();
  if (path === '/api/t/records') return tRecords_(q);
  if (path === '/api/t/photos') return tPhotos_(q);
  if (path === '/api/t/reports') return tReports_();
  if (path === '/api/t/ai' && method === 'GET') return tAi_();
  if (path === '/api/t/ai' && method === 'POST') return tAiSet_(b);
  if (path === '/api/t/ai/sign') return tAiSign_(b);
  if (path === '/api/t/roster' && method === 'GET') return tRoster_();
  if (path === '/api/t/roster' && method === 'POST') return tRosterSet_(b);
  if (path === '/api/t/account' && method === 'GET') return { id: prop_('TEACHER_ID') || 'teacher' };
  if (path === '/api/t/account' && method === 'POST') return tAccount_(b);
  if ((m = path.match(/^\/api\/t\/reports\/(\d+)\/reopen$/))) return withLock_(function () {
    var r = rows_('reports').filter(function (x) { return x.group_id === m[1]; })[0]; if (r) { r.submitted_at = null; update_('reports', r._row, r); } return { ok: true }; });
  if ((m = path.match(/^\/api\/t\/plans\/(\d+)\/unlock$/))) return withLock_(function () {
    var p = rows_('plans').filter(function (x) { return x.group_id === m[1]; })[0]; if (p) { p.locked_at = null; update_('plans', p._row, p); } return { ok: true }; });
  if (path === '/api/t/classes' && method === 'POST') return createClass_(b);
  if ((m = path.match(/^\/api\/t\/classes\/(\d+)$/)) && method === 'DELETE') return deleteClass_(Number(m[1]));
  if ((m = path.match(/^\/api\/t\/classes\/(\d+)\/groups$/))) return createGroups_(Number(m[1]), b);
  if ((m = path.match(/^\/api\/t\/groups\/(\d+)\/pin$/))) return resetPin_(Number(m[1]));
  if ((m = path.match(/^\/api\/t\/groups\/(\d+)$/)) && method === 'DELETE') return deleteGroup_(Number(m[1]));

  fail_(404, '없는 기능이에요: ' + method + ' ' + path);
}

/* ================= 로그인 ================= */
function loginStudent_(b) {
  var code = String(b.code || '').trim().toUpperCase(), nick = String(b.nickname || '').trim(), pin = String(b.pin || '').trim();
  var fk = 's:' + code + ':' + nick;
  if (failCheck_(fk)) fail_(429, 'PIN을 여러 번 틀렸어요. 10분 뒤에 다시 시도해 주세요.');
  var cls = rows_('classes').filter(function (c) { return c.code === code; })[0];
  var g = cls && rows_('groups').filter(function (x) { return x.class_id === cls.id && x.nickname.replace(/\s+/g, '') === nick.replace(/\s+/g, ''); })[0];
  if (!g || g.pin_hash !== hash_(g.id + ':' + pin)) { failAdd_(fk); fail_(401, '학급 코드, 별명, PIN을 다시 확인해 주세요.'); }
  failReset_(fk);
  return { ok: true, token: newSession_('student', Number(g.id)) };
}
function loginTeacher_(b) {
  if (failCheck_('t')) fail_(429, '비밀번호를 여러 번 틀렸어요. 10분 뒤에 다시 시도해 주세요.');
  var props = PropertiesService.getScriptProperties();
  var id = prop_('TEACHER_ID'), pwh = prop_('TEACHER_PW_HASH'), pw = prop_('TEACHER_PASSWORD');
  var inId = String(b.id || '').trim(), inPw = String(b.password || '');
  if (!pwh && !pw) {
    // 처음 교사 로그인: 이때 입력한 아이디·비밀번호가 교사 계정이 됩니다.
    if (inId.length < 3 || inPw.length < 6) fail_(400, '처음 로그인이에요. 아이디는 3자, 비밀번호는 6자 이상으로 정해 주세요.');
    props.setProperty('TEACHER_ID', inId);
    props.setProperty('TEACHER_PW_HASH', hash_('teacher:' + inPw));
    return { ok: true, token: newSession_('teacher'), firstSetup: true };
  }
  var okPw = pwh ? hash_('teacher:' + inPw) === pwh : inPw === pw;
  if (inId.toLowerCase() !== String(id || 'teacher').toLowerCase() || !okPw) { failAdd_('t'); fail_(401, '아이디나 비밀번호가 맞지 않아요.'); }
  failReset_('t');
  return { ok: true, token: newSession_('teacher') };
}
// 교사 아이디·비밀번호 바꾸기 (로그인한 교사만)
function tAccount_(b) {
  var id = String(b.id || '').trim(), pw = String(b.password || '');
  if (id.length < 3) fail_(400, '아이디는 3자 이상으로 정해 주세요.');
  if (pw && pw.length < 6) fail_(400, '비밀번호는 6자 이상으로 정해 주세요.');
  var P = PropertiesService.getScriptProperties();
  P.setProperty('TEACHER_ID', id);
  if (pw) { P.setProperty('TEACHER_PW_HASH', hash_('teacher:' + pw)); P.deleteProperty('TEACHER_PASSWORD'); }
  return { ok: true, id: id };
}
/** 교사 비밀번호를 잊었을 때: 편집기에서 이 함수를 골라 ▷실행 → 바로 웹페이지에서 교사로 로그인하면 그 아이디·비밀번호가 새 교사 계정이 돼요. */
function resetTeacher() {
  var P = PropertiesService.getScriptProperties();
  P.deleteProperty('TEACHER_ID'); P.deleteProperty('TEACHER_PW_HASH'); P.deleteProperty('TEACHER_PASSWORD');
  Logger.log('교사 계정을 초기화했어요. 지금 바로 웹페이지에서 교사로 로그인해 새 아이디·비밀번호를 정하세요.');
}
function me_(S) {
  if (!S) return { role: null };
  if (S.role === 'teacher') return { role: 'teacher' };
  var g = rows_('groups').filter(function (x) { return Number(x.id) === S.group_id; })[0];
  if (!g) return { role: null };
  var c = rows_('classes').filter(function (x) { return x.id === g.class_id; })[0] || {};
  return { role: 'student', group: { id: Number(g.id), nickname: g.nickname, className: c.name, code: c.code } };
}

/* ================= 실험 계획 ================= */
function defaultPlan_() {
  // 빈 설계서. 자세한 기본값(준비물·통제변인·과정)은 학생 화면이 채워 넣음
  return {
    question: '', variable: '물의 양', unit: 'mL', seedsPerDish: 10,
    conditions: [
      { id: 'c1', name: '적게', value: '', water: null, isBase: false, note: '' },
      { id: 'c2', name: '보통', value: '', water: null, isBase: true, note: '' },
      { id: 'c3', name: '많이', value: '', water: null, isBase: false, note: '' }
    ],
    waterRule: { base: null, extra: null, weekendExtra: null, note: '' },
    controls: '', exclude: '곰팡이가 핀 접시, 바닥지가 완전히 마른 접시', dep: ['germ', 'root'], fresh: true
  };
}
function getPlan_(gid) {
  var p = rows_('plans').filter(function (r) { return Number(r.group_id) === gid; })[0];
  var d = p ? parse_(p.data, defaultPlan_()) : defaultPlan_();
  d.locked_at = p ? p.locked_at : null;
  return d;
}
// 설계서는 항목이 많아 JSON 그대로 저장(길이·깊이만 제한). 조건(conditions)만 형식을 맞춤
function clean_(v, depth) {
  if (v == null) return null;
  if (typeof v === 'string') return v.slice(0, 2000);
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v === 'boolean') return v;
  if (depth > 4) return null;
  if (Array.isArray(v)) return v.slice(0, 40).map(function (x) { return clean_(x, depth + 1); });
  if (typeof v === 'object') { var o = {}, n = 0; for (var k in v) { if (++n > 60) break; if (/^[A-Za-z_0-9]{1,30}$/.test(k)) o[k] = clean_(v[k], depth + 1); } return o; }
  return null;
}
function normPlan_(b) {
  var d = clean_(b, 0) || {};
  delete d.locked_at; delete d.updated_at;
  d.question = String(d.question || '').slice(0, 500);
  d.variable = String(d.variable || '').slice(0, 40);
  d.unit = String(d.unit || '').slice(0, 10);
  d.seedsPerDish = Math.max(1, Math.min(200, Number(d.seedsPerDish) || 10));
  d.conditions = (d.conditions || []).slice(0, 6).map(function (c, i) {
    c = c || {};
    return { id: String(c.id || ('c' + (i + 1))).slice(0, 12), name: String(c.name || '').slice(0, 30), value: String(c.value == null ? '' : c.value).slice(0, 40),
      water: num_(c.water), isBase: !!c.isBase, note: String(c.note || '').slice(0, 200) };
  });
  var wr = d.waterRule || {};
  d.waterRule = { base: num_(wr.base), extra: num_(wr.extra), weekendExtra: num_(wr.weekendExtra), note: String(wr.note || '').slice(0, 300) };
  d.exclude = String(d.exclude || '').slice(0, 500);
  d.controls = String(d.controls || '').slice(0, 1000);
  if (JSON.stringify(d).length > 45000) fail_(400, '설계서 내용이 너무 길어요. 조금 줄여 주세요.');
  return d;
}
function savePlan_(gid, b) {
  return withLock_(function () {
    if (getPlan_(gid).locked_at) fail_(409, '설계서를 제출해서 고칠 수 없어요. 선생님께 말씀드려 주세요.');
    var data = normPlan_(b);
    var p = rows_('plans').filter(function (r) { return Number(r.group_id) === gid; })[0];
    var row = { group_id: gid, data: JSON.stringify(data), locked_at: null, updated_at: now_() };
    if (p) update_('plans', p._row, row); else insert_('plans', row);
    data.locked_at = null; data.updated_at = row.updated_at;
    return data;
  });
}
function lockPlan_(gid) {
  return withLock_(function () {
    var p = getPlan_(gid);
    if (p.locked_at) return p;
    var miss = [], h = p.hypothesis || {};
    if (!String(p.question || '').trim()) miss.push('탐구 질문');
    if (!String(h.ifPart || '').trim() || !String(h.thenPart || '').trim()) miss.push('가설');
    if (p.conditions.length < 2 || p.conditions.some(function (c) { return !c.name; })) miss.push('조건 2개 이상(이름까지)');
    if (p.conditions.filter(function (c) { return c.isBase; }).length !== 1) miss.push('기준 조건 1개');
    if (!(p.dep || []).length) miss.push('종속변인');
    if (!String(p.exclude || '').trim()) miss.push('분석에서 뺄 기준');
    if (miss.length) fail_(400, '제출 전에 채워 주세요: ' + miss.join(', '));
    var t = now_(), ex = rows_('plans').filter(function (r) { return Number(r.group_id) === gid; })[0];
    delete p.locked_at; delete p.updated_at;
    var row = { group_id: gid, data: JSON.stringify(p), locked_at: t, updated_at: t };
    if (ex) update_('plans', ex._row, row); else insert_('plans', row);
    p.locked_at = t;
    return p;
  });
}

/* ================= 기록 ================= */
function rec_(r) {
  return { id: Number(r.id), group_id: Number(r.group_id), date: r.date, cond_id: r.cond_id, cond_name: r.cond_name, is_base: r.is_base === '1',
    water_ml: num_(r.water_ml), seeds: num_(r.seeds), germinated: num_(r.germinated), lengths: parse_(r.lengths, []), stems: parse_(r.stems, []),
    extra: parse_(r.extra, {}), memo: r.memo || '', excluded: r.excluded === '1', updated_at: r.updated_at };
}
function myRecords_(gid) { return rows_('records').filter(function (r) { return Number(r.group_id) === gid; }).map(rec_).sort(byDateCond_); }
function byDateCond_(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.cond_id < b.cond_id ? -1 : a.cond_id > b.cond_id ? 1 : 0); }
function lens_(a) { // 0.1cm 단위
  return (a || []).map(Number).filter(function (v) { return isFinite(v) && v >= 0 && v < 1000; }).map(function (v) { return Math.round(v * 10) / 10; }).slice(0, 200);
}
// 관찰 추가 항목: 관찰 시각, 온도, 습도, 바닥지 상태, 떡잎 벌어진 수, 뿌리털 보인 수, 곰팡이, 냄새, 색, 추가로 준 물
var EXTRA_KEYS = { time: 'str', temp: 'num', hum: 'num', paper: 'str', cot: 'num', hair: 'num', mold: 'str', smell: 'str', color: 'str', added: 'num' };
function extra_(e) {
  var o = {}; e = e || {};
  for (var k in EXTRA_KEYS) { if (e[k] == null || e[k] === '') continue; o[k] = EXTRA_KEYS[k] === 'num' ? num_(e[k]) : String(e[k]).slice(0, 40); }
  return o;
}
function recRow_(gid, p, b) {
  if (!isDate_(b.date)) fail_(400, '날짜를 골라 주세요.');
  var cond = p.conditions.filter(function (c) { return c.id === b.cond_id; })[0];
  if (!cond && b.cond_id && /^[A-Za-z0-9_]{1,12}$/.test(String(b.cond_id))) cond = { id: String(b.cond_id), name: String(b.cond_name || '').slice(0, 30) };
  if (!cond) fail_(400, '조건을 골라 주세요.');
  var ex = rows_('records').filter(function (r) { return Number(r.group_id) === gid && r.date === b.date && r.cond_id === cond.id; })[0];
  var row = { id: ex ? ex.id : nextId_('records'), group_id: gid, date: b.date, cond_id: cond.id, cond_name: cond.name, is_base: cond.isBase ? 1 : 0,
    water_ml: num_(b.water_ml), seeds: num_(b.seeds), germinated: num_(b.germinated), lengths: JSON.stringify(lens_(b.lengths)),
    memo: String(b.memo || '').slice(0, 1000), excluded: b.excluded ? 1 : 0, updated_at: now_(),
    stems: JSON.stringify(lens_(b.stems)), extra: JSON.stringify(extra_(b.extra)) };
  if (ex) update_('records', ex._row, row); else insert_('records', row);
  return rec_(toStr_(row));
}
function saveRecord_(gid, b) {
  var p = getPlan_(gid);
  if (!p.locked_at) fail_(409, '탐구 설계서를 먼저 제출해 주세요.');
  return withLock_(function () { return recRow_(gid, p, b); });
}
function saveRecords_(gid, b) {
  var p = getPlan_(gid);
  if (!p.locked_at) fail_(409, '탐구 설계서를 먼저 제출해 주세요.');
  var items = (b.items || []).slice(0, 6);
  return withLock_(function () { return items.map(function (it) { return recRow_(gid, p, it); }); });
}
function toStr_(o) { var r = {}; for (var k in o) r[k] = o[k] == null ? null : String(o[k]); return r; }

/* ================= 사진 ================= */
function folder_() {
  var id = prop_('PHOTO_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  var f = DriveApp.createFolder('싹틔움 사진');
  PropertiesService.getScriptProperties().setProperty('PHOTO_FOLDER_ID', f.getId());
  return f;
}
function photo_(r) {
  return { id: Number(r.id), group_id: Number(r.group_id), date: r.date, cond_id: r.cond_id, cond_name: r.cond_name, url: r.url, caption: r.caption || '', created_at: r.created_at };
}
function byPhoto_(a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id; }
function savePhoto_(gid, b) {
  var data = String(b.data || '');
  var mm = data.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!mm) fail_(400, '사진(jpg, png)을 골라 주세요.');
  if (mm[2].length > 7 * 1024 * 1024) fail_(400, '사진이 너무 커요.');
  var p = getPlan_(gid);
  var cond = p.conditions.filter(function (c) { return c.id === b.cond_id; })[0];
  if (!cond && b.cond_id && /^[A-Za-z0-9_]{1,12}$/.test(String(b.cond_id))) cond = { id: String(b.cond_id), name: String(b.cond_name || '').slice(0, 30) };
  var date = isDate_(b.date) ? b.date : now_().slice(0, 10);
  var blob = Utilities.newBlob(Utilities.base64Decode(mm[2]), mm[1], 'g' + gid + '_' + date + '_' + (cond ? cond.id : 'x') + '_' + Date.now() + '.jpg');
  var file = folder_().createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  var url = 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1600';
  return withLock_(function () {
    var row = { id: nextId_('photos'), group_id: gid, date: date, cond_id: cond ? cond.id : '', cond_name: cond ? cond.name : '',
      file_id: file.getId(), url: url, caption: String(b.caption || '').slice(0, 200), created_at: now_() };
    insert_('photos', row);
    return photo_(toStr_(row));
  });
}
function deletePhotos_(pred) {
  return withLock_(function () {
    removeWhere_('photos', pred).forEach(function (r) { try { DriveApp.getFileById(r.file_id).setTrashed(true); } catch (e) {} });
    return { ok: true };
  });
}

/* ================= 보고서 ================= */
function getReport_(gid) {
  var r = rows_('reports').filter(function (x) { return Number(x.group_id) === gid; })[0];
  return { data: r ? parse_(repJoin_(r), {}) : {}, submitted_at: r ? r.submitted_at : null, updated_at: r ? r.updated_at : null };
}
function saveReport_(gid, b) {
  return withLock_(function () {
    var r = rows_('reports').filter(function (x) { return Number(x.group_id) === gid; })[0];
    if (r && r.submitted_at) fail_(409, '제출한 보고서는 고칠 수 없어요. 선생님께 말씀드려 주세요.');
    var data = {}, src = b.data || {};
    if (!b.patch) fail_(409, '화면이 예전 버전이에요. 창을 닫았다가 다시 열거나 새로고침(Ctrl+Shift+R)해 주세요. 그래야 모둠원 기록이 지워지지 않아요.');
    if (b.patch && typeof b.patch === 'object') {
      // 바뀐 칸만 받아서 기존 내용과 합쳐요 (여러 기기에서 동시에 써도 서로 지우지 않게)
      if (r) { try { data = JSON.parse(repJoin_(r) || '{}') || {}; } catch (e) { data = {}; } }
      src = b.patch;
      for (var pk in src) if (/^[a-z_0-9]{1,30}$/.test(pk)) { if (src[pk] === null) delete data[pk]; else { var sv = String(src[pk]); if (sv.length > 60000) fail_(413, repLabel_(pk) + ' 내용이 너무 길어요. 긴 글(특히 붙여 넣은 글)을 조금 줄여 주세요.'); data[pk] = sv; } }
    } else
    for (var k in src) if (/^[a-z_0-9]{1,30}$/.test(k)) data[k] = String(src[k]).slice(0, 20000);
    var js = JSON.stringify(data);
    if (js.length > 265000) fail_(413, '모둠 기록 전체가 너무 길어요. 긴 글(특히 붙여 넣은 글)을 조금 줄여 주세요.');
    var row = { group_id: gid, submitted_at: null, updated_at: now_() };
    ['data', 'data2', 'data3', 'data4', 'data5', 'data6'].forEach(function (c, i) { row[c] = js.slice(i * 45000, (i + 1) * 45000); });
    if (r) update_('reports', r._row, row); else insert_('reports', row);
    return { ok: true, updated_at: row.updated_at };
  });
}
function repJoin_(r) { return ['data', 'data2', 'data3', 'data4', 'data5', 'data6'].map(function (c) { return String(r[c] || ''); }).join(''); }
function repLabel_(k) { return /^d_/.test(k) ? '관찰 일지' : /^gm_/.test(k) ? '화분 기록' : /^rf_/.test(k) ? '생각하고 느낀 점' : ({ an: '탐구 데이터 분석·통계', design: '탐구 설계', team: '팀 구성', grow: '화분 옮기기', ai: 'AI 활용' })[k] || '이 칸'; }
function submitReport_(gid) {
  return withLock_(function () {
    var r = rows_('reports').filter(function (x) { return Number(x.group_id) === gid; })[0], t = now_();
    if (r) { r.submitted_at = t; update_('reports', r._row, r); } else insert_('reports', { group_id: gid, data: '{}', submitted_at: t, updated_at: t });
    return { ok: true };
  });
}

/* ================= 교사 ================= */
function groupsWithClass_() {
  var cls = {}; rows_('classes').forEach(function (c) { cls[c.id] = c; });
  return rows_('groups').map(function (g) {
    var c = cls[g.class_id] || {};
    return { id: Number(g.id), nickname: g.nickname, sort: Number(g.sort) || 0, class_id: Number(g.class_id), code: c.code, className: c.name };
  }).sort(function (a, b) { return a.class_id - b.class_id || a.sort - b.sort || a.id - b.id; });
}
function overview_() {
  var recs = rows_('records'), phs = rows_('photos'), reps = rows_('reports'), pins = {};
  rows_('groups').forEach(function (r) { pins[r.id] = r.pin || null; }); // 교사 화면 전용: 쪽지 다시 인쇄용
  var groups = groupsWithClass_().map(function (g) {
    g.pin = pins[g.id] || null;
    var mine = recs.filter(function (r) { return Number(r.group_id) === g.id; });
    var last = mine.reduce(function (m, r) { return !m || r.date > m ? r.date : m; }, null);
    var rep = reps.filter(function (r) { return Number(r.group_id) === g.id; })[0];
    g.plan = getPlan_(g.id); g.records = mine.length; g.lastDate = last;
    g.photos = phs.filter(function (r) { return Number(r.group_id) === g.id; }).length;
    g.report = rep ? { submitted_at: rep.submitted_at, updated_at: rep.updated_at } : null;
    return g;
  });
  var ds = {}; recs.concat(phs).forEach(function (r) { ds[r.date] = 1; });
  return { classes: rows_('classes').map(function (c) { return { id: Number(c.id), code: c.code, name: c.name }; }), groups: groups, dates: Object.keys(ds).sort() };
}
function filt_(q) {
  var dates = String(q.dates || '').split(',').filter(isDate_), groups = String(q.groups || '').split(',').map(Number).filter(Boolean);
  return function (r) {
    return (!dates.length || dates.indexOf(r.date) >= 0) && (!groups.length || groups.indexOf(Number(r.group_id)) >= 0) && (q.base !== '1' || r.is_base === '1');
  };
}
function nickMap_() { var m = {}; groupsWithClass_().forEach(function (g, i) { m[g.id] = { nickname: g.nickname, order: i }; }); return m; }
function tRecords_(q) {
  var nm = nickMap_(), f = filt_(q);
  return rows_('records').filter(f).map(function (r) { var o = rec_(r); o.nickname = (nm[o.group_id] || {}).nickname; o._o = (nm[o.group_id] || {}).order; return o; })
    .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a._o - b._o) || (a.cond_id < b.cond_id ? -1 : 1); });
}
function tPhotos_(q) {
  var nm = nickMap_(), f = filt_({ dates: q.dates, groups: q.groups });
  return rows_('photos').filter(f).map(function (r) { var o = photo_(r); o.nickname = (nm[o.group_id] || {}).nickname; o._o = (nm[o.group_id] || {}).order; return o; })
    .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a._o - b._o) || (a.id - b.id); });
}
function tReports_() {
  return groupsWithClass_().map(function (g) {
    var r = getReport_(g.id); g.plan = getPlan_(g.id); g.data = r.data; g.submitted_at = r.submitted_at; g.updated_at = r.updated_at; return g;
  });
}
function createClass_(b) {
  var code = String(b.code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''), name = String(b.name || '').trim().slice(0, 40);
  if (code.length < 4 || !name) fail_(400, '학급 코드(영문·숫자 4자 이상)와 이름을 적어 주세요.');
  return withLock_(function () {
    if (rows_('classes').some(function (c) { return c.code === code; })) fail_(409, '이미 있는 학급 코드예요.');
    insert_('classes', { id: nextId_('classes'), code: code, name: name, created_at: now_() });
    return { ok: true };
  });
}
function createGroups_(classId, b) {
  return withLock_(function () {
    var cls = rows_('classes').filter(function (c) { return Number(c.id) === classId; })[0];
    if (!cls) fail_(404, '학급이 없어요.');
    var names = (b.nicknames || []).map(function (s) { return String(s).trim().slice(0, 20); }).filter(Boolean).slice(0, 40);
    var made = [], sort = 0;
    rows_('groups').forEach(function (g) { if (Number(g.class_id) === classId) sort = Math.max(sort, Number(g.sort) || 0); });
    names.forEach(function (n) {
      if (rows_('groups').some(function (g) { return Number(g.class_id) === classId && g.nickname === n; })) { made.push({ nickname: n, error: '같은 별명이 있어요' }); return; }
      var id = nextId_('groups'), pin = pin_();
      insert_('groups', { id: id, class_id: classId, nickname: n, pin_hash: hash_(id + ':' + pin), sort: ++sort, pin: pin });
      made.push({ nickname: n, pin: pin });
    });
    return { code: cls.code, made: made };
  });
}
function resetPin_(gid) {
  return withLock_(function () {
    var g = rows_('groups').filter(function (x) { return Number(x.id) === gid; })[0];
    if (!g) fail_(404, '모둠이 없어요.');
    var cls = rows_('classes').filter(function (c) { return c.id === g.class_id; })[0] || {};
    var pin = pin_(); g.pin_hash = hash_(g.id + ':' + pin); g.pin = pin; update_('groups', g._row, g);
    var cache = CacheService.getScriptCache();
    removeWhere_('sessions', function (s) { return s.role === 'student' && Number(s.group_id) === gid; }).forEach(function (s) { cache.remove('s:' + s.token); });
    return { code: cls.code, nickname: g.nickname, pin: pin };
  });
}
function deleteGroupData_(gids) {
  var has = function (r) { return gids.indexOf(Number(r.group_id)) >= 0; };
  removeWhere_('photos', has).forEach(function (r) { try { DriveApp.getFileById(r.file_id).setTrashed(true); } catch (e) {} });
  ['records', 'plans', 'reports', 'ai_log'].forEach(function (t) { removeWhere_(t, has); });
  var cache = CacheService.getScriptCache();
  removeWhere_('sessions', function (s) { return s.role === 'student' && has(s); }).forEach(function (s) { cache.remove('s:' + s.token); });
}
function deleteGroup_(gid) {
  return withLock_(function () { deleteGroupData_([gid]); removeWhere_('groups', function (g) { return Number(g.id) === gid; }); return { ok: true }; });
}
function deleteClass_(cid) {
  return withLock_(function () {
    var gids = rows_('groups').filter(function (g) { return Number(g.class_id) === cid; }).map(function (g) { return Number(g.id); });
    deleteGroupData_(gids);
    removeWhere_('groups', function (g) { return Number(g.class_id) === cid; });
    removeWhere_('classes', function (c) { return Number(c.id) === cid; });
    return { ok: true };
  });
}


/* ================= AI (Gemini) ================= */
// AI는 개인 계정의 '중계 서버'(relay.gs)를 거쳐 Gemini로 가요. 학교 계정은 외부 연결이 막혀 있을 수 있어서예요.
// 스크립트 속성: RELAY_URL, RELAY_SECRET (교사 화면에서 넣음), AI_KEY_SET, GEMINI_MODEL, AI_DAILY_LIMIT
var AI_KINDS = {
  tutor:    { json: false, max: 700 },
  design:   { json: true,  max: 1800 },
  photo:    { json: true,  max: 900 },
  journal:  { json: false, max: 700 },
  analysis: { json: true,  max: 1800 },
  feedback: { json: true,  max: 2000 },
  explain:  { json: false, max: 700 }
};
var AI_COMMON = '너는 경기도 율정중학교 「싹·틔·움」 무씨 발아 탐구에서 중학생 모둠을 돕는 과학 탐구 도우미 "싹싹이"야. ' +
  '항상 한국어 존댓말(~해요체)로, 중학생이 이해할 쉬운 말로 짧게 써. 학생 대신 답이나 문장을 완성해 주지 말고, 학생이 스스로 판단하도록 근거와 질문을 줘. ' +
  '주어진 자료에 없는 수치나 사실을 지어내지 마. 확실하지 않으면 "확인이 필요해요"라고 말해. 개인정보(실명, 학교, 연락처)는 묻지도 쓰지도 마. ' +
  '탐구와 상관없는 요청, 위험하거나 부적절한 요청은 정중히 거절하고 탐구로 돌아오게 해.';
var AI_SYS = {
  tutor: '역할: 문답 튜터. 학생 모둠이 무씨 발아 실험의 탐구 질문과 가설을 다듬도록 소크라테스식으로 질문해. ' +
    '한 번에 2~4문장, 질문은 1~2개만. 정답 문장을 대신 써 주지 마. 점검할 관점: ①바꾸는 것(조작변인)이 하나인가 ②결과로 무엇을 어떻게 잴 것인가(종속변인, 단위) ' +
    '③같게 할 것(통제변인) ④1~2주 안에 교실에서 할 수 있는가 ⑤가설에 근거가 있는가. 학생 생각이 좋으면 구체적으로 칭찬하고 다음 단계로 이끌어.',
  design: '역할: 탐구 설계서 점검. 아래 설계서를 7가지 기준으로 평가해 JSON만 출력해. 기준: 탐구 질문, 가설과 근거, 조작변인과 조건, 종속변인과 측정 방법, 통제변인, 반복과 표본 수, 안전과 제외 기준. ' +
    '형식: {"items":[{"criterion":"기준 이름","level":"잘함|보완|부족","comment":"설계서 내용을 근거로 1~2문장","question":"스스로 고쳐 보게 하는 질문 1개"}],"strengths":["잘한 점 2개"],"priority":"가장 먼저 고칠 것 1문장"}. ' +
    '대신 고쳐 쓴 문장을 주지 마.',
  photo: '역할: 사진 판독 보조. 무씨 발아 실험 접시 사진을 보고 JSON만 출력해. ' +
    '형식: {"seeds_visible":숫자 또는 null,"germinated_estimate":숫자 또는 null,"features":["뿌리, 뿌리털, 떡잎, 곰팡이, 바닥지 상태 등 사진에서 보이는 특징 2~4개"],"cautions":["사진만으로 판단하기 어려운 점 1~2개"],"confidence":"높음|보통|낮음","tip":"다음 사진을 더 잘 찍는 방법 1문장"}. ' +
    '싹 튼 기준은 뿌리가 껍질 밖으로 보이게 나온 것. 셀 수 없으면 null. 학생 기록이 주어져도 사진에 보이는 것만으로 판단해.',
  journal: '역할: 관찰 일지 피드백. 학생 관찰 일지를 읽고 ①잘 쓴 점 1가지 ②객관적 관찰(본 것)과 해석(생각)을 구분하도록 돕는 조언 ③수치·단위·비교를 더할 곳 ④다음 관찰에서 볼 것 1가지를 짧은 글머리표 4줄로 써. 일지를 대신 고쳐 쓰지 마.',
  analysis: '역할: 데이터 분석 도우미. 아래 무씨 발아 실험 요약 통계를 보고 JSON만 출력해. ' +
    '형식: {"claims":[{"claim":"데이터에서 읽을 수 있는 주장 1문장","evidence":"근거가 된 수치(주어진 값만)","caution":"이 주장을 받아들이기 전에 확인할 점"}] (3~4개),"patterns":["눈에 띄는 경향 1~2개"],"next_checks":["학생이 직접 확인해 볼 것 2개"]}. ' +
    '주어진 수치만 쓰고, p값과 효과크기를 함께 해석하며, 인과관계를 단정하지 마.',
  feedback: '역할: 결과 보고서 피드백. 루브릭 5개 기준(질문·가설·결론의 일관성, 데이터 근거, 통계 해석, 과학적 설명, 한계와 개선)으로 평가해 JSON만 출력해. ' +
    '형식: {"criteria":[{"name":"기준","level":1~4 숫자,"good":"잘한 점 1문장(보고서 표현 인용 가능)","improve":"보완할 점 1문장","question":"스스로 고치게 하는 질문"}],"overall":"전체 평 2문장"}. 4=매우 잘함, 1=많이 보완. 대신 고쳐 쓰지 마.',
  explain: '역할: 개념 설명. 학생이 묻는 과학 개념이나 통계 용어를 무씨 실험 예로 3~5문장 안에 설명하고, 이해했는지 확인하는 질문 1개로 끝내.'
};
function aiLogOut_(r) { return { id: Number(r.id), kind: r.kind, q: r.input, a: r.output, ok: r.ok === '1', created_at: r.created_at, ref: r.ref || '' }; }
function aiMyLog_(gid) {
  return rows_('ai_log').filter(function (r) { return Number(r.group_id) === gid; }).map(aiLogOut_).sort(function (a, b) { return b.id - a.id; }).slice(0, 120);
}
function aiStatus_() {
  return { on: !!(prop_('RELAY_URL') && prop_('RELAY_SECRET') && prop_('AI_KEY_SET') === '1'), model: prop_('GEMINI_MODEL') || 'gemini-2.5-flash', limit: Number(prop_('AI_DAILY_LIMIT')) || 60 };
}
function hex_(bytes) { return bytes.map(function (b) { return ((b + 256) % 256).toString(16).replace(/^(.)$/, '0$1'); }).join(''); }
function sha_(s) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)); }
function hmac_(s) { return hex_(Utilities.computeHmacSha256Signature(String(s), prop_('RELAY_SECRET'), Utilities.Charset.UTF_8)); }
// 중계 서버로 보낼 요청에 서명
function relayPack_(meta, req) {
  var m = JSON.stringify(meta), r = JSON.stringify(req);
  return { url: prop_('RELAY_URL'), payload: { op: 'ai', meta: m, req: r, sig: hmac_(m + '.' + sha_(r)) } };
}
function aiReq_(kind, contents) {
  var K = AI_KINDS[kind];
  return { model: aiStatus_().model, sys: AI_COMMON + '\n\n' + AI_SYS[kind], contents: contents, json: K.json, max: K.max };
}
// 학생 AI 요청: 서버가 프롬프트를 만들고 서명 → 브라우저가 중계 서버로 보냄 → 답을 /api/ai/save 로 기록
function ai_(gid, b) {
  var kind = String(b.kind || '');
  if (!AI_KINDS[kind]) fail_(400, '없는 AI 기능이에요.');
  var st = aiStatus_();
  if (!st.on) return { fallback: true, reason: 'nokey' };
  var today = now_().slice(0, 10);
  var used = rows_('ai_log').filter(function (r) { return Number(r.group_id) === gid && String(r.created_at).slice(0, 10) === today; }).length;
  if (used >= st.limit) fail_(429, '오늘 AI 사용 횟수(' + st.limit + '번)를 다 썼어요. 내일 다시 쓰거나 선생님께 말씀드려요.');
  var ctx = String(b.context || '').slice(0, 12000), q = String(b.q || '').slice(0, 1500), contents = [];
  if (kind === 'tutor') {
    (b.history || []).slice(-12).forEach(function (h) { contents.push({ role: h.role === 'model' ? 'model' : 'user', parts: [{ text: String(h.text || '').slice(0, 1500) }] }); });
    contents.push({ role: 'user', parts: [{ text: (contents.length ? '' : '[우리 모둠 설계서 요약]\n' + ctx + '\n\n') + q }] });
  } else if (kind === 'photo') {
    var ph = rows_('photos').filter(function (r) { return r.id === String(b.photoId) && Number(r.group_id) === gid; })[0];
    if (!ph) fail_(404, '사진을 찾을 수 없어요.');
    var blob = DriveApp.getFileById(ph.file_id).getBlob();
    contents.push({ role: 'user', parts: [{ inlineData: { mimeType: blob.getContentType() || 'image/jpeg', data: Utilities.base64Encode(blob.getBytes()) } }, { text: ctx || '이 접시를 판독해 주세요.' }] });
    q = '사진 #' + ph.id + ' (' + ph.date + ' ' + ph.cond_name + ')';
  } else {
    contents.push({ role: 'user', parts: [{ text: ctx + (q ? '\n\n[학생 질문] ' + q : '') }] });
  }
  var meta = { g: gid, k: kind, exp: Date.now() + 5 * 60 * 1000, n: Utilities.getUuid() };
  var save = { meta: JSON.stringify(meta), q: (q || ctx).slice(0, 3000), ref: String(b.ref || '').slice(0, 60) };
  save.sig = hmac_('save.' + save.meta + '.' + sha_(save.q));
  return { relay: relayPack_(meta, aiReq_(kind, contents)), save: save };
}
// 중계 서버의 답을 기록
function aiSave_(gid, b) {
  var meta = parse_(b.meta, {});
  if (hmac_('save.' + b.meta + '.' + sha_(b.q)) !== b.sig || Number(meta.g) !== gid) fail_(403, '확인할 수 없는 요청이에요.');
  if (Number(meta.exp) + 10 * 60 * 1000 < Date.now()) fail_(400, '시간이 지난 요청이에요. 다시 해 보세요.');
  var C = CacheService.getScriptCache(); if (C.get('n_' + meta.n)) fail_(409, '이미 기록된 요청이에요.'); C.put('n_' + meta.n, '1', 21600);
  var kind = meta.k, K = AI_KINDS[kind] || {}, text = String(b.text || ''), json = null;
  if (K.json && text) { try { json = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch (e) { json = null; } }
  var row = withLock_(function () {
    var r = { id: nextId_('ai_log'), group_id: gid, kind: kind, input: String(b.q || ''), output: text.slice(0, 8000), model: String(b.model || '').slice(0, 60), ok: text ? '1' : '0', created_at: now_(), ref: String(b.ref || '').slice(0, 60) };
    insert_('ai_log', r); return r;
  });
  var st = aiStatus_(), today = now_().slice(0, 10);
  var used = rows_('ai_log').filter(function (r) { return Number(r.group_id) === gid && String(r.created_at).slice(0, 10) === today; }).length;
  if (!text) fail_(502, 'AI가 답하지 못했어요. 잠시 뒤 다시 해 보세요.' + (b.err ? ' (' + String(b.err).slice(0, 120) + ')' : ''));
  return { text: text, json: json, model: b.model, log: aiLogOut_(toStr_(row)), used: used, limit: st.limit };
}
function tAi_() {
  var st = aiStatus_(), nm = nickMap_(), today = now_().slice(0, 10), use = {}, url = prop_('RELAY_URL');
  var logs = rows_('ai_log');
  logs.forEach(function (r) { var u = use[r.group_id] || (use[r.group_id] = { total: 0, today: 0, kinds: {} }); u.total++; if (String(r.created_at).slice(0, 10) === today) u.today++; u.kinds[r.kind] = (u.kinds[r.kind] || 0) + 1; });
  return { status: st, relayUrl: url, hasSecret: !!prop_('RELAY_SECRET'), keySet: prop_('AI_KEY_SET') === '1',
    usage: Object.keys(use).map(function (g) { return { group_id: Number(g), nickname: (nm[g] || {}).nickname || '(지운 모둠)', total: use[g].total, today: use[g].today, kinds: use[g].kinds }; }),
    logs: logs.map(function (r) { var o = aiLogOut_(r); o.group_id = Number(r.group_id); o.nickname = (nm[r.group_id] || {}).nickname || ''; o.model = r.model; return o; }).sort(function (a, b) { return b.id - a.id; }).slice(0, 300) };
}
function tAiSet_(b) {
  var P = PropertiesService.getScriptProperties();
  P.deleteProperty('GEMINI_API_KEY'); // 키는 중계 서버에만 둬요
  if (b.relayUrl != null) { var u = String(b.relayUrl).trim(); if (u && !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_\-]+\/exec$/.test(u)) fail_(400, '중계 서버 주소는 https://script.google.com/macros/s/…/exec 형태여야 해요.'); if (u) P.setProperty('RELAY_URL', u); else P.deleteProperty('RELAY_URL'); }
  if (b.relaySecret) { var s = String(b.relaySecret).trim(); if (!/^[A-Za-z0-9]{24,128}$/.test(s)) fail_(400, '중계 비밀값 형식이 맞지 않아요. 중계 서버의 setup 실행 기록에 나온 값을 그대로 붙여 넣어 주세요.'); P.setProperty('RELAY_SECRET', s); P.deleteProperty('AI_KEY_SET'); }
  if (b.keySet != null) { if (b.keySet) P.setProperty('AI_KEY_SET', '1'); else P.deleteProperty('AI_KEY_SET'); }
  if (b.model) { var md = String(b.model).trim(); if (!/^[a-z0-9.\-]{3,60}$/.test(md)) fail_(400, '모델 이름이 맞지 않아요.'); P.setProperty('GEMINI_MODEL', md); }
  if (b.limit != null && b.limit !== '') P.setProperty('AI_DAILY_LIMIT', String(Math.max(1, Math.min(500, Number(b.limit) || 60))));
  return tAi_();
}
// 교사 화면이 중계 서버에 키를 저장하거나 연결 시험할 때 쓰는 서명
function tAiSign_(b) {
  if (!prop_('RELAY_URL') || !prop_('RELAY_SECRET')) fail_(400, '중계 서버 주소와 비밀값을 먼저 저장해 주세요.');
  if (b.op === 'config') {
    var meta = JSON.stringify({ op: 'config', exp: Date.now() + 5 * 60 * 1000, keyHash: String(b.keyHash || ''), clear: !!b.clear });
    return { url: prop_('RELAY_URL'), payload: { op: 'config', meta: meta, sig: hmac_(meta) } };
  }
  return relayPack_({ g: 0, k: 'test', exp: Date.now() + 5 * 60 * 1000, n: Utilities.getUuid() },
    { model: aiStatus_().model, sys: AI_COMMON, contents: [{ role: 'user', parts: [{ text: '연결 확인: "연결됐어요"라고만 답해요.' }] }], json: false, max: 50 });
}

/** 처음 한 번 실행: 시트 탭을 만들고 권한(드라이브·시트)을 허용합니다. */
function setup() {
  Object.keys(TABLES).forEach(sheet_);
  folder_();
  Logger.log('준비 완료! 이제 배포 → 새 배포 → 웹 앱 으로 배포하세요.');
}

/* ================= 참가 학생 명단 (교사 전용) ================= */
// 명단은 공개 저장소(GitHub)에 두지 않고 이 스크립트 속성에만 저장해요. 교사 로그인으로만 읽고 쓸 수 있어요.
function tRoster_() {
  var raw = prop_('ROSTER');
  try { return { rows: raw ? JSON.parse(raw) : [], updated_at: prop_('ROSTER_AT') || null }; } catch (e) { return { rows: [], updated_at: null }; }
}
function tRosterSet_(b) {
  var rows = (b && b.rows) || [];
  if (!Array.isArray(rows) || rows.length > 200) fail_(400, '명단 형식이 맞지 않아요.');
  var clean = rows.map(function (r) {
    var t = function (v, n) { return String(v == null ? '' : v).trim().slice(0, n); };
    return { grade: t(r.grade, 2), cls: t(r.cls, 3), num: t(r.num, 3), name: t(r.name, 20), stages: t(r.stages, 10), group: t(r.group, 30), memo: t(r.memo, 300) };
  }).filter(function (r) { return r.name; });
  var json = JSON.stringify(clean);
  if (json.length > 8500) fail_(413, '명단이 너무 길어요. 메모를 줄여 주세요.');
  var P = PropertiesService.getScriptProperties(), at = new Date().toISOString();
  P.setProperty('ROSTER', json); P.setProperty('ROSTER_AT', at);
  return { rows: clean, updated_at: at };
}
