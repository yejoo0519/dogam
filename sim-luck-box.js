var __DVR=/\/(en|ja)\//.test(location.pathname)?'../':'./';
/* sim-luck-box.js — 행운의 상자: 인게임 화면 배치 (800×480) + 결과 칸 + 확률 정보 팝업
   뽑기 자체는 sim-luck.js의 bDrawOne / bDrawTen (ITEMS 확률표) 그대로 사용 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var AURA = { '블라드': 1, '마누스': 1, '커스리퍼': 1, '니드호그': 1 };   // 획득 시 오라
  var keys = 0, lastN = 1, last = [];

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function icon(name) {
    var p = window.LB_IMG ? window.LB_IMG(name) : null;
    if (!p) return null;
    // 드래곤은 알 이미지로 (인게임 보상 칸처럼)
    if (p.indexOf('dragon/') === 0) p = p.replace(/\/profile\/\d+\.png$/, '/profile/1.png');
    return __DVR + p;
  }
  // 보상 드래곤 속성별 칸 색
  var EL = { '땅': 'earth', '물': 'water', '불': 'fire', '바람': 'wind', '빛': 'light', '어둠': 'dark', '여명': 'dawn', '황혼': 'dusk', '악몽': 'night' };
  function tile(h, x, y, i) {
    var src = icon(h.name), aura = AURA[h.name];
    var el = window.LB_ELEM ? EL[window.LB_ELEM(h.name)] : null;
    return '<div class="lk-tile' + (el ? ' el-' + el : '') + (aura ? ' aura' : '') + '"' + (i != null ? ' data-i="' + i + '"' : '') + ' style="left:' + x + 'px;top:' + y + 'px" title="' + esc(h.name) + '">' +
      (aura ? '<img class="lk-rays" src="' + __DVR + 'assets/lucky-box/effect.png" alt="">' : '') +
      '<div class="lk-tile-in">' + (src ? '<img src="' + src + '" alt="">' : '<span class="lk-tile-nm">' + esc(h.name) + '</span>') +
      '<b>x' + h.qty + '</b></div></div>';
  }
  function open(n) {
    lastN = n;
    if (n === 1) window.bDrawOne(); else window.bDrawTen();
    keys += n;
    var got = window.bHist ? window.bHist.slice(0, n).reverse() : [];
    // bHist는 let이라 window에 없을 수 있음 → b-history에서 읽기
    if (!got.length) got = readHist(n);
    last = got;
    var html = '';
    var one = n === 1;
    $('lk-res').classList.toggle('one', one);
    $('lk-res-t').textContent = one ? '행운의 상자 에서 아이템을 획득하였습니다.' : '수령한 보상은 우편함으로 지급됩니다.';
    if (one) {
      var h = got[0], src = icon(h.name);
      html = '<div class="lk-one-nm">' + esc(h.name) + ' x' + h.qty + '</div><div class="lk-one" data-i="0">' +
        '<img class="lk-rays" src="' + __DVR + 'assets/lucky-box/effect.png" alt="">' +
        (src ? '<img class="lk-one-img" src="' + src + '" alt="">' : '<div class="lk-one-txt">' + esc(h.name) + '</div>') + '</div>';
    }
    else got.forEach(function (h, i) { html += tile(h, 163 + (i % 5) * 96, 117 + Math.floor(i / 5) * 96, i); });
    $('lk-grid').innerHTML = html;
    $('lk-res').hidden = false;
  }
  function detail(h) {
    var el = window.LB_ELEM ? window.LB_ELEM(h.name) : null;
    var full = window.LB_IMG ? window.LB_IMG(h.name) : null;
    var pr = 0;
    (window.LUCKY_ITEMS || []).forEach(function (it) { if (it.name === h.name && it.qty === h.qty) pr += it.prob; });
    var rows = '<div class="lk-det-row"><span>수량</span><b>x' + h.qty + '</b></div>' +
      (el ? '<div class="lk-det-row"><span>속성</span><b>' + esc(el) + '</b></div>' : '') +
      '<div class="lk-det-row"><span>확률</span><b>' + (pr ? pr.toFixed(4) + '%' : '-') + '</b></div>' +
      (AURA[h.name] ? '<div class="lk-det-row"><span>구분</span><b>한정 드래곤</b></div>' : '');
    var card = tile(h, 0, 0).replace(' style="left:0px;top:0px"', '');
    var adult = full && full.indexOf('dragon/') === 0 ? '<img class="lk-det-big" src="' + __DVR + full + '" alt="">' : '';
    $('lk-det-box').innerHTML = '<div>' + card + adult + '</div><div class="lk-det-i"><div class="lk-det-nm">' + esc(h.name) + '</div>' + rows + '</div>';
    $('lk-det').hidden = false;
  }
  function readHist(n) {
    var rows = Array.prototype.slice.call(document.querySelectorAll('#b-history .history-item')).slice(0, n).reverse();
    return rows.map(function (r) {
      var nm = r.firstElementChild.lastChild.nodeValue.trim();
      var q = parseInt(r.lastElementChild.textContent, 10) || 1;
      return { name: nm, qty: q };
    });
  }
  function table(q) {
    var rows = (window.LUCKY_ITEMS || []).filter(function (it) { return !q || it.name.replace(/\s/g, '').indexOf(q.replace(/\s/g, '')) >= 0; });
    var half = Math.ceil(rows.length / 2);
    var col = function (list) {
      return '<table><thead><tr><th>획득 아이템</th><th>수량</th><th>확률</th></tr></thead><tbody>' +
        list.map(function (it) { return '<tr><td>' + esc(it.name) + '</td><td>' + it.qty + '</td><td>' + it.prob.toFixed(4) + '%</td></tr>'; }).join('') + '</tbody></table>';
    };
    $('lk-table').innerHTML = rows.length ? '<div class="lk-cols">' + col(rows.slice(0, half)) + col(rows.slice(half)) + '</div>' : '<p class="lk-none">검색 결과가 없습니다.</p>';
  }
  function fit() { $('lk-stage').style.transform = 'scale(' + ($('lk-wrap').clientWidth / 800) + ')'; }

  document.querySelectorAll('#lk-stage .lk-obtn[data-n]').forEach(function (b) {
    b.addEventListener('click', function () { open(+b.dataset.n); });
  });
  $('lk-grid').addEventListener('click', function (e) {
    var t = e.target.closest('[data-i]');
    if (t && last[+t.dataset.i]) detail(last[+t.dataset.i]);
  });
  $('lk-det').addEventListener('click', function (e) { if (!e.target.closest('.lk-det-box')) $('lk-det').hidden = true; });
  $('lk-again').addEventListener('click', function () { open(lastN); });
  $('lk-stop').addEventListener('click', function () { $('lk-res').hidden = true; });
  $('lk-info-btn').addEventListener('click', function () { $('lk-search').value = ''; table(''); $('lk-pop').hidden = false; });
  $('lk-pop-x').addEventListener('click', function () { $('lk-pop').hidden = true; });
  $('lk-pop').addEventListener('click', function (e) { if (e.target === $('lk-pop')) $('lk-pop').hidden = true; });
  $('lk-search').addEventListener('input', function () { table(this.value.trim()); });
  var origReset = window.bReset;
  window.bReset = function () { origReset(); keys = 0; $('lk-res').hidden = true; };
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe($('lk-wrap')); else window.addEventListener('resize', fit);
})();
