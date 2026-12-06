/* dragon-draw.js — 드래곤 뽑기(픽업 / 프리미엄): 인게임 화면 배치 (800×480) + 결과 알 칸 + 드래곤 카드 + 확률 정보 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var P = window.DRAW_POOLS;
  var mode = 'pickup', lastN = 1, last = [];
  var cnt = 0, dia = 0, pickDraws = 0, hist = [];
  var badge = { pick: 0, ss: 0, s: 0 };
  var EL = { '땅': 'earth', '물': 'water', '불': 'fire', '바람': 'wind', '빛': 'light', '어둠': 'dark', '여명': 'dawn', '황혼': 'dusk', '악몽': 'night' };
  var ELI = { '땅': 1, '물': 2, '불': 3, '바람': 4, '빛': 5, '어둠': 6 };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function img(name, stage) {
    var p = window.LB_IMG ? window.LB_IMG(name) : null;
    if (!p) return null;
    if (stage && p.indexOf('dragon/') === 0) p = p.replace(/\/profile\/\d+\.png$/, stage === 'adult' ? '/adult.png' : '/profile/' + stage + '.png');
    return './' + p;
  }
  function elem(name) { return window.LB_ELEM ? window.LB_ELEM(name) : null; }

  function roll(pool) {
    var r = Math.random() * pool.total, acc = 0;
    for (var i = 0; i < pool.length; i++) { acc += pool[i].w; if (r < acc) return pool[i]; }
    return pool[pool.length - 1];
  }

  function tile(it, x, y, i) {
    var el = EL[elem(it.name)], src = img(it.name, 1);
    return '<div class="lk-tile' + (el ? ' el-' + el : '') + '" data-i="' + i + '" style="left:' + x + 'px;top:' + y + 'px" title="' + esc(it.name) + '">' +
      '<div class="lk-tile-in">' + (src ? '<img src="' + src + '" alt="" onerror="this.onerror=null;this.src=this.src.replace(/\\/1\\.png$/,\'/4.png\')">' : '<span class="lk-tile-nm">' + esc(it.name) + '</span>') + '</div></div>';
  }
  function card(it, withOk) {
    var e = elem(it.name), src = img(it.name, 'adult');
    return '<div class="dd-card">' +
      '<div class="dd-card-hd">' + esc(it.name) + '</div>' +
      '<div class="dd-card-img">' + (src ? '<img src="' + src + '" alt="">' : '') +
      (ELI[e] ? '<img class="dd-card-el" src="./assets/spirit-pull/elem_' + ELI[e] + '.png" alt="' + esc(e) + '">' : '') + '</div>' +
      '<div class="dd-card-row"><span>속성</span><b>' + esc(e || '-') + '</b></div>' +
      '<div class="dd-card-row"><span>확률</span><b>' + it.prob.toFixed(4) + '%</b></div>' +
      (it.pickup ? '<div class="dd-card-row"><span>구분</span><b class="pk">픽업 드래곤</b></div>' : '') +
      '</div>' + (withOk ? '<button class="dd-ok" id="dd-ok" type="button"><img src="./assets/dragon-draw/bt_blue.png" alt=""><span>확인</span></button>' : '');
  }

  function draw(n) {
    lastN = n;
    var pool = P[mode].pool, got = [];
    for (var i = 0; i < n; i++) {
      var it = roll(pool); got.push(it);
      cnt++; hist.unshift({ no: cnt, it: it, mode: mode });
      if (it.pickup) badge.pick++;
      if (it.grade === 'SS') badge.ss++; else if (it.grade === 'S') badge.s++;
    }
    if (hist.length > 300) hist.length = 300;
    dia += n === 1 ? 100 : 1000;
    if (mode === 'pickup') pickDraws += n;
    last = got;
    var html = '';
    if (n === 1) html = '<div class="dd-one"><img class="dd-one-glow" src="./assets/dragon-draw/glow_rotate.png" alt="">' + card(got[0]) + '</div>';
    else got.forEach(function (it, j) {
      html += j < 5 ? tile(it, 162 + j * 93, 151, j) : tile(it, 111 + (j - 5) * 93, 238, j);
    });
    $('lk-grid').innerHTML = html;
    $('lk-res').classList.toggle('one', n === 1);
    $('lk-res').hidden = false;
    stats();
  }

  function stats() {
    $('dd-count').textContent = cnt.toLocaleString() + '회';
    $('dd-cost').textContent = dia.toLocaleString() + '개';
    var g = pickDraws % 100;
    $('dd-gauge-fill').style.width = g + '%';
    $('dd-gauge-t').textContent = g + ' / 100';
    var pk = P.pickup.pickup;
    $('dd-counter').innerHTML = [[pk, badge.pick], ['SS 등급', badge.ss], ['S 등급', badge.s]].map(function (b) {
      return '<div class="counter-badge"><span class="badge-name">' + esc(b[0]) + '</span><span style="color:#bbb;font-size:11px;">총</span><span class="badge-count">' + b[1] + '회</span></div>';
    }).join('');
    $('dd-history').innerHTML = hist.slice(0, 100).map(function (h) {
      var c = h.it.pickup ? ' style="color:#fbbf24;font-weight:700"' : h.it.grade === 'SS' ? ' style="color:#c084fc"' : h.it.grade === 'S' ? ' style="color:#60a5fa"' : '';
      return '<div class="history-item"><span><span class="num">#' + h.no + '</span><span' + c + '>' + esc(h.it.name) + '</span></span><span>' + (h.mode === 'pickup' ? '픽업' : '프리미엄') + '</span></div>';
    }).join('');
  }

  function setMode(m) {
    mode = m;
    document.querySelectorAll('.dd-tab[data-mode]').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === m); });
    $('dd-pick').hidden = m !== 'pickup';
    $('dd-prem').hidden = m !== 'premium';
    $('lk-res').hidden = true;
  }

  function table(q) {
    var rows = P[mode].pool.filter(function (it) { return !q || it.name.replace(/\s/g, '').indexOf(q.replace(/\s/g, '')) >= 0; });
    var half = Math.ceil(rows.length / 2);
    var col = function (list) {
      return '<table><thead><tr><th>아이템</th><th>확률</th></tr></thead><tbody>' +
        list.map(function (it) { return '<tr><td>' + esc(it.name) + '</td><td>' + it.prob.toFixed(4) + '%</td></tr>'; }).join('') + '</tbody></table>';
    };
    $('lk-table').innerHTML = rows.length ? '<div class="lk-cols">' + col(rows.slice(0, half)) + col(rows.slice(half)) + '</div>' : '<p class="lk-none">검색 결과가 없습니다.</p>';
  }
  function fit() { $('lk-stage').style.transform = 'scale(' + ($('lk-wrap').clientWidth / 800) + ')'; }

  var egg = img(P.pickup.pickup, 1);
  if (egg) $('dd-gegg').src = egg;
  document.querySelectorAll('.dd-tab[data-mode]').forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
  document.querySelectorAll('.dd-buy').forEach(function (b) { b.addEventListener('click', function () { draw(+b.dataset.n); }); });
  $('lk-again').addEventListener('click', function () { draw(lastN); });
  $('lk-res').addEventListener('click', function (e) {
    var t = e.target.closest('.lk-tile[data-i]');
    if (t && last[+t.dataset.i]) { $('dd-card').innerHTML = card(last[+t.dataset.i], true); $('lk-det').hidden = false; return; }
    if (e.target === $('lk-res') || e.target === $('lk-grid')) $('lk-res').hidden = true;   // 빈 곳 누르면 결과 닫기
  });
  $('lk-det').addEventListener('click', function (e) { if (e.target.closest('#dd-ok') || !e.target.closest('.dd-card')) $('lk-det').hidden = true; });
  $('lk-info-btn').addEventListener('click', function () { $('lk-pop-title').textContent = P[mode].label; $('lk-search').value = ''; table(''); $('lk-pop').hidden = false; });
  $('lk-pop-x').addEventListener('click', function () { $('lk-pop').hidden = true; });
  $('lk-pop').addEventListener('click', function (e) { if (e.target === $('lk-pop')) $('lk-pop').hidden = true; });
  $('lk-search').addEventListener('input', function () { table(this.value.trim()); });
  $('dd-reset').addEventListener('click', function () {
    cnt = 0; dia = 0; pickDraws = 0; hist = []; badge = { pick: 0, ss: 0, s: 0 }; $('lk-res').hidden = true; stats();
  });
  stats();
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe($('lk-wrap')); else window.addEventListener('resize', fit);
})();
