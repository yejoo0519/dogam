/* 내 스펙 — 보유 드래곤 (드래곤 목록 스크린샷으로 등록)
   던전 입장 화면(아르하 입구 등)의 드래곤 선택 목록, 또는 드래곤 목록 화면 캡처를 읽어
   칸마다 드래곤 그림을 data/drg-shot-atlas.webp(프로필 그림 기준)와 비교해 어떤 드래곤인지 찾습니다.
   단계는 그림으로 판단 (단계별 그림이 같으면 높은 단계).
   결과는 S.ownedDragons = [{id, st}] 에 저장 (프리셋 · 클라우드 저장에 같이 들어감).
   아틀라스는 tools/build-drg-shot-atlas.py 로 다시 만듭니다. 이미지는 서버로 보내지 않습니다. */
(function () {
  'use strict';
  if (!globalThis.DV1_DRAGON_VIEWS) return;
  var root = document.getElementById('owned-root');
  if (!root) return;

  var EN = /\/en\//.test(location.pathname), BASE = /\/(en|ja)\//.test(location.pathname) ? '..' : '.';
  function T(ko, en) { return EN ? en : ko; }
  var ROWS = DV1_DRAGON_VIEWS.dexRows();
  var BYID = {};
  ROWS.forEach(function (r) { BYID[r.id] = r; });
  var STAGE = EN ? { 2: 'Hatch', 3: 'Hatchling', 4: 'Adult', 5: 'Capsule', 6: 'Awakened', 7: 'Transcended', 8: 'Descended' } : { 2: '해치', 3: '해츨링', 4: '성체', 5: '캡슐', 6: '각성', 7: '초월', 8: '강림' };
  var ELEM_EN = { '땅': 'Earth', '물': 'Water', '불': 'Fire', '바람': 'Wind', '빛': 'Light', '어둠': 'Dark', '황혼': 'Dusk', '여명': 'Dawn', '악몽': 'Nightmare' };
  function elName(e) { return EN ? (ELEM_EN[e] || e) : e; }
  function cnt(n) { return EN ? n + (n === 1 ? ' dragon' : ' dragons') : n + '마리'; }
  var ELEMS = ['땅', '물', '불', '바람', '빛', '어둠', '황혼', '여명', '악몽'];
  var OK_SCORE = 0.70;   // 이보다 낮으면 '확인 필요'

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function prof(id, st) { return BASE + '/dragon/' + id + '/profile/' + st + '.png'; }
  function owned() { if (!Array.isArray(S.ownedDragons)) S.ownedDragons = []; return S.ownedDragons; }

  /* ================= 인식 엔진 ================= */
  /* 화면 배치 (게임 화면 1800×1080 기준). list = 드래곤 목록, entry = 던전 입장 드래곤 선택 */
  var LAYOUTS = {
    list: { x0: 24, px: 162.5, nc: 10, py: 169, cell: 135, wy0: 160, wy1: 952 },
    entry: { x0: 522, px: 146.5, nc: 7, py: 146.5, cell: 135, wy0: 283, wy1: 802 }
  };
  var DB = null, dbLoading = null;

  function loadDB() {
    if (DB) return Promise.resolve(DB);
    if (dbLoading) return dbLoading;
    dbLoading = fetch(BASE + '/data/drg-shot-atlas.json').then(function (r) { if (!r.ok) throw new Error('atlas json'); return r.json(); }).then(function (meta) {
      return new Promise(function (res, rej) {
        var img = new Image();
        img.onload = function () { res([meta, img]); };
        img.onerror = function () { rej(new Error('atlas image')); };
        img.src = BASE + '/data/drg-shot-atlas.webp';
      });
    }).then(function (x) {
      var meta = x[0], img = x[1];
      var cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      var cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
      var px = cx.getImageData(0, 0, cv.width, cv.height).data, W = cv.width;
      var tw = meta.tw, th = meta.th, P = tw * th, N = meta.keys.length;
      var Q = new Float32Array(N * P * 3), M = new Uint8Array(N * P), n = new Float32Array(N), qn = new Float32Array(N), w = new Float32Array(N);
      for (var k = 0; k < N; k++) {
        var r0 = Math.floor(k / meta.cols) * th, c0 = (k % meta.cols) * tw, cnt = 0, sum = 0;
        for (var y = 0; y < th; y++) for (var xx = 0; xx < tw; xx++) {
          var o = ((r0 + y) * W + c0 + xx) * 4, p = k * P + y * tw + xx;
          if (px[o + 3] > 128) { M[p] = 1; cnt++; for (var ch = 0; ch < 3; ch++) { Q[p * 3 + ch] = px[o + ch]; sum += px[o + ch]; } }
        }
        var nn = cnt * 3, mean = nn ? sum / nn : 0, ss = 0;
        for (var j = k * P; j < (k + 1) * P; j++) if (M[j]) for (ch = 0; ch < 3; ch++) { var v = Q[j * 3 + ch] - mean; Q[j * 3 + ch] = v; ss += v * v; }
        n[k] = nn; qn[k] = Math.sqrt(ss) + 1e-6; w[k] = Math.sqrt(Math.min(1, cnt / P / 0.5));
      }
      DB = { meta: meta, Q: Q, M: M, n: n, qn: qn, w: w, P: P, N: N };
      return DB;
    });
    dbLoading.catch(function () { dbLoading = null; });
    return dbLoading;
  }

  /* 정규화 상관 (그림이 있는 칸만, 그림 비율이 작으면 감점) */
  function scoreAt(X, k) {
    var P = DB.P, Q = DB.Q, M = DB.M, b = k * P, sx = 0, sxx = 0, dot = 0;
    for (var j = 0; j < P; j++) {
      if (!M[b + j]) continue;
      var a = j * 3, q = (b + j) * 3, x0 = X[a], x1 = X[a + 1], x2 = X[a + 2];
      sx += x0 + x1 + x2; sxx += x0 * x0 + x1 * x1 + x2 * x2;
      dot += Q[q] * x0 + Q[q + 1] * x1 + Q[q + 2] * x2;
    }
    var nn = DB.n[k]; if (nn < 3) return -1;
    var var_ = sxx - sx * sx / nn;
    return dot / DB.qn[k] / Math.sqrt(Math.max(var_, 0) + 1e-6) * DB.w[k];
  }

  /* 원본 픽셀에서 정사각형 칸(x,y,size)을 R×R 박스 평균으로 줄이고 가운데 띠만 꺼냄 */
  function cellVec(img, x, y, size) {
    var m = DB.meta, R = m.R, out = new Float32Array(DB.P * 3), d = img.data, W = img.width, H = img.height, t = 0;
    for (var i = m.ry[0]; i < m.ry[1]; i++) {
      var ya = Math.floor(y + i * size / R), yb = Math.floor(y + (i + 1) * size / R); if (yb <= ya) yb = ya + 1;
      for (var jj = m.rx[0]; jj < m.rx[1]; jj++) {
        var xa = Math.floor(x + jj * size / R), xb = Math.floor(x + (jj + 1) * size / R); if (xb <= xa) xb = xa + 1;
        var r = 0, g = 0, b = 0, c = 0;
        for (var yy = Math.max(0, ya); yy < Math.min(H, yb); yy++) for (var xx = Math.max(0, xa); xx < Math.min(W, xb); xx++) {
          var o = (yy * W + xx) * 4; r += d[o]; g += d[o + 1]; b += d[o + 2]; c++;
        }
        c = c || 1; out[t++] = r / c; out[t++] = g / c; out[t++] = b / c;
      }
    }
    return out;
  }

  /* 화면에서 게임 영역 · 배치 · 세로 스크롤 위치 찾기 */
  function detect(img) {
    var d = img.data, W = img.width, H = img.height, x, y, o;
    var sat = new Float32Array(W * H), colBright = new Float32Array(W), rowBright = new Float32Array(H);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      o = (y * W + x) * 4; var r = d[o], g = d[o + 1], b = d[o + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = (r + g + b) / 3;
      sat[y * W + x] = mx - mn + L * 0.5;
      if (L > 18) { colBright[x]++; rowBright[y]++; }
    }
    var top = 0, bot = H - 1;
    while (top < H && rowBright[top] / W < 0.2) top++;
    while (bot > top && rowBright[bot] / W < 0.2) bot--;
    var gh = bot - top + 1;
    var first = 0, last = W - 1;
    while (first < W && colBright[first] / H < 0.2) first++;
    while (last > first && colBright[last] / H < 0.2) last--;
    /* 배율 후보: 위아래 검은 띠 기준 · 화면 높이 기준 · 좌우 검은 띠(게임 폭 1800) 기준.
       아이폰 캡처는 아래 띠에 홈 표시줄(흰 막대)이 있어 높이로는 게임 영역을 못 잡으므로 폭 기준 후보도 같이 비교 */
    var scales = [];
    function addScale(sc, oy) { if (sc > 0.2 && !scales.some(function (q) { return Math.abs(q.s - sc) < sc * 0.004 && Math.abs(q.oy0 - oy) < 2; })) scales.push({ s: sc, oy0: oy }); }
    if (gh < H * 0.93 && gh > H * 0.4) addScale(gh / 1080, top);
    addScale(H / 1080, 0);
    var gw = last - first + 1;
    if (gw < W * 0.97 && gw * 1080 / 1800 <= H + 2) addScale(gw / 1800, top);
    var best = null, name, s, oy0;
    scales.forEach(function (sc) {
      var s = sc.s, oy0 = sc.oy0, GW = 1800 * s, cands = [], x, y;
      for (x = Math.floor(first - 80 * s); x < first + 80 * s; x++) cands.push(x);
      for (x = Math.floor(last - GW - 80 * s); x < last - GW + 80 * s; x++) cands.push(x);
      for (var name in LAYOUTS) {
        var L_ = LAYOUTS[name], ya = Math.max(0, Math.round(oy0 + L_.wy0 * s)), yb = Math.min(H, Math.round(oy0 + L_.wy1 * s));
        var colp = new Float32Array(W);
        for (y = ya; y < yb; y++) for (x = 0; x < W; x++) colp[x] += sat[y * W + x];
        var pre = new Float64Array(W + 1); for (x = 0; x < W; x++) pre[x + 1] = pre[x] + colp[x];
        var avg = function (a, b) { return (pre[b] - pre[a]) / Math.max(1, b - a); };
        for (var ci = 0; ci < cands.length; ci++) {
          var gx = cands[ci], inc = 0, gap = 0, okc = true;
          for (var c = 0; c < L_.nc; c++) {
            var cx = gx + (L_.x0 + c * L_.px) * s;
            var i0 = Math.floor(cx + 8 * s), i1 = Math.floor(cx + (L_.cell - 8) * s), g0 = Math.floor(cx + (L_.cell + 4) * s), g1 = Math.floor(cx + (L_.px - 4) * s);
            if (i0 < 0 || g1 >= W) { okc = false; break; }
            inc += avg(i0, i1); gap += avg(g0, g1);
          }
          if (!okc || !inc) continue;
          var ratio = gap / inc;
          if (!best || ratio < best.ratio) best = { ratio: ratio, layout: name, gx: gx, s: s, oy0: oy0 };
        }
      }
    });
    if (!best || best.ratio > 0.6) return null;
    s = best.s; oy0 = best.oy0;
    var L = LAYOUTS[best.layout], incol = [], c, x, y;
    for (c = 0; c < L.nc; c++) { var bx = best.gx + (L.x0 + c * L.px) * s; for (x = Math.floor(bx + 8 * s); x < bx + (L.cell - 8) * s; x++) incol.push(x); }
    var prof_ = new Float32Array(H);
    for (y = 0; y < H; y++) { var t = 0; for (var q = 0; q < incol.length; q++) t += sat[y * W + incol[q]]; prof_[y] = t / incol.length; }
    var bo = null;
    for (var off = 0; off < L.py; off += 0.5) {
      var sum = 0, cnt = 0;
      for (var cy = L.wy0; cy < L.wy1; cy++) {
        var ph = ((cy - off) % L.py + L.py) % L.py;
        if (ph > L.cell + 3 && ph < L.py - 3) { sum += prof_[Math.round(oy0 + cy * s)] || 0; cnt++; }
      }
      var gp = sum / Math.max(1, cnt);
      if (!bo || gp < bo.gp) bo = { gp: gp, off: off };
    }
    return { layout: best.layout, L: L, gx: best.gx, s: s, oy0: oy0, off: bo.off };
  }

  function lumStd(img, x, y, w, h) {
    var d = img.data, W = img.width, s = 0, ss = 0, t = 0;
    for (var yy = Math.max(0, Math.floor(y)); yy < Math.min(img.height, y + h); yy += 2) for (var xx = Math.max(0, Math.floor(x)); xx < Math.min(W, x + w); xx += 2) {
      var o = (yy * W + xx) * 4, L = (d[o] + d[o + 1] + d[o + 2]) / 3; s += L; ss += L * L; t++;
    }
    if (!t) return 0; var m = s / t; return Math.sqrt(Math.max(0, ss / t - m * m));
  }

  /* 한 장 분석 → [{id, st, score, alts:[{id,st,score}], thumb}] */
  function analyze(img, srcCanvas) {
    var g = detect(img);
    if (!g) return null;
    var L = g.L, s = g.s, out = [], N = DB.N, keys = DB.meta.keys;
    var k0 = Math.floor((L.wy0 - g.off) / L.py) - 1;
    for (var r = k0; r < k0 + 12; r++) {
      var cy = g.off + r * L.py;
      if (cy + 0.30 * L.cell < L.wy0 - 2 || cy + 0.72 * L.cell > L.wy1 + 2) continue;
      for (var c = 0; c < L.nc; c++) {
        var x = g.gx + (L.x0 + c * L.px) * s, y = g.oy0 + cy * s, size = L.cell * s;
        if (lumStd(img, x + size * 0.1, y + size * 0.32, size * 0.7, size * 0.38) < 14) continue;   // 빈 칸
        var X = cellVec(img, x, y, size), all = new Float32Array(N), k;
        for (k = 0; k < N; k++) all[k] = scoreAt(X, k);
        var order = Array.from({ length: N }, function (_, i) { return i; }).sort(function (a, b) { return all[b] - all[a]; }).slice(0, 24);
        var topId = keys[order[0]][0];
        for (k = 0; k < N; k++) if (keys[k][0] === topId && order.indexOf(k) < 0) order.push(k);   // 같은 드래곤의 다른 단계도 같이 비교
        var fine = {};
        order.forEach(function (kk) { fine[kk] = all[kk]; });
        var sh = 3 * s, shifts = [];
        [-sh, 0, sh].forEach(function (dy) { [-sh, 0, sh].forEach(function (dx) { if (dx || dy) shifts.push(cellVec(img, x + dx, y + dy, size)); }); });
        order.forEach(function (kk) { shifts.forEach(function (Xs) { var v = scoreAt(Xs, kk); if (v > fine[kk]) fine[kk] = v; }); });
        order.sort(function (a, b) { return fine[b] - fine[a]; });
        var bestK = order[0], id = keys[bestK][0], st = keys[bestK][1];
        /* 단계별 그림이 거의 같으면(점수 차 0.02 이내) 캡슐(5)은 피하고 높은 단계로 */
        var near = order.filter(function (kk) { return keys[kk][0] === id && fine[kk] >= fine[bestK] - 0.02; }).map(function (kk) { return keys[kk][1]; });
        var nonCap = near.filter(function (v) { return v !== 5; });
        st = Math.max.apply(null, nonCap.length ? nonCap : near);
        var alts = [], seen = {};
        order.forEach(function (kk) { var i2 = keys[kk][0]; if (!seen[i2] && alts.length < 5) { seen[i2] = 1; alts.push({ id: i2, st: keys[kk][1], score: fine[kk] }); } });
        var tc = document.createElement('canvas'); tc.width = tc.height = 56;
        tc.getContext('2d').drawImage(srcCanvas, x, y, size, size, 0, 0, 56, 56);
        out.push({ id: id, st: st, score: fine[bestK], alts: alts, thumb: tc.toDataURL('image/jpeg', 0.8) });
      }
    }
    return { layout: g.layout, cells: out };
  }

  function readFile(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
        var cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        res({ canvas: cv, data: cx.getImageData(0, 0, cv.width, cv.height) });
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('image')); };
      img.src = url;
    });
  }

  /* ================= UI ================= */
  var items = [];   // 미리보기 {id, st, score, alts, thumb, on, flag}
  var mode = 'add';

  root.innerHTML =
    '<div class="sec shot-sec owned-sec">' +
      '<div class="sec-hd"><span>' + T('보유 드래곤', 'Owned Dragons') + '</span><span class="owned-n" id="owned-n"></span></div>' +
      '<div class="sec-bd">' +
        '<div class="shot-guide">' +
          '<strong>' + T('드래곤 목록 스크린샷으로 등록', 'Register from dragon list screenshots') + '</strong>' +
          T('<p><b>던전 입장 화면</b>(아르하 입구 등)의 드래곤 선택 목록이나 <b>드래곤 목록</b> 화면을 캡처해서 올려 주세요. 폰 · PC(에뮬레이터) 캡처 모두 돼요.</p>' +
            '<ol><li>속성은 ALL로 두고 목록 맨 위부터 캡처해요.</li><li>끝까지 내리면서 찍은 캡처를 한 번에 올려요. 겹쳐 찍힌 드래곤은 한 번만 들어가요.</li></ol>' +
            '<p class="shot-guide-note">단계는 아이콘 그림으로 판단해요. 같은 드래곤을 여러 마리 가지고 있어도 한 마리로 저장돼요. 이미지는 서버로 보내지 않고 이 브라우저 안에서만 처리돼요.</p>',
            '<p>Capture the dragon picker on a <b>dungeon entry screen</b> (e.g. Arha Entrance) or the <b>dragon list</b> screen. Phone and PC (emulator) captures both work.</p>' +
            '<ol><li>Set the element filter to ALL and start from the top of the list.</li><li>Scroll to the end, capturing as you go, and upload them all at once. Dragons that appear in more than one capture are counted once.</li></ol>' +
            '<p class="shot-guide-note">The stage is read from the icon art. Several copies of the same dragon are saved as one. Images are processed only in this browser and never uploaded.</p>') +
        '</div>' +
        '<label class="shot-drop" id="owned-drop"><input type="file" id="owned-file" accept="image/*" multiple hidden>' +
          '<strong>' + T('드래곤 목록 스크린샷 선택', 'Choose dragon list screenshots') + '</strong><span>' + T('또는 여기로 끌어다 놓기', 'or drop them here') + '</span></label>' +
        '<div id="owned-status" class="shot-status" role="status" aria-live="polite"></div>' +
        '<div id="owned-result"></div>' +
        '<div id="owned-list"></div>' +
      '</div>' +
    '</div>';

  var css = document.createElement('style');
  css.textContent =
    '.owned-sec .sec-hd{display:flex;align-items:center;gap:8px}.owned-n{font-size:12px;color:var(--dim);font-weight:500}' +
    '.owned-it{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--bd);border-radius:8px;background:var(--sf2);font-size:12px;min-height:54px}' +
    '.owned-it.off{opacity:.45}.owned-it.flag{border-color:rgba(232,120,90,.7);border-style:dashed}' +
    '.owned-it img{width:42px;height:42px;object-fit:cover;border-radius:6px;flex-shrink:0;background:#000}' +
    '.owned-it .nm{flex:1;min-width:0;line-height:1.45;word-break:keep-all}.owned-it .sub{display:block;font-size:11px;color:var(--dim)}' +
    '.owned-it input[type=checkbox]{accent-color:var(--gold);width:16px;height:16px;flex-shrink:0}' +
    '.owned-it select{font-size:11px;padding:3px 6px;margin-top:3px;display:block;width:100%;max-width:220px}' +
    '.owned-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px}' +
    '.owned-el{margin-top:14px}.owned-el h4{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--dim);margin:0 0 6px;padding-bottom:4px;border-bottom:1px solid var(--bd)}' +
    '.owned-chips{display:flex;flex-wrap:wrap;gap:6px}' +
    '.owned-chip{display:flex;align-items:center;gap:6px;padding:4px 6px 4px 4px;border:1px solid var(--bd);border-radius:8px;background:var(--sf2);font-size:12px}' +
    '.owned-chip img{width:30px;height:30px;border-radius:5px;object-fit:cover}.owned-chip small{color:var(--dim);font-size:10.5px}' +
    '.owned-chip button{border:0;background:none;color:var(--dim);cursor:pointer;font-size:14px;padding:0 2px;width:auto}' +
    '.owned-chip button:hover{color:var(--bad,#e5484d)}' +
    '.owned-empty{color:var(--dim);font-size:12px;text-align:center;padding:12px 0}' +
    '.owned-tools{display:flex;justify-content:flex-end;margin-top:10px}.owned-tools button{width:auto;flex:0 0 auto}';
  document.head.appendChild(css);

  var fileIn = document.getElementById('owned-file'), drop = document.getElementById('owned-drop');
  var status = document.getElementById('owned-status'), result = document.getElementById('owned-result'), listEl = document.getElementById('owned-list');

  function label(id, st) { var r = BYID[id]; return (r ? r.n : '#' + id) + ' · ' + (STAGE[st] || st); }

  function renderPreview() {
    if (!items.length) { result.innerHTML = ''; return; }
    var on = items.filter(function (i) { return i.on; }).length, flag = items.filter(function (i) { return i.flag; }).length;
    var html = '<div class="shot-group"><h4>' + T('인식 결과', 'Results') + ' <small>' + cnt(items.length) + ' · ' + T(on + '마리 선택', on + ' selected') + (flag ? ' · ' + T('확인 필요 ', 'check ') + flag : '') + '</small></h4>';
    if (flag) html += '<p class="shot-help" style="margin:0 0 8px">' + T('점선 칸은 비슷한 드래곤이 여럿이라 확실하지 않은 칸이에요. 아래 목록에서 맞는 드래곤을 고르고 체크해 주세요.', 'Dashed cards are uncertain matches. Pick the right dragon from the list and tick it.') + '</p>';
    html += '<div class="owned-grid">';
    items.forEach(function (i, n) {
      var r = BYID[i.id] || {};
      html += '<label class="owned-it' + (i.on ? '' : ' off') + (i.flag ? ' flag' : '') + '">' +
        '<input type="checkbox" data-on="' + n + '"' + (i.on ? ' checked' : '') + '>' +
        '<img src="' + i.thumb + '" alt="">' +
        '<img src="' + prof(i.id, i.st) + '" alt="" loading="lazy">' +
        '<span class="nm"><span>' + esc(r.n || ('#' + i.id)) + '</span><span class="sub">' + esc(elName(r.e || '') + ' · ' + (STAGE[i.st] || '') + ' · ' + T('일치 ', 'match ') + Math.round(i.score * 100) + '%') + '</span>';
      if (i.flag) {
        html += '<select data-alt="' + n + '" aria-label="' + T('드래곤 선택', 'Choose dragon') + '">' + i.alts.map(function (a, k) {
          return '<option value="' + k + '"' + (a.id === i.id ? ' selected' : '') + '>' + esc(label(a.id, a.st)) + ' (' + Math.round(a.score * 100) + '%)</option>';
        }).join('') + '</select>';
      }
      html += '</span></label>';
    });
    html += '</div></div>' +
      '<div class="shot-opts">' +
        '<label><input type="radio" name="owned-mode" value="add"' + (mode === 'add' ? ' checked' : '') + '> ' + T('없는 것만 추가', 'Add only new dragons') + '</label>' +
        '<label><input type="radio" name="owned-mode" value="replace"' + (mode === 'replace' ? ' checked' : '') + '> ' + T('스샷 기준으로 교체 (스샷에 없는 드래곤은 목록에서 빠져요)', 'Replace with screenshots (dragons not in them are removed)') + '</label>' +
      '</div>' +
      '<div class="shot-actions"><button type="button" class="btn-gold" id="owned-apply">' + T('선택한 드래곤 보유 목록에 반영', 'Save selected to owned list') + '</button>' +
      '<button type="button" class="btn-white" id="owned-cancel">' + T('취소', 'Cancel') + '</button></div>';
    result.innerHTML = html;
  }

  function renderOwned() {
    var list = owned(), nEl = document.getElementById('owned-n');
    if (nEl) nEl.textContent = list.length ? cnt(list.length) : '';
    if (!list.length) { listEl.innerHTML = '<div class="owned-empty">' + T('등록된 보유 드래곤이 없어요.', 'No owned dragons yet.') + '</div>'; return; }
    var html = '';
    ELEMS.forEach(function (e) {
      var g = list.filter(function (o) { return (BYID[o.id] || {}).e === e; });
      if (!g.length) return;
      g.sort(function (a, b) { return b.st - a.st || String((BYID[a.id] || {}).n).localeCompare(String((BYID[b.id] || {}).n), 'ko'); });
      html += '<div class="owned-el"><h4>' + esc(elName(e)) + ' (' + cnt(g.length) + ')</h4><div class="owned-chips">' + g.map(function (o) {
        var r = BYID[o.id] || {};
        return '<span class="owned-chip"><img src="' + prof(o.id, o.st) + '" alt="" loading="lazy"><span><span>' + esc(r.n || ('#' + o.id)) + '</span> <small>' + esc(STAGE[o.st] || '') + '</small></span>' +
          '<button type="button" data-del="' + o.id + '" title="' + T('빼기', 'Remove') + '" aria-label="' + T('빼기', 'Remove') + '">×</button></span>';
      }).join('') + '</div></div>';
    });
    html += '<div class="owned-tools"><button type="button" class="btn-reset" id="owned-clear">' + T('보유 목록 비우기', 'Clear owned list') + '</button></div>';
    listEl.innerHTML = html;
  }

  function save() {
    if (typeof qSave === 'function') qSave();
    renderOwned();
  }

  listEl.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'owned-clear') {
      if (!confirm(T('보유 드래곤 목록을 모두 비울까요?', 'Clear the whole owned dragon list?'))) return;
      S.ownedDragons = []; save(); return;
    }
    if (b.dataset.del) { var id = +b.dataset.del; S.ownedDragons = owned().filter(function (o) { return o.id !== id; }); save(); }
  });

  result.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.on != null) { items[+t.dataset.on].on = t.checked; renderPreview(); }
    else if (t.dataset.alt != null) { var i = items[+t.dataset.alt], a = i.alts[+t.value]; i.id = a.id; i.st = a.st; i.score = a.score; i.on = true; renderPreview(); }
    else if (t.name === 'owned-mode') mode = t.value;
  });
  result.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'owned-cancel') { items = []; renderPreview(); status.textContent = ''; return; }
    if (b.id !== 'owned-apply') return;
    var pick = {};
    items.forEach(function (i) { if (i.on && (!pick[i.id] || i.st > pick[i.id])) pick[i.id] = i.st; });
    var ids = Object.keys(pick);
    if (!ids.length) { status.textContent = T('선택한 드래곤이 없어요.', 'No dragons selected.'); return; }
    var cur = owned(), added = 0, upd = 0;
    if (mode === 'replace') {
      S.ownedDragons = ids.map(function (id) { return { id: +id, st: pick[id] }; });
      status.textContent = T('보유 목록을 스샷 기준 ' + ids.length + '마리로 바꿨어요.', 'Owned list replaced with ' + cnt(ids.length) + '.');
    } else {
      var have = {}; cur.forEach(function (o) { have[o.id] = o; });
      ids.forEach(function (id) {
        if (!have[id]) { cur.push({ id: +id, st: pick[id] }); added++; }
        else if (pick[id] > have[id].st) { have[id].st = pick[id]; upd++; }
      });
      status.textContent = T(added + '마리 추가' + (upd ? ', ' + upd + '마리 단계 갱신' : '') + '했어요.', 'Added ' + cnt(added) + (upd ? ', updated stage for ' + upd : '') + '.');
    }
    items = []; renderPreview(); save();
  });

  function run(files) {
    files = Array.from(files || []).filter(function (f) { return /^image\//.test(f.type); });
    if (!files.length) return;
    status.textContent = T('인식 데이터 불러오는 중…', 'Loading recognition data…');
    loadDB().then(function () {
      var found = {}, bad = 0, idx = 0, nCells = 0;
      function next() {
        if (idx >= files.length) return done();
        status.textContent = T('읽는 중… ', 'Reading… ') + (idx + 1) + '/' + files.length;
        var f = files[idx++];
        readFile(f).then(function (im) {
          setTimeout(function () {
            var res = analyze(im.data, im.canvas);
            if (!res) bad++;
            else res.cells.forEach(function (c) {
              nCells++;
              var flag = c.score < OK_SCORE;
              var key = flag ? 'f' + c.id : c.id;
              var prev = found[key];
              if (!prev || c.score > prev.score) found[key] = { id: c.id, st: Math.max(c.st, prev ? prev.st : 0), score: c.score, alts: c.alts, thumb: c.thumb, flag: flag, on: !flag };
              else if (c.st > prev.st) prev.st = c.st;
            });
            next();
          }, 0);
        }).catch(function () { bad++; next(); });
      }
      function done() {
        /* 확실한 칸으로 이미 잡힌 드래곤과 같은 '확인 필요' 칸은 뺌 */
        var sure = {}; Object.keys(found).forEach(function (k) { if (!found[k].flag) sure[found[k].id] = 1; });
        items = Object.keys(found).map(function (k) { return found[k]; }).filter(function (i) { return !(i.flag && sure[i.id]); });
        items.sort(function (a, b) { return (b.flag - a.flag) || (b.st - a.st) || (b.score - a.score); });
        renderPreview();
        status.textContent = items.length ? T('드래곤 ' + items.length + '마리를 찾았어요.', 'Found ' + cnt(items.length) + '.') + (bad ? T(' (드래곤 목록을 못 찾은 이미지 ' + bad + '장)', ' (no dragon list found in ' + bad + ' image(s))') : '') :
          T('드래곤 목록을 찾지 못했어요. 던전 입장 화면이나 드래곤 목록 화면을 가로로 캡처해 주세요.', 'No dragon list found. Capture a dungeon entry screen or the dragon list screen in landscape.');
      }
      next();
    }).catch(function () { status.textContent = T('인식 데이터를 불러오지 못했어요. 새로고침 후 다시 해 주세요.', 'Could not load recognition data. Refresh and try again.'); });
  }

  fileIn.addEventListener('change', function () { run(fileIn.files); fileIn.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) { run(e.dataTransfer.files); });

  /* 프리셋 전환 · 초기화 · 불러오기 뒤에도 목록이 맞게 보이도록 renderAll 뒤에 같이 그림 */
  if (typeof window.renderAll === 'function') {
    var orig = window.renderAll;
    window.renderAll = function () { var r = orig.apply(this, arguments); renderOwned(); return r; };
  }
  renderOwned();
  window.DV1OwnedShot = { analyze: analyze, loadDB: loadDB, readFile: readFile };
})();
