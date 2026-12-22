/**
 * 싹·틔·움 탐구 — Google Apps Script 백엔드
 * 이 스크립트는 구글 시트에 붙여서(확장 프로그램 → Apps Script) 씁니다.
 * 데이터는 이 시트의 탭에, 사진은 구글 드라이브 폴더에 저장됩니다.
 *
 * 교사 계정: 배포 후 웹페이지에서 '교사'로 처음 로그인할 때 입력한 아이디·비밀번호가 교사 계정이 됩니다.
 *           (비밀번호는 해시로 스크립트 속성 TEACHER_PW_HASH 에 저장. 바꾸려면 그 속성을 지우고 다시 첫 로그인)
 * 스크립트 속성 PHOTO_FOLDER_ID: (선택) 사진 폴더 ID. 비우면 '싹틔움 사진' 폴더를 자동으로 만듭니다.
 */

var TABLES = {
  classes:  ['id', 'code', 'name', 'created_at'],
  groups:   ['id', 'class_id', 'nickname', 'pin_hash', 'sort'],
  plans:    ['group_id', 'data', 'locked_at', 'updated_at'],
  records:  ['id', 'group_id', 'date', 'cond_id', 'cond_name', 'is_base', 'water_ml', 'seeds', 'germinated', 'lengths', 'memo', 'excluded', 'updated_at'],
  photos:   ['id', 'group_id', 'date', 'cond_id', 'cond_name', 'file_id', 'url', 'caption', 'created_at'],
  reports:  ['group_id', 'data', 'submitted_at', 'updated_at'],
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
var _cache = {};
function sheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, TABLES[name].length).setValues([TABLES[name]]);
    sh.getRange(1, 1, sh.getMaxRows(), TABLES[name].length).setNumberFormat('@'); // 날짜가 자동 변환되지 않게 모두 텍스트
    sh.setFrozenRows(1);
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
  if (path === '/api/plan' && method === 'GET') return getPlan_(needS());
  if (path === '/api/plan' && method === 'PUT') return savePlan_(needS(), b);
  if (path === '/api/plan/lock') return lockPlan_(needS());
  if (path === '/api/records' && method === 'GET') { var g = needS(); return rows_('records').filter(function (r) { return Number(r.group_id) === g; }).map(rec_).sort(byDateCond_); }
  if (path === '/api/records' && method === 'PUT') return saveRecord_(needS(), b);
  if ((m = path.match(/^\/api\/records\/(\d+)$/)) && method === 'DELETE') { var g2 = needS(); withLock_(function () { removeWhere_('records', function (r) { return r.id === m[1] && Number(r.group_id) === g2; }); }); return { ok: true }; }
  if (path === '/api/photos' && method === 'GET') { var g3 = needS(); return rows_('photos').filter(function (r) { return Number(r.group_id) === g3; }).map(photo_).sort(byPhoto_); }
  if (path === '/api/photos' && method === 'POST') return savePhoto_(needS(), b);
  if ((m = path.match(/^\/api\/photos\/(\d+)$/)) && method === 'DELETE') return deletePhotos_(function (r) { return r.id === m[1] && Number(r.group_id) === needS(); });
  if (path === '/api/report' && method === 'GET') return getReport_(needS());
  if (path === '/api/report' && method === 'PUT') return saveReport_(needS(), b);
  if (path === '/api/report/submit') return submitReport_(needS());

  // ---- 교사 ----
  if (path.indexOf('/api/t/') === 0) needT();
  if (path === '/api/t/overview') return overview_();
  if (path === '/api/t/records') return tRecords_(q);
  if (path === '/api/t/photos') return tPhotos_(q);
  if (path === '/api/t/reports') return tReports_();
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
  if (tooMany_('s:' + code + ':' + nick)) fail_(429, '잠시 후 다시 시도해 주세요.');
  var cls = rows_('classes').filter(function (c) { return c.code === code; })[0];
  var g = cls && rows_('groups').filter(function (x) { return x.class_id === cls.id && x.nickname === nick; })[0];
  if (!g || g.pin_hash !== hash_(g.id + ':' + pin)) fail_(401, '학급 코드, 별명, PIN을 다시 확인해 주세요.');
  return { ok: true, token: newSession_('student', Number(g.id)) };
}
function loginTeacher_(b) {
  if (tooMany_('t')) fail_(429, '잠시 후 다시 시도해 주세요.');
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
  if (inId !== (id || 'teacher') || !okPw) fail_(401, '아이디나 비밀번호가 맞지 않아요.');
  return { ok: true, token: newSession_('teacher') };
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
  return {
    question: '', variable: '물의 양', unit: 'mL', seedsPerDish: 10,
    conditions: [
      { id: 'c1', name: '적게', water: null, isBase: false },
      { id: 'c2', name: '보통', water: null, isBase: true },
      { id: 'c3', name: '많이', water: null, isBase: false }
    ],
    waterRule: { base: null, extra: null, weekendExtra: null, note: '' },
    controls: '씨앗 종류, 접시 크기, 바닥지(여과지), 온도, 빛',
    exclude: '곰팡이가 핀 접시, 바닥지가 완전히 마른 접시'
  };
}
function getPlan_(gid) {
  var p = rows_('plans').filter(function (r) { return Number(r.group_id) === gid; })[0];
  var d = p ? parse_(p.data, defaultPlan_()) : defaultPlan_();
  d.locked_at = p ? p.locked_at : null;
  return d;
}
function savePlan_(gid, b) {
  return withLock_(function () {
    if (getPlan_(gid).locked_at) fail_(409, '계획이 잠겨 있어 고칠 수 없어요.');
    var wr = b.waterRule || {};
    var data = {
      question: String(b.question || '').slice(0, 500), variable: String(b.variable || '').slice(0, 40), unit: String(b.unit || '').slice(0, 10),
      seedsPerDish: Math.max(1, Math.min(200, Number(b.seedsPerDish) || 10)),
      conditions: (b.conditions || []).slice(0, 5).map(function (c, i) {
        return { id: String(c.id || ('c' + (i + 1))).slice(0, 12), name: String(c.name || '').slice(0, 30), water: num_(c.water), isBase: !!c.isBase }; }),
      waterRule: { base: num_(wr.base), extra: num_(wr.extra), weekendExtra: num_(wr.weekendExtra), note: String(wr.note || '').slice(0, 300) },
      controls: String(b.controls || '').slice(0, 300), exclude: String(b.exclude || '').slice(0, 300)
    };
    var p = rows_('plans').filter(function (r) { return Number(r.group_id) === gid; })[0];
    var row = { group_id: gid, data: JSON.stringify(data), locked_at: null, updated_at: now_() };
    if (p) update_('plans', p._row, row); else insert_('plans', row);
    data.locked_at = null;
    return data;
  });
}
function lockPlan_(gid) {
  return withLock_(function () {
    var p = getPlan_(gid);
    if (p.locked_at) return p;
    if (p.conditions.length < 2 || p.conditions.some(function (c) { return !c.name; })) fail_(400, '조건을 2개 이상, 이름까지 채워 주세요.');
    if (p.conditions.filter(function (c) { return c.isBase; }).length !== 1) fail_(400, '기준 조건(보통으로 물 주기)을 하나 골라 주세요.');
    if (!String(p.exclude || '').trim()) fail_(400, '제외 기준을 먼저 적어 주세요.');
    var t = now_(), ex = rows_('plans').filter(function (r) { return Number(r.group_id) === gid; })[0];
    delete p.locked_at;
    var row = { group_id: gid, data: JSON.stringify(p), locked_at: t, updated_at: t };
    if (ex) update_('plans', ex._row, row); else insert_('plans', row);
    p.locked_at = t;
    return p;
  });
}

/* ================= 기록 ================= */
function rec_(r) {
  return { id: Number(r.id), group_id: Number(r.group_id), date: r.date, cond_id: r.cond_id, cond_name: r.cond_name, is_base: r.is_base === '1',
    water_ml: num_(r.water_ml), seeds: num_(r.seeds), germinated: num_(r.germinated), lengths: parse_(r.lengths, []),
    memo: r.memo || '', excluded: r.excluded === '1', updated_at: r.updated_at };
}
function byDateCond_(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.cond_id < b.cond_id ? -1 : a.cond_id > b.cond_id ? 1 : 0); }
function saveRecord_(gid, b) {
  var p = getPlan_(gid);
  if (!p.locked_at) fail_(409, '실험 계획을 먼저 잠가 주세요.');
  if (!isDate_(b.date)) fail_(400, '날짜를 골라 주세요.');
  var cond = p.conditions.filter(function (c) { return c.id === b.cond_id; })[0];
  if (!cond) fail_(400, '조건을 골라 주세요.');
  var lengths = (b.lengths || []).map(Number).filter(function (v) { return isFinite(v) && v >= 0; })
    .map(function (v) { return Math.round(v * 10) / 10; }).slice(0, 200); // 0.1cm 단위
  return withLock_(function () {
    var ex = rows_('records').filter(function (r) { return Number(r.group_id) === gid && r.date === b.date && r.cond_id === cond.id; })[0];
    var row = { id: ex ? ex.id : nextId_('records'), group_id: gid, date: b.date, cond_id: cond.id, cond_name: cond.name, is_base: cond.isBase ? 1 : 0,
      water_ml: num_(b.water_ml), seeds: num_(b.seeds), germinated: num_(b.germinated), lengths: JSON.stringify(lengths),
      memo: String(b.memo || '').slice(0, 1000), excluded: b.excluded ? 1 : 0, updated_at: now_() };
    if (ex) update_('records', ex._row, row); else insert_('records', row);
    return rec_(toStr_(row));
  });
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
  return { data: r ? parse_(r.data, {}) : {}, submitted_at: r ? r.submitted_at : null, updated_at: r ? r.updated_at : null };
}
function saveReport_(gid, b) {
  return withLock_(function () {
    var r = rows_('reports').filter(function (x) { return Number(x.group_id) === gid; })[0];
    if (r && r.submitted_at) fail_(409, '제출한 보고서는 고칠 수 없어요. 선생님께 말씀드려 주세요.');
    var data = {}, src = b.data || {};
    for (var k in src) if (/^[a-z_0-9]{1,30}$/.test(k)) data[k] = String(src[k]).slice(0, 5000);
    var row = { group_id: gid, data: JSON.stringify(data), submitted_at: null, updated_at: now_() };
    if (r) update_('reports', r._row, row); else insert_('reports', row);
    return { ok: true, updated_at: row.updated_at };
  });
}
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
  var recs = rows_('records'), phs = rows_('photos'), reps = rows_('reports');
  var groups = groupsWithClass_().map(function (g) {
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
      insert_('groups', { id: id, class_id: classId, nickname: n, pin_hash: hash_(id + ':' + pin), sort: ++sort });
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
    var pin = pin_(); g.pin_hash = hash_(g.id + ':' + pin); update_('groups', g._row, g);
    var cache = CacheService.getScriptCache();
    removeWhere_('sessions', function (s) { return s.role === 'student' && Number(s.group_id) === gid; }).forEach(function (s) { cache.remove('s:' + s.token); });
    return { code: cls.code, nickname: g.nickname, pin: pin };
  });
}
function deleteGroupData_(gids) {
  var has = function (r) { return gids.indexOf(Number(r.group_id)) >= 0; };
  removeWhere_('photos', has).forEach(function (r) { try { DriveApp.getFileById(r.file_id).setTrashed(true); } catch (e) {} });
  ['records', 'plans', 'reports'].forEach(function (t) { removeWhere_(t, has); });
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

/** 처음 한 번 실행: 시트 탭을 만들고 권한(드라이브·시트)을 허용합니다. */
function setup() {
  Object.keys(TABLES).forEach(sheet_);
  folder_();
  Logger.log('준비 완료! 이제 배포 → 새 배포 → 웹 앱 으로 배포하세요.');
}
