/* spirit-draw.js — 정령 뽑기 시뮬 (인게임 정령 뽑기 화면 배치: RenewalSpiritMain/SpiritPullLayer, 800×480) */
(function () {
  'use strict';
  var S = window.SPIRIT, esc = S.esc;
  var $ = function (id) { return document.getElementById(id); };
  var A = './assets/spirit-pull/';

  var CUR = {
    divine:  { icon: 'divine_stone' },
    nticket: { icon: 'normal_ticket' },
    dia:     { icon: 'dia' },
    hticket: { icon: 'high_ticket' },
    gold:    { icon: 'gold_dia' }
  };
  var TYPES = {
    normal: {
      deco: { img: 'back_gacha_0', l: 196, t: 203, w: 604, h: 160 },
      title: { img: 'title_gacha_0_kr', w: 226, h: 88 }, stars: [1, 4], cur: ['divine', 'nticket'],
      btns: [
        { n: 1,   cost: ['nticket', 1],     img: 'bt_1gacha', l: 208, w: 168, h: 87, st: '28,59,89',  label: '1회 뽑기' },
        { n: 10,  cost: ['divine', 5000],   img: 'bt_2gacha', l: 399, w: 168, h: 87, st: '97,64,33',  label: '10회 뽑기' },
        { n: 100, cost: ['divine', 50000],  img: 'bt_3gacha', l: 589, w: 169, h: 88, st: '92,38,38',  label: '100회 뽑기' }
      ]
    },
    high: {
      deco: { img: 'back_gacha_1', l: 179.3, t: 212.3, w: 621, h: 163 },
      title: { img: 'title_gacha_1_kr', w: 226, h: 89 }, stars: [3, 4], cur: ['dia', 'hticket'],
      btns: [
        { n: 1,   cost: ['hticket', 1],  img: 'bt_1gacha', l: 208, w: 168, h: 87, st: '15,56,94', label: '1회 뽑기' },
        { n: 10,  cost: ['dia', 300],    img: 'bt_2gacha', l: 399, w: 168, h: 87, st: '64,26,0',  label: '10회 뽑기' },
        { n: 100, cost: ['dia', 3000],   img: 'bt_3gacha', l: 589, w: 169, h: 88, st: '56,5,0',   label: '100회 뽑기' }
      ]
    },
    premium: {
      deco: { img: 'back_gacha_2', l: 179.5, t: 181, w: 621, h: 212 },
      title: { img: 'title_gacha_2_kr', w: 273, h: 87 }, stars: [4, 6], cur: ['gold'],
      btns: [
        { n: 1,  cost: ['gold', 100],  img: 'bt_2gacha', l: 280, w: 168, h: 87, st: '64,26,0', label: '1회 뽑기' },
        { n: 11, cost: ['gold', 1000], img: 'bt_3gacha', l: 514, w: 169, h: 88, st: '56,5,0',  label: '10+1회 뽑기' }
      ]
    }
  };

  var state = { type: 'premium', up6: false };
  var acc = {};   // key → { draws, grades }
  var used = {};  // 재화 → 사용량

  function gradeTable() { return state.type === 'premium' && state.up6 ? S.PREMIUM_6UP : S.DRAW[state.type].grades; }
  function accKey() { return state.type === 'premium' && state.up6 ? 'premium6' : state.type; }
  function accLabel(k) { return k === 'premium6' ? '최고급 (6성 확률업)' : S.DRAW[k].label; }
  function icon(c) { return A + CUR[c].icon + '.png'; }

  function drawOne(table) {
    var g = table[S.pick(table.map(function (x) { return x[1]; }), Math.random())][0];
    var ls = S.looks(Math.floor(Math.random() * 6), g);
    var look = ls[Math.floor(Math.random() * ls.length)];
    var stats = [];
    for (var i = 0; i < S.slotCount(g); i++) stats.push(S.STATS[S.pick(S.drawStatWeights(g, i), Math.random())].id);
    return { look: look, stats: stats };
  }

  function run(btn) {
    var table = gradeTable(), k = accKey();
    var a = acc[k] || (acc[k] = { draws: 0, grades: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 } });
    var res = [], rg = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (var i = 0; i < btn.n; i++) {
      var sp = drawOne(table);
      a.draws++; a.grades[sp.look.grade]++; rg[sp.look.grade]++;
      res.push(sp);
    }
    used[btn.cost[0]] = (used[btn.cost[0]] || 0) + btn.cost[1];
    res.sort(function (x, y) { return y.look.grade - x.look.grade; });
    $('pl-res-t').textContent = btn.label.replace(' 뽑기', '') + ' 결과 — ' +
      [6, 5, 4, 3, 2, 1].filter(function (g) { return rg[g]; }).map(function (g) { return g + '성 ' + rg[g]; }).join(' · ');
    $('pl-res-cards').innerHTML = res.map(function (sp) { return S.card(sp, true); }).join('');
    $('pl-res').hidden = false;
    $('pl-res').querySelector('.pl-pop-bd').scrollTop = 0;
    renderCur(); renderStats();
  }

  // ── 화면 ──────────────────────────────────────────────
  function renderBody() {
    var T = TYPES[state.type], d = T.deco, ti = T.title;
    var html = '<img class="pl-abs" src="' + A + d.img + '.png" style="left:' + d.l + 'px;top:' + d.t + 'px;width:' + d.w + 'px;height:' + d.h + 'px" alt="">' +
      '<img class="pl-abs" src="' + A + ti.img + '.png" style="left:' + (485 - ti.w / 2) + 'px;top:132px;width:' + ti.w + 'px;height:' + ti.h + 'px" alt="">' +
      '<div class="pl-star" style="left:426px;top:226px"><img src="' + A + 'icon_star.png" alt=""><b>' + T.stars[0] + '</b></div>' +
      '<div class="pl-tilde" style="left:470px;top:232px">~</div>' +
      '<div class="pl-star" style="left:495px;top:226px"><img src="' + A + 'icon_star.png" alt=""><b>' + T.stars[1] + '</b></div>';
    T.btns.forEach(function (b, i) {
      html += '<button class="pl-btn" data-i="' + i + '" style="left:' + b.l + 'px;top:' + (480 - 23 - b.h) + 'px;width:' + b.w + 'px;height:' + b.h + 'px">' +
        '<img src="' + A + b.img + '.png" alt="">' +
        '<span class="pl-price"><img src="' + icon(b.cost[0]) + '" alt="">x' + b.cost[1] + '</span>' +
        '<span class="pl-lbl" style="--st:rgb(' + b.st + ')">' + esc(b.label) + '</span></button>';
    });
    $('pl-body').innerHTML = html;
    document.querySelectorAll('.pl-tab').forEach(function (t) {
      var on = t.dataset.type === state.type;
      t.classList.toggle('on', on);
      if (on) $('pl-hl').style.top = (parseFloat(t.style.top) + 35.5 - 44.5) + 'px';
    });
    $('pl-up').hidden = state.type !== 'premium';
    renderCur();
  }

  function renderCur() {
    $('pl-cur').innerHTML = TYPES[state.type].cur.map(function (c) {
      return '<div class="pl-cur-bar"><img src="' + icon(c) + '" alt=""><b>' + (used[c] || 0).toLocaleString() + '</b></div>';
    }).join('');
  }

  function renderRate() {
    var t = gradeTable();
    $('pl-rate-t').textContent = accLabel(accKey()) + ' 확률';
    $('pl-rate-tbl').innerHTML = t.map(function (x) {
      return '<tr><td>' + S.stars(x[0]) + '</td><td>' + S.fmtPct(x[1]) + '</td></tr>';
    }).join('');
  }

  function renderStats() {
    var keys = Object.keys(acc);
    if (!keys.length) { $('dr-stats').innerHTML = '<p class="u-note">아직 뽑은 기록이 없습니다.</p>'; return; }
    var html = '<div class="u-lbl">총 소모</div><div class="u-row" style="gap:16px">' + Object.keys(used).map(function (c) {
      return '<span class="pl-used"><img src="' + icon(c) + '" alt=""><span class="sp-pct">' + used[c].toLocaleString() + '</span></span>';
    }).join('') + '</div>';
    keys.forEach(function (k) {
      var a = acc[k], t = k === 'premium6' ? S.PREMIUM_6UP : S.DRAW[k].grades;
      html += '<div class="u-lbl" style="margin-top:14px">' + esc(accLabel(k)) + ' · ' + a.draws.toLocaleString() + '마리</div>' +
        '<div class="u-tbl-wrap"><table class="u-tbl"><thead><tr><th class="l">등급</th><th>개수</th><th>실제 비율</th><th>공지 확률</th></tr></thead><tbody>' +
        t.map(function (x) {
          var c = a.grades[x[0]];
          return '<tr><td class="l">' + S.stars(x[0]) + '</td><td class="sp-pct">' + c.toLocaleString() + '</td><td class="sp-pct">' +
            S.fmtPct(c / a.draws) + '</td><td class="sp-pct sp-dim">' + S.fmtPct(x[1]) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    });
    $('dr-stats').innerHTML = html;
  }

  function fit() {
    var w = $('pl-wrap').clientWidth;
    $('pl-stage').style.transform = 'scale(' + (w / 800) + ')';
  }

  function init() {
    document.querySelectorAll('.pl-tab').forEach(function (t) {
      t.addEventListener('click', function () { state.type = t.dataset.type; renderBody(); });
    });
    $('pl-body').addEventListener('click', function (e) {
      var b = e.target.closest('.pl-btn');
      if (b) run(TYPES[state.type].btns[+b.dataset.i]);
    });
    $('pl-up').addEventListener('click', function (e) {
      e.preventDefault();
      state.up6 = !state.up6;
      $('pl-up-box').classList.toggle('on', state.up6);
    });
    $('pl-help').addEventListener('click', function () { renderRate(); $('pl-rate').hidden = false; });
    $('pl-stage').addEventListener('click', function (e) {
      var c = e.target.closest('[data-close]');
      if (c) $(c.dataset.close).hidden = true;
    });
    $('dr-reset').addEventListener('click', function () { acc = {}; used = {}; renderCur(); renderStats(); });
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe($('pl-wrap'));
    else window.addEventListener('resize', fit);
    renderBody(); renderStats();
  }

  (async function () {
    var ok = false;
    try { ok = !!(typeof getUser === 'function' && getUser()) && await ChamAccess.isAdmin(); } catch (_) {}
    if (!ok) { $('sp-noaccess').hidden = false; return; }
    $('sp-main').hidden = false;
    init();
  })();
})();
