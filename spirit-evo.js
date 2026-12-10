/* spirit-evo.js — 정령 합성(진화) 시뮬 */
(function () {
  'use strict';
  var S = window.SPIRIT, esc = S.esc;
  var $ = function (id) { return document.getElementById(id); };
  var GRADES = [2, 3, 4, 5, 6];

  var own = { elem: 0, grade: 6, mats: [[], []] };
  var want = { grade: 6, slots: [] };

  // 옵션 칩 (누르면 선택) — withAny: '무관' 칩 포함
  function statChips(sel, withAny, attrs) {
    // 칩 순서: 윗줄 % (공 방 체), 아랫줄 + (공 방 체)
    var order = ['atk%', 'def%', 'hp%', 'atk+', 'def+', 'hp+'].map(function (id) { return S.STAT_BY_ID[id]; });
    return '<div class="sp-chips' + (withAny ? ' any' : '') + '" ' + attrs + '>' +
      (withAny ? '<button type="button" class="sp-chip any' + (sel ? '' : ' on') + '" data-id="">무관</button>' : '') +
      order.map(function (s) {
        return '<button type="button" class="sp-chip ' + s.base + (s.id === sel ? ' on' : '') + '" data-id="' + s.id + '">' +
          '<img src="' + S.ICON[s.base] + '" alt="">' + s.label + '</button>';
      }).join('') + '</div>';
  }
  // 같은 확률끼리 묶기
  function groupByP(rows) {
    var out = [], idx = {};
    rows.forEach(function (r) {
      var k = Math.round(r.p * 1e12);
      if (idx[k] == null) { idx[k] = out.length; out.push({ p: r.p, items: [] }); }
      out[idx[k]].items.push(r);
    });
    return out;
  }

  function gradeSeg(id, cur) {
    $(id).innerHTML = GRADES.map(function (g) { return '<button class="u-chip' + (g === cur ? ' on' : '') + '" data-v="' + g + '">' + g + '성</button>'; }).join('');
  }
  function onSeg(id, fn) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('.u-chip');
      if (!b) return;
      $(id).querySelectorAll('.u-chip').forEach(function (x) { x.classList.toggle('on', x === b); });
      fn(b.dataset.v);
    });
  }

  // 결과 슬롯별 분포 배열
  function slotDists(grade, mats) {
    var out = [];
    for (var i = 0; i < S.slotCount(grade); i++) out.push(S.evoSlotDist(grade, i, mats));
    return out;
  }

  // ── 보유 옵션 ─────────────────────────────────────────
  function fitMats() {
    var m = S.slotCount(own.grade - 1);
    own.mats = own.mats.map(function (arr) {
      var a = arr.slice(0, m);
      while (a.length < m) a.push(a.length ? a[a.length - 1] : 'atk%');
      return a;
    });
  }

  function renderMats() {
    var mg = own.grade - 1;
    $('ev-mats').innerHTML = own.mats.map(function (arr, mi) {
      return '<div class="sp-mat"><div class="sp-mat-hd">재료 ' + (mi + 1) + ' · ' + S.stars(mg) + '</div>' +
        arr.map(function (id, si) {
          return '<div class="sp-slot-row"><span>' + (si + 1) + '번 <em>' + esc(S.slotValue(mg, si, id)) + '</em></span>' +
            statChips(id, false, 'data-m="' + mi + '" data-s="' + si + '"') + '</div>';
        }).join('') + '</div>';
    }).join('');
  }

  function renderOwn() {
    var g = own.grade, mats = own.mats[0].concat(own.mats[1]);
    // 외형
    var ls = S.looks(own.elem, g);
    $('ev-looks').innerHTML = ls.map(function (l) {
      return '<div class="sp-look"><img src="' + l.img + '" alt="">' + esc(l.name) +
        (l.bonus ? '<span class="sp-dim">부가 ' + esc(S.bonusText(l)) + '</span>' : '') + '<b>' + S.fmtPct(1 / ls.length) + '</b></div>';
    }).join('');
    // 조합 (6성은 막플 리롤 반영)
    var ds = slotDists(g, mats);
    var combos = [{ ids: [], p: 1 }];
    ds.forEach(function (d) {
      var next = [];
      combos.forEach(function (c) {
        Object.keys(d).forEach(function (id) { next.push({ ids: c.ids.concat(id), p: c.p * d[id] }); });
      });
      combos = next;
    });
    if (S.evoReroll(g)) {
      var M = S.makplP(ds);
      combos.forEach(function (c) { c.p *= S.isMakpl(c.ids) ? M : 1 + M; });
    }
    // 슬롯별 (최종 확률 기준)
    var fd = ds.map(function () { return {}; });
    combos.forEach(function (c) { c.ids.forEach(function (id, i) { fd[i][id] = (fd[i][id] || 0) + c.p; }); });
    var present = S.STATS.filter(function (s) { return fd.some(function (d) { return d[s.id] > 0; }); });
    $('ev-slots').innerHTML = '<table class="u-tbl"><thead><tr><th class="l">슬롯</th>' +
      present.map(function (s) { return '<th>' + S.statPill(s.id) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      fd.map(function (d, i) {
        return '<tr><td class="l">' + (i + 1) + '번 <span class="sub">' + S.SLOT_VALUES[g][i][0] + '% / +' + S.SLOT_VALUES[g][i][1] + '</span></td>' +
          present.map(function (s) {
            var p = d[s.id] || 0;
            return '<td class="sp-pct' + (p ? '' : ' sp-dim') + '">' + (p ? S.fmtPct(p) : '-') + '</td>';
          }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
    // 슬롯 순서 그대로, 슬롯별 칸을 맞춰서 표시 (확률 높은 순)
    combos.sort(function (a, b) { return b.p - a.p; });
    var maxP = combos[0].p, SHOW = 10;
    var head = '<div class="sp-cg sp-cg-hd" style="--n:' + ds.length + '"><span>#</span>' +
      ds.map(function (d, i) { return '<span>' + (i + 1) + '번</span>'; }).join('') + '<span></span><span>확률</span></div>';
    var rowHtml = function (c, i) {
      return '<div class="sp-cg' + (i === 0 ? ' top' : '') + '" style="--n:' + ds.length + '"><span class="rk">' + (i + 1) + '</span>' +
        c.ids.map(function (id, si) {
          var st = S.STAT_BY_ID[id];
          return '<span class="sp-cell ' + st.base + '"><img src="' + S.ICON[st.base] + '" alt="">' + esc(S.slotValue(g, si, id)) + '</span>';
        }).join('') +
        '<span class="sp-cr-bar"><i style="width:' + (c.p / maxP * 100).toFixed(1) + '%"></i></span>' +
        '<b class="sp-pct">' + S.fmtPct(c.p) + '</b></div>';
    };
    renderPatterns(ds.length === 4 ? combos : null, head, rowHtml, maxP);
    $('ev-combos').innerHTML = '<div class="sp-cg-wrap">' + head + combos.slice(0, SHOW).map(rowHtml).join('') +
      (combos.length > SHOW ? '<details class="sp-cr-more"><summary>나머지 ' + (combos.length - SHOW).toLocaleString() + '개 더 보기</summary>' +
        combos.slice(SHOW).map(function (c, i) { return rowHtml(c, i + SHOW); }).join('') + '</details>' : '') + '</div>';
    $('ev-try').innerHTML = '';
  }

  // 주요 옵션(4슬롯) 확률
  var PATTERNS = [
    { name: '막플', desc: '1~3번 %, 4번 +', f: function (k) { return k[0] === '%' && k[1] === '%' && k[2] === '%' && k[3] === '+'; } },
    { name: '극막', desc: '막플 중 1~3번이 체·공·방 %', f: function (k, b) { return PATTERNS[0].f(k) && distinct3(b); } },
    { name: 'aaab 제외 막플', desc: '막플 중 1~3번 같은 스탯 + 4번 다른 스탯 제외', f: function (k, b) { return PATTERNS[0].f(k) && !(b[0] === b[1] && b[1] === b[2] && b[3] !== b[0]); } },
    { name: '14플', desc: '1·4번 +, 2·3번 %', f: function (k) { return k[0] === '+' && k[1] === '%' && k[2] === '%' && k[3] === '+'; } },
    { name: '벨퍼', desc: '1~3번이 체·공·방 % (순서 무관), 4번 무관', f: function (k, b) { return k[0] === '%' && k[1] === '%' && k[2] === '%' && distinct3(b); } }
  ];
  function distinct3(b) { return b[0] !== b[1] && b[1] !== b[2] && b[0] !== b[2]; }
  function renderPatterns(combos, head, rowHtml, maxP) {
    $('ev-pat-sec').hidden = !combos;
    if (!combos) return;
    $('ev-pat').innerHTML = PATTERNS.map(function (pt) {
      var hit = combos.filter(function (c) {
        var st = c.ids.map(function (id) { return S.STAT_BY_ID[id]; });
        return pt.f(st.map(function (s) { return s.kind; }), st.map(function (s) { return s.base; }));
      });
      var p = hit.reduce(function (a, c) { return a + c.p; }, 0);
      return '<details class="sp-pat"' + (p ? '' : ' data-empty') + '><summary>' +
        '<span class="sp-pat-nm"><b>' + esc(pt.name) + '</b><em>' + esc(pt.desc) + '</em></span>' +
        '<span class="sp-pat-n">' + (hit.length ? hit.length.toLocaleString() + '가지' : '') + '</span>' +
        '<b class="sp-pct' + (p ? '' : ' sp-dim') + '">' + (p ? S.fmtPct(p) : '-') + '</b>' +
        '<span class="sp-pct sp-dim">' + (p && 1 / p < 1e7 ? (1 / p).toFixed(1).replace(/\.0$/, '') + '회' : '-') + '</span></summary>' +
        (hit.length ? '<div class="sp-cg-wrap">' + head + hit.map(rowHtml).join('') + '</div>' : '') + '</details>';
    }).join('');
  }

  function tryEvo(n) {
    var g = own.grade, mats = own.mats[0].concat(own.mats[1]), ds = slotDists(g, mats);
    var ls = S.looks(own.elem, g), html = '';
    for (var k = 0; k < n; k++) {
      var roll = function () {
        return ds.map(function (d) {
          var ids = Object.keys(d);
          return ids[S.pick(ids.map(function (id) { return d[id]; }), Math.random())];
        });
      };
      var stats = roll();
      if (S.evoReroll(g) && S.isMakpl(stats)) stats = roll();   // 막플이면 한 번 다시
      html += S.card({ look: ls[Math.floor(Math.random() * ls.length)], stats: stats });
    }
    $('ev-try').innerHTML = html;
  }

  // ── 원하는 옵션 역산 ─────────────────────────────────
  function fitWant() {
    var n = S.slotCount(want.grade);
    want.slots = want.slots.slice(0, n);
    while (want.slots.length < n) want.slots.push('');
  }
  function renderWantSlots() {
    var g = want.grade;
    $('wt-slots').innerHTML = '<div class="u-lbl">슬롯별 원하는 옵션</div>' + want.slots.map(function (id, i) {
      return '<div class="sp-slot-row"><span>' + (i + 1) + '번 <em>' + (id ? esc(S.slotValue(g, i, id)) : '') + '</em></span>' +
        statChips(id, true, 'data-s="' + i + '"') + '</div>';
    }).join('');
  }

  // 6종 능력치를 m개 고르는 중복조합 전체
  function multisets(m) {
    var out = [];
    (function rec(i, left, cur) {
      if (i === S.STATS.length - 1) { out.push(cur.concat(left)); return; }
      for (var c = left; c >= 0; c--) rec(i + 1, left - c, cur.concat(c));
    })(0, m, []);
    return out;
  }

  function renderWant() {
    var g = want.grade, m = S.slotCount(g - 1) * 2;
    var rows = [];
    multisets(m).forEach(function (cnt) {
      var mats = [];
      cnt.forEach(function (c, i) { for (var k = 0; k < c; k++) mats.push(S.STATS[i].id); });
      var ds = slotDists(g, mats), p = 1;
      want.slots.forEach(function (id, i) { if (id) p *= ds[i][id] || 0; });
      if (S.evoReroll(g) && ds.length === 4) {   // 막플 리롤: P = (1+M)·P0(원하는 옵션) − P0(원하는 옵션 ∧ 막플)
        p = (1 + S.makplP(ds)) * p - S.makplP(ds, function (i, id) { return !want.slots[i] || want.slots[i] === id; });
      }
      if (p > 0) rows.push({ cnt: cnt, p: p });
    });
    rows.sort(function (a, b) { return b.p - a.p || a.cnt.filter(Boolean).length - b.cnt.filter(Boolean).length; });
    var anySet = want.slots.some(Boolean);
    $('wt-meta').textContent = '재료 ' + (g - 1) + '성 2마리 · 옵션 ' + m + '개';
    if (!anySet) { $('wt-list').innerHTML = '<p class="u-note">원하는 옵션을 1개 이상 골라주세요.</p>'; return; }
    if (!rows.length) { $('wt-list').innerHTML = '<p class="u-note">나올 수 있는 재료 구성이 없습니다.</p>'; return; }
    var wg = groupByP(rows);
    $('wt-list').innerHTML = '<table class="u-tbl"><thead><tr><th class="rk">#</th><th class="l">재료 옵션 구성</th><th>확률</th><th>기대 시도</th></tr></thead><tbody>' +
      wg.slice(0, 20).map(function (grp, i) {
        return '<tr' + (i === 0 ? ' class="top"' : '') + '><td class="rk">' + (i + 1) + '</td><td class="l"><div class="sp-grp">' +
          grp.items.map(function (r) {
            return '<span class="sp-combo">' + r.cnt.map(function (c, si) { return c ? S.statPill(S.STATS[si].id, '×' + c) : ''; }).join('') + '</span>';
          }).join('') + '</div></td>' +
          '<td class="sp-pct">' + S.fmtPct(grp.p) + '</td><td class="sp-pct sp-dim">' + (1 / grp.p < 1e7 ? (1 / grp.p).toFixed(1).replace(/\.0$/, '') + '회' : '-') + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<p class="u-tbl-note">가능한 구성 ' + rows.length.toLocaleString() + '가지 · 확률이 같은 구성은 한 줄로 묶음' + (wg.length > 20 ? ' · 상위 20줄' : '') + '</p>';
  }

  function init() {
    $('ev-elem').innerHTML = S.ELEMENTS.map(function (e, i) {
      return '<button class="u-chip sp-elchip' + (i === 0 ? ' on' : '') + '" data-v="' + i + '" style="color:' + e.color + '"><img src="' + e.icon + '" alt="">' + e.name + '</button>';
    }).join('');
    gradeSeg('ev-grade', own.grade); gradeSeg('wt-grade', want.grade);

    onSeg('ev-elem', function (v) { own.elem = +v; renderOwn(); });
    onSeg('ev-grade', function (v) { own.grade = +v; fitMats(); renderMats(); renderOwn(); });
    $('ev-mats').addEventListener('click', function (e) {
      var b = e.target.closest('.sp-chip'); if (!b) return;
      var box = b.parentNode;
      own.mats[+box.dataset.m][+box.dataset.s] = b.dataset.id;
      renderMats(); renderOwn();
    });
    document.querySelector('#ev-own').addEventListener('click', function (e) {
      var b = e.target.closest('[data-try]');
      if (b) tryEvo(+b.dataset.try);
    });

    onSeg('wt-grade', function (v) { want.grade = +v; fitWant(); renderWantSlots(); renderWant(); });
    $('wt-slots').addEventListener('click', function (e) {
      var b = e.target.closest('.sp-chip'); if (!b) return;
      want.slots[+b.parentNode.dataset.s] = b.dataset.id;
      renderWantSlots(); renderWant();
    });

    $('ev-mode').addEventListener('click', function (e) {
      var b = e.target.closest('.sp-mode-b');
      if (!b) return;
      $('ev-mode').querySelectorAll('.sp-mode-b').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('ev-own').hidden = b.dataset.v !== 'own';
      $('ev-want').hidden = b.dataset.v !== 'want';
    });

    fitMats(); renderMats(); renderOwn();
    fitWant(); renderWantSlots(); renderWant();
  }

  $('sp-main').hidden = false;
  init();
})();
