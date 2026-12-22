/* 잠욜 수동 계산기 — 드래곤 한 마리의 탱·딜·관통 수치.
 * 공식 (잠식된 요르문간드, 20축복): 보스 공격 5500 · 방어 275.
 *  피해 = floor(44·X / (방어 × 방어계수 + 22)), X = floor(공격 × 패턴배율 × 크리배율), 빛 방어계수 1.25, 가드 ×3.
 *  아군 → 보스: floor(44·floor(공격 × 크리배율 × 어둠1.25) / (275 + 22)).
 *  패턴 X: 앞열 고정 5500 · 강한 단일/관통 앞열 8250 · 관통 연계 광역 5500 · 전체 생존자 2750 · 분배 최대 11000 · 관통 뒷열 2750.
 */
(function(){
 'use strict';
 const D=window.JormData,E=window.JormEngine,K3=['hp','atk','def'],names={hp:'체력',atk:'공격',def:'방어'};
 const $=id=>document.getElementById(id),v=id=>$(id).value,n=id=>Number($(id).value);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=x=>Number.isFinite(x)?(Math.round(x*10)/10).toLocaleString('ko-KR'):'—';
 const fl=x=>Math.floor(x+1e-9);
 const STORE='jorm-calc-settings-v1',BOSS_ATK=5500,BOSS_DEF=275;
 let mode='auto',spirit=emptySpirit(),worker=null,lastAuto=null,restoring=false;
 function emptySpirit(){return {opts:[{stat:'',type:'%'},{stat:'',type:'%'},{stat:'',type:'%'},{stat:'',type:'+'}],bonus:''};}

 /* ---------- 선택지 채우기 ---------- */
 D.types.forEach(t=>$('type').add(new Option(t,t)));$('type').value='공격형';
 const gemKeys=Object.keys(D.gems).sort((a,b)=>D.gemNames[b]-D.gemNames[a]);
 for(const id of ['g-val','a-gem'])gemKeys.forEach(k=>$(id).add(new Option(D.gemNames[k]+'젬',k)));
 const potLvs=Object.keys(D.potions).sort((a,b)=>b-a);
 for(const id of ['potLv','a-pot']){$(id).add(new Option('미사용','0'));potLvs.forEach(l=>$(id).add(new Option(l+'단계',l)));$(id).value=potLvs[0];}
 const accLevel=a=>{const m=a.n.match(/\+\s?(\d+)/);return m?m[1]:'';};
 [...new Set(D.accessories.map(accLevel).filter(Boolean))].sort((a,b)=>b-a).forEach(l=>$('accLevel').add(new Option('+'+l,l)));
 const accText=a=>[...K3.filter(k=>a[k]).map(k=>`${names[k]} ${Math.round(a[k]*100)}%`),...(a.crit?[`크리 ${a.crit}%`]:[]),...(a.eva?[`회피 ${a.eva}%`]:[])].join(' · ');
 function fillAcc(keep){const lv=v('accLevel'),cur=keep??v('acc');$('acc').innerHTML='<option value="">장신구 없음</option>'+D.accessories.map((a,i)=>(!lv||accLevel(a)===lv||String(i)===cur)?`<option value="${i}">${esc(a.n)}${accText(a)?' — '+esc(accText(a)):''}</option>`:'').join('');$('acc').value=cur&&$('acc').querySelector(`option[value="${cur}"]`)?cur:'';}
 $('accLevel').addEventListener('change',()=>{fillAcc();save();});
 function fillPotKind(keep){const lv=v('potLv'),cur=keep??v('potKind');const list=D.potions[lv]||[];$('potKind').innerHTML=list.length?list.map((p,i)=>`<option value="${i}">${esc(p.n.replace(/\s*\d+단계/,''))}</option>`).join(''):'<option value="">—</option>';if(cur!==''&&list[cur])$('potKind').value=cur;else{const c=list.findIndex(p=>p.crit>0);if(c>=0)$('potKind').value=String(c);}}
 $('potLv').addEventListener('change',()=>{fillPotKind();save();});
 function gemNote(){const g=D.gems[v('g-val')];const s=n('g-hp')+n('g-atk')+n('g-def');$('gemNote').textContent=`젬 1개 = 체력 +${g.hp} / 공격 +${g.atk} / 방어 +${g.def} · 합계 ${s}/5${s!==5?' (5개를 맞춰 주세요)':''}`;}
 ['g-val','g-hp','g-atk','g-def'].forEach(id=>$(id).addEventListener('input',gemNote));

 /* ---------- 펜던트 ---------- */
 let pdOpts=[];
 function renderPd(){const t=v('pd-type'),cnt={'별':1,'달':2,'태양':3}[t]||0;pdOpts=Array.from({length:cnt},(_,i)=>pdOpts[i]||{stat:'atk',val:6});
  $('pdOpts').innerHTML=pdOpts.map((o,i)=>`<label>${i+1}옵<span class="jc-pd-row"><select data-pd="${i}" data-f="stat">${K3.map(k=>`<option value="${k}"${o.stat===k?' selected':''}>${names[k]}</option>`).join('')}</select><select data-pd="${i}" data-f="val">${[6,5,4,3,2,1].map(x=>`<option value="${x}"${o.val===x?' selected':''}>${x}%</option>`).join('')}</select></span></label>`).join('');}
 $('pd-type').addEventListener('change',()=>{renderPd();save();});
 $('pdOpts').addEventListener('change',e=>{const el=e.target;if(el.dataset.pd===undefined)return;const o=pdOpts[Number(el.dataset.pd)];o[el.dataset.f]=el.dataset.f==='val'?Number(el.value):el.value;save();});
 const pendantNow=()=>{const p={name:v('pd-type')||'미착용',hp:0,atk:0,def:0};pdOpts.forEach(o=>p[o.stat]+=o.val);return p;};

 /* ---------- 정령 ---------- */
 const spFormat=(slot,stat,type)=>!stat?'':type==='+'?`+${D.plus[stat][slot]}`:`${Math.round(D.pct[slot]*100)}%`;
 window.jcSp=(i,field,val)=>{spirit.opts[i][field]=val;renderSpirit();save();};
 window.jcSpBonus=val=>{spirit.bonus=val;renderSpirit();save();};
 function renderSpirit(){const off=mode==='auto'&&v('spiritMode')!=='manual';
  $('spiritBox').innerHTML=off?`<p class="muted">${v('spiritMode')==='auto'?'1~4옵의 체·공·방과 %·고정값, 부가옵 조합을 모두 비교합니다(시간이 더 걸립니다).':'정령 없이 계산합니다.'}</p>`:
   `<div class="toolbar jc-sp-presets"><button type="button" data-preset="all">올퍼</button><button type="button" data-preset="last">막플</button><button type="button" data-preset="clear">비우기</button></div>`+SpiritInput.options(spirit,'jcSp',[],spFormat)+SpiritInput.bonus(spirit,'jcSpBonus',[]);}
 $('spiritBox').addEventListener('click',e=>{const b=e.target.closest('[data-preset]');if(!b)return;const p=b.dataset.preset;
  if(p==='clear')spirit=emptySpirit();else spirit.opts.forEach((o,i)=>{o.type=p==='all'?'%':(i===3?'+':'%');});renderSpirit();save();});
 $('spiritMode').addEventListener('change',()=>{renderSpirit();save();});
 const spiritParts=sp=>{const plus={hp:0,atk:0,def:0},pct={hp:0,atk:0,def:0};sp.opts.forEach((o,i)=>{if(!o.stat)return;if(o.type==='+')plus[o.stat]+=D.plus[o.stat][i+1];else pct[o.stat]+=D.pct[i+1];});return {plus,pct};};

 /* ---------- 모드 ---------- */
 const roleView=()=>{document.querySelectorAll('[data-role]').forEach(b=>{const on=b.dataset.role===v('role');b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-selected',String(on));});document.querySelectorAll('.jc-pen-only').forEach(x=>x.hidden=v('role')!=='pen');};
 document.querySelector('.jc-role').addEventListener('click',e=>{const b=e.target.closest('[data-role]');if(!b)return;if($('role').value===b.dataset.role)return;$('role').value=b.dataset.role;roleView();save();$('results').hidden=true;$('penList').innerHTML='';$('status').textContent='';if(mode==='gear')$('config').requestSubmit();});
 function modeView(){roleView();document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  document.querySelectorAll('[data-show]').forEach(el=>{el.hidden=!el.dataset.show.split(' ').includes(mode);});
  $('run').textContent=mode==='auto'?'최적 세팅 계산':'계산';renderSpirit();}
 document.querySelector('.jc-mode').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b)return;mode=b.dataset.mode;modeView();save();});

 /* ---------- 계산 ---------- */
 const light=()=>v('element')==='light',dark=()=>v('element')==='dark';
 const penN=()=>Math.max(1,Math.min(10,Math.trunc(n('penHits'))||4)),penM=()=>Math.max(0,Math.min(5,Math.trunc(Number(v('penGuards')))||0));
 const col=()=>({hp:240,atk:60,def:60});
 // 장비 직접 입력 → 최종 능력치 (단계마다 버림: (기본+젬+물약)×(1+장신구+인챈트) → +정령 → ×정령% → ×펜던트 → +부가옵+컬렉션)
 function gearStats(){
  const base=D.base['9.0'][v('type')],g=D.gems[v('g-val')],cnt={hp:n('g-hp'),atk:n('g-atk'),def:n('g-def')};
  if(K3.some(k=>!(cnt[k]>=0))||cnt.hp+cnt.atk+cnt.def!==5)throw Error('젬은 체력·공격·방어 합계 5개로 넣어 주세요.');
  const acc=v('acc')===''?{hp:0,atk:0,def:0,crit:0,eva:0,n:'장신구 없음'}:D.accessories[n('acc')],ench=v('enchant');
  const pot=v('potLv')==='0'?{hp:0,atk:0,def:0,crit:0,eva:0,n:'미사용'}:(D.potions[v('potLv')]||[])[n('potKind')]||{hp:0,atk:0,def:0,crit:0,eva:0,n:'미사용'};
  const {plus,pct}=spiritParts(spirit),pend=pendantNow(),c=col(),stats={};
  for(const k of K3)stats[k]=E.stat(base[k],cnt[k]*g[k],pot[k],(acc[k]||0)+(ench===k?.21:0),pct[k],pend[k]/100,plus[k],spirit.bonus===k?D.bonus[k]:0,c[k]);
  return {stats,crit:Math.min(100,D.probability.dealer.base+(acc.crit||0)+(pot.crit||0)),eva:Math.min(100,D.probability.tank.base+(acc.eva||0)+(pot.eva||0)),gear:{acc:acc.n,ench,pend,pot:pot.n,gems:cnt,gemVal:D.gemNames[v('g-val')]}};
 }

 function analyze(r){
  const {stats:s,crit,eva}=r,K=light()?20:16,dk=dark()?1.25:1;
  const hitX=(X,guard=false)=>fl(44*fl(X)*16/(s.def*K*(guard?3:1)+352));
  const hold=h=>h>0?Math.max(0,Math.floor((s.hp-1)/h)):Infinity;
  const patterns=[['앞열 고정',1],['강한 단일 · 관통 앞열',1.5],['관통 연계 광역',1],['전체 생존자',.5],['분배 (앞열 5마리 이하 최대)',2]].map(([name,p])=>{const X=BOSS_ATK*p,h=hitX(X);return {name,X,h,crit:hitX(X*2),guard:hitX(X,true),hold:hold(h)};});
  const surv=E.survivalScore(s.hp,s.def,light()?20:false),score=eva>=100?Infinity:surv/(1-eva/100);
  const one=fl(44*fl(s.atk*dk)/(BOSS_DEF+22)),two=fl(44*fl(s.atk*2*dk)/(BOSS_DEF+22)),bg=fl(44*fl(s.atk*dk)/(BOSS_DEF*3+22));
  const expect=one*(1-crit/100)+two*crit/100;
  const pn=hitX(2750),pc=hitX(5500),pg=hitX(2750,true),H=penN(),G=penM(),left=s.hp-H*pn-G*pg;
  const pure=hold(pn),withG=s.hp-pg>0?Math.floor((s.hp-pg-1)/pn):-1;
  return {s,crit,eva,patterns,score,one,two,bg,expect,pen:{pn,pc,pg,H,G,left,pure,withG}};
 }
 function bonusTag(k,val){if(k==='atk'&&dark())return `<span class="jc-attr">+${fmt(fl(val*1.25)-val)} (어둠 버프)</span>`;if(k==='def'&&light())return `<span class="jc-attr">+${fmt(fl(val*1.25)-val)} (빛 버프)</span>`;return '';}
 function render(r,gearHtml){
  const a=analyze(r),s=a.s,p=a.pen,role=v('role');
  const panels={tank:`<div class="jc-panel${role==='tank'?' main':''}"><h3>앞라인 탱커</h3><div class="jc-big"><small>생존 점수 (회피 반영)</small><strong>${fmt(a.score)}</strong></div>
    <table class="jc-table"><thead><tr><th>패턴</th><th>정타</th><th>가드</th><th>크리</th><th>버팀</th></tr></thead><tbody>${a.patterns.map(x=>`<tr><th>${x.name}</th><td>${fmt(x.h)}</td><td>${fmt(x.guard)}</td><td>${fmt(x.crit)}</td><td><b>${x.hold}대</b></td></tr>`).join('')}</tbody></table>
    <p class="muted">생존 점수: 체력 3000 · 방어 500 = 100 기준 상대 점수.</p></div>`,
   dealer:`<div class="jc-panel${role==='dealer'?' main':''}"><h3>딜 (보스에게)</h3><div class="jc-big"><small>기대 피해 (크리 ${fmt(a.crit)}% 반영)</small><strong>${fmt(a.expect)}</strong></div>
    <div class="jc-kv"><div><small>일반</small><b>${fmt(a.one)}</b></div><div><small>크리</small><b>${fmt(a.two)}</b></div><div><small>보스 가드</small><b>${fmt(a.bg)}</b></div></div>
    <p class="muted">보스 방어 275 기준 1타. 어둠은 공격 ×1.25 반영.</p></div>`,
   pen:`<div class="jc-panel${role==='pen'?' main':''}"><h3>관통 · 뒷라인 피격</h3><div class="jc-big ${p.left>0?'ok':'bad'}"><small>정타 ${p.H} + 가드 ${p.G} 후 남은 체력</small><strong>${fmt(p.left)}</strong><em>${p.left>0?'생존':'사망'}</em></div>
    <div class="jc-kv"><div><small>정타</small><b>${fmt(p.pn)}</b></div><div><small>가드</small><b>${fmt(p.pg)}</b></div><div><small>크리</small><b>${fmt(p.pc)}</b></div></div>
    <div class="jc-kv"><div><small>정타만</small><b>${p.pure}대</b></div><div><small>가드 1회 섞이면</small><b>${p.withG<0?'—':(p.withG+1)+'대'}</b></div></div>
    <p class="muted">관통 뒷열 · 전체 생존자 공격 = X 2750.</p></div>`};
  const order=role==='tank'?['tank']:role==='dealer'?['dealer','pen','tank']:role==='pen'?['pen','dealer']:['tank','dealer','pen'];
  $('out').innerHTML=`${gearHtml||''}
  <div class="jc-summary">${K3.map(k=>`<div><small>${names[k]}</small><b class="${k}">${fmt(s[k])}</b>${bonusTag(k,s[k])}</div>`).join('')}<div class="jc-prob"><small>크리 · 회피</small><b>${fmt(a.crit)}% · ${fmt(a.eva)}%</b></div></div>
  <div class="jc-panels${order.length===2?' two':order.length===1?' one':''}">${order.map(k=>panels[k]).join('')}</div>`;
  $('results').hidden=false;
 }
 const gearSummary=g=>`<div class="j-gear jc-gear"><div class="g-acc"><small>장신구 · 인챈트</small><b>${esc(g.acc)}</b>${g.ench?` · ${names[g.ench]} +21%`:''}</div><div class="g-gem"><small>젬 (${g.gemVal})</small>${K3.map(k=>`<span class="${k}">${names[k]} ${g.gems[k]}</span>`).join(' · ')}</div><div class="g-pend"><small>펜던트</small>${esc(g.pend.name)} ${K3.filter(k=>g.pend[k]).map(k=>`<span class="${k}">${names[k]} ${g.pend[k]}%</span>`).join(' · ')}</div><div class="g-pot"><small>물약</small>${esc(g.pot)}</div></div>`;

 let penRows=[],penSel=0,penLv='';
 function autoConfig(role,accs){const sm=v('spiritMode');
  const c={topN:1,boss:'corrupted',grade:'9.0',type:v('type'),light:light(),dark:dark(),gem:v('a-gem'),enchant:'auto',potion:n('a-pot'),potionKind:role==='tank'?'eva':'crit',collection:col(),
   spirit:spirit.opts.map(o=>({stat:sm==='auto'?'auto':(sm==='manual'&&o.stat?o.stat:'none'),type:sm==='auto'?'auto':(o.type||'%')})),bonus:sm==='auto'?'auto':(sm==='manual'&&spirit.bonus?spirit.bonus:'none'),
   accessories:accs||D.accessories.map((_,i)=>i),pendantMode:'auto',pendantType:v('a-pend'),pendants:[],role:role==='tank'?'tank':'dealer',...(role==='pen'?{minHits:{hits:penN(),guards:penM(),attack:2750}}:{})};
  if(!c.potion)delete c.potionKind;return c;}
 const spText=row=>row.spirit.opts.map(o=>o.stat==='none'?'-':`${names[o.stat][0]}${o.type==='+'?'+':'%'}`).join(' ')+(row.spirit.bonus&&row.spirit.bonus!=='none'?` · 부가 ${names[row.spirit.bonus][0]}`:'');
 const rowGear=row=>({acc:D.accessories[row.acc].n,ench:row.enchant,pend:row.pend,pot:row.potion.n,gems:row.gems,gemVal:D.gemNames[v('a-gem')]});
 const rowProb=row=>({stats:row.stats,crit:15+(D.accessories[row.acc].crit||0)+(row.potion.crit||0),eva:5+(D.accessories[row.acc].eva||0)+(row.potion.eva||0)});
 function showRow(row,title){lastAuto=row;
  render(rowProb(row),`<div class="jc-auto-head"><b>${title}</b><span class="muted">정령: ${esc(spText(row))}</span><button type="button" id="toGear">장비 직접 입력으로 가져오기</button></div>`+gearSummary(rowGear(row)));}
 // 관통: 장신구마다 정타 n + 가드 m을 버티는 세팅 중 기대 딜이 가장 높은 것을 구해 딜 순으로 나열한다.
 function renderPenList(){
  const list=penRows.filter(r=>!penLv||accLevel(D.accessories[r.acc])===penLv),lvs=[...new Set(penRows.map(r=>accLevel(D.accessories[r.acc])).filter(Boolean))].sort((a,b)=>b-a);
  if(!list.includes(penRows[penSel]))penSel=list.length?penRows.indexOf(list[0]):-1;
  $('penList').innerHTML=`<div class="jc-pen-list"><div class="jc-pen-top"><div><h3>정타 ${penN()} + 가드 ${penM()} 버티는 세팅 ${list.length}개 <span class="muted">· ${esc(v('type'))}</span></h3><p class="muted">장신구별 최고 딜 세팅 · 줄을 누르면 아래에 자세히</p></div>
  <label class="jc-inline">장신구 레벨<select id="penLv"><option value="">전체</option>${lvs.map(l=>`<option value="${l}"${l===penLv?' selected':''}>+${l}</option>`).join('')}</select></label></div>
  <div class="jc-pen-scroll"><table class="jc-table"><thead><tr><th>#</th><th>기대 딜</th><th>체력</th><th>공격</th><th>방어</th><th class="l">장신구 · 인챈트</th><th class="l">젬</th><th class="l">펜던트</th></tr></thead><tbody>${list.map((r,i)=>{const idx=penRows.indexOf(r);return `<tr data-pen="${idx}" aria-selected="${idx===penSel}"><th>${i+1}</th><td><b>${fmt(r.dealt)}</b></td><td class="hp">${fmt(r.stats.hp)}</td><td class="atk">${fmt(r.stats.atk)}</td><td class="def">${fmt(r.stats.def)}</td><td class="l">${esc(D.accessories[r.acc].n)}${r.enchant?` · ${names[r.enchant]}`:''}</td><td class="l">${K3.map(k=>`<span class="${k}">${names[k][0]}${r.gems[k]}</span>`).join(' ')}</td><td class="l">${esc(r.pend.name)} ${K3.filter(k=>r.pend[k]).map(k=>`<span class="${k}">${names[k][0]}${r.pend[k]}</span>`).join(' ')}</td></tr>`;}).join('')}</tbody></table></div></div>`;
  if(penSel>=0)showRow(penRows[penSel],`선택한 세팅 · ${esc(D.accessories[penRows[penSel].acc].n)}`);else $('out').innerHTML='';
  $('penList').onclick=e=>{const tr=e.target.closest('[data-pen]');if(tr){const top=$('penList').querySelector('.jc-pen-scroll').scrollTop;penSel=Number(tr.dataset.pen);renderPenList();$('penList').querySelector('.jc-pen-scroll').scrollTop=top;}};
  $('penLv').onchange=e=>{penLv=e.target.value;renderPenList();};}
 function runAuto(){
  const role=v('role');
  try{worker&&worker.terminate();worker=new Worker((/\/(en|ja)\//.test(location.pathname)?'../':'./')+'jorm-engine.js?v=20261214a');}catch(_){$('status').textContent='계산기를 시작하지 못했습니다.';return;}
  $('run').disabled=true;$('status').textContent='계산 중…';const t0=Date.now();$('penList').innerHTML='';penRows=[];penSel=0;
  let ai=0;const AN=D.accessories.length;const done=msg=>{worker&&worker.terminate();worker=null;$('run').disabled=false;$('status').textContent=msg;};
  worker.onmessage=e=>{const d=e.data;
   if(d.progress){if(role!=='pen')$('status').textContent=`계산 중… ${Math.min(99,Math.floor(d.progress.tested/d.progress.total*100))}%`;return;}
   if(d.error)return done(d.error);
   const row=d.result.rows[0];
   if(role==='pen'){
    if(row)penRows.push(row);
    if(++ai<AN){$('status').textContent=`계산 중… 장신구 ${ai}/${AN}`;worker.postMessage(autoConfig(role,[ai]));return;}
    if(!penRows.length){$('results').hidden=true;$('penList').innerHTML='';return done(`정타 ${penN()} + 가드 ${penM()}을 버티는 세팅이 없습니다.`);}
    penRows.sort((x,y)=>y.dealt-x.dealt);renderPenList();return done(`계산 완료 (${((Date.now()-t0)/1000).toFixed(1)}초) · ${penRows.length}개`);
   }
   if(!row){$('results').hidden=true;return done('세팅을 찾지 못했습니다.');}
   showRow(row,`${{tank:'앞라인 탱커',dealer:'뒷라인 딜러'}[role]} 최적 세팅`);
   done(`계산 완료 (${((Date.now()-t0)/1000).toFixed(1)}초)`);
  };
  worker.onerror=()=>done('계산 중 오류가 발생했습니다.');
  worker.postMessage(autoConfig(role,role==='pen'?[0]:null));
 }
 // 자동 결과를 장비 직접 입력 칸으로 옮기기
 $('out').addEventListener('click',e=>{if(e.target.id!=='toGear'||!lastAuto)return;const r=lastAuto;
  $('g-val').value=v('a-gem');K3.forEach(k=>$('g-'+k).value=r.gems[k]);
  $('accLevel').value='';fillAcc(String(r.acc));$('enchant').value=r.enchant||'';
  const t=r.pend.name==='미착용'?'':r.pend.name;$('pd-type').value=t;pdOpts=[];const cnt={'별':1,'달':2,'태양':3}[t]||0;
  K3.forEach(k=>{let left=r.pend[k];while(left>0&&pdOpts.length<cnt){const x=Math.min(6,left);pdOpts.push({stat:k,val:x});left-=x;}});renderPd();
  $('potLv').value=v('a-pot');fillPotKind();const ki=(D.potions[v('potLv')]||[]).findIndex(p=>p.n===r.potion.n);if(ki>=0)$('potKind').value=String(ki);
  spirit={opts:r.spirit.opts.map((o,i)=>({stat:o.stat==='none'?'':o.stat,type:o.type||(i===3?'+':'%')})),bonus:r.spirit.bonus==='none'?'':r.spirit.bonus};
  mode='gear';modeView();gemNote();save();$('status').textContent='자동 결과를 장비 직접 입력으로 가져왔습니다.';window.scrollTo({top:0,behavior:'smooth'});});

 $('config').addEventListener('submit',e=>{e.preventDefault();
  try{if(mode==='auto')return runAuto();
   $('penList').innerHTML='';const r=gearStats();render(r,gearSummary(r.gear));$('status').textContent='계산 완료';}
  catch(err){$('status').textContent=err.message;}});

 /* ---------- 저장 ---------- */
 const FIELDS=['type','element','role','penHits','penGuards','spiritMode','g-val','g-hp','g-atk','g-def','accLevel','acc','enchant','pd-type','potLv','potKind','a-gem','a-pot','a-pend'];
 function save(){if(restoring)return;try{localStorage.setItem(STORE,JSON.stringify({v:1,mode,spirit,pdOpts,fields:Object.fromEntries(FIELDS.map(id=>[id,v(id)]))}));window.CalcCloud&&CalcCloud.push(STORE);}catch(_){}}
 function restore(){restoring=true;try{const s=JSON.parse(localStorage.getItem(STORE)||'null');if(s&&s.v===1){
   if(['auto','gear'].includes(s.mode))mode=s.mode;
   if(s.spirit&&Array.isArray(s.spirit.opts)&&s.spirit.opts.length===4)spirit={opts:s.spirit.opts.map((o,i)=>({stat:K3.includes(o.stat)?o.stat:'',type:o.type==='+'||o.type==='%'?o.type:(i===3?'+':'%')})),bonus:K3.includes(s.spirit.bonus)?s.spirit.bonus:''};
   if(Array.isArray(s.pdOpts))pdOpts=s.pdOpts.filter(o=>o&&K3.includes(o.stat)).map(o=>({stat:o.stat,val:Math.max(1,Math.min(6,Math.trunc(o.val)||6))}));
   const f=s.fields||{};for(const id of FIELDS){if(f[id]==null||id==='acc'||id==='potKind')continue;const el=$(id);if(el.tagName==='SELECT'&&!el.querySelector(`option[value="${CSS.escape(String(f[id]))}"]`))continue;el.value=f[id];}
   fillAcc(f.acc!=null?String(f.acc):'');fillPotKind(f.potKind!=null?String(f.potKind):'');
  }else{fillAcc('');fillPotKind('');}}catch(_){fillAcc('');fillPotKind('');}
  renderPd();gemNote();modeView();restoring=false;}
 $('config').addEventListener('change',save);$('config').addEventListener('input',e=>{if(e.target.matches('input'))save();});
 $('resetSaved').onclick=()=>{try{localStorage.removeItem(STORE);window.CalcCloud&&CalcCloud.clear(STORE);}catch(_){}location.reload();};
 restore();
 if(window.CalcCloud)CalcCloud.start(STORE);
})();
