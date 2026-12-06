/* lucky-box-data.js — 행운의 상자 확률표·뽑기 (기존 Luckbox 이식, 인게임 확률 정보 26.12 기준으로 최신화) */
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

