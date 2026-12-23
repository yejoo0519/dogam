var __DVR=/\/(en|ja)\//.test(location.pathname)?'../':'./';
/* guild-draw.js — 길드 뽑기(메달 상점): 인게임 화면 배치 (800×480) + REWARD 결과 칸 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var D = window.GUILD_DRAW, A = __DVR + 'assets/guild-draw/', L = /\/en\//.test(location.pathname) ? '_en' : '';
  var total = D.items.reduce(function (s, it) { return s + it[2]; }, 0);
  var cur = 0, lastN = 1, cnt = 0, hist = [];

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function roll() {
    var r = Math.random() * total, i, d = D.dragons[cur], it;
    for (i = 0; i < D.items.length - 1; i++) { r -= D.items[i][2]; if (r < 0) break; }
    it = D.items[i];
    return { name: it[0].replace('{d}', d.name), qty: it[1], img: __DVR + (d[it[3]] || it[3]), small: it[3] === 'egg' || /evolgon/.test(it[3]), rare: !!it[4] };
  }
  // 칸 중심 좌표 (인게임 화면 기준)
  function cell(h, x, y) {
    return '<div class="gd-cell" style="left:' + x + 'px;top:' + y + 'px" title="' + esc(h.name) + ' x' + h.qty + '">' +
      (h.rare ? '<img class="gd-glow" src="' + A + 'glow.webp" alt="">' : '') +
      '<img class="gd-tile" src="' + A + 'tile.webp" alt=""><img class="gd-item' + (h.small ? ' s' : '') + '" src="' + h.img + '" alt="' + esc(h.name) + '"><b>x' + h.qty + '</b></div>';
  }
  function draw(n) {
    var got = [], html = '', i;
    lastN = n;
    for (i = 0; i < n; i++) { got.push(roll()); cnt++; hist.unshift({ no: cnt, it: got[i] }); }
    if (hist.length > 300) hist.length = 300;
    if (n === 1) html = cell(got[0], 400, 220);
    else for (i = 0; i < n; i++) html += cell(got[i], 195.6 + (i % 5) * 102.2, 169.4 + Math.floor(i / 5) * 100);
    $('gd-grid').innerHTML = html;
    $('gd-res').hidden = false;
    stats();
  }
  function stats() {
    $('gd-count').textContent = cnt.toLocaleString() + '회';
    $('gd-cost').textContent = (cnt * D.cost).toLocaleString() + (L ? '' : '개');
    $('gd-history').innerHTML = hist.slice(0, 100).map(function (h) {
      return '<div class="history-item"><span><span class="num">#' + h.no + '</span><img class="lb-ic" src="' + h.it.img + '" alt="" loading="lazy">' +
        '<span' + (h.it.rare ? ' class="gd-rare"' : '') + '>' + esc(h.it.name) + '</span></span><span>x' + h.it.qty + '</span></div>';
    }).join('');
  }
  function pick(i) {
    cur = i;
    document.querySelectorAll('.gd-tab').forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', String(k === i)); });
    $('gd-banner').src = A + 'banner' + (i + 1) + L + '.webp';
  }
  function fit() { $('gd-stage').style.transform = 'scale(' + ($('gd-wrap').clientWidth / 800) + ')'; }

  document.querySelectorAll('.gd-tab').forEach(function (b, i) { b.addEventListener('click', function () { pick(i); }); });
  document.querySelectorAll('.gd-buy').forEach(function (b) { b.addEventListener('click', function () { draw(+b.dataset.n); }); });
  $('gd-again').addEventListener('click', function () { draw(lastN); });
  $('gd-stop').addEventListener('click', function () { $('gd-res').hidden = true; });
  $('gd-reset').addEventListener('click', function () { cnt = 0; hist = []; $('gd-res').hidden = true; stats(); });
  ['tile', 'glow', 'banner2' + L, 'banner3' + L].forEach(function (n) { new Image().src = A + n + '.webp'; });   // 처음 뽑을 때 늦게 뜨지 않게
  stats();
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe($('gd-wrap')); else window.addEventListener('resize', fit);
})();
