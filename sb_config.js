const SUPABASE_URL = 'https://ytudyupzaabisaupytuz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_nZ2vb00wab3vbsCXSN6iZA_hIJ-udxV';
// ── 로그인 세션 (Supabase Auth 토큰) ──
const SB_SESSION_KEY = 'sb_session';
function sbGetSession() { try { return JSON.parse(localStorage.getItem(SB_SESSION_KEY)); } catch { return null; } }
function sbSetSession(d) {
  if (!d || !d.access_token) { localStorage.removeItem(SB_SESSION_KEY); return; }
  localStorage.setItem(SB_SESSION_KEY, JSON.stringify({
    access_token: d.access_token, refresh_token: d.refresh_token,
    expires_at: d.expires_at || (Math.floor(Date.now() / 1000) + (d.expires_in || 3600))
  }));
}
// 예전 방식으로 로그인돼 있던 사람(토큰 없음)은 로그아웃 처리 → 한 번만 다시 로그인
if (localStorage.getItem('community_user') && !sbGetSession()) localStorage.removeItem('community_user');
let sbRefreshing = null;
async function sbAuthFetch(path, body) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: 'POST', headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(j.error_description || j.msg || j.message || '인증 실패'); e.status = res.status; throw e; }
  return j;
}
async function sbAccessToken() {
  const s = sbGetSession();
  if (!s) return null;
  if (Date.now() / 1000 < s.expires_at - 60) return s.access_token;
  if (!sbRefreshing) sbRefreshing = (async () => {
    try {
      const latest = sbGetSession(); // 다른 탭에서 먼저 갱신했으면 그걸 사용
      if (latest && Date.now() / 1000 < latest.expires_at - 60) return latest.access_token;
      const d = await sbAuthFetch('token?grant_type=refresh_token', { refresh_token: (latest || s).refresh_token });
      sbSetSession(d); return d.access_token;
    } catch (e) {
      if (e.status === 400 || e.status === 401 || e.status === 403) { sbSetSession(null); localStorage.removeItem('community_user'); }
      return null;
    } finally { setTimeout(() => { sbRefreshing = null; }, 0); }
  })();
  return sbRefreshing;
}
async function sbHeaders(extra) {
  const t = await sbAccessToken();
  return Object.assign({ 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${t || SUPABASE_KEY}` }, extra || {});
}
// 아이디/비번 확인 후 내 users 행을 [row] 형태로 반환 (실패 시 [])
async function dbLoginRows(username, hashed) {
  const id = await sbRpc('login_id', { p_username: username });
  if (!id) return [];
  let d;
  try { d = await sbAuthFetch('token?grant_type=password', { email: `${id}@u.dbryong.com`, password: hashed }); }
  catch (e) { if (e.status === 400) return []; throw e; }
  sbSetSession(d);
  const rows = await supabase('GET', 'users', null, `?id=eq.${id}&select=id,username,nickname,friend_code,is_admin,is_banned,can_cham_auto&limit=1`);
  if (!rows || !rows.length || rows[0].is_banned) { sbSetSession(null); }
  return rows || [];
}
async function sbRpc(fn, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: await sbHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify(args || {})
  });
  if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.message || '요청 실패'); }
  const txt = await res.text();
  return txt ? JSON.parse(txt) : null;
}
async function supabase(method, table, data = null, params = '') {
  const url = `${SUPABASE_URL}/rest/v1/${table}${params}`;
  // 회원가입(users)·스펙 공유(spec_shares) POST는 결과 행을 읽을 권한이 없음 → minimal
  // 내 스펙·계산기 설정 저장은 결과를 안 쓰니 방금 올린 덩어리를 통째로 돌려받지 않는다
  const minimal = (method === 'POST' && (table === 'users' || table === 'spec_shares'))
    || (method === 'PATCH' && table === 'users' && !!data && ('spec_data' in data || 'calc_settings' in data));
  const headers = await sbHeaders({
    'Content-Type': 'application/json',
    'Prefer': (method === 'POST' || method === 'PATCH') ? (minimal ? 'return=minimal' : 'return=representation') : ''
  });
  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : null
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || '요청 실패');
  }
  if (method === 'DELETE') return null;
  const txt = await res.text();
  return txt ? JSON.parse(txt) : null;
}
async function getCount(table, query = '') {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}${query}`, {
    headers: await sbHeaders({ 'Prefer': 'count=exact', 'Range': '0-0' })
  });
  const range = res.headers.get('content-range');
  return range ? parseInt(range.split('/')[1]) : 0;
}
function getUser() {
  try { return JSON.parse(localStorage.getItem('community_user')); } catch { return null; }
}
function setUser(user) { localStorage.setItem('community_user', JSON.stringify(user)); }
function logout() {
  const s = sbGetSession();
  if (s) fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: 'POST', headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${s.access_token}` } }).catch(() => {});
  sbSetSession(null);
  localStorage.removeItem('community_user'); location.href = location.href.split('/').pop() || './index.html';
}
async function hashPassword(pw) {
  const data = new TextEncoder().encode(pw);
  // crypto.subtle 은 https 에서만 존재 → 없을 때(http, 일부 인앱 브라우저)는 같은 결과를 내는 JS 구현 사용
  if (window.crypto && crypto.subtle && crypto.subtle.digest) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
    } catch (e) {}
  }
  return sha256HexFallback(data);
}
function sha256HexFallback(bytes) {
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const len = bytes.length, total = ((len + 9 + 63) >> 6) << 6, m = new Uint8Array(total);
  m.set(bytes); m[len] = 0x80;
  const bits = len * 8, dv = new DataView(m.buffer);
  dv.setUint32(total - 8, Math.floor(bits / 0x100000000)); dv.setUint32(total - 4, bits >>> 0);
  const w = new Uint32Array(64), rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < total; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i-15],7) ^ rotr(w[i-15],18) ^ (w[i-15] >>> 3);
      const s1 = rotr(w[i-2],17) ^ rotr(w[i-2],19) ^ (w[i-2] >>> 10);
      w[i] = (w[i-16] + s0 + w[i-7] + s1) >>> 0;
    }
    let [a,b,c,d,e,f,g,h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e,6) ^ rotr(e,11) ^ rotr(e,25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rotr(a,2) ^ rotr(a,13) ^ rotr(a,22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0]=(H[0]+a)>>>0; H[1]=(H[1]+b)>>>0; H[2]=(H[2]+c)>>>0; H[3]=(H[3]+d)>>>0;
    H[4]=(H[4]+e)>>>0; H[5]=(H[5]+f)>>>0; H[6]=(H[6]+g)>>>0; H[7]=(H[7]+h)>>>0;
  }
  return H.map(x => x.toString(16).padStart(8,'0')).join('');
}

// ── XSS 방지 공용 함수 ──
// dbEsc: DB/외부에서 온 문자열을 HTML 본문·속성에 넣을 때
function dbEsc(v) {
  return String(v == null ? '' : v).replace(/[&<>"'`]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;'}[c]));
}
// dbArg: onclick="fn(${dbArg(x)})" 처럼 인라인 JS 인자로 넣을 때 (따옴표 포함해서 반환)
function dbArg(v) { return dbEsc(JSON.stringify(String(v == null ? '' : v))); }
// dbHtml: 게시글 본문처럼 서식 HTML을 보여줘야 할 때 — 허용 태그/속성만 남김
var DB_HTML_TAGS = new Set(['P','BR','B','STRONG','I','EM','U','S','STRIKE','DEL','H1','H2','H3','H4','OL','UL','LI','BLOCKQUOTE','PRE','CODE','A','IMG','SPAN','DIV','SUB','SUP','HR','TABLE','THEAD','TBODY','TR','TH','TD']);
var DB_HTML_ATTRS = new Set(['class','style','href','src','alt','title','width','height','colspan','rowspan','data-list','spellcheck']);
function dbSafeUrl(u, isImg) {
  const s = String(u || '').trim();
  if (/^(https?:|\/|\.\/|\.\.\/|#|mailto:)/i.test(s) && !/^\/\//.test(s)) return s;
  if (isImg && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(s)) return s;
  return '';
}
function dbHtml(html) {
  const doc = new DOMParser().parseFromString('<div>' + String(html == null ? '' : html) + '</div>', 'text/html');
  const root = doc.body.firstChild;
  (function walk(node) {
    Array.from(node.childNodes).forEach(ch => {
      if (ch.nodeType === 3) return;
      if (ch.nodeType !== 1) { ch.remove(); return; }
      const tg = String(ch.tagName).toUpperCase();
      if (!DB_HTML_TAGS.has(tg)) {
        if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|MATH|TEMPLATE|NOSCRIPT|FORM|INPUT|TEXTAREA|BUTTON|SELECT|LINK|META|BASE)$/.test(tg)) { ch.remove(); return; }
        walk(ch); ch.replaceWith(...ch.childNodes); return;
      }
      Array.from(ch.attributes).forEach(a => {
        const n = a.name.toLowerCase();
        if (!DB_HTML_ATTRS.has(n)) { ch.removeAttribute(a.name); return; }
        if (n === 'href' || n === 'src') {
          const ok = dbSafeUrl(a.value, tg === 'IMG' && n === 'src');
          if (ok) ch.setAttribute(n, ok); else ch.removeAttribute(a.name);
        }
        if (n === 'style' && /url\s*\(|expression|javascript:|@import|behavior/i.test(a.value)) ch.removeAttribute('style');
      });
      if (tg === 'A') { ch.setAttribute('rel', 'noopener noreferrer nofollow'); if (/^https?:/i.test(ch.getAttribute('href') || '')) ch.setAttribute('target', '_blank'); }
      walk(ch);
    });
  })(root);
  return root.innerHTML;
}
// 같은 기기의 여러 탭이 동시에 '받아서 고친 뒤 올리기'를 하면 서로 덮어쓴다 → 한 번에 한 탭씩 한다.
// 지원하지 않는 브라우저이거나 앞 탭이 4초 넘게 붙잡고 있으면 그냥 진행한다.
async function cloudLock(fn) {
  if (!navigator.locks || typeof AbortController !== 'function') return fn();
  let started = false;
  const c = new AbortController(), t = setTimeout(() => c.abort(), 4000);
  try {
    return await navigator.locks.request('dv1-spec-cloud', { signal: c.signal }, () => { started = true; clearTimeout(t); return fn(); });
  } catch (e) {
    if (started) throw e;
    return fn();
  } finally { clearTimeout(t); }
}
// 이 기기에 남아 있는 '아직 계정에 못 올린 드래곤'이 지금 로그인한 계정 것인지.
// 로그인하지 않고 따로 넣어 본 셋팅이 계정에 저장된 셋팅을 덮어쓰지 않게 할 때 쓴다. flag = <저장키>_dragon_pending 값
function pendingDragonsMine(flag, localDragons, accountDragons) {
  if (!flag) return false;
  const cards = dc => Object.values(dc || {}).flat().filter(c => c && c.name);
  const saved = cards(accountDragons);
  if (!saved.length) return true;                                  // 계정에 용이 없으면 덮어쓸 것도 없다
  const u = getUser();
  if (u && flag === String(u.id)) return true;                     // 이 계정으로 로그인한 상태에서 고친 것
  const ids = new Set(saved.map(c => c.uid).filter(Boolean));
  return cards(localDragons).some(c => c.uid && ids.has(c.uid));   // 로그아웃된 사이에 이어서 고친 것
}
// 내 스펙에서 저장하자마자 다른 화면으로 넘어가면 업로드가 도중에 끊길 수 있다. my-preset-sync.js는 올리기 전에 <저장키>_preset_unsent를 남기고 다 올라가면 지운다.
// 그게 남아 있으면(3분 안) 클라우드에서 받은 프리셋 묶음 C에 이 기기의 프리셋을 다시 얹는다. 얹은 프리셋 id 목록을 돌려주면 부른 쪽에서 올린다.
function restoreUnsentPresets(pre, C) {
  const rd = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const key = pre + '_preset_unsent', m = rd(key), L = rd(pre + '_spec_presets'), u = getUser();
  if (!m) return null;
  if (!u || m.uid !== String(u.id) || Date.now() - m.t > 180000 || !C || C.v !== 2 || !L || !Array.isArray(L.presets)) { localStorage.removeItem(key); return null; }
  const pend = !!localStorage.getItem(pre + '_dragon_pending');
  C.presets = C.presets.filter(x => !m.rm.includes(x.id));
  m.ids.forEach(id => {
    const x = L.presets.find(q => q.id === id), i = C.presets.findIndex(q => q.id === id);
    if (!x) return;
    if (i < 0) { C.presets.push(x); return; }
    const theirs = (C.presets[i].data || {}).dragonCards;            // 못 올린 드래곤이 없으면 드래곤은 클라우드 쪽을 쓴다
    C.presets[i] = id === L.activeId && !pend && theirs ? { ...x, data: { ...x.data, dragonCards: theirs } } : x;
  });
  if (C.presets.some(x => x.id === L.activeId)) C.activeId = L.activeId;
  return m.ids;
}
// dbClean: 공유 코드·클라우드에서 불러온 스펙 데이터의 문자열 값에서 HTML 특수문자 제거
function dbClean(v) {
  if (typeof v === 'string') return v.replace(/[<>"`]/g, '');
  if (Array.isArray(v)) return v.map(dbClean);
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = dbClean(v[k]); return o; }
  return v;
}
