/* sim-luck.js — 종합 확률 시뮬 (Luckbox_ 이식 초안, 관리자 전용) */
function switchTab(tab) {
  document.querySelectorAll('.lb-tabs .u-chip').forEach(function(b){ b.classList.toggle('on', b.dataset.tab===tab); });
  ['box','pickup','guild','pendant','event'].forEach(function(t){ document.getElementById('tab-'+t).classList.toggle('active', t===tab); });
  if(tab==='event'){
    document.getElementById('ev-img-normal').src=EV_IMGS.normal;
    document.getElementById('ev-img-high').src=EV_IMGS.high;
    document.getElementById('ev-img-best').src=EV_IMGS.best;
  }
  if(tab==='pendant' && pdOptions.length===0){
    document.getElementById('pd-img').src=PD_IMGS[pdType];
    document.getElementById('pd-name').textContent=PD_NAMES[pdType];
    pdInitOptions(); pdUpdateCostInfo();
  }
}

/* ===== 탭1: 행운의 상자 ===== */
const ITEMS = [
  {name:"블라드",qty:1,prob:0.0500,special:true},{name:"마누스",qty:1,prob:0.0500,special:true},{name:"적월의 마누스",qty:1,prob:0.1000,special:true},
  {name:"더블 맥스 Lv+1",qty:3,prob:0.3000},{name:"더블 맥스 Lv+1",qty:5,prob:0.1500},
  {name:"강림 강화곤",qty:1,prob:0.5500},{name:"커스리퍼",qty:1,prob:0.0500,special:true},
  {name:"미티어 SSS",qty:1,prob:0.0100},{name:"미티어 SS",qty:1,prob:0.1000},{name:"미티어 S",qty:1,prob:0.5000},
  {name:"미티어 A",qty:1,prob:1.5000},{name:"미티어 B",qty:1,prob:2.0000},
  {name:"이블 던 SSS",qty:1,prob:0.0100},{name:"이블 던 SS",qty:1,prob:0.1000},{name:"이블 던 S",qty:1,prob:0.5000},
  {name:"이블 던 A",qty:1,prob:1.5000},{name:"이블 던 B",qty:1,prob:2.0000},
  {name:"레버넌트 SSS",qty:1,prob:0.0100},{name:"레버넌트 SS",qty:1,prob:0.1000},{name:"레버넌트 S",qty:1,prob:0.5000},
  {name:"레버넌트 A",qty:1,prob:1.5000},{name:"레버넌트 B",qty:1,prob:2.0000},
  {name:"넬로 드래곤 SSS",qty:1,prob:0.0100},{name:"넬로 드래곤 SS",qty:1,prob:0.1000},{name:"넬로 드래곤 S",qty:1,prob:0.5000},
  {name:"넬로 드래곤 A",qty:1,prob:1.5000},{name:"넬로 드래곤 B",qty:1,prob:2.0000},
  {name:"썬더레인 드래곤 SSS",qty:1,prob:0.0100},{name:"썬더레인 드래곤 SS",qty:1,prob:0.1000},{name:"썬더레인 드래곤 S",qty:1,prob:0.5000},
  {name:"썬더레인 드래곤 A",qty:1,prob:1.5000},{name:"썬더레인 드래곤 B",qty:1,prob:2.0000},
  {name:"마르바스",qty:1,prob:1.0000},{name:"아실리",qty:1,prob:1.0000},{name:"다로스",qty:1,prob:1.0000},
  {name:"말로단",qty:1,prob:1.0000},{name:"아라카",qty:1,prob:1.0000},{name:"카르나",qty:1,prob:1.0000},
  {name:"센투라",qty:1,prob:1.0000},{name:"쿠베라",qty:1,prob:1.0000},{name:"카루라",qty:1,prob:1.0000},
  {name:"오르도",qty:1,prob:1.0000},{name:"푸투룸",qty:1,prob:1.0000},{name:"세크레타",qty:1,prob:1.0000},
  {name:"달의 정수",qty:30,prob:1.0000},{name:"물의 정수",qty:30,prob:1.0000},{name:"태양의 정수",qty:30,prob:1.0000},
  {name:"불의 정수",qty:30,prob:1.0000},{name:"땅의 정수",qty:30,prob:1.0000},
  {name:"정령 고급 뽑기권",qty:1,prob:1.0000},{name:"정령 최고급 뽑기권",qty:1,prob:0.5000},
  {name:"정령 5성 확정권",qty:1,prob:0.1000},{name:"정령 10+1 뽑기권",qty:1,prob:0.0500},
  {name:"정령 6성 확정권",qty:1,prob:0.0100},{name:"디바인 스톤",qty:500,prob:1.0000},
  {name:"다이아",qty:1000,prob:0.1000},{name:"황금 다이아",qty:1000,prob:0.1000},
  {name:"꿈의 공격 +32",qty:1,prob:1.0000},{name:"꿈의 방어 +32",qty:1,prob:1.0000},{name:"꿈의 체력 +128",qty:1,prob:1.0000},
  {name:"꿈의 공격 +33",qty:1,prob:0.7500},{name:"꿈의 방어 +33",qty:1,prob:0.7500},{name:"꿈의 체력 +132",qty:1,prob:0.7500},
  {name:"꿈의 공격 +34",qty:1,prob:0.5000},{name:"꿈의 방어 +34",qty:1,prob:0.5000},{name:"꿈의 체력 +136",qty:1,prob:0.5000},
  {name:"꿈의 공격 +35",qty:1,prob:0.2500},{name:"꿈의 방어 +35",qty:1,prob:0.2500},{name:"꿈의 체력 +140",qty:1,prob:0.2500},
  {name:"꿈의 공격 +36",qty:1,prob:0.1000},{name:"꿈의 방어 +36",qty:1,prob:0.1000},{name:"꿈의 체력 +144",qty:1,prob:0.1000},
  {name:"공격력물약7",qty:10,prob:1.0000},{name:"방어력물약7",qty:10,prob:1.0000},{name:"체력물약7",qty:10,prob:1.0000},
  {name:"크리물약7",qty:10,prob:1.0000},{name:"회피물약7",qty:10,prob:1.0000},
  {name:"공격력물약8",qty:10,prob:0.5000},{name:"방어력물약8",qty:10,prob:0.5000},{name:"체력물약8",qty:10,prob:0.5000},
  {name:"크리물약8",qty:10,prob:0.5000},{name:"회피물약8",qty:10,prob:0.5000},
  {name:"이계의 수정(옐로우)",qty:100,prob:1.0000},{name:"이계의 수정(레드)",qty:100,prob:1.0000},{name:"이계의 수정(블루)",qty:100,prob:1.0000},
  {name:"이계의 수정(블랙)",qty:100,prob:1.0000},{name:"이계의 수정(퍼플)",qty:100,prob:1.0000},
  {name:"꿈의 조각(레드)",qty:15,prob:1.0000},{name:"꿈의 조각(블루)",qty:15,prob:1.0000},{name:"꿈의 조각(옐로우)",qty:15,prob:1.0000},
  {name:"꿈의 정수(중급)",qty:3,prob:2.5000},{name:"꿈의 정수(상급)",qty:1,prob:2.0000},{name:"꿈의 정수(최상급)",qty:1,prob:1.5000},
  {name:"강철의 망치",qty:1,prob:3.0000},{name:"마법의 망치",qty:1,prob:2.0000},{name:"디트의 망치",qty:1,prob:1.0000},
  {name:"꿈의 부화기+1",qty:1,prob:1.0000},{name:"Lv+1",qty:15,prob:1.0000},{name:"캡슐 Lv+1",qty:10,prob:1.0000},
  {name:"각성 Lv+1",qty:10,prob:1.0000},{name:"프리미엄 레벨업",qty:10,prob:1.0000},{name:"스페셜 레벨업",qty:10,prob:1.0000},
  {name:"Lv-1",qty:15,prob:1.0000},{name:"초월의 보석",qty:1,prob:1.0000},
  {name:"초월의 정수(레드)",qty:1,prob:2.2500},{name:"초월의 정수(블루)",qty:1,prob:2.2500},{name:"초월의 정수(옐로)",qty:1,prob:2.2500},
  {name:"상급 초월의 정수(레드)",qty:1,prob:1.5300},{name:"상급 초월의 정수(블루)",qty:1,prob:1.5300},{name:"상급 초월의 정수(옐로)",qty:1,prob:1.5300},
  {name:"페르시온 결정",qty:1,prob:1.0000},{name:"중급 강화의 정수",qty:1,prob:1.5000},{name:"상급 강화의 정수",qty:1,prob:0.7000},
  {name:"최상급 강화의 정수",qty:1,prob:0.5000}
];
const bTP = ITEMS.reduce((s,i)=>s+i.prob,0);
let bCnt=0, bHist=[];
window.LUCKY_ITEMS=ITEMS;
const bSC = {"블라드":0,"마누스":0,"적월의 마누스":0,"커스리퍼":0};
function bRoll(){let r=Math.random()*bTP,c=0,item=ITEMS[ITEMS.length-1];for(let i of ITEMS){c+=i.prob;if(r<=c){item=i;break;}}return item;}
function bStats(){document.getElementById('b-count').textContent=bCnt+'회';document.getElementById('b-cost').textContent=(Math.floor(bCnt/10)*12000).toLocaleString()+'원';}
function bCounter(){const el=document.getElementById('b-special-counter');const has=Object.values(bSC).some(v=>v>0);if(!has){el.style.display='none';return;}el.style.display='flex';el.innerHTML=Object.entries(bSC).map(([n,c])=>`<div class="counter-badge"><span class="badge-name">${n}</span><span style="color:#bbb;font-size:11px;">총</span><span class="badge-count">${c}회</span></div>`).join('');}
function bSpecial(sp){const el=document.getElementById('b-special-notice');sp.forEach(s=>{if(s.name in bSC)bSC[s.name]++;});bCounter();if(!sp.length){el.style.display='none';return;}el.style.display='block';document.getElementById('b-special-body').innerHTML=sp.map(s=>`<b>${s.name}</b> — ${s.no}번째 뽑기에서 획득!`).join('<br>');}
function bDrawOne(){const item=bRoll();bCnt++;bStats();const ra=document.getElementById('b-result-area');ra.style.justifyContent='center';ra.innerHTML=`<div class="result-item-name">${item.name}</div><div class="result-item-qty">수량: ${item.qty}개</div><div class="result-prob">확률: ${item.prob.toFixed(4)}%</div>`;const sp=[];if(item.special)sp.push({name:item.name,no:bCnt});bSpecial(sp);bHist.unshift({name:item.name,qty:item.qty,no:bCnt});if(bHist.length>50)bHist.pop();bRH();}
function bDrawTen(){const res=[],sp=[];for(let i=0;i<10;i++){const item=bRoll();bCnt++;if(item.special)sp.push({name:item.name,no:bCnt});res.push({item,no:bCnt});bHist.unshift({name:item.name,qty:item.qty,no:bCnt});if(bHist.length>50)bHist.pop();}bStats();bSpecial(sp);const ra=document.getElementById('b-result-area');ra.style.justifyContent='flex-start';ra.innerHTML=res.map(r=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.08);"><span style="font-size:14px;font-weight:${r.item.special?'700':'400'};color:${r.item.special?'#b8860b':'#e8e8ee'}">${r.item.special?'✨ ':''}${r.item.name}</span><span style="font-size:12px;color:#aaa">${r.item.qty}개</span></div>`).join('');bRH();}
function bRH(){document.getElementById('b-history').innerHTML=bHist.map(h=>`<div class="history-item"><span><span class="num">#${h.no}</span>${h.name}</span><span>${h.qty}개</span></div>`).join('');}
function bReset(){bCnt=0;bHist=[];Object.keys(bSC).forEach(k=>bSC[k]=0);document.getElementById('b-count').textContent='0회';document.getElementById('b-cost').textContent='0원';document.getElementById('b-result-area').innerHTML='<span class="result-empty">상자를 눌러 아이템을 뽑아보세요</span>';document.getElementById('b-result-area').style.justifyContent='center';document.getElementById('b-history').innerHTML='';document.getElementById('b-special-notice').style.display='none';document.getElementById('b-special-counter').style.display='none';}

/* ===== 탭2: 픽업 뽑기 ===== */
let pMode = 'pickup'; // 'pickup' or 'normal'
function setMode(m) {
  if (pMode === m) return;
  pMode = m;
  document.getElementById('toggle-pickup').classList.toggle('active', m==='pickup');
  document.getElementById('toggle-normal').classList.toggle('active', m==='normal');
  const badge = document.getElementById('mode-badge');
  if (m==='pickup') { badge.textContent='픽업 ON'; badge.className='mode-badge pickup'; }
  else { badge.textContent='일반 뽑기'; badge.className='mode-badge normal'; }
  pReset();
}

/* 픽업 배열 */
const PICKUP = [
  {name:"조화룡",prob:1.00935,grade:"pickup"},
  {name:"라스",prob:0.14953,grade:"ss"},{name:"롱기누스",prob:0.14953,grade:"ss"},{name:"프로즌",prob:0.14953,grade:"ss"},
  {name:"알데바란",prob:0.14953,grade:"ss"},{name:"개틀링곤",prob:0.14953,grade:"ss"},{name:"시타엘",prob:0.14953,grade:"ss"},
  {name:"이클립스",prob:0.14953,grade:"ss"},{name:"바알",prob:0.14953,grade:"ss"},{name:"아르고 드래곤",prob:0.14953,grade:"ss"},
  {name:"크레바스",prob:0.14953,grade:"ss"},{name:"타나토스",prob:0.14953,grade:"ss"},{name:"아만타",prob:0.14953,grade:"ss"},
  {name:"염화룡",prob:0.14953,grade:"ss"},{name:"티르",prob:0.14953,grade:"ss"},{name:"마소티스",prob:0.14953,grade:"ss"},
  {name:"보레아스",prob:0.14953,grade:"ss"},{name:"라파엘",prob:0.14953,grade:"ss"},{name:"파이썬",prob:0.14953,grade:"ss"},
  {name:"루미네스",prob:0.14953,grade:"ss"},{name:"번네스",prob:0.14953,grade:"ss"},{name:"기간티스",prob:0.14953,grade:"ss"},
  {name:"가이안",prob:0.14953,grade:"ss"},{name:"마르바스",prob:0.14953,grade:"ss"},{name:"아스티",prob:0.14953,grade:"ss"},
  {name:"말로단",prob:0.14953,grade:"ss"},{name:"카르나",prob:0.14953,grade:"ss"},{name:"카루라",prob:0.14953,grade:"ss"},
  {name:"센투라",prob:0.14953,grade:"ss"},{name:"마카라",prob:0.14953,grade:"ss"},{name:"일리오스 S",prob:0.14953,grade:"ss"},
  {name:"아실리",prob:0.14953,grade:"ss"},{name:"가루나",prob:0.14953,grade:"ss"},{name:"루가르 드래곤",prob:0.14953,grade:"ss"},
  {name:"다로스",prob:0.14953,grade:"ss"},{name:"아라카",prob:0.14953,grade:"ss"},{name:"베르나",prob:0.14953,grade:"ss"},
  {name:"쿠베라",prob:0.14953,grade:"ss"},{name:"브리트라",prob:0.14953,grade:"ss"},{name:"킨더 드래곤",prob:0.14953,grade:"ss"},
  {name:"미나스 드래곤",prob:0.14953,grade:"ss"},{name:"키갈",prob:0.14953,grade:"ss"},{name:"엔투라스",prob:0.14953,grade:"ss"},
  {name:"카오스",prob:0.14953,grade:"ss"},{name:"스워드",prob:0.14953,grade:"ss"},{name:"미미르",prob:0.14953,grade:"ss"},
  {name:"베른하르트",prob:0.14953,grade:"ss"},{name:"네무스",prob:0.14953,grade:"ss"},{name:"피타야",prob:0.14953,grade:"ss"},
  {name:"에트왈 드래곤",prob:0.14953,grade:"ss"},{name:"수라 드래곤",prob:0.14953,grade:"ss"},{name:"므네이아",prob:0.14953,grade:"s"},
  {name:"엠파이어",prob:0.14953,grade:"ss"},{name:"스칼렛",prob:0.14953,grade:"n"},{name:"화귀 드래곤",prob:0.14953,grade:"ss"},
  {name:"토트",prob:0.14953,grade:"ss"},{name:"파키",prob:0.14953,grade:"ss"},
  {name:"아이언 드래곤",prob:1.34579,grade:"ss"},{name:"스파이시",prob:1.34579,grade:"s"},{name:"오로",prob:1.34579,grade:"ss"},
  {name:"시그마 드래곤",prob:1.34579,grade:"ss"},{name:"데모니오",prob:1.34579,grade:"s"},{name:"오쿠러스",prob:1.34579,grade:"s"},
  {name:"칸",prob:1.34579,grade:"s"},{name:"지마",prob:1.34579,grade:"s"},{name:"아이가스",prob:1.34579,grade:"s"},
  {name:"아르주나",prob:1.34579,grade:"s"},{name:"록소린",prob:1.34579,grade:"s"},{name:"칼라빈카",prob:1.34579,grade:"s"},
  {name:"타크사카",prob:1.34579,grade:"s"},{name:"녹스S",prob:1.34579,grade:"s"},{name:"옵타툽",prob:1.34579,grade:"s"},
  {name:"리베라",prob:1.34579,grade:"s"},{name:"발라",prob:1.34579,grade:"s"},{name:"자루카",prob:1.34579,grade:"s"},
  {name:"라지카스",prob:1.34579,grade:"s"},{name:"타이게타",prob:1.34579,grade:"s"},{name:"간다르바",prob:1.34579,grade:"s"},
  {name:"아프리트",prob:1.34579,grade:"s"},{name:"지타쿨라",prob:1.34579,grade:"s"},{name:"쿠즈마라",prob:1.34579,grade:"s"},
  {name:"시리스",prob:1.34579,grade:"s"},
  {name:"칼리시 S",prob:0.89720,grade:"n"},{name:"크로마 칼리시 S",prob:0.89720,grade:"n"},{name:"다르누스 S",prob:0.89720,grade:"n"},
  {name:"페트로아 S",prob:0.89720,grade:"n"},{name:"케이나인 S",prob:0.89720,grade:"n"},{name:"아비스 S",prob:0.89720,grade:"n"},
  {name:"차콜플레임 S",prob:0.89720,grade:"n"},{name:"앙그라 S",prob:0.89720,grade:"n"},{name:"미트라 S",prob:0.89720,grade:"n"},
  {name:"아누라다 S",prob:0.89720,grade:"n"},{name:"아그나드 S",prob:0.89720,grade:"n"},{name:"버블 드래곤 S",prob:0.89720,grade:"n"},
  {name:"레블롭틴 S",prob:0.89720,grade:"n"},{name:"아쿠아리움 S",prob:0.89720,grade:"n"},{name:"얼티밋 드래곤 S",prob:0.89720,grade:"n"},
  {name:"매직스타 드래곤 S",prob:0.89720,grade:"n"},{name:"페르마타 S",prob:0.89720,grade:"n"},{name:"유리온 S",prob:0.89720,grade:"n"},
  {name:"터들톰톰 S",prob:0.89720,grade:"n"},{name:"선인장 드래곤 S",prob:0.89720,grade:"n"},{name:"그랑 세이버 S",prob:0.89720,grade:"n"},
  {name:"푸딩곤 S",prob:0.89720,grade:"n"},{name:"넬로 드래곤 S",prob:0.89720,grade:"n"},{name:"썬더레인 드래곤 S",prob:0.89720,grade:"n"},
  {name:"아델라 S",prob:0.89720,grade:"n"},{name:"슬리즈 드래곤 S",prob:0.89720,grade:"n"},{name:"타로스 S",prob:0.89720,grade:"n"},
  {name:"익시아 S",prob:0.89720,grade:"n"},{name:"살롯 S",prob:0.89720,grade:"n"},{name:"이지스 S",prob:0.89720,grade:"n"},
  {name:"헤카테 S",prob:0.89720,grade:"n"},{name:"밀라 S",prob:0.89720,grade:"n"},{name:"로티스 S",prob:0.89720,grade:"n"},
  {name:"스노우볼 S",prob:0.89720,grade:"n"},{name:"코멧 S",prob:0.89720,grade:"n"},{name:"화이트 디스트로이어 S",prob:0.89720,grade:"n"},
  {name:"인스트리아 S",prob:0.89720,grade:"n"},{name:"크로마 인스트리아 S",prob:0.89720,grade:"n"},
  {name:"베네보렌티아 S",prob:0.89720,grade:"n"},{name:"크로마 베네보렌티아 S",prob:0.89720,grade:"n"},
  {name:"뇌신 S",prob:0.89720,grade:"n"},{name:"크로마 뇌신 S",prob:0.89720,grade:"n"},{name:"타라 S",prob:0.89720,grade:"n"},
  {name:"호저리 S",prob:0.89720,grade:"n"},{name:"구미호 S",prob:0.89720,grade:"n"},{name:"루송 S",prob:0.89720,grade:"n"},
  {name:"아바돈 S",prob:0.89720,grade:"n"},{name:"큐아네드 S",prob:0.89720,grade:"n"},
  {name:"칼리시 SS",prob:0.29907,grade:"n"},{name:"크로마 칼리시 SS",prob:0.29907,grade:"n"},{name:"다르누스 SS",prob:0.29907,grade:"n"},
  {name:"페트로아 SS",prob:0.29907,grade:"n"},{name:"케이나인 SS",prob:0.29907,grade:"n"},{name:"아비스 SS",prob:0.29907,grade:"n"},
  {name:"차콜플레임 SS",prob:0.29907,grade:"n"},{name:"앙그라 SS",prob:0.29907,grade:"n"},{name:"미트라 SS",prob:0.29907,grade:"n"},
  {name:"아그나드 SS",prob:0.29907,grade:"n"},{name:"버블 드래곤 SS",prob:0.29907,grade:"n"},{name:"레블롭틴 SS",prob:0.29907,grade:"n"},
  {name:"아쿠아리움 SS",prob:0.29907,grade:"n"},{name:"얼티밋 드래곤 SS",prob:0.29907,grade:"n"},{name:"매직스타 드래곤 SS",prob:0.29907,grade:"n"},
  {name:"페르마타 SS",prob:0.29907,grade:"n"},{name:"유리온 SS",prob:0.29907,grade:"n"},{name:"터들톰톰 SS",prob:0.29907,grade:"n"},
  {name:"선인장 드래곤 SS",prob:0.29907,grade:"n"},{name:"그랑 세이버 SS",prob:0.29907,grade:"n"},{name:"넬로 드래곤 SS",prob:0.29907,grade:"n"},
  {name:"썬더레인 드래곤 SS",prob:0.29907,grade:"n"},{name:"아델라 SS",prob:0.29907,grade:"n"},{name:"슬리즈 드래곤 SS",prob:0.29907,grade:"n"},
  {name:"타로스 SS",prob:0.29907,grade:"n"},{name:"익시아 SS",prob:0.29907,grade:"n"},{name:"살롯 SS",prob:0.29907,grade:"n"},
  {name:"이지스 SS",prob:0.29907,grade:"n"},{name:"헤카테 SS",prob:0.29907,grade:"n"},{name:"밀라 SS",prob:0.29907,grade:"n"},
  {name:"아누라다 SS",prob:0.29907,grade:"n"},{name:"로티스 SS",prob:0.29907,grade:"n"},{name:"인스트리아 SS",prob:0.29907,grade:"n"},
  {name:"크로마 인스트리아 SS",prob:0.29907,grade:"n"},{name:"베네보렌티아 SS",prob:0.29907,grade:"n"},
  {name:"크로마 베네보렌티아 SS",prob:0.29907,grade:"n"},{name:"뇌신 SS",prob:0.29907,grade:"n"},{name:"크로마 뇌신 SS",prob:0.29907,grade:"n"},
  {name:"타라 SS",prob:0.29907,grade:"n"},{name:"구미호 SS",prob:0.29907,grade:"n"},{name:"루송 SS",prob:0.29907,grade:"n"},
  {name:"아바돈 SS",prob:0.29907,grade:"n"},{name:"큐아네드 SS",prob:0.29907,grade:"n"},{name:"호저리 SS",prob:0.29907,grade:"n"},
  {name:"코멧 SS",prob:0.14953,grade:"n"},{name:"스노우볼 SS",prob:0.14953,grade:"n"},{name:"화이트 디스트로이어 SS",prob:0.14953,grade:"n"}
];

/* 일반 뽑기 배열 (픽업 OFF) */
const NORMAL = [
  {name:"케이나인 S",prob:0.90498,grade:"n"},{name:"아비스 S",prob:0.90498,grade:"n"},{name:"차콜플레임 S",prob:0.90498,grade:"n"},
  {name:"케이나인 SS",prob:0.30166,grade:"n"},{name:"아비스 SS",prob:0.30166,grade:"n"},{name:"차콜플레임 SS",prob:0.30166,grade:"n"},
  {name:"프로즌",prob:0.15083,grade:"ss"},{name:"알데바란",prob:0.15083,grade:"ss"},{name:"개틀링곤",prob:0.15083,grade:"ss"},
  {name:"시타엘",prob:0.15083,grade:"ss"},{name:"이클립스",prob:0.15083,grade:"ss"},{name:"바알",prob:0.15083,grade:"ss"},
  {name:"아르고 드래곤",prob:0.15083,grade:"ss"},{name:"염화룡",prob:0.15083,grade:"ss"},{name:"티르",prob:0.15083,grade:"ss"},
  {name:"마소티스",prob:0.15083,grade:"ss"},{name:"보레아스",prob:0.15083,grade:"ss"},{name:"라파엘",prob:0.15083,grade:"ss"},
  {name:"파이썬",prob:0.15083,grade:"ss"},{name:"루미네스",prob:0.15083,grade:"ss"},{name:"번네스",prob:0.15083,grade:"ss"},
  {name:"기간티스",prob:0.15083,grade:"ss"},{name:"가이안",prob:0.15083,grade:"ss"},{name:"마르바스",prob:0.15083,grade:"ss"},
  {name:"아스티",prob:0.15083,grade:"ss"},{name:"말로단",prob:0.15083,grade:"ss"},{name:"카르나",prob:0.15083,grade:"ss"},
  {name:"앙그라 SS",prob:0.30166,grade:"n"},{name:"미트라 SS",prob:0.30166,grade:"n"},{name:"카루라",prob:0.15083,grade:"ss"},
  {name:"센투라",prob:0.15083,grade:"ss"},{name:"마카라",prob:0.15083,grade:"ss"},{name:"일리오스 S",prob:0.15083,grade:"ss"},
  {name:"아실리",prob:0.15083,grade:"ss"},{name:"가루나",prob:0.15083,grade:"ss"},{name:"루가르 드래곤",prob:0.15083,grade:"ss"},
  {name:"다로스",prob:0.15083,grade:"ss"},{name:"아라카",prob:0.15083,grade:"ss"},{name:"앙그라 S",prob:0.90498,grade:"n"},
  {name:"미트라 S",prob:0.90498,grade:"n"},{name:"베르나",prob:0.15083,grade:"ss"},{name:"쿠베라",prob:0.15083,grade:"ss"},
  {name:"브리트라",prob:0.15083,grade:"ss"},{name:"킨더 드래곤",prob:0.15083,grade:"ss"},{name:"미나스 드래곤",prob:0.15083,grade:"ss"},
  {name:"키갈",prob:0.15083,grade:"ss"},{name:"엔투라스",prob:0.15083,grade:"ss"},{name:"카오스",prob:0.15083,grade:"ss"},
  {name:"스워드",prob:0.15083,grade:"ss"},{name:"스파이시",prob:1.35747,grade:"s"},{name:"오로",prob:1.35747,grade:"ss"},
  {name:"녹스S",prob:1.35747,grade:"s"},{name:"아이언 드래곤",prob:1.35747,grade:"ss"},{name:"시그마 드래곤",prob:1.35747,grade:"ss"},
  {name:"데모니오",prob:1.35747,grade:"s"},{name:"옵타툽",prob:1.35747,grade:"s"},{name:"리베라",prob:1.35747,grade:"s"},
  {name:"발라",prob:1.35747,grade:"s"},{name:"자루카",prob:1.35747,grade:"s"},{name:"라지카스",prob:1.35747,grade:"s"},
  {name:"타이게타",prob:1.35747,grade:"s"},{name:"간다르바",prob:1.35747,grade:"s"},{name:"아프리트",prob:1.35747,grade:"s"},
  {name:"지타쿨라",prob:1.35747,grade:"s"},{name:"쿠즈마라",prob:1.35747,grade:"s"},{name:"시리스",prob:1.35747,grade:"s"},
  {name:"아누라다 S",prob:0.90498,grade:"n"},{name:"아그나드 S",prob:0.90498,grade:"n"},{name:"버블 드래곤 S",prob:0.90498,grade:"n"},
  {name:"레블롭틴 S",prob:0.90498,grade:"n"},{name:"아쿠아리움 S",prob:0.90498,grade:"n"},{name:"얼티밋 드래곤 S",prob:0.90498,grade:"n"},
  {name:"매직스타 드래곤 S",prob:0.90498,grade:"n"},{name:"페르마타 S",prob:0.90498,grade:"n"},{name:"유리온 S",prob:0.90498,grade:"n"},
  {name:"터들톰톰 S",prob:0.90498,grade:"n"},{name:"선인장 드래곤 S",prob:0.90498,grade:"n"},{name:"그랑 세이버 S",prob:0.90498,grade:"n"},
  {name:"푸딩곤 S",prob:0.90498,grade:"n"},{name:"넬로 드래곤 S",prob:0.90498,grade:"n"},{name:"썬더레인 드래곤 S",prob:0.90498,grade:"n"},
  {name:"아델라 S",prob:0.90498,grade:"n"},{name:"슬리즈 드래곤 S",prob:0.90498,grade:"n"},{name:"타로스 S",prob:0.90498,grade:"n"},
  {name:"익시아 S",prob:0.90498,grade:"n"},{name:"살롯 S",prob:0.90498,grade:"n"},{name:"이지스 S",prob:0.90498,grade:"n"},
  {name:"아그나드 SS",prob:0.30166,grade:"n"},{name:"버블 드래곤 SS",prob:0.30166,grade:"n"},{name:"레블롭틴 SS",prob:0.30166,grade:"n"},
  {name:"아쿠아리움 SS",prob:0.30166,grade:"n"},{name:"얼티밋 드래곤 SS",prob:0.30166,grade:"n"},{name:"매직스타 드래곤 SS",prob:0.30166,grade:"n"},
  {name:"페르마타 SS",prob:0.30166,grade:"n"},{name:"유리온 SS",prob:0.30166,grade:"n"},{name:"터들톰톰 SS",prob:0.30166,grade:"n"},
  {name:"선인장 드래곤 SS",prob:0.30166,grade:"n"},{name:"그랑 세이버 SS",prob:0.30166,grade:"n"},{name:"넬로 드래곤 SS",prob:0.30166,grade:"n"},
  {name:"썬더레인 드래곤 SS",prob:0.30166,grade:"n"},{name:"아델라 SS",prob:0.30166,grade:"n"},{name:"슬리즈 드래곤 SS",prob:0.30166,grade:"n"},
  {name:"타로스 SS",prob:0.30166,grade:"n"},{name:"익시아 SS",prob:0.30166,grade:"n"},{name:"살롯 SS",prob:0.30166,grade:"n"},
  {name:"이지스 SS",prob:0.30166,grade:"n"},{name:"미미르",prob:0.15083,grade:"ss"},{name:"헤카테 S",prob:0.90498,grade:"n"},
  {name:"밀라 S",prob:0.90498,grade:"n"},{name:"로티스 S",prob:0.90498,grade:"n"},{name:"스노우볼 S",prob:0.90498,grade:"n"},
  {name:"베른하르트",prob:0.15083,grade:"ss"},{name:"아만타",prob:0.15083,grade:"ss"},{name:"코멧 S",prob:0.90498,grade:"n"},
  {name:"화이트 디스트로이어 S",prob:0.90498,grade:"n"},{name:"아누라다 SS",prob:0.30166,grade:"n"},{name:"다르누스 S",prob:0.90498,grade:"n"},
  {name:"헤카테 SS",prob:0.30166,grade:"n"},{name:"밀라 SS",prob:0.30166,grade:"n"},{name:"로티스 SS",prob:0.30166,grade:"n"},
  {name:"스노우볼 SS",prob:0.30166,grade:"n"},{name:"페트로아 S",prob:0.90498,grade:"n"},{name:"타나토스",prob:0.15083,grade:"ss"},
  {name:"칼리시 SS",prob:0.90498,grade:"n"},{name:"크로마 칼리시 S",prob:0.90498,grade:"n"},{name:"크로마 칼리시 SS",prob:0.30166,grade:"n"},
  {name:"인스트리아 SS",prob:0.30166,grade:"n"},{name:"크로마 인스트리아 S",prob:0.90498,grade:"n"},{name:"토트",prob:0.15083,grade:"ss"},
  {name:"베네보렌티아 S",prob:0.90498,grade:"n"},{name:"크로마 베네보렌티아 S",prob:0.90498,grade:"n"},{name:"크레바스",prob:0.15083,grade:"ss"},
  {name:"네무스",prob:0.15083,grade:"ss"},{name:"베네보렌티아 SS",prob:0.30166,grade:"n"},{name:"크로마 베네보렌티아 SS",prob:0.30166,grade:"n"},
  {name:"뇌신 S",prob:0.90498,grade:"n"},{name:"뇌신 SS",prob:0.30166,grade:"n"},{name:"크로마 뇌신 S",prob:0.90498,grade:"n"},
  {name:"파키",prob:0.15083,grade:"ss"},{name:"타라 S",prob:0.90498,grade:"n"},{name:"호저리 S",prob:0.90498,grade:"n"},
  {name:"피타야",prob:0.15083,grade:"ss"},{name:"구미호 S",prob:0.90498,grade:"n"},{name:"구미호 SS",prob:0.30166,grade:"n"},
  {name:"루송 S",prob:0.90498,grade:"n"},{name:"루송 SS",prob:0.30166,grade:"n"},{name:"조화룡",prob:0.15083,grade:"ss"},
  {name:"아바돈 S",prob:0.90498,grade:"n"},{name:"아바돈 SS",prob:0.30166,grade:"n"},{name:"큐아네드 S",prob:0.90498,grade:"n"},
  {name:"큐아네드 SS",prob:0.30166,grade:"n"},{name:"크로마 뇌신 SS",prob:0.30166,grade:"n"},{name:"타라 SS",prob:0.30166,grade:"n"},
  {name:"호저리 SS",prob:0.30166,grade:"n"},{name:"롱기누스",prob:0.15083,grade:"ss"},{name:"에트왈 드래곤",prob:0.15083,grade:"ss"},
  {name:"수라 드래곤",prob:0.15083,grade:"ss"},{name:"므네이아",prob:0.15083,grade:"ss"},{name:"엠파이어",prob:0.15083,grade:"ss"},
  {name:"스칼렛",prob:0.15083,grade:"n"},{name:"화귀 드래곤",prob:0.15083,grade:"ss"},{name:"오쿠러스",prob:1.35747,grade:"s"},
  {name:"칸",prob:1.35747,grade:"s"},{name:"지마",prob:1.35747,grade:"s"},{name:"아이가스",prob:1.35747,grade:"s"},
  {name:"아르주나",prob:1.35747,grade:"s"},{name:"록소린",prob:1.35747,grade:"s"},{name:"칼라빈카",prob:1.35747,grade:"s"},
  {name:"타크사카",prob:1.35747,grade:"s"},{name:"인스트리아 S",prob:0.90498,grade:"n"},{name:"크로마 인스트리아 SS",prob:0.30166,grade:"n"},
  {name:"코멧 SS",prob:0.15083,grade:"n"},{name:"화이트 디스트로이어 SS",prob:0.15083,grade:"n"},{name:"다르누스 SS",prob:0.30166,grade:"n"},
  {name:"페트로아 SS",prob:0.30166,grade:"n"},{name:"라스",prob:0.15083,grade:"ss"}
];

const pTP_pickup = PICKUP.reduce((s,i)=>s+i.prob,0);
const pTP_normal = NORMAL.reduce((s,i)=>s+i.prob,0);
let pCnt=0, pHist=[];

function pColor(g){return g==='ss'?'#7c3aed':g==='s'?'#1d6fd4':g==='pickup'?'#b8860b':'#e8e8ee';}
function pLabel(g){
  if(g==='pickup') return ' [P]';
  if(g==='ss') return ' [SS]';
  if(g==='s') return ' [S]';
  return '';
}
function pRoll(){
  const pool = pMode==='pickup' ? PICKUP : NORMAL;
  const tp = pMode==='pickup' ? pTP_pickup : pTP_normal;
  let r=Math.random()*tp,c=0,item=pool[pool.length-1];
  for(let i of pool){c+=i.prob;if(r<=c){item=i;break;}}
  return item;
}
function pStats(){document.getElementById('p-count').textContent=pCnt+'회';document.getElementById('p-cost').textContent=(pCnt*100).toLocaleString()+'개';}
function pHandleResults(results){
  const ssItems = results.filter(r=>r.item.grade==='ss');
  const pickupItems = results.filter(r=>r.item.grade==='pickup');
  const snotice = document.getElementById('p-special-notice');
  if(ssItems.length){
    snotice.style.display='block';
    document.getElementById('p-special-body').innerHTML = ssItems.map(r=>`<b>${r.item.name}</b> — ${r.no}번째 뽑기에서 획득!`).join('<br>');
  } else { snotice.style.display='none'; }
  const pnotice = document.getElementById('p-pickup-notice');
  if(pickupItems.length){
    pnotice.style.display='block';
    document.getElementById('p-pickup-body').innerHTML = pickupItems.map(r=>`<b>${r.item.name}</b> — ${r.no}번째 뽑기에서 픽업 획득!`).join('<br>');
  } else { pnotice.style.display='none'; }
}
function pDrawOne(){
  const item=pRoll();pCnt++;pStats();
  const ra=document.getElementById('p-result-area');
  ra.style.justifyContent='center';
  ra.innerHTML=`<div class="result-item-name" style="color:${pColor(item.grade)}">${item.name}${pLabel(item.grade)}</div><div class="result-prob">확률: ${item.prob.toFixed(5)}%</div>`;
  pHandleResults([{item,no:pCnt}]);
  pHist.unshift({name:item.name,grade:item.grade,no:pCnt});
  if(pHist.length>50)pHist.pop();pRH();
}
function pDrawTen(){
  const res=[];
  for(let i=0;i<10;i++){
    const item=pRoll();pCnt++;
    res.push({item,no:pCnt});
    pHist.unshift({name:item.name,grade:item.grade,no:pCnt});
    if(pHist.length>50)pHist.pop();
  }
  pStats();pHandleResults(res);
  const ra=document.getElementById('p-result-area');
  ra.style.justifyContent='flex-start';
  ra.innerHTML=res.map(r=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.08);">
    <span style="font-size:14px;color:${pColor(r.item.grade)};font-weight:${r.item.grade!=='n'?'700':'400'}">${r.item.name}${pLabel(r.item.grade)}</span>
    <span style="font-size:11px;color:#bbb">${r.item.prob.toFixed(5)}%</span>
  </div>`).join('');
  pRH();
}
function pRH(){document.getElementById('p-history').innerHTML=pHist.map(h=>`<div class="history-item"><span><span class="num">#${h.no}</span><span style="color:${pColor(h.grade)}">${h.name}${pLabel(h.grade)}</span></span></div>`).join('');}
function pReset(){
  pCnt=0;pHist=[];
  document.getElementById('p-count').textContent='0회';
  document.getElementById('p-cost').textContent='0개';
  document.getElementById('p-result-area').innerHTML='<span class="result-empty">뽑기 버튼을 눌러보세요</span>';
  document.getElementById('p-result-area').style.justifyContent='center';
  document.getElementById('p-history').innerHTML='';
  document.getElementById('p-special-notice').style.display='none';
  document.getElementById('p-pickup-notice').style.display='none';
}

/* ===== 탭3: 길드뽑기 ===== */
const GUILD_ITEMS = [
  {name:"강림 강화곤",qty:1,prob:0.020,special:true},{name:"샤흐/바르그/마그나스",qty:1,prob:0.005,special:true},
  {name:"알 소환서(1개)",qty:1,prob:0.500,special:true},{name:"알 소환서(3개)",qty:3,prob:0.200,special:true},{name:"알 소환서(5개)",qty:5,prob:0.100,special:true},
  {name:"프리미엄 알 뽑기권",qty:3,prob:0.500},{name:"프리미엄 알 뽑기권",qty:1,prob:0.525},
  {name:"꿈의 부화기",qty:1,prob:1.000},{name:"꿈의 부화기+1",qty:1,prob:0.700},
  {name:"꿈의 공격 +34",qty:1,prob:1.800},{name:"꿈의 공격 +35",qty:1,prob:1.500},
  {name:"꿈의 방어 +34",qty:1,prob:1.800},{name:"꿈의 방어 +35",qty:1,prob:1.500},
  {name:"꿈의 체력 +136",qty:1,prob:1.800},{name:"꿈의 체력 +140",qty:1,prob:1.500},
  {name:"꿈의 정수(상급)",qty:1,prob:1.700},
  {name:"초월의 정수(옐로)",qty:3,prob:0.700},{name:"초월의 정수(레드)",qty:3,prob:0.700},{name:"초월의 정수(블루)",qty:3,prob:0.700},
  {name:"초월의 정수(옐로)",qty:1,prob:1.300},{name:"초월의 정수(레드)",qty:1,prob:1.300},{name:"초월의 정수(블루)",qty:1,prob:1.300},
  {name:"Lv - 1",qty:1,prob:1.500},{name:"Lv - 1",qty:3,prob:1.000},
  {name:"스페셜 레벨업",qty:1,prob:1.500},{name:"스페셜 레벨업",qty:3,prob:1.000},
  {name:"마법의 망치",qty:1,prob:0.700},
  {name:"달의 정수",qty:20,prob:1.000},{name:"불의 정수",qty:20,prob:1.000},{name:"물의 정수",qty:20,prob:1.000},
  {name:"땅의 정수",qty:20,prob:1.000},{name:"태양의 정수",qty:20,prob:1.000},
  {name:"강림의 돌",qty:5,prob:1.000},{name:"초월의 보석",qty:1,prob:2.000},
  {name:"상급 강화의 정수",qty:1,prob:1.000},
  {name:"꿈의 보석",qty:1,prob:6.000},
  {name:"Lv + 1",qty:1,prob:1.500},{name:"Lv + 1",qty:3,prob:1.000},
  {name:"캡슐 Lv+1",qty:1,prob:1.500},{name:"캡슐 Lv+1",qty:3,prob:1.000},
  {name:"각성 Lv+1",qty:1,prob:1.500},{name:"각성 Lv+1",qty:3,prob:1.000},
  {name:"프리미엄 레벨업",qty:1,prob:1.500},{name:"프리미엄 레벨업",qty:3,prob:1.000},
  {name:"달의 정수",qty:10,prob:1.200},{name:"불의 정수",qty:10,prob:1.200},{name:"물의 정수",qty:10,prob:1.200},
  {name:"땅의 정수",qty:10,prob:1.200},{name:"태양의 정수",qty:10,prob:1.200},
  {name:"달의 정수",qty:5,prob:1.400},{name:"불의 정수",qty:5,prob:1.400},{name:"물의 정수",qty:5,prob:1.400},
  {name:"땅의 정수",qty:5,prob:1.400},{name:"태양의 정수",qty:5,prob:1.400},
  {name:"치료제",qty:10,prob:1.000},{name:"치료제",qty:5,prob:1.500},
  {name:"공격력물약7",qty:3,prob:2.000},{name:"방어력물약7",qty:3,prob:2.000},{name:"체력물약7",qty:3,prob:2.000},
  {name:"크리물약7",qty:3,prob:2.000},{name:"회피물약7",qty:3,prob:2.000},
  {name:"공격력물약8",qty:3,prob:3.200},{name:"방어력물약8",qty:3,prob:3.200},{name:"체력물약8",qty:3,prob:3.200},
  {name:"크리물약8",qty:3,prob:3.200},{name:"회피물약8",qty:3,prob:3.200},
  {name:"중급 강화의 정수",qty:1,prob:2.000},
  {name:"강림의 돌",qty:3,prob:2.000},{name:"강림의 돌",qty:1,prob:2.850}
];
const gTP = GUILD_ITEMS.reduce((s,i)=>s+i.prob,0);
let gCnt=0, gHist=[];
const gSC = {"샤흐/바르그/마그나스":0,"알 소환서(1개)":0,"알 소환서(3개)":0,"알 소환서(5개)":0,"강림 강화곤":0};

function gRoll(){let r=Math.random()*gTP,c=0,item=GUILD_ITEMS[GUILD_ITEMS.length-1];for(let i of GUILD_ITEMS){c+=i.prob;if(r<=c){item=i;break;}}return item;}
function gStats(){document.getElementById('g-count').textContent=gCnt+'회';document.getElementById('g-cost').textContent=(gCnt*100).toLocaleString()+'개';}
function gCounter(){
  const el=document.getElementById('g-special-counter');
  const has=Object.values(gSC).some(v=>v>0);
  if(!has){el.style.display='none';return;}
  el.style.display='flex';
  el.innerHTML=Object.entries(gSC).map(([n,c])=>`<div class="counter-badge"><span class="badge-name">${n}</span><span style="color:#bbb;font-size:11px;">총</span><span class="badge-count">${c}회</span></div>`).join('');
}
function gSpecial(sp){
  const el=document.getElementById('g-special-notice');
  sp.forEach(s=>{if(s.name in gSC)gSC[s.name]++;});
  gCounter();
  if(!sp.length){el.style.display='none';return;}
  el.style.display='block';
  document.getElementById('g-special-body').innerHTML=sp.map(s=>`<b>${s.name}</b> — ${s.no}번째 뽑기에서 획득!`).join('<br>');
}
function gDrawOne(){
  const item=gRoll();gCnt++;gStats();
  const ra=document.getElementById('g-result-area');
  ra.style.justifyContent='center';
  const showQty = !item.name.match(/\d+개$/);
  ra.innerHTML=`<div class="result-item-name" style="color:${item.special?'#b8860b':'#e8e8ee'}">${item.special?'✨ ':''}${item.name}</div>${showQty?`<div class="result-item-qty">수량: ${item.qty}개</div>`:''}<div class="result-prob">확률: ${item.prob.toFixed(3)}%</div>`;
  const sp=[];if(item.special)sp.push({name:item.name,no:gCnt});
  gSpecial(sp);
  gHist.unshift({name:item.name,qty:item.qty,no:gCnt,special:item.special||false});
  if(gHist.length>50)gHist.pop();gRH();
}
function gDrawTen(){
  const res=[],sp=[];
  for(let i=0;i<10;i++){
    const item=gRoll();gCnt++;
    if(item.special)sp.push({name:item.name,no:gCnt});
    res.push({item,no:gCnt});
    gHist.unshift({name:item.name,qty:item.qty,no:gCnt,special:item.special||false});
    if(gHist.length>50)gHist.pop();
  }
  gStats();gSpecial(sp);
  const ra=document.getElementById('g-result-area');
  ra.style.justifyContent='flex-start';
  ra.innerHTML=res.map(r=>{
    const showQty = !r.item.name.match(/\d+개$/);
    return `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.08);">
      <span style="font-size:14px;font-weight:${r.item.special?'700':'400'};color:${r.item.special?'#b8860b':'#e8e8ee'}">${r.item.special?'✨ ':''}${r.item.name}</span>
      ${showQty?`<span style="font-size:12px;color:#aaa">${r.item.qty}개</span>`:''}
    </div>`;
  }).join('');
  gRH();
}
function gRH(){document.getElementById('g-history').innerHTML=gHist.map(h=>{
  const showQty = !h.name.match(/\d+개$/);
  return `<div class="history-item"><span><span class="num">#${h.no}</span><span style="color:${h.special?'#b8860b':'#555'}">${h.name}</span></span>${showQty?`<span>${h.qty}개</span>`:''}</div>`;
}).join('');}
function gReset(){
  gCnt=0;gHist=[];Object.keys(gSC).forEach(k=>gSC[k]=0);
  document.getElementById('g-count').textContent='0회';
  document.getElementById('g-cost').textContent='0개';
  document.getElementById('g-result-area').innerHTML='<span class="result-empty">뽑기 버튼을 눌러보세요</span>';
  document.getElementById('g-result-area').style.justifyContent='center';
  document.getElementById('g-history').innerHTML='';
  document.getElementById('g-special-notice').style.display='none';
  document.getElementById('g-special-counter').style.display='none';
}

/* ===== 탭5: 펜던트 ===== */
const PD_TYPES = ['체력','공격','방어'];
const PD_TYPE_CLASS = {체력:'hp',공격:'atk',방어:'def'};
const PD_TYPE_ICON = {체력:'❤️',공격:'⚔️',방어:'🛡️'};
const PD_COUNTS = {star:1, moon:2, sun:3};
const PD_NAMES = {star:'별의 펜던트', moon:'달의 펜던트', sun:'태양의 펜던트'};

const PD_IMGS = {
  star: './assets/sim-luck/img_4b9a35fc.jpg',
  moon: './assets/sim-luck/img_4999383d.jpg',
  sun: './assets/sim-luck/img_0af9c3ad.jpg'
};


let pdType='star', pdCnt=0, pdTotalCost=0;
let pdOptions=[]; // {type, val, locked}

function pdSelect(t){
  pdType=t;
  ['star','moon','sun'].forEach(k=>{
    document.getElementById('pd-btn-'+k).classList.toggle('active', k===t);
  });
  document.getElementById('pd-img').src=PD_IMGS[t];
  document.getElementById('pd-name').textContent=PD_NAMES[t];
  pdOptions=[];
  pdInitOptions();
  pdUpdateCostInfo();
}

function pdInitOptions(){
  const count=PD_COUNTS[pdType];
  // 기존 옵션 유지하되 개수 맞추기 (펜던트 변경 시 전체 초기화)
  pdOptions=Array.from({length:count},()=>({type:rndItem(PD_TYPES), val:Math.ceil(Math.random()*6), locked:false}));
  pdRenderOptions();
}

function rndItem(arr){return arr[Math.floor(Math.random()*arr.length)];}

function pdRollOne(){
  return {type:rndItem(PD_TYPES), val:Math.ceil(Math.random()*6), locked:false};
}

function pdRoll(){
  const lockedCount=pdOptions.filter(o=>o.locked).length;
  const cost=5+(lockedCount*5);
  pdCnt++; pdTotalCost+=cost;
  document.getElementById('pd-count').textContent=pdCnt+'회';
  document.getElementById('pd-cost').textContent=pdTotalCost.toLocaleString()+'개';
  // 잠기지 않은 옵션만 재구성
  pdOptions=pdOptions.map(o=>o.locked ? o : pdRollOne());
  pdRenderOptions();
  pdUpdateCostInfo();
}

function pdToggleLock(idx){
  pdOptions[idx].locked=!pdOptions[idx].locked;
  pdRenderOptions();
  pdUpdateCostInfo();
}

function pdRenderOptions(){
  const el=document.getElementById('pd-options');
  if(!pdOptions.length){
    el.innerHTML=`<div style="text-align:center;color:#bbb;font-size:14px;padding:1rem;">재련하기 버튼을 눌러보세요</div>`;
    return;
  }
  el.innerHTML=pdOptions.map((o,i)=>`
    <div style="display:flex;align-items:center;gap:10px;background:${o.locked?'rgba(251,191,36,.12)':'var(--sf)'};border:1.5px solid ${o.locked?'#ffd700':'var(--bd2)'};border-radius:10px;padding:0.75rem 1rem;cursor:pointer;" onclick="pdToggleLock(${i})">
      <div class="opt-pill ${PD_TYPE_CLASS[o.type]}" style="flex:1;justify-content:center;">${PD_TYPE_ICON[o.type]} ${o.type} ${o.val}%</div>
      <div style="font-size:18px;">${o.locked?'🔒':'🔓'}</div>
    </div>`
  ).join('');
}

function pdUpdateCostInfo(){
  const lockedCount=pdOptions.filter(o=>o.locked).length;
  const cost=5+(lockedCount*5);
  document.getElementById('pd-cost-info').textContent=`다음 재련 비용: 카닐 ${cost}개 (기본 5 + 잠금 ${lockedCount}칸 × 5)`;
}

function pdReset(){
  pdCnt=0; pdTotalCost=0; pdOptions=[];
  document.getElementById('pd-count').textContent='0회';
  document.getElementById('pd-cost').textContent='0개';
  document.getElementById('pd-img').src=PD_IMGS[pdType];
  document.getElementById('pd-name').textContent=PD_NAMES[pdType];
  pdInitOptions();
  pdUpdateCostInfo();
}

/* ===== 탭6: 이벤트 ===== */
const EV_NORMAL_1 = [
  {name:"고급 장식 구슬",qty:1,prob:30.00},{name:"다이아",qty:10,prob:5.00},
  {name:"다이아",qty:30,prob:3.00},{name:"다이아",qty:50,prob:2.00},{name:"다이아",qty:100,prob:2.00},
  {name:"골드",qty:100000,prob:15.00},{name:"골드",qty:300000,prob:13.00},{name:"골드",qty:500000,prob:10.00},
  {name:"젬 쿠폰",qty:1,prob:20.00}
];
const EV_NORMAL_2 = [
  {name:"레어장식뽑기권",qty:1,prob:10.00},{name:"자몽",qty:1,prob:11.00},{name:"피라냐",qty:1,prob:11.00},
  {name:"닭다리",qty:1,prob:11.00},{name:"풀잎",qty:1,prob:11.00},{name:"포도",qty:1,prob:11.00},
  {name:"툴립",qty:1,prob:11.00},{name:"잡초심지",qty:1,prob:12.00},{name:"폭발용액",qty:1,prob:12.00}
];
const EV_NORMAL_3 = [
  {name:"치료제",qty:10,prob:10.50},{name:"탐험 토벌권",qty:5,prob:15.00},{name:"속성 카드팩",qty:10,prob:15.00},
  {name:"티켓",qty:10,prob:10.00},{name:"Lv+1",qty:10,prob:10.00},
  {name:"꿈의 정수(하급)",qty:5,prob:6.00},{name:"꿈의 정수(중급)",qty:5,prob:6.00},
  {name:"꿈의 부스러기(레드)",qty:10,prob:2.00},{name:"꿈의 부스러기(옐로우)",qty:10,prob:2.00},{name:"꿈의 부스러기(블루)",qty:10,prob:2.00},
  {name:"여명의 정기",qty:5,prob:6.00},{name:"황혼의 정기",qty:5,prob:6.00},{name:"악몽의 정기",qty:5,prob:6.00},
  {name:"빛의 뿔(크리/체력)",qty:1,prob:0.50},{name:"빛의 뿔(크리/공격)",qty:1,prob:0.50},{name:"빛의 뿔(크리/방어)",qty:1,prob:0.50},
  {name:"어둠의 뿔(회피/공격)",qty:1,prob:0.50},{name:"어둠의 뿔(회피/크리)",qty:1,prob:0.50},
  {name:"어둠의 뿔(회피/방어)",qty:1,prob:0.50},{name:"어둠의 뿔(회피/체력)",qty:1,prob:0.50}
];
const EV_HIGH_1 = [
  {name:"최고급 장식 구슬",qty:1,prob:25.00},{name:"꽁꽁이 C",qty:1,prob:8.00},{name:"꽁꽁이 B",qty:1,prob:6.00},
  {name:"파루파루 C",qty:1,prob:8.00},{name:"파루파루 B",qty:1,prob:6.00},{name:"애플칙",qty:1,prob:1.00},
  {name:"엠파이어",qty:1,prob:1.00},{name:"타로스 A",qty:1,prob:6.00},{name:"타로스 S",qty:1,prob:4.00},
  {name:"타로스 SS",qty:1,prob:3.00},{name:"타로스 SSS",qty:1,prob:2.00},{name:"아비스 A",qty:1,prob:6.00},
  {name:"아비스 S",qty:1,prob:4.00},{name:"아비스 SS",qty:1,prob:3.00},{name:"아비스 SSS",qty:1,prob:2.00},
  {name:"헤카테 A",qty:1,prob:6.00},{name:"헤카테 S",qty:1,prob:4.00},{name:"헤카테 SS",qty:1,prob:3.00},
  {name:"헤카테 SSS",qty:1,prob:2.00}
];
const EV_HIGH_2 = [
  {name:"Lv-1",qty:10,prob:10.00},{name:"프리미엄 레벨업",qty:10,prob:8.00},{name:"캡슐 Lv+1",qty:10,prob:8.00},
  {name:"각성 Lv+1",qty:10,prob:8.00},{name:"스페셜 레벨업",qty:10,prob:6.00},{name:"꿈의 부화기+1",qty:1,prob:9.00},
  {name:"강철의 망치",qty:1,prob:7.00},{name:"마법의 망치",qty:1,prob:4.60},{name:"장식 10+1뽑기권",qty:1,prob:5.00},
  {name:"전설장식뽑기권",qty:1,prob:3.00},{name:"페르시온 결정",qty:1,prob:3.00},
  {name:"이계의 수정(옐로우)",qty:10,prob:4.00},{name:"이계의 수정(레드)",qty:10,prob:4.00},
  {name:"이계의 수정(블루)",qty:10,prob:4.00},{name:"이계의 수정(블랙)",qty:10,prob:4.00},
  {name:"이계의 수정(퍼플)",qty:10,prob:4.00},
  {name:"악몽 수호자의 보주+16(체력)",qty:1,prob:0.70},{name:"황혼 수호자의 보주+16(공격)",qty:1,prob:0.70},
  {name:"여명 수호자의 보주+16(방어)",qty:1,prob:0.70},{name:"악몽 수호자의 보주+17(체력)",qty:1,prob:0.30},
  {name:"황혼 수호자의 보주+17(공격)",qty:1,prob:0.30},{name:"여명 수호자의 보주+17(방어)",qty:1,prob:0.30},
  {name:"바람의 뿔 +17(체력/방어)",qty:1,prob:0.60},{name:"바람의 뿔 +17(공격/방어)",qty:1,prob:0.60},
  {name:"바람의 뿔 +17(공격/체력)",qty:1,prob:0.60},{name:"대지의 뿔 +17(방어/공격)",qty:1,prob:0.60},
  {name:"대지의 뿔 +17(방어/체력)",qty:1,prob:0.60},{name:"물의 뿔 +17(체력/공격)",qty:1,prob:0.60},
  {name:"물의 뿔 +17(체력/방어)",qty:1,prob:0.60},{name:"불의 뿔 +17(공격/방어)",qty:1,prob:0.60},
  {name:"불의 뿔 +17(공격/체력)",qty:1,prob:0.60},{name:"불의 뿔 +17(체력/공격)",qty:1,prob:0.60}
];
const EV_HIGH_3 = [
  {name:"공격력물약7",qty:5,prob:4.00},{name:"방어력물약7",qty:5,prob:4.00},{name:"체력물약7",qty:5,prob:4.00},
  {name:"크리물약7",qty:5,prob:4.00},{name:"회피물약7",qty:5,prob:4.00},
  {name:"꿈의 공격 +34",qty:1,prob:3.00},{name:"꿈의 방어 +34",qty:1,prob:3.00},{name:"꿈의 체력 +136",qty:1,prob:3.00},
  {name:"꿈의 공격 +35",qty:1,prob:2.50},{name:"꿈의 방어 +35",qty:1,prob:2.50},{name:"꿈의 체력 +140",qty:1,prob:2.50},
  {name:"꿈의 공격 +36",qty:1,prob:2.00},{name:"꿈의 방어 +36",qty:1,prob:2.00},{name:"꿈의 체력 +144",qty:1,prob:2.00},
  {name:"꿈의 정수(상급)",qty:1,prob:6.00},{name:"꿈의 정수(최상급)",qty:1,prob:3.00},
  {name:"최상급 강화의 정수",qty:1,prob:3.00},{name:"초월의 정수(옐로)",qty:1,prob:1.00},
  {name:"초월의 정수(레드)",qty:1,prob:1.00},{name:"초월의 정수(블루)",qty:1,prob:1.00},
  {name:"꿈의 보석",qty:1,prob:7.00},{name:"꿈의 조각(레드)",qty:1,prob:2.00},
  {name:"꿈의 조각(옐로우)",qty:1,prob:2.00},{name:"꿈의 조각(블루)",qty:1,prob:2.00},
  {name:"디바인 스톤",qty:50,prob:10.00},{name:"고대 석재",qty:20,prob:10.00},
  {name:"합성석",qty:5,prob:5.00},{name:"젬 쿠폰",qty:20,prob:4.50}
];
const EV_BEST_1 = [
  {name:"공격력물약8",qty:10,prob:2.00},{name:"방어력물약8",qty:10,prob:2.00},{name:"체력물약8",qty:10,prob:2.00},
  {name:"크리물약8",qty:10,prob:2.00},{name:"회피물약8",qty:10,prob:2.00},
  {name:"꽁꽁이 A",qty:1,prob:10.00},{name:"꽁꽁이 S",qty:1,prob:5.00},{name:"꽁꽁이 SS",qty:1,prob:1.00},
  {name:"꽁꽁이 SSS",qty:1,prob:0.50},{name:"파루파루 A",qty:1,prob:10.00},{name:"파루파루 S",qty:1,prob:5.00},
  {name:"파루파루 SS",qty:1,prob:1.00},{name:"파루파루 SSS",qty:1,prob:0.50},{name:"하트샤",qty:1,prob:0.50},
  {name:"다이아",qty:1200,prob:2.50},{name:"다이아",qty:1800,prob:2.00},{name:"다이아",qty:2500,prob:1.50},
  {name:"젬 쿠폰",qty:50,prob:8.00},{name:"젬 쿠폰",qty:30,prob:5.50},
  {name:"골드",qty:100000000,prob:1.50},{name:"디트의 망치",qty:1,prob:3.50},
  {name:"상급 초월의 정수(옐로)",qty:3,prob:1.50},{name:"상급 초월의 정수(레드)",qty:3,prob:1.50},
  {name:"상급 초월의 정수(블루)",qty:3,prob:1.50}
];
const EV_BEST_2 = [
  {name:"꿈의 공격 +36",qty:1,prob:2.00},{name:"꿈의 방어 +36",qty:1,prob:2.00},{name:"꿈의 체력 +144",qty:1,prob:2.00},
  {name:"아르하의 공격 +37",qty:1,prob:1.20},{name:"아르하의 방어 +37",qty:1,prob:1.20},{name:"아르하의 체력 +148",qty:1,prob:1.20},
  {name:"프리미엄 피켓",qty:10,prob:1.00},{name:"정령 10+1 뽑기 티켓",qty:1,prob:1.00},
  {name:"빛의 뿔 +18(크리/체력)",qty:1,prob:0.60},{name:"빛의 뿔 +18(크리/공격)",qty:1,prob:0.60},{name:"빛의 뿔 +18(크리/방어)",qty:1,prob:0.60},
  {name:"바람의 뿔 +18(공격/방어)",qty:1,prob:0.75},{name:"바람의 뿔 +18(공격/체력)",qty:1,prob:0.75},{name:"바람의 뿔 +18(체력/방어)",qty:1,prob:0.75},
  {name:"악몽 수호자의 보주+18(체력)",qty:1,prob:0.60},{name:"황혼 수호자의 보주+18(공격)",qty:1,prob:0.60},{name:"여명 수호자의 보주+18(방어)",qty:1,prob:0.60},
  {name:"대지의 뿔 +18(방어/공격)",qty:1,prob:0.80},{name:"대지의 뿔 +18(방어/체력)",qty:1,prob:0.80},
  {name:"물의 뿔 +18(체력/공격)",qty:1,prob:0.80},{name:"물의 뿔 +18(체력/방어)",qty:1,prob:0.80},
  {name:"불의 뿔 +18(공격/방어)",qty:1,prob:0.80},{name:"불의 뿔 +18(공격/체력)",qty:1,prob:0.80},{name:"불의 뿔 +18(체력/공격)",qty:1,prob:0.80},
  {name:"바람의 뿔 +19(체력/방어)",qty:1,prob:0.35},{name:"바람의 뿔 +19(공격/체력)",qty:1,prob:0.35},
  {name:"악몽 수호자의 보주+19(체력)",qty:1,prob:0.30},{name:"황혼 수호자의 보주+19(공격)",qty:1,prob:0.30},{name:"여명 수호자의 보주+19(방어)",qty:1,prob:0.30},
  {name:"대지의 뿔 +19(방어/공격)",qty:1,prob:0.40},{name:"대지의 뿔 +19(방어/체력)",qty:1,prob:0.40},
  {name:"물의 뿔 +19(체력/공격)",qty:1,prob:0.40},{name:"물의 뿔 +19(체력/방어)",qty:1,prob:0.40},
  {name:"불의 뿔 +19(공격/방어)",qty:1,prob:0.40},{name:"불의 뿔 +19(공격/체력)",qty:1,prob:0.40},
  {name:"바람의 뿔 +20(체력/방어)",qty:1,prob:0.20},{name:"바람의 뿔 +20(공격/방어)",qty:1,prob:0.20},{name:"바람의 뿔 +20(공격/체력)",qty:1,prob:0.20},
  {name:"악몽 수호자의 보주+20(체력)",qty:1,prob:0.10},{name:"황혼 수호자의 보주+20(공격)",qty:1,prob:0.10},{name:"여명 수호자의 보주+20(방어)",qty:1,prob:0.10}
];


const EV_IMGS = {
  normal: './assets/sim-luck/img_b3c39eb9.jpg',
  high: './assets/sim-luck/img_aac37b10.jpg',
  best: './assets/sim-luck/img_b7b9aa21.jpg'
};
function evRoll(pool){
  const total=pool.reduce((s,i)=>s+i.prob,0);
  let r=Math.random()*total, cum=0;
  for(let i of pool){cum+=i.prob;if(r<=cum)return i;}
  return pool[pool.length-1];
}

let evNormalCnt=0, evHighCnt=0, evBestCnt=0, evResults=[];
let evGmMode=false;

function setGmMode(on){
  evGmMode=on;
  document.getElementById('ev-gm-off').classList.toggle('active',!on);
  document.getElementById('ev-gm-on').classList.toggle('active',on);
  const badge=document.getElementById('ev-gm-badge');
  if(on){badge.textContent='GM 모드 ON';badge.className='mode-badge pickup';}
  else{badge.textContent='일반 모드';badge.className='mode-badge normal';}
  evUpdateStats();
}

function evOpen(type){
  if(!evGmMode && type==='high' && evHighCnt<=0) return;
  if(!evGmMode && type==='best' && evBestCnt<=0) return;
  let rewards=[];
  if(type==='normal'){
    evNormalCnt++;
    const r1=evRoll(EV_NORMAL_1), r2=evRoll(EV_NORMAL_2), r3=evRoll(EV_NORMAL_3);
    rewards=[{...r1,tier:'normal'},{...r2,tier:'normal'},{...r3,tier:'normal'}];
    if(r1.name==='고급 장식 구슬') evHighCnt++;
  } else if(type==='high'){
    if(!evGmMode) evHighCnt=Math.max(0,evHighCnt-1);
    const r1=evRoll(EV_HIGH_1), r2=evRoll(EV_HIGH_2), r3=evRoll(EV_HIGH_3);
    rewards=[{...r1,tier:'high'},{...r2,tier:'high'},{...r3,tier:'high'}];
    if(r1.name==='최고급 장식 구슬') evBestCnt++;
  } else if(type==='best'){
    if(!evGmMode) evBestCnt=Math.max(0,evBestCnt-1);
    const pool=[...EV_BEST_1,...EV_BEST_2];
    const r1=evRoll(pool);
    rewards=[{...r1,tier:'best'}];
  }
  evResults=rewards;
  evRenderResults();
  evUpdateStats();
}

function evUpdateStats(){
  document.getElementById('ev-normal-cnt').textContent=evNormalCnt+'개';
  document.getElementById('ev-high-cnt').textContent=evHighCnt+'개';
  document.getElementById('ev-best-cnt').textContent=evBestCnt+'개';
  const highOk=evGmMode||evHighCnt>0, bestOk=evGmMode||evBestCnt>0;
  document.getElementById('ev-btn-high').disabled=!highOk;
  document.getElementById('ev-btn-best').disabled=!bestOk;
  document.getElementById('ev-btn-high').style.opacity=highOk?'1':'0.4';
  document.getElementById('ev-btn-best').style.opacity=bestOk?'1':'0.4';
  document.getElementById('ev-img-high').style.opacity=highOk?'1':'0.4';
  document.getElementById('ev-img-best').style.opacity=bestOk?'1':'0.4';
}

function evTierColor(tier){
  if(tier==='normal') return {bg:'#e8f0ff',color:'#1a3a8a',label:'일반'};
  if(tier==='high') return {bg:'#fff0e8',color:'#8a3a00',label:'고급'};
  return {bg:'#fffbe0',color:'#8a6a00',label:'최고급'};
}

function evRenderResults(){
  const el=document.getElementById('ev-result-area');
  if(!evResults.length){el.innerHTML='<span class="result-empty">구슬을 사용해보세요</span>';el.style.justifyContent='center';return;}
  el.style.justifyContent='flex-start';
  el.innerHTML=evResults.map(r=>{
    const t=evTierColor(r.tier);
    return `<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.08);">
      <span style="display:flex;align-items:center;gap:6px;">
        <span style="font-size:10px;font-weight:600;padding:2px 6px;border-radius:4px;background:${t.bg};color:${t.color};">${t.label}</span>
        <span style="font-size:14px;color:#e8e8ee;">${r.name}</span>
      </span>
      <span style="font-size:12px;color:#aaa;">${r.qty.toLocaleString()}개</span>
    </div>`;
  }).join('');
}

function evReset(){
  evNormalCnt=0; evHighCnt=0; evBestCnt=0; evResults=[];
  evGmMode=false;
  document.getElementById('ev-gm-off').classList.add('active');
  document.getElementById('ev-gm-on').classList.remove('active');
  document.getElementById('ev-gm-badge').textContent='일반 모드';
  document.getElementById('ev-gm-badge').className='mode-badge normal';
  evRenderResults();
  evUpdateStats();
}

function setEvType(type){
  document.getElementById('ev-type-marble').classList.toggle('active', type==='marble');
  document.getElementById('ev-type-box').classList.toggle('active', type==='box');
  document.getElementById('ev-marble-section').style.display = type==='marble'?'block':'none';
  document.getElementById('ev-box-section').style.display = type==='box'?'block':'none';
  if(type==='box'){
    document.getElementById('evb-img-normal').src=EVB_IMGS.normal;
    document.getElementById('evb-img-high').src=EVB_IMGS.high;
    document.getElementById('evb-img-best').src=EVB_IMGS.best;
    evbUpdateStats();
  }
}

/* ===== 상자 데이터 ===== */
const EVB_NORMAL_1 = [
  {name:"2단계 주머니",qty:1,prob:30},{name:"다이아",qty:10,prob:5},{name:"다이아",qty:30,prob:3},
  {name:"다이아",qty:50,prob:2},{name:"다이아",qty:100,prob:2},{name:"골드",qty:100000,prob:15},
  {name:"골드",qty:300000,prob:13},{name:"골드",qty:500000,prob:10},{name:"젬 쿠폰",qty:1,prob:20}
];
const EVB_NORMAL_2 = [
  {name:"레어장식뽑기권",qty:1,prob:10},{name:"자몽",qty:1,prob:11},{name:"피라냐",qty:1,prob:11},
  {name:"닭다리",qty:1,prob:11},{name:"풀잎",qty:1,prob:11},{name:"포도",qty:1,prob:11},
  {name:"튤립",qty:1,prob:11},{name:"잡초심지",qty:1,prob:12},{name:"폭발용액",qty:1,prob:12}
];
const EVB_NORMAL_3 = [
  {name:"치료제",qty:10,prob:10},{name:"토벌권",qty:5,prob:6},{name:"토벌권",qty:10,prob:6},
  {name:"티켓",qty:10,prob:7},{name:"일반 레벨업",qty:10,prob:7},{name:"버프물약 6단계",qty:5,prob:5},
  {name:"하급 꿈의정수",qty:5,prob:6},{name:"중급 꿈의정수",qty:5,prob:6},{name:"꿈의 부스러기",qty:10,prob:6},
  {name:"빛,어둠,여명,악몽,황혼 정기",qty:5,prob:25},{name:"페르시온부스러기",qty:5,prob:8},{name:"페르시온조각",qty:5,prob:8}
];
const EVB_HIGH_1 = [
  {name:"3단계 주머니",qty:1,prob:25},{name:"마카롱 C",qty:1,prob:8},{name:"마카롱 B",qty:1,prob:6},
  {name:"아르켈론 C",qty:1,prob:8},{name:"아르켈론 B",qty:1,prob:6},{name:"세레레",qty:1,prob:1},
  {name:"애플칙",qty:1,prob:1},{name:"기린 C",qty:1,prob:6},{name:"기린 B",qty:1,prob:4},
  {name:"기린 A",qty:1,prob:3},{name:"기린 S",qty:1,prob:2},{name:"애슈 C",qty:1,prob:6},
  {name:"애슈 B",qty:1,prob:4},{name:"애슈 A",qty:1,prob:3},{name:"애슈 S",qty:1,prob:2},
  {name:"페트로아 C",qty:1,prob:6},{name:"페트로아 B",qty:1,prob:4},{name:"페트로아 A",qty:1,prob:3},{name:"페트로아 S",qty:1,prob:2}
];
const EVB_HIGH_2 = [
  {name:"Lv-1",qty:10,prob:9.3},{name:"프리미엄 레벨업",qty:10,prob:8.3},{name:"캡슐 Lv+1",qty:10,prob:8},
  {name:"각성 Lv+1",qty:10,prob:9},{name:"스페셜 레벨업",qty:10,prob:5.3},{name:"꿈의부화기+1",qty:1,prob:9},
  {name:"강철의 망치",qty:1,prob:8},{name:"마법의 망치",qty:1,prob:5},{name:"장식 10+1뽑기권",qty:1,prob:5},
  {name:"전설장식뽑기권",qty:1,prob:3},{name:"페르시온 결정",qty:1,prob:3},
  {name:"이계의 수정(옐로우)",qty:10,prob:3},{name:"이계의 수정(레드)",qty:10,prob:3},
  {name:"이계의 수정(블루)",qty:10,prob:3},{name:"이계의 수정(블랙)",qty:10,prob:3},{name:"이계의 수정(퍼플)",qty:10,prob:3},
  {name:"빛의 뿔(크리/체력)",qty:1,prob:1},{name:"빛의 뿔(크리/공격)",qty:1,prob:1},{name:"빛의 뿔(크리/방어)",qty:1,prob:1},
  {name:"어둠의 뿔(회피/공격)",qty:1,prob:1},{name:"어둠의 뿔(회피/크리)",qty:1,prob:1},
  {name:"어둠의 뿔(회피/방어)",qty:1,prob:1},{name:"어둠의 뿔(회피/체력)",qty:1,prob:1},
  {name:"대지의 뿔 +16(방어/공격)",qty:1,prob:0.5},{name:"대지의 뿔 +16(방어/체력)",qty:1,prob:0.5},
  {name:"물의 뿔 +16(체력/공격)",qty:1,prob:0.5},{name:"물의 뿔 +16(체력/방어)",qty:1,prob:0.5},
  {name:"불의 뿔 +16(공격/방어)",qty:1,prob:0.5},{name:"불의 뿔 +16(공격/체력)",qty:1,prob:0.5},
  {name:"바람의 뿔 +16(체력/방어)",qty:1,prob:0.5},{name:"바람의 뿔 +16(공격/방어)",qty:1,prob:0.5},{name:"바람의 뿔 +16(공격/체력)",qty:1,prob:0.5},
  {name:"악몽 수호자의 보주+16(체력)",qty:1,prob:0.2},{name:"황혼 수호자의 보주+16(공격)",qty:1,prob:0.2},{name:"여명 수호자의 보주+16(방어)",qty:1,prob:0.2}
];
const EVB_HIGH_3 = [
  {name:"공격력물약7",qty:5,prob:3},{name:"방어력물약7",qty:5,prob:3},{name:"체력물약7",qty:5,prob:3},
  {name:"크리물약7",qty:5,prob:3},{name:"회피물약7",qty:5,prob:3},
  {name:"꿈의 공격 +34",qty:1,prob:4},{name:"꿈의 방어 +34",qty:1,prob:4},{name:"꿈의 체력 +136",qty:1,prob:4},
  {name:"꿈의 공격 +35",qty:1,prob:3},{name:"꿈의 방어 +35",qty:1,prob:3},{name:"꿈의 체력 +140",qty:1,prob:3},
  {name:"꿈의 공격 +36",qty:1,prob:2},{name:"꿈의 방어 +36",qty:1,prob:2},{name:"꿈의 체력 +144",qty:1,prob:2},
  {name:"꿈의 정수(상급)",qty:1,prob:5},{name:"꿈의 정수(최상급)",qty:1,prob:2.5},{name:"중급 강화의 정수",qty:1,prob:2.5},
  {name:"초월의 정수(레드)",qty:1,prob:2},{name:"초월의 정수(옐로)",qty:1,prob:2},{name:"초월의 정수(블루)",qty:1,prob:2},
  {name:"꿈의 보석",qty:1,prob:6},{name:"꿈의 조각(레드)",qty:1,prob:2},{name:"꿈의 조각(옐로)",qty:1,prob:2},{name:"꿈의 조각(블루)",qty:1,prob:2},
  {name:"디바인스톤",qty:50,prob:10},{name:"고대석재",qty:20,prob:10},{name:"합성석",qty:5,prob:6},{name:"젬 쿠폰",qty:20,prob:4}
];

const EVB_IMGS = {
  normal: './assets/sim-luck/img_472a6e5b.jpg',
  high: './assets/sim-luck/img_8193d297.jpg',
  best: './assets/sim-luck/img_e1bd88de.jpg'
};
const EVB_BEST_POOL = [
  {name:"공격력물약8",qty:10,prob:2},{name:"방어력물약8",qty:10,prob:2},{name:"체력물약8",qty:10,prob:2},
  {name:"크리물약8",qty:10,prob:2},{name:"회피물약8",qty:10,prob:2},
  {name:"마카롱 A",qty:1,prob:10},{name:"마카롱 S",qty:1,prob:5},{name:"마카롱 SS",qty:1,prob:1},{name:"마카롱 SSS",qty:1,prob:0.5},
  {name:"아르켈론 A",qty:1,prob:10},{name:"아르켈론 S",qty:1,prob:5},{name:"아르켈론 SS",qty:1,prob:1},{name:"아르켈론 SSS",qty:1,prob:0.5},
  {name:"진",qty:1,prob:0.5},{name:"다이아",qty:1800,prob:2},{name:"다이아",qty:2500,prob:1.5},
  {name:"합성석",qty:10,prob:2.6},{name:"젬 쿠폰",qty:30,prob:4.5},{name:"젬 쿠폰",qty:50,prob:8},
  {name:"골드",qty:100000000,prob:1},{name:"디트의 망치",qty:1,prob:4},
  {name:"상급 강화의 정수",qty:1,prob:2},{name:"최상급 강화의 정수",qty:1,prob:1},
  {name:"상급 초월의 정수(옐로)",qty:1,prob:1},{name:"상급 초월의 정수(레드)",qty:1,prob:1},{name:"상급 초월의 정수(블루)",qty:1,prob:1},
  {name:"프리미엄 뽑기 티켓",qty:10,prob:1},{name:"정령 10+1 뽑기 티켓",qty:1,prob:1},
  {name:"아르하의 공격 +37",qty:1,prob:1.5},{name:"아르하의 방어 +37",qty:1,prob:1.5},{name:"아르하의 체력 +148",qty:1,prob:1.5},
  {name:"대지의 뿔 +17(방어/공격)",qty:1,prob:0.8},{name:"대지의 뿔 +17(방어/체력)",qty:1,prob:0.8},
  {name:"물의 뿔 +17(체력/공격)",qty:1,prob:0.8},{name:"물의 뿔 +17(체력/방어)",qty:1,prob:0.8},
  {name:"불의 뿔 +17(공격/방어)",qty:1,prob:0.8},{name:"불의 뿔 +17(공격/체력)",qty:1,prob:0.8},
  {name:"바람의 뿔 +17(체력/방어)",qty:1,prob:0.8},{name:"바람의 뿔 +17(공격/방어)",qty:1,prob:0.8},{name:"바람의 뿔 +17(공격/체력)",qty:1,prob:0.8},
  {name:"악몽 수호자의 보주+17(체력)",qty:1,prob:0.7},{name:"황혼 수호자의 보주+17(공격)",qty:1,prob:0.7},{name:"여명 수호자의 보주+17(방어)",qty:1,prob:0.7},
  {name:"대지의 뿔 +18(방어/공격)",qty:1,prob:0.6},{name:"대지의 뿔 +18(방어/체력)",qty:1,prob:0.6},
  {name:"물의 뿔 +18(체력/공격)",qty:1,prob:0.6},{name:"물의 뿔 +18(체력/방어)",qty:1,prob:0.6},
  {name:"불의 뿔 +18(공격/방어)",qty:1,prob:0.6},{name:"불의 뿔 +18(공격/체력)",qty:1,prob:0.6},
  {name:"바람의 뿔 +18(체력/방어)",qty:1,prob:0.6},{name:"바람의 뿔 +18(공격/방어)",qty:1,prob:0.6},{name:"바람의 뿔 +18(공격/체력)",qty:1,prob:0.6},
  {name:"악몽 수호자의 보주+18(체력)",qty:1,prob:0.4},{name:"황혼 수호자의 보주+18(공격)",qty:1,prob:0.4},{name:"여명 수호자의 보주+18(방어)",qty:1,prob:0.4},
  {name:"빛의 뿔 +18(크리/체력)",qty:1,prob:0.4},{name:"빛의 뿔 +18(크리/공격)",qty:1,prob:0.4},{name:"빛의 뿔 +18(크리/방어)",qty:1,prob:0.4},
  {name:"대지의 뿔 +19(방어/공격)",qty:1,prob:0.3},{name:"대지의 뿔 +19(방어/체력)",qty:1,prob:0.3},
  {name:"물의 뿔 +19(체력/공격)",qty:1,prob:0.3},{name:"물의 뿔 +19(체력/방어)",qty:1,prob:0.3},
  {name:"불의 뿔 +19(공격/방어)",qty:1,prob:0.3},{name:"불의 뿔 +19(공격/체력)",qty:1,prob:0.3},
  {name:"바람의 뿔 +19(체력/방어)",qty:1,prob:0.3},{name:"바람의 뿔 +19(공격/방어)",qty:1,prob:0.3},{name:"바람의 뿔 +19(공격/체력)",qty:1,prob:0.3},
  {name:"악몽 수호자의 보주+19(체력)",qty:1,prob:0.2},{name:"황혼 수호자의 보주+19(공격)",qty:1,prob:0.2},{name:"여명 수호자의 보주+19(방어)",qty:1,prob:0.2}
];

let evbNormalCnt=0, evbHighCnt=0, evbBestCnt=0, evbResults=[], evbGmMode=false;

function setGmBoxMode(on){
  evbGmMode=on;
  document.getElementById('evb-gm-off').classList.toggle('active',!on);
  document.getElementById('evb-gm-on').classList.toggle('active',on);
  const badge=document.getElementById('evb-gm-badge');
  if(on){badge.textContent='GM 모드 ON';badge.className='mode-badge pickup';}
  else{badge.textContent='일반 모드';badge.className='mode-badge normal';}
  evbUpdateStats();
}

function evbRoll(pool){
  const total=pool.reduce((s,i)=>s+i.prob,0);
  let r=Math.random()*total, cum=0;
  for(let i of pool){cum+=i.prob;if(r<=cum)return i;}
  return pool[pool.length-1];
}

function evbOpen(type){
  let rewards=[];
  if(type==='normal'){
    evbNormalCnt++;
    const r1=evbRoll(EVB_NORMAL_1), r2=evbRoll(EVB_NORMAL_2), r3=evbRoll(EVB_NORMAL_3);
    rewards=[{...r1,tier:'normal'},{...r2,tier:'normal'},{...r3,tier:'normal'}];
    if(r1.name==='2단계 주머니') evbHighCnt++;
  } else if(type==='high'){
    if(!evbGmMode && evbHighCnt<=0) return;
    if(!evbGmMode) evbHighCnt--;
    const r1=evbRoll(EVB_HIGH_1), r2=evbRoll(EVB_HIGH_2), r3=evbRoll(EVB_HIGH_3);
    rewards=[{...r1,tier:'high'},{...r2,tier:'high'},{...r3,tier:'high'}];
    if(r1.name==='3단계 주머니') evbBestCnt++;
  } else if(type==='best'){
    if(!evbGmMode && evbBestCnt<=0) return;
    if(!evbGmMode) evbBestCnt--;
    const r=evbRoll(EVB_BEST_POOL);
    rewards=[{...r,tier:'best'}];
  }
  evbResults=rewards;
  evbRenderResults();
  evbUpdateStats();
}

function evbUpdateStats(){
  document.getElementById('evb-normal-cnt').textContent=evbNormalCnt+'개';
  document.getElementById('evb-high-cnt').textContent=evbHighCnt+'개';
  document.getElementById('evb-best-cnt').textContent=evbBestCnt+'개';
  const highOk=evbGmMode||evbHighCnt>0, bestOk=evbGmMode||evbBestCnt>0;
  document.getElementById('evb-btn-high').disabled=!highOk;
  document.getElementById('evb-btn-best').disabled=!bestOk;
  document.getElementById('evb-btn-high').style.opacity=highOk?'1':'0.4';
  document.getElementById('evb-btn-best').style.opacity=bestOk?'1':'0.4';
  document.getElementById('evb-img-high').style.opacity=highOk?'1':'0.4';
  document.getElementById('evb-img-best').style.opacity=bestOk?'1':'0.4';
}

function evbRenderResults(){
  const el=document.getElementById('evb-result-area');
  if(!evbResults.length){el.innerHTML='<span class="result-empty">상자를 사용해보세요</span>';el.style.justifyContent='center';return;}
  el.style.justifyContent='flex-start';
  el.innerHTML=evbResults.map(r=>{
    const t=evTierColor(r.tier);
    return `<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.08);">
      <span style="display:flex;align-items:center;gap:6px;">
        <span style="font-size:10px;font-weight:600;padding:2px 6px;border-radius:4px;background:${t.bg};color:${t.color};">${t.label}</span>
        <span style="font-size:14px;color:#e8e8ee;">${r.name}</span>
      </span>
      <span style="font-size:12px;color:#aaa;">${r.qty.toLocaleString()}개</span>
    </div>`;
  }).join('');
}

function evbReset(){
  evbNormalCnt=0; evbHighCnt=0; evbBestCnt=0; evbResults=[];
  evbGmMode=false;
  document.getElementById('evb-gm-off').classList.add('active');
  document.getElementById('evb-gm-on').classList.remove('active');
  document.getElementById('evb-gm-badge').textContent='일반 모드';
  document.getElementById('evb-gm-badge').className='mode-badge normal';
  evbRenderResults();
  evbUpdateStats();
}

/* ===== 이벤트 메인 토글 ===== */
function setEvMain(mode){
  document.getElementById('ev-main-bag').classList.toggle('active', mode==='bag');
  document.getElementById('ev-main-luck').classList.toggle('active', mode==='luck');
  document.getElementById('ev-bag-section').style.display = mode==='bag'?'block':'none';
  document.getElementById('ev-luck-section').style.display = mode==='luck'?'block':'none';
}

/* ===== 복주머니 / 포춘 ===== */
const LK_PROBS_FORTUNE = [100,100,100,90,80,70,60,50,40,30]; // 포춘: 0→1~9→10
const LK_PROBS_POUCH   = [100,100,100,90,80,70,60,40,30,25]; // 복주머니: 1→2~10단계자체

const FORTUNE_ITEMS = [
  // 1단계
  [{name:"다이아",qty:5,prob:10},{name:"다이아",qty:10,prob:6},{name:"골드",qty:10000,prob:12},{name:"골드",qty:20000,prob:12},{name:"자몽",qty:10,prob:10},{name:"피라냐",qty:10,prob:10},{name:"닭다리",qty:10,prob:10},{name:"풀잎",qty:10,prob:10},{name:"포도",qty:10,prob:10},{name:"툴립",qty:10,prob:10}],
  // 2단계
  [{name:"치료제",qty:5,prob:10},{name:"티켓",qty:10,prob:10},{name:"잡초 심지",qty:10,prob:10},{name:"폭발 용액",qty:10,prob:10},{name:"꿈의 정수(하급)",qty:5,prob:10},{name:"꿈의 부스러기(레드)",qty:10,prob:3},{name:"꿈의 부스러기(옐로우)",qty:10,prob:3},{name:"꿈의 부스러기(블루)",qty:10,prob:3},{name:"공격력물약5",qty:5,prob:8.2},{name:"체력물약5",qty:5,prob:8.2},{name:"방어력물약5",qty:5,prob:8.2},{name:"크리물약5",qty:5,prob:8.2},{name:"회피물약5",qty:5,prob:8.2}],
  // 3단계
  [{name:"다이아",qty:15,prob:3},{name:"다이아",qty:20,prob:3},{name:"다이아",qty:25,prob:2},{name:"Lv+1",qty:10,prob:5},{name:"꿈의 정수(중급)",qty:5,prob:9},{name:"여명의 정기",qty:5,prob:9},{name:"황혼의 정기",qty:5,prob:9},{name:"악몽의 정기",qty:5,prob:9},{name:"페르시온 부스러기",qty:10,prob:9},{name:"닉네임 변경",qty:1,prob:9},{name:"골드",qty:50000,prob:11},{name:"골드",qty:70000,prob:11},{name:"골드",qty:100000,prob:11}],
  // 4단계
  [{name:"Lv-1",qty:5,prob:10},{name:"프리미엄 레벨업",qty:5,prob:10},{name:"꿈의 부화기",qty:1,prob:10},{name:"레어장식뽑기권",qty:1,prob:10},{name:"페르시온 조각",qty:5,prob:10},{name:"꿈의 보석",qty:1,prob:10},{name:"꿈의 조각(레드)",qty:1,prob:3},{name:"꿈의 조각(옐로우)",qty:1,prob:3},{name:"꿈의 조각(블루)",qty:1,prob:3},{name:"꿈의 조각(레드)",qty:3,prob:2},{name:"꿈의 조각(옐로우)",qty:3,prob:2},{name:"꿈의 조각(블루)",qty:3,prob:2},{name:"젬 쿠폰",qty:1,prob:5},{name:"이계의 수정(옐로우)",qty:5,prob:4},{name:"이계의 수정(레드)",qty:5,prob:4},{name:"이계의 수정(블루)",qty:5,prob:4},{name:"이계의 수정(블랙)",qty:5,prob:4},{name:"이계의 수정(퍼플)",qty:5,prob:4}],
  // 5단계
  [{name:"강철의 망치",qty:1,prob:5},{name:"레어-전설 뽑기권",qty:1,prob:5},{name:"디바인 스톤",qty:30,prob:10},{name:"고대 석재",qty:30,prob:10},{name:"꿈의 정수(상급)",qty:1,prob:10},{name:"초월의 보석",qty:1,prob:5},{name:"다이아",qty:30,prob:3},{name:"젬 쿠폰",qty:1,prob:5},{name:"젬 쿠폰",qty:2,prob:2},{name:"골드",qty:150000,prob:10},{name:"골드",qty:200000,prob:10},{name:"공격력물약5",qty:5,prob:5},{name:"체력물약5",qty:5,prob:5},{name:"방어력물약5",qty:5,prob:5},{name:"크리물약5",qty:5,prob:5},{name:"회피물약5",qty:5,prob:5}],
  // 6단계
  [{name:"꿈의 공격 +32",qty:1,prob:2},{name:"꿈의 방어 +32",qty:1,prob:2},{name:"꿈의 체력 +128",qty:1,prob:2},{name:"꿈의 공격 +33",qty:1,prob:1.5},{name:"꿈의 방어 +33",qty:1,prob:1.5},{name:"꿈의 체력 +132",qty:1,prob:1.5},{name:"꿈의 공격 +34",qty:1,prob:1},{name:"꿈의 방어 +34",qty:1,prob:1},{name:"꿈의 체력 +136",qty:1,prob:1},{name:"각성 Lv+1",qty:5,prob:5},{name:"스페셜 레벨업",qty:5,prob:5},{name:"마법의 망치",qty:1,prob:7},{name:"디트의 망치",qty:1,prob:6},{name:"장식 10+1뽑기권",qty:1,prob:6},{name:"꿈의 정수(최상급)",qty:1,prob:6},{name:"탐험 토벌권",qty:20,prob:6},{name:"까마귀 드래곤 C",qty:1,prob:3},{name:"까치 드래곤 C",qty:1,prob:3},{name:"초월의 정수(옐로)",qty:1,prob:3},{name:"초월의 정수(레드)",qty:1,prob:3},{name:"초월의 정수(블루)",qty:1,prob:3},{name:"빛의 인장",qty:5,prob:5},{name:"젬 쿠폰",qty:4,prob:4},{name:"젬 쿠폰",qty:8,prob:2},{name:"치료제",qty:10,prob:5},{name:"공격력물약6",qty:5,prob:2.9},{name:"체력물약6",qty:5,prob:2.9},{name:"방어력물약6",qty:5,prob:2.9},{name:"크리물약6",qty:5,prob:2.9},{name:"회피물약6",qty:5,prob:2.9}],
  // 7단계
  [{name:"꿈의 공격 +33",qty:1,prob:3},{name:"꿈의 방어 +33",qty:1,prob:3},{name:"꿈의 체력 +132",qty:1,prob:3},{name:"꿈의 공격 +34",qty:1,prob:2},{name:"꿈의 방어 +34",qty:1,prob:2},{name:"꿈의 체력 +136",qty:1,prob:2},{name:"꿈의 공격 +35",qty:1,prob:1},{name:"꿈의 방어 +35",qty:1,prob:1},{name:"꿈의 체력 +140",qty:1,prob:1},{name:"까마귀 드래곤 B",qty:1,prob:3},{name:"까치 드래곤 B",qty:1,prob:3},{name:"디트의 망치",qty:1,prob:2},{name:"다이아",qty:100,prob:2},{name:"꿈의 부화기+1",qty:1,prob:5},{name:"중급 강화의 정수",qty:1,prob:5},{name:"전설장식뽑기권",qty:1,prob:5},{name:"페르시온 결정",qty:1,prob:5},{name:"악몽 수호자의 보주+16(체력)",qty:1,prob:1},{name:"황혼 수호자의 보주+16(공격)",qty:1,prob:1},{name:"여명 수호자의 보주+16(방어)",qty:1,prob:1},{name:"바람의 뿔 +16(체력/방어)",qty:1,prob:1.5},{name:"바람의 뿔 +16(공격/방어)",qty:1,prob:1.5},{name:"바람의 뿔 +16(공격/체력)",qty:1,prob:1.5},{name:"대지의 뿔 +16(방어/공격)",qty:1,prob:1.5},{name:"대지의 뿔 +16(방어/체력)",qty:1,prob:1.5},{name:"물의 뿔 +16(체력/공격)",qty:1,prob:1.5},{name:"물의 뿔 +16(체력/방어)",qty:1,prob:1.5},{name:"불의 뿔 +16(공격/방어)",qty:1,prob:1.5},{name:"불의 뿔 +16(공격/체력)",qty:1,prob:1.5},{name:"젬 쿠폰",qty:10,prob:4},{name:"젬 쿠폰",qty:15,prob:1.5},{name:"치료제",qty:10,prob:3},{name:"치료제",qty:20,prob:3},{name:"골드",qty:300000,prob:9},{name:"골드",qty:500000,prob:5},{name:"공격력물약7",qty:5,prob:2},{name:"방어력물약7",qty:5,prob:2},{name:"체력물약7",qty:5,prob:2},{name:"크리물약7",qty:5,prob:2},{name:"회피물약7",qty:5,prob:2}],
  // 8단계
  [{name:"꿈의 공격 +34",qty:1,prob:3},{name:"꿈의 방어 +34",qty:1,prob:3},{name:"꿈의 체력 +136",qty:1,prob:3},{name:"꿈의 공격 +35",qty:1,prob:2},{name:"꿈의 방어 +35",qty:1,prob:2},{name:"꿈의 체력 +140",qty:1,prob:2},{name:"꿈의 공격 +36",qty:1,prob:1},{name:"꿈의 방어 +36",qty:1,prob:1},{name:"꿈의 체력 +144",qty:1,prob:1},{name:"까치 드래곤 A",qty:1,prob:7},{name:"까마귀 드래곤 A",qty:1,prob:7},{name:"까치 드래곤 S",qty:1,prob:5},{name:"까마귀 드래곤 S",qty:1,prob:5},{name:"디트의 망치",qty:2,prob:5},{name:"캡슐 Lv+1",qty:25,prob:2},{name:"각성 Lv+1",qty:25,prob:2},{name:"스페셜 레벨업",qty:25,prob:2},{name:"Lv-1",qty:50,prob:3},{name:"Lv+1",qty:50,prob:3},{name:"더블 맥스 Lv+1",qty:3,prob:2.5},{name:"상급 초월의 정수(옐로)",qty:3,prob:3},{name:"상급 초월의 정수(레드)",qty:3,prob:3},{name:"상급 초월의 정수(블루)",qty:3,prob:3},{name:"악몽 수호자의 보주+17(체력)",qty:1,prob:1},{name:"황혼 수호자의 보주+17(공격)",qty:1,prob:1},{name:"여명 수호자의 보주+17(방어)",qty:1,prob:1},{name:"바람의 뿔 +17(체력/방어)",qty:1,prob:1.5},{name:"바람의 뿔 +17(공격/방어)",qty:1,prob:1.5},{name:"바람의 뿔 +17(공격/체력)",qty:1,prob:1.5},{name:"대지의 뿔 +17(방어/공격)",qty:1,prob:2},{name:"대지의 뿔 +17(방어/체력)",qty:1,prob:2},{name:"물의 뿔 +17(체력/공격)",qty:1,prob:2},{name:"물의 뿔 +17(체력/방어)",qty:1,prob:2},{name:"불의 뿔 +17(공격/방어)",qty:1,prob:2},{name:"불의 뿔 +17(공격/체력)",qty:1,prob:2},{name:"젬 쿠폰",qty:20,prob:1},{name:"젬 쿠폰",qty:25,prob:0.8},{name:"치료제",qty:20,prob:3.5},{name:"치료제",qty:30,prob:2.2},{name:"공격력물약8",qty:5,prob:0.5},{name:"방어력물약8",qty:5,prob:0.5},{name:"체력물약8",qty:5,prob:0.5},{name:"크리물약8",qty:5,prob:0.5},{name:"회피물약8",qty:5,prob:0.5}],
  // 9단계
  [{name:"꿈의 공격 +35",qty:1,prob:3},{name:"꿈의 방어 +35",qty:1,prob:3},{name:"꿈의 체력 +140",qty:1,prob:3},{name:"꿈의 공격 +36",qty:1,prob:2},{name:"꿈의 방어 +36",qty:1,prob:2},{name:"꿈의 체력 +144",qty:1,prob:2},{name:"아르하의 공격 +37",qty:1,prob:1},{name:"아르하의 방어 +37",qty:1,prob:1},{name:"아르하의 체력 +148",qty:1,prob:1},{name:"최상급 강화의 정수",qty:5,prob:8},{name:"악몽 수호자의 보주+18(체력)",qty:1,prob:0.8},{name:"황혼 수호자의 보주+18(공격)",qty:1,prob:0.8},{name:"여명 수호자의 보주+18(방어)",qty:1,prob:0.8},{name:"빛의 뿔 +18(크리/체력)",qty:1,prob:1.5},{name:"빛의 뿔 +18(크리/공격)",qty:1,prob:1.5},{name:"빛의 뿔 +18(크리/방어)",qty:1,prob:1.5},{name:"대지의 뿔 +18(방어/공격)",qty:1,prob:1.5},{name:"대지의 뿔 +18(방어/체력)",qty:1,prob:1.5},{name:"물의 뿔 +18(체력/공격)",qty:1,prob:1.5},{name:"물의 뿔 +18(체력/방어)",qty:1,prob:1.5},{name:"불의 뿔 +18(공격/방어)",qty:1,prob:1.5},{name:"불의 뿔 +18(공격/체력)",qty:1,prob:1.5},{name:"바람의 뿔 +18(체력/방어)",qty:1,prob:1.5},{name:"바람의 뿔 +18(공격/방어)",qty:1,prob:1.5},{name:"바람의 뿔 +18(공격/체력)",qty:1,prob:1.5},{name:"대지의 뿔 +19(방어/공격)",qty:1,prob:1},{name:"대지의 뿔 +19(방어/체력)",qty:1,prob:1},{name:"물의 뿔 +19(체력/공격)",qty:1,prob:1},{name:"물의 뿔 +19(체력/방어)",qty:1,prob:1},{name:"불의 뿔 +19(공격/방어)",qty:1,prob:1},{name:"불의 뿔 +19(공격/체력)",qty:1,prob:1},{name:"바람의 뿔 +19(체력/방어)",qty:1,prob:1},{name:"바람의 뿔 +19(공격/방어)",qty:1,prob:1},{name:"바람의 뿔 +19(공격/체력)",qty:1,prob:1},{name:"프리미엄 드래곤 뽑기권",qty:5,prob:2},{name:"프리미엄 드래곤 뽑기권",qty:1,prob:5},{name:"까치 드래곤 SS",qty:1,prob:8.8},{name:"까마귀 드래곤 SS",qty:1,prob:8.8},{name:"젬 쿠폰",qty:30,prob:5},{name:"젬 쿠폰",qty:40,prob:4},{name:"치료제",qty:50,prob:3},{name:"치료제",qty:100,prob:1},{name:"골드",qty:3000000,prob:4},{name:"골드",qty:5000000,prob:3}],
  // 10단계
  [{name:"아르하의 공격 +37",qty:1,prob:2},{name:"아르하의 방어 +37",qty:1,prob:2},{name:"아르하의 체력 +148",qty:1,prob:2},{name:"아르하의 공격 +38",qty:1,prob:1.5},{name:"아르하의 방어 +38",qty:1,prob:1.5},{name:"아르하의 체력 +152",qty:1,prob:1.5},{name:"합성석",qty:50,prob:3},{name:"최상급 강화의 정수",qty:5,prob:3},{name:"대지의 뿔 +19(방어/공격)",qty:1,prob:1.4},{name:"대지의 뿔 +19(방어/체력)",qty:1,prob:1.4},{name:"물의 뿔 +19(체력/공격)",qty:1,prob:1.4},{name:"물의 뿔 +19(체력/방어)",qty:1,prob:1.4},{name:"불의 뿔 +19(공격/방어)",qty:1,prob:1.4},{name:"불의 뿔 +19(공격/체력)",qty:1,prob:1.4},{name:"바람의 뿔 +19(체력/방어)",qty:1,prob:1.2},{name:"바람의 뿔 +19(공격/방어)",qty:1,prob:1.2},{name:"바람의 뿔 +19(공격/체력)",qty:1,prob:1.2},{name:"악몽 수호자의 보주+19(체력)",qty:1,prob:1},{name:"황혼 수호자의 보주+19(공격)",qty:1,prob:1},{name:"여명 수호자의 보주+19(방어)",qty:1,prob:1},{name:"바람의 뿔 +20(체력/방어)",qty:1,prob:0.8},{name:"바람의 뿔 +20(공격/방어)",qty:1,prob:0.8},{name:"바람의 뿔 +20(공격/체력)",qty:1,prob:0.8},{name:"악몽 수호자의 보주+20(체력)",qty:1,prob:0.6},{name:"황혼 수호자의 보주+20(공격)",qty:1,prob:0.6},{name:"여명 수호자의 보주+20(방어)",qty:1,prob:0.6},{name:"빛의 뿔 +20(크리/체력)",qty:1,prob:0.6},{name:"빛의 뿔 +20(크리/공격)",qty:1,prob:0.6},{name:"빛의 뿔 +20(크리/방어)",qty:1,prob:0.6},{name:"까치 드래곤 SSS",qty:1,prob:6},{name:"까마귀 드래곤 SSS",qty:1,prob:6},{name:"피싱테일 드래곤",qty:1,prob:6},{name:"다이아",qty:1000,prob:7},{name:"다이아",qty:2000,prob:4},{name:"다이아",qty:2500,prob:3},{name:"프리미엄 드래곤 뽑기권 10+1",qty:1,prob:6},{name:"프리미엄 드래곤 뽑기권 10+1",qty:2,prob:3},{name:"최상급 정령 뽑기권 10+1",qty:1,prob:6},{name:"최상급 정령 뽑기권 10+1",qty:2,prob:3},{name:"대장군 쿠베라",qty:1,prob:1.5},{name:"전설 장식 뽑기권",qty:1,prob:3},{name:"젬 쿠폰",qty:40,prob:2},{name:"젬 쿠폰",qty:50,prob:4},{name:"골드",qty:40000000,prob:2}]
];

const POUCH_ITEMS = [
  // 1단계
  [{name:"다이아",qty:5,prob:10},{name:"다이아",qty:10,prob:6},{name:"골드",qty:10000,prob:12},{name:"골드",qty:20000,prob:12},{name:"자몽",qty:10,prob:10},{name:"피라냐",qty:10,prob:10},{name:"닭다리",qty:10,prob:10},{name:"풀잎",qty:10,prob:10},{name:"포도",qty:10,prob:10},{name:"툴립",qty:10,prob:10}],
  // 2단계
  [{name:"치료제",qty:5,prob:10},{name:"티켓",qty:10,prob:10},{name:"잡초 심지",qty:10,prob:10},{name:"폭발 용액",qty:10,prob:10},{name:"꿈의 정수(하급)",qty:5,prob:10},{name:"꿈의 부스러기(레드)",qty:10,prob:3},{name:"꿈의 부스러기(옐로우)",qty:10,prob:3},{name:"꿈의 부스러기(블루)",qty:10,prob:3},{name:"공격력물약5",qty:5,prob:8.2},{name:"체력물약5",qty:5,prob:8.2},{name:"방어력물약5",qty:5,prob:8.2},{name:"크리물약5",qty:5,prob:8.2},{name:"회피물약5",qty:5,prob:8.2}],
  // 3단계
  [{name:"다이아",qty:15,prob:3},{name:"다이아",qty:20,prob:3},{name:"다이아",qty:25,prob:2},{name:"Lv+1",qty:10,prob:5},{name:"꿈의 정수(중급)",qty:5,prob:9},{name:"여명의 정기",qty:5,prob:9},{name:"황혼의 정기",qty:5,prob:9},{name:"악몽의 정기",qty:5,prob:9},{name:"페르시온 부스러기",qty:10,prob:9},{name:"닉네임 변경",qty:1,prob:9},{name:"골드",qty:50000,prob:11},{name:"골드",qty:70000,prob:11},{name:"골드",qty:100000,prob:11}],
  // 4단계
  [{name:"Lv-1",qty:5,prob:10},{name:"프리미엄 레벨업",qty:5,prob:10},{name:"꿈의 부화기",qty:1,prob:10},{name:"레어장식뽑기권",qty:1,prob:10},{name:"페르시온 조각",qty:5,prob:10},{name:"꿈의 보석",qty:1,prob:10},{name:"꿈의 조각(레드)",qty:1,prob:3},{name:"꿈의 조각(옐로우)",qty:1,prob:3},{name:"꿈의 조각(블루)",qty:1,prob:3},{name:"꿈의 조각(레드)",qty:3,prob:2},{name:"꿈의 조각(옐로우)",qty:3,prob:2},{name:"꿈의 조각(블루)",qty:3,prob:2},{name:"젬 쿠폰",qty:1,prob:5},{name:"이계의 수정(옐로우)",qty:5,prob:4},{name:"이계의 수정(레드)",qty:5,prob:4},{name:"이계의 수정(블루)",qty:5,prob:4},{name:"이계의 수정(블랙)",qty:5,prob:4},{name:"이계의 수정(퍼플)",qty:5,prob:4}],
  // 5단계
  [{name:"강철의 망치",qty:1,prob:5},{name:"레어-전설 뽑기권",qty:1,prob:5},{name:"디바인 스톤",qty:30,prob:10},{name:"고대 석재",qty:30,prob:10},{name:"꿈의 정수(상급)",qty:1,prob:10},{name:"초월의 보석",qty:1,prob:5},{name:"다이아",qty:30,prob:3},{name:"젬 쿠폰",qty:1,prob:5},{name:"젬 쿠폰",qty:2,prob:2},{name:"골드",qty:200000,prob:10},{name:"골드",qty:300000,prob:10},{name:"공격력물약5",qty:5,prob:5},{name:"체력물약5",qty:5,prob:5},{name:"방어력물약5",qty:5,prob:5},{name:"크리물약5",qty:5,prob:5},{name:"회피물약5",qty:5,prob:5}],
  // 6단계
  [{name:"꿈의 공격 +32",qty:1,prob:2},{name:"꿈의 방어 +32",qty:1,prob:2},{name:"꿈의 체력 +128",qty:1,prob:2},{name:"꿈의 공격 +33",qty:1,prob:1.5},{name:"꿈의 방어 +33",qty:1,prob:1.5},{name:"꿈의 체력 +132",qty:1,prob:1.5},{name:"꿈의 공격 +34",qty:1,prob:1},{name:"꿈의 방어 +34",qty:1,prob:1},{name:"꿈의 체력 +136",qty:1,prob:1},{name:"각성 Lv+1",qty:5,prob:5},{name:"스페셜 레벨업",qty:5,prob:5},{name:"마법의 망치",qty:1,prob:7},{name:"디트의 망치",qty:1,prob:6},{name:"장식 10+1뽑기권",qty:1,prob:6},{name:"꿈의 정수(최상급)",qty:1,prob:6},{name:"탐험 토벌권",qty:20,prob:6},{name:"플로레 C",qty:1,prob:3},{name:"루시오 C",qty:1,prob:3},{name:"초월의 정수(옐로)",qty:1,prob:3},{name:"초월의 정수(레드)",qty:1,prob:3},{name:"초월의 정수(블루)",qty:1,prob:3},{name:"빛의 인장",qty:5,prob:5},{name:"젬 쿠폰",qty:4,prob:4},{name:"젬 쿠폰",qty:8,prob:2},{name:"치료제",qty:10,prob:5},{name:"공격력물약6",qty:5,prob:2.9},{name:"체력물약6",qty:5,prob:2.9},{name:"방어력물약6",qty:5,prob:2.9},{name:"크리물약6",qty:5,prob:2.9},{name:"회피물약6",qty:5,prob:2.9}],
  // 7단계
  [{name:"꿈의 공격 +33",qty:1,prob:3},{name:"꿈의 방어 +33",qty:1,prob:3},{name:"꿈의 체력 +132",qty:1,prob:3},{name:"꿈의 공격 +34",qty:1,prob:2},{name:"꿈의 방어 +34",qty:1,prob:2},{name:"꿈의 체력 +136",qty:1,prob:2},{name:"꿈의 공격 +35",qty:1,prob:1},{name:"꿈의 방어 +35",qty:1,prob:1},{name:"꿈의 체력 +140",qty:1,prob:1},{name:"플로레 B",qty:1,prob:3},{name:"루시오 B",qty:1,prob:3},{name:"디트의 망치",qty:1,prob:2},{name:"다이아",qty:100,prob:2},{name:"꿈의 부화기+1",qty:1,prob:5},{name:"중급 강화의 정수",qty:1,prob:5},{name:"전설 장식 뽑기권",qty:1,prob:5},{name:"페르시온 결정",qty:1,prob:5},{name:"어둠의 뿔(회피/공격)",qty:1,prob:2},{name:"어둠의 뿔(회피/크리)",qty:1,prob:2},{name:"어둠의 뿔(회피/방어)",qty:1,prob:2},{name:"어둠의 뿔(회피/체력)",qty:1,prob:2},{name:"빛의 뿔(크리/회피)",qty:1,prob:2},{name:"빛의 뿔(크리/체력)",qty:1,prob:2},{name:"빛의 뿔(크리/공격)",qty:1,prob:2},{name:"빛의 뿔(크리/방어)",qty:1,prob:2},{name:"젬 쿠폰",qty:10,prob:4},{name:"젬 쿠폰",qty:15,prob:2},{name:"치료제",qty:10,prob:3},{name:"치료제",qty:20,prob:3},{name:"골드",qty:300000,prob:9},{name:"골드",qty:500000,prob:5},{name:"공격력물약7",qty:5,prob:2},{name:"방어력물약7",qty:5,prob:2},{name:"체력물약7",qty:5,prob:2},{name:"크리물약7",qty:5,prob:2},{name:"회피물약7",qty:5,prob:2}],
  // 8단계
  [{name:"꿈의 공격 +34",qty:1,prob:3},{name:"꿈의 방어 +34",qty:1,prob:3},{name:"꿈의 체력 +136",qty:1,prob:3},{name:"꿈의 공격 +35",qty:1,prob:2},{name:"꿈의 방어 +35",qty:1,prob:2},{name:"꿈의 체력 +140",qty:1,prob:2},{name:"꿈의 공격 +36",qty:1,prob:1},{name:"꿈의 방어 +36",qty:1,prob:1},{name:"꿈의 체력 +144",qty:1,prob:1},{name:"플로레 A",qty:1,prob:7},{name:"루시오 A",qty:1,prob:7},{name:"플로레 S",qty:1,prob:5},{name:"루시오 S",qty:1,prob:5},{name:"디트의 망치",qty:2,prob:4.5},{name:"캡슐 Lv+1",qty:25,prob:2},{name:"각성 Lv+1",qty:25,prob:2},{name:"스페셜 레벨업",qty:25,prob:2},{name:"Lv-1",qty:25,prob:2},{name:"상급 초월의 정수(옐로)",qty:1,prob:2},{name:"상급 초월의 정수(레드)",qty:1,prob:2},{name:"상급 초월의 정수(블루)",qty:1,prob:2},{name:"상급 초월의 정수(옐로)",qty:2,prob:1},{name:"상급 초월의 정수(레드)",qty:2,prob:1},{name:"상급 초월의 정수(블루)",qty:2,prob:1},{name:"악몽 수호자의 보주+16(체력)",qty:1,prob:1.5},{name:"황혼 수호자의 보주+16(공격)",qty:1,prob:1.5},{name:"여명 수호자의 보주+16(방어)",qty:1,prob:1.5},{name:"바람의 뿔 +16(체력/방어)",qty:1,prob:2},{name:"바람의 뿔 +16(공격/방어)",qty:1,prob:2},{name:"바람의 뿔 +16(공격/체력)",qty:1,prob:2},{name:"대지의 뿔 +16(방어/공격)",qty:1,prob:2},{name:"대지의 뿔 +16(방어/체력)",qty:1,prob:2},{name:"물의 뿔 +16(체력/공격)",qty:1,prob:2},{name:"물의 뿔 +16(체력/방어)",qty:1,prob:2},{name:"불의 뿔 +16(공격/방어)",qty:1,prob:2},{name:"불의 뿔 +16(공격/체력)",qty:1,prob:2},{name:"상급 강화의 정수",qty:1,prob:3},{name:"상급 강화의 정수",qty:2,prob:1},{name:"젬 쿠폰",qty:20,prob:1.5},{name:"젬 쿠폰",qty:25,prob:1},{name:"공격력물약8",qty:5,prob:1.5},{name:"방어력물약8",qty:5,prob:1.5},{name:"체력물약8",qty:5,prob:1.5},{name:"크리물약8",qty:5,prob:1.5},{name:"회피물약8",qty:5,prob:1.5}],
  // 9단계
  [{name:"꿈의 공격 +35",qty:1,prob:4},{name:"꿈의 방어 +35",qty:1,prob:4},{name:"꿈의 체력 +140",qty:1,prob:4},{name:"꿈의 공격 +36",qty:1,prob:2.5},{name:"꿈의 방어 +36",qty:1,prob:2.5},{name:"꿈의 체력 +144",qty:1,prob:2.5},{name:"아르하의 공격 +37",qty:1,prob:2},{name:"아르하의 방어 +37",qty:1,prob:2},{name:"아르하의 체력 +148",qty:1,prob:2},{name:"최상급 강화의 정수",qty:1,prob:2},{name:"악몽 수호자의 보주+17(체력)",qty:1,prob:1},{name:"황혼 수호자의 보주+17(공격)",qty:1,prob:1},{name:"여명 수호자의 보주+17(방어)",qty:1,prob:1},{name:"대지의 뿔 +17(방어/공격)",qty:1,prob:2.2},{name:"대지의 뿔 +17(방어/체력)",qty:1,prob:2.2},{name:"물의 뿔 +17(체력/공격)",qty:1,prob:2.2},{name:"물의 뿔 +17(체력/방어)",qty:1,prob:2.2},{name:"불의 뿔 +17(공격/방어)",qty:1,prob:2.2},{name:"불의 뿔 +17(공격/체력)",qty:1,prob:2.2},{name:"바람의 뿔 +17(체력/방어)",qty:1,prob:2.2},{name:"바람의 뿔 +17(공격/방어)",qty:1,prob:2.2},{name:"바람의 뿔 +17(공격/체력)",qty:1,prob:2.2},{name:"대지의 뿔 +18(방어/공격)",qty:1,prob:1.2},{name:"대지의 뿔 +18(방어/체력)",qty:1,prob:1.2},{name:"물의 뿔 +18(체력/공격)",qty:1,prob:1.2},{name:"물의 뿔 +18(체력/방어)",qty:1,prob:1.2},{name:"불의 뿔 +18(공격/방어)",qty:1,prob:1.2},{name:"불의 뿔 +18(공격/체력)",qty:1,prob:1.2},{name:"바람의 뿔 +18(체력/방어)",qty:1,prob:1.2},{name:"바람의 뿔 +18(공격/방어)",qty:1,prob:1.2},{name:"바람의 뿔 +18(공격/체력)",qty:1,prob:1.2},{name:"프리미엄 드래곤 뽑기권",qty:5,prob:4.9},{name:"플로레 SS",qty:1,prob:8},{name:"루시오 SS",qty:1,prob:8},{name:"젬 쿠폰",qty:30,prob:4},{name:"젬 쿠폰",qty:40,prob:2.5},{name:"골드",qty:20000000,prob:4},{name:"공격력물약8",qty:10,prob:1.5},{name:"방어력물약8",qty:10,prob:1.5},{name:"체력물약8",qty:10,prob:1.5},{name:"크리물약8",qty:10,prob:1.5},{name:"회피물약8",qty:10,prob:1.5}],
  // 10단계
  [{name:"아르하의 공격 +37",qty:1,prob:2.5},{name:"아르하의 방어 +37",qty:1,prob:2.5},{name:"아르하의 체력 +148",qty:1,prob:2.5},{name:"최상급 강화의 정수",qty:3,prob:3.2},{name:"대지의 뿔 +18(방어/공격)",qty:1,prob:1.6},{name:"대지의 뿔 +18(방어/체력)",qty:1,prob:1.6},{name:"물의 뿔 +18(체력/공격)",qty:1,prob:1.6},{name:"물의 뿔 +18(체력/방어)",qty:1,prob:1.6},{name:"불의 뿔 +18(공격/방어)",qty:1,prob:1.6},{name:"불의 뿔 +18(공격/체력)",qty:1,prob:1.6},{name:"빛의 뿔 +18(크리/체력)",qty:1,prob:1.4},{name:"빛의 뿔 +18(크리/공격)",qty:1,prob:1.4},{name:"빛의 뿔 +18(크리/방어)",qty:1,prob:1.4},{name:"악몽 수호자의 보주+18(체력)",qty:1,prob:1.2},{name:"황혼 수호자의 보주+18(공격)",qty:1,prob:1.2},{name:"여명 수호자의 보주+18(방어)",qty:1,prob:1.2},{name:"바람의 뿔 +18(체력/방어)",qty:1,prob:1.6},{name:"바람의 뿔 +18(공격/방어)",qty:1,prob:1.6},{name:"바람의 뿔 +18(공격/체력)",qty:1,prob:1.6},{name:"대지의 뿔 +19(방어/공격)",qty:1,prob:1},{name:"대지의 뿔 +19(방어/체력)",qty:1,prob:1},{name:"물의 뿔 +19(체력/공격)",qty:1,prob:1},{name:"물의 뿔 +19(체력/방어)",qty:1,prob:1},{name:"불의 뿔 +19(공격/방어)",qty:1,prob:1},{name:"불의 뿔 +19(공격/체력)",qty:1,prob:1},{name:"악몽 수호자의 보주+19(체력)",qty:1,prob:0.8},{name:"황혼 수호자의 보주+19(공격)",qty:1,prob:0.8},{name:"여명 수호자의 보주+19(방어)",qty:1,prob:0.8},{name:"바람의 뿔 +19(체력/방어)",qty:1,prob:1},{name:"바람의 뿔 +19(공격/방어)",qty:1,prob:1},{name:"바람의 뿔 +19(공격/체력)",qty:1,prob:1},{name:"플로레 SSS",qty:1,prob:6},{name:"루시오 SSS",qty:1,prob:6},{name:"논",qty:1,prob:6},{name:"다이아",qty:1000,prob:4},{name:"다이아",qty:2000,prob:3},{name:"프리미엄 드래곤 뽑기권 10+1",qty:1,prob:2.5},{name:"최상급 정령 뽑기권 10+1",qty:1,prob:6},{name:"최상급 정령 뽑기권 10+1",qty:2,prob:3},{name:"5성 정령 뽑기권",qty:1,prob:1.2},{name:"더블 맥스 Lv+1",qty:3,prob:3},{name:"더블 맥스 Lv+1",qty:5,prob:2},{name:"젬 쿠폰",qty:50,prob:3},{name:"젬 쿠폰",qty:40,prob:1.5},{name:"합성석",qty:50,prob:5},{name:"심해왕 브리트라(장식)",qty:1,prob:1.5},{name:"골드",qty:40000000,prob:2}]
];

let lkType='fortune', lkLevel=0, lkTries=0, lkAccItems=[], lkStopped=false, lk10Only=false;

function setLkMode(mode){
  lk10Only = mode==='10only';
  document.getElementById('lk-btn-all').classList.toggle('active', !lk10Only);
  document.getElementById('lk-btn-10only').classList.toggle('active', lk10Only);
  lkReset();
}

function setLuckType(t){
  lkType=t;
  document.getElementById('lk-btn-fortune').classList.toggle('active',t==='fortune');
  document.getElementById('lk-btn-pouch').classList.toggle('active',t==='pouch');
  lkReset();
}

function lkGetItems(){ return lkType==='fortune'?FORTUNE_ITEMS:POUCH_ITEMS; }

function lkRollItem(level){
  const pool=lkGetItems()[level];
  const total=pool.reduce((s,i)=>s+i.prob,0);
  let r=Math.random()*total,cum=0;
  for(let i of pool){cum+=i.prob;if(r<=cum)return i;}
  return pool[pool.length-1];
}

function lkTry(){
  if(lkStopped) return;

  // 10단계만 모드: 단타로 10단계 아이템 1개만 뽑기
  if(lk10Only){
    lkTries++;
    const item=lkRollItem(9);
    lkRenderNotice(true, item, 10);
    lkAccItems=[{...item, level:10}];
    lkUpdateUI();
    return;
  }

  if(lkLevel>=10) return;
  lkTries++;
  const probs = lkType==='fortune' ? LK_PROBS_FORTUNE : LK_PROBS_POUCH;
  const prob=probs[lkLevel];
  const success=Math.random()*100<prob;
  if(success){
    const item=lkRollItem(lkLevel);
    lkAccItems.push({...item, level:lkLevel+1});
    lkLevel++;
    lkStopped=false;
    lkRenderNotice(true, item, lkLevel);
  } else {
    if(lkLevel>=7){
      lkRenderNotice(false, null, lkLevel, true);
      lkAccItems=[];
      lkLevel=0;
      lkStopped=false;
    } else {
      lkRenderNotice(false, null, lkLevel, false);
      lkStopped=true;
    }
  }
  lkUpdateUI();
}

function lkCollect(){
  if(lkAccItems.length===0) return;
  const notice=document.getElementById('lk-notice');
  notice.style.cssText='display:block;background:#e8f0ff;border:1px solid #4488ff;border-radius:10px;padding:0.75rem 1rem;margin-bottom:1rem;';
  document.getElementById('lk-notice-title').style.color='#0044aa';
  document.getElementById('lk-notice-title').textContent='✅ 아이템 수령 완료!';
  document.getElementById('lk-notice-body').textContent=`Lv.${lkLevel} 달성! 총 ${lkAccItems.length}개 아이템을 수령했습니다.`;
  lkAccItems=[]; lkLevel=0; lkStopped=false;
  lkUpdateUI();
}

function lkRenderNotice(success, item, level, destroyed){
  const notice=document.getElementById('lk-notice');
  const title=document.getElementById('lk-notice-title');
  const body=document.getElementById('lk-notice-body');
  if(success){
    notice.style.cssText='display:block;background:#e8ffe8;border:1px solid #44cc44;border-radius:10px;padding:0.75rem 1rem;margin-bottom:1rem;';
    title.style.color='#006600'; title.textContent='✅ 성공!';
    body.textContent=`Lv.${level-1} → Lv.${level} 성공! 획득: ${item.name} ${item.qty}개`;
  } else if(destroyed){
    notice.style.cssText='display:block;background:#ffe8e8;border:1px solid #ff4444;border-radius:10px;padding:0.75rem 1rem;margin-bottom:1rem;';
    title.style.color='#cc0000'; title.textContent='💥 실패! 아이템 소멸';
    body.textContent=`Lv.${level+1} 도전 실패! 누적 아이템이 모두 소멸되었습니다.`;
  } else {
    notice.style.cssText='display:block;background:#fff0e8;border:1px solid #ff8844;border-radius:10px;padding:0.75rem 1rem;margin-bottom:1rem;';
    title.style.color='#884400'; title.textContent='❌ 실패 — 진행 중단';
    body.textContent=`Lv.${level+1} 도전 실패! 수령하기로 아이템을 가져가세요.`;
  }
}

function lkUpdateUI(){
  document.getElementById('lk-level').textContent='Lv.'+lkLevel;
  document.getElementById('lk-tries').textContent=lkTries+'회';
  const probs = lkType==='fortune' ? LK_PROBS_FORTUNE : LK_PROBS_POUCH;
  const nextProb = lkLevel<10 ? probs[lkLevel] : null;
  document.getElementById('lk-prob-info').textContent = lkLevel>=10 ? '최대 단계 달성!' : (lkStopped ? '진행이 중단됐습니다. 수령하기를 눌러주세요.' : `다음 단계 성공 확률: ${nextProb}%`);
  const el=document.getElementById('lk-items');
  if(lkAccItems.length===0){
    el.innerHTML='<span style="font-size:13px;color:#bbb;margin:auto;">아직 아이템이 없어요</span>';
  } else {
    const colors=['#e8f0ff','#e8ffe8','#fff8e0','#ffe8f0','#f0e8ff','#e8ffff','#fff0e8','#e8e8ff','#f0ffe8','#ffe8e8'];
    const textColors=['#1a3a8a','#006600','#8a6a00','#880044','#440088','#006688','#884400','#222288','#336600','#880000'];
    el.innerHTML=lkAccItems.map((i,idx)=>{
      const bg=colors[idx%colors.length], tc=textColors[idx%textColors.length];
      return `<div style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;border-radius:8px;background:${bg};margin-bottom:4px;">
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="font-size:11px;font-weight:700;padding:2px 6px;border-radius:5px;background:rgba(0,0,0,0.08);color:${tc};">Lv.${i.level}</span>
          <span style="font-size:13px;font-weight:600;color:${tc};">${i.name}</span>
        </div>
        <span style="font-size:12px;font-weight:600;color:${tc};">${i.qty}개</span>
      </div>`;
    }).join('');
    el.scrollTop=el.scrollHeight;
  }
}

function lkReset(){
  lkLevel=0; lkTries=0; lkAccItems=[]; lkStopped=false;
  document.getElementById('lk-notice').style.display='none';
  lkUpdateUI();
}
