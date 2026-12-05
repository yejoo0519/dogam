/* spirit-evo.js — 정령 합성(진화) 시뮬 */
(function () {
  'use strict';
  var S = window.SPIRIT, esc = S.esc;
  var $ = function (id) { return document.getElementById(id); };
  var GRADES = [2, 3, 4, 5, 6];

  var own = { elem: 0, grade: 6, mats: [[], []] };
  var want = { grade: 6, slots: [] };

  function statOptions(sel, withAny) {
    return (withAny ? '<option value=""' + (sel ? '' : ' selected') + '>무관</option>' : '') +
      S.STATS.map(function (s) { return '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>' + s.label + '</option>'; }).join('');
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
          return '<div class="sp-slot-row"><span>' + (si + 1) + '번</span><select data-m="' + mi + '" data-s="' + si + '">' + statOptions(id) + '</select>' +
            '<span class="sp-dim" style="width:auto;font-family:var(--u-mono)">' + esc(S.slotValue(mg, si, id)) + '</span></div>';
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
    // 슬롯별
    var ds = slotDists(g, mats);
    var present = S.STATS.filter(function (s) { return ds.some(function (d) { return d[s.id] > 0; }); });
    $('ev-slots').innerHTML = '<table class="u-tbl"><thead><tr><th class="l">슬롯</th>' +
      present.map(function (s) { return '<th>' + S.statPill(s.id) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      ds.map(function (d, i) {
        return '<tr><td class="l">' + (i + 1) + '번 <span class="sub">' + S.SLOT_VALUES[g][i][0] + '% / +' + S.SLOT_VALUES[g][i][1] + '</span></td>' +
          present.map(function (s) {
            var p = d[s.id] || 0;
            return '<td class="sp-pct' + (p ? '' : ' sp-dim') + '">' + (p ? S.fmtPct(p) : '-') + '</td>';
          }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
    // 조합
    var combos = [{ ids: [], p: 1 }];
    ds.forEach(function (d) {
      var next = [];
      combos.forEach(function (c) {
        Object.keys(d).forEach(function (id) { next.push({ ids: c.ids.concat(id), p: c.p * d[id] }); });
      });
      combos = next;
    });
    combos.sort(function (a, b) { return b.p - a.p; });
    $('ev-combos').innerHTML = '<table class="u-tbl"><thead><tr><th class="rk">#</th><th class="l">결과 옵션 (1번 → ' + ds.length + '번)</th><th>확률</th></tr></thead><tbody>' +
      combos.slice(0, 15).map(function (c, i) {
        return '<tr' + (i === 0 ? ' class="top"' : '') + '><td class="rk">' + (i + 1) + '</td><td class="l"><span class="sp-combo">' +
          c.ids.map(function (id, si) { return S.statPill(id, S.slotValue(g, si, id)); }).join('') + '</span></td><td class="sp-pct">' + S.fmtPct(c.p) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<p class="u-tbl-note">가능한 결과 조합 ' + combos.length.toLocaleString() + '가지</p>';
    $('ev-try').innerHTML = '';
  }

  function tryEvo(n) {
    var g = own.grade, mats = own.mats[0].concat(own.mats[1]), ds = slotDists(g, mats);
    var ls = S.looks(own.elem, g), html = '';
    for (var k = 0; k < n; k++) {
      var stats = ds.map(function (d) {
        var ids = Object.keys(d);
        return ids[S.pick(ids.map(function (id) { return d[id]; }), Math.random())];
      });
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
      return '<div class="sp-slot-row"><span>' + (i + 1) + '번</span><select data-s="' + i + '">' + statOptions(id, true) + '</select>' +
        '<span class="sp-dim" style="width:auto;font-family:var(--u-mono)">' + (id ? esc(S.slotValue(g, i, id)) : '') + '</span></div>';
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
      if (p > 0) rows.push({ cnt: cnt, p: p });
    });
    rows.sort(function (a, b) { return b.p - a.p || a.cnt.filter(Boolean).length - b.cnt.filter(Boolean).length; });
    var anySet = want.slots.some(Boolean);
    $('wt-meta').textContent = '재료 ' + (g - 1) + '성 2마리 · 옵션 ' + m + '개';
    if (!anySet) { $('wt-list').innerHTML = '<p class="u-note">원하는 옵션을 1개 이상 골라주세요.</p>'; return; }
    if (!rows.length) { $('wt-list').innerHTML = '<p class="u-note">나올 수 있는 재료 구성이 없습니다.</p>'; return; }
    $('wt-list').innerHTML = '<table class="u-tbl"><thead><tr><th class="rk">#</th><th class="l">재료 옵션 구성</th><th>확률</th><th>기대 시도</th></tr></thead><tbody>' +
      rows.slice(0, 30).map(function (r, i) {
        return '<tr' + (i === 0 ? ' class="top"' : '') + '><td class="rk">' + (i + 1) + '</td><td class="l"><span class="sp-combo">' +
          r.cnt.map(function (c, si) { return c ? S.statPill(S.STATS[si].id, '×' + c) : ''; }).join('') + '</span></td>' +
          '<td class="sp-pct">' + S.fmtPct(r.p) + '</td><td class="sp-pct sp-dim">' + (1 / r.p < 1e7 ? (1 / r.p).toFixed(1).replace(/\.0$/, '') + '회' : '-') + '</td></tr>';
      }).join('') + '</tbody></table>' +
      (rows.length > 30 ? '<p class="u-tbl-note">가능한 구성 ' + rows.length.toLocaleString() + '가지 중 상위 30개</p>' : '');
  }

  function init() {
    $('ev-elem').innerHTML = S.ELEMENTS.map(function (e, i) {
      return '<button class="u-chip sp-elchip' + (i === 0 ? ' on' : '') + '" data-v="' + i + '" style="color:' + e.color + '"><img src="' + e.icon + '" alt="">' + e.name + '</button>';
    }).join('');
    gradeSeg('ev-grade', own.grade); gradeSeg('wt-grade', want.grade);

    onSeg('ev-elem', function (v) { own.elem = +v; renderOwn(); });
    onSeg('ev-grade', function (v) { own.grade = +v; fitMats(); renderMats(); renderOwn(); });
    $('ev-mats').addEventListener('change', function (e) {
      var el = e.target;
      if (el.tagName !== 'SELECT') return;
      own.mats[+el.dataset.m][+el.dataset.s] = el.value;
      renderMats(); renderOwn();
    });
    document.querySelector('#ev-own').addEventListener('click', function (e) {
      var b = e.target.closest('[data-try]');
      if (b) tryEvo(+b.dataset.try);
    });

    onSeg('wt-grade', function (v) { want.grade = +v; fitWant(); renderWantSlots(); renderWant(); });
    $('wt-slots').addEventListener('change', function (e) {
      var el = e.target;
      if (el.tagName !== 'SELECT') return;
      want.slots[+el.dataset.s] = el.value;
      renderWantSlots(); renderWant();
    });

    $('ev-mode').addEventListener('click', function (e) {
      var b = e.target.closest('.u-tab');
      if (!b) return;
      $('ev-mode').querySelectorAll('.u-tab').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('ev-own').hidden = b.dataset.v !== 'own';
      $('ev-want').hidden = b.dataset.v !== 'want';
    });

    fitMats(); renderMats(); renderOwn();
    fitWant(); renderWantSlots(); renderWant();
  }

  (async function () {
    var ok = false;
    try { ok = !!(typeof getUser === 'function' && getUser()) && await ChamAccess.isAdmin(); } catch (_) {}
    if (!ok) { $('sp-noaccess').hidden = false; return; }
    $('sp-main').hidden = false;
    init();
  })();
})();
