/* 루키대전 자동 계산기 — 용·젬·팀별 최소 스탯을 내 스펙 프리셋마다 따로 저장한다 (KR/EN/JA 공용)
 * 이 기기에 저장하는 것
 *  - _rookie_set|<프리셋> : 그 프리셋의 용·젬·최소 스탯
 *  - _rookie_auto         : 지금 화면 전체. 버프·물약 같은 계산 설정은 모든 프리셋이 같이 쓴다 (프리셋별로 나누기 전에는 전부 여기에만 있었다)
 *  - _rookie_old          : 프리셋별로 나누기 전부터 있던 데이터. 덮어쓸지 처음 한 번 묻고, 덮어쓴 뒤에도 되돌릴 수 있게 남겨 둔다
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
  intro:'내 스펙에서 프리셋을 바꾸면 루키대전의 용·젬도 그 프리셋 것으로 바뀌어요. 시작하기 전에 지금 있는 루키 데이터를 어떻게 할지 한 번만 여쭤볼게요.',
  now:'지금 저장된 루키 데이터',ask:'이 데이터를 덮어쓸까요?',rec:'추천',
  keepT:'덮어쓰지 않고 그대로 두기',
  keep1:'바뀌거나 지워지는 값이 없어요. 지금까지 쓰던 그대로 이어서 쓰면 돼요.',
  keepN:'바뀌거나 지워지는 값이 없어요. 아래에서 고른 프리셋에 넣고 이어서 써요.',
  where:'넣어 둘 프리셋 (여러 개 골라도 돼요)',cur:'사용 중',has:'이미 루키 데이터가 있어요',
  overT:'덮어쓰고 새로 시작하기',overL:'지워지는 것',
  overI:c=>[c.d&&`용 ${c.d}마리와 4성 정령 옵션`,c.j&&`루키 젬 ${c.j}개`,c.m&&'팀별 최소 스탯'],
  overD:'내 스펙의 용 셋팅(강림·진각)과 젬(35 이상)은 루키대전에서 쓸 수 없어서 대신 채워 넣을 값이 없어요. 빈 상태에서 새로 입력하게 돼요.',
  faq:[
   ['덮어쓰지 않아도 괜찮나요?','네, 괜찮아요. 장신구·펜던트는 어느 쪽을 골라도 지금처럼 내 스펙 프리셋 값을 써요. 용·젬은 루키대전에서만 쓰는 값이라 그대로 둬도 계산에 문제없어요.'],
   ['다른 데이터도 바뀌나요?','아니요. 내 스펙, 길드전, 콜로세움, 챔대, 루키 수동 계산기, 버프·물약 같은 계산 설정은 어느 쪽을 골라도 그대로예요.'],
   ['나중에 프리셋을 바꾸면 이 데이터가 사라지나요?','아니요. 프리셋마다 따로 저장돼서, 원래 프리셋으로 돌아오면 그대로 있어요.'],
   ['잘못 고르면 어떡하죠?','덮어쓰기 전 데이터는 이 기기에 보관해 둬요. 내 드래곤 탭의 [되돌리기]를 누르면 다시 돌아와요.']],
  foot:'루키 데이터는 전처럼 이 기기(브라우저)에만 저장돼요.',
  goKeep:'그대로 두기',goOver:'덮어쓰기',
  kept1:'그대로 이어서 쓰면 돼요',keptN:n=>`루키 데이터를 넣어 뒀어요 · ${n}`,overed:'비웠어요. [되돌리기]로 다시 가져올 수 있어요',
  here:n=>`지금 ${n} 프리셋의 루키 데이터를 보고 있어요. 내 스펙에서 프리셋을 바꾸면 용·젬도 같이 바뀌어요.`,
  empty:n=>`${n} 프리셋에는 아직 루키 데이터가 없어요. 새로 입력하거나, 저장된 데이터를 복사해 와서 시작할 수 있어요. 복사해도 원래 데이터는 그대로 남아요.`,
  bring:n=>`${n}에서 복사`,brought:'복사해 왔어요. 이제 이 프리셋에 따로 저장돼요',
  bak:t=>`덮어쓰기 전 루키 데이터(${t})를 보관하고 있어요.`,undo:'되돌리기',undone:'덮어쓰기 전 데이터로 되돌렸어요',
  undoAsk:(a,b)=>`덮어쓰기 전 데이터(${a})로 되돌릴까요?\n지금 데이터(${b})는 대신 보관돼서, 한 번 더 되돌리면 다시 돌아와요.`,
  moved:n=>'다른 탭에서 바꾼 프리셋으로 맞췄어요 · '+n,fail:'저장 공간이 부족해서 저장하지 못했어요',
 },{
  base:'Default',guest:'(before login)',other:'(another account)',gone:'(preset not in your list)',preset:'Preset',
  sum:c=>[c.d&&`${c.d} dragon${s1(c.d)}`,c.j&&`${c.j} gem${s1(c.j)}`].filter(Boolean).join(' · '),
  dr:'Dragons',drN:c=>`${c.d}`,drT:c=>c.t.map((n,i)=>`Team ${i+1}: ${n}`).join(' · '),
  gem:'Rookie gems',gemN:c=>`${c.j}`,gemT:c=>`HP ${c.g[0]} · ATK ${c.g[1]} · DEF ${c.g[2]}`,
  title:'Rookie League data is now saved per preset',
  intro:'When you switch presets in My Spec, the dragons and gems in Rookie League now switch with it. Before you start, please choose once what to do with the rookie data you already have.',
  now:'Your saved rookie data',ask:'Overwrite this data?',rec:'Recommended',
  keepT:'Don’t overwrite, keep it as is',
  keep1:'Nothing is changed or deleted. Just carry on as before.',
  keepN:'Nothing is changed or deleted. Your data goes into the presets you pick below.',
  where:'Presets to put it in (pick one or more)',cur:'in use',has:'This preset already has rookie data',
  overT:'Overwrite and start fresh',overL:'Deleted',
  overI:c=>[c.d&&`${c.d} dragon${s1(c.d)} and their 4★ spirit options`,c.j&&`${c.j} rookie gem${s1(c.j)}`,c.m&&'minimum stats per team'],
  overD:'The dragon setups (Descended, True Awakening) and gems (Lv.35 or higher) in My Spec can’t be used in Rookie League, so there is nothing to fill in instead. You would start empty and enter everything again.',
  faq:[
   ['Is it OK not to overwrite?','Yes. Accessories and pendants come from your My Spec preset either way, just like now. Dragons and gems are only used in Rookie League, so keeping them causes no problems.'],
   ['Does anything else change?','No. My Spec, Guild War, Colosseum, Champion League, the manual rookie calculator, and settings such as buffs and potions stay the same either way.'],
   ['Will this data disappear if I switch presets later?','No. Each preset keeps its own rookie data, so it is still there when you switch back.'],
   ['What if I choose wrong?','The data from before overwriting is kept on this device. Press Undo on the My Dragons tab to get it back.']],
  foot:'As before, rookie data is saved only in this browser.',
  goKeep:'Keep as is',goOver:'Overwrite',
  kept1:'Kept as is. Carry on as before',keptN:n=>`Rookie data saved to · ${n}`,overed:'Cleared. Press Undo to get it back',
  here:n=>`You are viewing the rookie data for the ${n} preset. Switching presets in My Spec switches the dragons and gems too.`,
  empty:n=>`The ${n} preset has no rookie data yet. Enter it from scratch, or start from a copy of saved data. Copying leaves the original as it is.`,
  bring:n=>`Copy from ${n}`,brought:'Copied. It is now saved separately in this preset',
  bak:t=>`Your rookie data from before overwriting (${t}) is still kept.`,undo:'Undo',undone:'Restored the data from before overwriting',
  undoAsk:(a,b)=>`Restore the data from before overwriting (${a})?\nYour current data (${b}) will be kept in its place, so you can press Undo again to get it back.`,
  moved:n=>'Preset changed in another tab · '+n,fail:'Not saved: browser storage is full',
 },{
  base:'基本',guest:'（ログイン前）',other:'（別のアカウント）',gone:'（今の一覧にないプリセット）',preset:'プリセット',
  sum:c=>[c.d&&`ドラゴン${c.d}体`,c.j&&`ジェム${c.j}個`].filter(Boolean).join(' · '),
  dr:'ドラゴン',drN:c=>`${c.d}体`,drT:c=>c.t.map((n,i)=>`チーム${i+1} ${n}`).join(' · '),
  gem:'ルーキー用ジェム',gemN:c=>`${c.j}個`,gemT:c=>`HP ${c.g[0]} · 攻 ${c.g[1]} · 防 ${c.g[2]}`,
  title:'ルーキー大戦もプリセットごとに保存されるようになりました',
  intro:'マイスペックでプリセットを切り替えると、ルーキー大戦のドラゴン・ジェムもそのプリセットのものに切り替わります。始める前に、今あるルーキーデータをどうするか一度だけ確認させてください。',
  now:'現在保存されているルーキーデータ',ask:'このデータを上書きしますか？',rec:'おすすめ',
  keepT:'上書きせずにそのまま残す',
  keep1:'変わる値や消える値はありません。これまで通りそのまま使えます。',
  keepN:'変わる値や消える値はありません。下で選んだプリセットに入れて、そのまま使えます。',
  where:'入れておくプリセット（複数選択できます）',cur:'使用中',has:'すでにルーキーデータがあります',
  overT:'上書きして新しく始める',overL:'消えるもの',
  overI:c=>[c.d&&`ドラゴン${c.d}体と4★精霊オプション`,c.j&&`ルーキー用ジェム${c.j}個`,c.m&&'チームごとの最低ステータス'],
  overD:'マイスペックのドラゴン設定（降臨・真覚醒）とジェム（35以上）はルーキー大戦では使えないため、代わりに入る値はありません。空の状態から入力し直すことになります。',
  faq:[
   ['上書きしなくても大丈夫ですか？','はい、大丈夫です。アクセサリー・ペンダントはどちらを選んでも、これまで通りマイスペックのプリセットの値を使います。ドラゴン・ジェムはルーキー大戦だけで使う値なので、残しておいても計算に問題はありません。'],
   ['ほかのデータも変わりますか？','いいえ。マイスペック、ギルド戦、コロシアム、チャンピオン大戦、ルーキーの手動計算機、バフやポーションなどの計算設定は、どちらを選んでもそのままです。'],
   ['あとでプリセットを切り替えると、このデータは消えますか？','いいえ。プリセットごとに別々に保存されるので、元のプリセットに戻せばそのまま残っています。'],
   ['間違えて選んだらどうなりますか？','上書きする前のデータはこの端末に保管されます。マイドラゴンタブの［元に戻す］を押すと復元できます。']],
  foot:'ルーキーデータはこれまで通り、この端末（ブラウザ）にだけ保存されます。',
  goKeep:'そのまま残す',goOver:'上書きする',
  kept1:'これまで通りそのまま使えます',keptN:n=>`ルーキーデータを入れました · ${n}`,overed:'空にしました。［元に戻す］で復元できます',
  here:n=>`${n} プリセットのルーキーデータを表示しています。マイスペックでプリセットを切り替えると、ドラゴン・ジェムも一緒に切り替わります。`,
  empty:n=>`${n} プリセットにはまだルーキーデータがありません。新しく入力するか、保存済みのデータをコピーして始められます。コピーしても元のデータはそのまま残ります。`,
  bring:n=>`${n} からコピー`,brought:'コピーしました。これからはこのプリセットに別々に保存されます',
  bak:t=>`上書きする前のルーキーデータ（${t}）を保管しています。`,undo:'元に戻す',undone:'上書きする前のデータに戻しました',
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
 const pack=(s,slot)=>JSON.stringify({...pick(s),nm:own(slot)??(rd(K.set+slot)||{}).nm??'기본',at:Date.now()});

 let SLOT='',RAW=null;            // 이 화면이 불러온 프리셋과, 마지막으로 읽거나 쓴 저장값
 let CFG='',GEAR=null;            // 마지막으로 본 계산 설정·장비
 let BAD=false,RUN=0;             // 저장 실패 / 계산 중
 let FT=null,DLG=null,NOTE='',NOTED=null;

 function load(){
  const main=rd(K.main);
  SLOT=now();claim(SLOT);
  let set=rd(K.set+SLOT);
  // 프리셋별로 나누기 전부터 쓰던 데이터: 원본을 남기고 지금 프리셋이 이어받는다 (이 프리셋에 이미 데이터가 있으면 건드리지 않는다)
  if(main&&main._slot===undefined&&has(main)&&!get(K.old)){
   const take=!has(set);
   if(take)set=pick(main);
   if(wr(K.old,{at:Date.now(),slot:SLOT,ask:take?1:0,over:0,set:pick(main)})&&take)wr(K.set+SLOT,pack(set,SLOT));
  }
  RAW=get(K.set+SLOT);
  return {...main,...pick(set)};
 }
 // 못 저장했으면 이유를 돌려준다
 function store(){
  try{
   // 용·젬을 안 고쳤으면 다시 쓰지 않는다 (같은 프리셋을 연 다른 탭이 막 고친 걸 되돌리지 않게)
   if(RAW?sig(JSON.parse(RAW))!==sig(S):!blank(S)){const r=pack(S,SLOT);localStorage.setItem(K.set+SLOT,r);RAW=r;}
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
 // 내 드래곤 탭 안내 줄: 지금 어느 프리셋인지 / 비어 있으면 복사해 오기 / 덮어쓴 적이 있으면 되돌리기
 function note(force){
  const el=d.getElementById('rk-note');if(!el)return;
  const none=!has(S);if(!force&&none===NOTED)return;
  NOTED=none;
  const b=n=>`<b>${esc(n)}</b>`,name=title(SLOT),o=rd(K.old),src=none?sources():[],rows=[];
  if(src.length)rows.push(`<p>${TX.empty(b(name))}</p><div class="rkp-btns">${src.map(x=>`<button type="button" class="btn" data-i="${esc(x.slot)}">${esc(TX.bring(title(x.slot,x.s)))} <small>${esc(TX.sum(count(x.s)))}</small></button>`).join('')}</div>`);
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
  if(DLG&&!(rd(K.old)||{}).ask)close();   // 같은 안내를 다른 탭에서 먼저 골랐다
  const to=now(),moved=to!==SLOT,dirty=!!saveT||BAD;
  const other=!dirty&&get(K.set+SLOT)!==RAW,set=!dirty&&cfg(rd(K.main)||{})!==CFG,gear=get(K.spec)!==GEAR;
  if(!(moved||other||set||gear)){note(true);return;}
  if(RUN||DLG){FT=setTimeout(follow,400);return;}   // 계산하거나 안내를 읽는 중이면 끝난 뒤에
  GEAR=get(K.spec);
  if(moved||other||set){
   const from=SLOT,before=sig(S),err=moved?flush():'';
   if(err){tell(err);return;}   // 고치던 걸 저장하지 못하면 이 프리셋에 그대로 있는다
   reload(moved);
   if(moved&&(from.split('@')[0]!==SLOT.split('@')[0]||sig(S)!==before))tell(TX.moved(title(SLOT)));
  }else{loadSpec();w.renderSpecLine();}
 }

 // ── 처음 한 번: 있던 데이터를 덮어쓸지 묻기 ──────────────────
 function close(){
  if(!DLG)return;
  DLG.remove();DLG=null;
  d.documentElement.style.overflow='';
  const app=d.querySelector('.u-app');if(app)app.inert=false;
 }
 function ask(){
  const o=rd(K.old);if(!o||!o.ask||DLG)return;
  const c=count(o.set),P=list(),many=P.presets.length>1,act=now();
  const rows=P.presets.map(x=>({slot:slotOf(x.id),name:nick(x.name)}));
  const sel=new Set([rows.some(x=>x.slot===o.slot)?o.slot:SLOT]);
  let mode='keep';
  const ov=DLG=d.createElement('div');ov.className='rkp-ov';ov.dataset.noJa='';
  ov.innerHTML=`<div class="rkp" role="alertdialog" aria-modal="true" aria-labelledby="rkp-t" aria-describedby="rkp-d">
   <div class="rkp-bd">
    <h2 id="rkp-t" tabindex="-1">${TX.title}</h2>
    <p id="rkp-d">${TX.intro}</p>
    <div class="rkp-now"><div class="k">${TX.now}</div>
     ${c.d?`<div><b>${TX.dr} ${TX.drN(c)}</b><span>${TX.drT(c)}</span></div>`:''}
     ${c.j?`<div><b>${TX.gem} ${TX.gemN(c)}</b><span>${TX.gemT(c)}</span></div>`:''}</div>
    <h3>${TX.ask}</h3>
    <div class="rkp-opt" data-m="keep"><label><input type="radio" name="rkp" value="keep" checked><span class="t">${TX.keepT}<em>${TX.rec}</em></span><span class="x">${many?TX.keepN:TX.keep1}</span></label>
     ${many?`<div class="rkp-pre"><div class="k">${TX.where}</div>${rows.map((x,i)=>{const busy=x.slot!==o.slot&&has(rd(K.set+x.slot));
      return `<button type="button" class="chip" data-s="${i}"${busy?` disabled title="${esc(TX.has)}"`:''}>${esc(x.name)}${x.slot===act?` <small>${TX.cur}</small>`:''}</button>`;}).join('')}</div>`:''}</div>
    <div class="rkp-opt over" data-m="over"><label><input type="radio" name="rkp" value="over"><span class="t">${TX.overT}</span>
     <span class="x"><b>${TX.overL}</b>${LANG===2?'：':': '}${TX.overI(c).filter(Boolean).join(LANG===2?'、':', ')}</span><span class="x">${TX.overD}</span></label></div>
    <dl>${TX.faq.map(([q,a])=>`<dt>${q}</dt><dd>${a}</dd>`).join('')}</dl>
    <p class="rkp-foot">${TX.foot}</p>
   </div>
   <div class="rkp-ft"><button type="button" class="rkp-go"></button></div></div>`;
  const go=ov.querySelector('.rkp-go');
  const paint=()=>{
   ov.querySelectorAll('.rkp-opt').forEach(x=>x.classList.toggle('on',x.dataset.m===mode));
   ov.querySelectorAll('input[name=rkp]').forEach(x=>x.checked=x.value===mode);
   ov.querySelectorAll('[data-s]').forEach(x=>{const on=sel.has(rows[+x.dataset.s].slot);x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});
   go.textContent=mode==='over'?TX.goOver:TX.goKeep;go.classList.toggle('over',mode==='over');
   go.disabled=mode==='keep'&&!sel.size;
  };
  ov.querySelectorAll('input[name=rkp]').forEach(x=>x.onchange=()=>{mode=x.value;paint();});
  ov.querySelectorAll('[data-s]').forEach(x=>x.onclick=()=>{const s=rows[+x.dataset.s].slot;sel.has(s)?sel.delete(s):sel.add(s);mode='keep';paint();});
  go.onclick=()=>{
   const cur=rd(K.old);
   if(cur&&cur.ask){
    clearTimeout(saveT);saveT=null;
    const set=pick(rd(K.set+cur.slot)||cur.set),over=mode==='over';
    if(!over)sel.forEach(s=>{if(s!==cur.slot&&!has(rd(K.set+s)))wr(K.set+s,pack(set,s));});
    if(wr(K.old,{...cur,ask:0,over:over?1:0,set})&&(over||!sel.has(cur.slot)))del(K.set+cur.slot);
    close();reload(true);store();
    tell(over?TX.overed:many?TX.keptN(rows.filter(x=>sel.has(x.slot)).map(x=>x.name).join(LANG===2?'、':', ')):TX.kept1);
   }
   close();follow();
  };
  paint();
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
.rkp h3{margin:18px 0 9px;font-size:15.5px;font-weight:700;color:var(--text)}
.rkp p{margin:0}
.rkp .k{font-size:12.5px;color:var(--dim);margin-bottom:4px}
.rkp-now{margin-top:14px;padding:12px 14px;border-radius:10px;background:var(--sf2)}
.rkp-now b{display:inline-block;margin-right:10px;color:var(--text);font-weight:600}
.rkp-now span{font-size:13px;color:var(--dim)}
.rkp-opt{border:1px solid var(--bd2);border-radius:10px;margin-bottom:8px}
.rkp-opt.on{border-color:var(--gold);background:var(--accent-bg)}
.rkp-opt.over.on{border-color:var(--red);background:none}
.rkp-opt label{display:block;position:relative;margin:0;padding:12px 14px 12px 42px;font-size:14px;font-weight:400;line-height:1.6;color:inherit;cursor:pointer}
.rkp-opt input{appearance:none;-webkit-appearance:none;position:absolute;left:14px;top:15px;width:18px;height:18px;margin:0;padding:0;border:2px solid var(--dim);border-radius:50%;background:none;cursor:pointer}
.rkp-opt input:checked{border:5px solid var(--gold)}
.rkp-opt.over input:checked{border-color:var(--red)}
.rkp-opt .t{display:block;font-size:15px;font-weight:600;color:var(--text)}
.rkp-opt em{margin-left:8px;padding:1px 7px;border-radius:5px;background:var(--gold);color:var(--bg);font-size:11.5px;font-weight:700;font-style:normal;white-space:nowrap}
.rkp-opt .x{display:block;margin-top:4px;font-size:13.5px}
.rkp-opt .x b{color:var(--red);font-weight:600}
.rkp-pre{padding:0 14px 13px 42px}
.rkp-opt:not(.on) .rkp-pre{opacity:.45}
.rkp-pre .chip{min-height:36px;padding:6px 13px;margin:2px 6px 4px 0;font-size:13px;font-weight:600;color:var(--text2)}
.rkp-pre .chip.on{color:var(--gold)}
.rkp-pre .chip:disabled{opacity:.45;cursor:not-allowed}
.rkp-pre small,.rkp-note small{font-size:11.5px;font-weight:500;opacity:.8}
.rkp dl{margin:16px 0 0}
.rkp dt{font-weight:600;color:var(--text)}
.rkp dd{margin:0 0 9px;font-size:13.5px}
.rkp-foot{font-size:12.5px;color:var(--dim)}
.rkp-ft{padding:12px 22px;padding-bottom:max(12px,env(safe-area-inset-bottom));border-top:1px solid var(--bd)}
.rkp-go{width:100%;min-height:46px;border:1px solid var(--gold);border-radius:9px;background:var(--gold);color:var(--bg);font-family:inherit;font-size:15px;font-weight:700;cursor:pointer}
.rkp-go.over{background:none;border-color:var(--red);color:var(--red)}
.rkp-go:disabled{opacity:.45;cursor:not-allowed}
.rkp-note{font-size:12.5px;line-height:1.7;color:var(--text2);word-break:${LANG===2?'normal':'keep-all'};overflow-wrap:anywhere}
.rkp-note p{margin:0}
.rkp-note b{color:var(--text)}
.rkp-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.rkp-btns .btn{padding:7px 12px}
.rkp-undo{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}
*+.rkp-undo{margin-top:10px}
.rkp-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:10001;width:max-content;max-width:90vw;padding:10px 20px;border-radius:8px;background:var(--gold);color:var(--bg);font-size:13px;font-weight:700;text-align:center;pointer-events:none}
@media(max-width:980px){.rkp-toast{bottom:84px}}
@media(max-width:520px){.rkp-bd{padding:18px 16px 14px}.rkp-ft{padding-left:16px;padding-right:16px}.rkp h2{font-size:18px}.rkp-opt label{padding-left:40px}.rkp-pre{padding-left:40px}}`;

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
 }
 return {load,store,note,start};
})(window,document);
