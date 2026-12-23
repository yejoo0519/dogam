/* 내 스펙 프리셋 저장 (KR/EN/JA my.html 공용)
 * 탭을 여러 개 켜 두거나 폰·PC를 같이 써도 프리셋끼리 덮어쓰지 않게 한다.
 *  - 다른 탭에서 프리셋을 바꾸거나 저장하면 이 탭도 그 내용으로 맞춘다.
 *  - 이 탭에서 고치던 것은 고치고 있던 프리셋에만 저장한다.
 *  - 클라우드에는 그 사이 다른 기기에서 바뀐 것을 먼저 받아온 뒤, 이 탭에서 고친 프리셋만 얹어서 올린다.
 * my.html 본문 스크립트의 P · S · saveT · specData · applySpec · localSave · renderAll 등을 쓴다. */
const PresetSync=(function(){
 'use strict';
 const EN=/\/en\//.test(location.pathname);
 const TX=EN?{moved:n=>'Preset changed in another tab · '+n,cloud:'Loaded changes made on another device'}
  :{moved:n=>'다른 탭에서 바꾼 프리셋으로 맞췄어요 · '+n,cloud:'다른 기기에서 바꾼 내용을 불러왔어요'};
 const FRESH=20000;                            // 이 시간 안에 클라우드와 맞췄으면 돌아왔을 때 다시 확인하지 않는다
 const pendKey=()=>SPEC_KEY.replace(/_spec$/,'_dragon_pending');
 const sendKey=()=>SPEC_KEY.replace(/_spec$/,'_preset_unsent');
 const uid=()=>String((getUser()||{}).id||'');
 const parse=t=>{try{return t?JSON.parse(t):null;}catch(e){return null;}};
 const isV2=q=>!!(q&&q.v===2&&Array.isArray(q.presets)&&q.presets.length);
 const gearNow=()=>({accCards:S.accCards,gems:S.gems,pendants:S.pendants,coll:S.coll,ownedDragons:S.ownedDragons||[]});

 let seen=null;                                // 이 탭이 마지막으로 읽거나 쓴 저장값 [스펙, 프리셋 묶음, 계정]
 let cloudRaw=null,cloudAt=0;                  // 마지막으로 본 클라우드 내용과 시각
 const touched=new Set(),removed=new Set();    // 이 탭에서 고치거나 지웠는데 아직 클라우드에 못 올린 프리셋
 const now=()=>[localStorage.getItem(SPEC_KEY),localStorage.getItem(PRESET_KEY),uid()];
 function mark(){seen=now();}
 function loaded(raw){cloudRaw=typeof raw==='string'?raw:JSON.stringify(raw);cloudAt=Date.now();}

 let note='';
 function tell(msg){if(document.visibilityState==='hidden')note=msg;else showToast(msg);}   // 화면이 가려져 있으면 돌아왔을 때 알려준다

 // 다른 탭이 저장한 게 있으면 이 탭도 맞춘다. 프리셋이 바뀌어서 화면을 새로 그렸으면 true
 function follow(){
  if(!P||!seen)return false;
  const cur=now();
  if(cur.every((v,i)=>v===seen[i]))return false;
  const L=parse(cur[1]),spec=parse(cur[0]);
  if(!isV2(L)||!spec){seen=cur;return false;}
  const same=!cur[2]||cur[2]===seen[2];        // 같은 계정 (로그아웃만 된 경우는 같은 데이터를 이어서 쓴다)
  const edited=!!saveT,mine=P.activeId,before=JSON.stringify(specData()),gear=edited?gearNow():null;
  clearTimeout(saveT);saveT=null;
  const moved=L.activeId!==mine||!same;
  if(!same){touched.clear();removed.clear();cloudRaw=null;cloudAt=0;}
  else if(moved&&edited){
   // 아직 저장 안 한 수정은 고치고 있던 프리셋 자리에만 넣는다 (드래곤은 이 화면에서 고치지 않으므로 그대로)
   const x=L.presets.find(q=>q.id===mine);
   if(x){x.data={...x.data,...gear};touched.add(mine);try{localStorage.setItem(PRESET_KEY,JSON.stringify(L));}catch(e){}}
  }
  P=L;
  applySpec({...(activePreset().data||{}),...spec,...(moved?null:gear)});
  mark();
  if(moved||JSON.stringify(specData())!==before)renderAll();else renderPresetBar();
  if(moved){
   if(touched.size)push();
   tell(TX.moved(activePreset().name));
  }else if(edited)qSave();
  return moved;
 }

 // 프리셋 하나 합치기: 클라우드 최신본(theirs)에, 지난번에 본 것(base)과 비교해서 이 탭에서 바꾼 항목만 얹는다
 const norm=d=>({accCards:d.accCards||[],gems:{...mkSpec().gems,...(d.gems||{})},pendants:d.pendants||[],coll:{...mkSpec().coll,...(d.coll||{})},ownedDragons:d.ownedDragons||[]});
 const diff=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
 function merge(theirs,ours,base,dragons){
  const out={...theirs,data:{...(theirs.data||{})}},o=norm(ours.data||{}),b=base&&norm(base.data||{});
  if(touched.has(theirs.id)){
   for(const f in o)if(!b||diff(o[f],b[f]))out.data[f]=o[f];
   if(!base||ours.name!==base.name)out.name=ours.name;
  }
  if(dragons&&ours.data&&ours.data.dragonCards)out.data.dragonCards=ours.data.dragonCards;
  return out;
 }

 // 클라우드 최신본에 이 탭에서 고친 것만 얹어서 P를 새로 만든다. 올리기 직전(push)과 이 화면으로 돌아왔을 때(back) 부른다
 async function pull(){
  const id=uid();if(!id||!P)return false;
  const pend0=!!localStorage.getItem(pendKey());   // 이 기기에 아직 못 올린 드래곤이 있나
  let rows,t0,n=0;
  do{t0=Date.now();rows=await supabase('GET','users',null,`?id=eq.${id}&select=spec_data`);}while(Date.now()-t0>10000&&++n<3);
  if(id!==uid())return false;
  cloudAt=Date.now();
  follow();                                    // 이 기기의 다른 탭에서 바뀐 것부터
  const r=rows&&rows[0]&&rows[0].spec_data;
  if(!r)return true;                           // 계정에 저장된 스펙이 아직 없음 → 이 기기 것을 그대로 올린다
  const txt=typeof r==='string'?r:JSON.stringify(r),C=parse(txt),B=parse(cloudRaw);
  cloudRaw=txt;
  if(!isV2(C))return true;                     // 예전 형식 → 이 기기 것으로 바꿔 올린다
  if(saveT)touched.add(P.activeId);
  syncActive();
  const pend=pend0||!!localStorage.getItem(pendKey());
  sending().ids.forEach(i=>touched.add(i));    // 이 기기의 다른 탭이 막 저장해서 올리려는 프리셋도 옛날 것으로 되돌리지 않는다
  const list=C.presets.filter(x=>!removed.has(x.id)).map(x=>{
   const m=P.presets.find(q=>q.id===x.id),b=isV2(B)?B.presets.find(q=>q.id===x.id):null,act=x.id===P.activeId;
   const dragons=act?pend:touched.has(x.id)&&!!m&&(!b||diff((m.data||{}).dragonCards,(b.data||{}).dragonCards));
   return m&&(touched.has(x.id)||dragons)?merge(x,m,b,dragons):x;
  });
  P.presets.forEach(x=>{if(touched.has(x.id)&&!list.some(q=>q.id===x.id))list.push(x);});   // 이 탭에서 새로 만든 프리셋
  if(!list.length)return true;
  const before=JSON.stringify(specData()),has=k=>list.some(x=>x.id===k);
  P={...C,activeId:has(P.activeId)?P.activeId:has(C.activeId)?C.activeId:list[0].id,presets:list};   // 챔대 편성(cham)은 늘 클라우드 것
  applySpec(activePreset().data||{});
  const changed=JSON.stringify(specData())!==before;
  if(changed||JSON.stringify(P)!==localStorage.getItem(PRESET_KEY))localSave();
  if(changed){renderAll();tell(TX.cloud);}else renderPresetBar();
  return true;
 }

 // 올리는 중 표시: 전송이 끊기면 다음에 여는 화면이 이어서 올린다 (sb_config.js restoreUnsentPresets)
 function sending(){const m=parse(localStorage.getItem(sendKey()));return m&&m.uid===uid()&&Date.now()-m.t<180000?m:{ids:[],rm:[]};}

 // 클라우드에 올리기. 한 번에 하나씩, 늘 최신본을 받아서 고친 것만 얹은 뒤 올린다
 let chain=Promise.resolve();
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 function queue(fn){chain=Promise.race([chain,sleep(15000)]).then(()=>cloudLock(fn)).catch(e=>console.warn('cloud save failed:',e));return chain;}
 function push(){
  if(!getUser()||!P)return;
  const m=sending();
  try{localStorage.setItem(sendKey(),JSON.stringify({uid:uid(),t:Date.now(),ids:[...new Set([...m.ids,...touched])],rm:[...new Set([...m.rm,...removed])]}));}catch(e){}
  queue(async()=>{
   if(!await pull())return;
   const id=uid();
   const ids=[...touched],rm=[...removed],body=cloudBody();
   touched.clear();removed.clear();
   try{
    await supabase('PATCH','users',{spec_data:body},`?id=eq.${id}`);
    cloudRaw=body;cloudAt=Date.now();
    localStorage.removeItem(pendKey());
    if(!touched.size&&!removed.size)localStorage.removeItem(sendKey());
   }catch(e){ids.forEach(i=>touched.add(i));rm.forEach(i=>removed.add(i));throw e;}
  });
 }

 function leave(){try{if(saveT)doSave();}catch(e){}}   // 다른 탭·앱으로 넘어가기 전에 바로 저장
 function back(){
  follow();
  if(note){showToast(note);note='';}
  if(!uid()||!P||!cloudAt||saveT)return;
  if(touched.size||removed.size)push();        // 지난번에 못 올린 것이 있으면 다시
  else if(Date.now()-cloudAt>FRESH)queue(pull);
 }
 let t=null;
 window.addEventListener('storage',e=>{
  if(e.key!==null&&![SPEC_KEY,PRESET_KEY,'community_user'].includes(e.key))return;
  clearTimeout(t);t=setTimeout(follow,80);
 });
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')leave();else back();});
 window.addEventListener('pagehide',leave);
 window.addEventListener('pageshow',e=>{if(e.persisted)back();});
 window.addEventListener('online',()=>{try{back();}catch(e){}});

 // 이 프리셋에서 고친 게 있으면(저장 대기 중인 장비, 못 올린 드래곤) 올릴 목록에 넣는다
 function keep(){if(saveT||localStorage.getItem(pendKey()))touched.add(P.activeId);}
 return {follow,mark,loaded,push,keep,touch:id=>touched.add(id),drop:id=>{touched.delete(id);removed.add(id);}};
})();
