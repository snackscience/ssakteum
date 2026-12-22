/**
 * 싹·틔·움 AI 중계 서버 (개인 Gmail 계정용)
 *
 * 학교 계정(goedu.kr)은 앱스스크립트에서 외부 연결이 막혀 있어서,
 * Gemini 호출만 이 작은 스크립트가 맡아요. 학생 데이터는 저장하지 않아요.
 *
 * 설치
 *  1) 개인 Gmail 계정으로 script.google.com → 새 프로젝트 → 이 코드를 붙여 넣고 저장
 *  2) 함수 setup 을 골라 실행 → 권한 허용 → 실행 로그에 나온 '중계 비밀값'을 복사
 *  3) 배포 → 새 배포 → 유형: 웹 앱 / 실행: 나 / 액세스: 모든 사용자 → 배포 → 웹 앱 URL 복사
 *  4) 싹틔움 교사 화면 「AI 설정·기록」에 URL과 비밀값을 넣고 저장 → Gemini 키를 넣고 저장
 *
 * 요청은 학교 서버가 비밀값으로 서명한 것만 처리해요. 키는 이 스크립트의 속성에만 저장돼요.
 */
function setup() {
  var P = PropertiesService.getScriptProperties();
  if (!P.getProperty('RELAY_SECRET')) P.setProperty('RELAY_SECRET', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''));
  UrlFetchApp.fetch('https://generativelanguage.googleapis.com/', { muteHttpExceptions: true }); // 외부 연결 권한 받기
  Logger.log('중계 비밀값: ' + P.getProperty('RELAY_SECRET'));
  Logger.log('키 저장됨: ' + (P.getProperty('GEMINI_API_KEY') ? '예' : '아니요'));
}

function doGet() { return out_({ ok: true, app: 'ssakteum-relay', ready: !!prop_('RELAY_SECRET'), hasKey: !!prop_('GEMINI_API_KEY') }); }

function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents);
    if (!prop_('RELAY_SECRET')) return out_({ error: '중계 서버에서 setup 을 먼저 실행해 주세요.' });
    var meta = JSON.parse(b.meta || '{}');
    if (!meta.exp || Number(meta.exp) < Date.now()) return out_({ error: '시간이 지난 요청이에요. 다시 해 보세요.' });
    if (b.op === 'config') {
      if (hmac_(b.meta) !== b.sig) return out_({ error: '서명이 맞지 않아요. 중계 비밀값을 확인해 주세요.' });
      var P = PropertiesService.getScriptProperties();
      if (meta.clear) { P.deleteProperty('GEMINI_API_KEY'); return out_({ ok: true, cleared: true }); }
      var key = String(b.key || '').trim();
      if (!key || sha_(key) !== meta.keyHash) return out_({ error: '키 확인에 실패했어요.' });
      P.setProperty('GEMINI_API_KEY', key);
      return out_({ ok: true });
    }
    if (b.op === 'ai') {
      if (hmac_(b.meta + '.' + sha_(b.req)) !== b.sig) return out_({ error: '서명이 맞지 않아요. 중계 비밀값을 확인해 주세요.' });
      if (!prop_('GEMINI_API_KEY')) return out_({ error: '중계 서버에 Gemini 키가 없어요. 교사 화면에서 키를 저장해 주세요.' });
      var C = CacheService.getScriptCache(); if (C.get('n_' + meta.n)) return out_({ error: '이미 처리한 요청이에요.' }); C.put('n_' + meta.n, '1', 900);
      var req = JSON.parse(b.req);
      return out_(gemini_(req));
    }
    return out_({ error: '알 수 없는 요청이에요.' });
  } catch (err) {
    console.error(err && err.stack || err);
    return out_({ error: '중계 서버 오류: ' + (err && err.message || err) });
  }
}

// 붐빌 때(503·429·500)는 잠깐 기다렸다 다시, 그래도 안 되면 다른 모델로 넘어가요.
function gemini_(req) {
  var key = prop_('GEMINI_API_KEY'), model = String(req.model || 'gemini-2.5-flash');
  var tries = [model, 'gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'].filter(function (m, i, a) { return a.indexOf(m) === i; });
  var last = '', started = Date.now();
  for (var i = 0; i < tries.length; i++) {
    for (var attempt = 0; attempt < 2; attempt++) {
      if (Date.now() - started > 45000) return { text: '', model: model, err: last || '응답이 너무 늦어요' };
      var gc = { temperature: 0.4, maxOutputTokens: (Number(req.max) || 800) + 400 };
      if (req.json) gc.responseMimeType = 'application/json';
      if (/2\.5-flash/.test(tries[i])) gc.thinkingConfig = { thinkingBudget: 0 };
      var resp = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(tries[i]) + ':generateContent', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': key },
        payload: JSON.stringify({ systemInstruction: { parts: [{ text: String(req.sys || '') }] }, contents: req.contents, generationConfig: gc,
          safetySettings: ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT'].map(function (c) { return { category: c, threshold: 'BLOCK_LOW_AND_ABOVE' }; }) })
      });
      var code = resp.getResponseCode(), body = {};
      try { body = JSON.parse(resp.getContentText()); } catch (e) {}
      if (code === 200) {
        var c = (body.candidates || [])[0], text = c && c.content ? (c.content.parts || []).map(function (p) { return p.text || ''; }).join('') : '';
        return { text: text, model: tries[i], err: text ? '' : '안전 필터 또는 빈 응답' };
      }
      last = (body.error && body.error.message || ('HTTP ' + code)).slice(0, 160);
      if (code === 400 && /API key/i.test(last)) return { text: '', model: tries[i], err: 'Gemini 키가 올바르지 않아요' };
      if (code === 503 || code === 429 || code === 500) { if (attempt === 0) { Utilities.sleep(1500); continue; } break; } // 붐빔 → 한 번 더, 그다음 모델로
      if (code === 404) break; // 없는 모델 → 다음 모델
      return { text: '', model: tries[i], err: last };
    }
  }
  return { text: '', model: model, err: 'Gemini가 지금 붐벼요. 1~2분 뒤 다시 해 보세요.' };
}

function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function hex_(bytes) { return bytes.map(function (b) { return ((b + 256) % 256).toString(16).replace(/^(.)$/, '0$1'); }).join(''); }
function sha_(s) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)); }
function hmac_(s) { return hex_(Utilities.computeHmacSha256Signature(String(s), prop_('RELAY_SECRET'), Utilities.Charset.UTF_8)); }
