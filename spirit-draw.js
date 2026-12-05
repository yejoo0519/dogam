/* spirit-draw.js — 정령 뽑기 시뮬 */
(function () {
  'use strict';
  var S = window.SPIRIT, esc = S.esc;
  var $ = function (id) { return document.getElementById(id); };
  var COST_KEY = 'spirit-draw-cost';
  var SHOW_MAX = 120;

  var state = { type: 'normal', up6: false, n: 10 };
  var acc = {};          // key → { label, draws, grades:{1..6} }
  var spiritCount = {};  // 5·6성 이름 → { look, n }
  var cost = loadCost();

  function loadCost() {
    var d = { normal: { name: '', v: '' }, high: { name: '', v: '' }, premium: { name: '', v: '' } };
    try { var o = JSON.parse(localStorage.getItem(COST_KEY) || '{}'); Object.keys(d).forEach(function (k) { if (o[k]) d[k] = o[k]; }); } catch (_) {}
    return d;
  }
  function saveCost() { try { localStorage.setItem(COST_KEY, JSON.stringify(cost)); } catch (_) {} }

  function gradeTable(type, up6) {
    return type === 'premium' && up6 ? S.PREMIUM_6UP : S.DRAW[type].grades;
  }
  function accKey() { return state.type === 'premium' && state.up6 ? 'premium6' : state.type; }
  function accLabel(k) { return k === 'premium6' ? '최고급 (6성 확률업)' : S.DRAW[k].label; }

  function drawOne(table) {
    var g = table[S.pick(table.map(function (x) { return x[1]; }), Math.random())][0];
    var elemIdx = Math.floor(Math.random() * 6);
    var ls = S.looks(elemIdx, g);
    var look = ls[Math.floor(Math.random() * ls.length)];
    var stats = [];
    for (var i = 0; i < S.slotCount(g); i++) {
      stats.push(S.STATS[S.pick(S.drawStatWeights(g, i), Math.random())].id);
    }
    return { look: look, stats: stats };
  }

  function run() {
    var n = state.n;
    if (!(n >= 1)) return;
    var table = gradeTable(state.type, state.up6);
    var k = accKey();
    var a = acc[k] || (acc[k] = { draws: 0, grades: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 } });
    var res = [], runGrades = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (var i = 0; i < n; i++) {
      var sp = drawOne(table), g = sp.look.grade;
      a.draws++; a.grades[g]++; runGrades[g]++;
      if (g >= 5) {
        var c = spiritCount[sp.look.name] || (spiritCount[sp.look.name] = { look: sp.look, n: 0 });
        c.n++;
      }
      res.push(sp);
    }
    renderLast(res, runGrades);
    renderStats();
  }

  function renderRate() {
    var t = gradeTable(state.type, state.up6);
    $('dr-rate').innerHTML = '<thead><tr><th class="l">등급</th>' + t.map(function (x) { return '<th>' + x[0] + '성</th>'; }).join('') +
      '</tr></thead><tbody><tr><td class="l">공지 확률</td>' + t.map(function (x) { return '<td class="sp-pct">' + S.fmtPct(x[1]) + '</td>'; }).join('') + '</tr></tbody>';
    $('dr-up-wrap').hidden = state.type !== 'premium';
  }

  function renderLast(res, rg) {
    res.sort(function (a, b) { return b.look.grade - a.look.grade; });
    var sum = [6, 5, 4, 3, 2, 1].filter(function (g) { return rg[g]; }).map(function (g) { return g + '성 ' + rg[g].toLocaleString(); }).join(' · ');
    var shown = res.slice(0, SHOW_MAX);
    $('dr-last').innerHTML = '<p class="u-note" style="margin-bottom:10px">' + res.length.toLocaleString() + '회 — ' + sum + '</p>' +
      '<div class="sp-cards">' + shown.map(S.card).join('') + '</div>' +
      (res.length > SHOW_MAX ? '<div class="sp-more">높은 등급순 ' + SHOW_MAX + '마리만 표시 (외 ' + (res.length - SHOW_MAX).toLocaleString() + '마리)</div>' : '');
  }

  function renderStats() {
    var keys = Object.keys(acc);
    if (!keys.length) { $('dr-stats').innerHTML = '<p class="u-note">아직 뽑은 기록이 없습니다.</p>'; return; }
    var html = '';
    var totals = {}; // 재화 이름 → 합계
    keys.forEach(function (k) {
      var a = acc[k], t = k === 'premium6' ? S.PREMIUM_6UP : S.DRAW[k].grades;
      html += '<div class="u-lbl" style="margin-top:14px">' + esc(accLabel(k)) + ' · ' + a.draws.toLocaleString() + '회</div>' +
        '<div class="u-tbl-wrap"><table class="u-tbl"><thead><tr><th class="l">등급</th><th>개수</th><th>실제 비율</th><th>공지 확률</th></tr></thead><tbody>' +
        t.map(function (x) {
          var c = a.grades[x[0]];
          return '<tr><td class="l">' + S.stars(x[0]) + '</td><td class="sp-pct">' + c.toLocaleString() + '</td><td class="sp-pct">' +
            S.fmtPct(c / a.draws) + '</td><td class="sp-pct sp-dim">' + S.fmtPct(x[1]) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      var ck = k === 'premium6' ? 'premium' : k, cv = parseFloat(cost[ck].v);
      if (cv > 0) {
        var nm = cost[ck].name || '재화';
        totals[nm] = (totals[nm] || 0) + cv * a.draws;
      }
    });
    var tn = Object.keys(totals);
    if (tn.length) {
      html = '<div class="u-lbl">총 소모</div><div class="u-row" style="gap:14px">' + tn.map(function (nm) {
        return '<span style="font-size:15px;font-weight:700">' + esc(nm) + ' <span class="sp-pct" style="color:var(--gold)">' + totals[nm].toLocaleString() + '</span></span>';
      }).join('') + '</div>' + html;
    }
    var sc = Object.keys(spiritCount).map(function (nm) { return spiritCount[nm]; })
      .sort(function (a, b) { return b.look.grade - a.look.grade || b.n - a.n; });
    if (sc.length) {
      html += '<div class="u-lbl" style="margin-top:16px">5·6성 정령별 획득</div><div class="sp-looks">' + sc.map(function (c) {
        return '<div class="sp-look"><img src="' + c.look.img + '" alt="" loading="lazy">' + esc(c.look.name) + S.stars(c.look.grade) + '<b>×' + c.n.toLocaleString() + '</b></div>';
      }).join('') + '</div>';
    }
    $('dr-stats').innerHTML = html;
  }

  function renderCost() {
    $('dr-cost').innerHTML = ['normal', 'high', 'premium'].map(function (k) {
      return '<div class="sp-cost-row"><span>' + S.DRAW[k].label + '</span>' +
        '<input type="text" data-k="' + k + '" data-f="name" placeholder="재화 이름 (예: 다이아)" value="' + esc(cost[k].name) + '">' +
        '<input type="number" class="u-num" data-k="' + k + '" data-f="v" min="0" placeholder="1회 비용" value="' + esc(cost[k].v) + '" inputmode="numeric"></div>';
    }).join('');
    $('dr-cost').addEventListener('input', function (e) {
      var el = e.target, k = el.dataset.k;
      if (!k) return;
      cost[k][el.dataset.f] = el.value;
      saveCost(); renderStats();
    });
  }

  function seg(id, fn) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('.u-chip');
      if (!b) return;
      $(id).querySelectorAll('.u-chip').forEach(function (x) { x.classList.toggle('on', x === b); });
      fn(b.dataset.v);
    });
  }

  function init() {
    seg('dr-type', function (v) { state.type = v; renderRate(); });
    seg('dr-n', function (v) { state.n = +v; $('dr-n-custom').value = ''; });
    $('dr-n-custom').addEventListener('input', function () {
      var v = Math.floor(+this.value);
      if (v >= 1) {
        state.n = Math.min(v, 1000000);
        $('dr-n').querySelectorAll('.u-chip').forEach(function (x) { x.classList.remove('on'); });
      }
    });
    $('dr-up6').addEventListener('change', function () { state.up6 = this.checked; renderRate(); });
    $('dr-run').addEventListener('click', run);
    $('dr-reset').addEventListener('click', function () {
      acc = {}; spiritCount = {};
      renderStats();
      $('dr-last').innerHTML = '<p class="u-note">뽑기를 누르면 결과가 나옵니다.</p>';
    });
    renderRate(); renderCost(); renderStats();
  }

  (async function () {
    var ok = false;
    try { ok = !!(typeof getUser === 'function' && getUser()) && await ChamAccess.isAdmin(); } catch (_) {}
    if (!ok) { $('sp-noaccess').hidden = false; return; }
    $('sp-main').hidden = false;
    init();
  })();
})();
