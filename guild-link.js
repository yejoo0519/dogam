/* 길드전 계산기 연동 — 다른 페이지에서 정령을 골라 길드전 드래곤으로 등록하거나 예비 정령을 추가한다.
 * 드래곤 셋팅은 spec_sync.js와 같은 저장 위치(내 스펙 · 길드전 · 뉴비 · 활성 프리셋)에 함께 쓰고,
 * 업로드 대기 표시를 남겨 다음에 길드전/내 스펙 페이지를 열 때 클라우드에도 올라가게 한다.
 * 예비 정령은 길드전 페이지 저장값에만 들어간다. */
(function (w) {
  'use strict';
  var PRE = /\/en\//.test(location.pathname) ? 'dv1simEN' : 'dv1sim';
  var K = { spec: PRE + '_spec', presets: PRE + '_spec_presets', pending: PRE + '_dragon_pending', pvp: PRE + '_pvp', noob: PRE + '_noob' };
  var CATS = ['땅', '물', '불', '바람', '빛', '어둠', '여명', '황혼', '악몽'];

  function rd(k) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function uid(p) { return p + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6); }
  function hasDr(dc) { return !!dc && Object.keys(dc).some(function (c) { return Array.isArray(dc[c]) && dc[c].some(function (d) { return d && d.name; }); }); }

  /* 지금 길드전 계산기가 쓰는 드래곤 셋팅 (내 스펙 → 길드전 저장값 순) */
  function current() {
    var spec = rd(K.spec), pvp = rd(K.pvp);
    if (spec && hasDr(spec.dragonCards)) return spec.dragonCards;
    if (pvp && hasDr(pvp.dragonCards)) return pvp.dragonCards;
    return null;
  }
  function dragons() {
    var dc = current(), out = [];
    if (!dc) return out;
    CATS.forEach(function (c) {
      (dc[c] || []).forEach(function (d, i) {
        if (d && d.name) out.push({ cat: c, idx: i, uid: d.uid || '', name: d.name, dtype: d.dtype || '', grade: d.grade || '', growth: d.growth || '' });
      });
    });
    return out;
  }
  function normOpts(opts) {
    return [0, 1, 2, 3].map(function (i) {
      var o = (opts || [])[i] || {};
      var st = ['hp', 'atk', 'def'].indexOf(o.stat) >= 0 ? o.stat : '';
      return { stat: st, type: st ? (o.type === '+' ? '+' : '%') : '' };
    });
  }
  function apply(dc, ref, opts, bonus) {
    var list = dc && dc[ref.cat];
    if (!Array.isArray(list)) return false;
    var d = null;
    if (ref.uid) d = list.find(function (x) { return x && x.uid === ref.uid; });
    if (!d) { var c = list[ref.idx]; if (c && c.name === ref.name) d = c; }
    if (!d) return false;
    d.opts = normOpts(opts);
    d.bonus = ['hp', 'atk', 'def'].indexOf(bonus) >= 0 ? bonus : '';
    return true;
  }
  /* 여러 드래곤에 한 번에 귀속: items = [{ref, opts, bonus}] */
  function setSpirits(items) {
    var dc = current();
    if (!dc) return 0;
    dc = JSON.parse(JSON.stringify(dc));
    var n = 0;
    items.forEach(function (it) { if (apply(dc, it.ref, it.opts, it.bonus)) n++; });
    if (!n) return 0;
    writeAll(dc);
    return n;
  }
  function writeAll(dc) {
    var spec = rd(K.spec) || {}; spec.dragonCards = dc; wr(K.spec, spec);
    [K.pvp, K.noob].forEach(function (k) { var o = rd(k); if (o || k === K.pvp) { o = o || {}; o.dragonCards = dc; wr(k, o); } });
    var P = rd(K.presets);
    if (P && P.v === 2 && Array.isArray(P.presets)) {
      var a = P.presets.find(function (p) { return p.id === P.activeId; }) || P.presets[0];
      if (a) { a.data = a.data || {}; a.data.dragonCards = dc; wr(K.presets, P); }
    }
    try { localStorage.setItem(K.pending, rsvOwnerKey(PRE).split(':')[0]); } catch (e) {}   /* 누가 고친 것인지 같이 적어 둔다 */
    /* 이 페이지가 드래곤 셋팅을 메모리에 들고 있으면(내 스펙) 같이 바꿔서 오래된 값으로 덮어쓰지 않게 한다 */
    try { if (typeof S !== 'undefined' && S && S.dragonCards) S.dragonCards = JSON.parse(JSON.stringify(dc)); } catch (e) {}
  }

  /* 예비 정령은 계정(로그인 계정 + 내 스펙 계정 프리셋)마다 따로 보관한다.
     계정이 바뀌면 지금 목록은 이전 계정 몫으로 넣어 두고, 새 계정의 목록을 꺼낸다. */
  function rsvOwnerKey(pre){
    var u='guest',p='p1';
    try{var cu=JSON.parse(localStorage.getItem('community_user')||'null');if(cu)u=String(cu.id||cu.username||cu.nickname||'user');}catch(e){}
    try{var P=JSON.parse(localStorage.getItem(pre+'_spec_presets')||'null');if(P&&P.activeId)p=String(P.activeId);}catch(e){}
    return u+':'+p;
  }
  function rsvOwnerSync(pre,storeKey,o){
    var own=rsvOwnerKey(pre);
    if(!Array.isArray(o.reserveSpirits))o.reserveSpirits=[];
    if(o.reserveOwner===own)return false;
    if(o.reserveOwner===undefined){o.reserveOwner=own;return true;}   // 처음: 지금 목록을 현재 계정 것으로
    rsvStashPut(pre,storeKey,o.reserveOwner,o.reserveSpirits);
    var got=rsvStashGet(pre,storeKey,own);
    if(!got)try{localStorage.removeItem(storeKey+'_rsvsync|'+own);}catch(e){}   // 이 기기에 이 프리셋 목록이 없으면 클라우드 것을 다시 받게
    o.reserveSpirits=got||[];
    o.reserveOwner=own;
    return true;
  }
  /* 보관함은 저장키·프리셋마다 따로 둔다. 한 덩어리로 두면 탭 여러 개가 동시에 프리셋을 따라갈 때 서로의 목록을 지운다.
     꺼내도 지우지 않는다 (콜로세움처럼 읽기만 하는 화면이 꺼내 가면 목록이 사라지므로) */
  function rsvStashPut(pre,storeKey,owner,list){try{localStorage.setItem(pre+'_rsv_stash|'+storeKey+'|'+owner,JSON.stringify(list||[]));}catch(e){}}
  function rsvStashGet(pre,storeKey,owner){
    try{
      var r=localStorage.getItem(pre+'_rsv_stash|'+storeKey+'|'+owner);
      r=r!==null?JSON.parse(r):(JSON.parse(localStorage.getItem(pre+'_rsv_stash')||'{}')||{})[storeKey+'|'+owner];   // 뒤쪽은 예전 보관함
      return Array.isArray(r)?r:null;
    }catch(e){return null;}
  }
    function addReserves(list) {
    if (!list.length) return 0;
    var o = rd(K.pvp) || {};
    rsvOwnerSync(K.pvp.replace(/_pvp$/, ''), K.pvp, o);
    list.forEach(function (r) {
      o.reserveSpirits.push({ uid: uid('rsv'), name: String(r.name || '').slice(0, 30), opts: normOpts(r.opts), bonus: ['hp', 'atk', 'def'].indexOf(r.bonus) >= 0 ? r.bonus : '' });
    });
    wr(K.pvp, o);
    return list.length;
  }
  function label(d) { return d.cat + ' · ' + d.name + (d.dtype ? ' (' + d.dtype + ')' : ''); }

  /* 길드전(오리지널)에 등록할 수 있는 드래곤 전체: [{attr, name, dtype}] */
  var _cat = null;
  function catalog() {
    if (_cat) return _cat;
    var V = w.DV1_DRAGON_VIEWS; _cat = [];
    if (!V) return _cat;
    var typeOf = {}, tl = V.typeLists();
    Object.keys(tl).forEach(function (t) { (tl[t] || []).forEach(function (e) { typeOf[typeof e === 'string' ? e : e.name] = t; }); });
    var al = V.allowed('pvp');
    CATS.forEach(function (c) { (al[c] || []).forEach(function (n) { _cat.push({ attr: c, name: n, dtype: typeOf[n] || '' }); }); });
    return _cat;
  }
  /* <select> 안에 넣을 드래곤 목록 (속성별 묶음). value = catalog 인덱스 */
  function catalogOptions(selected, filterType) {
    var cat = catalog(), html = '';
    CATS.forEach(function (c) {
      var items = cat.map(function (d, i) { return [d, i]; }).filter(function (p) { return p[0].attr === c; });
      if (!items.length) return;
      html += '<optgroup label="' + c + '">' + items.map(function (p) {
        var d = p[0];
        return '<option value="' + p[1] + '"' + (String(p[1]) === String(selected) ? ' selected' : '') + '>' + d.name + (d.dtype ? ' (' + d.dtype + ')' : '') + '</option>';
      }).join('') + '</optgroup>';
    });
    return html;
  }
  /* 2단 선택용: 드래곤이 있는 속성 목록 */
  function attrOptions(selected) {
    var cat = catalog();
    return CATS.filter(function (c) { return cat.some(function (d) { return d.attr === c; }); }).map(function (c) {
      return '<option value="' + c + '"' + (c === selected ? ' selected' : '') + '>' + c + '</option>';
    }).join('');
  }
  /* 2단 선택용: 한 속성의 드래곤 목록. prefType이 있으면 그 타입을 위에 따로 묶는다 */
  function dragonOptions(attr, selected, prefType) {
    var cat = catalog(), items = [];
    cat.forEach(function (d, i) { if (d.attr === attr) items.push([d, i]); });
    function opt(p) { var d = p[0]; return '<option value="' + p[1] + '"' + (String(p[1]) === String(selected) ? ' selected' : '') + '>' + d.name + (d.dtype ? ' (' + d.dtype + ')' : '') + '</option>'; }
    if (!prefType) return items.map(opt).join('');
    var mine = items.filter(function (p) { return p[0].dtype === prefType; }), rest = items.filter(function (p) { return p[0].dtype !== prefType; });
    return (mine.length ? '<optgroup label="' + prefType + '">' + mine.map(opt).join('') + '</optgroup>' : '') +
      (rest.length ? '<optgroup label="다른 타입">' + rest.map(opt).join('') + '</optgroup>' : '');
  }
  /* 길드전 계산기 [내 용 정보]에 새 드래곤으로 등록: items = [{attr, name, dtype, opts, bonus}] */
  function addDragons(items) {
    if (!items.length) return 0;
    var dc = current();
    dc = dc ? JSON.parse(JSON.stringify(dc)) : {};
    CATS.forEach(function (c) { if (!Array.isArray(dc[c])) dc[c] = []; });
    /* 맨 위부터 추가 (같이 넣은 것끼리는 순서 유지) */
    items.slice().reverse().forEach(function (it) {
      dc[it.attr].unshift({ uid: 'dragon-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), name: it.name, dtype: it.dtype || '', dupe: false,
        grade: '9.0', growth: '강림(축복)', opts: normOpts(it.opts), bonus: ['hp', 'atk', 'def'].indexOf(it.bonus) >= 0 ? it.bonus : '' });
    });
    writeAll(dc);
    return items.length;
  }

  w.GuildLink = { dragons: dragons, setSpirits: setSpirits, addReserves: addReserves, label: label, catalog: catalog, catalogOptions: catalogOptions, attrOptions: attrOptions, dragonOptions: dragonOptions, addDragons: addDragons };
})(window);
