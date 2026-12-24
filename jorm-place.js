var __DVR=/\/(en|ja)\//.test(location.pathname)?'../':'./';
(function(){
 'use strict';
var __accHit=function(n,q){q=String(q||'').trim().toLowerCase();if(!q)return true;n=String(n||'');if(n.toLowerCase().includes(q))return true;var L=window.EnLocale||window.JaLocale;return !!(L&&L.text&&String(L.text(n)).toLowerCase().includes(q));};
 const D=JormData,$=id=>document.getElementById(id),names={hp:'체력',atk:'공격',def:'방어',none:'없음'};
 const STORE='jorm-place-settings-v1',PEN=[13,14,15,16];
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const v=id=>$(id).value,n=id=>Number($(id).value);
 const fmt=x=>x===Number.MAX_VALUE||!Number.isFinite(x)?'피해 없음':x.toLocaleString('ko-KR',{maximumFractionDigits:1});
 let addQ=1,slots=Array(20).fill(null),spirits=[],units=[],freeUnits=[],selUnit=0,selected=0,worker=null,dirty=false,restoring=false,dragons=[],byId=new Map(),lastResult=null,resultPos=null;
 const blankSpirit=()=>({opts:[{stat:'hp',type:'%'},{stat:'atk',type:'%'},{stat:'def',type:'%'},{stat:'hp',type:'+'}],bonus:'hp'});
 let editing=blankSpirit();

 /* ---------- basic fields ---------- */
 Object.keys(D.gems).sort((a,b)=>D.gemNames[b]-D.gemNames[a]).forEach(k=>$('gem').add(new Option(String(D.gemNames[k]),k)));
 const gemHelp=()=>{const g=D.gems[v('gem')];$('gemNote').textContent=`체력 +${g.hp} / 공격 +${g.atk} / 방어 +${g.def}`;};
 $('gem').addEventListener('change',gemHelp);
 // 보유 젬: 스탯별 38·40·42·44젬 갯수 (저장 키는 jorm-data의 젬 키). 모자라면 36젬.
 const STOCK_KEYS=Object.keys(D.gems).filter(k=>D.gemNames[k]>36).sort((a,b)=>D.gemNames[b]-D.gemNames[a]),FALLBACK_GEM='36';
 let gemStock={hp:{},atk:{},def:{}};
 function renderGemGrid(){$('gemGrid').innerHTML=`<span></span>${['hp','atk','def'].map(k=>`<b class="${k}">${names[k]}</b>`).join('')}`+STOCK_KEYS.map(g=>`<span>${D.gemNames[g]}젬</span>${['hp','atk','def'].map(k=>`<input type="number" min="0" max="100" inputmode="numeric" data-gs="${k}" data-g="${g}" value="${gemStock[k][g]||0}" aria-label="${names[k]} ${D.gemNames[g]}젬 갯수">`).join('')}`).join('');}
 $('gemGrid').addEventListener('input',e=>{const el=e.target;if(!el.dataset.gs)return;gemStock[el.dataset.gs][el.dataset.g]=Math.max(0,Math.min(100,Math.trunc(Number(el.value))||0));changed();});
 function gemModeView(){const stock=v('gemMode')==='stock';$('gemStock').hidden=!stock;$('gemSame').hidden=stock;}
 $('gemMode').addEventListener('change',gemModeView);
 Object.keys(D.potions).map(Number).sort((a,b)=>a-b).forEach(k=>$('potion').add(new Option(k+'단계',String(k))));
 $('potion').value=String(Math.max(...Object.keys(D.potions).map(Number)));
 let normalGrade=null;
 function bossView(){const c=v('boss')==='corrupted',g=$('grade');
  document.querySelectorAll('[data-boss]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.boss===v('boss'))));
  if(c&&!g.disabled){normalGrade=g.value;g.value='9.0';}else if(!c&&g.disabled&&normalGrade){g.value=normalGrade;}
  g.disabled=c;g.title=c?'잠식된 요르문간드는 9.0 스탯으로 고정됩니다.':'';
  document.querySelector('.jp-legend .pen').hidden=!c;
  if(document.getElementById('board').children.length)renderBoard();}
 document.querySelectorAll('[data-boss]').forEach(b=>b.onclick=()=>{if(v('boss')===b.dataset.boss)return;$('boss').value=b.dataset.boss;bossView();changed()});
 document.querySelectorAll('[data-panel]').forEach(button=>button.onclick=()=>{
  document.querySelectorAll('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  document.querySelectorAll('[data-input-panel]').forEach(p=>p.hidden=p.dataset.inputPanel!==button.dataset.panel);
 });
 const penN=()=>Math.max(1,Math.min(10,Math.trunc(n('penHits'))||4)),penM=()=>Math.max(0,Math.min(5,Math.trunc(Number(v('penGuards')))||0));
 const equipMode=()=>v('mode')==='equip';
 // 현재 모드의 보유 드래곤 목록: 귀속 = units({id,spirit}), 해제 = freeUnits({id}). 해제는 20마리 초과 가능(안내).
 const curList=()=>equipMode()?units:freeUnits,MAX_UNITS=()=>equipMode()?20:40;
 const emptySpirit=()=>({opts:[{stat:'',type:'%'},{stat:'',type:'%'},{stat:'',type:'%'},{stat:'',type:'+'}],bonus:''});
 function modeView(){const eq=equipMode();selUnit=0;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===v('mode'))));
  $('freeBoard').hidden=true;$('equipList').hidden=false;$('unitEditor').hidden=!eq;
  const tab=document.querySelector('[data-panel=spirit]');tab.hidden=eq;if(eq&&tab.getAttribute('aria-pressed')==='true')document.querySelector('[data-panel=place]').click();
  $('placeTitle').textContent=eq?'보유 드래곤 (정령 귀속)':'보유 드래곤';
  $('placeHelp').textContent=eq?'오른쪽에서 드래곤을 눌러 추가하고, 왼쪽에서 드래곤을 눌러 귀속된 정령을 입력하세요. 자리는 계산기가 정합니다. (최대 20마리)':'오른쪽에서 드래곤을 눌러 추가하고 왼쪽에서 수량을 조절하세요. 정령은 정령 탭에 넣으면 계산기가 자리와 정령을 정합니다. (20마리 권장)';
  $('clearSlot').textContent='선택한 드래곤 빼기';$('clearSlot').hidden=!eq;
  if(dragons.length){renderBoard();renderUnits();renderDragons();}}
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(v('mode')===b.dataset.mode)return;$('mode').value=b.dataset.mode;modeView();changed()});
 function changed(){dirty=true;save();if(!$('results').hidden)$('status').textContent='설정이 변경되었습니다. 아래 결과는 이전 조건입니다. 다시 계산해 주세요.';}
 $('config').addEventListener('change',e=>{if(e.target.closest('#picker'))return;changed()});
 ['col-hp','col-atk','col-def','penHits','penGuards'].forEach(id=>$(id).addEventListener('input',changed));

 /* ---------- board ---------- */
 // 관통 자리는 잠식된 요르문간드에서만 사용합니다.
 const penOn=()=>v('boss')==='corrupted';
 const roleOf=pos=>pos<10?'front':penOn()&&PEN.includes(pos)?'pen':'dealer';
 const posLabel=pos=>pos<10?`앞 ${pos+1}`:`뒤 ${pos-9}`;
 const roleLabel={front:'앞라인',pen:'관통',dealer:'딜러'};
 const icon=d=>`<img src="${__DVR}dragon/${d.id}/profile/8.png" alt="" loading="lazy" onerror="this.onerror=null;this.src='${__DVR}dragon/${d.id}/adult.webp'">`;
 function slotCell(pos,inner,extra='',role=roleOf(pos)){return `<button type="button" class="jp-slot ${role}${extra}" data-pos="${pos}" aria-label="${posLabel(pos)} ${roleLabel[role]}">${inner}</button>`;}
 function boardHTML(cell){return ['앞라인','뒷라인'].map((label,row)=>`<div class="jp-row"><span class="jp-row-label">${label}</span><div class="jp-cells">${Array.from({length:10},(_,i)=>cell(row*10+i)).join('')}</div></div>`).join('');}
 function renderBoard(){
  $('board').innerHTML=boardHTML(pos=>{const d=byId.get(slots[pos]);return slotCell(pos,d?`${icon(d)}<span>${esc(d.name)}</span>`:`<em>${posLabel(pos)}</em>`,(pos===selected?' on':'')+(d?'':' empty'));});
  {const L=curList(),u=L[selUnit],d=u&&byId.get(u.id);$('placeCount').textContent=equipMode()?`${L.length}/20`:`${L.length}마리`;$('pickTitle').textContent='드래곤 추가';
   $('unitWarn').hidden=equipMode()||L.length<=20;return;}
  $('placeCount').textContent=`${slots.filter(Boolean).length}/20`;
  $('pickTitle').textContent=`${posLabel(selected)} · ${roleLabel[roleOf(selected)]}${byId.get(slots[selected])?' · '+byId.get(slots[selected]).name:''}`;
 }
 $('board').onclick=e=>{const b=e.target.closest('[data-pos]');if(!b)return;selected=Number(b.dataset.pos);renderBoard();renderDragons();};
 $('clearSlot').onclick=()=>{const L=curList();L.splice(selUnit,1);selUnit=Math.max(0,Math.min(selUnit,L.length-1));renderUnits();renderBoard();renderDragons();changed()};
 $('clearAll').onclick=()=>{if(equipMode())units=[];else freeUnits=[];selUnit=0;renderUnits();renderBoard();renderDragons();changed()};

 /* ---------- dragon picker ---------- */
 function loadDragons(){
  const src=window.DV1_DRAGONS;if(!src){$('dragons').innerHTML='<p class="muted">드래곤 목록을 불러오지 못했습니다.</p>';return}
  dragons=src.records.filter(r=>r.stages&&r.stages.advent&&r.type&&r.type!=='중립'&&D.types.includes(r.type+'형')).map(r=>({id:r.id,name:r.name.ko,aliases:(r.aliases&&r.aliases.ko)||[],type:r.type+'형',element:r.element}));
  byId=new Map(dragons.map(d=>[d.id,d]));
  slots=slots.map(id=>byId.has(id)?id:null);units=units.filter(u=>byId.has(u.id));freeUnits=freeUnits.filter(u=>byId.has(u.id));
  D.types.forEach(t=>$('dragonType').add(new Option(t,t)));
  [...new Set(dragons.map(d=>d.element))].forEach(e=>$('dragonElement').add(new Option(e,e)));
 }
 function renderDragons(){
  if(!dragons.length)return;const q=v('dragonSearch').trim(),t=v('dragonType'),el=v('dragonElement');
  const ld=$('ldOnly').getAttribute('aria-pressed')==='true';
  const list=dragons.filter(d=>(!q||d.name.includes(q)||d.aliases.some(a=>a.includes(q)))&&(!t||d.type===t)&&(!el||d.element===el)&&(!ld||d.element==='빛'||d.element==='어둠'));
  const cnt=new Map();curList().forEach(u=>cnt.set(u.id,(cnt.get(u.id)||0)+1));
  $('dragons').innerHTML=list.map(d=>`<button type="button" data-dragon="${d.id}" aria-pressed="${cnt.has(d.id)}">${icon(d)}<span>${esc(d.name)}<small>${esc(d.type)} · ${esc(d.element)}</small></span>${cnt.has(d.id)?`<em class="jp-cnt">×${cnt.get(d.id)}</em>`:''}</button>`).join('')||'<p class="muted">조건에 맞는 드래곤이 없습니다.</p>';
 }
 $('dragons').onclick=e=>{const b=e.target.closest('[data-dragon]');if(!b)return;
  {const L=curList();if(L.length>=MAX_UNITS()){$('status').textContent=`드래곤은 최대 ${MAX_UNITS()}마리까지 넣을 수 있습니다.`;return}
   const k=Math.min(addQ,MAX_UNITS()-L.length);for(let i=0;i<k;i++)L.push(equipMode()?{id:Number(b.dataset.dragon),spirit:emptySpirit()}:{id:Number(b.dataset.dragon)});
   if(k<addQ)$('status').textContent=`드래곤은 최대 ${MAX_UNITS()}마리까지 넣을 수 있습니다.`;selUnit=L.length-1;renderUnits();renderBoard();renderDragons();changed();return;}
  slots[selected]=Number(b.dataset.dragon);
  // Move to the next empty slot to speed up filling.
  const next=[...Array(20).keys()].map(i=>(selected+1+i)%20).find(i=>!slots[i]);if(next!==undefined)selected=next;
  renderBoard();renderDragons();changed();};
 $('ldOnly').onclick=()=>{const b=$('ldOnly');b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));renderDragons();};$('dragonSearch').oninput=renderDragons;$('dragonType').onchange=e=>{e.stopPropagation();renderDragons()};$('dragonElement').onchange=e=>{e.stopPropagation();renderDragons()};

 /* ---------- equipped units ---------- */
 const spSummary=s=>{const o=(s.opts||[]).filter(x=>x.stat&&x.stat!=='none');return o.length?o.map(x=>`<i class="sp-${x.stat}">${names[x.stat][0]}${x.type==='%'?'%':'+'}</i>`).join(' ')+(s.bonus&&s.bonus!=='none'?` · 부가 <i class="sp-${s.bonus}">${names[s.bonus][0]}</i>`:''):'정령 없음';};
 document.querySelector('.jp-addqty').onclick=e=>{const b=e.target.closest('[data-addq]');if(!b)return;addQ=Number(b.dataset.addq);document.querySelectorAll('[data-addq]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));};
 // 정령 해제: 같은 드래곤을 한 줄로 묶어 수량으로 조절.
 function renderGroups(){const order=[],cnt=new Map();freeUnits.forEach(u=>{if(!cnt.has(u.id))order.push(u.id);cnt.set(u.id,(cnt.get(u.id)||0)+1);});
  $('units').innerHTML=order.map(id=>{const d=byId.get(id);return d?`<div class="jp-group">${icon(d)}<span><b>${esc(d.name)}</b><small>${esc(d.type)} · ${esc(d.element)}</small></span><div class="jp-qty"><button type="button" data-gq="-" data-id="${id}" aria-label="${esc(d.name)} 1마리 빼기">−</button><b>${cnt.get(id)}</b><button type="button" data-gq="+" data-id="${id}" aria-label="${esc(d.name)} 1마리 더하기">+</button></div><button type="button" class="jp-gx" data-gq="x" data-id="${id}" aria-label="${esc(d.name)} 모두 빼기">✕</button></div>`:'';}).join('')||'<p class="muted">아직 추가한 드래곤이 없습니다. 오른쪽에서 눌러 추가하세요.</p>';}
 function renderUnits(){const eq=equipMode(),L=curList();
  if(!eq){$('units').classList.add('grouped');renderGroups();$('unitEditor').innerHTML='';return;}
  $('units').classList.remove('grouped');
  $('units').innerHTML=L.map((u,i)=>{const d=byId.get(u.id);return d?`<button type="button" class="jp-unit" data-unit="${i}" aria-pressed="${i===selUnit}">${icon(d)}<span><b>${esc(d.name)}</b><small>${esc(d.type)} · ${esc(d.element)}</small>${eq?`<small class="jp-unit-sp">${spSummary(u.spirit)}</small>`:''}</span></button>`:'';}).join('')||'<p class="muted">아직 추가한 드래곤이 없습니다.</p>';
  if(!eq){$('unitEditor').innerHTML='';return;}
  const u=units[selUnit],d=u&&byId.get(u.id);
  $('unitEditor').innerHTML=d?`<h3>${esc(d.name)} · 귀속 정령</h3><div class="toolbar" id="unitPresets"><button type="button" data-up="last">막플</button><button type="button" data-up="all">올퍼</button><button type="button" data-up="14">14플</button><button type="button" data-up="24">24플</button><button type="button" data-up="none">정령 없음</button></div>`+SpiritInput.options(u.spirit,'jpUnitOpt',[],(i,k,t)=>!k||!t?'—':t==='%'?Math.round(D.pct[i]*100)+'%':'+'+D.plus[k][i])+SpiritInput.bonus(u.spirit,'jpUnitBonus',[]):'';
 }
 window.jpUnitOpt=(i,field,value)=>{const u=units[selUnit];if(!u)return;u.spirit.opts[i][field]=value;renderUnits();changed()};
 window.jpUnitBonus=value=>{const u=units[selUnit];if(!u)return;u.spirit.bonus=value;renderUnits();changed()};
 $('units').onclick=e=>{const g=e.target.closest('[data-gq]');if(g){const id=Number(g.dataset.id),op=g.dataset.gq;
   if(op==='+'){if(freeUnits.length>=MAX_UNITS()){$('status').textContent=`드래곤은 최대 ${MAX_UNITS()}마리까지 넣을 수 있습니다.`;return}freeUnits.push({id});}
   else if(op==='-'){const i=freeUnits.map(u=>u.id).lastIndexOf(id);if(i>=0)freeUnits.splice(i,1);}
   else freeUnits=freeUnits.filter(u=>u.id!==id);
   renderUnits();renderBoard();renderDragons();changed();return;}
  const b=e.target.closest('[data-unit]');if(!b)return;selUnit=Number(b.dataset.unit);renderUnits();renderBoard();};
 $('unitEditor').addEventListener('click',e=>{const k=e.target.dataset&&e.target.dataset.up;if(!k)return;const u=units[selUnit];if(!u)return;
  if(k==='none')u.spirit=emptySpirit();else{const p={last:['%','%','%','+'],all:['%','%','%','%'],'14':['+','%','%','+'],'24':['%','+','%','+']}[k];u.spirit.opts.forEach((o,i)=>o.type=p[i]);}
  renderUnits();changed();});

 /* ---------- spirits ---------- */
 const optText=(o,i)=>o.stat&&o.stat!=='none'?`${names[o.stat]} ${o.type==='%'?Math.round(D.pct[i+1]*100)+'%':'+'+D.plus[o.stat][i+1]}`:'—';
 function renderEditor(){$('spiritEditor').innerHTML=SpiritInput.options(editing,'jpSpOpt',[],(i,k,t)=>!k||!t?'—':t==='%'?Math.round(D.pct[i]*100)+'%':'+'+D.plus[k][i])+SpiritInput.bonus(editing,'jpSpBonus',[]);}
 window.jpSpOpt=(i,field,value)=>{editing.opts[i][field]=value;renderEditor()};
 window.jpSpBonus=value=>{editing.bonus=value;renderEditor()};
 $('spPresets').onclick=e=>{const k=e.target.dataset.preset;if(!k)return;const p={last:['%','%','%','+'],all:['%','%','%','%'],'14':['+','%','%','+'],'24':['%','+','%','+']}[k];editing.opts.forEach((o,i)=>o.type=p[i]);renderEditor()};
 const spKey=s=>s.opts.map(o=>(o.stat||'none')+o.type).join(',')+'|'+(s.bonus||'none');
 $('addSpirit').onclick=()=>{
  const qty=Math.max(1,Math.min(20,Math.trunc(n('spiritQty'))||1));
  const s={opts:editing.opts.map(o=>({stat:o.stat||'none',type:o.type||'%'})),bonus:editing.bonus||'none',count:qty};
  if(s.opts.every(o=>o.stat==='none')&&s.bonus==='none'){$('status').textContent='옵션이 없는 정령은 추가하지 않습니다.';return}
  const same=spirits.find(x=>spKey(x)===spKey(s));if(same)same.count=Math.min(20,same.count+qty);else spirits.push(s);
  renderSpirits();changed();$('status').textContent='정령을 추가했습니다.';
 };
 // 추가한 정령: 주옵션(4옵 중 가장 많은 스탯)별로 묶어 카드로 보여 준다.
 const spMain=s=>{const c={hp:0,atk:0,def:0};s.opts.forEach(o=>{if(c[o.stat]!==undefined)c[o.stat]++;});const m=Math.max(c.hp,c.atk,c.def);if(!m)return'none';const top=Object.keys(c).filter(k=>c[k]===m);return top.length===1?top[0]:'mix';};
 const SP_GROUPS=[['atk','공격 위주'],['hp','체력 위주'],['def','방어 위주'],['mix','혼합'],['none','옵션 없음']];
 function renderSpirits(){
  const total=spirits.reduce((a,s)=>a+s.count,0);$('spiritCount').textContent=total?`${total}개`:'';$('spiritCount2').textContent=total?`${total}개 · ${spirits.length}종`:'';
  const card=(s,i)=>`<div class="jp-spc st-${spMain(s)}"><div class="jp-spc-opts">${s.opts.map((o,j)=>{const on=o.stat&&o.stat!=='none';return `<span class="${on?o.stat:''}"><b>${on?names[o.stat][0]:'—'}</b><small>${on?(o.type==='%'?Math.round(D.pct[j+1]*100)+'%':'+'+D.plus[o.stat][j+1]):''}</small></span>`;}).join('')}<span class="jp-spc-bonus ${s.bonus}"><b>${s.bonus&&s.bonus!=='none'?names[s.bonus][0]:'—'}</b><small>부가</small></span></div>
   <div class="jp-qty"><button type="button" data-sp="${i}" data-d="-1" aria-label="수량 줄이기">−</button><b>${s.count}</b><button type="button" data-sp="${i}" data-d="1" aria-label="수량 늘리기">+</button><button type="button" class="jp-gx" data-del="${i}" aria-label="삭제">✕</button></div></div>`;
  const html=SP_GROUPS.map(([k,label])=>{const items=spirits.map((s,i)=>[s,i]).filter(([s])=>spMain(s)===k);if(!items.length)return'';const n=items.reduce((a,[s])=>a+s.count,0);
   return `<div class="jp-spg st-${k}"><h4>${label} <small>${n}개</small></h4><div class="jp-spg-list">${items.map(([s,i])=>card(s,i)).join('')}</div></div>`;}).join('');
  $('spiritList').innerHTML=html||'<p class="muted">추가한 정령이 없습니다. 정령 없이도 계산할 수 있습니다.</p>';
 }
 $('spiritList').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.del!==undefined)spirits.splice(Number(b.dataset.del),1);
  else{const s=spirits[Number(b.dataset.sp)];s.count+=Number(b.dataset.d);if(s.count<1)spirits.splice(Number(b.dataset.sp),1);else s.count=Math.min(20,s.count);}
  renderSpirits();changed();};

 /* ---------- pendants ---------- */
 let pendItems=[],editPend={name:'태양',options:[]};
 const PSLOTS={태양:3,달:2,별:1};
 function resetEditPend(name){const n=PSLOTS[name]||3;editPend={name,options:Array.from({length:n},(_,i)=>editPend.options[i]||{stat:'hp',val:6})};}
 const statShort={hp:'체',atk:'공',def:'방'};
 function renderPendEditor(){
  $('pendType').innerHTML=Object.keys(PSLOTS).map(k=>`<button type="button" data-ptype="${k}" aria-pressed="${editPend.name===k}"><b>${k}</b><small>${PSLOTS[k]}옵</small></button>`).join('');
  $('pendOptEditor').innerHTML=editPend.options.map((o,i)=>`<div class="jp-pend-opt" data-stat="${o.stat}"><span class="jp-pend-no">${i+1}옵</span><div class="jp-pend-chips">${['hp','atk','def'].map(k=>`<button type="button" class="champ-chip${o.stat===k?' on-'+k:''}" data-po="${i}" data-pstat="${k}" aria-pressed="${o.stat===k}">${statShort[k]}</button>`).join('')}</div><div class="jp-pend-vals">${[6,5,4,3,2,1].map(x=>`<button type="button" data-po="${i}" data-val="${x}" aria-pressed="${o.val===x}">${x}</button>`).join('')}</div></div>`).join('');
  $('pendPreview').innerHTML=`<b>${editPend.name}</b>`+pendChips(editPend);
 }
 $('pendType').onclick=e=>{const b=e.target.closest('[data-ptype]');if(!b)return;resetEditPend(b.dataset.ptype);renderPendEditor();};
 $('pendOptEditor').onclick=e=>{const b=e.target.closest('[data-po]');if(!b)return;const o=editPend.options[Number(b.dataset.po)];if(b.dataset.val)o.val=Number(b.dataset.val);else o.stat=b.dataset.pstat;renderPendEditor();};
 const qtyStep=d=>{$('pendQty').value=Math.max(1,Math.min(99,(Math.trunc(n('pendQty'))||1)+d));};
 $('pendQtyDown').onclick=()=>qtyStep(-1);$('pendQtyUp').onclick=()=>qtyStep(1);
 const pendSum=p=>{const t={hp:0,atk:0,def:0};p.options.forEach(o=>t[o.stat]+=o.val);return t;};
 const pendKey=p=>{const t=pendSum(p);return p.name+':'+t.hp+','+t.atk+','+t.def;};
 const pendChips=p=>{const t=pendSum(p);return ['hp','atk','def'].filter(k=>t[k]).map(k=>`<span class="${k}">${names[k]} ${t[k]}%</span>`).join('');};
 $('addPend').onclick=()=>{const qty=Math.max(1,Math.min(99,Math.trunc(n('pendQty'))||1));const p={name:editPend.name,options:editPend.options.map(o=>({...o})),count:qty};
  const same=pendItems.find(x=>pendKey(x)===pendKey(p));if(same)same.count=Math.min(99,same.count+qty);else pendItems.push(p);renderPendList();changed();$('status').textContent='펜던트를 추가했습니다.';$('pendQty').value=1;};
 function renderPendList(){$('pendList').innerHTML=pendItems.map((p,i)=>`<div class="jp-spirit"><div class="jp-spirit-opts"><span><small>종류</small>${esc(p.name)}</span>${pendChips(p)}</div><div class="jp-qty"><button type="button" data-pi="${i}" data-d="-1" aria-label="수량 줄이기">−</button><b>${p.count}</b><button type="button" data-pi="${i}" data-d="1" aria-label="수량 늘리기">+</button><button type="button" data-pdel="${i}">삭제</button></div></div>`).join('')||'<p class="muted">추가한 펜던트가 없습니다. 펜던트 없이도 계산할 수 있습니다.</p>';pendCountView();}
 $('pendList').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pdel!==undefined)pendItems.splice(Number(b.dataset.pdel),1);
  else{const p=pendItems[Number(b.dataset.pi)];p.count+=Number(b.dataset.d);if(p.count<1)pendItems.splice(Number(b.dataset.pi),1);else p.count=Math.min(99,p.count);}
  renderPendList();changed();};
 function pendCountView(){const t=pendItems.reduce((a,p)=>a+p.count,0);$('pendCount').textContent=t?`${t}개`:'';}

 /* ---------- accessories (보유 수량) ---------- */
 let accStock={}; // 장신구 이름 → 보유 수
 const accLevel=a=>{const m=a.n.match(/\+\s?(\d+)/);return m?m[1]:'';};
 [...new Set(D.accessories.map(accLevel).filter(Boolean))].sort((a,b)=>b-a).forEach(l=>$('accLevel').add(new Option('+'+l,l)));
 const accPct=a=>[...['hp','atk','def'].filter(k=>a[k]).map(k=>`<span class="${k}">${names[k]} ${Math.round(a[k]*100)}%</span>`),...(a.crit?[`<span>크리 ${a.crit}%</span>`]:[]),...(a.eva?[`<span>회피 ${a.eva}%</span>`]:[])].join(' · ')||'—';
 // 표시 순서: 회피 깃털(아르하 +13·+14) → 황혼 수호자의 보주 → 빛의 뿔 → 나머지(레벨 높은 순). 같은 그룹은 레벨 높은 순.
 const accLv=a=>Number(accLevel(a))||0,accImg=a=>a.img||(a.n.startsWith('아르하의 깃털')?(D.accessories.find(x=>x.n.startsWith('아르하의 깃털')&&x.img)||{}).img:'');
 const accRank=a=>a.n.startsWith('아르하의 깃털')?0:a.n.startsWith('황혼 수호자의 보주')?1:a.n.startsWith('빛의 뿔')?2:3;
 const accOrder=D.accessories.map((a,i)=>i).sort((x,y)=>{const a=D.accessories[x],b=D.accessories[y];return accRank(a)-accRank(b)||(accRank(a)===0?accLv(a)-accLv(b):accLv(b)-accLv(a))||x-y;});
 function renderAccList(){
  if(!$('accList').children.length)$('accList').innerHTML=accOrder.map(i=>[D.accessories[i],i]).map(([a,i])=>`<div class="acc-item jp-acc" data-item="${i}">${accImg(a)?`<img src="${esc(accImg(a))}" alt="" loading="lazy">`:''}<span>${esc(a.n)}<small>${accPct(a)}</small></span><div class="jp-qty"><button type="button" data-acc="${i}" data-d="-1" aria-label="수량 줄이기">−</button><b data-accn="${i}">0</b><button type="button" data-acc="${i}" data-d="1" aria-label="수량 늘리기">+</button></div></div>`).join('');
  const q=v('accSearch').trim(),lv=v('accLevel'),own=$('accOwned').checked;
  $('accList').querySelectorAll('[data-item]').forEach(el=>{const a=D.accessories[Number(el.dataset.item)],n=accStock[a.n]||0;el.hidden=!((!q||__accHit(a.n,q))&&(!lv||accLevel(a)===lv)&&(!own||n>0));el.classList.toggle('on',n>0);el.querySelector('[data-accn]').textContent=n;});
  const t=Object.values(accStock).reduce((a,b)=>a+b,0);$('accCount').textContent=t?`${t}개`:'';
 }
 $('accList').onclick=e=>{const b=e.target.closest('[data-acc]');if(!b)return;const a=D.accessories[Number(b.dataset.acc)],n=Math.max(0,Math.min(20,(accStock[a.n]||0)+Number(b.dataset.d)));if(n)accStock[a.n]=n;else delete accStock[a.n];renderAccList();changed();};
 $('accSearch').addEventListener('input',e=>{e.stopPropagation();renderAccList();});
 ['accLevel','accOwned'].forEach(id=>$(id).addEventListener('change',e=>{e.stopPropagation();renderAccList();}));
 $('accClear').onclick=()=>{accStock={};renderAccList();changed();};

 /* ---------- save ---------- */
 const SAVED=['boss','mode','penHits','penGuards','grade','gemMode','gem','enchant','potion','col-hp','col-atk','col-def'];
 function save(){if(restoring)return;try{localStorage.setItem(STORE,JSON.stringify({v:1,fields:Object.fromEntries(SAVED.map(id=>[id,id==='grade'&&$('grade').disabled&&normalGrade?normalGrade:v(id)])),slots,spirits,units,freeUnits,gemStock,pendItems,accStock}))}catch(_){}globalThis.CalcCloud?.push(STORE);}
 function restore(){
  let s=null;try{s=JSON.parse(localStorage.getItem(STORE)||'null')}catch(_){}
  restoring=true;
  if(s&&s.v===1){
   for(const id of SAVED){const val=s.fields?.[id];if(val==null)continue;const el=$(id);if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===val))continue;el.value=val;}
   if(Array.isArray(s.slots)&&s.slots.length===20)slots=s.slots.map(x=>Number.isInteger(x)?x:null);
   if(Array.isArray(s.spirits))spirits=s.spirits.filter(x=>x&&Array.isArray(x.opts)&&x.opts.length===4).map(x=>({opts:x.opts.map(o=>({stat:['hp','atk','def'].includes(o.stat)?o.stat:'none',type:o.type==='+'?'+':'%'})),bonus:['hp','atk','def'].includes(x.bonus)?x.bonus:'none',count:Math.max(1,Math.min(20,x.count|0))}));
   const okSt=x=>['hp','atk','def'].includes(x)?x:'';
   if(Array.isArray(s.units))units=s.units.filter(u=>u&&Number.isInteger(u.id)).slice(0,20).map(u=>({id:u.id,spirit:{opts:[0,1,2,3].map(i=>({stat:okSt(u.spirit?.opts?.[i]?.stat),type:u.spirit?.opts?.[i]?.type==='+'?'+':'%'})),bonus:okSt(u.spirit?.bonus)}}));
   if(Array.isArray(s.pendItems))pendItems=s.pendItems.filter(p=>p&&PSLOTS[p.name]&&Array.isArray(p.options)&&p.options.length===PSLOTS[p.name]).map(p=>({name:p.name,options:p.options.map(o=>({stat:['hp','atk','def'].includes(o.stat)?o.stat:'hp',val:Math.max(1,Math.min(6,Math.trunc(Number(o.val))||6))})),count:Math.max(1,Math.min(99,p.count|0))}));
   if(Array.isArray(s.freeUnits))freeUnits=s.freeUnits.filter(u=>u&&Number.isInteger(u.id)).slice(0,40).map(u=>({id:u.id}));
   else freeUnits=slots.filter(Number.isInteger).map(id=>({id})); // 이전 버전: 칸에 놓은 드래곤을 목록으로
   if(s.accStock&&typeof s.accStock==='object'){const ok=new Set(D.accessories.map(a=>a.n));for(const [k,n] of Object.entries(s.accStock)){const c=Math.trunc(Number(n));if(ok.has(k)&&c>0)accStock[k]=Math.min(20,c);}}
   if(s.gemStock)for(const k of ['hp','atk','def'])for(const g of STOCK_KEYS){const n=Math.trunc(Number(s.gemStock[k]?.[g]));if(n>0)gemStock[k][g]=Math.min(100,n);}
  }
  // 일반 요르문간드는 현재 선택할 수 없습니다(코드는 유지). 잠식된 요르문간드로 고정.
  $('boss').value='corrupted';
  bossView();gemHelp();gemModeView();renderGemGrid();resetEditPend('태양');renderPendEditor();renderPendList();renderAccList();restoring=false;
 }
 $('resetSaved').onclick=async()=>{try{localStorage.removeItem(STORE)}catch(_){}await globalThis.CalcCloud?.clear(STORE);location.reload()};

 /* ---------- run ---------- */
 function config(){
  return {boss:v('boss'),grade:v('boss')==='corrupted'?'9.0':v('grade'),gem:v('gemMode')==='stock'?FALLBACK_GEM:v('gem'),gemStock:v('gemMode')==='stock'?gemStock:null,enchant:v('enchant'),potion:n('potion'),collection:Object.fromEntries(['hp','atk','def'].map(k=>[k,n('col-'+k)])),
   pen:!penOn()?null:{reference:true},hits:penN(),guards:penM(),mode:v('mode'),
   units:(equipMode()?units:freeUnits).map(u=>{const d=byId.get(u.id);return d?{dragon:{id:d.id,type:d.type,light:d.element==='빛',dark:d.element==='어둠'},spirit:u.spirit}:null}).filter(Boolean),
   slots:slots.map(id=>{const d=byId.get(id);return d?{id:d.id,type:d.type,light:d.element==='빛',dark:d.element==='어둠'}:null}),spirits,
   pendants:pendItems.length?{mode:'list',items:pendItems}:null,
   accessories:Object.keys(accStock).length?D.accessories.map((a,i)=>({i,count:accStock[a.n]||0})).filter(x=>x.count>0):null};
 }
 function finish(){worker?.terminate();worker=null;$('run').disabled=false;$('cancel').hidden=true;}
 $('cancel').onclick=()=>{finish();$('status').textContent='계산을 중단했습니다. 기존 결과는 유지됩니다.';};
 $('config').onsubmit=e=>{
  e.preventDefault();if(worker)return;const c=config();
  if(!c.units.length){$('status').textContent='배치할 드래곤을 한 마리 이상 넣어 주세요.';return}
  if(['hp','atk','def'].some(k=>!(c.collection[k]>=0))){$('status').textContent='컬렉션 수치를 확인해 주세요.';return}
  dirty=false;$('run').disabled=true;$('cancel').hidden=false;$('status').textContent='자리별 셋팅 계산 중…';
  try{worker=new Worker(__DVR+'jorm-place-engine.js?v=20261224b');}catch(error){finish();$('status').textContent='계산기를 시작하지 못했습니다. 웹 서버에서 페이지를 열어 주세요.';return}
  worker.onerror=()=>{finish();$('status').textContent='계산 파일을 불러오지 못했습니다.'};
  worker.onmessage=({data})=>{
   if(data.progress){$('status').textContent=`계산 중 ${Math.min(99,Math.floor(data.progress.done/data.progress.total*100))}%`;return}
   finish();if(data.error){$('status').textContent=data.error;return}
   lastResult={result:data.result,config:c};resultPos=null;renderResults();$('results').hidden=false;
   $('status').textContent='배치 계산 완료.'+(dirty?' 계산 중 설정이 변경되어 결과는 실행 당시 조건입니다.':'');
   $('results').scrollIntoView({behavior:'smooth',block:'start'});
  };
  worker.postMessage(c);
 };

 /* ---------- results ---------- */
 // 층 버프 추천: 결과 세팅은 그대로 두고 1~3층 버프(공30 / 공28+체2 / 공28+방2)를 최종 능력치에 곱해
 // 뒷라인이 버티는지만 비교합니다. 관통 칸 = 설정한 정타 n + 가드 m, 딜러 칸 = 정타 2 + 가드 1. 딜은 크리 반영 기대 피해.
 const BUFF_SETS=[{name:'공 30%',hp:0,atk:30,def:0},{name:'공 28% + 체 2%',hp:2,atk:28,def:0},{name:'공 28% + 방 2%',hp:0,atk:28,def:2}];
 function buffAdvice(result){const pen=result.pen;if(!pen)return null;const atk=pen.bossAtk,fl=v=>Math.floor(v+1e-9);
  const back=result.results.filter(x=>x.row&&x.pos>=10);
  return BUFF_SETS.map(b=>{let penOk=0,penN=0,dOk=0,dN=0,dealt=0;
   for(const x of back){const st=x.row.stats,hp=fl(st.hp*(1+b.hp/100)),def=fl(st.def*(1+b.def/100)),at=fl(st.atk*(1+b.atk/100)),K=x.dragon.light?20:16;
    const n1=fl(44*atk*16/(def*K+352)),gd=fl(44*atk*16/(def*K*3+352));
    if(x.role==='pen'){penN++;if(hp>pen.hits*n1+pen.guards*gd)penOk++;}else{dN++;if(hp>2*n1+gd)dOk++;}
    const dk=x.dragon.dark?1.25:1,p=(x.row.probability&&x.row.probability.kind==='crit')?x.row.probability.final/100:0;
    dealt+=fl(44*fl(at*dk)/297)*(1-p)+fl(44*fl(at*2*dk)/297)*p;}
   return {...b,penOk,penN,dOk,dN,dealt};});}
 function buffAdviceHTML(o){if(!o)return '';const base=o[0];let best=0;
  o.forEach((x,i)=>{if(!i)return;const b=o[best],sx=x.penOk*100+x.dOk,sb=b.penOk*100+b.dOk;if(sx>sb||(sx===sb&&best&&x.dealt>b.dealt))best=i;});
  const head=best===0?'<b>공 30% 그대로</b> · 체력·방어 2%를 먹어도 더 버티는 칸 없음':`<b>${o[best].name} 추천</b> · 관통 ${base.penOk}→${o[best].penOk}칸, 딜러 ${base.dOk}→${o[best].dOk}칸 생존`;
  return `<div class="jp-buff-advice"><div>${head}</div><ul>${o.map((x,i)=>`<li class="${i===best?'on':''}"><span>${x.name}</span><span>관통 ${NM()} ${x.penOk}/${x.penN}</span><span>딜러 2+1 ${x.dOk}/${x.dN}</span><span>뒷라인 딜 ${fmt(Math.round(x.dealt))}</span></li>`).join('')}</ul><small>지금 세팅 그대로 1~3층 버프만 바꿔 계산합니다. 관통 칸은 정타 ${lastResult&&lastResult.result.pen?lastResult.result.pen.hits:4} + 가드 ${lastResult&&lastResult.result.pen?lastResult.result.pen.guards:1}, 딜러 칸은 정타 2 + 가드 1을 버티는지 봅니다.</small></div>`;}
 // 속성 보정: 어둠 = 공격 ×1.25(보스에게 줄 때), 빛 = 방어 ×1.25(잠식에게 맞을 때). 표시는 +증가분, 피해 수치는 이미 적용된 값.
 function attrBonus(x,k,v){const c=lastResult&&lastResult.config;if(!c||c.boss!=='corrupted')return null;
  if(k==='atk'&&x.dragon.dark)return {v:Math.floor(v*1.25+1e-9)-v,label:'어둠 버프'};
  if(k==='def'&&x.dragon.light)return {v:Math.floor(v*1.25+1e-9)-v,label:'빛 버프'};return null;}
 // 보스(방어 275)에게 크리 1타: floor(44 × floor(공격 × 2 × 어둠보정) ÷ 297)
 const critHit=(x,r)=>{const dk=x.dragon.dark?1.25:1;return Math.floor(44*Math.floor(r.stats.atk*2*dk+1e-9)/297+1e-9);};
 const NM=()=>{const p=lastResult&&lastResult.result.pen;return p?`${p.hits}+${p.guards}`:'4+1';};
 function penState(r,hits,pen){if(!r||r.penHits==null)return {cls:'',text:'',short:''};
  if(r.penLeft>0)return {cls:'ok',text:`${NM()} OK`,short:'OK'};return {cls:'bad',text:`부족 · ${fmt(-r.penLeft+1)}`,short:'부족'};}
 function metricOf(x,hits,pen){const r=x.row;if(!r)return '—';if(x.role==='front')return fmt(Math.round(r.score));if(x.role==='pen')return penState(r,hits,pen).short;return fmt(Math.round(r.dealt));}
 function spiritHTML(s){if(!s)return '<b>정령 없음</b>';return `<div class="j-spirit-result">${s.opts.map((o,j)=>`<span class="${o.stat}"><small>${j+1}옵</small>${optText(o,j)}</span>`).join('')}</div><div class="${s.bonus}">부가옵 · ${names[s.bonus]||'없음'}</div>`;}
 const gemText=list=>{const m=new Map();list.forEach(g=>m.set(g,(m.get(g)||0)+1));return [...m].map(([g,n])=>`${D.gemNames[g]}×${n}`).join(' ');};
 function renderResults(){
  const {result,config:c}=lastResult,hits=c.hits,by=new Map(result.results.map(x=>[x.pos,x]));
  const pen=result.pen,s=result.summary;
  if(!by.has(resultPos))resultPos=result.results[0]?.pos;
  $('resultConditions').textContent=`${c.mode==='equip'?'정령 귀속 상태 · 자리 배치':'정령 해제 상태 (귀속X) · 정령 배분'} / ${c.boss==='corrupted'?'잠식된 요르문간드':'요르문간드'} / ${c.grade} / ${c.gemStock?'보유 젬 (부족분 36젬)':'젬 '+D.gemNames[c.gem]} / ${c.accessories?'보유 장신구':'장신구 제한 없음'} / ${c.pendants?'보유 펜던트':'펜던트 제한 없음'} / 물약 ${c.potion}단계 / ${pen&&pen.reference?`관통 실측값 (1회 = 121000 ÷ (방어 × 방어계수 + 22)) 기준 정타 ${hits} + 가드 ${pen.guards}`:pen?`관통 1회 ${fmt(c.pen.damage)} (방어 ${fmt(c.pen.def)} · ${c.pen.light?'빛':'빛 아님'}) 기준 정타 ${hits} + 가드 ${pen.guards}`:c.boss==='corrupted'?'관통 미입력 · 관통 자리도 딜러 셋팅':'뒷라인 전체 딜러 셋팅'}`;
  $('resultSummary').innerHTML=[
   pen?`<div class="${pen.passed===pen.total?'ok':'bad'}"><small>관통 정타 ${hits} + 가드 ${pen.guards} 통과</small><strong>${pen.passed}/${pen.total}</strong></div>`:'',

   result.mode==='equip'?`<div><small>배치한 드래곤</small><strong>${result.results.length}마리</strong></div>`:`<div><small>정령 사용</small><strong>${s.spiritsUsed}/${s.spiritsOwned}</strong></div>`,
   result.benched&&result.benched.length?`<div class="jp-bench"><small>배치 제외 ${result.benched.length}마리</small><strong>${result.benched.map(id=>esc(byId.get(id)?.name||id)).join(', ')}</strong></div>`:'',
   s.accessoriesOwned!=null?`<div><small>장신구 사용</small><strong>${s.accessoriesUsed}/${s.accessoriesOwned}</strong></div>`:'',
   s.pendantsOwned!=null?`<div><small>펜던트 사용</small><strong>${s.pendantsUsed}/${s.pendantsOwned}</strong></div>`:''].join('');
  $('buffAdvice').innerHTML=buffAdviceHTML(buffAdvice(result));
  $('resultBoard').innerHTML=boardHTML(pos=>{const x=by.get(pos),d=x&&byId.get(x.dragon.id);if(!x)return slotCell(pos,`<em>${posLabel(pos)}</em>`,' empty',pos<10?'front':c.boss==='corrupted'&&PEN.includes(pos)?'pen':'dealer');const ps=x.role==='pen'?penState(x.row,hits,pen):null;
   return slotCell(pos,`${d?icon(d):''}<span class="jp-metric ${ps?ps.cls:''}">${esc(metricOf(x,hits,pen))}</span>${x.spirit?'<i class="jp-sp-dot" title="정령 배정"></i>':''}`,x.pos===resultPos?' on':'',x.role);});
  $('resultList').innerHTML=result.results.filter(x=>x.pos===resultPos).map(x=>{const r=x.row,d=byId.get(x.dragon.id);if(!r)return '';const ps=x.role==='pen'?penState(r,hits,pen):null;
   const roleText=x.role==='front'?'앞라인 · 생존 점수':x.role==='pen'?'관통 자리 · 기대 피해':'딜러 · 기대 피해';
   return `<article class="j-result jp-card ${x.role}" id="jp-card-${x.pos}"><header><div class="j-rank-head"><span class="j-rank-badge">${posLabel(x.pos)}</span>${d?icon(d):''}<div><h3>${esc(d?d.name:x.dragon.type)}</h3><small>${esc(x.dragon.type)}${d?' · '+esc(d.element):''} · ${roleLabel[x.role]}</small></div></div><div class="j-metrics"><div class="primary"><small>${roleText}</small><strong>${fmt(x.role==='front'?r.score:r.dealt)}</strong></div>${x.role!=='front'?`<div><small>크리 시 피해</small><strong>${fmt(critHit(x,r))}</strong></div>`:''}${ps?`<div class="jp-pen ${ps.cls}"><small>관통 1회 ${fmt(r.penHit)}</small><strong>${ps.text}</strong></div>`:''}</div></header>
   <div class="j-final-stats">${['hp','atk','def'].map(k=>{const b=attrBonus(x,k,r.stats[k]);return `<div class="${k}"><small>${names[k]}</small><b>${fmt(r.stats[k])}${b?`<span class="jp-attr">+${fmt(b.v)} (${b.label})</span>`:''}</b></div>`;}).join('')}</div>
   <div class="j-gear"><div><small>정령</small>${spiritHTML(x.spirit)}</div>
   <div><small>장신구</small><b>${esc(r.accName||D.accessories[r.acc]?.n||'장신구 없음')}</b><div>인챈트 · ${names[r.enchant]}${r.enchant==='none'?'':' +21%'}</div></div>
   <div><small>젬 배분</small>${['hp','atk','def'].map(k=>`<span class="j-stat-chip ${k}">${names[k]} ${r.gems[k]}개${r.gemLv&&r.gems[k]?' · '+gemText(r.gemLv[k]):''}</span>`).join('')}</div>
   <div><small>펜던트${r.pend.name==='미착용'?'':' · '+esc(r.pend.name)}</small>${['hp','atk','def'].filter(k=>r.pend[k]).map(k=>`<span class="j-stat-chip ${k}">${names[k]} ${r.pend[k]}%</span>`).join('')||'미착용'}</div>
   <div><small>물약</small>${esc(r.potion.n)}</div>
   <div><small>${r.probability?.kind==='eva'?'회피율':'크리 확률'}</small>${r.probability?`<b class="prob">${fmt(r.probability.final)}%</b><span class="sub">기본 ${fmt(r.probability.base)}% + 장비 ${fmt(r.probability.gear)}%</span>`:'미적용'}</div></div>${detailHTML(x,c,result)}</article>`;}).join('');
 }
 const fl=v=>Math.floor(v+1e-9);
 // 관통 자리: 관통 공격을 몇 대 버티는지.
 function detailHTML(x,c,result){const r=x.row,st=r.stats,pen=result.pen;let h='';
  if(x.role==='pen'&&pen){const atk=pen.bossAtk,K=x.dragon.light?20:16;
   const n1=fl(44*atk*16/(st.def*K+352)),cr=fl(44*fl(atk*2)*16/(st.def*K+352)),gd=fl(44*atk*16/(st.def*K*3+352));
   const can=(left)=>left>0?Math.floor((left-1)/n1):-1; // 남은 체력으로 더 버티는 정타 수
   const pure=can(st.hp),withG=can(st.hp-gd);
   const gTxt=withG<0?'가드 1회만으로 사망':withG+1>pure?`정타 ${withG} + 가드 1 · <b class="ok">가드 시 1대 더</b>`:`정타 ${withG} + 가드 1 · 가드해도 추가 없음`;
   const H=pen.hits,G=pen.guards,left41=st.hp-H*n1-G*gd;
   h+=`<div class="jp-hits"><div class="jp-hits-head"><b>관통 피격</b> <span>정타 ${fmt(n1)} · 크리 ${fmt(cr)} · 가드 ${fmt(gd)}</span></div>
    <div class="jp-survive"><div><small>정타만</small><strong>${pure}대</strong></div><div><small>가드 1회 섞이면</small><strong>${withG<0?'—':withG+1+'대'}</strong><em>${gTxt}</em></div><div><small>정타 ${H} + 가드 ${G} 후 남은 체력</small><strong class="${left41>0?'':'bad'}">${fmt(left41)}</strong><em>${left41>0?'생존':'사망'}</em></div></div></div>`;}
  return h;}
 // 결과 배치판에서 누른 칸의 셋팅을 아래에 표시합니다.
 $('resultBoard').onclick=e=>{const b=e.target.closest('[data-pos]');if(!b||b.classList.contains('empty'))return;resultPos=Number(b.dataset.pos);renderResults();};

 restore();loadDragons();renderEditor();renderSpirits();modeView();renderBoard();renderUnits();renderDragons();
 globalThis.CalcCloud?.start(STORE);
})();
