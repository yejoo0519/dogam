/* 일본어판(/ja/) — 화면에 보이는 한국어 문구만 일본어로 바꾼다.
   계산·저장 값(옵션 value, 저장 키)은 그대로라 한국어판과 같은 데이터·계산을 쓴다.
   드래곤·아이템·장신구 이름은 한국어 그대로 둔다 (번역 대상에서 보호). */
(function(w,d){
 'use strict';if(!/\/ja\//.test(location.pathname))return;
 const exact=Object.assign({},w.JA_MESSAGES||{});
 let pairs=[];
 function refreshPairs(){pairs=Object.entries(exact).filter(([k])=>/[가-힣]/.test(k)&&k.length>1).sort((a,b)=>b[0].length-a[0].length);}
 refreshPairs();
 // 메인 카드 아이콘의 두 글자 줄임말 — 다른 글 안에서는 바꾸지 않도록 exact에만 넣는다
 Object.assign(exact,{'트스':'SSS','패키':'パケ','아템':'アイ','레보':'報酬','made by 닉스':'made by 닉스','설명서':'ガイド','젬 1':'ジェム1','젬 2':'ジェム2','젬 3':'ジェム3','젬 4':'ジェム4','젬 5':'ジェム5'});
 // 이름 보호: 드래곤·아이템·장신구 이름은 번역하지 않는다
 let nameRe=null;
 function buildNames(){
   const names=new Set();
   try{for(const r of w.DV1_DRAGONS?.records||[])if(r?.name?.ko&&r.name.ko.length>1)names.add(r.name.ko);}catch(e){}
   try{const items=w.DV1_ITEMS;const arr=Array.isArray(items)?items:(items&&typeof items==='object'?Object.values(items):[]);for(const it of arr){const n=it&&(it.name||it.n||it.ko);if(typeof n==='string'&&n.length>1)names.add(n);}}catch(e){}
   try{if(typeof ACC_DB!=='undefined')for(const a of ACC_DB)if(a?.n)names.add(a.n);}catch(e){}
   try{const C=w.CHAM_DATA;if(C){for(const k of ['ACC','POTION','GRADE'])for(const a of C[k]||[])if(a?.ko)names.add(a.ko);for(const arr of Object.values(C.GANG||{}))for(const a of arr||[])if(a?.ko)names.add(a.ko);}}catch(e){}
   try{for(const n of Object.keys(w.DV1_ITEM_NAMES_EN||{}))names.add(n);}catch(e){}
   const list=[...names].filter(n=>/[가-힣]/.test(n)&&!exact[n]).sort((a,b)=>b.length-a.length).map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
   nameRe=list.length?new RegExp(list.join('|'),'g'):null;
 }
 const SINGLE={'체':'HP','공':'攻','방':'防','땅':'地','물':'水','불':'火','빛':'光','달':'月','별':'星'};
 function tr(text,seg){
   if(!/[가-힣]/.test(text))return text;
   const trimmed=text.trim();
   if(exact[trimmed])return text.replace(trimmed,exact[trimmed]);
   // 이름 보호
   const kept=[];
   let out=nameRe?text.replace(nameRe,m=>{kept.push(m);return '\u0000'+(kept.length-1)+'\u0000';}):text;
   if(kept.length&&out.trim()==='\u0000'+(kept.length-1)+'\u0000')return text;
   const t2=out.trim();
   if(exact[t2])out=out.replace(t2,exact[t2]);
   else{
     for(const [ko,ja]of pairs){if(out.indexOf(ko)>=0)out=out.split(ko).join(ja);}
   }
   out=out.replace(/(\d+)옵(?![가-힣])/g,'オプ$1').replace(/(\d+)단계/g,'Lv.$1').replace(/(\d+)개 후보 비교/g,'$1件の候補を比較').replace(/(\d+)개 세팅 비교/g,'$1件のセッティングを比較')
     .replace(/(\d+)개 메뉴/g,'$1メニュー').replace(/(\d+)마리/g,'$1体').replace(/(\d+)종/g,'$1種').replace(/(\d+)버프/g,'$1バフ').replace(/(\d[\d,]*(?:\.\d+)?)원/g,'$1ウォン')
     .replace(/([\d,]+)회에 1번/g,'$1回に1回').replace(/(\d+)성(?![가-힣])/g,'$1★').replace(/(\d+)번째/g,'$1番目').replace(/(\d+)번(?![가-힣])/g,'$1番').replace(/(\d+)팀/g,'チーム$1')
     .replace(/(\d+)젬/g,'$1ジェム').replace(/([\d,]+)회(?![가-힣])/g,'$1回').replace(/(\d[\d,.]*)억/g,'$1億').replace(/(\d[\d,.]*)만(?![가-힣])/g,'$1万');
   out=out.replace(/ 패키지(?= ↗|$)/g,' パッケージ').replace(/ 1개 시세\(원\)$/,' 1個の相場（ウォン）').replace(/ 속성$/,' 属性');
   out=out.replace(/(^|[^가-힣])(땅|물|불|빛|달|별)(?![가-힣])/g,(_,a,k)=>a+SINGLE[k]);
   out=out.replace(/([체공방])(?=\s*[+×\d/·,]|$)/g,s=>SINGLE[s]).replace(/(^|[+/(·,\s])([체공방])(?=[+/)·,\s])/g,(_,a,s)=>a+SINGLE[s]);
   out=out.replace(/(\d+)개/g,'$1個');
   // 패키지 이름(드래곤 · 상품명)은 한국어 그대로 두는 이름이라 남아 있어도 된다
   if(/[가-힣]/.test(out.replace(/[가-힣A-Za-z0-9 +.()]+(?= パッケージ| 1個の相場)/g,''))){
     // ' — ' · ' · ' 로 나뉜 글은 조각마다 따로 번역 (이름 조각은 한국어 그대로, 나머지만 번역)
     if(!seg&&/ — | · /.test(text)){const parts=text.split(/( — | · )/);if(parts.length>1)return parts.map((x,i)=>i%2?x:tr(x,true)).join('');}
     return text;   // 번역이 덜 된 문장은 섞지 않고 원문 그대로 둔다
   }
   if(kept.length)out=out.replace(/\u0000(\d+)\u0000/g,(_,i)=>kept[+i]);
   return out;
 }
 // 메인 메뉴 카드 아이콘(두 글자 줄임말) 전용 — 칸이 좁아 짧게
 const ICON={'계정':'アカ','고점':'最高','길드':'ギル','도감':'図鑑','레보':'報酬','루키':'ルキ','보스':'ボス','뽑기':'抽選','상자':'箱','스펙':'スペ','아템':'アイ','알하':'アル','오라':'降臨','욜문':'ヨル','이벤트':'イベ','정령':'精霊','정수':'精数','조합':'編成','챔대':'チャ','초등':'初等','초안':'草案','콜로':'コロ','트스':'SSS','팁게':'Tips','패키':'パケ','회원':'会員','효율':'効率'};
 function node(n){
   if(n.nodeType===3){
     if(n.parentElement?.closest('script,style,textarea,[contenteditable],[data-no-ja]'))return;
     const ic=n.parentElement?.classList.contains('icon-tile')&&ICON[n.nodeValue.trim()];
     const value=ic||tr(n.nodeValue);
     if(value!==n.nodeValue){const p=n.parentElement;if(p?.tagName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',n.nodeValue.trim());n.nodeValue=value;}
     return;
   }
   if(n.nodeType!==1)return;if(['SCRIPT','STYLE','TEXTAREA'].includes(n.tagName)||n.isContentEditable)return;
   for(const key of ['title','placeholder','aria-label','alt','data-empty'])if(n.hasAttribute(key)){const v=n.getAttribute(key),t=tr(v);if(t!==v)n.setAttribute(key,t);}
   for(const c of Array.from(n.childNodes))node(c);
 }
 let observer;function flush(){node(d.documentElement);}
 function start(){
   buildNames();flush();
   observer=new MutationObserver(records=>{for(const r of records){if(r.type==='childList')r.addedNodes.forEach(node);else node(r.target);}});
   observer.observe(d.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','placeholder','aria-label','alt','data-empty']});
 }
 for(const method of ['alert','confirm','prompt']){const original=w[method].bind(w);w[method]=(message,...args)=>original(tr(String(message)),...args);}
 if(d.title)d.title=tr(d.title);
 w.JaLocale={text:tr,flush};
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
})(window,document);
