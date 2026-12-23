var __DVR=/\/(en|ja)\//.test(location.pathname)?'../':'./';
/* event-draw.js — 이벤트 뽑기 시뮬: 이벤트(설날·어린이날·추석·크리스마스) × 연도별 확률 전환, 인게임 화면 재현 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var D = window.EVENT_DRAW, IMG = window.ED_IMG || {};
  var A = __DVR+'assets/event-draw/';
  var TIER_NAME = {
    xmas: ['일반 장식 구슬', '고급 장식 구슬', '최고급 장식 구슬'],
    kids: ['선물 상자', '고급 선물 상자', '최고급 선물 상자']
  };
  var TL = { N: '일반', H: '고급', B: '최고급' };
  var ev, ver, st, toastT;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function roll(pool) {
    var tot = 0, i;
    for (i = 0; i < pool.length; i++) tot += pool[i][2];
    var r = Math.random() * tot;
    for (i = 0; i < pool.length; i++) { r -= pool[i][2]; if (r < 0) return pool[i]; }
    return pool[pool.length - 1];
  }
  function fresh() { return { own: { N: 0, H: 0, B: 0 }, used: 0, gotH: 0, gotB: 0, lv: 0, acc: [], stop: false, ok: false, lastIt: null, tries: 0, ten: 0, bOpen: 0, l10: 0, hist: [] }; }
  function icon(name, cls) {
    var src = IMG[name];
    return src ? '<img class="' + (cls || 'es-ic') + '" src="' + __DVR + src + '" alt="">' : '<span class="' + (cls || 'es-ic') + ' es-noimg">' + esc(name) + '</span>';
  }
  function qty(it) { return it[1] > 1 ? ' x' + it[1].toLocaleString() : ' x1'; }

  /* ── 선택 ── */
  function renderEvents() {
    $('ed-ev').innerHTML = D.events.map(function (e) {
      var off = !e.versions.length;
      return '<button class="u-chip' + (e === ev ? ' on' : '') + '" data-ev="' + e.id + '"' + (off ? ' disabled' : '') + '>' +
        esc(e.label) + '<small>' + esc(e.sub) + '</small></button>';
    }).join('');
  }
  function renderVers() {
    $('ed-ver').innerHTML = ev.versions.map(function (v) {
      return '<button class="u-btn' + (v === ver ? ' on' : '') + '" data-ver="' + v.key + '">' + esc(v.label || v.year) + '</button>';
    }).join('');
    $('ed-src').innerHTML = esc(ver.title) + (ver.notice ? ' · <a href="https://www.dragonvillage.net/notice/' + ver.notice + '" target="_blank" rel="noopener">공지 확률표</a>' : '');
  }
  function pickEvent(id) {
    ev = D.events.filter(function (e) { return e.id === id; })[0];
    pickVer(ev.versions[0].key);
  }
  function pickVer(key) {
    ver = ev.versions.filter(function (v) { return v.key === key; })[0];
    st = fresh();
    renderEvents(); renderVers();
    $('es-stage').className = 'es es-' + ev.id;
    $('es-stage').innerHTML = STAGE[ev.id]() + mainHTML() + '<div class="es-toast" id="es-toast"></div><div class="es-pop" id="es-pop" hidden></div>';
    $('ed-tierbtn').hidden = ev.kind !== 'tier';
    $('ed-lvbtn').hidden = ev.kind === 'tier';
    update();
  }

  /* ── 화면 ── */
  function mainDragon() {
    if (ver.main) return ver.main;
    var pool = ev.kind === 'tier' ? ver.B : ver.L[9];
    var c = pool.filter(function (r) { return !/\s(SSS|SS|S|A|B|C)$/.test(r[0]) && !/젬|상자|뽑기|권$|티켓/.test(r[0]); });
    var d = c.filter(function (r) { return (IMG[r[0]] || '').indexOf('dragon/') === 0; });
    return (d[0] || [null])[0];
  }
  function mainHTML() {
    var n = mainDragon(); if (!n) return '';
    return '<div class="es-main" title="메인 드래곤 · ' + esc(n) + '"><i>메인</i>' + icon(n, 'es-mimg') + '<b>' + esc(n) + '</b></div>';
  }
  function titleText(main, sub) { return '<div class="es-ttxt"><b>' + esc(main) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>'; }
  var STAGE = {
    chuseok: function () {
      return '<img class="c-bg" src="' + A + 'chuseok/frame_main_bg.png" alt="">' +
        '<img class="c-title" src="' + A + 'chuseok/frame_chu_title.png" alt="">' +
        '<div class="c-warn">Lv8 복주머니부터 개봉에 실패하면 누적된 보상이 사라집니다.</div>' +
        '<div class="c-scroll l"><img src="' + A + 'chuseok/frame_pocket_openbg.png" alt=""><b>현재 누적 보상</b><div class="es-acc" id="es-acc"></div></div>' +
        '<div class="c-scroll r"><img src="' + A + 'chuseok/frame_pocket_openbg.png" alt=""><b>획득 가능 보상</b><div class="c-stamp" id="es-stamp">성공</div></div>' +
        '<div class="c-lv" id="es-lv"></div><div class="c-lvn">복주머니</div>' +
        '<div class="c-chance"><img src="' + A + 'chuseok/frame_pocket_chancebg.png" alt=""><span id="es-p"></span></div>' +
        '<img class="c-bag" id="es-bag" alt="">' +
        '<div class="c-cnt"><img src="' + A + 'chuseok/frame_pocket_bg.png" alt=""><span id="es-cnt"></span></div>' +
        '<button class="es-b c-stop" id="es-stop" type="button"><img src="' + A + 'chuseok/bt_pocket_end.png" alt="중단"></button>' +
        '<button class="es-b c-open" id="es-open" type="button"><img src="' + A + 'chuseok/bt_pocket_open.png" alt="열기"></button>';
    },
    seol: function () {
      var n = ver.year - 2012;
      return '<img class="s-bg" src="' + A + 'seol/frame_9thbg1.png" alt="">' +
        (ver.year === 2026 ? '<img class="s-title" src="' + A + 'seol/title_anniv.png" alt="">' : titleText(n + '주년 용의 축제')) +
        '<div class="s-pan l"><img src="' + A + 'seol/frame_cookiebg1.png" alt=""><b>현재 누적 보상</b><div class="es-acc" id="es-acc"></div></div>' +
        '<div class="s-pan r"><img src="' + A + 'seol/frame_cookiebg1.png" alt=""><b>획득 가능 보상</b><img class="s-stamp" id="es-stamp" src="' + A + 'seol/icon_stamp.png" alt=""></div>' +
        '<img class="s-ray" src="' + A + 'seol/ef_cookie.png" alt=""><img class="s-cookie" id="es-bag" alt="">' +
        '<div class="s-lvbox"><img src="' + A + 'seol/frame_cookiebg4.png" alt=""><span class="s-lv" id="es-lv"></span><span class="s-lvn">포춘쿠키</span><span class="s-p" id="es-p"></span></div>' +
        '<div class="s-cnt"><img src="' + A + 'seol/frame_cookiebg3.png" alt=""><span id="es-cnt"></span></div>' +
        '<button class="es-b s-stop" id="es-stop" type="button"><img src="' + A + 'seol/bt_stopon.png" alt="중단"></button>' +
        '<button class="es-b s-open" id="es-open" type="button"><img src="' + A + 'seol/bt_openon.png" alt="열기"></button>' +
        '<div class="s-warn">*Lv.8 이상의 포춘 쿠키를 열다가 실패하면 모든 누적보상을 잃어버립니다.</div>';
    },
    xmas: function () {
      var rows = [['B', 3], ['H', 2], ['N', 1]];
      return '<img class="x-bg" src="' + A + 'xmas/frame_xmas_bg.png" alt="">' +
        '<img class="x-title" src="' + A + 'xmas/title_xmas.png" alt="">' +
        '<img class="x-npc" src="' + A + 'xmas/frame_xmas_npcbg.png" alt="">' +
        '<img class="x-pan" src="' + A + 'xmas/bt_ball_on.png" alt="">' +
        rows.map(function (r, i) {
          return '<div class="x-row" style="top:' + (178 + i * 84) + 'px"><img src="' + A + 'xmas/frame_ballbg' + r[1] + '.png" alt=""><span class="x-own" id="es-own-' + r[0] + '"></span>' +
            '<button class="es-b x-open" data-open="' + r[0] + '" data-n="1" type="button"><img class="on" src="' + A + 'xmas/bt_open_on.png" alt="열기"><img class="off" src="' + A + 'xmas/bt_open_off.png" alt=""></button></div>';
        }).join('');
    },
    kids: function () {
      return '<img class="k-bg" src="' + A + 'kids/bg_main.png" alt="">' +
        (ver.year === 2026 ? '<img class="k-title" src="' + A + 'kids/title.png" alt="">' : titleText(ver.year + ' 빛의 축제')) +
        ['N', 'H', 'B'].map(function (t, i) {
          return '<div class="k-card" style="left:' + (118 + i * 196) + 'px"><img src="' + A + 'kids/giftbox_0' + (i + 1) + '.png" alt="">' +
            '<span class="k-own" id="es-own-' + t + '"></span><img class="k-lbl" src="' + A + 'kids/text_gift_box_' + i + '.png" alt="">' +
            '<button class="es-b k-open" data-open="' + t + '" data-n="1" type="button"><img class="on" src="' + A + 'kids/bt_open_on.png" alt="OPEN"><img class="off" src="' + A + 'kids/bt_open_off.png" alt=""></button></div>';
        }).join('');
    }
  };

  function toast(t) {
    var el = $('es-toast'); if (!el) return;
    el.textContent = t; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('on'); }, 1600);
  }

  /* ── 보상 팝업 ── */
  // list: [{it, c}] , single: 한 번 열기(계속 열기 버튼) 여부
  function popup(list, opt) {
    var p = $('es-pop');
    var many = list.length > 3;
    p.innerHTML = '<div class="es-pop-in' + (many ? ' many' : '') + '"><img class="es-reward" src="' + A + 'xmas/title_xmas_ballopen.png" alt="REWARD">' +
      (many ? '<div class="es-grid">' + list.map(function (r) {
        return '<div class="es-cell">' + icon(r.it[0]) + '<span>' + esc(r.it[0]) + qty(r.it) + (r.c > 1 ? ' <em>×' + r.c + '</em>' : '') + '</span></div>';
      }).join('') + '</div>'
        : '<div class="es-items">' + list.map(function (r) {
          return '<div class="es-it"><div class="es-fr"><img class="es-frbg" src="' + A + 'xmas/frame_xmas_itembg.png" alt="">' + icon(r.it[0], 'es-big') + '</div><span>' + esc(r.it[0]) + qty(r.it) + '</span></div>';
        }).join('') + '</div>') +
      '<div class="es-pbtns">' +
      (opt.again ? '<button class="es-b es-go" type="button" data-pop="go">' + (opt.left != null ? '<i>' + opt.left + '개 남음</i>' : '') + '<img src="' + A + 'xmas/bt_blue.png" alt=""><img class="tx" src="' + A + 'xmas/txt_opengo.png" alt="계속 열기"></button>' : '') +
      '<button class="es-b es-stopb" type="button" data-pop="close"><img src="' + A + 'xmas/bt_red.png" alt=""><span>' + (opt.again ? '' : '확인') + '</span>' + (opt.again ? '<img class="tx" src="' + A + 'xmas/txt_openstop.png" alt="그만 열기">' : '') + '</button>' +
      '</div></div>';
    p.hidden = false;
    p.dataset.t = opt.t || '';
  }
  function merge(list) {
    var m = {}, order = [];
    list.forEach(function (it) { var k = it[0] + '|' + it[1]; if (!m[k]) { m[k] = { it: it, c: 0 }; order.push(k); } m[k].c++; });
    return order.map(function (k) { return m[k]; });
  }

  /* ── 구슬·상자 ── */
  function openTier(t, n) {
    var last = $('ed-last').checked;
    if (last && t !== 'B') return;
    var gm = last;
    if (n === 'all') n = gm ? 10 : st.own[t];
    if (t !== 'N' && !gm) n = Math.min(n, st.own[t]);
    if (!n) return;
    var got = [];
    for (var k = 0; k < n; k++) {
      if (t === 'N') {
        st.used++;
        ver.N.forEach(function (pool, li) { var it = roll(pool); got.push(it); if (li === 0 && it === pool[0]) { st.own.H++; st.gotH++; } });
      } else if (t === 'H') {
        if (!gm) st.own.H--;
        ver.H.forEach(function (pool, li) { var it = roll(pool); got.push(it); if (li === 0 && it === pool[0]) { st.own.B++; st.gotB++; } });
      } else {
        if (!gm) st.own.B--;
        st.bOpen++;
        got.push(roll(ver.B));
      }
    }
    got.forEach(function (it) { st.hist.unshift({ tag: TL[t], it: it }); });
    if (st.hist.length > 300) st.hist.length = 300;
    var left = t === 'N' ? null : (gm ? null : st.own[t]);
    if (n === 1) popup(got.map(function (it) { return { it: it, c: 1 }; }), { again: t === 'N' || gm || st.own[t] > 0, left: left, t: t });
    else popup(merge(got), { again: false });
    update();
  }

  /* ── 복주머니·포춘 쿠키 ── */
  function tryLevel(quiet) {
    if ($('ed-last').checked) {
      st.tries++; st.ten++; st.l10++;
      var it0 = roll(ver.L[9]);
      st.hist.unshift({ tag: 'Lv.10', it: it0 });
      st.ok = true; st.lastIt = it0;
      if (!quiet) { toast(it0[0] + qty(it0)); update(); }
      return it0;
    }
    if (st.lv >= 10) return;
    st.tries++;
    if (st.lv === 9) st.l10++;
    var p = ver.succ[st.lv];
    if (Math.random() * 100 < p) {
      var it = roll(ver.L[st.lv]);
      st.lv++;
      st.acc.push({ lv: st.lv, it: it });
      if (st.lv === 10) st.ten++;
      st.ok = true;
      if (!quiet) toast(it[0] + qty(it));
    } else if (st.lv >= 7) {
      st.ok = false;
      if (!quiet) toast('Lv.' + (st.lv + 1) + ' 개봉 실패! 누적된 보상이 모두 사라졌습니다.');
      st.acc = []; st.lv = 0;
    } else {
      // Lv7 이하 실패: 모은 보상은 바로 받고 Lv.1부터 다시
      st.ok = false;
      var n = st.acc.length;
      st.acc.forEach(function (a) { st.hist.unshift({ tag: 'Lv.' + a.lv, it: a.it }); });
      if (!quiet) toast('Lv.' + (st.lv + 1) + ' 개봉 실패!' + (n ? ' 누적 보상 ' + n + '개 수령' : ''));
      st.acc = []; st.lv = 0;
    }
    if (!quiet) update();
  }
  // 10회 열기: 최대 단계만 열기면 10단계 보상 10개, 아니면 10번 연속 시도
  function tryLevel10() {
    if ($('ed-last').checked) {
      var got = [];
      for (var k = 0; k < 10; k++) got.push(tryLevel(true));
      popup(merge(got), { again: false });
      update(); return;
    }
    var ok = 0, fail = 0, lost = 0, n = 0;
    for (var i = 0; i < 10 && st.lv < 10; i++) {
      var before = st.lv, had = st.acc.length;
      tryLevel(true); n++;
      if (st.lv > before) ok++;
      else { fail++; if (before >= 7) lost += had; }
    }
    toast(n + '회 열기 · 성공 ' + ok + ' · 실패 ' + fail + (lost ? ' (보상 ' + lost + '개 소멸)' : '') + ' · 현재 Lv.' + st.lv);
    update();
  }
  function takeLevel() {
    if (!st.acc.length) return;
    st.acc.forEach(function (a) { st.hist.unshift({ tag: 'Lv.' + a.lv, it: a.it }); });
    popup(st.acc.map(function (a) { return { it: a.it, c: 1 }; }), { again: false });
    st.acc = []; st.lv = 0; st.ok = false;
    update();
  }

  function update() {
    if (ev.kind === 'tier') {
      var last = $('ed-last').checked, gm = last;
      ['N', 'H', 'B'].forEach(function (t) {
        var el = $('es-own-' + t);
        var n = t === 'N' ? '∞' : st.own[t];
        el.textContent = ev.id === 'kids' ? n + '개' : n;
        var b = document.querySelector('#es-stage [data-open="' + t + '"]');
        b.classList.toggle('dis', last ? t !== 'B' : (t !== 'N' && !gm && !st.own[t]));
      });
      document.querySelectorAll('#ed-ctl [data-open="N"]').forEach(function (b) { b.disabled = last; });
      document.querySelectorAll('#ed-ctl [data-open="H"]').forEach(function (b) { b.disabled = last || (!gm && !st.own.H); });
      document.querySelectorAll('#ed-ctl [data-open="B"]').forEach(function (b) { b.disabled = !gm && !st.own.B; });
      $('ed-s1l').textContent = '사용한 ' + TIER_NAME[ev.id][0]; $('ed-s1').textContent = st.used.toLocaleString() + '개';
      $('ed-s2l').textContent = '고급 / 최고급 획득'; $('ed-s2').textContent = st.gotH + ' / ' + st.gotB;
      $('ed-s3l').textContent = '최고급 개봉'; $('ed-s3').textContent = st.bOpen.toLocaleString() + '회';
    } else {
      var lastL = $('ed-last').checked;
      var nx = lastL ? 10 : Math.min(st.lv + 1, 10);
      $('es-lv').textContent = 'LV. ' + nx;
      $('es-p').textContent = lastL ? '10단계 보상' : st.lv >= 10 ? '최대 단계' : '성공 확률: ' + ver.succ[st.lv] + '%';
      var bag;
      if (ev.id === 'chuseok') bag = A + 'chuseok/luckybag_s' + (nx >= 5 ? 5 : 1) + '.png';
      else bag = A + 'seol/item_cookie' + [1, 1, 2, 2, 3, 3, 4, 4, 5, 5][nx - 1] + '.png';
      $('es-bag').src = bag;
      $('es-cnt').textContent = st.tries.toLocaleString();
      $('es-stamp').classList.toggle('on', st.ok);
      $('es-open').classList.toggle('dis', !lastL && st.lv >= 10);
      $('es-stop').classList.toggle('dis', lastL || !st.acc.length);
      $('es-acc').innerHTML = (lastL ? (st.lastIt ? [{ lv: 10, it: st.lastIt }] : []) : st.acc).map(function (a) { return '<span title="Lv.' + a.lv + ' ' + esc(a.it[0]) + qty(a.it) + '">' + icon(a.it[0]) + '</span>'; }).join('');
      $('ed-s1l').textContent = '열기 시도'; $('ed-s1').textContent = st.tries.toLocaleString() + '회';
      $('ed-s2l').textContent = 'Lv.10 달성'; $('ed-s2').textContent = st.ten + '회';
      $('ed-s3l').textContent = '10단계 개봉 (시도)'; $('ed-s3').textContent = st.l10.toLocaleString() + '회';
    }
    $('ed-hist').innerHTML = st.hist.slice(0, 200).map(function (h) {
      return '<div class="history-item"><span><span class="num">' + esc(h.tag) + '</span>' + esc(h.it[0]) + '</span><span>' + h.it[1].toLocaleString() + '개</span></div>';
    }).join('');
  }

  /* ── 이벤트 ── */
  $('ed-ev').addEventListener('click', function (e) { var b = e.target.closest('[data-ev]'); if (b && !b.disabled) pickEvent(b.dataset.ev); });
  $('ed-ver').addEventListener('click', function (e) { var b = e.target.closest('[data-ver]'); if (b) pickVer(b.dataset.ver); });
  $('ed-lv10').addEventListener('click', tryLevel10);
  $('ed-ctl').addEventListener('click', function (e) {
    var b = e.target.closest('[data-open]'); if (!b || b.disabled) return;
    openTier(b.dataset.open, b.dataset.n === 'all' ? 'all' : +b.dataset.n);
  });
  $('es-stage').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.classList.contains('dis')) return;
    if (b.dataset.pop === 'close') { $('es-pop').hidden = true; return; }
    if (b.dataset.pop === 'go') { var t = $('es-pop').dataset.t; $('es-pop').hidden = true; openTier(t, 1); return; }
    if (b.dataset.open) { openTier(b.dataset.open, 1); return; }
    if (b.id === 'es-open') tryLevel();
    else if (b.id === 'es-stop') takeLevel();
  });
  $('ed-last').addEventListener('change', function () { st.acc = []; st.lv = 0; st.ok = false; st.lastIt = null; update(); });
  $('ed-reset').addEventListener('click', function () { pickVer(ver.key); });

  function fit() { $('es-stage').style.transform = 'scale(' + ($('es-wrap').clientWidth / 800) + ')'; }
  if (window.ResizeObserver) new ResizeObserver(fit).observe($('es-wrap')); else window.addEventListener('resize', fit);
  fit();

  pickEvent(D.events.filter(function (e) { return e.versions.length; })[0].id);
})();
