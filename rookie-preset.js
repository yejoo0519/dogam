/* 루키대전 자동 계산기 — 용·젬·팀별 최소 스탯을 내 스펙 프리셋마다 따로 저장한다 (KR/EN/JA 공용)
 * 이 기기에 저장하는 것
 *  - _rookie_set|<프리셋> : 그 프리셋의 용·젬·최소 스탯
 *  - _rookie_auto         : 지금 화면 전체. 버프·물약 같은 계산 설정은 모든 프리셋이 같이 쓴다 (프리셋별로 나누기 전에는 전부 여기에만 있었다)
 *  - _rookie_old          : 프리셋별로 나누기 전부터 있던 데이터의 원본. 이게 있는 사람에게 처음 한 번 안내한다
 * 데이터가 비워지는 일은 없어야 한다: 루키에서 처음 여는 프리셋은 마지막으로 쓰던 데이터를 복사해서 시작한다.
 * 화면은 자기가 불러온 프리셋(SLOT)에만 저장한다. 다른 탭에서 프리셋을 바꾸면, 고치던 것을 원래 프리셋에 먼저 저장하고 나서 맞춘다.
 * rookie_auto.html 본문 스크립트의 S · saveT · normState · 그리기 함수들을 쓴다. */
window.RookiePreset=(function(w,d){
 'use strict';
 const LANG=/\/en\//.test(location.pathname)?1:/\/ja\//.test(location.pathname)?2:0;
 const PRE=LANG===1?'dv1simEN':'dv1sim';
 const K={spec:PRE+'_spec',presets:PRE+'_spec_presets',main:PRE+'_rookie_auto',set:PRE+'_rookie_set|',old:PRE+'_rookie_old',acct:PRE+'_rookie_acct'};
 const STAT=['hp','atk','def'];
 const get=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
 const rd=k=>{try{return JSON.parse(get(k));}catch(e){return null;}};
 const wr=(k,v)=>{try{localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));return true;}catch(e){return false;}};
 const del=k=>{try{localStorage.removeItem(k);}catch(e){}};
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

 // ── 문구 ─────────────────────────────────────────────────────
 const s1=n=>n===1?'':'s';
 const TX=[{
  base:'기본',guest:'(로그인 전)',other:'(다른 계정)',gone:'(지금 목록에 없는 프리셋)',preset:'프리셋',
  sum:c=>[c.d&&`용 ${c.d}마리`,c.j&&`젬 ${c.j}개`].filter(Boolean).join(' · '),
  dr:'용',drN:c=>`${c.d}마리`,drT:c=>c.t.map((n,i)=>`${i+1}팀 ${n}`).join(' · '),
  gem:'루키 젬',gemN:c=>`${c.j}개`,gemT:c=>`체 ${c.g[0]} · 공 ${c.g[1]} · 방 ${c.g[2]}`,
  title:'루키대전도 이제 프리셋마다 따로 저장돼요',
  safe:'지금 쓰던 루키 데이터는 덮어씌워지거나 지워지지 않아요. 전부 그대로 있어요.',
  now:'그대로 있는 데이터',nowX:'4성 정령 옵션과 팀별 최소 스탯도 그대로예요.',
  faq:many=>[
   ['뭐가 달라지나요?','내 스펙에서 프리셋을 바꾸면 루키대전의 용·젬·팀별 최소 스탯도 그 프리셋 것으로 바뀌어요. '+(many?'다른 프리셋도 처음 열 때 쓰던 데이터를 복사해서 시작하니까 비어 있지 않아요. 그다음부터는 프리셋마다 따로 고칠 수 있어요.':'프리셋을 하나만 쓰면 지금까지와 똑같아요.')],
   ['덮어씌워지는 정보가 있나요?','없어요. 내 스펙의 용 셋팅(강림·진각)과 젬(35 이상)은 루키대전에서 쓸 수 없는 값이라 들어오지 않아요. 장신구·펜던트는 지금처럼 내 스펙 프리셋 값을 써요.'],
   ['다른 데이터도 바뀌나요?','아니요. 내 스펙, 길드전, 콜로세움, 챔대, 루키 수동 계산기는 그대로예요. 버프·물약 같은 계산 설정은 전처럼 모든 프리셋이 같이 써요.'],
   ['따로 해야 할 일이 있나요?','없어요. [확인]을 누르고 하던 대로 쓰면 돼요.']],
  foot:'루키 데이터는 전처럼 이 기기(브라우저)에만 저장돼요.',ok:'확인',
  here:n=>`지금 ${n} 프리셋의 루키 데이터를 보고 있어요. 내 스펙에서 프리셋을 바꾸면 용·젬도 같이 바뀌어요.`,
  copied:(n,f)=>`${n} 프리셋의 루키 데이터예요. 여기는 처음이라 ${f}에서 쓰던 데이터를 그대로 복사해 뒀어요. 여기서 고쳐도 ${f} 데이터는 안 바뀌어요.`,
  empty:n=>`${n} 프리셋의 루키 데이터가 비어 있어요. 새로 입력하거나, 저장된 데이터를 복사해 올 수 있어요. 복사해도 원래 데이터는 그대로 남아요.`,
  bring:n=>`${n}에서 복사`,brought:'복사해 왔어요. 이제 이 프리셋에 따로 저장돼요',
  bak:t=>`덮어쓰기 전 루키 데이터(${t})를 보관하고 있어요.`,undo:'되돌리기',undone:'덮어쓰기 전 데이터로 되돌렸어요',back:'비워졌던 루키 데이터를 되돌려 놨어요',
  undoAsk:(a,b)=>`덮어쓰기 전 데이터(${a})로 되돌릴까요?\n지금 데이터(${b})는 대신 보관돼서, 한 번 더 되돌리면 다시 돌아와요.`,
  moved:n=>'다른 탭에서 바꾼 프리셋으로 맞췄어요 · '+n,fail:'저장 공간이 부족해서 저장하지 못했어요',
 },{
  base:'Default',guest:'(before login)',other:'(another account)',gone:'(preset not in your list)',preset:'Preset',
  sum:c=>[c.d&&`${c.d} dragon${s1(c.d)}`,c.j&&`${c.j} gem${s1(c.j)}`].filter(Boolean).join(' · '),
  dr:'Dragons',drN:c=>`${c.d}`,drT:c=>c.t.map((n,i)=>`Team ${i+1}: ${n}`).join(' · '),
  gem:'Rookie gems',gemN:c=>`${c.j}`,gemT:c=>`HP ${c.g[0]} · ATK ${c.g[1]} · DEF ${c.g[2]}`,
  title:'Rookie League data is now saved per preset',
  safe:'The rookie data you already have is not overwritten or deleted. Everything is still here.',
  now:'Kept as it is',nowX:'4★ spirit options and minimum stats per team are kept too.',
  faq:many=>[
   ['What changes?','When you switch presets in My Spec, the dragons, gems and minimum stats in Rookie League switch with it. '+(many?'Your other presets start from a copy of the data you were using the first time you open them, so none of them is empty. After that, you can edit each preset separately.':'If you only use one preset, everything works the same as before.')],
   ['Is anything overwritten?','No. The dragon setups (Descended, True Awakening) and gems (Lv.35 or higher) in My Spec can’t be used in Rookie League, so they are not brought in. Accessories and pendants come from your My Spec preset, just like now.'],
   ['Does anything else change?','No. My Spec, Guild War, Colosseum, Champion League and the manual rookie calculator stay the same. Settings such as buffs and potions are still shared by all presets.'],
   ['Do I need to do anything?','No. Press OK and carry on as before.']],
  foot:'As before, rookie data is saved only in this browser.',ok:'OK',
  here:n=>`You are viewing the rookie data for the ${n} preset. Switching presets in My Spec switches the dragons and gems too.`,
  copied:(n,f)=>`This is the rookie data for the ${n} preset. It is your first time here, so the data you were using in ${f} was copied over. Editing it here does not change ${f}.`,
  empty:n=>`The rookie data for the ${n} preset is empty. Enter it again, or copy saved data. Copying leaves the original as it is.`,
  bring:n=>`Copy from ${n}`,brought:'Copied. It is now saved separately in this preset',
  bak:t=>`Your rookie data from before overwriting (${t}) is still kept.`,undo:'Undo',undone:'Restored the data from before overwriting',back:'Your cleared rookie data has been restored',
  undoAsk:(a,b)=>`Restore the data from before overwriting (${a})?\nYour current data (${b}) will be kept in its place, so you can press Undo again to get it back.`,
  moved:n=>'Preset changed in another tab · '+n,fail:'Not saved: browser storage is full',
 },{
  base:'基本',guest:'（ログイン前）',other:'（別のアカウント）',gone:'（今の一覧にないプリセット）',preset:'プリセット',
  sum:c=>[c.d&&`ドラゴン${c.d}体`,c.j&&`ジェム${c.j}個`].filter(Boolean).join(' · '),
  dr:'ドラゴン',drN:c=>`${c.d}体`,drT:c=>c.t.map((n,i)=>`チーム${i+1} ${n}`).join(' · '),
  gem:'ルーキー用ジェム',gemN:c=>`${c.j}個`,gemT:c=>`HP ${c.g[0]} · 攻 ${c.g[1]} · 防 ${c.g[2]}`,
  title:'ルーキー大戦もプリセットごとに保存されるようになりました',
  safe:'今お使いのルーキーデータは上書きも削除もされません。すべてそのまま残っています。',
  now:'そのまま残っているデータ',nowX:'4★精霊オプションとチームごとの最低ステータスもそのままです。',
  faq:many=>[
   ['何が変わりますか？','マイスペックでプリセットを切り替えると、ルーキー大戦のドラゴン・ジェム・チームごとの最低ステータスもそのプリセットのものに切り替わります。'+(many?'ほかのプリセットも、初めて開いたときに使っていたデータをコピーして始まるので、空にはなりません。そのあとはプリセットごとに別々に編集できます。':'プリセットが1つだけなら、これまでとまったく同じです。')],
   ['上書きされる情報はありますか？','ありません。マイスペックのドラゴン設定（降臨・真覚醒）とジェム（35以上）はルーキー大戦では使えない値なので、入ってきません。アクセサリー・ペンダントはこれまで通りマイスペックのプリセットの値を使います。'],
   ['ほかのデータも変わりますか？','いいえ。マイスペック、ギルド戦、コロシアム、チャンピオン大戦、ルーキーの手動計算機はそのままです。バフやポーションなどの計算設定は、これまで通りすべてのプリセットで共通です。'],
   ['何かする必要はありますか？','ありません。［確認］を押して、これまで通りお使いください。']],
  foot:'ルーキーデータはこれまで通り、この端末（ブラウザ）にだけ保存されます。',ok:'確認',
  here:n=>`${n} プリセットのルーキーデータを表示しています。マイスペックでプリセットを切り替えると、ドラゴン・ジェムも一緒に切り替わります。`,
  copied:(n,f)=>`${n} プリセットのルーキーデータです。初めて開いたので、${f} で使っていたデータをそのままコピーしておきました。ここで編集しても ${f} のデータは変わりません。`,
  empty:n=>`${n} プリセットのルーキーデータは空です。新しく入力するか、保存済みのデータをコピーできます。コピーしても元のデータはそのまま残ります。`,
  bring:n=>`${n} からコピー`,brought:'コピーしました。これからはこのプリセットに別々に保存されます',
  bak:t=>`上書きする前のルーキーデータ（${t}）を保管しています。`,undo:'元に戻す',undone:'上書きする前のデータに戻しました',back:'空になっていたルーキーデータを元に戻しました',
  undoAsk:(a,b)=>`上書きする前のデータ（${a}）に戻しますか？\n今のデータ（${b}）は代わりに保管されるので、もう一度押すと元に戻せます。`,
  moved:n=>'別のタブで切り替えたプリセットに合わせました · '+n,fail:'保存容量が足りないため保存できませんでした',
 }][LANG];

 // ── 프리셋 ───────────────────────────────────────────────────
 function list(){const P=rd(K.presets);return P&&P.v===2&&Array.isArray(P.presets)&&P.presets.length?P:{activeId:'p1',presets:[{id:'p1',name:'기본'}]};}
 const uid=()=>String((rd('community_user')||{}).id||'');
 // 프리셋 id는 계정마다 다른데 처음부터 있는 '기본'(p1)만 모두 같아서 계정을 붙여 구분한다. 로그아웃하면 마지막으로 쓰던 계정 것을 이어서 쓴다
 const slotOf=id=>{if(id!=='p1')return id;const a=uid()||get(K.acct);return a?'p1@'+a:'p1';};
 function now(){
  const u=uid(),P=list();
  if(u&&get(K.acct)!==u)wr(K.acct,u);
  return slotOf(P.presets.some(x=>x.id===P.activeId)?P.activeId:P.presets[0].id);
 }
 // 로그인하기 전에 쓰던 '기본'은 로그인한 계정의 '기본'으로 이어진다
 function claim(slot){
  if(!slot.startsWith('p1@'))return;
  const g=rd(K.set+'p1'),o=rd(K.old);
  if(g&&!get(K.set+slot)&&wr(K.set+slot,g))del(K.set+'p1');
  if(o&&o.slot==='p1'&&!get(K.set+'p1'))wr(K.old,{...o,slot});
 }
 const nick=n=>!n||n==='기본'?TX.base:String(n);
 const own=slot=>{const x=list().presets.find(p=>slotOf(p.id)===slot);return x?x.name:null;};
 function title(slot,s){
  const n=own(slot);if(n!==null)return nick(n);
  // 지금 목록에 없는 것: 지운 프리셋인지, 로그인 전 것인지, 다른 계정 것인지
  const me=uid()||get(K.acct)||'',who=slot==='p1'?'':slot.startsWith('p1@')?slot.slice(3):me;
  return nick(((s||rd(K.set+slot))||{}).nm)+' '+(who===me?TX.gone:who?TX.other:TX.guest);
 }

 // ── 데이터 ───────────────────────────────────────────────────
 const pick=s=>({teams:(s&&s.teams)||[],gemInv:(s&&s.gemInv)||{},minst:(s&&s.minst)||[]});   // 프리셋마다 따로 두는 것
 const sig=s=>JSON.stringify(pick(s));
 const cfg=s=>JSON.stringify([s.rounds,s.round,s.metric,s.enc,s.pot]);                          // 모든 프리셋이 같이 쓰는 계산 설정
 function count(s){
  const p=pick(s),t=[0,1,2].map(i=>(p.teams[i]||[]).filter(q=>q&&q.name).length);
  const g=STAT.map(k=>Object.values(p.gemInv[k]||{}).reduce((a,n)=>a+(Number(n)||0),0));
  return {t,g,d:t[0]+t[1]+t[2],j:g[0]+g[1]+g[2],m:p.minst.some(x=>x&&x.on)};
 }
 const has=s=>{const c=count(s);return c.d+c.j>0;};
 const blank=s=>{const p=pick(s);return !has(p)&&!p.teams.some(t=>t&&t.length)&&!p.minst.some(m=>m&&(m.on||m.hp||m.atk||m.def));};
 const pack=(s,slot,cp)=>JSON.stringify({...pick(s),nm:own(slot)??(rd(K.set+slot)||{}).nm??'기본',at:Date.now(),...(cp?{cp}:{})});   // cp: 어디서 복사해 온 것인지 (여기서 고치기 전까지)

 let SLOT='',RAW=null;            // 이 화면이 불러온 프리셋과, 마지막으로 읽거나 쓴 저장값
 let CFG='',GEAR=null;            // 마지막으로 본 계산 설정·장비
 let BAD=false,RUN=0;             // 저장 실패 / 계산 중
 let FT=null,DLG=null,NOTE='',NOTED=null,BACK=false;

 // 루키에서 처음 여는 프리셋에 넣을 데이터: 빈 화면이 되지 않게 방금까지 쓰던 프리셋 것을 복사한다 (원래 것은 그대로 남는다)
 function seed(main){
  const from=main&&main._slot;
  if(has(main)&&(from===undefined||from===SLOT))return {s:main};
  const all=sources(),o=rd(K.old);
  const x=all.find(v=>v.slot===from)||(has(main)?{slot:from,s:main}:all.sort((a,b)=>(b.s.at||0)-(a.s.at||0))[0]);
  if(x)return {s:x.s,cp:{slot:x.slot,nm:x.s.nm}};
  return o&&has(o.set)?{s:o.set,cp:{slot:o.slot}}:null;
 }
 function load(){
  const main=rd(K.main);
  SLOT=now();claim(SLOT);
  const old=rd(K.old);let set=rd(K.set+SLOT),first=!set;
  if(old&&old.over&&old.slot===SLOT&&!has(set)){   // 12월 25일 새벽까지 안내창에 있던 '덮어쓰기'로 비운 사람: 새로 넣은 게 없으면 원래대로 되돌린다
   set=pick(old.set);BACK=true;
   if(wr(K.set+SLOT,pack(set,SLOT)))wr(K.old,{...old,over:0});
  }else if(first){
   const x=seed(main);
   if(x){set=pick(x.s);wr(K.set+SLOT,pack(set,SLOT,x.cp));}
  }
  // 프리셋별로 나누기 전부터 쓰던 데이터가 있으면 원본을 따로 남기고, 처음 한 번 안내한다
  if(main&&main._slot===undefined&&has(main)&&!old)wr(K.old,{at:Date.now(),slot:SLOT,ask:first?1:0,over:0,set:pick(main)});
  RAW=get(K.set+SLOT);
  return {...main,...pick(set)};
 }
 // 못 저장했으면 이유를 돌려준다
 function store(){
  try{
   // 용·젬을 안 고쳤으면 다시 쓰지 않는다 (같은 프리셋을 연 다른 탭이 막 고친 걸 되돌리지 않게)
   const was=RAW&&JSON.parse(RAW);
   if(was?sig(normState(pick(was)))!==sig(S):!blank(S)){const r=pack(S,SLOT);localStorage.setItem(K.set+SLOT,r);RAW=r;if(was&&was.cp)note(true);}
   localStorage.setItem(K.main,JSON.stringify({...S,_slot:SLOT}));
   CFG=cfg(S);BAD=false;return '';
  }catch(e){BAD=true;return TX.fail;}
 }
 function flush(){if(!saveT&&!BAD)return '';clearTimeout(saveT);saveT=null;return store();}

 // ── 화면 ─────────────────────────────────────────────────────
 function draw(clear){
  if(clear){   // 다른 프리셋으로 계산한 결과는 지운다 (수동 계산기로 보내면 섞이므로)
   EDIT_UID=null;D_ATTR='';LAST_BEST=null;
   const r=d.getElementById('result');if(r)r.innerHTML='';
  }
  renderDragonTeams();renderSetting();loadSpec();w.renderSpecLine();note(true);
 }
 function apply(s){clearTimeout(saveT);saveT=null;S=normState({...S,...pick(s)});const e=store();draw(true);return e;}
 function reload(clear){const {page,dteam}=S;S=normState({...load(),page,dteam});CFG=cfg(S);draw(clear);}
 function toast(msg){
  d.querySelectorAll('.rkp-toast').forEach(x=>x.remove());
  const t=d.createElement('div');t.className='rkp-toast';t.dataset.noJa='';t.setAttribute('role','status');t.textContent=msg;
  d.body.appendChild(t);setTimeout(()=>t.remove(),3200);
 }
 function tell(msg){if(d.visibilityState==='hidden')NOTE=msg;else toast(msg);}   // 화면이 가려져 있으면 돌아왔을 때 알려준다

 // 복사해 올 수 있는 다른 루키 데이터 (지금 프리셋 목록 순서, 목록에 없는 것은 뒤로)
 function sources(){
  const out=[],ids=list().presets.map(x=>slotOf(x.id)),at=x=>{const i=ids.indexOf(x.slot);return i<0?99:i;};
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);if(!k||!k.startsWith(K.set))continue;
   const slot=k.slice(K.set.length),s=slot===SLOT?null:rd(k);
   if(has(s))out.push({slot,s});
  }
  return out.sort((a,b)=>at(a)-at(b)||(b.s.at||0)-(a.s.at||0));
 }
 // 내 드래곤 탭 안내 줄: 지금 어느 프리셋인지 / 복사해서 시작했는지 / 다 지웠으면 복사해 오기 / 덮어쓴 적이 있으면 되돌리기
 function note(force){
  const el=d.getElementById('rk-note');if(!el)return;
  const none=!has(S);if(!force&&none===NOTED)return;
  NOTED=none;
  const b=n=>`<b>${esc(n)}</b>`,name=title(SLOT),o=rd(K.old),src=none?sources():[],cp=(rd(K.set+SLOT)||{}).cp,rows=[];
  if(src.length)rows.push(`<p>${TX.empty(b(name))}</p><div class="rkp-btns">${src.map(x=>`<button type="button" class="btn" data-i="${esc(x.slot)}">${esc(TX.bring(title(x.slot,x.s)))} <small>${esc(TX.sum(count(x.s)))}</small></button>`).join('')}</div>`);
  else if(cp)rows.push(`<p>${TX.copied(b(name),b(title(cp.slot,cp)))}</p>`);
  else if(list().presets.length>1)rows.push(`<p>${TX.here(b(name))}</p>`);
  if(o&&o.over&&o.slot===SLOT)rows.push(`<div class="rkp-undo"><span>${esc(TX.bak(TX.sum(count(o.set))))}</span><button type="button" class="btn" data-undo>${esc(TX.undo)}</button></div>`);
  const html=rows.length?`<div class="sec"><div class="sec-bd rkp-note" data-no-ja>${rows.join('')}</div></div>`:'';
  if(html===el._html)return;   // 그대로면 다시 그리지 않는다 (누르는 도중에 버튼이 바뀌지 않게)
  el._html=html;el.innerHTML=html;
  el.querySelectorAll('[data-i]').forEach(x=>x.onclick=()=>bring(x.dataset.i));
  const u=el.querySelector('[data-undo]');if(u)u.onclick=undo;
 }
 function bring(slot){
  follow();   // 그 사이 프리셋이 바뀌었으면 먼저 맞춘다
  const s=rd(K.set+slot);
  if(slot===SLOT||!has(s)||has(S)){note(true);return;}
  tell(apply(s)||TX.brought);
 }
 function undo(){
  follow();
  const o=rd(K.old);if(!o||!o.over||o.slot!==SLOT){note(true);return;}
  const mine=!blank(S),cur=sig(S);
  if(has(S)&&!confirm(TX.undoAsk(TX.sum(count(o.set)),TX.sum(count(S)))))return;
  const e=apply(o.set);
  if(!e)wr(K.old,mine?{...o,at:Date.now(),set:JSON.parse(cur)}:{...o,over:0});   // 지금 것과 맞바꿔서 다시 되돌릴 수 있게
  note(true);tell(e||TX.undone);
 }

 // ── 다른 탭에서 바뀐 것 따라가기 ─────────────────────────────
 function follow(){
  clearTimeout(FT);FT=null;
  if(DLG&&!(rd(K.old)||{}).ask)close();   // 같은 안내를 다른 탭에서 먼저 확인했다
  const to=now(),moved=to!==SLOT,dirty=!!saveT||BAD;
  const other=!dirty&&get(K.set+SLOT)!==RAW,set=!dirty&&cfg(rd(K.main)||{})!==CFG,gear=get(K.spec)!==GEAR;
  if(!(moved||other||set||gear)){note(true);return;}
  if(RUN||DLG){FT=setTimeout(follow,400);return;}   // 계산하거나 안내를 읽는 중이면 끝난 뒤에
  GEAR=get(K.spec);
  if(moved||other||set){
   const from=SLOT,before=sig(S),err=moved?flush():'';
   if(err){tell(err);return;}   // 고치던 걸 저장하지 못하면 이 프리셋에 그대로 있는다
   reload(moved);
   if(moved)wr(K.main,{...S,_slot:SLOT});   // 다음에 처음 여는 프리셋은 방금 보던 이 데이터를 복사한다
   if(BACK){BACK=false;tell(TX.back);}
   else if(moved&&(from.split('@')[0]!==SLOT.split('@')[0]||sig(S)!==before))tell(TX.moved(title(SLOT)));
  }else{loadSpec();w.renderSpecLine();}
 }

 // ── 처음 한 번: 쓰던 데이터가 그대로라는 안내 (고르는 것 없이 확인만) ──
 function close(){
  if(!DLG)return;
  DLG.remove();DLG=null;
  d.documentElement.style.overflow='';
  const app=d.querySelector('.u-app');if(app)app.inert=false;
 }
 function ask(){
  const o=rd(K.old);if(!o||!o.ask||DLG)return;
  const c=count(o.set);
  const ov=DLG=d.createElement('div');ov.className='rkp-ov';ov.dataset.noJa='';
  ov.innerHTML=`<div class="rkp" role="alertdialog" aria-modal="true" aria-labelledby="rkp-t" aria-describedby="rkp-d">
   <div class="rkp-bd">
    <h2 id="rkp-t" tabindex="-1">${TX.title}</h2>
    <p id="rkp-d" class="rkp-safe">${TX.safe}</p>
    <div class="rkp-now"><div class="k">${TX.now}</div>
     ${c.d?`<div><b>${TX.dr} ${TX.drN(c)}</b><span>${TX.drT(c)}</span></div>`:''}
     ${c.j?`<div><b>${TX.gem} ${TX.gemN(c)}</b><span>${TX.gemT(c)}</span></div>`:''}
     <div class="k x">${TX.nowX}</div></div>
    <dl>${TX.faq(list().presets.length>1).map(([q,a])=>`<dt>${q}</dt><dd>${a}</dd>`).join('')}</dl>
    <p class="rkp-foot">${TX.foot}</p>
   </div>
   <div class="rkp-ft"><button type="button" class="rkp-go">${TX.ok}</button></div></div>`;
  const ok=()=>{const cur=rd(K.old);if(cur&&cur.ask)wr(K.old,{...cur,ask:0});close();follow();};
  ov.querySelector('.rkp-go').onclick=ok;
  ov.onkeydown=e=>{if(e.key==='Escape')ok();};
  d.body.appendChild(ov);
  d.documentElement.style.overflow='hidden';
  const app=d.querySelector('.u-app');if(app)app.inert=true;
  ov.querySelector('#rkp-t').focus({preventScroll:true});
 }

 const css=`
.rkp-ov{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:12px}
.rkp-ov *{box-sizing:border-box}
.rkp{width:100%;max-width:640px;max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);display:flex;flex-direction:column;overflow:hidden;
 background:var(--sf);border:1px solid var(--bd2);border-radius:14px;color:var(--text2);font-size:14px;line-height:1.65;word-break:${LANG===2?'normal':'keep-all'};overflow-wrap:anywhere}
.rkp-bd{padding:22px 22px 16px;overflow-y:auto;overscroll-behavior:contain}
.rkp h2{margin:0 0 8px;font-size:19px;line-height:1.4;font-weight:700;color:var(--text)}
.rkp-ov h2:focus-visible{outline:none}
.rkp p{margin:0}
.rkp .k{font-size:12.5px;color:var(--dim);margin-bottom:4px}
.rkp-now{margin-top:14px;padding:12px 14px;border-radius:10px;background:var(--sf2)}
.rkp-now b{display:inline-block;margin-right:10px;color:var(--text);font-weight:600}
.rkp-now span{font-size:13px;color:var(--dim)}
.rkp-now .x{margin:4px 0 0}
.rkp .rkp-safe{font-size:15px;font-weight:600;color:var(--gold)}
.rkp-note small{font-size:11.5px;font-weight:500;opacity:.8}
.rkp dl{margin:16px 0 0}
.rkp dt{font-weight:600;color:var(--text)}
.rkp dd{margin:0 0 9px;font-size:13.5px}
.rkp-foot{font-size:12.5px;color:var(--dim)}
.rkp-ft{padding:12px 22px;padding-bottom:max(12px,env(safe-area-inset-bottom));border-top:1px solid var(--bd)}
.rkp-go{width:100%;min-height:46px;border:1px solid var(--gold);border-radius:9px;background:var(--gold);color:var(--bg);font-family:inherit;font-size:15px;font-weight:700;cursor:pointer}
.rkp-note{font-size:12.5px;line-height:1.7;color:var(--text2);word-break:${LANG===2?'normal':'keep-all'};overflow-wrap:anywhere}
.rkp-note p{margin:0}
.rkp-note b{color:var(--text)}
.rkp-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.rkp-btns .btn{padding:7px 12px}
.rkp-undo{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}
*+.rkp-undo{margin-top:10px}
.rkp-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:10001;width:max-content;max-width:90vw;padding:10px 20px;border-radius:8px;background:var(--gold);color:var(--bg);font-size:13px;font-weight:700;text-align:center;pointer-events:none}
@media(max-width:980px){.rkp-toast{bottom:84px}}
@media(max-width:520px){.rkp-bd{padding:18px 16px 14px}.rkp-ft{padding-left:16px;padding-right:16px}.rkp h2{font-size:18px}}`;

 function start(){
  const st=d.createElement('style');st.textContent=css;d.head.appendChild(st);
  GEAR=get(K.spec);CFG=cfg(S);
  const run0=w.run;   // 계산하는 동안에는 데이터를 바꾸지 않는다
  w.run=async function(){follow();RUN++;try{return await run0.apply(this,arguments);}finally{RUN--;}};
  const line0=w.renderSpecLine;   // 프리셋이 여러 개면 보유 현황에 어느 프리셋인지 같이 보여 준다
  w.renderSpecLine=function(){
   line0.apply(this,arguments);
   const el=d.getElementById('spec-line');if(!el||list().presets.length<2)return;
   const x=d.createElement('span');x.dataset.noJa='';x.innerHTML=`${TX.preset} <b>${esc(title(SLOT))}</b>`;el.prepend(x);
  };
  w.addEventListener('storage',e=>{if(e.key===null||[K.spec,K.presets,K.main,K.old,K.set+SLOT,'community_user'].includes(e.key)){clearTimeout(FT);FT=setTimeout(follow,100);}});
  d.addEventListener('visibilitychange',()=>{if(d.visibilityState==='hidden')flush();else{follow();if(NOTE){toast(NOTE);NOTE='';}}});
  w.addEventListener('pagehide',flush);
  w.addEventListener('pageshow',e=>{if(e.persisted)follow();});
  w.renderSpecLine();note(true);ask();
  if(BACK){BACK=false;tell(TX.back);}
 }
 return {load,store,note,start};
})(window,document);
