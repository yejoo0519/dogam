var __DVR=/\/(en|ja)\//.test(location.pathname)?'../':'./';
/* spirit-data.js — 정령 뽑기/진화 시뮬 공통 데이터
   확률 출처: 공식 공지 dragonvillage.net/notice/20833 · 20836 (26.11.12 기준) */
(function (w) {
  'use strict';

  // 속성 순서 = 공지 순서 = assets/spirits/{1..6}
  // icon: 인게임 속성 아이콘 (elemen_N 번호: 땅1 물2 불3 바람4 빛5 어둠6)
  var ELEMENTS = [
    { id: 1, key: 'earth', name: '땅',   color: '#c9954a', icon: __DVR+'assets/spirit-pull/elem_1.png' },
    { id: 2, key: 'fire',  name: '불',   color: '#f07a4a', icon: __DVR+'assets/spirit-pull/elem_3.png' },
    { id: 3, key: 'water', name: '물',   color: '#4ab4f0', icon: __DVR+'assets/spirit-pull/elem_2.png' },
    { id: 4, key: 'wind',  name: '바람', color: '#4ad08a', icon: __DVR+'assets/spirit-pull/elem_4.png' },
    { id: 5, key: 'dark',  name: '어둠', color: '#a070f0', icon: __DVR+'assets/spirit-pull/elem_6.png' },
    { id: 6, key: 'light', name: '빛',   color: '#f0d04a', icon: __DVR+'assets/spirit-pull/elem_5.png' }
  ];

  // [속성 index][등급] → 외형 목록 { file, name }
  var NAMES = {
    1: ['노리', '이피', '엘디니', '실프', '셰이몽', '윌로우'],
    2: ['노미', '이그티', '엘파인', '실피온', '샤모이', '윌리아'],
    3: ['노딘', '이퓨리스', '엘피넨', '실로인', '스피니', '이슐린'],
    4: ['노비크', '샐리건', '에르단', '실라게르', '아리칸', '일레니아'],
    5: [['노드슈렌', '노드카이저', '노다이나'], ['이그니토', '샐레이드', '이프릭션'],
        ['에시오닉', '엘시오드', '엘로네스'], ['시르케온', '시라이자', '실리바인'],
        ['셰미온', '스프리온', '아카이랄'], ['이오닉스', '이스틴', '일슈타인']],
    6: [['노에스', '노에아넨', '노아스'], ['이그니스', '샐리맨더', '이프리트'],
        ['엔다이론', '엘레스트라', '엘라임'], ['실라이론', '실레스틴', '실피드'],
        ['셰이드', '스프라이트', '아르카네'], ['잭오랜턴', '위스프', '이시리스']]
  };

  function looks(elemIdx, grade) {
    var el = ELEMENTS[elemIdx];
    if (grade <= 4) {
      return [{ grade: grade, elem: el, name: NAMES[grade][elemIdx], img: __DVR+'assets/spirits/' + el.id + '/' + grade + '.png' }];
    }
    return NAMES[grade][elemIdx].map(function (n, i) {
      return { grade: grade, elem: el, name: n, img: __DVR+'assets/spirits/' + el.id + '/' + grade + '-' + (i + 1) + '.png',
        bonus: { base: BONUS_BASE[i], v: BONUS_VAL[grade][BONUS_BASE[i]] } };
    });
  }

  // 부가옵: 5·6성 외형마다 고정 (인게임 정령 도감). 외형 1번 체력 / 2번 공격 / 3번 방어
  var BONUS_BASE = ['hp', 'atk', 'def'];
  var BONUS_VAL = { 5: { hp: 20, atk: 5, def: 5 }, 6: { hp: 40, atk: 10, def: 10 } };

  // 능력치 6종
  var STATS = [
    { id: 'atk%', base: 'atk', kind: '%', label: '공%' },
    { id: 'atk+', base: 'atk', kind: '+', label: '공+' },
    { id: 'def%', base: 'def', kind: '%', label: '방%' },
    { id: 'def+', base: 'def', kind: '+', label: '방+' },
    { id: 'hp%',  base: 'hp',  kind: '%', label: '체%' },
    { id: 'hp+',  base: 'hp',  kind: '+', label: '체+' }
  ];
  var STAT_BY_ID = {};
  STATS.forEach(function (s) { STAT_BY_ID[s.id] = s; });
  var ICON = { atk: __DVR+'assets/spirits/icon_atk_stat.png', def: __DVR+'assets/spirits/icon_def_stat.png', hp: __DVR+'assets/spirits/icon_hp_stat.png' };

  // 등급별 슬롯 수치 (+0 기준). [%값, +값(공·방)]
  var SLOT_VALUES = {
    1: [[2, 9]],
    2: [[6, 15]],
    3: [[6, 15], [10, 21]],
    4: [[10, 21], [14, 27]],
    5: [[10, 21], [14, 27], [18, 33]],
    6: [[10, 21], [14, 27], [18, 33], [22, 52]]
  };
  var HP_FLAT_MULT = 4; // 체력 + 수치 = 공·방 + 수치 × 4 (인게임 실측 역산)

  function slotValue(grade, slot, statId) {
    var s = STAT_BY_ID[statId], v = SLOT_VALUES[grade][slot];
    if (s.kind === '%') return '+' + v[0] + '%';
    return '+' + (s.base === 'hp' ? v[1] * HP_FLAT_MULT : v[1]);
  }

  // ── 뽑기 ──────────────────────────────────────────────
  // 등급 확률 (정확한 분수)
  var DRAW = {
    normal:  { label: '일반',   grades: [[1, 250 / 306], [2, 50 / 306], [3, 5 / 306], [4, 1 / 306]] },
    high:    { label: '고급',   grades: [[3, 10 / 11], [4, 1 / 11]] },
    premium: { label: '최고급', grades: [[4, 0.80], [5, 0.15], [6, 0.05]] }
  };
  var PREMIUM_6UP = [[4, 0.77], [5, 0.15], [6, 0.08]];

  // 뽑기 능력치 종류 확률: 6성 4번 슬롯만 % 17/96, + 15/96, 나머지 균등 1/6
  function drawStatWeights(grade, slot) {
    if (grade === 6 && slot === 3) {
      return STATS.map(function (s) { return s.kind === '%' ? 17 / 96 : 15 / 96; });
    }
    return STATS.map(function () { return 1 / 6; });
  }

  // ── 진화 ──────────────────────────────────────────────
  // 결과 슬롯마다 재료 옵션(두 마리 합친 것) 중 하나를 균등하게 고름.
  // 6성 진화는 결과가 막플(1~3번 %, 4번 +)이면 한 번 다시 굴린 결과를 지급 (공식 확률 공지 기준)
  //  → 막플 확률 M은 M², 나머지 옵션은 원래 확률 × (1 + M)
  var MAKPL = ['%', '%', '%', '+'];

  function slotCount(grade) { return SLOT_VALUES[grade].length; }

  function evoSlotDist(resultGrade, slot, mats) {
    var dist = {}, n = mats.length;
    mats.forEach(function (id) { dist[id] = (dist[id] || 0) + 1 / n; });
    return dist;
  }
  function evoReroll(resultGrade) { return resultGrade === 6; }
  // 슬롯 분포(ds)로 원래 막플 확률. allow(i,id) 조건을 함께 걸 수 있음
  function makplP(ds, allow) {
    if (ds.length !== 4) return 0;
    var p = 1;
    ds.forEach(function (d, i) {
      var q = 0;
      Object.keys(d).forEach(function (id) { if (STAT_BY_ID[id].kind === MAKPL[i] && (!allow || allow(i, id))) q += d[id]; });
      p *= q;
    });
    return p;
  }
  function isMakpl(ids) { return ids.length === 4 && ids.every(function (id, i) { return STAT_BY_ID[id].kind === MAKPL[i]; }); }

  function pick(weights, r) {
    var acc = 0;
    for (var i = 0; i < weights.length; i++) { acc += weights[i]; if (r < acc) return i; }
    return weights.length - 1;
  }

  // ── 공통 렌더 ─────────────────────────────────────────
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function statPill(id, extra) {
    var s = STAT_BY_ID[id];
    return '<span class="sp-statpill ' + s.base + '"><img src="' + ICON[s.base] + '" alt="">' +
      esc(s.label) + (extra ? ' ' + esc(extra) : '') + '</span>';
  }
  function stars(n) { return '<span class="sp-stars">' + '★'.repeat(n) + '</span>'; }
  // sp: { look, stats:[id...] }
  function card(sp, noImg) {
    var lk = sp.look, g = lk.grade;
    var opts = sp.stats.map(function (id, i) {
      return '<span class="sp-opt"><img src="' + ICON[STAT_BY_ID[id].base] + '" alt="">' + esc(slotValue(g, i, id)) + '</span>';
    }).join('');
    return '<div class="sp-card g' + g + '"><div class="sp-card-top">' + (noImg ? '' : '<img src="' + lk.img + '" alt="" loading="lazy">') +
      '<div><div class="sp-card-nm">' + esc(lk.name) + '</div>' + stars(g) +
      ' <span class="sp-elem" style="color:' + lk.elem.color + '">' + esc(lk.elem.name) + '</span></div></div>' +
      (lk.bonus ? '<div class="sp-bonus"><span>부가</span><img src="' + ICON[lk.bonus.base] + '" alt="">+' + lk.bonus.v + ' ▲</div>' : '') +
      '<div class="sp-opts">' + opts + '</div></div>';
  }
  function bonusText(lk) { return lk.bonus ? { hp: '체', atk: '공', def: '방' }[lk.bonus.base] + ' +' + lk.bonus.v : ''; }
  function fmtPct(p, d) {
    if (p <= 0) return '0%';
    var v = p * 100;
    if (d == null) d = v < 0.01 ? 6 : v < 1 ? 4 : 2;
    return v.toFixed(d).replace(/\.?0+$/, '') + '%';
  }

  w.SPIRIT = {
    esc: esc, statPill: statPill, bonusText: bonusText, stars: stars, card: card, fmtPct: fmtPct,
    ELEMENTS: ELEMENTS, STATS: STATS, STAT_BY_ID: STAT_BY_ID, ICON: ICON,
    SLOT_VALUES: SLOT_VALUES, HP_FLAT_MULT: HP_FLAT_MULT,
    DRAW: DRAW, PREMIUM_6UP: PREMIUM_6UP,
    looks: looks, slotValue: slotValue, slotCount: slotCount,
    drawStatWeights: drawStatWeights, evoSlotDist: evoSlotDist, evoReroll: evoReroll, makplP: makplP, isMakpl: isMakpl, pick: pick
  };
})(window);
