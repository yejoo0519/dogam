/* event-draw.js — 이벤트 뽑기 시뮬: 이벤트(설날·어린이날·추석·크리스마스) × 연도별 확률 전환 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var D = window.EVENT_DRAW;
  var TIER_NAME = {
    xmas: ['장식 구슬', '고급 장식 구슬', '최고급 장식 구슬'],
    kids: ['선물 상자', '고급 선물 상자', '최고급 선물 상자']
  };
  var TIER_IMG = {
    xmas: ['./assets/sim-luck/img_b3c39eb9.jpg', './assets/sim-luck/img_aac37b10.jpg', './assets/sim-luck/img_b7b9aa21.jpg'],
    kids: ['./assets/sim-luck/img_472a6e5b.jpg', './assets/sim-luck/img_8193d297.jpg', './assets/sim-luck/img_e1bd88de.jpg']
  };
  var TL = { N: '일반', H: '고급', B: '최고급' };
  var ev, ver, st;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function roll(pool) {
    var tot = 0, i;
    for (i = 0; i < pool.length; i++) tot += pool[i][2];
    var r = Math.random() * tot;
    for (i = 0; i < pool.length; i++) { r -= pool[i][2]; if (r < 0) return pool[i]; }
    return pool[pool.length - 1];
  }
  function fresh() { return { own: { N: 0, H: 0, B: 0 }, used: 0, gotH: 0, gotB: 0, lv: 0, acc: [], stop: false, tries: 0, ten: 0, hist: [] }; }

  /* ── 선택 ── */
  function renderEvents() {
    $('ed-ev').innerHTML = D.events.map(function (e) {
      var off = !e.versions.length;
      return '<button class="u-chip' + (e === ev ? ' on' : '') + '" data-ev="' + e.id + '"' + (off ? ' disabled title="확률표 정리 중"' : '') + '>' +
        esc(e.label) + '<small>' + esc(e.sub) + '</small></button>';
    }).join('');
  }
  function renderVers() {
    $('ed-ver').innerHTML = ev.versions.map(function (v) {
      return '<button class="u-btn' + (v === ver ? ' on' : '') + '" data-ver="' + v.key + '">' + v.year + '</button>';
    }).join('');
    $('ed-src').innerHTML = esc(ver.title) + ' · <a href="https://www.dragonvillage.net/notice/' + ver.notice + '" target="_blank" rel="noopener">공지 확률표</a>';
  }
  function pickEvent(id) {
    ev = D.events.filter(function (e) { return e.id === id; })[0];
    pickVer(ev.versions[0].key);
  }
  function pickVer(key) {
    ver = ev.versions.filter(function (v) { return v.key === key; })[0];
    st = fresh();
    renderEvents(); renderVers();
    var tier = ev.kind === 'tier';
    $('ed-tier').hidden = !tier; $('ed-level').hidden = tier;
    if (tier) ['N', 'H', 'B'].forEach(function (t, i) { $('ed-name-' + t).textContent = TIER_NAME[ev.id][i]; $('ed-img-' + t).src = TIER_IMG[ev.id][i]; });
    $('ed-res').innerHTML = '';
    $('ed-lv-msg').textContent = '';
    update();
  }

  /* ── 구슬·상자 ── */
  function openTier(t, n) {
    var gm = $('ed-gm').checked;
    if (n === 'all') n = gm ? 10 : st.own[t];
    if (t !== 'N' && !gm) n = Math.min(n, st.own[t]);
    if (!n) return;
    var got = [];
    for (var k = 0; k < n; k++) {
      if (t === 'N') {
        st.used++;
        ver.N.forEach(function (pool, li) { var it = roll(pool); got.push(['N', it]); if (li === 0 && it === pool[0]) { st.own.H++; st.gotH++; } });
      } else if (t === 'H') {
        if (!gm) st.own.H--;
        ver.H.forEach(function (pool, li) { var it = roll(pool); got.push(['H', it]); if (li === 0 && it === pool[0]) { st.own.B++; st.gotB++; } });
      } else {
        if (!gm) st.own.B--;
        got.push(['B', roll(ver.B)]);
      }
    }
    // 다음 단계 구슬/상자는 결과 목록에서 빼고 보유 수량으로만 표시
    got = got.filter(function (g) { return !(g[0] !== 'B' && (g[1] === ver.N[0][0] || g[1] === ver.H[0][0])); });
    showResult(got.map(function (g) { return { tag: TL[g[0]], it: g[1] }; }), n > 1);
  }

  /* ── 복주머니·포춘 쿠키 ── */
  function tryLevel() {
    if (st.stop || st.lv >= 10) return;
    st.tries++;
    var p = ver.succ[st.lv];
    if (Math.random() * 100 < p) {
      var it = roll(ver.L[st.lv]);
      st.lv++;
      st.acc.push({ lv: st.lv, it: it });
      if (st.lv === 10) st.ten++;
      msg('ok', 'Lv.' + st.lv + ' 성공 — ' + it[0] + ' ' + it[1].toLocaleString() + '개');
    } else if (st.lv >= 7) {
      msg('bad', 'Lv.' + (st.lv + 1) + ' 실패 — 모은 보상이 모두 사라졌습니다.');
      st.acc = []; st.lv = 0;
    } else {
      st.stop = true;
      msg('warn', 'Lv.' + (st.lv + 1) + ' 실패 — 수령하기로 모은 보상을 받으세요.');
    }
    update();
  }
  function takeLevel() {
    if (!st.acc.length) return;
    showResult(st.acc.map(function (a) { return { tag: 'Lv.' + a.lv, it: a.it }; }), false);
    msg('ok', 'Lv.' + st.lv + '까지 모은 보상 ' + st.acc.length + '개를 수령했습니다.');
    st.acc = []; st.lv = 0; st.stop = false;
    update();
  }
  function msg(kind, t) { var el = $('ed-lv-msg'); el.className = 'ed-lv-msg ' + kind; el.textContent = t; }

  /* ── 출력 ── */
  function showResult(list, merge) {
    list.forEach(function (r) { st.hist.unshift(r); });
    if (st.hist.length > 300) st.hist.length = 300;
    if (merge) {
      var m = {}, order = [];
      list.forEach(function (r) { var k = r.tag + '|' + r.it[0] + '|' + r.it[1]; if (!m[k]) { m[k] = { r: r, c: 0 }; order.push(k); } m[k].c++; });
      list = order.map(function (k) { return { tag: m[k].r.tag, it: m[k].r.it, c: m[k].c }; });
    }
    $('ed-res').innerHTML = list.length ? list.map(function (r) {
      return '<div class="ed-row"><span class="ed-tag">' + esc(r.tag) + '</span><span class="ed-nm">' + esc(r.it[0]) + '</span>' +
        '<span class="ed-q">' + r.it[1].toLocaleString() + '개' + (r.c > 1 ? ' × ' + r.c : '') + '</span><span class="ed-p">' + r.it[2] + '%</span></div>';
    }).join('') : '';
    update();
  }
  function update() {
    if (ev.kind === 'tier') {
      var gm = $('ed-gm').checked;
      $('ed-own-N').textContent = '사용 ' + st.used.toLocaleString() + '개';
      $('ed-own-H').textContent = '보유 ' + st.own.H + '개';
      $('ed-own-B').textContent = '보유 ' + st.own.B + '개';
      document.querySelectorAll('[data-open="H"]').forEach(function (b) { b.disabled = !gm && !st.own.H; });
      document.querySelectorAll('[data-open="B"]').forEach(function (b) { b.disabled = !gm && !st.own.B; });
      $('ed-s1l').textContent = '사용한 ' + TIER_NAME[ev.id][0]; $('ed-s1').textContent = st.used.toLocaleString() + '개';
      $('ed-s2l').textContent = '고급 / 최고급 획득'; $('ed-s2').textContent = st.gotH + ' / ' + st.gotB;
    } else {
      $('ed-lv').textContent = 'Lv.' + st.lv;
      $('ed-lv-p').textContent = st.lv >= 10 ? '최대 단계 — 수령하기' : st.stop ? '진행 중단 — 수령하기' : '다음 성공 확률 ' + ver.succ[st.lv] + '%';
      $('ed-lv-bar').innerHTML = ver.succ.map(function (p, i) { return '<i class="' + (i < st.lv ? 'on' : '') + '" title="Lv.' + (i + 1) + ' ' + p + '%"><b>' + (i + 1) + '</b>' + p + '%</i>'; }).join('');
      $('ed-try').disabled = st.stop || st.lv >= 10;
      $('ed-take').disabled = !st.acc.length;
      $('ed-lv-acc').innerHTML = st.acc.map(function (a) { return '<div class="ed-row"><span class="ed-tag">Lv.' + a.lv + '</span><span class="ed-nm">' + esc(a.it[0]) + '</span><span class="ed-q">' + a.it[1].toLocaleString() + '개</span><span class="ed-p">' + a.it[2] + '%</span></div>'; }).join('');
      $('ed-s1l').textContent = '열기 시도'; $('ed-s1').textContent = st.tries.toLocaleString() + '회';
      $('ed-s2l').textContent = 'Lv.10 달성'; $('ed-s2').textContent = st.ten + '회';
    }
    $('ed-hist').innerHTML = st.hist.slice(0, 200).map(function (h) {
      return '<div class="history-item"><span><span class="num">' + esc(h.tag) + '</span>' + esc(h.it[0]) + '</span><span>' + h.it[1].toLocaleString() + '개</span></div>';
    }).join('');
  }

  $('ed-ev').addEventListener('click', function (e) { var b = e.target.closest('[data-ev]'); if (b && !b.disabled) pickEvent(b.dataset.ev); });
  $('ed-ver').addEventListener('click', function (e) { var b = e.target.closest('[data-ver]'); if (b) pickVer(b.dataset.ver); });
  document.querySelectorAll('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () { openTier(b.dataset.open, b.dataset.n === 'all' ? 'all' : +b.dataset.n); });
  });
  $('ed-gm').addEventListener('change', update);
  $('ed-try').addEventListener('click', tryLevel);
  $('ed-take').addEventListener('click', takeLevel);
  $('ed-reset').addEventListener('click', function () { pickVer(ver.key); });

  pickEvent(D.events.filter(function (e) { return e.versions.length; })[0].id);
})();
