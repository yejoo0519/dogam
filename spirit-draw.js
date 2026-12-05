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
      title: { img: 'title_gacha_0_kr', w: 226, h: 88 }, stars: [1, 4], cur: ['divine'],
      btns: [
        { n: 1,   cost: ['divine', 500],    img: 'bt_1gacha', l: 208, w: 168, h: 87, st: '28,59,89',  label: '1회 뽑기' },
        { n: 10,  cost: ['divine', 5000],   img: 'bt_2gacha', l: 399, w: 168, h: 87, st: '97,64,33',  label: '10회 뽑기' },
        { n: 100, cost: ['divine', 50000],  img: 'bt_3gacha', l: 589, w: 169, h: 88, st: '92,38,38',  label: '100회 뽑기' }
      ]
    },
    high: {
      deco: { img: 'back_gacha_1', l: 179.3, t: 212.3, w: 621, h: 163 },
      title: { img: 'title_gacha_1_kr', w: 226, h: 89 }, stars: [3, 4], cur: ['dia'],
      btns: [
        { n: 1,   cost: ['dia', 30],     img: 'bt_1gacha', l: 208, w: 168, h: 87, st: '15,56,94', label: '1회 뽑기' },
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
  var lastBtn = null, busy = false, lastRes = [];
  // 우리 속성 순서(땅 불 물 바람 어둠 빛) → 인게임 elemen_N 번호(땅1 물2 불3 바람4 빛5 어둠6)
  var ELEM_ICON = { 1: 1, 2: 3, 3: 2, 4: 4, 5: 6, 6: 5 };
  var SPI = './assets/spirits/';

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
    lastBtn = btn;
    res.sort(function (x, y) { return y.look.grade - x.look.grade; });
    renderLastList(res);
    play(res);
    renderCur(); renderStats();
  }

  // ── 결과 연출 (UI 숨김 → 배경 어둡게 → 하늘색 번쩍 → 결과) ──
  function play(res) {
    busy = true;
    var st = $('pl-stage'), fx = $('pl-fx');
    $('pl-result').hidden = true;
    $('pl-detail').hidden = true;
    st.classList.add('drawing');
    // 최고 등급 연출 색: 6성 노랑 / 5성 하늘 / 4성 이하 하얀 회색
    var top = res.reduce(function (m, sp) { return Math.max(m, sp.look.grade); }, 0);
    fx.style.background = top >= 6 ? '#ffe14a' : top === 5 ? '#00ffff' : '#e8ebef';
    setTimeout(function () { fx.classList.add('on'); }, 300);
    setTimeout(function () {
      renderResult(res);
      $('pl-result').hidden = false;
      fx.classList.remove('on');
      busy = false;
    }, 300 + 350 + 200);
  }
  function closeResult() {
    $('pl-result').hidden = true;
    $('pl-stage').classList.remove('drawing');
  }

  function elemBadge(lk, cls) {
    return '<img class="' + cls + '" src="./assets/spirit-pull/elem_' + ELEM_ICON[lk.elem.id] + '.png" alt="">';
  }
  function optText(g, i, id) { return S.slotValue(g, i, id).replace('+', '+ '); }

  function bigCard(sp) {
    var lk = sp.look, g = lk.grade;
    var stars = '';
    for (var i = 0; i < g; i++) stars += '<img src="./assets/spirit-pull/icon_star.png" alt="">';
    var opts = '';
    for (var k = 0; k < 4; k++) {
      var id = sp.stats[k];
      opts += '<div class="pl-bc-opt" style="left:' + (k % 2 ? 128 : 17) + 'px;top:' + (k < 2 ? 270 : 298) + 'px">' +
        (id ? '<img src="' + S.ICON[S.STAT_BY_ID[id].base] + '" alt=""><span>' + esc(optText(g, k, id)) + '</span>' : '') + '</div>';
    }
    return '<div class="pl-bc"><img class="pl-bc-bg" src="./assets/spirit-pull/' + (g >= 5 ? 'big_card_high' : 'big_card_normal') + '.png" alt="">' +
      '<div class="pl-bc-stars">' + stars + '</div>' +
      '<img class="pl-bc-sp" src="' + lk.img + '" alt="">' + elemBadge(lk, 'pl-bc-el') +
      (lk.bonus ? '<div class="pl-bc-bn"><img src="' + S.ICON[lk.bonus.base] + '" alt="">+' + lk.bonus.v + ' ▲</div>' : '') +
      '<div class="pl-bc-nm">' + esc(lk.name) + '</div>' + opts + '</div>';
  }

  function hexTile(sp, x, y, idx) {
    var lk = sp.look;
    var opts = sp.stats.map(function (id) {
      var s = S.STAT_BY_ID[id];
      return '<span><img src="' + S.ICON[s.base] + '" alt=""><img src="' + SPI + (s.kind === '%' ? 'icon_percent' : 'icon_plus') + '.png" alt=""></span>';
    }).join('');
    return '<div class="pl-hx' + (lk.grade >= 6 ? ' g6' : '') + '" data-idx="' + idx + '" style="left:' + x + 'px;top:' + y + 'px"><img class="pl-hx-bg" src="./assets/spirit-pull/big_element_select.png" alt="">' +
      '<img class="pl-hx-sp" src="' + lk.img + '" alt="">' + elemBadge(lk, 'pl-hx-el') + '<div class="pl-hx-op">' + opts + '</div></div>';
  }

  function renderResult(res) {
    lastRes = res;
    var html;
    if (res.length === 1) {
      html = bigCard(res[0]);
    } else if (res.length <= 11) {
      // 인게임 10+1 배치: 위 5개, 아래 나머지
      var top = res.slice(0, 5), bot = res.slice(5), W = 125;
      html = top.map(function (sp, i) { return hexTile(sp, 400 - (top.length - 1) * W / 2 + i * W - 56, 116, i); }).join('') +
        bot.map(function (sp, i) { return hexTile(sp, 400 - (bot.length - 1) * W / 2 + i * W - 56, 232, 5 + i); }).join('');
    } else {
      html = '<div class="pl-list"><div class="sp-cards">' + res.map(function (sp) { return S.card(sp, true); }).join('') + '</div></div>';
    }
    $('pl-result-in').innerHTML = html;
    $('pl-result').classList.toggle('many', res.length > 11);
  }

  function renderLastList(res) {
    var rg = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    res.forEach(function (sp) { rg[sp.look.grade]++; });
    $('dr-last').innerHTML = '<p class="u-note" style="margin-bottom:10px">' + res.length + '마리 — ' +
      [6, 5, 4, 3, 2, 1].filter(function (g) { return rg[g]; }).map(function (g) { return g + '성 ' + rg[g]; }).join(' · ') + '</p>' +
      '<div class="sp-cards">' + res.map(function (sp) { return S.card(sp, true); }).join('') + '</div>';
  }

  // ── 화면 ──────────────────────────────────────────────
  function renderBody() {
    var T = TYPES[state.type], d = T.deco, ti = T.title;
    var html = '<img class="pl-abs" src="' + A + d.img + '.png" style="left:' + d.l + 'px;top:' + d.t + 'px;width:' + d.w + 'px;height:' + d.h + 'px" alt="">' +
      '<img class="pl-abs" src="' + A + ti.img + '.png" style="left:' + (485 - ti.w / 2) + 'px;top:132px;width:' + ti.w + 'px;height:' + ti.h + 'px" alt="">' ;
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
      if (b && !busy) run(TYPES[state.type].btns[+b.dataset.i]);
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
    $('pl-retry').addEventListener('click', function () { if (lastBtn && !busy) run(lastBtn); });
    $('pl-x').addEventListener('click', closeResult);
    // 10회·10+1회 결과에서 정령을 누르면 상세 카드
    $('pl-result-in').addEventListener('click', function (e) {
      var t = e.target.closest('.pl-hx[data-idx]');
      if (!t) return;
      $('pl-detail-in').innerHTML = bigCard(lastRes[+t.dataset.idx]);
      $('pl-detail').hidden = false;
    });
    $('pl-detail-close').addEventListener('click', function () { $('pl-detail').hidden = true; });
    $('dr-reset').addEventListener('click', function () {
      acc = {}; used = {}; renderCur(); renderStats();
      $('dr-last').innerHTML = '<p class="u-note">뽑기를 하면 나온 정령과 옵션이 여기에 정리됩니다.</p>';
    });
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
