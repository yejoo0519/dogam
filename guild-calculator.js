
if (!globalThis.DV1_DRAGON_VIEWS) throw new Error("드래곤 데이터 로드 실패: 초기화 중단");

// ================================================================
// 게임 데이터
// ================================================================


const TEM_BASE='https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/tem';
const ACC_IMG_MAP={
  '21':{'악보':1492,'황보':1493,'여보':1494},
  '20':{'빛뿔':12,'바뿔':13,'악보':20,'황보':21,'여보':22,'대뿔':1433,'물뿔':1435,'불뿔':1437},
  '19':{'악보':1273,'황보':1274,'여보':1275,'바뿔':1276,'대뿔':1306,'물뿔':1308,'불뿔':1310},
  '18':{'빛뿔':1209,'악보':1205,'황보':1206,'여보':1207,'바뿔':1202,'대뿔':1247,'물뿔':1249,'불뿔':1251},
  '17':{'악보':1102,'황보':1103,'여보':1104,'바뿔':1105,'대뿔':1130,'물뿔':1132,'불뿔':1134},
  '16':{'악보':1046,'황보':1047,'여보':1048,'바뿔':1049,'대뿔':1130,'물뿔':1132,'불뿔':1134},
};
const accImg=(lv,name)=>{const n=ACC_IMG_MAP[String(lv)]?.[name];return n?`${TEM_BASE}/${n}.png`:'';};
const DRAGON_IMG_NUM=DV1_DRAGON_VIEWS.imageNumbers();const DRAGON_IMG_BASE="https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main";
function getDragonImgUrl(name){
  let n=DRAGON_IMG_NUM[name];
  if(!n){const s=name.replace(/ 드래곤$/,'').replace(/드래곤$/,'').trim();n=DRAGON_IMG_NUM[s];}
  if(!n)return null;
  return DRAGON_IMG_BASE+"/dragon/"+n+"/profile/8.png";
}
const GUILD_MODE=location.pathname.endsWith('/noob.html')?'noob':'pvp';
// 콜로세움 계산기(colo.html): 길드전(오리지널) 저장 데이터를 읽기만 하고, 주간 버프·디버프 없이 계산한다
const COLO=!!globalThis.DV1_COLO;
const DRAGON_ALLOWED=DV1_DRAGON_VIEWS.allowed(GUILD_MODE);
function isAllowedDragon(cat,name){
  const strip=n=>String(n||'').replace(/\s*드래곤$/,'').trim();
  const nameS=strip(name);
  return (DRAGON_ALLOWED[cat]||[]).some(function(n){return n===name||strip(n)===nameS;});
}
function filterDragonDrop(cat,ci,q){
  const drop=document.getElementById("dragon-drop-"+cat+"-"+ci);
  if(!drop)return;
  const input=drop.previousElementSibling;
  if(input){
    const r=input.getBoundingClientRect();
    drop.style.top=(r.bottom+2)+"px";
    drop.style.left=r.left+"px";
    drop.style.width=r.width+"px";
  }
  const kw=(q||"").trim();
  const attrList=DRAGON_ALLOWED[cat]||[];
  const kwMatch=kw?findDragonMatch(kw):null;
  const filtered=kw?attrList.filter(function(n){
    if(n.includes(kw))return true;
    if(kwMatch){
      const stripped=n.replace(/\s*드래곤$/,'').trim();
      if(normDragonName(stripped)===normDragonName(kwMatch.name))return true;
    }
    return false;
  }):attrList;
  if(!filtered.length){drop.innerHTML="";drop.classList.remove("open");return;}
  drop.innerHTML=filtered.slice(0,30).map(function(n){
    return "<div class=\"acc-drop-item\" onmousedown=\"selectDragonName('"+cat+"',"+ci+",'"+n.replace(/'/g,"\\'")+"\')\">"
      +"<span>"+n+"</span></div>";
  }).join("");
  drop.classList.add("open");
}
function selectDragonName(cat,ci,name){
  normalizeDragonCards();
  const card=S.dragonCards[cat][ci];
  card.name=name;
  const match=findDragonMatch(name);
  if(match){card.dtype=match.type;}
  syncDragonDupeGroupByName(card.name);
  warnUncheckedDragonDuplicate();
  renderDragonInfo();
  qSave();
}
let _gpCat=null,_gpCi=null;

function switchDragonView(mode){
  const formEl=document.getElementById('dragon-form-view');
  const galleryEl=document.getElementById('dragon-gallery');
  const btnForm=document.getElementById('btn-dragon-form');
  const btnGallery=document.getElementById('btn-dragon-gallery');
  if(mode==='gallery'){
    formEl.classList.add('hidden');
    galleryEl.classList.add('active');
    btnForm.classList.remove('active');
    btnGallery.classList.add('active');
    renderDragonGallery();
  } else {
    formEl.classList.remove('hidden');
    galleryEl.classList.remove('active');
    btnForm.classList.add('active');
    btnGallery.classList.remove('active');
  }
}

function renderDragonGallery(){
  normalizeDragonCards();
  const el=document.getElementById('dragon-gallery');
  if(!el)return;
  const attrIcon={'땅':'https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/11.png','물':'https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/12.png','불':'https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/13.png','바람':'https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/14.png','빛':'https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/84.png','어둠':'https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/87.png','여명':'https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/486.png','황혼':'https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/487.png','악몽':'https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/488.png'};
  let html2='';
  DRAGON_CATS.forEach(function(cat){
    const cards=S.dragonCards[cat]||[];
    const named=cards.filter(function(c){return c.name;});
    if(!named.length)return;
    const iconHtml=named.map(function(c,i){
      const ci=cards.indexOf(c);
      const url=getDragonImgUrl(c.name);
      const imgTag=url?('<img src="'+url+'" onerror="this.style.visibility=\'hidden\'" style="width:44px;height:44px;object-fit:contain;border-radius:6px;">'):('<div style="width:44px;height:44px;background:var(--sf);border-radius:6px;"></div>');
      const safecat=cat.replace(/'/g,"\\'");
      return '<div class="gallery-card" onclick="openGalleryPanel(\''+safecat+'\','+ci+')" title="'+c.name+'">'
        +imgTag
        +'<span class="gc-name">'+c.name+'</span>'
        +'</div>';
    }).join('');
    html2+='<div class="gallery-section">'
      +'<div class="gallery-section-title"><img src="'+attrIcon[cat]+'" style="width:18px;height:18px;object-fit:contain;">'+cat+' ('+named.length+'마리)</div>'
      +'<div class="gallery-grid">'+iconHtml+'</div>'
      +'</div>';
  });
  el.innerHTML=html2||'<div style="color:var(--dim);text-align:center;padding:40px;font-size:13px;">입력된 용이 없습니다</div>';
}

function openGalleryPanel(cat,ci){
  normalizeDragonCards();
  const card=S.dragonCards[cat][ci];
  if(!card)return;
  _gpCat=cat;_gpCi=ci;
  const url=getDragonImgUrl(card.name);
  const imgEl=document.getElementById('gp-img');
  if(url){imgEl.src=url;imgEl.style.display='';}
  else imgEl.style.display='none';
  document.getElementById('gp-name').textContent=dragonDispName(card)||'(이름 없음)';
  document.getElementById('gp-type').textContent=(card.dtype||'')+(card.dtype&&card.growth?' · ':'')+((card.growth||''));
  const gradeLabel=card.growth==='진각'?'진각':card.grade||'-';
  document.getElementById('gp-rows').innerHTML=
    '<div class="gp-row"><div class="gp-label">속성</div><div class="gp-val">'+cat+'</div></div>'
    +'<div class="gp-row"><div class="gp-label">타입</div><div class="gp-val">'+(card.dtype||'-')+'</div></div>'
    +'<div class="gp-row"><div class="gp-label">강림 단계</div><div class="gp-val">'+(card.growth||'-')+'</div></div>'
    +'<div class="gp-row"><div class="gp-label">등급</div><div class="gp-val">'+gradeLabel+'</div></div>';
  const opts=card.opts||[];
  const bonusLabel={'hp':'체력 (+40)','atk':'공격 (+10)','def':'방어 (+10)'};
  const bonusRow=card.bonus?'<div class="gp-opt-row"><span class="gp-opt-label">부가옵</span><span class="gp-opt-val">'+bonusLabel[card.bonus]+'</span></div>':'';
  document.getElementById('gp-opts').innerHTML=opts.map(function(o,i){
    if(!o.stat||o.stat==='없음')return '';
    const v=fmtDragonSpVal(i+1,o.stat,o.type);
    return '<div class="gp-opt-row"><span class="gp-opt-label">'+(i+1)+'옵 '+o.stat+'</span><span class="gp-opt-val">'+v+'</span></div>';
  }).join('')+bonusRow;
  document.getElementById('gp-overlay').classList.add('open');
  document.getElementById('gallery-panel').classList.add('open');
}

function closeGalleryPanel(){
  document.getElementById('gp-overlay').classList.remove('open');
  document.getElementById('gallery-panel').classList.remove('open');
  _gpCat=null;_gpCi=null;
}

function goEditDragon(){
  if(!_gpCat||_gpCi===null)return;
  closeGalleryPanel();
  switchDragonView('form');
  // 해당 속성 details 열기
  const details=document.querySelector('[data-dragon-list="'+_gpCat+'"]');
  if(details){
    const det=details.closest('details');
    if(det)det.open=true;
  }
  // 해당 카드로 스크롤
  setTimeout(function(){
    const cards=document.querySelectorAll('[data-dragon-list="'+_gpCat+'"] .dragon-card');
    if(cards[_gpCi]){
      cards[_gpCi].scrollIntoView({behavior:'smooth',block:'center'});
      cards[_gpCi].style.outline='2px solid var(--gold)';
      setTimeout(function(){cards[_gpCi].style.outline='';},1500);
    }
  },100);
}



const IMG_빛뿔18=accImg(18,'빛뿔');
const IMG_빛뿔20=accImg(20,'빛뿔');
const IMG_악보16=accImg(16,'악보');
const IMG_황보16=accImg(16,'황보');
const IMG_여보16=accImg(16,'여보');
const IMG_물16=accImg(16,'물뿔');
const IMG_불16=accImg(16,'불뿔');
const IMG_땅16=accImg(16,'대뿔');
const IMG_바람16=accImg(16,'바뿔');
const IMG_악보17=accImg(17,'악보');
const IMG_황보17=accImg(17,'황보');
const IMG_여보17=accImg(17,'여보');
const IMG_물17=accImg(17,'물뿔');
const IMG_불17=accImg(17,'불뿔');
const IMG_땅17=accImg(17,'대뿔');
const IMG_바람17=accImg(17,'바뿔');
const IMG_악보18=accImg(18,'악보');
const IMG_황보18=accImg(18,'황보');
const IMG_여보18=accImg(18,'여보');
const IMG_물18=accImg(18,'물뿔');
const IMG_불18=accImg(18,'불뿔');
const IMG_땅18=accImg(18,'대뿔');
const IMG_바람18=accImg(18,'바뿔');
const IMG_악보19=accImg(19,'악보');
const IMG_황보19=accImg(19,'황보');
const IMG_여보19=accImg(19,'여보');
const IMG_물19=accImg(19,'물뿔');
const IMG_불19=accImg(19,'불뿔');
const IMG_땅19=accImg(19,'대뿔');
const IMG_바람19=accImg(19,'바뿔');
const IMG_악보20=accImg(20,'악보');
const IMG_황보20=accImg(20,'황보');
const IMG_여보20=accImg(20,'여보');
const IMG_악보21=accImg(21,'악보');
const IMG_황보21=accImg(21,'황보');
const IMG_여보21=accImg(21,'여보');
const IMG_물20=accImg(20,'물뿔');
const IMG_불20=accImg(20,'불뿔');
const IMG_땅20=accImg(20,'대뿔');
const IMG_바뿔20=accImg(20,'바뿔');
const IMG_PEND={
  태양:`${TEM_BASE}/1337.png`,
  달:`${TEM_BASE}/1336.png`,
  별:`${TEM_BASE}/1335.png`
};

const ACC_DB=[

  {n:'빛뿔 (크/체) 18',hp:0.08, atk:0,    def:0   , img:IMG_빛뿔18},
  {n:'빛뿔 (크/공) 18',hp:0,    atk:0.08, def:0   , img:IMG_빛뿔18},
  {n:'빛뿔 (크/방) 18',hp:0,    atk:0,    def:0.08, img:IMG_빛뿔18},

  {n:'빛뿔 (크/체) 20',hp:0.1, atk:0,    def:0   , img:IMG_빛뿔20},
  {n:'빛뿔 (크/공) 20',hp:0,    atk:0.1, def:0   , img:IMG_빛뿔20},
  {n:'빛뿔 (크/방) 20',hp:0,    atk:0,    def:0.1, img:IMG_빛뿔20},
  {n:'아르하의 깃털 (회피) 14',hp:0,atk:0,def:0,img:TEM_BASE+'/645.png'},
  {n:'아르하의 깃털 (회피) 13',hp:0,atk:0,def:0,img:TEM_BASE+'/645.png'},

  {n:'악몽 수호자의 보주 (악보) 16',hp:0.16, atk:0,    def:0   , img:IMG_악보16},
  {n:'황혼 수호자의 보주 (황보) 16',hp:0,    atk:0.16, def:0   , img:IMG_황보16},
  {n:'여명 수호자의 보주 (여보) 16',hp:0,    atk:0,    def:0.16, img:IMG_여보16},
  {n:'물뿔 (체/공) 16',hp:0.1,  atk:0.06, def:0   , img:IMG_물16},
  {n:'물뿔 (체/방) 16',hp:0.1,  atk:0,    def:0.06, img:IMG_물16},
  {n:'불뿔 (공/체) 16',hp:0.06, atk:0.1,  def:0   , img:IMG_불16},
  {n:'불뿔 (공/방) 16',hp:0,    atk:0.1,  def:0.06, img:IMG_불16},
  {n:'대뿔 (방/체) 16',hp:0.06, atk:0,    def:0.1 , img:IMG_땅16},
  {n:'대뿔 (방/공) 16',hp:0,    atk:0.06, def:0.1 , img:IMG_땅16},
  {n:'바뿔 (체/방) 16',hp:0.08, atk:0,    def:0.08, img:IMG_바람16},
  {n:'바뿔 (공/체) 16',hp:0.08, atk:0.08, def:0   , img:IMG_바람16},
  {n:'바뿔 (공/방) 16',hp:0,    atk:0.08, def:0.08, img:IMG_바람16},

  {n:'악몽 수호자의 보주 (악보) 17',hp:0.17, atk:0,    def:0   , img:IMG_악보17},
  {n:'황혼 수호자의 보주 (황보) 17',hp:0,    atk:0.17, def:0   , img:IMG_황보17},
  {n:'여명 수호자의 보주 (여보) 17',hp:0,    atk:0,    def:0.17, img:IMG_여보17},
  {n:'물뿔 (체/공) 17',hp:0.11, atk:0.06, def:0   , img:IMG_물17},
  {n:'물뿔 (체/방) 17',hp:0.11, atk:0,    def:0.06, img:IMG_물17},
  {n:'불뿔 (공/체) 17',hp:0.06, atk:0.11, def:0   , img:IMG_불17},
  {n:'불뿔 (공/방) 17',hp:0,    atk:0.11, def:0.06, img:IMG_불17},
  {n:'대뿔 (방/체) 17',hp:0.06, atk:0,    def:0.11, img:IMG_땅17},
  {n:'대뿔 (방/공) 17',hp:0,    atk:0.06, def:0.11, img:IMG_땅17},
  {n:'바뿔 (체/방) 17',hp:0.09, atk:0,    def:0.08, img:IMG_바람17},
  {n:'바뿔 (공/체) 17',hp:0.08, atk:0.09, def:0   , img:IMG_바람17},
  {n:'바뿔 (공/방) 17',hp:0,    atk:0.09, def:0.08, img:IMG_바람17},

  {n:'악몽 수호자의 보주 (악보) 18',hp:0.18, atk:0,    def:0   , img:IMG_악보18},
  {n:'황혼 수호자의 보주 (황보) 18',hp:0,    atk:0.18, def:0   , img:IMG_황보18},
  {n:'여명 수호자의 보주 (여보) 18',hp:0,    atk:0,    def:0.18, img:IMG_여보18},
  {n:'물뿔 (체/공) 18',hp:0.12, atk:0.06, def:0   , img:IMG_물18},
  {n:'물뿔 (체/방) 18',hp:0.12, atk:0,    def:0.06, img:IMG_물18},
  {n:'불뿔 (공/체) 18',hp:0.06, atk:0.12, def:0   , img:IMG_불18},
  {n:'불뿔 (공/방) 18',hp:0,    atk:0.12, def:0.06, img:IMG_불18},
  {n:'대뿔 (방/체) 18',hp:0.06, atk:0,    def:0.12, img:IMG_땅18},
  {n:'대뿔 (방/공) 18',hp:0,    atk:0.06, def:0.12, img:IMG_땅18},
  {n:'바뿔 (체/방) 18',hp:0.09, atk:0,    def:0.09, img:IMG_바람18},
  {n:'바뿔 (공/체) 18',hp:0.09, atk:0.09, def:0   , img:IMG_바람18},
  {n:'바뿔 (공/방) 18',hp:0,    atk:0.09, def:0.09, img:IMG_바람18},

  {n:'악몽 수호자의 보주 (악보) 19',hp:0.19, atk:0,    def:0   , img:IMG_악보19},
  {n:'황혼 수호자의 보주 (황보) 19',hp:0,    atk:0.19, def:0   , img:IMG_황보19},
  {n:'여명 수호자의 보주 (여보) 19',hp:0,    atk:0,    def:0.19, img:IMG_여보19},
  {n:'물뿔 (체/공) 19',hp:0.13, atk:0.06, def:0   , img:IMG_물19},
  {n:'물뿔 (체/방) 19',hp:0.13, atk:0,    def:0.06, img:IMG_물19},
  {n:'불뿔 (공/체) 19',hp:0.06, atk:0.13, def:0   , img:IMG_불19},
  {n:'불뿔 (공/방) 19',hp:0,    atk:0.13, def:0.06, img:IMG_불19},
  {n:'대뿔 (방/체) 19',hp:0.06, atk:0,    def:0.13, img:IMG_땅19},
  {n:'대뿔 (방/공) 19',hp:0,    atk:0.06, def:0.13, img:IMG_땅19},
  {n:'바뿔 (체/방) 19',hp:0.1,  atk:0,    def:0.09, img:IMG_바람19},
  {n:'바뿔 (공/체) 19',hp:0.09, atk:0.1,  def:0   , img:IMG_바람19},
  {n:'바뿔 (공/방) 19',hp:0,    atk:0.1,  def:0.09, img:IMG_바람19},

  {n:'악몽 수호자의 보주 (악보) 20',hp:0.2,  atk:0,    def:0   , img:IMG_악보20},
  {n:'황혼 수호자의 보주 (황보) 20',hp:0,    atk:0.2,  def:0   , img:IMG_황보20},
  {n:'여명 수호자의 보주 (여보) 20',hp:0,    atk:0,    def:0.2 , img:IMG_여보20},
  {n:'물뿔 (체/공) 20',hp:0.14, atk:0.06, def:0   , img:IMG_물20},
  {n:'물뿔 (체/방) 20',hp:0.14, atk:0,    def:0.06, img:IMG_물20},
  {n:'불뿔 (공/체) 20',hp:0.06, atk:0.14, def:0   , img:IMG_불20},
  {n:'불뿔 (공/방) 20',hp:0,    atk:0.14, def:0.06, img:IMG_불20},
  {n:'대뿔 (방/체) 20',hp:0.06, atk:0,    def:0.14, img:IMG_땅20},
  {n:'대뿔 (방/공) 20',hp:0,    atk:0.06, def:0.14, img:IMG_땅20},
  {n:'바뿔 (체/방) 20',hp:0.1, atk:0,    def:0.1, img:IMG_바뿔20},
  {n:'바뿔 (공/체) 20',hp:0.1, atk:0.1, def:0   , img:IMG_바뿔20},
  {n:'바뿔 (공/방) 20',hp:0,    atk:0.1, def:0.1, img:IMG_바뿔20},

  {n:'악몽 수호자의 보주 (악보) 21',hp:0.21, atk:0,    def:0   , img:IMG_악보21},
  {n:'황혼 수호자의 보주 (황보) 21',hp:0,    atk:0.21, def:0   , img:IMG_황보21},
  {n:'여명 수호자의 보주 (여보) 21',hp:0,    atk:0,    def:0.21, img:IMG_여보21},
];

// 신규 장신구 입력 시 정렬 판단 기준
const ACC_TYPE_ORDER=['악보','황보','여보','물뿔','불뿔','대뿔','바뿔','빛뿔'];
const ENC_ORDER={hp:0,atk:1,def:2,none:3}

// 기본스탯 DB (등급별 × 타입별)
const BASE={
  '진각':{체력형:{hp:1257,atk:168,def:168},공격형:{hp:865,atk:273,def:161},방어형:{hp:781,atk:180,def:275},공방형:{hp:713,atk:240,def:232},체공형:{hp:1073,atk:253,def:129},체방형:{hp:1073,atk:123,def:259}},
  '7.0':{체력형:{hp:1252,atk:176,def:176},공격형:{hp:876,atk:285,def:161},방어형:{hp:788,atk:185,def:283},공방형:{hp:720,atk:242,def:243},체공형:{hp:1080,atk:262,def:133},체방형:{hp:1080,atk:133,def:262}},
  '8.0':{체력형:{hp:1332,atk:176,def:176},공격형:{hp:876,atk:305,def:161},방어형:{hp:788,atk:185,def:303},공방형:{hp:720,atk:252,def:253},체공형:{hp:1120,atk:272,def:133},체방형:{hp:1120,atk:133,def:272}},
  '9.0':{체력형:{hp:1412,atk:176,def:176},공격형:{hp:876,atk:325,def:161},방어형:{hp:788,atk:185,def:323},공방형:{hp:720,atk:262,def:263},체공형:{hp:1160,atk:282,def:133},체방형:{hp:1160,atk:133,def:282}},
};

// 젬 DB (단계별 체/공/방 수치)
const GEM={34:{hp:136,atk:34,def:34},35:{hp:140,atk:35,def:35},36:{hp:144,atk:36,def:36},37:{hp:152,atk:38,def:38},38:{hp:160,atk:40,def:40},39:{hp:168,atk:42,def:42},40:{hp:176,atk:44,def:44}};
const GEM_NAME={34:34,35:35,36:36,37:38,38:40,39:42,40:44}; // 저장키(구 단계) → 표시명(신 단계)
const FALLBACK_GEM_LV=36;
const FALLBACK_GEM_COUNT=999;
// 뉴비 모드 부가 옵션: 35·36젬 포함 (모자라면 34젬)
const LOW_GEM_KEY='dv1_noob_lowgem';
// 오리지널 길드전: 내 스펙에서 '뉴비용 젬'을 켠 사람은 35·36젬 보유량을 쓰고 모자라면 34젬으로 채움
const SPEC_LOW_GEM_KEY='dv1_spec_lowgem';
function lowGemOn(){try{if(GUILD_MODE==='noob')return localStorage.getItem(LOW_GEM_KEY)==='1';if(location.pathname.endsWith('/pvp.html'))return localStorage.getItem(SPEC_LOW_GEM_KEY)==='1';}catch(e){}return false;}
function ownGemLvs(){return lowGemOn()?[35,36,37,38,39,40]:[37,38,39,40];}
function fallbackGemLv(){return lowGemOn()?34:FALLBACK_GEM_LV;}

// 정령 DB: +옵 수치 (스탯×옵번호), %옵 수치 (옵번호), 부가옵 수치
const SP_PLUS={hp:{1:216,2:240,3:264,4:480},atk:{1:54,2:60,3:66,4:120},def:{1:54,2:60,3:66,4:120}};
const SP_PCT={1:0.24,2:0.28,3:0.32,4:0.40};
const SP_BONUS={hp:40,atk:10,def:10};
const SP_PRESETS=[
  {id:'custom',name:'직접입력',types:['','','','']},
  {id:'last_plus',name:'막플',types:['%','%','%','+']},
  {id:'all_pct',name:'올퍼',types:['%','%','%','%']},
  {id:'one_four_plus',name:'14플',types:['+','%','%','+']},
  {id:'first_plus',name:'24플',types:['%','+','%','+']}
];

const DTYPES=['체력형','공격형','방어형','체공형','체방형','공방형'];
const DCOLORS={체력형:'#fbbf24',공격형:'#f87171',방어형:'#60a5fa',체공형:'#f59e4a',체방형:'#90d97f',공방형:'#c084fc'};
const SK={hp:'체',atk:'공',def:'방'};
const SKEYS=['hp','atk','def'];
const DRAGON_CATS=['땅','물','불','바람','빛','어둠','여명','황혼','악몽'];
const DRAGON_TYPE_DB=window.DRAGON_TYPE_DB||{};
const DRAGON_ATTR_DB=window.DRAGON_ATTR_DB||{};
const newDragonUid=()=>`dragon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`;
const mkDragonCard=()=>({uid:newDragonUid(),name:'',dtype:'',dupe:false,grade:'9.0',growth:'강림(축복)',opts:[{stat:'',type:''},{stat:'',type:''},{stat:'',type:''},{stat:'',type:''}],bonus:''});
const newAltSpUid=()=>`sp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,6)}`;
const mkDragonCards=()=>Object.fromEntries(DRAGON_CATS.map(c=>[c,[]]));
const mkSettingBuffs=()=>({
  buff:{attr:'어둠',type:'체공형',stat1:'hp',stat2:'hp'},
  debuff:{attr:'바람',type:'방어형',stat1:'atk',stat2:'hp'}
});

// ================================================================
// 상태 관리 (LocalStorage)
// ================================================================
const mkState=()=>({
  accCards:[],
  gems:{hp:{37:0,38:0,39:0,40:0},atk:{37:0,38:0,39:0,40:0},def:{37:0,38:0,39:0,40:0}},
  pendants:[],
  spirit:{level:1,maxLvl:false,opts:[{stat:'',type:''},{stat:'',type:''},{stat:'',type:''},{stat:'',type:''}],bonus:''},
  coll:{hp:0,atk:0,def:0},
  dragonCards:mkDragonCards(),
  settingBuffs:mkSettingBuffs(),
  reserveSpirits:[]
});

let S=mkState();
let simGrade='9.0', simBuf=2;

// EN 페이지(/en/)는 영문판 저장 데이터(dv1simEN_)를 따로 사용
const LS_PRE=/\/en\//.test(location.pathname)?'dv1simEN':'dv1sim';
const SAVE_KEY=LS_PRE+'_'+(COLO?'pvp':location.pathname.split('/').pop().replace(/\.[^.]+$/,''));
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
/* 이 화면이 불러온 '계정:프리셋'. 다른 탭에서 프리셋을 바꾸면 지금 저장된 것과 달라진다.
   그 뒤에 이 화면을 저장하면 새 프리셋을 옛날 값으로 덮어쓰게 되므로, 저장할 때마다 확인한다. */
let LOADED_OWNER=null;
function presetMoved(){
  if(LOADED_OWNER===null)return false;
  const a=LOADED_OWNER.split(':'),b=rsvOwnerKey(LS_PRE).split(':');
  return a[1]!==b[1]||(b[0]!=='guest'&&a[0]!==b[0]);   // 로그아웃만 된 경우는 같은 데이터를 이어서 쓴다
}
/* 저장할 내용. 다른 탭에서 프리셋이 바뀐 뒤라면 저장돼 있는 장비·드래곤은 새 프리셋 것이니 그대로 두고 이 화면 설정만 저장한다.
   (이 탭에서 고친 드래곤은 spec_sync.js가 원래 프리셋에 저장한다) */
function stateForSave(){
  if(!presetMoved())return S;
  let cur={};
  try{cur=JSON.parse(localStorage.getItem(SAVE_KEY)||'{}')||{};}catch(_e){}
  const o={...S};
  ['accCards','gems','pendants','coll','dragonCards'].forEach(k=>{if(cur[k]!==undefined)o[k]=cur[k];else delete o[k];});
  if(cur.reserveOwner!==undefined&&cur.reserveOwner!==S.reserveOwner){
    // 새 프리셋의 예비 정령이 이미 나와 있으면 그대로 두고, 이 화면 목록은 원래 프리셋 보관함에 넣는다
    rsvStashPut(LS_PRE,SAVE_KEY,S.reserveOwner,S.reserveSpirits);
    o.reserveSpirits=cur.reserveSpirits;o.reserveOwner=cur.reserveOwner;
  }
  return o;
}


// ── [일회성 마이그레이션 v2] EN 키(dv1simEN_) 데이터 복구 + 드래곤 셋팅 보존/복원 ──
(function(){
  if(LS_PRE!=='dv1sim'||COLO)return; // EN은 en-storage-migrate.js에서 이름 정규화
  try{
    var MIG_ACC={'Horn of light +18 (Crit/HP)':'빛뿔 (크/체) 18','Horn of light +18 (Crit/ATK)':'빛뿔 (크/공) 18','Horn of light +18 (Crit/DEF)':'빛뿔 (크/방) 18','Horn of light +20 (Crit/HP)':'빛뿔 (크/체) 20','Horn of light +20 (Crit/ATK)':'빛뿔 (크/공) 20','Horn of light +20 (Crit/DEF)':'빛뿔 (크/방) 20','Nightmare Orb +16 (HP)':'악몽 수호자의 보주 (악보) 16','Dusk Orb +16 (ATK)':'황혼 수호자의 보주 (황보) 16','Dawn Orb +16 (DEF)':'여명 수호자의 보주 (여보) 16','Horn of water +16 (HP/ATK)':'물뿔 (체/공) 16','Horn of water +16 (HP/DEF)':'물뿔 (체/방) 16','Horn of fire +16 (ATK/HP)':'불뿔 (공/체) 16','Horn of fire +16 (ATK/DEF)':'불뿔 (공/방) 16','Horn of earth +16 (DEF/HP)':'대뿔 (방/체) 16','Horn of earth +16 (DEF/ATK)':'대뿔 (방/공) 16','Horn of wind +16 (HP/DEF)':'바뿔 (체/방) 16','Horn of wind +16 (ATK/HP)':'바뿔 (공/체) 16','Horn of wind +16 (ATK/DEF)':'바뿔 (공/방) 16','Nightmare Orb +17 (HP)':'악몽 수호자의 보주 (악보) 17','Dusk Orb +17 (ATK)':'황혼 수호자의 보주 (황보) 17','Dawn Orb +17 (DEF)':'여명 수호자의 보주 (여보) 17','Horn of water +17 (HP/ATK)':'물뿔 (체/공) 17','Horn of water +17 (HP/DEF)':'물뿔 (체/방) 17','Horn of fire +17 (ATK/HP)':'불뿔 (공/체) 17','Horn of fire +17 (ATK/DEF)':'불뿔 (공/방) 17','Horn of earth +17 (DEF/HP)':'대뿔 (방/체) 17','Horn of earth +17 (DEF/ATK)':'대뿔 (방/공) 17','Horn of wind +17 (HP/DEF)':'바뿔 (체/방) 17','Horn of wind +17 (ATK/HP)':'바뿔 (공/체) 17','Horn of wind +17 (ATK/DEF)':'바뿔 (공/방) 17','Nightmare Orb +18 (HP)':'악몽 수호자의 보주 (악보) 18','Dusk Orb +18 (ATK)':'황혼 수호자의 보주 (황보) 18','Dawn Orb +18 (DEF)':'여명 수호자의 보주 (여보) 18','Horn of water +18 (HP/ATK)':'물뿔 (체/공) 18','Horn of water +18 (HP/DEF)':'물뿔 (체/방) 18','Horn of fire +18 (ATK/HP)':'불뿔 (공/체) 18','Horn of fire +18 (ATK/DEF)':'불뿔 (공/방) 18','Horn of earth +18 (DEF/HP)':'대뿔 (방/체) 18','Horn of earth +18 (DEF/ATK)':'대뿔 (방/공) 18','Horn of wind +18 (HP/DEF)':'바뿔 (체/방) 18','Horn of wind +18 (ATK/HP)':'바뿔 (공/체) 18','Horn of wind +18 (ATK/DEF)':'바뿔 (공/방) 18','Nightmare Orb +19 (HP)':'악몽 수호자의 보주 (악보) 19','Dusk Orb +19 (ATK)':'황혼 수호자의 보주 (황보) 19','Dawn Orb +19 (DEF)':'여명 수호자의 보주 (여보) 19','Horn of water +19 (HP/ATK)':'물뿔 (체/공) 19','Horn of water +19 (HP/DEF)':'물뿔 (체/방) 19','Horn of fire +19 (ATK/HP)':'불뿔 (공/체) 19','Horn of fire +19 (ATK/DEF)':'불뿔 (공/방) 19','Horn of earth +19 (DEF/HP)':'대뿔 (방/체) 19','Horn of earth +19 (DEF/ATK)':'대뿔 (방/공) 19','Horn of wind +19 (HP/DEF)':'바뿔 (체/방) 19','Horn of wind +19 (ATK/HP)':'바뿔 (공/체) 19','Horn of wind +19 (ATK/DEF)':'바뿔 (공/방) 19','Nightmare Orb +20 (HP)':'악몽 수호자의 보주 (악보) 20','Dusk Orb +20 (ATK)':'황혼 수호자의 보주 (황보) 20','Dawn Orb +20 (DEF)':'여명 수호자의 보주 (여보) 20','Horn of water +20 (HP/ATK)':'물뿔 (체/공) 20','Horn of water +20 (HP/DEF)':'물뿔 (체/방) 20','Horn of fire +20 (ATK/HP)':'불뿔 (공/체) 20','Horn of fire +20 (ATK/DEF)':'불뿔 (공/방) 20','Horn of earth +20 (DEF/HP)':'대뿔 (방/체) 20','Horn of earth +20 (DEF/ATK)':'대뿔 (방/공) 20','Horn of wind +20 (HP/DEF)':'바뿔 (체/방) 20','Horn of wind +20 (ATK/HP)':'바뿔 (공/체) 20','Horn of wind +20 (ATK/DEF)':'바뿔 (공/방) 20'};
    var MIG_DRG=DV1_DRAGON_VIEWS.savedNameMap(GUILD_MODE);
    var MIG_PAGE_HAS_DRAGONS=true;
    function migName(map,n){return (n&&map[n])?map[n]:n;}
    function migState(p){
      if(p&&p.accCards)p.accCards.forEach(function(c){if(c)c.name=migName(MIG_ACC,c.name);});
      if(p&&p.dragonCards)Object.keys(p.dragonCards).forEach(function(cat){
        (p.dragonCards[cat]||[]).forEach(function(c){if(c)c.name=migName(MIG_DRG,c.name);});
      });
      return p;
    }
    function hasDragons(p){
      if(!p||!p.dragonCards)return false;
      return Object.keys(p.dragonCards).some(function(cat){
        return (p.dragonCards[cat]||[]).some(function(d){return d&&d.name;});
      });
    }
    // [1단계] EN 키 → KR 키 (최초 1회). 덮어쓰기 전 백업, EN쪽 드래곤이 비었으면 기존 KR 드래곤 유지
    var pageFlag='dv1sim_mig_'+SAVE_KEY;
    if(!localStorage.getItem(pageFlag)){
      var enKey='dv1simEN_'+SAVE_KEY.replace(/^dv1sim_/,'');
      var enRaw=localStorage.getItem(enKey);
      if(enRaw){
        var krRaw=localStorage.getItem(SAVE_KEY);
        if(krRaw&&!localStorage.getItem('dv1sim_bak_'+SAVE_KEY))localStorage.setItem('dv1sim_bak_'+SAVE_KEY,krRaw);
        var enP=migState(JSON.parse(enRaw));
        if(MIG_PAGE_HAS_DRAGONS&&!hasDragons(enP)&&krRaw){
          try{var krP=JSON.parse(krRaw);if(hasDragons(krP))enP.dragonCards=krP.dragonCards;}catch(_e2){}
        }
        localStorage.setItem(SAVE_KEY,JSON.stringify(enP));
      }
      localStorage.setItem(pageFlag,'1');
    }
    // 스펙: EN spec을 병합(필드 보존). 드래곤은 비어있는 쪽이 이기지 않음
    if(!localStorage.getItem('dv1sim_mig_spec')){
      var enSpec=localStorage.getItem('dv1simEN_spec');
      if(enSpec){
        var krSpecRaw=localStorage.getItem('dv1sim_spec');
        if(krSpecRaw&&!localStorage.getItem('dv1sim_bak_spec'))localStorage.setItem('dv1sim_bak_spec',krSpecRaw);
        var enSp=migState(JSON.parse(enSpec));
        var krSp={};try{krSp=krSpecRaw?JSON.parse(krSpecRaw):{};}catch(_e3){}
        var merged=Object.assign({},krSp,enSp);
        if(!hasDragons(enSp)&&hasDragons(krSp))merged.dragonCards=krSp.dragonCards;
        localStorage.setItem('dv1sim_spec',JSON.stringify(merged));
      }
      localStorage.setItem('dv1sim_mig_spec','1');
    }
    // [2단계 v2 복구] v1 초기버전을 거친 사용자 포함 전원 1회:
    // (a) KR 키 안의 영어 이름 정규화(멱등) (b) 페이지 드래곤이 비었으면 spec → 백업 순으로 복원
    if(!localStorage.getItem('dv1sim_mig2_'+SAVE_KEY)){
      ['dv1sim_spec',SAVE_KEY].forEach(function(k){
        try{var r0=localStorage.getItem(k);if(r0)localStorage.setItem(k,JSON.stringify(migState(JSON.parse(r0))));}catch(_e4){}
      });
      if(MIG_PAGE_HAS_DRAGONS){
        try{
          var curRaw=localStorage.getItem(SAVE_KEY);
          var cur=curRaw?JSON.parse(curRaw):null;
          if(cur&&!hasDragons(cur)){
            var srcs=['dv1sim_spec','dv1sim_bak_'+SAVE_KEY];
            for(var i=0;i<srcs.length;i++){
              var sRaw=localStorage.getItem(srcs[i]);if(!sRaw)continue;
              try{
                var sP=migState(JSON.parse(sRaw));
                if(hasDragons(sP)){cur.dragonCards=sP.dragonCards;localStorage.setItem(SAVE_KEY,JSON.stringify(cur));break;}
              }catch(_e6){}
            }
          }
        }catch(_e5){}
      }
      localStorage.setItem('dv1sim_mig2_'+SAVE_KEY,'1');
    }
  }catch(_e){console.warn('migration skip:',_e);}
})();


function doLoad(){
  LOADED_OWNER=rsvOwnerKey(LS_PRE);
  S.reserveOwner=LOADED_OWNER;
  try{
    const r=localStorage.getItem(SAVE_KEY);
    // ── 내 스펙 자동 적용 ──
    (function(){
      try{
        const _sr=localStorage.getItem(LS_PRE+'_spec');
        if(!_sr)return;
        const _sp=JSON.parse(_sr);
        if(_sp.accCards)S.accCards=_sp.accCards;
        if(_sp.gems)Object.keys(_sp.gems).forEach(k=>{if(S.gems&&S.gems[k])Object.assign(S.gems[k],_sp.gems[k]);});
        if(_sp.pendants)S.pendants=_sp.pendants;
        if(_sp.coll)Object.assign(S.coll,_sp.coll);
      }catch(_e){}
    })();
    if(!r){
      // 콜로세움: 이 기기에서 길드전 계산기를 연 적이 없으면 내 스펙에 저장된 드래곤을 쓴다
      if(COLO){try{const _sp=JSON.parse(localStorage.getItem(LS_PRE+'_spec')||'{}');if(_sp.dragonCards){S.dragonCards={...mkDragonCards(),..._sp.dragonCards};normalizeDragonCards();}}catch(_e){}}
      return;
    }
    const p=JSON.parse(r);
    if(rsvOwnerSync(LS_PRE,SAVE_KEY,p)&&!COLO){try{localStorage.setItem(SAVE_KEY,JSON.stringify(p));}catch(_e){}}
    S={...mkState(),...p,accCards:p.accCards||[],gems:{...mkState().gems,...(p.gems||{})},spirit:{...mkState().spirit,...(p.spirit||{})},coll:{...mkState().coll,...(p.coll||{})},dragonCards:{...mkDragonCards(),...(p.dragonCards||{})},settingBuffs:{...mkSettingBuffs(),...(p.settingBuffs||{})},reserveSpirits:Array.isArray(p.reserveSpirits)?p.reserveSpirits:[]};
    while(S.spirit.opts.length<4)S.spirit.opts.push({stat:'',type:''});
    normalizeDragonCards();
    // ── 내 스펙 자동 적용 ──
    (function(){
      try{
        const _sr=localStorage.getItem(LS_PRE+'_spec');
        if(!_sr)return;
        const _sp=JSON.parse(_sr);
        if(_sp.accCards)S.accCards=_sp.accCards;
        if(_sp.gems)Object.keys(_sp.gems).forEach(k=>{if(S.gems&&S.gems[k])Object.assign(S.gems[k],_sp.gems[k]);});
        if(_sp.pendants)S.pendants=_sp.pendants;
        if(_sp.coll)Object.assign(S.coll,_sp.coll);
      }catch(_e){}
    })();
    }catch(e){console.error(e);}
}

function saveDragonToSpec(){
  try{
    // S.dragonCards 직접 사용 (localStorage보다 최신 상태 보장)
    const dragonCards=S.dragonCards||{};
    const specRaw=localStorage.getItem(LS_PRE+'_spec');
    const spec=specRaw?JSON.parse(specRaw):{};
    spec.dragonCards=dragonCards;
    localStorage.setItem(LS_PRE+'_spec',JSON.stringify(spec));
    localStorage.setItem(LS_PRE+'_dragon_pending','1');
    const t=document.createElement('div');
    t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:var(--gold);color:#0a0c18;padding:10px 24px;border-radius:8px;font-weight:800;font-size:14px;z-index:9999;transition:opacity .3s';
    t.textContent='내 스펙에 드래곤 셋팅이 저장됐어요!';
    document.body.appendChild(t);
    setTimeout(()=>{t.style.opacity='0';setTimeout(()=>t.remove(),300);},2200);
  }catch(e){console.error(e);}
}

let saveT=null;
function doSave(){
  clearTimeout(saveT);saveT=null;
  if(COLO)return; // 콜로세움은 길드전 데이터를 읽기만 한다
  localStorage.setItem(SAVE_KEY,JSON.stringify(stateForSave()));
  try{rsvCloudPush();}catch(_e){}
  const el=document.getElementById('save-msg');
  if(el){el.textContent='저장됨';setTimeout(()=>el.textContent='',2000);}
}
function qSave(){clearTimeout(saveT);saveT=setTimeout(doSave,1200);}
function resetAll(){
  if(!confirm('모든 입력값 및 시뮬 결과가 초기화됩니다.(컬렉션 포함)'))return;
  S=mkState();S.reserveOwner=LOADED_OWNER;
  const chk=document.getElementById('chk-stat-only');
  if(chk)chk.checked=true;
  renderAcc();
  populateGems();
  renderPends();
  renderSpirit();
  renderDragonInfo();
  renderSettingBuffs();
  populateColl();
  resetSimResult();
  qSave();
}

function resetSimResult(){
  const rs=document.getElementById('res-sec');
  if(rs)rs.style.display='none';
  const rb=document.getElementById('res-body-top');
  if(rb)rb.innerHTML='';
  const rb2=document.getElementById('res-body-avg');
  if(rb2)rb2.innerHTML='';
}

function getAccNum(name){
  const m=name.match(/(\d+)\s*$/);
  return m?parseInt(m[1]):0;
}
function getAccType(name){
  for(let i=0;i<ACC_TYPE_ORDER.length;i++){
    const type=ACC_TYPE_ORDER[i];
    if(name.startsWith(type)||name.includes(`(${type})`))return i;
  }
  return 99;
}
function sortAccCards(){
  S.accCards=S.accCards.map((c,i)=>({...c,_idx:i}));
  S.accCards.sort((a,b)=>{
    const numA=getAccNum(a.name||''),numB=getAccNum(b.name||'');
    if(numB!==numA)return numB-numA;
    const typeA=getAccType(a.name||''),typeB=getAccType(b.name||'');
    if(typeA!==typeB)return typeA-typeB;
    const encA=ENC_ORDER[a.enchant]??3,encB=ENC_ORDER[b.enchant]??3;
    if(encA!==encB)return encA-encB;
    return a._idx-b._idx;
  });
  S.accCards=S.accCards.map(({_idx,...c})=>c);
}
function getPendOrder(type){return type==='태양'?0:type==='달'?1:2;}
function getPendSum(p){
  const mo=p.type==='태양'?3:p.type==='달'?2:1;
  return p.options.slice(0,mo).reduce((s,o)=>s+(o.val||0),0);
}
function sortPendants(){
  S.pendants=S.pendants.map((p,i)=>({...p,_idx:i}));
  S.pendants.sort((a,b)=>{
    const oA=getPendOrder(a.type),oB=getPendOrder(b.type);
    if(oA!==oB)return oA-oB;
    const sA=getPendSum(a),sB=getPendSum(b);
    if(sB!==sA)return sB-sA;
    return a._idx-b._idx;
  });
  S.pendants=S.pendants.map(({_idx,...p})=>p);
}

// ================================================================
// UI - 장신구 섹션
// ================================================================
function fmtAccSt(a){
  if(!a)return'';
  const p=[];
  if(a.hp>0)p.push(`<span style="color:var(--hpc)">체${(a.hp*100).toFixed(0)}%</span>`);
  if(a.atk>0)p.push(`<span style="color:var(--atc)">공${(a.atk*100).toFixed(0)}%</span>`);
  if(a.def>0)p.push(`<span style="color:var(--dfc)">방${(a.def*100).toFixed(0)}%</span>`);
  return p.length?p.join(' '):'<span style="color:var(--dimmer)">크리/회피</span>';
}

function applyEncColor(sel){
  const v=sel.value;
  sel.style.color=v==='hp'?'var(--gold)':v==='atk'?'var(--red)':v==='def'?'var(--blue)':'var(--text)';
}

function renderAcc(){
  const list=document.getElementById('acc-list');
  if(!list)return;
  if(!S.accCards.length){
    list.innerHTML='<div style="color:var(--dimmer);font-size:13px">보유 장신구 없음</div>';
    return;
  }
  let html='';
  S.accCards.forEach((card,ci)=>{
    const a=ACC_DB.find(x=>x.n===card.name);
    const stHtml=a?fmtAccSt(a):'<span style="color:var(--dimmer)">-</span>';
    html+=`<div class="acc-card">
      <div class="acc-card-row">
        <div class="acc-search-wrap" id="acc-wrap-${ci}">
          <input class="acc-search-input" id="acc-inp-${ci}" value="${card.name||''}" placeholder="장신구 검색..."
            oninput="filterAccDrop(${ci},this.value)"
            onfocus="openAccDrop(${ci})"
            onblur="setTimeout(()=>closeAccDrop(${ci},this),150)"
            onkeydown="accNavKey(event,${ci})">
          <div class="acc-dropdown" id="acc-drop-${ci}"></div>
        </div>
        ${a && a.img ? `<img src="${a.img}" style="width:40px;height:40px;object-fit:contain;flex-shrink:0">` : '<span style="width:40px;flex-shrink:0"></span>'}
        <span style="font-size:11px;min-width:80px">${stHtml}</span>
        <span style="font-size:11px;color:var(--dim);text-transform:uppercase;letter-spacing:.3px;font-weight:700;flex-shrink:0">인챈트</span>
        <select style="font-size:12px" onchange="onAccEnc(${ci},this.value);applyEncColor(this)">
          <option value="none" ${card.enchant==='none'?'selected':''}>인챈트 없음</option>
          <option value="hp"   ${card.enchant==='hp'?'selected':''}>체 +21%</option>
          <option value="atk"  ${card.enchant==='atk'?'selected':''}>공 +21%</option>
          <option value="def"  ${card.enchant==='def'?'selected':''}>방 +21%</option>
        </select>
        <button class="btn-red" onclick="delAcc(${ci})">삭제</button>
      </div>
    </div>`;
  });
  list.innerHTML=html;
  document.querySelectorAll('#acc-list select').forEach(sel=>applyEncColor(sel));
}

function openAccDrop(ci){
  filterAccDrop(ci, document.getElementById('acc-inp-'+ci).value);
  const drop=document.getElementById('acc-drop-'+ci);
  drop.classList.add('open');
  const sec=drop.closest('.sec');
  if(sec)sec.style.overflow='visible';
}

function closeAccDrop(ci,el){
  const drop=document.getElementById('acc-drop-'+ci);
  if(!drop)return;
  drop.classList.remove('open');
  const sec=drop.closest('.sec');
  if(sec)sec.style.overflow='';
  if(el){
    const valid=ACC_DB.some(a=>a.n===el.value);
    if(!valid){
      S.accCards[ci].name='';
      S.accCards[ci].enchant='none';
      el.value='';
      qSave();
    }
  }
}

function accNavKey(e,ci){
  const drop=document.getElementById('acc-drop-'+ci);
  if(!drop||!drop.classList.contains('open'))return;
  const items=[...drop.querySelectorAll('.acc-drop-item')];
  if(!items.length)return;
  const cur=drop.querySelector('.acc-drop-item.focused');
  let idx=items.indexOf(cur);
  if(e.key==='ArrowDown'){
    e.preventDefault();
    idx=Math.min(idx+1,items.length-1);
    items.forEach(el=>el.classList.remove('focused'));
    items[idx].classList.add('focused');
    items[idx].scrollIntoView({block:'nearest'});
  }else if(e.key==='ArrowUp'){
    e.preventDefault();
    idx=Math.max(idx-1,0);
    items.forEach(el=>el.classList.remove('focused'));
    items[idx].classList.add('focused');
    items[idx].scrollIntoView({block:'nearest'});
  }else if(e.key==='Enter'){
    e.preventDefault();
    if(cur)cur.dispatchEvent(new MouseEvent('mousedown'));
  }else if(e.key==='Escape'){
    closeAccDrop(ci);
  }
}

function filterAccDrop(ci,q){
  const drop=document.getElementById('acc-drop-'+ci);
  if(!drop)return;
  const kw=q.toLowerCase().trim();
  const statOnly=document.getElementById('chk-stat-only')?.checked;
  let filtered=statOnly?ACC_DB.filter(a=>!a.n.startsWith('빛뿔')):ACC_DB;
  if(kw)filtered=filtered.filter(a=>a.n.toLowerCase().includes(kw));
  drop.innerHTML=filtered.slice(0,30).map(a=>
    `<div class="acc-drop-item" onmousedown="selectAcc(${ci},'${a.n.replace(/'/g,"\'")}')">
      <span class="acc-drop-name">${a.n}</span>
    </div>`
  ).join('');
  drop.classList.add('open');
}

function selectAcc(ci,name){
  S.accCards[ci].name=name;
  const inp=document.getElementById('acc-inp-'+ci);
  if(inp)inp.value=name;
  closeAccDrop(ci);
  renderAcc();qSave();
}

function addAcc(){
  S.accCards.unshift({name:'',enchant:'none'});
  renderAcc();qSave();
}

//장신구 단계별 일괄 추가
function addAccBulk(lv){
  const statOnly=document.getElementById('chk-stat-only')?.checked;
  const targets=ACC_DB.filter(a=>getAccNum(a.n)===lv&&(!statOnly||!a.n.startsWith('빛뿔')));
  if(!targets.length){
    alert(`${lv} 장신구를 찾을 수 없습니다.`);
    return;
  }
  targets.forEach(a=>S.accCards.unshift({name:a.n,enchant:'none'}));
  sortAccCards();
  renderAcc();
  resetSimResult();
  qSave();
  alert(`${lv} 장신구 1세트가 추가되었습니다.`);
}

function delAcc(ci){
  S.accCards.splice(ci,1);
  renderAcc();qSave();
}

function resetAcc(){
  if(!confirm('입력한 옵션값이 전부 초기화됩니다.'))return;
  S.accCards=[];
  renderAcc();
  qSave();
}

function onAccEnc(ci,enc){
  S.accCards[ci].enchant=enc;
  qSave();
}

// ================================================================
// UI - 젬 섹션
// ================================================================
function populateGems(){
  for(const s of SKEYS)for(const lv of [37,38,39,40]){
    const el=document.getElementById(`gem-${s}-${lv}`);
    if(el)el.value=S.gems[s]?.[lv]||0;
  }
}

function resetGems(){
  if(!confirm('입력한 옵션값이 전부 초기화됩니다.'))return;
  S.gems={hp:{37:0,38:0,39:0,40:0},atk:{37:0,38:0,39:0,40:0},def:{37:0,38:0,39:0,40:0}};
  populateGems();
  qSave();
}

function onGem(stat,lv,val,el){
  const n=Math.max(0,parseInt(val)||0);
  S.gems[stat][lv]=n;
  if(el&&el.value==='')el.value=0;
  qSave();
}

// ================================================================
// UI - 펜던트 섹션
// ================================================================
function renderPends(){
  const el=document.getElementById('pend-list');
  if(!el)return;
  if(!S.pendants.length){
    el.innerHTML='<div style="color:var(--dimmer);font-size:13px">보유 펜던트 없음 (시뮬 시 펜던트 효과 미적용)</div>';
    return;
  }
  let html='';
  S.pendants.forEach((p,pi)=>{
    const mo=p.type==='태양'?3:p.type==='달'?2:1;
    let opts='';
    for(let oi=0;oi<mo;oi++){
      const o=p.options[oi]||{stat:'hp',val:1};
      opts+=`<div class="popt-row">
        <span class="popt-idx">${oi+1}옵</span>
        <select onchange="onPOpt(${pi},${oi},'stat',this.value)">
          <option value="hp"  ${o.stat==='hp'?'selected':''}>체력</option>
          <option value="atk" ${o.stat==='atk'?'selected':''}>공격</option>
          <option value="def" ${o.stat==='def'?'selected':''}>방어</option>
        </select>
        <input type="number" min="1" max="6" value="${o.val||1}" style="width:50px;text-align:center"
          onchange="validatePOpt(this,${pi},${oi})" onkeydown="if(event.key==='Enter')this.blur()">
        <span style="color:var(--dim)">%</span>
      </div>`;
    }
    const summ=getPendSummary(p);
    html+=`<div class="pcard">
      <div class="pcard-hd">
        <select onchange="onPType(${pi},this.value)" style="width:100px">
          <option value="태양" ${p.type==='태양'?'selected':''}>태양 (3옵)</option>
          <option value="달"   ${p.type==='달'?'selected':''}>달 (2옵)</option>
          <option value="별"   ${p.type==='별'?'selected':''}>별 (1옵)</option>
        </select>
        <img src="${IMG_PEND[p.type]||''}" style="width:36px;height:36px;object-fit:contain;border-radius:4px">
        <span id="pend-summ-${pi}" style="color:var(--text);font-size:12px">(${summ})</span>
        <button class="btn-red" onclick="delPend(${pi})" style="margin-left:auto">삭제</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px 16px;margin-top:2px">${opts}</div>
    </div>`;
  });
  el.innerHTML=html;
}

function getPendSummary(p){
  if(!p)return'';
  const mo=p.type==='태양'?3:p.type==='달'?2:1;
  return p.options.slice(0,mo).map(o=>`${SK[o.stat]||'?'}${o.val||0}%`).join('/');
}

function updatePendSummary(pi){
  const el=document.getElementById(`pend-summ-${pi}`);
  const p=S.pendants[pi];
  if(el&&p)el.textContent=`(${getPendSummary(p)})`;
}

function addPendant(){
  S.pendants.unshift({type:'달',options:[{stat:'hp',val:1},{stat:'hp',val:1}]});
  renderPends();qSave();
}

function addMoonPendantSet(){
  const combos=[
    ['hp','hp'],
    ['hp','atk'],
    ['hp','def'],
    ['atk','atk'],
    ['atk','def'],
    ['def','def']
  ];
  const set=combos.map(([a,b])=>({
    type:'달',
    options:[{stat:a,val:6},{stat:b,val:6}]
  }));
  S.pendants.unshift(...set);
  renderPends();
  qSave();
  alert('달펜 세트 1개(6종)가 추가되었습니다.');
}

function delPend(i){S.pendants.splice(i,1);renderPends();qSave();}

function resetPend(){
  if(!confirm('입력한 옵션값이 전부 초기화됩니다.'))return;
  S.pendants=[];
  renderPends();
  qSave();
}

function onPType(pi,type){
  S.pendants[pi].type=type;
  const max=type==='태양'?3:type==='달'?2:1;
  while(S.pendants[pi].options.length<max)S.pendants[pi].options.push({stat:'hp',val:1});
  S.pendants[pi].options=S.pendants[pi].options.slice(0,max);
  renderPends();qSave();
}

function validatePOpt(el,pi,oi){
  const n=parseInt(el.value);
  if(el.value===''||isNaN(n)||n<1||n>6){
    alert('1~6 사이의 정수를 입력해주세요.');
    el.value='';
    return;
  }
  onPOpt(pi,oi,'val',n);
}

function onPOpt(pi,oi,field,val){
  if(!S.pendants[pi].options[oi])S.pendants[pi].options[oi]={stat:'hp',val:1};
  S.pendants[pi].options[oi][field]=val;
  updatePendSummary(pi);
  resetSimResult();
  qSave();
}

// ================================================================
// UI - 정령 섹션
// ================================================================
function spPresetLabel(type){
  return type==='%'?'%':type==='+'?'+':'-';
}

function isSpiritPresetActive(preset){
  return preset.types.every((type,i)=>{
    const cur=S.spirit.opts[i]||{};
    return cur.type===type;
  });
}

function applySpiritPreset(id){
  const preset=SP_PRESETS.find(p=>p.id===id);
  if(!preset)return;
  S.spirit.opts=preset.types.map((type,i)=>({
    stat:S.spirit.opts[i]?.stat||'',
    type
  }));
  renderSpirit();
  resetSimResult();
  qSave();
}

function renderSpirit(){
  const el=document.getElementById('sp-bd');
  if(!el)return;
  const sp=S.spirit;

  const presets=SP_PRESETS.map(p=>{
    const desc=p.types.map(spPresetLabel).join('');
    return `<button class="sp-preset-btn ${isSpiritPresetActive(p)?'active':''}" onclick="applySpiritPreset('${p.id}')">
      <span class="sp-preset-name">${p.name}</span>
      <span class="sp-preset-desc">${desc}</span>
    </button>`;
  }).join('');

  el.innerHTML=`<div class="sp-preset-grid">${presets}</div>${SpiritInput.options(sp,'onSpOpt',[],fmtSpVal)}${SpiritInput.bonus(sp,'onSpBonus',[])}`;
}

function resetSpirit(){
  if(!confirm('입력한 옵션값과 시뮬 결과가 초기화됩니다.'))return;
  S.spirit={level:1,maxLvl:false,opts:[{stat:'',type:''},{stat:'',type:''},{stat:'',type:''},{stat:'',type:''}],bonus:''};
  renderSpirit();
  resetSimResult();
  qSave();
}

function fmtSpVal(n,stat,type){
  if(!stat||!type)return'';
  return type==='+'?`<b>+${SP_PLUS[stat][n]}</b>`:`<b>+${(SP_PCT[n]*100).toFixed(0)}%</b>`;
}

function onSpOpt(idx,field,val){
  S.spirit.opts[idx][field]=val;
  renderSpirit();
  resetSimResult();
  qSave();
}

function onSpBonus(val){
  S.spirit.bonus=val;
  renderSpirit();
  resetSimResult();
  qSave();
}

// ================================================================
// UI - 내 용 정보
// ================================================================
function escHtml(v){
  return String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}

function normalizeDragonCards(){
  if(!S.dragonCards)S.dragonCards=mkDragonCards();
  DRAGON_CATS.forEach(cat=>{
    if(!Array.isArray(S.dragonCards[cat]))S.dragonCards[cat]=[];
    S.dragonCards[cat]=S.dragonCards[cat].map(card=>({
      ...mkDragonCard(),
      ...card,
      opts:[...(card.opts||[])]
    }));
    S.dragonCards[cat].forEach(card=>{
      while(card.opts.length<4)card.opts.push({stat:'',type:''});
      card.opts=card.opts.slice(0,4).map(o=>({stat:o?.stat||'',type:o?.type||''}));
      card.uid=card.uid||newDragonUid();
      card.bonus=card.bonus||'';
      card.name=card.name||'';
      card.dtype=card.dtype||'';
      card.dupe=!!card.dupe;
      // 추가 정령(후보): 한 드래곤에 정령을 여러 개 넣어두면 계산 때 가장 좋은 정령을 고른다
      card.altSpirits=(Array.isArray(card.altSpirits)?card.altSpirits:[]).filter(Boolean).map(a=>{
        const opts=(a.opts||[]).slice(0,4).map(o=>({stat:o?.stat||'',type:o?.type||''}));
        while(opts.length<4)opts.push({stat:'',type:''});
        return {uid:a.uid||newAltSpUid(),opts,bonus:a.bonus||''};
      });
      if(!card.altSpirits.length)delete card.altSpirits;
      if(!card.grade&&BASE[card.growth])card.grade=card.growth;
      card.grade=BASE[card.grade]?card.grade:'9.0';
      card.growth=['강림(축복)','강림','진각'].includes(card.growth)?card.growth:'강림(축복)';
      if(card.growth==='진각')card.grade='진각';
      else if(!['7.0','8.0','9.0'].includes(card.grade))card.grade='7.0';
    });
  });
}

function dragonStatOptions(v){
  return `
    <option value="" ${!v?'selected':''}>-</option>
    <option value="hp" ${v==='hp'?'selected':''}>체력</option>
    <option value="atk" ${v==='atk'?'selected':''}>공격</option>
    <option value="def" ${v==='def'?'selected':''}>방어</option>`;
}

function dragonTypeOptions(v){
  return `
    <option value="" ${!v?'selected':''}>-</option>
    <option value="+" ${v==='+'?'selected':''}>+스탯</option>
    <option value="%" ${v==='%'?'selected':''}>%스탯</option>`;
}

function normDragonName(name){
  return String(name||'').replace(/ 드래곤$/,'').replace(/\s+/g,'').toLowerCase();
}

function dragonDbNames(entry){
  if(typeof entry==='string')return[entry];
  if(!entry||typeof entry!=='object')return[];
  return [entry.name,...(entry.aliases||[])].filter(Boolean);
}

function dragonOfficialName(entry){
  return typeof entry==='string'?entry:entry?.name||'';
}

function findDragonMatch(name){
  const key=normDragonName(name);
  if(!key)return null;
  const prefixMatches=[];
  for(const [typeOrName,namesOrType] of Object.entries(DRAGON_TYPE_DB)){
    if(Array.isArray(namesOrType)&&DTYPES.includes(typeOrName)){
      for(const entry of namesOrType){
        const official=dragonOfficialName(entry);
        if(!official)continue;
        if(dragonDbNames(entry).some(dbName=>normDragonName(dbName)===key))return{name:official,type:typeOrName};
        if(key.length>=2&&normDragonName(official).startsWith(key))prefixMatches.push({name:official,type:typeOrName});
      }
    }else if(typeof namesOrType==='string'&&DTYPES.includes(namesOrType)){
      if(normDragonName(typeOrName)===key)return{name:typeOrName,type:namesOrType};
    }
  }
  return prefixMatches.length===1?prefixMatches[0]:null;
}

function findDragonType(name){
  return findDragonMatch(name)?.type||'';
}

function findDragonAttr(name){
  const key=normDragonName(name);
  if(!key)return'';
  for(const [attr,names] of Object.entries(DRAGON_ATTR_DB)){
    if((names||[]).some(n=>normDragonName(n)===key))return attr;
  }
  return'';
}

// 같은 이름 용이 여러 마리면 입력 순서대로 뒤에 번호를 붙여 표시 (계산은 카드 uid 기준이라 영향 없음)
function dragonDispName(card){
  const name=card?.name||'';const key=normDragonName(name);
  if(!key)return name;
  let n=0,tot=0;
  DRAGON_CATS.forEach(c=>(S.dragonCards?.[c]||[]).forEach(o=>{
    if(normDragonName(o.name)!==key)return;
    tot++;if(o===card||(card.uid&&o.uid===card.uid))n=tot;
  }));
  return tot>1&&n?`${name} ${n}`:name;
}

function dragonIdentityKey(card){
  const nameKey=normDragonName(card?.name);
  return card?.dupe&&card?.uid?card.uid:nameKey;
}

function findUncheckedDragonDuplicate(){
  const byName=new Map();
  DRAGON_CATS.forEach(cat=>{
    (S.dragonCards?.[cat]||[]).forEach((card,idx)=>{
      const key=normDragonName(card.name);
      if(!key)return;
      if(!byName.has(key))byName.set(key,[]);
      byName.get(key).push({cat,idx,card});
    });
  });
  for(const group of byName.values()){
    if(group.length>1&&group.some(x=>!x.card.dupe))return group;
  }
  return null;
}

function hasOtherDragonWithSameName(cat,idx){
  const card=S.dragonCards?.[cat]?.[idx];
  const key=normDragonName(card?.name);
  if(!key)return false;
  return DRAGON_CATS.some(c=>(S.dragonCards?.[c]||[]).some((other,oi)=>!(c===cat&&oi===idx)&&normDragonName(other.name)===key));
}

function warnUncheckedDragonDuplicate(){
  // 중복 용은 자동 번호로 구분하므로 경고하지 않음
}

function syncDragonDupeGroupByName(name){
  const key=normDragonName(name);
  if(!key)return false;
  const group=[];
  DRAGON_CATS.forEach(cat=>{
    (S.dragonCards?.[cat]||[]).forEach(card=>{
      if(normDragonName(card.name)===key)group.push(card);
    });
  });
  if(group.length<2||!group.some(card=>card.dupe))return false;
  group.forEach(card=>{card.dupe=true;});
  return true;
}

function fmtDragonSpVal(n,stat,type){
  if(!stat||!type)return'';
  return type==='+'?`+${SP_PLUS[stat][n]}`:`+${(SP_PCT[n]*100).toFixed(0)}%`;
}

function isDragonSpiritPresetActive(card,preset){
  return preset.types.every((type,i)=>(card.opts[i]?.type||'')===type);
}

function renderDragonCounts(){
  DRAGON_CATS.forEach(cat=>{
    const el=document.querySelector(`[data-dragon-count="${cat}"]`);
    if(el)el.textContent=`(${(S.dragonCards?.[cat]||[]).length}마리)`;
  });
}

// 드래곤 편집 칸에서 지금 고른 정령 (0 = 정령 1, 1~ = 추가 정령)
const G_SP={};
function gSpIdx(card){
  const n=(card.altSpirits||[]).length,i=G_SP[card.uid]||0;
  return i>n?n:i;
}
function gSpTarget(card){const i=gSpIdx(card);return i?card.altSpirits[i-1]:card;}
function gSpTabs(cat,ci,card){
  const alts=card.altSpirits||[],cur=gSpIdx(card);
  const a=`'${cat}',${ci}`;
  const tabs=[card,...alts].map((sp,i)=>`<button type="button" class="drsp-tab${i===cur?' on':''}${spiritHasOpt(sp)?'':' empty'}" onclick="gSelSp(${a},${i})">정령 ${i+1}</button>`).join('');
  return `<div class="drsp-tabs">${tabs}<button type="button" class="drsp-tab drsp-add" onclick="addDragonAltSpirit(${a})">+ 정령 추가</button>${cur?`<button type="button" class="btn-red drsp-del" onclick="delDragonAltSpirit(${a},${cur})">이 정령 삭제</button>`:''}</div>${alts.length?'<div class="drsp-hint">정령을 여러 개 넣으면 계산할 때 이 드래곤에 가장 좋은 정령으로 골라요.</div>':''}`;
}
function gSelSp(cat,ci,i){
  const card=(S.dragonCards[cat]||[])[ci];if(!card)return;
  G_SP[card.uid]=i;renderDragonInfo();
}
function addDragonAltSpirit(cat,ci){
  normalizeDragonCards();
  const card=(S.dragonCards[cat]||[])[ci];if(!card)return;
  if(!card.altSpirits)card.altSpirits=[];
  card.altSpirits.push({uid:newAltSpUid(),opts:[{stat:'',type:''},{stat:'',type:''},{stat:'',type:''},{stat:'',type:''}],bonus:''});
  G_SP[card.uid]=card.altSpirits.length;
  renderDragonInfo();qSave();
}
function delDragonAltSpirit(cat,ci,i){
  normalizeDragonCards();
  const card=(S.dragonCards[cat]||[])[ci];if(!card||!card.altSpirits||!card.altSpirits[i-1])return;
  if(spiritHasOpt(card.altSpirits[i-1])&&!confirm('이 정령을 삭제할까요?'))return;
  card.altSpirits.splice(i-1,1);
  if(!card.altSpirits.length)delete card.altSpirits;
  G_SP[card.uid]=Math.max(0,i-1);
  renderDragonInfo();qSave();
}

function gCardHtml(cat,ci){
  const card=(S.dragonCards[cat]||[])[ci];
  if(!card)return '';
  const spT=gSpTarget(card);

      const presets=SP_PRESETS.map(p=>{
        const desc=p.types.map(spPresetLabel).join('');
        return `<button class="sp-preset-btn ${isDragonSpiritPresetActive(spT,p)?'active':''}" onclick="applyDragonSpiritPreset('${cat}',${ci},'${p.id}')">
          <span class="sp-preset-name">${p.name}</span>
          <span class="sp-preset-desc">${desc}</span>
        </button>`;
      }).join('');
      const opts=SpiritInput.options(spT,'onDragonOpt',[cat,ci],fmtDragonSpVal);
      return `
        <div class="dragon-card">
          <div class="dragon-card-hd">
            <div class="dragon-name-cell">
              <span class="dragon-card-no">${ci+1}</span>
              ${(()=>{const _u=getDragonImgUrl(card.name);return _u?'<img class="dragon-img-icon" src="'+_u+'" onerror="this.style.display=\'none\'">':'<div class="dragon-img-placeholder"></div>';})()}
              <div class="dragon-name-wrap">
                <input class="dragon-name-input" type="text" value="${escHtml(card.name)}" placeholder="용 이름" oninput="onDragonNameInput('${cat}',${ci},this.value);filterDragonDrop('${cat}',${ci},this.value)" onchange="applyDragonNameType('${cat}',${ci})" onfocus="filterDragonDrop('${cat}',${ci},this.value)" onblur="setTimeout(()=>{const d=document.getElementById('dragon-drop-${cat}-${ci}');if(d)d.classList.remove('open');},200)">
                <div class="dragon-drop" id="dragon-drop-${cat}-${ci}"></div>
              </div>
              ${(()=>{const _d=dragonDispName(card);return _d!==card.name?`<span class="dragon-dup-no" style="flex-shrink:0;padding:2px 7px;border:1px solid var(--bd,#444);border-radius:5px;font-size:11px;opacity:.8">${_d.slice(card.name.length+1)}</span>`:'';})()}
            </div>
            <div class="readonly-field dragon-type-field">${escHtml(card.dtype||'타입')}</div>
            <select onchange="onDragonField('${cat}',${ci},'growth',this.value)">
              <option value="강림(축복)" ${card.growth==='강림(축복)'?'selected':''}>강림(축복)</option>
              <option value="강림" ${card.growth==='강림'?'selected':''}>강림</option>
              <option value="진각" ${card.growth==='진각'?'selected':''}>진각</option>
            </select>
            <select onchange="onDragonField('${cat}',${ci},'grade',this.value)" ${card.growth==='진각'?'disabled':''}>
              ${card.growth==='진각'?'<option value="진각" selected>진각</option>':['9.0','8.0','7.0'].map(g=>`<option value="${g}" ${card.grade===g?'selected':''}>${g}</option>`).join('')}
            </select>
            <button class="btn-red dragon-delete-btn" onclick="delDragonCard('${cat}',${ci})">용 정보 삭제</button>
          </div>
          ${gSpTabs(cat,ci,card)}
          <div class="dragon-preset-row">
            ${presets}
            <button class="btn-reset dragon-reset-btn" onclick="resetDragonCard('${cat}',${ci})"></button>
          </div>
          <div class="dragon-spirit-grid">${opts}</div>
          ${SpiritInput.bonus(spT,'onDragonBonus',[cat,ci])}
        </div>`;

}
// ── 내 용 정보: 속성 레일 + 그룹 표 ─────────────────────────
const EL_ICON={'땅':11,'물':12,'불':13,'바람':14,'빛':84,'어둠':87,'황혼':487,'여명':486,'악몽':488};
const EL_DOT={'땅':'#a3956b','물':'#5b9bd5','불':'#e0776f','바람':'#6fbf8e','빛':'#e8d07a',
              '어둠':'#9b8bc4','황혼':'#c9836b','여명':'#7fb3d5','악몽':'#8f7ab0'};
const EL_IMG_BASE='https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/';
function elIcon(attr){return EL_IMG_BASE+(EL_ICON[attr]||11)+'.png';}
let G_ATTR='';    // 레일에서 고른 속성
let G_EDIT=null;  // {cat, ci}
function setGAttr(a){G_ATTR=(G_ATTR===a)?'':a;renderDragonInfo();}
const G_REL='정령해제권';   // 레일의 정령해제권 탭 (G_ATTR 값으로 씀)
function gOpenEdit(cat,ci){
  const same=G_EDIT&&G_EDIT.cat===cat&&G_EDIT.ci===ci;
  G_EDIT=same?null:{cat:cat,ci:ci};
  renderDragonInfo();
}
function gCloseEdit(){G_EDIT=null;renderDragonInfo();}
// 편집 칸은 PC 표 안 / 모바일 시트 안 — 한 번에 한 곳에만 그립니다.
// 두 곳에 동시에 그리면 이름 검색 드롭다운 id 가 겹쳐 모바일에서 고를 수 없습니다.
const _gMQ=window.matchMedia('(max-width:760px)');
const G_MOBILE=()=>_gMQ.matches;
if(_gMQ.addEventListener)_gMQ.addEventListener('change',()=>{if(G_EDIT)renderDragonInfo();});
// 정령 옵션 요약 칩
function gSpChips(card){
  const M={hp:'체',atk:'공',def:'방'};
  const out=(card.opts||[]).map(o=>{
    if(!o.stat)return '<span class="sp-chip none">·</span>';
    return `<span class="sp-chip ${o.stat}">${M[o.stat]||''}${o.type==='+'?'+':'%'}</span>`;
  });
  if(card.bonus)out.push(`<span class="sp-chip ${card.bonus} bn">부가</span>`);
  const nAlt=(card.altSpirits||[]).length;
  if(nAlt)out.push(`<span class="sp-chip drsp-more" title="정령 ${nAlt+1}개 중 가장 좋은 정령으로 계산">+${nAlt}</span>`);
  return `<span class="sp-chips">${out.join('')}</span>`;
}

function renderDragonInfo(){
  normalizeDragonCards();
  renderDragonCounts();
  const host=document.getElementById('dragon-split');
  if(!host)return;

  const total=DRAGON_CATS.reduce((n,c)=>n+(S.dragonCards[c]||[]).length,0);
  const isRel=G_ATTR===G_REL;
  const shown=isRel?[]:G_ATTR?[G_ATTR]:DRAGON_CATS.slice();

  const rail=`<div class="dr-rail">
    <div class="dr-rail-t">속성</div>
    <button class="dr-rail-i${G_ATTR?'':' on'}" onclick="setGAttr('')">전체<span class="n">${total}</span></button>
    ${DRAGON_CATS.map(c=>{
      const n=(S.dragonCards[c]||[]).length;
      return `<button class="dr-rail-i${G_ATTR===c?' on':''}${n?'':' off'}" onclick="setGAttr('${c}')">
        <img src="${elIcon(c)}" onerror="this.style.visibility='hidden'" alt="">${c}
        <span class="n">${n||'—'}</span></button>`;
    }).join('')}
    <div class="dr-rail-sep"></div>
    <button class="dr-rail-i${isRel?' on':''}" onclick="setGAttr(G_REL)">정령해제권</button>
  </div>`;
  // 정령해제권 탭: 드래곤에 달린 정령을 전부 예비 정령으로
  const relN=DRAGON_CATS.reduce((n,c)=>n+(S.dragonCards[c]||[]).filter(spiritHasOpt).length,0);
  const relPanel=`<div class="dr-rel">
      <strong>정령해제권을 사용한 경우에 눌러주세요</strong>
      <p>드래곤에 달린 정령 <b>${relN}개</b>를 전부 예비 정령으로 보내고, 드래곤의 정령 칸은 비워요. 드래곤 정보(이름 · 타입 · 등급)는 그대로 남아요.</p>
      <div class="dr-rel-acts"><button class="btn-gold" ${relN?'':'disabled'} onclick="releaseAllSpirits()">싹 다 예비 정령으로 보내기</button>
      <button class="btn-white" onclick="setGAttr('')">돌아가기</button></div>
    </div>`;

  const grpBar=(cat,n,mobile)=>`
    <div class="grp-bar">
      <span class="bar" style="background:${EL_DOT[cat]}"></span>
      <img src="${elIcon(cat)}" onerror="this.style.visibility='hidden'" alt="">
      <span class="nm">${cat}</span><span class="cnt">${n}마리</span>
      <span class="acts">
        ${n?`<button class="btn-red" onclick="event.stopPropagation();clearDragonCat('${cat}',event)">일괄 삭제</button>`:''}
        <button class="btn-white" onclick="event.stopPropagation();addDragonCard('${cat}',event)">＋ 추가</button>
      </span>
    </div>`;

  // PC 표
  let rows='';
  {
    shown.forEach(cat=>{
      const cards=S.dragonCards[cat]||[];
      rows+=`<tr class="grp-row"><td colspan="6">${grpBar(cat,cards.length)}</td></tr>`;
      cards.forEach((card,ci)=>{
        const open=G_EDIT&&G_EDIT.cat===cat&&G_EDIT.ci===ci;
        const url=getDragonImgUrl(card.name);
        const nameTxt=dragonDispName(card)||'용 미선택';
        const sub=[card.dtype||'', card.growth||'', (card.growth==='강림(축복)'?card.grade:'')].filter(Boolean).join(' · ');
        rows+=`<tr class="dr-row${open?' on':''}" onclick="gOpenEdit('${cat}',${ci})">
          <td class="c-bar" style="background:${EL_DOT[cat]}"></td>
          <td class="c-name"><span class="nw">
            ${url?`<img class="dr-img" src="${url}" onerror="this.style.visibility='hidden'" alt="">`:'<span class="dr-img"></span>'}
            <span class="t">${escHtml(nameTxt)}</span>
          </span></td>
          <td class="c-sub">${escHtml(sub)||'<span class="dim">—</span>'}</td>
          <td class="c-sp">${gSpChips(card)}${card.name&&!card.dtype?'<span class="warn-i">타입을 골라야 계산돼요</span>':''}</td>
          <td class="c-act">
            <button class="icon-btn red" title="삭제" onclick="event.stopPropagation();delDragonCard('${cat}',${ci})">✕</button>
          </td>
          <td class="c-caret">${open?'▴':'▾'}</td>
        </tr>`;
        if(open&&!G_MOBILE())rows+=`<tr class="dr-editrow"><td class="c-bar" style="background:${EL_DOT[cat]}"></td><td colspan="5">${gCardHtml(cat,ci)}</td></tr>`;
      });
    });
  }
  const hint=total?'':'<div class="dr-hint">아직 등록한 용이 없어요. 속성 줄의 ＋ 추가를 눌러 등록해주세요.</div>';
  const table=isRel?relPanel:hint+`<table class="dr-tbl"><tbody>${rows}</tbody></table>`;

  // 모바일 목록
  let mo='';
  {
    shown.forEach(cat=>{
      const cards=S.dragonCards[cat]||[];
      mo+=`<div class="mo-grp"><span class="bar" style="background:${EL_DOT[cat]}"></span>
        <img src="${elIcon(cat)}" onerror="this.style.visibility='hidden'" alt="">
        <span class="nm">${cat}</span><span class="cnt">${cards.length}마리</span>
        <button class="btn" onclick="addDragonCard('${cat}',event)">＋</button></div>`;
      mo+='<div class="mo-list">'+cards.map((card,ci)=>{
        const url=getDragonImgUrl(card.name);
        const sub=[card.dtype||'', card.growth||''].filter(Boolean).join(' · ');
        return `<button type="button" class="mo-row" onclick="gOpenEdit('${cat}',${ci})">
          <span class="bar" style="background:${EL_DOT[cat]}"></span>
          ${url?`<img class="dr-img" src="${url}" onerror="this.style.visibility='hidden'" alt="">`:'<span class="dr-img"></span>'}
          <span class="tx"><span class="t">${escHtml(dragonDispName(card)||'용 미선택')}</span>
            <span class="s">${escHtml(sub)||'타입을 골라야 계산돼요'}</span></span>
          ${gSpChips(card)}
        </button>`;
      }).join('')+'</div>';
    });
  }

  mo=isRel?relPanel:`<div class="dr-rel-mo"><button class="btn-white" onclick="setGAttr(G_REL)">정령해제권</button></div>`+hint+mo;

  // 모바일 편집 시트
  let sheet='';
  if(G_EDIT&&G_MOBILE()){
    const {cat,ci}=G_EDIT;
    const card=(S.dragonCards[cat]||[])[ci];
    if(card){
      const url=getDragonImgUrl(card.name);
      sheet=`<div class="dr-scrim" onclick="gCloseEdit()"></div>
        <div class="dr-sheet">
          <div class="dr-sheet-grab"></div>
          <div class="dr-sheet-hd">
            ${url?`<img class="dr-img" src="${url}" onerror="this.style.visibility='hidden'" alt="">`:'<span class="dr-img"></span>'}
            <div><div class="t">${escHtml(dragonDispName(card)||'용 미선택')}</div><div class="s">${cat}</div></div>
            <button class="icon-btn red" title="삭제" onclick="delDragonCard('${cat}',${ci});gCloseEdit()">✕</button>
          </div>
          <div class="dr-sheet-bd">${gCardHtml(cat,ci)}</div>
          <div class="dr-sheet-ft"><button class="btn-sim" onclick="gCloseEdit()">확인</button></div>
        </div>`;
    }
  }

  host.innerHTML=`<div class="dr-split">${rail}<div class="dr-main">${table}</div></div>`
    +`<div class="dr-mo">${mo}</div>`+sheet;
}

function addDragonCard(cat,ev){
  if(ev){ev.preventDefault();ev.stopPropagation();}
  normalizeDragonCards();
  S.dragonCards[cat].unshift(mkDragonCard());
  renderDragonInfo();
  qSave();
}

function delDragonCard(cat,idx){
  normalizeDragonCards();
  S.dragonCards[cat].splice(idx,1);
  renderDragonInfo();
  qSave();
}

function releaseAllSpirits(){
  normalizeDragonCards();normalizeReserves();
  const cards=DRAGON_CATS.flatMap(cat=>(S.dragonCards[cat]||[]).filter(spiritHasOpt));
  if(!cards.length)return;
  if(!confirm(`드래곤에 달린 정령 ${cards.length}개를 전부 예비 정령으로 보낼까요?`))return;
  const moved=cards.map(card=>{
    const nm=dragonDispName(card);
    const r={uid:newReserveUid(),name:nm?String(nm+' 정령').slice(0,20):'',opts:(card.opts||[]).map(o=>({stat:o?.stat||'',type:o?.type||''})),bonus:card.bonus||''};
    card.opts=[{stat:'',type:''},{stat:'',type:''},{stat:'',type:''},{stat:'',type:''}];card.bonus='';
    return r;
  });
  S.reserveSpirits.unshift(...moved);
  G_ATTR='';
  renderDragonInfo();renderReserveSpirits();qSave();
  if(typeof showToast==='function')showToast(`정령 ${moved.length}개를 예비 정령으로 보냈어요`);
}

function clearDragonCat(cat,ev){
  if(ev){ev.preventDefault();ev.stopPropagation();}
  normalizeDragonCards();
  if(!S.dragonCards[cat].length)return;
  if(!confirm(`${cat} 속성의 용 정보를 모두 삭제할까요?`))return;
  S.dragonCards[cat]=[];
  renderDragonInfo();
  qSave();
}

function resetAllDragonInfo(){
  normalizeDragonCards();
  const total=DRAGON_CATS.reduce((sum,cat)=>sum+(S.dragonCards[cat]?.length||0),0);
  if(!total)return;
  if(!confirm('내 용 정보의 모든 카드를 삭제할까요?'))return;
  S.dragonCards=mkDragonCards();
  renderDragonInfo();
  qSave();
}

function resetDragonCard(cat,idx){
  normalizeDragonCards();
  S.dragonCards[cat][idx]=mkDragonCard();
  renderDragonInfo();
  qSave();
}

function onDragonNameInput(cat,idx,val){
  normalizeDragonCards();
  S.dragonCards[cat][idx].name=val;
  qSave();
}

function applyDragonNameType(cat,idx){
  normalizeDragonCards();
  const card=S.dragonCards[cat][idx];
  const match=findDragonMatch(card.name);
  if(match){
    const attr=findDragonAttr(match.name);
    if(attr&&attr!==cat){
      card.name='';card.dtype='';
      renderDragonInfo();qSave();return;
    }
    if(!isAllowedDragon(cat,match.name)&&!isAllowedDragon(cat,card.name)){
      card.name='';card.dtype='';
      renderDragonInfo();qSave();return;
    }
    if(!isAllowedDragon(cat,card.name))card.name=match.name;
    card.dtype=match.type;
  } else if(card.name){
    card.name='';card.dtype='';
    renderDragonInfo();qSave();return;
  }
  const synced=syncDragonDupeGroupByName(card.name);
  if(match||synced)renderDragonInfo();
  warnUncheckedDragonDuplicate();
  qSave();
}

function onDragonField(cat,idx,field,val){
  normalizeDragonCards();
  const card=S.dragonCards[cat][idx];
  card[field]=val;
  if(card.growth==='진각')card.grade='진각';
  else if(!['7.0','8.0','9.0'].includes(card.grade))card.grade='7.0';
  if(field==='growth'||field==='grade')renderDragonInfo();
  qSave();
}

function onDragonDupe(cat,idx,checked){
  normalizeDragonCards();
  const card=S.dragonCards[cat][idx];
  const key=normDragonName(card?.name);
  if(checked&&key){
    card.dupe=true;
    syncDragonDupeGroupByName(card.name);
    renderDragonInfo();
    qSave();
    return;
  }
  if(!checked&&hasOtherDragonWithSameName(cat,idx)){
    alert(`동일한 용 이름 "${card.name}"이 입력되어 있습니다. 중복 개체가 아니라면 용 이름을 다르게 입력해주세요.`);
  }
  card.dupe=checked;
  qSave();
}

function onDragonOpt(cat,idx,optIdx,field,val){
  normalizeDragonCards();
  gSpTarget(S.dragonCards[cat][idx]).opts[optIdx][field]=val;
  renderDragonInfo();
  qSave();
}

function applyDragonSpiritPreset(cat,idx,presetId){
  normalizeDragonCards();
  const preset=SP_PRESETS.find(p=>p.id===presetId);
  const card=S.dragonCards[cat][idx];
  if(!preset||!card)return;
  const sp=gSpTarget(card);
  sp.opts=preset.types.map((type,i)=>({
    stat:sp.opts[i]?.stat||'',
    type
  }));
  renderDragonInfo();
  qSave();
}

function onDragonBonus(cat,idx,val){
  normalizeDragonCards();
  gSpTarget(S.dragonCards[cat][idx]).bonus=val;
  renderDragonInfo();
  qSave();
}

// ================================================================
// UI - 3vs3 세팅 버프/디버프
// ================================================================
function settingAttrOptions(v){
  return DRAGON_CATS.map(cat=>`<option value="${cat}" ${v===cat?'selected':''}>${cat}</option>`).join('');
}

function settingStatOptions(v){
  const labels={hp:'HP',atk:'ATK',def:'DEF'};
  return SKEYS.map(s=>`<option value="${s}" ${v===s?'selected':''}>${labels[s]}</option>`).join('');
}

function settingTypeOptions(v){
  return DTYPES.map(t=>`<option value="${t}" ${v===t?'selected':''}>${t.replace('형','')}</option>`).join('');
}

function settingBuffPanel(key,title){
  const cfg=S.settingBuffs[key];
  const _attrNums={'땅':11,'물':12,'불':13,'바람':14,'빛':84,'어둠':87,'황혼':487,'여명':486,'악몽':488};
  const attrImg=`https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/${_attrNums[cfg.attr]||11}.png`;
  return `
    <div class="buff-setting-panel">
      <div class="buff-setting-title">${title}</div>
      <div class="buff-setting-body">
        <div class="buff-setting-cell">
          <div class="buff-setting-lbl">속성</div>
          <select onchange="onSettingBuff('${key}','attr',this.value)">${settingAttrOptions(cfg.attr)}</select>
          <img class="buff-attr-icon" src="${attrImg}" alt="">
        </div>
        <div class="buff-setting-cell">
          <select aria-label="속성 ${title}" onchange="onSettingBuff('${key}','stat1',this.value)">${settingStatOptions(cfg.stat1)}</select>
        </div>
        <div class="buff-setting-cell">
          <div class="buff-setting-lbl">타입</div>
          <select onchange="onSettingBuff('${key}','type',this.value)">${settingTypeOptions(cfg.type)}</select>
        </div>
        <div class="buff-setting-cell">
          <select onchange="onSettingBuff('${key}','stat2',this.value)">${settingStatOptions(cfg.stat2)}</select>
        </div>
      </div>
    </div>`;
}

function renderSettingBuffs(){
  if(!S.settingBuffs)S.settingBuffs=mkSettingBuffs();
  S.settingBuffs={...mkSettingBuffs(),...S.settingBuffs};
  const el=document.getElementById('setting-buffs');
  if(!el)return;
  el.innerHTML=`<div class="buff-setting-grid">${settingBuffPanel('buff','버프')}${settingBuffPanel('debuff','디버프')}</div>`;
}

function onSettingBuff(key,field,val){
  if(!S.settingBuffs)S.settingBuffs=mkSettingBuffs();
  S.settingBuffs[key][field]=val;
  renderSettingBuffs();
  qSave();
}

// ================================================================
// UI - 컬렉션
// ================================================================
function populateColl(){
  document.getElementById('coll-hp').value=S.coll.hp||0;
  document.getElementById('coll-atk').value=S.coll.atk||0;
  document.getElementById('coll-def').value=S.coll.def||0;
}

function onColl(stat,val,el){const n=Math.max(0,parseInt(val)||0);S.coll[stat]=n;if(el&&el.value==='')el.value=0;qSave();}

function setFullCollection(){
  S.coll={hp:240,atk:60,def:60};
  populateColl();
  resetSimResult();
  qSave();
}

// ================================================================
// 탭 / 시뮬 설정 컨트롤
// ================================================================
function switchTab(t){
  if(t==='spec'){try{renderSpecView();}catch(e){}}
  ['spec','dragon','reserve','sim'].forEach(x=>{
    const c=document.getElementById('tab-'+x); if(c)c.classList.toggle('active',x===t);
    const bt=document.getElementById('tab-btn-'+x); if(bt)bt.classList.toggle('active',x===t);
  });
  const pane=document.getElementById('setpane');
  if(pane)pane.style.display=(t==='sim')?'':'none';
  if(window.UI&&UI.task&&!switchTab._q){switchTab._q=1;UI.task(t);switchTab._q=0;}
}

function setGrade(g){
  simGrade=g;
  document.querySelectorAll('#grd-grp button').forEach(b=>b.classList.toggle('active',b.textContent===g));
}

function setBuf(b){
  simBuf=b;
  document.querySelectorAll('#buf-grp button').forEach(btn=>btn.classList.toggle('active',btn.textContent===b+'버프'));
}

// ================================================================
// 시뮬레이션 엔진
// ================================================================

// 보유 젬을 풀(pool)로 변환. 각 원소: {s:스탯, lv:단계, cnt:보유수, h:체기여, a:공기여, d:방기여}
function buildPool(){
  const pool=[];
  for(const s of SKEYS)for(const lv of ownGemLvs()){
    const cnt=S.gems[s]?.[lv]||0;
    if(cnt>0)pool.push({s,lv,cnt,h:s==='hp'?GEM[lv].hp:0,a:s==='atk'?GEM[lv].atk:0,d:s==='def'?GEM[lv].def:0});
  }
  for(const s of SKEYS){
    const lv=fallbackGemLv();
    pool.push({s,lv,cnt:FALLBACK_GEM_COUNT,h:s==='hp'?GEM[lv].hp:0,a:s==='atk'?GEM[lv].atk:0,d:s==='def'?GEM[lv].def:0});
  }
  return pool;
}

// 5슬롯 젬 배분 경우의 수 열거 (백트래킹). 반환: [[각 풀 원소 사용 개수], ...]
function genAllocs(pool,slots,includePartial=false){
  const total=pool.reduce((s,g)=>s+g.cnt,0);
  const maxS=Math.min(slots,total);
  const res=[];
  const cur=new Array(pool.length).fill(0);
  function bt(i,rem){
    if(i===pool.length){if(rem===0)res.push([...cur]);return;}
    for(let k=0;k<=Math.min(pool[i].cnt,rem);k++){cur[i]=k;bt(i+1,rem-k);}
  }
  if(includePartial){
    res.push(new Array(pool.length).fill(0));
    for(let use=1;use<=maxS;use++)bt(0,use);
  }else if(maxS>0)bt(0,maxS);
  if(!res.length)res.push(new Array(pool.length).fill(0));
  return res;
}

function gemAllocKey(alloc){
  return alloc.join(',');
}

function gemAllocShape(pool,alloc){
  return SKEYS.map(stat=>alloc.reduce((sum,n,i)=>sum+(pool[i].s===stat?n:0),0)).join('/');
}

function gemAllocScore(pool,alloc){
  return alloc.reduce((sum,n,i)=>sum+n*(pool[i].h+pool[i].a+pool[i].d),0);
}

function maxGemLevel(pool,alloc){
  let max=0;
  alloc.forEach((n,i)=>{if(n>0)max=Math.max(max,pool[i].lv);});
  return max;
}

function getBaselineGemLv(stat,totalNeed=15){
  let sum=0;
  for(const lv of ownGemLvs().slice().reverse()){
    sum+=S.gems[stat]?.[lv]||0;
    if(sum>=totalNeed)return lv;
  }
  return fallbackGemLv();
}

function buildBaselineGemPool(totalNeed=15){
  return SKEYS.map(s=>{
    const lv=getBaselineGemLv(s,totalNeed);
    return {s,lv,cnt:totalNeed,h:s==='hp'?GEM[lv].hp:0,a:s==='atk'?GEM[lv].atk:0,d:s==='def'?GEM[lv].def:0};
  });
}

function allocRawToItems(pool,alloc){
  const items=[];
  alloc.forEach((k,i)=>{
    for(let n=0;n<k;n++){
      const g=pool[i];
      items.push({s:g.s,lv:g.lv,h:g.h,a:g.a,d:g.d});
    }
  });
  return items;
}

function compressGemItems(items){
  const groups=new Map();
  items.forEach(g=>{
    const key=`${g.s}|${g.lv}`;
    groups.set(key,{k:(groups.get(key)?.k||0)+1,g});
  });
  return [...groups.values()].sort((a,b)=>{
    const so=SKEYS.indexOf(a.g.s)-SKEYS.indexOf(b.g.s);
    return so||b.g.lv-a.g.lv;
  });
}

function applyGemItems(opt,items){
  let gH=0,gA=0,gD=0;
  items.forEach(g=>{gH+=g.h;gA+=g.a;gD+=g.d;});
  const c=opt._calc;
  opt.fH=calcStat(c.bh,gH,24,c.aH,c.sPct.hp,c.pH,c.sP.hp,c.sB.hp,c.coll.hp,c.netBufH??c.bufH);
  opt.fA=calcStat(c.ba,gA,6,c.aA,c.sPct.atk,c.pA,c.sP.atk,c.sB.atk,c.coll.atk,c.netBufA??c.bufA);
  opt.fD=calcStat(c.bd,gD,6,c.aD,c.sPct.def,c.pD,c.sP.def,c.sB.def,c.coll.def,c.netBufD??c.bufD);
  opt.bv=opt.fH*opt.fA*opt.fD;
  opt.alloc=compressGemItems(items);
}

function getUpgradeGemTokens(){
  const tokens=[];
  for(const s of SKEYS){
    const base=getBaselineGemLv(s);
    for(const lv of ownGemLvs().slice().reverse()){
      if(lv<=base)continue;
      const cnt=S.gems[s]?.[lv]||0;
      for(let i=0;i<cnt;i++)tokens.push({s,lv,h:s==='hp'?GEM[lv].hp:0,a:s==='atk'?GEM[lv].atk:0,d:s==='def'?GEM[lv].def:0});
    }
  }
  return tokens.sort((a,b)=>b.lv-a.lv);
}

function applyBestGemUpgrades(deck){
  deck.forEach(opt=>{opt._gemItems=allocRawToItems(opt._pool,opt.allocRaw);});
  for(const token of getUpgradeGemTokens()){
    let best=null;
    deck.forEach((opt,oi)=>{
      opt._gemItems.forEach((cur,gi)=>{
        if(cur.s!==token.s||cur.lv>=token.lv)return;
        const before=opt.bv;
        const test=[...opt._gemItems];
        test[gi]=token;
        let gH=0,gA=0,gD=0;
        test.forEach(g=>{gH+=g.h;gA+=g.a;gD+=g.d;});
        const c=opt._calc;
        const fH=calcStat(c.bh,gH,24,c.aH,c.sPct.hp,c.pH,c.sP.hp,c.sB.hp,c.coll.hp,c.netBufH??c.bufH);
        const fA=calcStat(c.ba,gA,6,c.aA,c.sPct.atk,c.pA,c.sP.atk,c.sB.atk,c.coll.atk,c.netBufA??c.bufA);
        const fD=calcStat(c.bd,gD,6,c.aD,c.sPct.def,c.pD,c.sP.def,c.sB.def,c.coll.def,c.netBufD??c.bufD);
        const bv=fH*fA*fD;
        const gain=typeof guildScore==='function'?guildScore(opt,bv)-guildScore(opt,before):bv-before;
        const bvGain=bv-before;
        if(bvGain>0&&(!best||gain>best.gain||(gain===best.gain&&bvGain>best.bvGain)))best={gain,bvGain,oi,gi,token};
      });
    });
    if(best){
      deck[best.oi]._gemItems[best.gi]=best.token;
      applyGemItems(deck[best.oi],deck[best.oi]._gemItems);
    }
  }
  deck.forEach(opt=>delete opt._gemItems);
  return deck.sort((a,b)=>typeof guildCompare==='function'?guildCompare(a,b):b.bv-a.bv);
}

function genDiverseGemAllocs(pool,slots,perShapeLimit=24){
  const all=genAllocs(pool,slots,true);
  const groups=new Map();
  all.forEach(alloc=>{
    const shape=gemAllocShape(pool,alloc);
    if(!groups.has(shape))groups.set(shape,[]);
    groups.get(shape).push(alloc);
  });
  const seen=new Set();
  const result=[];
  groups.forEach(list=>{
    list.sort((a,b)=>gemAllocScore(pool,b)-gemAllocScore(pool,a));
    const picks=[...list.slice(0,perShapeLimit)];
    ownGemLvs().slice().reverse().forEach(lv=>{
      const capped=list.find(alloc=>maxGemLevel(pool,alloc)<=lv);
      if(capped)picks.push(capped);
    });
    picks.forEach(alloc=>{
      const key=gemAllocKey(alloc);
      if(seen.has(key))return;
      seen.add(key);
      result.push(alloc);
    });
  });
  return result;
}

function optKey(opt){
  return `${opt.accId}|${opt.pendId??'none'}|${opt.enc}|${opt.allocRaw.join(',')}`;
}

function mergeOptionGroups(groups,limit){
  const seen=new Set();
  const merged=[];
  groups.forEach(group=>{
    group
      .filter(Boolean)
      .sort((a,b)=>b.bv-a.bv)
      .forEach(opt=>{
        const key=optKey(opt);
        if(seen.has(key))return;
        seen.add(key);
        merged.push(opt);
      });
  });
  return merged.sort((a,b)=>b.bv-a.bv);
}

/*
 * 최종스탯 계산 공식 (게임 수식 그대로 INT = 버림):
 *   A = base + gem + potion
 *   B = INT(A * (1 + acc% + enc%))
 *   C = INT(B * (1 + spirit%) + spiritPlus * (1 + spirit%))   ← 본체와 정령 고정값을 합쳐 한 번만 버림
 *   D = INT((C + spiritBonus) * (1 + pendant%))               ← 부가옵도 펜던트 %를 받습니다
 *   buf = bufLevel * INT(base * 0.20)                          ← 단계마다 따로 버림
 *   finalStat = D + collection + buf
 */
const INT=x=>Math.floor(x+1e-9);
function calcStat(B,G,P,AP,SP,PP,SL,SB,C,BU){
  const a=INT((B+G+P)*(1+AP));
  const b=INT(a*(1+SP)+SL*(1+SP));
  const c=INT((b+SB)*(1+PP));   // 정령 부가옵도 펜던트 %를 받는다 (인게임 검증)
  return c+C+BU;
}

// 정령 상태를 스탯별 + / % / 부가옵 기여로 변환
function procSpirit(){
  const sp=S.spirit;
  const lv=5;
  const plus={hp:0,atk:0,def:0},pct={hp:0,atk:0,def:0},bonus={hp:0,atk:0,def:0};
  for(let i=0;i<4;i++){
    if(i+1>lv)continue;
    const o=sp.opts[i];
    if(!o||!o.stat||!o.type)continue;
    if(o.type==='+')plus[o.stat]+=SP_PLUS[o.stat][i+1];
    else if(o.type==='%')pct[o.stat]+=SP_PCT[i+1];
  }
  if(sp.bonus&&SP_BONUS[sp.bonus])bonus[sp.bonus]=SP_BONUS[sp.bonus];
  return{plus,pct,bonus};
}

function getBufCombos(bufLv){
  if(bufLv===0)return[{h:0,a:0,d:0,w:1,label:'버프 없음'}];
  if(bufLv===1)return[
    {h:1,a:0,d:0,w:1/3,label:'체'},
    {h:0,a:1,d:0,w:1/3,label:'공'},
    {h:0,a:0,d:1,w:1/3,label:'방'},
  ];
  return[
    {h:2,a:0,d:0,w:1/9,label:'체+체'},
    {h:1,a:1,d:0,w:2/9,label:'체+공'},
    {h:1,a:0,d:1,w:2/9,label:'체+방'},
    {h:0,a:2,d:0,w:1/9,label:'공+공'},
    {h:0,a:1,d:1,w:2/9,label:'공+방'},
    {h:0,a:0,d:2,w:1/9,label:'방+방'},
  ];
}

function switchResTab(t){
  ['top','avg'].forEach(x=>{
    const res=document.getElementById('res-'+x);
    const btn=document.getElementById('res-tab-btn-'+x);
    if(res)res.style.display=x===t?'':'none';
    if(btn)btn.classList.toggle('active',x===t);
  });
}

const RSV_TIME_LIMIT_MS=20000; // 예비 정령 조합 탐색 시간 제한
function runSim(){
  if(document.getElementById('sim-btn').disabled)return;
  {const _e=document.getElementById('res-sec-empty');if(_e)_e.style.display='none';}
  const feather=accFeatherOn();
  const admPick=!feather&&admAccActive();
  if(admPick){const r=document.querySelector('input[name="enc-mode"][value="infinite"]');if(r)r.checked=true;}
  const encMode=feather?'infinite':document.querySelector('input[name="enc-mode"]:checked')?.value||'fixed';
  const ownedAcc=feather?accFeatherList():admPick?admAccList():S.accCards
    .map((c,i)=>({...ACC_DB.find(a=>a.n===c.name),_accId:i,_enc:encMode==='infinite'?'none':c.enchant}))
    .filter(a=>a.n);
  if(!ownedAcc.length){alert(admPick?'직접 선택한 장신구가 없습니다.':'내 스펙 탭에서 장신구를 1개 이상 추가하세요.');return;}
  const btn=document.getElementById('sim-btn');
  CalcProgress.start();
  setTimeout(async()=>{
    let completed=false;
    try{
      const excSun=false;
      const includeDebuff=document.getElementById('include-debuff')?.checked||false;
      const candidates=getSimDragonCandidates();
      if(!candidates.length)throw new Error('내 용 정보에 계산 가능한 용이 없습니다.');
      const filtered=includeDebuff?candidates:candidates.filter(d=>!isDebuffedDragon(d));
      if(!filtered.length)throw new Error('디버프를 받지 않는 용이 없습니다.');
      if(filtered.length<3)throw new Error('디버프 제외 후 계산 가능한 용이 3마리 미만입니다.');
      const reserves=activeReserveSpirits();
      const baseEnd=reserves.length?50:100;
      const score=r=>typeof guildScore==='function'?guildScore(r):r.bv;
      const tot=d=>guildDistMode()==='focus'?[...d.map(o=>score(o)).sort((x,y)=>y-x),d.reduce((t,o)=>t+o.bv,0)]:[d.reduce((t,o)=>t+score(o),0),d.reduce((t,o)=>t+o.bv,0)];
      const lexGt=(x,y)=>{for(let i=0;i<x.length;i++){if(x[i]>y[i])return true;if(x[i]<y[i])return false;}return false;};
      const runDeck=async(list,p0,p1,seed=null)=>{
        const span=(p1-p0)/100;
        if(encMode==='infinite'&&!feather){
          // 승계 가능은 보유 인챈트를 그대로 쓰는 경우도 포함한다. 보유 인챈트 기준 결과도 함께 계산해
          // 더 높은 쪽을 고르므로, 승계 가능 결과가 보유 인챈트 결과보다 낮게 나오지 않는다.
          const owned=ownedAcc.map(a=>({...a,_enc:S.accCards[a._accId]?.enchant||'none'}));
          const fixedDeck=await doSimDeck(owned,list,excSun,(p,stage)=>CalcProgress.update(p0+p*0.3*span,stage),'fixed',false,seed);
          const infDeck=await doSimDeck(ownedAcc,list,excSun,(p,stage)=>CalcProgress.update(p0+(30+p*0.7)*span,stage),'infinite',false,seed);
          return infDeck.length<3||(fixedDeck.length>=3&&lexGt(tot(fixedDeck),tot(infDeck)))?fixedDeck:infDeck;
        }
        return doSimDeck(ownedAcc,list,excSun,(p,stage)=>CalcProgress.update(p0+p*span,stage),feather?'infinite':null,false,seed);
      };
      const deck=await runDeck(filtered,0,baseEnd);
      if(deck.length<3)throw new Error('장신구/펜던트/젬 중복 제한을 만족하는 3마리 조합을 찾지 못했습니다.');
      // ── 예비 정령 ──
      // 1) 지금 추천 3마리가 기준선. 2) 용 × 예비 정령마다 상한(가장 좋은 젬을 다 받았다고 친 값)을 구해 기준선을 못 넘는 예비는 뺀다.
      // 3) 남은 예비를 그 용의 정령 후보(_alts)로 붙여 3마리 조합을 다시 탐색한다. 조합은 용 기준으로만 돌고 정령은 셋팅 후보 안에서 고른다
      //    (같은 셋팅에서 지배되는 정령은 doSimDeck에서 빠지므로 예비가 많아도 후보가 크게 늘지 않는다).
      let rsvInfo=null;
      if(reserves.length){
        const keyed=filtered.map(d=>({...d,_dk:d.uid||`${d.attr}#${d.idx}`}));
        const altOf=(d,r)=>({opts:r.opts.map(o=>({...o})),bonus:r.bonus||'',_rsv:r.uid,_rsvName:r.name,_hadSpirit:spiritHasOpt(d)});
        const allVariants=keyed.flatMap(d=>reserves.map(r=>({...d,...altOf(d,r),_alts:null})));
        const ubs=await doSimDeck(ownedAcc,[...keyed,...allVariants],excSun,(p,stage)=>CalcProgress.update(50+p*0.05,'예비 정령 후보 거르기'),encMode,true);
        const baseScores=deck.map(r=>score(r));
        const T=baseScores.reduce((t,v)=>t+v,0),T3=Math.min(...baseScores);
        const bestUB=new Map();
        ubs.forEach(u=>bestUB.set(u.dragon._dk,Math.max(bestUB.get(u.dragon._dk)||-Infinity,u.ubS)));
        const ubDesc=[...bestUB.entries()].sort((x,y)=>y[1]-x[1]);
        const others2=dk=>ubDesc.filter(([k])=>k!==dk).slice(0,2).reduce((t,[,v])=>t+v,0);
        const floorOf=dk=>guildDistMode()==='focus'?T3:T-others2(dk);
        const pass=new Set(ubs.filter(u=>u.dragon._rsv&&u.ubS>=floorOf(u.dragon._dk)-1e-9).map(u=>u.dragon._dk+'|'+u.dragon._rsv));
        const withAlts=keyed.map(d=>({...d,_minUbS:floorOf(d._dk),_alts:[...(d._alts||[]),...reserves.filter(r=>pass.has(d._dk+'|'+r.uid)).map(r=>altOf(d,r))]}));
        const liveCount=withAlts.filter(d=>d._alts.some(a=>a._rsv)).length;
        let rsvDeck=null,searched=1;
        if(liveCount){
          // 승계 가능이면 승계 가능 한 번만 돈다 (인챈트를 고를 수 있는 쪽이 보유 인챈트 경우를 포함한다).
          // 시간 제한 안에 다 못 보면 그때까지 찾은 최고 조합을 쓰고, 확인한 비율을 함께 보여준다
          const d2=await doSimDeck(ownedAcc,withAlts,excSun,(p,stage)=>CalcProgress.update(55+p*0.45,'예비 정령 조합 탐색'),encMode,false,deck,performance.now()+RSV_TIME_LIMIT_MS);
          searched=d2.searched??1;
          if(d2.length>=3&&d2.some(r=>r.dragon._rsv)&&lexGt(tot(d2),tot(deck)))rsvDeck=d2;
        }
        // 예비 정령마다 타입별 '원래 비밸': 9.0 · 내 장비로 6타입 × 2단계 버프 조합에 달았을 때 타입별 가장 높은 비밸
        // (한 마리만 계산하므로 가장 좋은 젬을 다 받은 값이 그대로 실제 최댓값이다)
        const origin={};
        if(rsvDeck){
          for(const r of reserves.filter(r=>rsvDeck.some(o=>o.dragon._rsv===r.uid))){
            const pseudo=DTYPES.flatMap(dtype=>getBufCombos(2).map(c=>({uid:'',name:'',attr:'',dtype,grade:'9.0',growth:'강림(축복)',opts:r.opts,bonus:r.bonus||'',_buff:{hp:c.h,atk:c.a,def:c.d},_lbl:c.label})));
            const res=await doSimDeck(ownedAcc,pseudo,excSun,()=>{},encMode,true);
            // 타입마다 가장 높은 버프 조합 하나씩
            const byType=DTYPES.map(dtype=>res.filter(u=>u.dragon.dtype===dtype).reduce((b,u)=>!b||u.ub>b.ub?u:b,null)).filter(Boolean);
            if(byType.length)origin[r.uid]=byType.map(u=>({dtype:u.dragon.dtype,label:u.dragon._lbl,bv:u.ub}));
          }
        }
        rsvInfo={deck:rsvDeck,checked:liveCount,total:keyed.length,origin,searched};
      }
      renderResDeck(deck,includeDebuff?0:candidates.length-filtered.length);
      const rsec=document.getElementById('res-reserve-sec');
      if(rsec){
        rsec.style.display=rsvInfo?'':'none';
        if(rsvInfo&&typeof renderReserveDeck==='function')renderReserveDeck(deck,rsvInfo);
      }
      const rs=document.getElementById('res-sec');
      rs.style.display='';
      rs.scrollIntoView({behavior:'smooth',block:'start'});
      completed=true;
      await afterSimComplete(deck);
    }catch(e){console.error(e);alert('오류: '+e.message);}
    CalcProgress.finish(completed);
  },20);
}

// 옵션이 같은 펜던트는 한 종류로 묶고 보유 개수(_pendCnt)로 관리한다.
// 같은 펜던트를 여러 개 넣어도 후보가 복제되어 탐색 상한을 채우지 않게 하기 위함.
function pendSig(p){
  const mo=p.type==='태양'?3:p.type==='달'?2:1;
  return p.type+'|'+(p.options||[]).slice(0,mo).map(o=>o&&o.stat?o.stat+':'+(Number(o.val)||0):'-').sort().join(',');
}
function getPends(excSun){
  const kinds=new Map();
  (S.pendants||[]).forEach(p=>{
    if(!p||(excSun&&p.type==='태양'))return;
    const k=pendSig(p);
    if(kinds.has(k))kinds.get(k)._pendCnt++;
    else kinds.set(k,{...p,_pendId:k,_pendCnt:1});
  });
  return [null,...kinds.values()];
}

// 같은 장신구(이름·인챈트 동일)도 한 종류로 묶고 개수(_accCnt)로 관리한다.
function groupOwnedAcc(list){
  const kinds=new Map();
  list.forEach(a=>{
    const k=a.n+'|'+(a._enc||'none');
    if(kinds.has(k))kinds.get(k)._accCnt++;
    else kinds.set(k,{...a,_accId:k,_accCnt:1});
  });
  return [...kinds.values()];
}

function calcPendPct(pend){
  let pH=0,pA=0,pD=0;
  if(pend){
    const mo=pend.type==='태양'?3:pend.type==='달'?2:1;
    pend.options.slice(0,mo).forEach(o=>{
      if(!o||!o.stat)return;
      const v=(o.val||0)/100;
      if(o.stat==='hp')pH+=v;else if(o.stat==='atk')pA+=v;else pD+=v;
    });
  }
  return{pH,pA,pD};
}

function procSpiritFrom(sp){
  const plus={hp:0,atk:0,def:0},pct={hp:0,atk:0,def:0},bonus={hp:0,atk:0,def:0};
  const opts=sp?.opts||[];
  for(let i=0;i<4;i++){
    const o=opts[i];
    if(!o||!o.stat||!o.type)continue;
    if(o.type==='+')plus[o.stat]+=SP_PLUS[o.stat][i+1];
    else if(o.type==='%')pct[o.stat]+=SP_PCT[i+1];
  }
  if(sp?.bonus&&SP_BONUS[sp.bonus])bonus[sp.bonus]=SP_BONUS[sp.bonus];
  return{plus,pct,bonus};
}

function getSimDragonCandidates(){
  normalizeDragonCards();
  const dragons=[];
  DRAGON_CATS.forEach(attr=>{
    (S.dragonCards?.[attr]||[]).forEach((card,idx)=>{
      if(!card.name||!card.dtype||!BASE[card.grade]?.[card.dtype])return;
      // 추가 정령은 이 드래곤만 쓰는 정령 후보(_alts)로 넘긴다 (정령 1 = 카드 본체)
      const alts=(card.altSpirits||[]).filter(spiritHasOpt).map((a,i)=>({opts:a.opts.map(o=>({...o})),bonus:a.bonus||'',_altNo:(card.altSpirits.indexOf(a))+2}));
      dragons.push({...card,attr,idx,_alts:alts.length?alts:null});
    });
  });
  return dragons;
}

function receivesWeeklyEffect(dragon,cfg){
  if(!dragon||!cfg)return false;
  return dragon.attr===cfg.attr||dragon.dtype===cfg.type;
}

function isDebuffedDragon(dragon){
  return receivesWeeklyEffect(dragon,S.settingBuffs?.debuff);
}

function getDragonBuffCounts(dragon){
  if(dragon?._buff)return {...dragon._buff}; // 예비 정령 '원래 최적' 계산용 가상 용
  const counts={hp:0,atk:0,def:0};
  if(COLO)return counts; // 콜로세움: 주간 버프 없음
  const cfg=S.settingBuffs?.buff;
  if(!dragon||!cfg)return counts;
  if(dragon.attr===cfg.attr&&counts[cfg.stat1]!=null)counts[cfg.stat1]++;
  if(dragon.dtype===cfg.type&&counts[cfg.stat2]!=null)counts[cfg.stat2]++;
  return counts;
}

function getDragonDebuffCounts(dragon){
  const counts={hp:0,atk:0,def:0};
  if(dragon?._buff||COLO)return counts;
  const cfg=S.settingBuffs?.debuff;
  if(!dragon||!cfg)return counts;
  if(dragon.attr===cfg.attr&&counts[cfg.stat1]!=null)counts[cfg.stat1]++;
  if(dragon.dtype===cfg.type&&counts[cfg.stat2]!=null)counts[cfg.stat2]++;
  return counts;
}

// ================================================================
// 3마리 덱 탐색 (상한 기반 분기 한정)
// 1) 용마다 장신구 × 인챈트 × 펜던트 × 젬 개수 분배(체/공/방 합 5) 후보를 전부 만든다.
//    이때 젬은 "그 스탯의 보유 젬 중 가장 높은 것부터 쓴다"고 가정한 값 = 실제로 낼 수 있는 값의 상한.
// 2) 상한 높은 순으로 3마리 조합을 탐색하고, 조합마다 공용 젬 주머니에서 실제 젬을 나눠 정확한 값을 계산한다.
// 3) 남은 자리를 전부 상한으로 채워도 현재 1등을 못 넘을 때만 건너뛴다 → 1등이 될 수 있는 조합은 잘리지 않는다.
// 후보 개수 상한이 없으므로 장신구·펜던트·젬을 추가해도 결과가 내려가지 않는다.
// ================================================================
// 분배 방식: even(균등분배, 3마리 합계 최대) / focus(몰빵, 1등→2등→3등 순서로 최대)
const guildDistMode=()=>document.getElementById('guild-dist')?.value||'even';
const GEM_SHAPES=(()=>{const r=[];for(let h=0;h<=5;h++)for(let a=0;a<=5-h;a++)r.push([h,a,5-h-a]);return r;})();

// 스탯별 보유 젬을 높은 단계부터 15개까지 나열 (모자라면 폴백 젬으로 채움)
function buildGemStock(){
  const stock={};
  for(const s of SKEYS){
    const list=[];
    for(const lv of ownGemLvs().slice().reverse()){
      const cnt=Math.min(15,S.gems[s]?.[lv]||0);
      for(let i=0;i<cnt&&list.length<15;i++)list.push(lv);
    }
    while(list.length<15)list.push(fallbackGemLv());
    const items=list.map(lv=>({s,lv,h:s==='hp'?GEM[lv].hp:0,a:s==='atk'?GEM[lv].atk:0,d:s==='def'?GEM[lv].def:0}));
    const val=items.map(g=>g.h+g.a+g.d);
    const pre=[0];val.forEach(v=>pre.push(pre[pre.length-1]+v));
    stock[s]={items,pre};
  }
  return stock;
}

function guildOptStats(c,gH,gA,gD){
  const fH=calcStat(c.bh,gH,24,c.aH,c.sPct.hp,c.pH,c.sP.hp,c.sB.hp,c.coll.hp,c.netBufH);
  const fA=calcStat(c.ba,gA,6,c.aA,c.sPct.atk,c.pA,c.sP.atk,c.sB.atk,c.coll.atk,c.netBufA);
  const fD=calcStat(c.bd,gD,6,c.aD,c.sPct.def,c.pD,c.sP.def,c.sB.def,c.coll.def,c.netBufD);
  return {fH,fA,fD,bv:fH*fA*fD};
}

// 3마리(젬 개수 분배 고정)에 공용 젬을 실제로 나눠 준다.
// 스탯별로 필요한 개수만큼 높은 젬부터 꺼내고, 기준(가장 낮은 젬)으로 채운 뒤 높은 젬을 이득이 가장 큰 용에게 하나씩 준다.
function assignTripleGems(deck,stock,score,refineFloor=-Infinity){
  const items=deck.map(()=>[]);
  const tokens=[];
  for(const s of SKEYS){
    const si=SKEYS.indexOf(s);
    const need=deck.reduce((t,o)=>t+o.shape[si],0);
    if(!need)continue;
    const top=stock[s].items.slice(0,need);
    const low=top[need-1];
    deck.forEach((o,di)=>{for(let k=0;k<o.shape[si];k++)items[di].push(low);});
    top.forEach(g=>{if(g.lv!==low.lv)tokens.push(g);});
  }
  const sums=items.map(list=>{let h=0,a=0,d=0;list.forEach(g=>{h+=g.h;a+=g.a;d+=g.d;});return [h,a,d];});
  const cur=deck.map((o,di)=>guildOptStats(o._calc,...sums[di]));
  tokens.sort((x,y)=>(y.h+y.a+y.d)-(x.h+x.a+x.d));
  for(const t of tokens){
    let best=null;
    deck.forEach((o,di)=>{
      const gi=items[di].findIndex(g=>g.s===t.s&&(g.h+g.a+g.d)<(t.h+t.a+t.d)&&!g._up);
      if(gi<0)return;
      const old=items[di][gi];
      const ns=[sums[di][0]-old.h+t.h,sums[di][1]-old.a+t.a,sums[di][2]-old.d+t.d];
      const r=guildOptStats(o._calc,...ns);
      const gain=score(o,r.bv)-score(o,cur[di].bv),bvGain=r.bv-cur[di].bv;
      if(!best||gain>best.gain||(gain===best.gain&&bvGain>best.bvGain))best={di,gi,ns,r,gain,bvGain};
    });
    if(!best)continue;
    items[best.di][best.gi]={...t,_up:true};
    sums[best.di]=best.ns;cur[best.di]=best.r;
  }
  // 정밀 분배는 결과를 아주 조금(보통 0.01% 미만) 올리므로, 현재 1등과 1% 이상 차이 나는 조합은 건너뛴다.
  const roughTotal=deck.reduce((t,o,di)=>t+score(o,cur[di].bv),0);
  const refine=roughTotal>=refineFloor;
  // 스탯 하나씩, 그 스탯 젬을 3마리에게 나누는 모든 경우를 따져 가장 좋은 분배로 바꾼다 (다른 스탯은 고정).
  // 젬 하나씩 맞바꾸면 소수점 버림 때문에 놓치는 분배까지 찾는다. 더 안 오를 때까지 반복.
  for(let round=0;refine&&round<4;round++){
    let improved=false;
    for(let si=0;si<3;si++){
      const st=SKEYS[si];
      const ks=deck.map(o=>o.shape[si]);
      const need=ks[0]+ks[1]+ks[2];
      if(!need||ks.filter(k=>k>0).length<2)continue;
      const top=stock[st].items.slice(0,need);
      const lvs=[];top.forEach(g=>{const l=lvs.find(x=>x.g.lv===g.lv);if(l)l.n++;else lvs.push({g,n:1});});
      if(lvs.length<2)continue;
      const val=lvs.map(l=>l.g.h+l.g.a+l.g.d);
      const own=deck.map((o,di)=>items[di].filter(g=>g.s===st).reduce((t,g)=>t+g.h+g.a+g.d,0));
      const baseSum=deck.map((o,di)=>{const v=[...sums[di]];v[si]-=own[di];return v;});
      const memo=[new Map(),new Map(),new Map()];
      const evalSum=(di,x)=>{
        let m=memo[di].get(x);
        if(!m){const v=[...baseSum[di]];v[si]+=x;const r=guildOptStats(deck[di]._calc,...v);m={r,sc:score(deck[di],r.bv)};memo[di].set(x,m);}
        return m;
      };
      const curTotal=deck.reduce((t,o,di)=>t+score(o,cur[di].bv),0);
      let best=null;
      const left=lvs.map(l=>l.n);
      const pick=[[],[],[]];
      const rec=(di,li,remK,acc)=>{
        if(di===3){
          const m0=evalSum(0,acc[0]),m1=evalSum(1,acc[1]),m2=evalSum(2,acc[2]);
          const tot=m0.sc+m1.sc+m2.sc;
          if(!best||tot>best.tot)best={tot,rs:[m0.r,m1.r,m2.r],pick:pick.map(p=>[...p])};
          return;
        }
        if(li===lvs.length){if(remK===0)rec(di+1,0,ks[di+1]??0,acc);return;}
        const maxN=Math.min(left[li],remK);
        for(let n=di===2?Math.min(left[li],remK):0;n<=maxN;n++){
          if(di===2&&n!==left[li])break;
          left[li]-=n;pick[di][li]=n;acc[di]+=n*val[li];
          rec(di,li+1,remK-n,acc);
          acc[di]-=n*val[li];left[li]+=n;
        }
        pick[di][li]=0;
      };
      rec(0,0,ks[0],[0,0,0]);
      if(best&&best.tot>curTotal+1e-9){
        deck.forEach((o,di)=>{
          const others=items[di].filter(g=>g.s!==st);
          const mine=[];lvs.forEach((l,li)=>{for(let n=0;n<(best.pick[di][li]||0);n++)mine.push(l.g);});
          items[di]=[...others,...mine];
          const v=[...baseSum[di]];v[si]+=mine.reduce((t,g)=>t+g.h+g.a+g.d,0);
          sums[di]=v;cur[di]=best.rs[di];
        });
        improved=true;
      }
    }
    if(!improved)break;
  }
  let total=0,bvSum=0;
  const out=deck.map((o,di)=>{
    const r=cur[di];total+=score(o,r.bv);bvSum+=r.bv;
    return {...o,...r,alloc:compressGemItems(items[di].map(({_up,...g})=>g))};
  });
  return {total,bvSum,out};
}

// 예비 정령 계산: 같은 용(원래 정령/예비 정령 버전)은 한 번만, 같은 예비 정령도 한 마리에만
function sameDragonSlot(x,y){
  return (!!x._dk&&x._dk===y._dk)||(!!x._rsv&&x._rsv===y._rsv);
}
function guildPairOk(a,b){
  if(sameDragonSlot(a.dragon,b.dragon))return false;
  if(a.accId===b.accId&&a.accCnt<2)return false;
  if(a.pendId!=null&&a.pendId===b.pendId&&a.pendCnt<2)return false;
  return true;
}
function guildTripleOk(a,b,c){
  if(!guildPairOk(a,c)||!guildPairOk(b,c))return false;
  if(a.accId===b.accId&&b.accId===c.accId&&c.accCnt<3)return false;
  if(c.pendId!=null&&a.pendId===b.pendId&&b.pendId===c.pendId&&c.pendCnt<3)return false;
  return true;
}

// 콜로: 계산에 영향을 주는 값이 같은 드래곤은 같은 묶음 (자리별 속성을 쓰면 속성도 포함)
function coloClassKey(d){
  const sl=typeof coloSlots==='function'?coloSlots():null;
  return JSON.stringify([d.grade,d.dtype,(d.opts||[]).map(o=>[o.stat,o.type]),d.bonus||'',(d._alts||[]).map(a=>[(a.opts||[]).map(o=>[o.stat,o.type]),a.bonus||'']),sl?d.attr:'']);
}
// 콜로: 같은 드래곤·같은 정령·같은 젬 개수 분배에서 장신구(+인챈트)%와 펜던트%가 체·공·방 모두 낮거나 같은 셋팅은
// 그보다 좋은 셋팅으로 바꿔도 손해가 없다. 다만 다른 두 마리가 장신구·펜던트를 2개씩 가져갈 수 있으므로,
// 그래도 남는 더 좋은 셋팅이 확실히 있을 때만 뺀다 → 결과는 그대로, 후보만 줄어든다
function pruneDominatedOptions(options){
  const groups=new Map();
  for(const o of options){
    let m=groups.get(o.dragon);if(!m){m=new Map();groups.set(o.dragon,m);}
    const k=o.shape.join(',');let g=m.get(k);if(!g){g=[];m.set(k,g);}g.push(o);
  }
  const keep=[];
  for(const m of groups.values())for(const g of m.values()){
    const v=g.map(o=>{const c=o._calc;return [c.aH,c.aA,c.aD,c.pH,c.pA,c.pD];});
    for(let x=0;x<g.length;x++){
      const X=v[x],doms=[];
      for(let y=0;y<g.length;y++){
        if(y===x)continue;
        const Y=v[y];let ge=true,gt=false;
        for(let t=0;t<6;t++){if(Y[t]<X[t]-1e-12){ge=false;break;}if(Y[t]>X[t]+1e-12)gt=true;}
        if(ge&&(gt||y<x))doms.push(g[y]);
      }
      if(!doms.length||!safeDominated(doms))keep.push(g[x]);
    }
  }
  return keep;
}
function safeDominated(doms){
  // 장신구·펜던트 개수가 3개 이상이면 다른 두 마리가 가져가도 남는다
  if(doms.some(d=>(d.accCnt||1)>=3&&(d.pendId==null||(d.pendCnt||1)>=3)))return true;
  // 장신구·펜던트가 서로 다른 지배 셋팅이 5개면, 다른 두 마리가 무엇을 가져가도 하나는 남는다
  const ua=new Set(),up=new Set();let n=0;
  for(const d of doms){
    if(ua.has(d.accId)||(d.pendId!=null&&up.has(d.pendId)))continue;
    ua.add(d.accId);if(d.pendId!=null)up.add(d.pendId);
    if(++n>=5)return true;
  }
  return false;
}

// 콜로세움 솔로: 한 마리만 쓰므로 젬은 스탯마다 가장 높은 것부터 다 받는다 → 상한(ub)이 곧 실제 값.
// 후보는 용마다 점수 높은 순으로 정렬돼 있으니 각 용의 첫 후보 중 가장 높은 하나를 고른다.
function soloPick(sets,stock){
  let best=null;
  for(const set of sets){
    const o=set.options[0];
    if(o&&(!best||o.ubS>best.ubS+1e-9||(Math.abs(o.ubS-best.ubS)<=1e-9&&o.ub>best.ub)))best=o;
  }
  if(!best)return [];
  const r=guildOptStats(best._calc,stock.hp.pre[best.shape[0]],stock.atk.pre[best.shape[1]],stock.def.pre[best.shape[2]]);
  const items=[];
  SKEYS.forEach((s,si)=>{for(let k=0;k<best.shape[si];k++)items.push(stock[s].items[k]);});
  return [{...best,...r,alloc:compressGemItems(items)}];
}

// 몰빵: 1등 드래곤 점수를 최대로 → 그 안에서 2등 최대 → 3등 최대 (사전식).
// 1등은 젬 주머니에서 가장 높은 젬부터 가져가고, 2등은 남은 것 중 가장 높은 것, 3등은 그 나머지를 쓴다.
function focusDeck(sets,stock,score){
  const take=(st,usage)=>{
    // usage: [{s:0..2,k}] 이미 쓴 개수 → 남은 젬 목록과 누적합
    const rest={};
    SKEYS.forEach((s,si)=>{
      const used=usage.reduce((t,u)=>t+u[si],0);
      const items=stock[s].items.slice(used);
      const pre=[0];items.forEach(g=>pre.push(pre[pre.length-1]+g.h+g.a+g.d));
      rest[s]={items,pre};
    });
    return rest;
  };
  const evalWith=(o,rest)=>{
    for(let si=0;si<3;si++)if(o.shape[si]>rest[SKEYS[si]].items.length)return null;
    const r=guildOptStats(o._calc,rest.hp.pre[o.shape[0]],rest.atk.pre[o.shape[1]],rest.def.pre[o.shape[2]]);
    return {r,sc:score(o,r.bv)};
  };
  const accOk=(o,picked)=>{
    let a=1,p=1;
    for(const q of picked){
      if(o.dragon._rsv&&q.dragon._rsv===o.dragon._rsv)return false; // 같은 예비 정령은 한 마리만
      if(q.accId===o.accId&&++a>o.accCnt)return false;
      if(o.pendId!=null&&q.pendId===o.pendId&&++p>o.pendCnt)return false;
    }
    return true;
  };
  const better=(x,y)=>!y||x.sc>y.sc+1e-9||(Math.abs(x.sc-y.sc)<=1e-9&&x.r.bv>y.r.bv);
  const same=(x,y)=>Math.abs(x.sc-y.sc)<=1e-9&&x.r.bv===y.r.bv;
  // 한 단계: 아직 안 뽑힌 용들 중 최고 점수 후보 전부(동점 포함)
  const bestStep=(picked,rest)=>{
    let top=null,list=[];
    const usedDragons=new Set(picked.map(p=>p.dragon));
    for(const set of sets){
      if(usedDragons.has(set.dragon)||picked.some(p=>sameDragonSlot(p.dragon,set.dragon)))continue;
      if(COLO&&typeof coloPickOk==='function'&&!coloPickOk([...picked.map(p=>p.dragon),set.dragon],sets.map(x=>x.dragon)))continue; // 콜로 태그 자리별 속성
      for(const o of set.options){
        if(top&&o.ubS<top.sc-1e-9)break; // 상한이 현재 최고보다 낮으면 이 용은 더 볼 필요 없음
        if(!accOk(o,picked))continue;
        const v=evalWith(o,rest);if(!v)continue;
        const cand={o,...v};
        if(better(cand,top)){top=cand;list=[cand];}
        else if(same(cand,top))list.push(cand);
      }
    }
    return list;
  };
  let best=null;
  const usageOf=o=>o.shape;
  for(const c1 of bestStep([],take(stock,[]))){
    const rest1=take(stock,[usageOf(c1.o)]);
    for(const c2 of bestStep([c1.o],rest1)){
      const rest2=take(stock,[usageOf(c1.o),usageOf(c2.o)]);
      for(const c3 of bestStep([c1.o,c2.o],rest2)){
        const key=[c1.sc,c2.sc,c3.sc],bvs=c1.r.bv+c2.r.bv+c3.r.bv;
        const cmp=!best?1:(key[0]-best.key[0]||key[1]-best.key[1]||key[2]-best.key[2]||bvs-best.bvs);
        if(cmp>1e-9)best={key,bvs,picks:[c1,c2,c3],rests:[take(stock,[]),rest1,rest2]};
      }
    }
  }
  if(!best)return [];
  return best.picks.map((c,i)=>{
    const rest=best.rests[i],items=[];
    SKEYS.forEach((s,si)=>{for(let k=0;k<c.o.shape[si];k++)items.push(rest[s].items[k]);});
    return {...c.o,...c.r,alloc:compressGemItems(items)};
  });
}

async function doSimDeck(ownedAcc,dragons,excSun,onProgress=()=>{},encModeOverride=null,ubOnly=false,seedDeck=null,deadline=0){
  ownedAcc=groupOwnedAcc(ownedAcc);
  const stock=buildGemStock();
  const pends=getPends(excSun);
  const coll=S.coll;
  const encMode=encModeOverride||document.querySelector('input[name="enc-mode"]:checked')?.value||'fixed';
  const score=(o,bv)=>typeof guildScore==='function'?guildScore(o,bv):bv;
  const minGemVal={};SKEYS.forEach(s=>{const it=stock[s].items[14];minGemVal[s]=it.h+it.a+it.d;});
  // 점수(비밸 또는 TAR)가 비밸 1 늘 때 최소 몇 오르는지 (TAR은 구간별 기울기, 하한 0)
  const scoreSlopeMin=(o,minBv)=>{
    if(typeof guildPriority==='undefined'||guildPriority!=='tar')return 1;
    const M=(TAR_M[o.dragon.dtype]||{})[tarLabel(o.buff)];
    if(!M)return 0;
    return minBv/M>0.5?100/M:0;
  };
  // 3마리가 같은 상위 젬을 동시에 가정한 만큼 상한에서 빼는 값 (항상 실제 손실 이하)
  // (용 2마리만 봐도 성립: 셋째가 젬을 더 가져가면 겹침은 늘기만 한다)
  const lossLB=list=>{
    let loss=0;
    for(let si=0;si<3;si++){
      const pre=stock[SKEYS[si]].pre;
      let need=0,D=0,m=Infinity,slack=0;
      for(const o of list){const k=o.shape[si];need+=k;D+=pre[k];if(k)m=Math.min(m,o.mult[si]*o.lossK[si]);slack+=5*o.lossK[si];}
      if(!need)continue;
      D-=pre[need];
      if(D>0)loss+=Math.max(0,m*D-slack);
    }
    return loss;
  };
  const sets=[];
  let lastYield=performance.now();
  onProgress(0,'장비 조합 계산');await new Promise(r=>setTimeout(r,0));

  // 예비 정령(dragon._alts): 같은 장비 셋팅(장신구·인챈트·펜던트·젬 배분)에서는 정령만 다르다.
  // 그 셋팅에서 어떤 젬 단계로도 다른 정령보다 낮거나 같은 정령은, 원래 정령에 지배되거나 남겨둔 예비 3개 이상에 지배되면 후보에서 뺀다.
  // 3마리 조합에서 다른 두 마리가 예비를 하나씩 가져가도 같은 장비·젬으로 바꿔 낄 정령이 남으므로 최적은 그대로다.
  const gLo=SKEYS.map(k=>{const it=stock[k].items[stock[k].items.length-1];return it.h+it.a+it.d;});
  const POT=[24,6,6];
  const statPre=(sp,si,a,m,C)=>{const k=SKEYS[si];return ((a+sp.plus[k])*(1+sp.pct[k])+sp.bonus[k])*m+C;};
  for(let di=0;di<dragons.length;di++){
    const dragon=dragons[di];
    const spirits=[{dr:dragon,sp:procSpiritFrom(dragon)}].concat((dragon._alts||[]).map(alt=>{const dr={...dragon,...alt,_alts:null};return {dr,sp:procSpiritFrom(dr)};}));
    const bs=BASE[dragon.grade][dragon.dtype];
    const bh=bs.hp,ba=bs.atk,bd=bs.def;
    const buff=getDragonBuffCounts(dragon),debuff=getDragonDebuffCounts(dragon);
    const bufH=buff.hp*Math.floor(bh*.2+1e-9),bufA=buff.atk*Math.floor(ba*.2+1e-9),bufD=buff.def*Math.floor(bd*.2+1e-9);
    const debufH=debuff.hp*Math.floor(bh*.2+1e-9),debufA=debuff.atk*Math.floor(ba*.2+1e-9),debufD=debuff.def*Math.floor(bd*.2+1e-9);
    const netBufH=bufH-debufH,netBufA=bufA-debufA,netBufD=bufD-debufD;
    const Cst=[coll.hp+netBufH,coll.atk+netBufA,coll.def+netBufD],B3=[bh,ba,bd];
    const minUbS=dragon._minUbS;
    const options=[];
    let ubMaxS=-Infinity,ubMax=-Infinity;
    for(const acc of ownedAcc){
      const encs=encMode==='infinite'?['hp','atk','def']:[acc._enc||'none'];
      for(const enc of encs){
        const aH=acc.hp+(enc==='hp'?.21:0),aA=acc.atk+(enc==='atk'?.21:0),aD=acc.def+(enc==='def'?.21:0);
        const AP=[aH,aA,aD];
        for(const pend of pends){
          const {pH,pA,pD}=calcPendPct(pend);
          const M=[1+pH,1+pA,1+pD];
          // _calc는 젬 배분(shape)과 무관하므로 정령마다 한 번만 만든다 (메모리 절약)
          const spCalcs=spirits.map(({dr,sp})=>({dr,sp,_calc:{bh,ba,bd,aH,aA,aD,pH,pA,pD,sPct:sp.pct,sP:sp.plus,sB:sp.bonus,coll,bufH,bufA,bufD,debufH,debufA,debufD,netBufH,netBufA,netBufD},
            mult:[(1+aH)*(1+sp.pct.hp)*(1+pH),(1+aA)*(1+sp.pct.atk)*(1+pA),(1+aD)*(1+sp.pct.def)*(1+pD)]}));
          for(const shape of GEM_SHAPES){
            const cands=[];
            for(const {dr,sp,_calc,mult} of spCalcs){
              const r=guildOptStats(_calc,stock.hp.pre[shape[0]],stock.atk.pre[shape[1]],stock.def.pre[shape[2]]);
              const ubS=score({dragon:dr,buff,debuff},r.bv);
              if(minUbS!=null&&ubS<minUbS-1e-9)continue; // 상한으로도 기준선에 못 미침
              if(ubOnly){ // 상한만 필요: 셋팅을 쌓아두지 않고 최댓값만 갱신 (예비 정령이 많을 때 메모리 폭증 방지)
                if(ubS>ubMaxS)ubMaxS=ubS;
                if(r.bv>ubMax)ubMax=r.bv;
                continue;
              }
              cands.push({dr,sp,_calc,mult,r,ubS});
            }
            if(!cands.length)continue;
            let kept=cands;
            if(cands.length>1){
              // 이 셋팅에서 정령 전 스탯 범위 (가장 낮은 젬 ~ 가장 높은 젬)
              const aR=[0,1,2].map(si=>[Math.floor((B3[si]+shape[si]*gLo[si]+POT[si])*(1+AP[si])+1e-9),Math.floor((B3[si]+stock[SKEYS[si]].pre[shape[si]]+POT[si])*(1+AP[si])+1e-9)]);
              const dom=(X,Y)=>{ // 정령 X가 정령 Y를 지배 (버림 오차는 X에서 3을 빼서 안전하게)
                let prod=1;
                for(let si=0;si<3;si++){
                  let mn=Infinity;
                  for(const a of aR[si]){const y=statPre(Y,si,a,M[si],Cst[si]);if(y<=0)return false;mn=Math.min(mn,(statPre(X,si,a,M[si],Cst[si])-3)/y);}
                  if(mn<=0)return false;prod*=mn;
                }
                return prod>=1;
              };
              cands.sort((x,y)=>y.r.bv-x.r.bv);
              const ownSp=spirits[0].sp;kept=[];
              // 이 드래곤 자신의 정령(정령 1 + 추가 정령)은 다른 용이 가져갈 수 없으므로, 그중 하나에 지배되면 빼도 된다
              const ownC=cands.filter(c=>!c.dr._rsv);
              const ownDom=c=>ownC.some(q=>q!==c&&dom(q.sp,c.sp));
              for(const c of cands){
                if(!c.dr._rsv&&ownC.length>1&&ownDom(c))continue;
                if(c.dr._rsv){
                  if(dom(ownSp,c.sp)||ownDom(c))continue;
                  let n=0;for(const q of kept)if(q.dr._rsv&&dom(q.sp,c.sp)&&++n>=3)break;
                  if(n>=3)continue;
                }
                kept.push(c);
              }
            }
            for(const c of kept){
              // 셋팅 하나당 객체 하나 (스프레드 복사 없이 고정 모양으로 만들고, mult·_calc는 정령별로 공유) — 메모리 절약
              const o={dragon:c.dr,buff,debuff,accN:acc.n,accId:acc._accId,accCnt:acc._accCnt||1,enc,pend,pendId:pend?pend._pendId:null,pendCnt:pend?pend._pendCnt||1:0,_calc:c._calc,shape,ub:c.r.bv,ubS:c.ubS,lossK:null,mult:c.mult};
              // 가장 낮은 젬만 받았을 때의 스탯 → 젬을 덜 받았을 때 줄어드는 양의 하한 계산에 사용
              const lo=guildOptStats(c._calc,shape[0]*minGemVal.hp,shape[1]*minGemVal.atk,shape[2]*minGemVal.def);
              const sl=scoreSlopeMin(o,lo.bv);
              o.lossK=[lo.fA*lo.fD*sl,lo.fH*lo.fD*sl,lo.fH*lo.fA*sl];
              options.push(o);
            }
          }
        }
      }
    }
    if(COLO&&!ubOnly&&options.length>1){const kept=pruneDominatedOptions(options);options.length=0;for(const o of kept)options.push(o);}
    if(ubOnly){if(ubMaxS>-Infinity)sets.push({dragon,ubS:ubMaxS,ub:ubMax});}
    else{
      options.sort((x,y)=>y.ubS-x.ubS||y.ub-x.ub);
      if(options.length)sets.push({dragon,options});
    }
    if(performance.now()-lastYield>=100){onProgress(20*(di+1)/dragons.length,'장비 조합 계산');await CalcProgress.yield();lastYield=performance.now();}
  }
  if(ubOnly)return sets.sort((x,y)=>y.ubS-x.ubS);
  sets.sort((x,y)=>y.options[0].ubS-x.options[0].ubS);

  if(COLO&&typeof coloSolo==='function'&&coloSolo()){onProgress(60,'최고 1마리 찾기');return soloPick(sets,stock);}
  if(guildDistMode()==='focus'){onProgress(60,'1등부터 순서대로 배정');return focusDeck(sets,stock,score);}
  // 분기 한정 탐색
  // seedDeck(예비 정령 계산 때 지금 추천 3마리)으로 시작하면 그보다 못한 조합은 처음부터 잘린다
  let best=seedDeck&&seedDeck.length>=3?{total:seedDeck.reduce((t,o)=>t+score(o,o.bv),0),bvSum:seedDeck.reduce((t,o)=>t+o.bv,0),out:seedDeck.map(o=>({...o}))}:null;
  const beats=(s,b)=>!best||s>best.total||(s===best.total&&b>best.bvSum);
  const canBeat=(s,b)=>!best||s>best.total||(s===best.total&&b>best.bvSum);
  const n=sets.length,totalTriples=n*(n-1)*(n-2)/6;let done=0,steps=0;
  onProgress(20,'3마리 조합 탐색');
  // deadline: 예비 정령 탐색은 시간 제한이 있다. 넘으면 그때까지 찾은 최고 조합을 돌려주고 얼마나 확인했는지 표시한다
  let timedOut=false;
  const late=()=>deadline&&performance.now()>deadline&&(timedOut=true);
  // 콜로: 계산상 똑같은 드래곤(등급·타입·정령이 같음)끼리는 결과도 같다 → 같은 묶음 조합은 한 번만, 같은 드래곤끼리는 후보 순서를 고정해 중복 탐색을 없앤다
  const cls=COLO?sets.map(st=>coloClassKey(st.dragon)):null,seenT=new Set();
  search:
  for(let i=0;i<n-2;i++)for(let j=i+1;j<n-1;j++)for(let k=j+1;k<n;k++){
    done++;
    if(cls){const tk=[cls[i],cls[j],cls[k]].sort().join('\u0001');if(seenT.has(tk))continue;seenT.add(tk);}
    const sAB=!!cls&&cls[i]===cls[j],sAC=!!cls&&cls[i]===cls[k],sBC=!!cls&&cls[j]===cls[k];
    if(sameDragonSlot(sets[i].dragon,sets[j].dragon)||sameDragonSlot(sets[i].dragon,sets[k].dragon)||sameDragonSlot(sets[j].dragon,sets[k].dragon))continue;
    if(COLO&&typeof coloTripleOk==='function'&&!coloTripleOk(sets[i].dragon,sets[j].dragon,sets[k].dragon))continue; // 콜로 태그 자리별 속성
    const A=sets[i].options,B=sets[j].options,C=sets[k].options;
    if(!canBeat(A[0].ubS+B[0].ubS+C[0].ubS,A[0].ub+B[0].ub+C[0].ub))continue;
    for(let ai=0;ai<A.length;ai++){
      const a=A[ai];
      if(!canBeat(a.ubS+B[0].ubS+C[0].ubS,a.ub+B[0].ub+C[0].ub))break;
      for(let bi=sAB?ai:0;bi<B.length;bi++){
        const b=B[bi];
        if(!canBeat(a.ubS+b.ubS+C[0].ubS,a.ub+b.ub+C[0].ub))break;
        if((++steps&4095)===0&&performance.now()-lastYield>=100){onProgress(20+79*done/Math.max(1,totalTriples),'3마리 조합 탐색');await CalcProgress.yield();lastYield=performance.now();if(late())break search;}
        if(!guildPairOk(a,b))continue;
        const abLoss=lossLB([a,b]);
        if(!canBeat(a.ubS+b.ubS+C[0].ubS-abLoss,a.ub+b.ub+C[0].ub))continue;
        for(let ci=Math.max(sBC?bi:0,sAC?ai:0);ci<C.length;ci++){
          const c=C[ci];
          if(!canBeat(a.ubS+b.ubS+c.ubS-abLoss,a.ub+b.ub+c.ub))break;
          if(!guildTripleOk(a,b,c))continue;
          if(!canBeat(a.ubS+b.ubS+c.ubS-lossLB([a,b,c]),a.ub+b.ub+c.ub))continue;
          const r=assignTripleGems([a,b,c],stock,score,best?best.total*0.99:-Infinity);
          if(beats(r.total,r.bvSum))best=r;
          if((++steps&1023)===0&&performance.now()-lastYield>=100){onProgress(20+79*done/Math.max(1,totalTriples),'3마리 조합 탐색');await CalcProgress.yield();lastYield=performance.now();if(late())break search;}
        }
      }
    }
    if(performance.now()-lastYield>=100){onProgress(20+79*done/Math.max(1,totalTriples),'3마리 조합 탐색');await CalcProgress.yield();lastYield=performance.now();if(late())break search;}
  }
  if(!best)return [];
  const res=best.out.sort((a,b)=>typeof guildCompare==='function'?guildCompare(a,b):b.bv-a.bv);
  res.searched=timedOut?Math.max(0,(done-1)/Math.max(1,totalTriples)):1;
  return res;
}

function deckOptionsCompatible(a,b,pool){
  if(a.accId===b.accId&&a.accCnt<2)return false;
  if(a.pendId!=null&&a.pendId===b.pendId&&a.pendCnt<2)return false;
  for(let i=0;i<pool.length;i++){
    if((a.allocRaw[i]||0)+(b.allocRaw[i]||0)>pool[i].cnt)return false;
  }
  return true;
}

function deckCanAdd(deck,opt,pool){
  const gemUse=new Array(pool.length).fill(0);
  let accUse=1,pendUse=1;
  for(const cur of deck){
    if(cur.accId===opt.accId&&++accUse>opt.accCnt)return false;
    if(opt.pendId!=null&&cur.pendId===opt.pendId&&++pendUse>opt.pendCnt)return false;
    for(let i=0;i<pool.length;i++)gemUse[i]+=cur.allocRaw[i]||0;
  }
  for(let i=0;i<pool.length;i++){
    if(gemUse[i]+(opt.allocRaw[i]||0)>pool[i].cnt)return false;
  }
  return true;
}

// 기준 단계 젬으로 상위 후보 조합을 여러 개 뽑는다 (고단계 젬은 이후 applyBestGemUpgrades에서 끼운다).
// 1개만 고르면, 젬을 끼운 뒤 다른 조합이 더 높아지는 경우를 놓친다 — 예: 승계 가능이 보유 인챈트보다 낮게 나오던 문제.
const DECK_CANDIDATES=200;
async function findBestDecks(dragonOptionSets,pool,onProgress=()=>{},limit=DECK_CANDIDATES){
  const score=r=>typeof guildScore==='function'?guildScore(r):r.bv;
  const sets=dragonOptionSets.map(s=>({...s,options:s.options.slice().sort((a,b)=>score(b)-score(a)||b.bv-a.bv)}));
  const top=[]; // {score,bv,deck} 높은 순
  const totalTriples=sets.length*(sets.length-1)*(sets.length-2)/6;let done=0,steps=0,lastYield=0;
  const cannotBeat=(scoreSum,bvSum)=>{
    if(top.length<limit)return false;
    const w=top[top.length-1];
    return scoreSum<w.score||(scoreSum===w.score&&bvSum<=w.bv);
  };
  const push=(total,bv,deck)=>{
    let lo=0,hi=top.length;
    while(lo<hi){const m=(lo+hi)>>1;if(top[m].score>total||(top[m].score===total&&top[m].bv>=bv))lo=m+1;else hi=m;}
    top.splice(lo,0,{score:total,bv,deck});
    if(top.length>limit)top.pop();
  };
  for(let i=0;i<sets.length-2;i++)for(let j=i+1;j<sets.length-1;j++)for(let k=j+1;k<sets.length;k++){
    if((done&31)===0&&performance.now()-lastYield>=100){onProgress(80+19*done/Math.max(1,totalTriples),'3마리 조합 탐색');await CalcProgress.yield();lastYield=performance.now();}
    done++;
    const A=sets[i].options,B=sets[j].options,C=sets[k].options;
    if(cannotBeat(score(A[0])+score(B[0])+score(C[0]),A[0].bv+B[0].bv+C[0].bv))continue;
    for(const a of A){
      if(cannotBeat(score(a)+score(B[0])+score(C[0]),a.bv+B[0].bv+C[0].bv))break;
      for(const b of B){
        if(cannotBeat(score(a)+score(b)+score(C[0]),a.bv+b.bv+C[0].bv))break;
        if(!deckOptionsCompatible(a,b,pool))continue;
        for(const c of C){
          if((++steps&4095)===0&&performance.now()-lastYield>=100){onProgress(80+19*(done-1)/Math.max(1,totalTriples),'3마리 조합 탐색');await CalcProgress.yield();lastYield=performance.now();}
          const total=score(a)+score(b)+score(c),bv=a.bv+b.bv+c.bv;
          if(cannotBeat(total,bv))break;
          if(!deckCanAdd([a,b],c,pool))continue;
          push(total,bv,[a,b,c]);
        }
      }
    }
  }
  return top.map(t=>t.deck);
}

async function findBestDeck(dragonOptionSets,pool,onProgress=()=>{}){
  const score=r=>typeof guildScore==='function'?guildScore(r):r.bv;
  const decks=await findBestDecks(dragonOptionSets,pool,onProgress,1);
  return decks.length?decks[0].slice().sort((x,y)=>score(y)-score(x)||y.bv-x.bv):[];
}

// 후보 조합마다 고단계 젬을 끼운 뒤 최종 점수(추천 기준 합계 → 비밸 합계)가 가장 높은 조합을 고른다.
function pickBestUpgradedDeck(decks){
  const score=r=>typeof guildScore==='function'?guildScore(r):r.bv;
  let best=null,bestS=-Infinity,bestB=-Infinity;
  for(const d of decks){
    const up=applyBestGemUpgrades(d.map(o=>({...o})));
    const s=up.reduce((t,o)=>t+score(o),0),b=up.reduce((t,o)=>t+o.bv,0);
    if(s>bestS||(s===bestS&&b>bestB)){best=up;bestS=s;bestB=b;}
  }
  return best||[];
}

function doSimTop(ownedAcc,bufCombos,excSun){
  const {plus:sP,pct:sPct,bonus:sB}=procSpirit();
  const pool=buildPool();
  const allocs=genAllocs(pool,5);
  const pends=getPends(excSun);
  const coll=S.coll;
  const encMode=document.querySelector('input[name="enc-mode"]:checked')?.value||'fixed';
  const top10=[];
  let minBV=-Infinity;

  for(const dt of DTYPES){
    const bs=BASE[simGrade][dt];
    const bh=bs.hp,ba=bs.atk,bd=bs.def;
    for(const acc of ownedAcc){
      const encs=encMode==='infinite'?['hp','atk','def']:[acc._enc||'none'];
      for(const enc of encs){
        const aH=acc.hp+(enc==='hp'?.21:0);
        const aA=acc.atk+(enc==='atk'?.21:0);
        const aD=acc.def+(enc==='def'?.21:0);
        for(const pend of pends){
          const{pH,pA,pD}=calcPendPct(pend);
          for(const alloc of allocs){
            let gH=0,gA=0,gD=0;
            for(let i=0;i<alloc.length;i++){gH+=alloc[i]*pool[i].h;gA+=alloc[i]*pool[i].a;gD+=alloc[i]*pool[i].d;}
            for(const buf of bufCombos){
              const bufH=buf.h*Math.floor(bh*.2+1e-9);
              const bufA=buf.a*Math.floor(ba*.2+1e-9);
              const bufD=buf.d*Math.floor(bd*.2+1e-9);
              const fH=calcStat(bh,gH,24,aH,sPct.hp,pH,sP.hp,sB.hp,coll.hp,bufH);
              const fA=calcStat(ba,gA,6,aA,sPct.atk,pA,sP.atk,sB.atk,coll.atk,bufA);
              const fD=calcStat(bd,gD,6,aD,sPct.def,pD,sP.def,sB.def,coll.def,bufD);
              const bv=fH*fA*fD;
              if(bv>minBV||top10.length<10){
                let lo=0,hi=top10.length;
                while(lo<hi){const m=(lo+hi)>>1;if(top10[m].bv>=bv)lo=m+1;else hi=m;}
                top10.splice(lo,0,{bv,dt,accN:acc.n,enc,pend,buf,alloc:alloc.map((k,i)=>({k,g:pool[i]})).filter(x=>x.k>0),fH,fA,fD});
                if(top10.length>10)top10.pop();
                minBV=top10.length===10?top10[9].bv:-Infinity;
              }
            }
          }
        }
      }
    }
  }
  return top10;
}

//시뮬레이션 실행 관련
function doSimAvg(ownedAcc,bufCombos,excSun){
  const {plus:sP,pct:sPct,bonus:sB}=procSpirit();
  const pool=buildPool();
  const allocs=genAllocs(pool,5);
  const pends=getPends(excSun);
  const coll=S.coll;
  const encMode=document.querySelector('input[name="enc-mode"]:checked')?.value||'fixed';
  const results=[];

  for(const dt of DTYPES){
    const bs=BASE[simGrade][dt];
    const bh=bs.hp,ba=bs.atk,bd=bs.def;
    const bufResults=[];

    for(const buf of bufCombos){
      const bufH=buf.h*Math.floor(bh*.2+1e-9);
      const bufA=buf.a*Math.floor(ba*.2+1e-9);
      const bufD=buf.d*Math.floor(bd*.2+1e-9);
      const top5=[];
      let minBV=-Infinity;

      for(const acc of ownedAcc){
        const encs=encMode==='infinite'?['hp','atk','def']:[acc._enc||'none'];
        for(const enc of encs){
          const aH=acc.hp+(enc==='hp'?.21:0);
          const aA=acc.atk+(enc==='atk'?.21:0);
          const aD=acc.def+(enc==='def'?.21:0);
          for(const pend of pends){
            const{pH,pA,pD}=calcPendPct(pend);
            for(const alloc of allocs){
              let gH=0,gA=0,gD=0;
              for(let i=0;i<alloc.length;i++){gH+=alloc[i]*pool[i].h;gA+=alloc[i]*pool[i].a;gD+=alloc[i]*pool[i].d;}
              const fH=calcStat(bh,gH,24,aH,sPct.hp,pH,sP.hp,sB.hp,coll.hp,bufH);
              const fA=calcStat(ba,gA,6,aA,sPct.atk,pA,sP.atk,sB.atk,coll.atk,bufA);
              const fD=calcStat(bd,gD,6,aD,sPct.def,pD,sP.def,sB.def,coll.def,bufD);
              const bv=fH*fA*fD;
              if(bv>minBV||top5.length<5){
                let lo=0,hi=top5.length;
                while(lo<hi){const m=(lo+hi)>>1;if(top5[m].bv>=bv)lo=m+1;else hi=m;}
                top5.splice(lo,0,{bv,accN:acc.n,enc,pend,alloc:alloc.map((k,i)=>({k,g:pool[i]})).filter(x=>x.k>0),fH,fA,fD});
                if(top5.length>5)top5.pop();
                minBV=top5.length===5?top5[4].bv:-Infinity;
              }
            }
          }
        }
      }
      bufResults.push({label:buf.label,w:buf.w,top5,bestBV:top5.length?top5[0].bv:0});
    }

    bufResults.sort((a,b)=>b.bestBV-a.bestBV);
    const avgBV=bufResults.reduce((s,b)=>s+b.w*b.bestBV,0);
    const peakBV=bufResults[0].bestBV;
    const bottomBV=bufResults[bufResults.length-1].bestBV;
    results.push({dt,avgBV,peakBV,bottomBV,bufResults});
  }

  results.sort((a,b)=>b.avgBV-a.avgBV);
  return results;
}

const STAT_COL={체:'#fbbf24',공:'#f87171',방:'#60a5fa'};
function fmtBufLabel(label){
  if(label==='버프 없음')return`<span style="color:var(--dim)">버프 없음</span>`;
  return label.split('+').map((s,i)=>{
    const trimmed=s.trim();
    const col=STAT_COL[trimmed]||'var(--text)';
    return(i>0?`<span style="color:var(--text)">+</span>`:'')
      +`<span style="color:${col};font-weight:700">${trimmed}</span>`;
  }).join('');
}

function fmtAccName(name){
  const colored=name.replace(/[체공방]/g,s=>{
    const col=s==='체'?'#fbbf24':s==='공'?'#f87171':'#60a5fa';
    return`<span style="color:${col}">${s}</span>`;
  });
  const shortMatch=name.match(/\(([^)]+)\)\s*(\d+)$/);
  const shortName=shortMatch?shortMatch[1]+' '+shortMatch[2]:name;
  const shortColored=shortName.replace(/[체공방]/g,s=>{
    const col=s==='체'?'#fbbf24':s==='공'?'#f87171':'#60a5fa';
    return`<span style="color:${col}">${s}</span>`;
  });
  return`<span class="acc-name-full">${colored}</span><span class="acc-name-short">${shortColored}</span>`;
}

function fmtAccEnc(enc){
  if(enc==='none')return'<span class="enc-b enc-none">없음</span>';
  const col=enc==='hp'?'#fbbf24':enc==='atk'?'#f87171':'#60a5fa';
  const lbl=enc==='hp'?'체':enc==='atk'?'공':'방';
  return`<span class="enc-b" style="border-color:${col};color:${col}">${lbl} +21%</span>`;
}

//최고 비밸 결과 출력
function renderResTop(top10){
  const el=document.getElementById('res-body-top');
  if(!top10.length){el.innerHTML='<div style="padding:30px;text-align:center;color:var(--dim)">결과 없음</div>';return;}
  const medals=['<span class="rank-n rk1">1</span>','<span class="rank-n rk2">2</span>','<span class="rank-n rk3">3</span>'];
  let html=`<table class="rtbl"><thead><tr>
    <th>순위</th><th>타입</th><th>장신구 / 인챈트</th>
    <th>젬 배분</th><th>펜던트</th><th>버프</th><th>체 / 공 / 방</th><th>비밸</th>
  </tr></thead><tbody>`;
  top10.forEach((r,i)=>{
    const rank=i<3?medals[i]:`<span class="rank-n">${i+1}</span>`;
    const dc=DCOLORS[r.dt];
    html+=`<tr>
      <td>${rank}</td>
      <td><span class="dtype-b" style="color:${dc};border-color:${dc}">${r.dt}</span></td>
      <td>
        <div style="display:flex;align-items:center;gap:8px">
          ${(()=>{const a=ACC_DB.find(x=>x.n===r.accN);return a&&a.img?`<img src="${a.img}" style="width:36px;height:36px;object-fit:contain;border-radius:4px">`:'';})()}
          <div><div style="font-weight:800;margin-bottom:3px">${fmtAccName(r.accN)}</div>${fmtAccEnc(r.enc)}</div>
        </div>
      </td>
      <td><div class="gem-tags">${fmtGem(r.alloc)}</div></td>
      <td style="font-size:12px;color:var(--dim)">${fmtPend(r.pend)}</td>
      <td style="font-size:12px">${fmtBufLabel(r.buf.label)}</td>
      <td class="st-cell">
        <span style="color:var(--hpc)">${r.fH.toLocaleString('ko-KR')}</span> /
        <span style="color:var(--atc)">${r.fA.toLocaleString('ko-KR')}</span> /
        <span style="color:var(--dfc)">${r.fD.toLocaleString('ko-KR')}</span>
      </td>
      <td class="bv-cell">${(r.bv/1e6).toFixed(1)}</td>
    </tr>`;
  });
  el.innerHTML=html+'</tbody></table>';
}

function fmtWeeklyBuff(buff,debuff){
  const SK_LABEL={hp:'체',atk:'공',def:'방'};
  const parts=[];
  // 버프: +스텟
  SKEYS.forEach(s=>{
    const n=buff?.[s]||0;
    if(n>0) parts.push(`<span style="color:var(--gold);font-weight:800">+${SK_LABEL[s]}${n>1?'×'+n:''}</span>`);
  });
  // 너프: -스텟
  SKEYS.forEach(s=>{
    const n=debuff?.[s]||0;
    if(n>0) parts.push(`<span style="color:#f87171;font-weight:800">-${SK_LABEL[s]}${n>1?'×'+n:''}</span>`);
  });
  return parts.length?parts.join(' '):'<span style="color:var(--dim)">버프 없음</span>';
}


function weeklyStatRows(r){
  const c=r._calc||{};
  return [['hp','체력','H'],['atk','공격','A'],['def','방어','D']].map(([key,label,suffix])=>{
    const after=r['f'+suffix],plus=c['buf'+suffix]||0,minus=c['debuf'+suffix]||0;
    return {key,label,before:after-plus+minus,plus,minus,after};
  });
}
function fmtWeeklyStats(r){
  const fmt=n=>n.toLocaleString('ko-KR');
  return '<div class="weekly-stats">'+weeklyStatRows(r).map(s=>
    '<div class="weekly-stat" data-stat="'+s.key+'"><b>'+s.label+'</b> '+fmt(s.before)+
    ' <span class="weekly-plus">(+'+fmt(s.plus)+')</span> <span class="weekly-minus">(−'+fmt(s.minus)+')</span> → <strong>'+fmt(s.after)+'</strong></div>'
  ).join('')+'</div>';
}
function fmtWeeklyDetails(r){
  return '<details class="weekly-details"><summary>버프 상세</summary><div>각 효과는 해당 등급 기본 스탯의 20%씩 적용됩니다. 버프와 디버프는 각각 소수점을 버린 뒤 더하고 뺍니다.</div>'+weeklyStatRows(r).map(s=>
    '<div>'+s.label+': 버프 '+((r.buff||{})[s.key]||0)+'단계 / 디버프 '+((r.debuff||{})[s.key]||0)+'단계</div>'
  ).join('')+'</details>';
}
function switchGuildMode(mode){
  if(!['pvp','noob'].includes(mode)||mode===GUILD_MODE)return;
  if(saveT)doSave();
  const active=document.querySelector('.tc.active')?.id.replace('tab-','');
  const tab=['spec','dragon','sim'].includes(active)?active:'spec';
  location.href='./'+mode+'.html#'+tab;
}

function renderResDeck(results,excludedCount){
  const el=document.getElementById('res-body-avg');
  if(!results.length){el.innerHTML='<div style="padding:30px;text-align:center;color:var(--dim)">결과 없음</div>';return;}
  let html='';
  if(excludedCount>0){
    html+=`<div style="padding:10px 16px;color:var(--dim);font-size:12px;border-bottom:1px solid var(--bd)">디버프 대상 ${excludedCount}마리는 계산에서 제외했습니다.</div>`;
  }
  html+=`<table class="rtbl"><thead><tr>
    <th>순위</th><th>용</th><th>속성 / 타입</th><th>장신구 / 인챈트</th>
    <th>젬 배분</th><th>펜던트</th><th>버프</th><th>체 / 공 / 방</th><th>비밸</th>
  </tr></thead><tbody>`;
  const medals=['<span class="rank-n rk1">1</span>','<span class="rank-n rk2">2</span>','<span class="rank-n rk3">3</span>'];
  results.forEach((r,i)=>{
    const dc=DCOLORS[r.dragon.dtype];
    const rank=i<3?medals[i]:`<span class="rank-n">${i+1}</span>`;
    const _debuff=r.debuff||{hp:0,atk:0,def:0};
    const _an={'땅':11,'물':12,'불':13,'바람':14,'빛':84,'어둠':87,'황혼':487,'여명':486,'악몽':488};
    const attrImg=`https://raw.githubusercontent.com/yejoo0519/dogam/refs/heads/main/icon/${_an[r.dragon.attr]||11}.png`;
    const _SK={hp:'체력',atk:'공격',def:'방어'};
    const _BL={hp:'체력+40',atk:'공격+10',def:'방어+10'};
    const _opts=r.dragon.opts||[];
    const _fO=(idx)=>{const o=_opts[idx]||{};if(!o.stat||!o.type)return null;return `${_SK[o.stat]}${fmtSpVal(idx+1,o.stat,o.type)}`;};
    const _l1=[_fO(0),_fO(1)].filter(Boolean).join(' / ');
    const _l2p=[_fO(2),_fO(3)].filter(Boolean);
    if(r.dragon.bonus)_l2p.push(`<span style="color:var(--gold)">${_BL[r.dragon.bonus]}</span>`);
    const _l2=_l2p.join(' / ');
    const _SKS={hp:'체',atk:'공',def:'방'};
    const _BLS={hp:'체+40',atk:'공+10',def:'방+10'};
    const _fC=(idx)=>{const o=_opts[idx]||{};if(!o.stat||!o.type)return null;
      const v=o.type==='+'?`+${SP_PLUS[o.stat][idx+1]}`:`+${(SP_PCT[idx+1]*100).toFixed(0)}%`;
      return `<span class="sp-chip sp-${o.stat}">${_SKS[o.stat]}<b>${v}</b></span>`;};
    const _cps=[_fC(0),_fC(1),_fC(2),_fC(3)].filter(Boolean);
    if(r.dragon.bonus)_cps.push(`<span class="sp-chip sp-bonus">${_BLS[r.dragon.bonus]}</span>`);
    const spiritLines=_cps.length?`<div class="sp-chips">${_cps.join('')}</div>`:'<div class="sp-none">정령 없음</div>';
    const accImg=(()=>{const a=ACC_DB.find(x=>x.n===r.accN);return a&&a.img?`<img src="${a.img}" style="width:30px;height:30px;object-fit:contain;border-radius:4px">`:'';})();
    const pendMob=(()=>{
      if(!r.pend)return'<span style="color:var(--dimmer);font-size:11px">펜던트 없음</span>';
      const mo=r.pend.type==='태양'?3:r.pend.type==='달'?2:1;
      const opts=r.pend.options.slice(0,mo).filter(o=>o&&o.stat).map(o=>{
        const col=o.stat==='hp'?'#fbbf24':o.stat==='atk'?'#f87171':'#60a5fa';
        return`<span style="color:${col}">${SK[o.stat]}</span><span>${o.val||0}%</span>`;
      }).join('<span style="color:var(--dim)">/</span>');
      const shortTypeMap={'달':'달펜','태양':'태양펜','별':'별펜'};
      const pimg=IMG_PEND[r.pend.type]?`<img src="${IMG_PEND[r.pend.type]}" style="width:26px;height:26px;object-fit:contain;border-radius:3px">`:'';
      return`<div class="mob-pend">${pimg}<span style="font-size:11px;color:var(--dim)">${shortTypeMap[r.pend.type]||r.pend.type} <small>(${opts})</small></span></div>`;
    })();
    const buffCount=SKEYS.reduce((s,k)=>s+(r.buff?.[k]||0),0);
    html+=`<tr>
      <td class="td-pc">${rank}</td>
      <td class="td-pc">
        <div style="font-weight:800">${escHtml(dragonDispName(r.dragon))}${r.dragon.growth==='진각'?' <span style="font-size:10px;padding:1px 5px;border-radius:3px;background:rgba(167,139,250,.2);color:#a78bfa;font-weight:700;border:1px solid rgba(167,139,250,.4)">진각</span>':''}</div>
        ${spiritLines}
      </td>
      <td class="td-pc">
        <div class="res-attr-type">
          <img class="res-attr-icon" src="${attrImg}" alt="${escHtml(r.dragon.attr)}">
          <span class="dtype-b" style="color:${dc};border-color:${dc}">${r.dragon.dtype}</span>
        </div>
      </td>
      <td class="td-pc">
        <div style="display:flex;align-items:center;gap:8px">
          ${(()=>{const a=ACC_DB.find(x=>x.n===r.accN);return a&&a.img?`<img src="${a.img}" style="width:36px;height:36px;object-fit:contain;border-radius:4px">`:'';})()}
          <div><div style="font-weight:800;margin-bottom:3px">${fmtAccName(r.accN)}</div>${fmtAccEnc(r.enc)}</div>
        </div>
      </td>
      <td class="td-pc"><div class="gem-tags">${fmtGem(r.alloc)}</div></td>
      <td class="td-pc" style="font-size:12px;color:var(--dim)">${fmtPend(r.pend)}</td>
      <td class="td-pc" style="font-size:12px">${fmtWeeklyBuff(r.buff,_debuff)}</td>
      <td class="td-pc st-cell">${r.fH.toLocaleString()} / ${r.fA.toLocaleString()} / ${r.fD.toLocaleString()}
      </td>
      <td class="td-pc bv-cell">${(r.bv/1e6).toFixed(1)}${(()=>{if(typeof fmtTar!=='function')return '';const t=fmtTar(r.bv,r.dragon.dtype,r.buff);return t?`<div class="tar-v" title="${tarLabel(r.buff)} 버프 기준 만점 대비">TAR ${t}</div>`:'';})()}</td>
      <td class="td-mob" colspan="9">
        <div class="mob-row1">
          <span class="mob-rank">${rank}</span>
          <img src="${attrImg}" style="width:20px;height:20px;object-fit:contain">
          <span class="mob-dname">${escHtml(dragonDispName(r.dragon))}${r.dragon.growth==='진각'?' <span style="font-size:9px;color:#a78bfa;font-weight:700">진각</span>':''}</span>
          <span class="dtype-b" style="color:${dc};border-color:${dc};font-size:11px">${r.dragon.dtype}</span>
          <span class="mob-bv">${(r.bv/1e6).toFixed(1)}${(()=>{if(typeof fmtTar!=='function')return '';const t=fmtTar(r.bv,r.dragon.dtype,r.buff);return t?`<small class="tar-v"> TAR ${t}</small>`:'';})()}</span>
        </div>
        ${_l1?`<div class="mob-spirit">${_l1}</div>`:''}
        ${_l2?`<div class="mob-spirit">${_l2}</div>`:''}
        <div class="mob-divider"></div>
        <div class="mob-row2">
          <div class="mob-acc">
            ${accImg}
            <div>
              <div style="font-weight:800;font-size:12px">${fmtAccName(r.accN)}</div>
              ${fmtAccEnc(r.enc)}
            </div>
          </div>
          <div style="flex:1"><div class="gem-tags">${fmtGem(r.alloc)}</div></div>
        </div>
        <div class="mob-row3">
          ${pendMob}
          <div style="margin-left:auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end">
            ${fmtWeeklyBuff(r.buff,_debuff)}
            <div class="mob-stats">${fmtWeeklyStats(r)}${fmtWeeklyDetails(r)}</div>

          </div>
        </div>
      </td>
    </tr><tr class="weekly-detail-row"><td class="td-pc" colspan="9"><div class="weekly-wide">${fmtWeeklyStats(r)}${fmtWeeklyDetails(r)}</div></td></tr>`;
  });
  const top3=results.slice(0,3);
  const avgBV=top3.reduce((s,r)=>s+r.bv,0)/top3.length;
  el.innerHTML=html+'</tbody></table>'
    +(top3.length>1?'<div style="padding:10px 16px;border-top:1px solid var(--bd);text-align:right;font-size:13px;color:var(--dim)">3마리 평균 비밸 <span class="bv-cell" style="font-size:15px">'+(avgBV/1e6).toFixed(1)+'</span></div>':'');
}
//평균 비밸 결과 출력
function renderResAvg(results){
  const el=document.getElementById('res-body-avg');
  if(!results.length){el.innerHTML='<div style="padding:30px;text-align:center;color:var(--dim)">결과 없음</div>';return;}
  let html=`<table class="rtbl"><thead><tr>
    <th>타입</th><th>고점</th><th>저점</th><th>평균 비밸</th>
  </tr></thead><tbody>`;
  results.forEach((r,i)=>{
    const dc=DCOLORS[r.dt];
    const peak=r.bufResults[0];
    const bottom=r.bufResults[r.bufResults.length-1];
    html+=`<tr style="cursor:pointer" onclick="toggleAvgDetail(${i})">
      <td>
        <span class="dtype-b" style="color:${dc};border-color:${dc}">${r.dt}</span>
        <span class="avg-arrow" id="avg-arrow-${i}" style="color:var(--text);font-size:10px;margin-left:6px">▼</span>
      </td>
      <td><span class="bv-cell">${(peak.bestBV/1e6).toFixed(1)}</span> (${fmtBufLabel(peak.label)})</td>
      <td><span class="bv-cell">${(bottom.bestBV/1e6).toFixed(1)}</span> (${fmtBufLabel(bottom.label)})</td>
      <td class="bv-cell">${(r.avgBV/1e6).toFixed(1)}</td>
    </tr>
    <tr id="avg-detail-${i}" style="display:none">
      <td colspan="4" style="padding:0">${renderAvgDetail(r)}</td>
    </tr>`;
  });
  el.innerHTML=html+'</tbody></table>';
}

function toggleAvgDetail(i){
  const el=document.getElementById(`avg-detail-${i}`);
  const arrow=document.getElementById('avg-arrow-'+i);
  if(!el)return;
  const open=el.style.display==='none';
  el.style.display=open?'':'none';
  if(arrow)arrow.textContent=open?'▲':'▼';
}

function renderAvgDetail(r){
  let html='<div style="padding:10px 16px;background:var(--sf2)">';
  r.bufResults.forEach(buf=>{
    html+=`<div style="margin-bottom:14px">
      <div style="font-size:12px;font-weight:800;margin-bottom:6px"><span class="bv-cell">${(buf.bestBV/1e6).toFixed(1)}</span> (${fmtBufLabel(buf.label)})</div>
      <table class="rtbl" style="min-width:0"><thead><tr>
        <th>순위</th><th>장신구 / 인챈트</th><th>젬 배분</th><th>펜던트</th><th>체 / 공 / 방</th><th>비밸</th>
      </tr></thead><tbody>`;
    const medals=['<span class="rank-n rk1">1</span>','<span class="rank-n rk2">2</span>','<span class="rank-n rk3">3</span>'];
    buf.top5.forEach((item,j)=>{
      const rank=j<3?medals[j]:`<span class="rank-n">${j+1}</span>`;
      const a=ACC_DB.find(x=>x.n===item.accN);
      const accImg=a&&a.img?`<img src="${a.img}" style="width:28px;height:28px;object-fit:contain;border-radius:3px;vertical-align:middle;margin-right:6px">`:'';
      html+=`<tr>
        <td>${rank}</td>
        <td><div style="display:flex;align-items:center">${accImg}<div><div style="font-weight:800;font-size:12px">${fmtAccName(item.accN)}</div>${fmtAccEnc(item.enc)}</div></div></td>
        <td><div class="gem-tags">${fmtGem(item.alloc)}</div></td>
        <td style="font-size:12px">${fmtPend(item.pend)}</td>
        <td class="st-cell">
          <span style="color:var(--hpc)">${item.fH.toLocaleString('ko-KR')}</span> /
          <span style="color:var(--atc)">${item.fA.toLocaleString('ko-KR')}</span> /
          <span style="color:var(--dfc)">${item.fD.toLocaleString('ko-KR')}</span>
        </td>
        <td class="bv-cell">${(item.bv/1e6).toFixed(1)}</td>
      </tr>`;
    });
    html+='</tbody></table></div>';
  });
  html+='</div>';
  return html;
}

// 젬 배분을 "체2(40,40) 공1(39) 방2(40,38)" 형식으로 포맷
function fmtGem(alloc){
  if(!alloc||!alloc.length)return'<span style="color:var(--dimmer)">없음</span>';
  const bySt={hp:[],atk:[],def:[]};
  alloc.forEach(({k,g})=>{for(let i=0;i<k;i++)bySt[g.s].push(g.lv);});
  const cols={hp:'var(--hpc)',atk:'var(--atc)',def:'var(--dfc)'};
  const parts=[];
  for(const s of SKEYS){
    const lvs=bySt[s].sort((a,b)=>b-a);
    if(lvs.length)parts.push(`<span class="gem-tag" style="color:${cols[s]}">${SK[s]}${lvs.length}(${(()=>{const o=[];lvs.map(l=>GEM_NAME[l]||l).forEach(v=>{
         const t=o[o.length-1]; if(t&&t.v===v)t.n++; else o.push({v,n:1});});
         return o.map(x=>x.n>1?x.v+'×'+x.n:x.v).join(',');})()})</span>`);
  }
  return parts.length?parts.join(''):'<span style="color:var(--dimmer)">없음</span>';
}

// 펜던트 포맷 "태양의 펜던트 (체6%/공4%/방3%)"
function fmtPend(p){
  if(!p)return'<span style="color:var(--dimmer)">없음</span>';
  const mo=p.type==='태양'?3:p.type==='달'?2:1;
  const opts=p.options.slice(0,mo).filter(o=>o&&o.stat).map(o=>{
    const col=o.stat==='hp'?'#fbbf24':o.stat==='atk'?'#f87171':'#60a5fa';
    return`<span style="color:${col}">${SK[o.stat]}</span><span style="color:var(--text)">${o.val||0}%</span>`;
  }).join('<span style="color:var(--dim)"> / </span>');
  const img=IMG_PEND[p.type]?`<img src="${IMG_PEND[p.type]}" style="width:28px;height:28px;object-fit:contain;border-radius:4px">`:'';
  const shortTypeMap={'달':'달펜','태양':'태양펜','별':'별펜'};
  const shortType=shortTypeMap[p.type]||p.type;
  return`<div style="display:flex;align-items:center;gap:8px">${img}<div style="color:var(--text)"><span class="pend-name-full">${p.type}의 펜던트</span><span class="pend-name-short">${shortType}</span><br><small style="font-size:10.5px">(${opts})</small></div></div>`;
}

// ================================================================
// 초기화
// ================================================================
function mountLowGemOpt(){
  if(GUILD_MODE!=='noob'||document.getElementById('low-gem'))return;
  const box=document.getElementById('include-debuff')?.closest('.sim-cfg');if(!box)return;
  const d=document.createElement('div');
  d.innerHTML='<div class="cfg-lbl">부가 옵션</div><div class="radio-opts"><label><input type="checkbox" id="low-gem"> 35·36젬 포함 (모자라면 34젬)</label></div>';
  box.appendChild(d);
  const c=d.querySelector('#low-gem');c.checked=lowGemOn();
  c.addEventListener('change',()=>{try{localStorage.setItem(LOW_GEM_KEY,c.checked?'1':'0');}catch(e){}try{renderSpecView();}catch(e){}});
}
// ================================================================
// UI - 예비 정령
// ================================================================
const RSV_OPEN=new Set();
const RSV_SEL=new Set();   // 일괄 삭제용 체크
const newReserveUid=()=>`rsv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,6)}`;
function spiritHasOpt(sp){return (sp?.opts||[]).some(o=>o&&o.stat&&o.type)||!!sp?.bonus;}
function normalizeReserves(){
  if(!Array.isArray(S.reserveSpirits))S.reserveSpirits=[];
  S.reserveSpirits=S.reserveSpirits.filter(Boolean).map(r=>{
    const opts=(r.opts||[]).slice(0,4).map(o=>({stat:o?.stat||'',type:o?.type||''}));
    while(opts.length<4)opts.push({stat:'',type:''});
    return {uid:r.uid||newReserveUid(),name:r.name||'',opts,bonus:r.bonus||''};
  });
}
function reserveLabel(r,i){return r.name||`예비 정령 ${i+1}`;}
function activeReserveSpirits(){
  normalizeReserves();
  return S.reserveSpirits.map((r,i)=>({...r,name:reserveLabel(r,i)})).filter(spiritHasOpt);
}
function renderReserveSpirits(){
  const el=document.getElementById('reserve-spirits');if(!el)return;
  normalizeReserves();
  const uids=new Set(S.reserveSpirits.map(r=>r.uid));
  [...RSV_SEL].forEach(u=>{if(!uids.has(u))RSV_SEL.delete(u);});
  const nSel=RSV_SEL.size,nAll=S.reserveSpirits.length;
  const bar=nAll?`<div class="rsv-bulk">
      <label><input type="checkbox" ${nSel===nAll?'checked':''} onchange="selAllReserves(this.checked)"> 전체 선택</label>
      <span class="rsv-bulk-n">${nSel}개 선택</span>
      <button class="btn-red" ${nSel?'':'disabled'} onclick="delSelReserves()">선택 삭제</button>
      <button class="btn-red" onclick="delAllReserves()">일괄 삭제</button>
    </div>`:'';
  el.innerHTML=bar+S.reserveSpirits.map((r,i)=>`<details class="rsv-item" ${RSV_OPEN.has(r.uid)?'open':''} ontoggle="toggleReserve('${r.uid}',this.open)">
      <summary><input type="checkbox" class="rsv-chk" aria-label="선택" ${RSV_SEL.has(r.uid)?'checked':''} onclick="event.stopPropagation()" onchange="selReserve('${r.uid}',this.checked)"><span class="rsv-name">${escHtml(reserveLabel(r,i))}</span>${gSpChips(r)}</summary>
      <div class="rsv-body">
        <div class="rsv-hd"><input type="text" value="${escHtml(r.name)}" placeholder="예비 정령 ${i+1}" aria-label="예비 정령 이름" onchange="onReserveName(${i},this.value)"><button class="btn-red" onclick="delReserveSpirit(${i})">삭제</button></div>
        <div class="rsv-attach"><span>드래곤에 달기</span><select aria-label="드래곤에 달기" onfocus="this.innerHTML=rsvDragonOptions()" onchange="attachReserve(${i},this.value)">${rsvDragonOptions()}</select></div>
        ${SpiritInput.options(r,'onReserveOpt',[i],fmtDragonSpVal)}
        ${SpiritInput.bonus(r,'onReserveBonus',[i])}
      </div>
    </details>`).join('')+`<button class="btn-white rsv-add" onclick="addReserveSpirit()">+ 예비 정령 추가</button>`;
}
function selReserve(uid,on){if(on)RSV_SEL.add(uid);else RSV_SEL.delete(uid);renderReserveSpirits();}
function selAllReserves(on){normalizeReserves();RSV_SEL.clear();if(on)S.reserveSpirits.forEach(r=>RSV_SEL.add(r.uid));renderReserveSpirits();}
function delSelReserves(){
  normalizeReserves();
  const n=S.reserveSpirits.filter(r=>RSV_SEL.has(r.uid)).length;if(!n)return;
  if(!confirm(`선택한 예비 정령 ${n}개를 삭제할까요?`))return;
  S.reserveSpirits=S.reserveSpirits.filter(r=>{const d=RSV_SEL.has(r.uid);if(d)RSV_OPEN.delete(r.uid);return !d;});
  RSV_SEL.clear();renderReserveSpirits();qSave();
}
function delAllReserves(){
  normalizeReserves();
  if(!S.reserveSpirits.length)return;
  if(!confirm(`예비 정령 ${S.reserveSpirits.length}개를 전부 삭제할까요?`))return;
  S.reserveSpirits=[];RSV_OPEN.clear();RSV_SEL.clear();renderReserveSpirits();qSave();
}
/* 예비 정령 → 드래곤 귀속 */
function rsvDragonOptions(){
  normalizeDragonCards();
  const grp=DRAGON_CATS.map(cat=>{
    const cards=S.dragonCards[cat]||[];
    if(!cards.length)return '';
    return `<optgroup label="${cat}">`+cards.map(c=>`<option value="${cat}|${c.uid}">${escHtml(dragonDispName(c)||'용 미선택')}${spiritHasOpt(c)?' (정령 있음)':''}</option>`).join('')+'</optgroup>';
  }).join('');
  return '<option value="">'+(grp?'드래곤 선택':'등록한 드래곤이 없어요')+'</option>'+grp;
}
function attachReserve(i,val){
  normalizeReserves();normalizeDragonCards();
  const r=S.reserveSpirits[i];if(!r||!val)return;
  const [cat,uid]=val.split('|');const card=(S.dragonCards[cat]||[]).find(c=>c.uid===uid);if(!card){renderReserveSpirits();return;}
  const nm=dragonDispName(card)||'용 미선택';
  const had=spiritHasOpt(card);
  if(!confirm(had?`${nm}에 이미 정령이 달려 있어요. 바꿔 달고 기존 정령은 예비 정령으로 보낼까요?`:`이 정령을 ${nm}에 달까요?`)){renderReserveSpirits();return;}
  const old=had?{uid:newReserveUid(),name:String(nm+' 정령').slice(0,20),opts:(card.opts||[]).map(o=>({stat:o?.stat||'',type:o?.type||''})),bonus:card.bonus||''}:null;
  card.opts=r.opts.map(o=>({stat:o.stat||'',type:o.type||''}));card.bonus=r.bonus||'';
  RSV_OPEN.delete(r.uid);RSV_SEL.delete(r.uid);
  if(old)S.reserveSpirits.splice(i,1,old);else S.reserveSpirits.splice(i,1);
  renderReserveSpirits();renderDragonInfo();qSave();
  if(typeof showToast==='function')showToast(`${nm}에 정령을 달았어요`);
}
function toggleReserve(uid,open){if(open)RSV_OPEN.add(uid);else RSV_OPEN.delete(uid);}
function addReserveSpirit(){
  normalizeReserves();
  const r={uid:newReserveUid(),name:'',opts:[{stat:'',type:''},{stat:'',type:''},{stat:'',type:''},{stat:'',type:''}],bonus:''};
  S.reserveSpirits.push(r);RSV_OPEN.add(r.uid);
  renderReserveSpirits();qSave();
}
function delReserveSpirit(i){
  normalizeReserves();
  const r=S.reserveSpirits[i];if(!r)return;
  RSV_OPEN.delete(r.uid);S.reserveSpirits.splice(i,1);
  renderReserveSpirits();qSave();
}
function onReserveName(i,val){normalizeReserves();if(!S.reserveSpirits[i])return;S.reserveSpirits[i].name=String(val||'').trim().slice(0,20);renderReserveSpirits();qSave();}
function onReserveOpt(i,optIdx,field,val){normalizeReserves();const r=S.reserveSpirits[i];if(!r)return;r.opts[optIdx][field]=val;renderReserveSpirits();qSave();}
function onReserveBonus(i,val){normalizeReserves();const r=S.reserveSpirits[i];if(!r)return;r.bonus=val;renderReserveSpirits();qSave();}

function init(){
  try{doLoad();}catch(e){console.error('doLoad',e);}
  try{mountLowGemOpt();}catch(e){}
  try{renderAcc();}catch(e){}
  try{populateGems();}catch(e){}
  try{renderPends();}catch(e){}
  try{renderSpirit();}catch(e){}
  try{renderDragonInfo();}catch(e){}
  try{renderSettingBuffs();}catch(e){}
  try{renderReserveSpirits();}catch(e){}
  try{populateColl();}catch(e){}
}
document.addEventListener('DOMContentLoaded',function(){init();try{renderSpecView();}catch(e){}});

/* 예비 정령 클라우드 동기화 — 로그인하면 같은 계정(+내 스펙 계정 프리셋)끼리 기기·브라우저가 달라도 같은 목록.
   users.calc_settings['rsv:<저장키>:<프리셋>'] = {data:[...], t} (다른 계산기 값은 건드리지 않음)
   프리셋은 '지금 활성'이 아니라 이 화면이 불러온 것(LOADED_OWNER) 기준 — 다른 탭에서 바꿔도 목록이 섞이지 않는다 */
const rsvOwnerUser=o=>o.slice(0,o.indexOf(':'));
function rsvOwner(){return LOADED_OWNER||rsvOwnerKey(LS_PRE);}
function rsvCloudReady(){try{const u=getUser();return !!(u&&u.id&&typeof supabase==='function')&&rsvOwnerUser(rsvOwner())===rsvOwnerUser(rsvOwnerKey(LS_PRE));}catch(e){return false;}}
function rsvCloudKey(){const own=rsvOwner();return 'rsv:'+SAVE_KEY+':'+own.slice(own.indexOf(':')+1);}
function rsvMetaKey(){return SAVE_KEY+'_rsvsync|'+rsvOwner();}
function rsvMeta(){try{return JSON.parse(localStorage.getItem(rsvMetaKey())||'null')||{t:0,h:''};}catch(e){return {t:0,h:''};}}
function rsvHash(list=S.reserveSpirits){return JSON.stringify((list||[]).map(r=>[r.uid,r.name||'',r.bonus||'',r.opts]));}
async function rsvCloudAll(){const u=getUser();const rows=await supabase('GET','users',null,'?id=eq.'+u.id+'&select=calc_settings');let v=rows&&rows[0]?rows[0].calc_settings:null;if(typeof v==='string'){try{v=JSON.parse(v||'{}');}catch(e){v={};}}return v&&typeof v==='object'?v:{};}
let rsvPushT=null,rsvPushQ={},rsvPushU='';   // 올릴 목록과 그 주인(계정)
function rsvCloudPush(){
  if(!rsvCloudReady())return;
  const h=rsvHash(),m=rsvMeta();if(h===m.h)return;      // 예비 정령이 안 바뀌었으면 업로드 안 함
  const t=Date.now();
  try{localStorage.setItem(rsvMetaKey(),JSON.stringify({t,h}));}catch(e){}
  const me=rsvOwnerUser(rsvOwner());if(rsvPushU!==me){rsvPushQ={};rsvPushU=me;}
  rsvPushQ[rsvCloudKey()]={data:JSON.parse(JSON.stringify(S.reserveSpirits||[])),t};   // 프리셋을 옮겨 다녀도 각자 자리에 올라가게 모아 둔다
  clearTimeout(rsvPushT);
  rsvPushT=setTimeout(async()=>{
    const q=rsvPushQ,u=getUser();rsvPushQ={};
    if(!u||String(u.id)!==rsvPushU)return;              // 그 사이 로그아웃했거나 다른 계정이 됨
    const up=async()=>{const all=await rsvCloudAll();Object.assign(all,q);await supabase('PATCH','users',{calc_settings:all},'?id=eq.'+u.id);};
    try{await (typeof cloudLock==='function'?cloudLock(up):up());}
    catch(e){rsvPushQ={...q,...rsvPushQ};console.warn('[rsv-cloud] save failed',e);}
  },1500);
}
// 저장돼 있는 값에 예비 정령만 바꿔 넣는다 (이 화면이 들고 있는 드래곤이 옛날 것이어도 되돌리지 않게)
function rsvStoreLocal(){
  let cur=null;
  try{cur=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');}catch(_e){}
  localStorage.setItem(SAVE_KEY,JSON.stringify(cur?{...cur,reserveSpirits:S.reserveSpirits,reserveOwner:rsvOwner()}:S));
}
async function rsvCloudPull(){
  if(!rsvCloudReady()||presetMoved())return;            // 다른 탭에서 프리셋이 바뀌었으면 화면이 따라간 뒤에 맞춘다
  const own=rsvOwner();
  try{
    const all=await rsvCloudAll();
    if(own!==rsvOwner()||!rsvCloudReady()||presetMoved())return;
    // 다른 탭에서 고친 목록이 저장돼 있으면 그걸 기준으로 (켜둔 화면의 옛날 목록을 클라우드에 올리지 않게)
    let cur=null;try{cur=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');}catch(_e){}
    if(!saveT&&cur&&cur.reserveOwner===own&&Array.isArray(cur.reserveSpirits)&&rsvHash(cur.reserveSpirits)!==rsvHash()){
      S.reserveSpirits=cur.reserveSpirits;
      try{renderReserveSpirits();}catch(_e){}
    }
    const e=all[rsvCloudKey()],m=rsvMeta();
    const localNew=rsvHash()!==m.h;                        // 이 기기에서 바뀜 (정령 배분 등 다른 페이지 포함)
    if(e&&Array.isArray(e.data)&&e.t>m.t){
      if(localNew){                                        // 양쪽 다 바뀜 → 합치기
        const have=new Set(e.data.map(r=>r.uid));
        S.reserveSpirits=e.data.concat((S.reserveSpirits||[]).filter(r=>r&&!have.has(r.uid)));
      }else S.reserveSpirits=e.data;
      const merged=localNew&&S.reserveSpirits.length>e.data.length;
      try{(window.specSyncWrite||(f=>f()))(rsvStoreLocal);localStorage.setItem(rsvMetaKey(),JSON.stringify({t:e.t,h:merged?'':rsvHash()}));}catch(_e){}
      try{renderReserveSpirits();}catch(_e){}
      if(merged)rsvCloudPush();
    }else if(localNew){
      if(!e&&!(S.reserveSpirits||[]).length)return;
      rsvCloudPush();
    }
  }catch(err){console.warn('[rsv-cloud] load failed',err);}
}
document.addEventListener('DOMContentLoaded',function(){setTimeout(rsvCloudPull,300);});
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')rsvCloudPull();});

/* ── 장신구: 내 스펙 장신구 / 회깃·크발 고정 (길드전 오리지널·뉴비 공용, 콜로세움은 따로 저장) ──
   회깃/크발은 장신구 옵션 없이 체/공/방 21% 인챈트만 붙고 개수 제한이 없다 (챔대 자동 계산기와 같은 기준) */
const ACC_MODE_KEY=LS_PRE+(COLO?'_colo':'_guild')+'_acc_mode';
let _accMode='spec';
try{if(localStorage.getItem(ACC_MODE_KEY)==='feather')_accMode='feather';}catch(_){}
function accFeatherOn(){return _accMode==='feather';}
// 3마리가 모두 낄 수 있게 3개로 넘긴다
function accFeatherList(){return [0,1,2].map(()=>({n:'회깃/크발',hp:0,atk:0,def:0,_accId:-1,_enc:'none'}));}
function setAccMode(m){
  _accMode=m==='feather'?'feather':'spec';
  try{localStorage.setItem(ACC_MODE_KEY,_accMode);}catch(_){}
  renderAccMode();
}
function renderAccMode(){
  const enc=document.querySelector('input[name="enc-mode"]')?.closest('.radio-opts')?.parentElement;
  if(!enc)return;
  let box=document.getElementById('acc-mode');
  if(!box){box=document.createElement('div');box.id='acc-mode';enc.before(box);}
  const on=accFeatherOn();
  box.innerHTML=`<div class="cfg-lbl">장신구</div><div class="sp-priority" role="group" aria-label="장신구" style="margin-top:0">${[['spec','내 스펙 장신구'],['feather','회깃/크발 사용']].map(([m,l])=>`<button type="button" style="padding:9px 4px;font-weight:700" aria-pressed="${_accMode===m}" onclick="setAccMode('${m}')">${l}</button>`).join('')}</div><p class="sp-help">${on?'내 스펙 장신구와 상관없이 모든 드래곤이 회깃/크발을 낀 걸로 계산해요. (장신구 옵션 없이 체/공/방 21% 중 가장 좋은 인챈트만 적용)':'내 스펙에 등록한 장신구를 겹치지 않게 배분해요.'}</p>`;
  enc.style.display=on?'none':'';
}
document.addEventListener('DOMContentLoaded',renderAccMode);

globalThis.DV1_GUILD_READY=true;


/* ── 관리자 전용: 계산에 쓸 장신구 직접 선택 (인챈트는 승계 가능으로 계산) ── */
const ADM_ACC_KEY='dbr_admin_acc_pick';
let _admAccOk=false;
let ADM_ACC={on:false,cnt:{}};
try{const v=JSON.parse(localStorage.getItem(ADM_ACC_KEY));if(v&&typeof v==='object')ADM_ACC={on:!!v.on,cnt:v.cnt||{}};}catch(_){}
function admAccSave(){try{localStorage.setItem(ADM_ACC_KEY,JSON.stringify(ADM_ACC));}catch(_){}}
function admAccActive(){return _admAccOk&&ADM_ACC.on&&Object.values(ADM_ACC.cnt).some(n=>n>0);}
function admAccList(){
  const out=[];
  ACC_DB.forEach(a=>{const n=ADM_ACC.cnt[a.n]|0;for(let i=0;i<n;i++)out.push({...a,_accId:-1,_enc:'none'});});
  return out;
}
function admAccToggle(){
  ADM_ACC.on=document.getElementById('adm-acc-on').checked;admAccSave();
  document.getElementById('adm-acc-body').style.display=ADM_ACC.on?'':'none';
  if(ADM_ACC.on)admAccRender();
}
function admAccSet(name,v){
  v=Math.max(0,Math.min(3,v|0));
  if(v)ADM_ACC.cnt[name]=v;else delete ADM_ACC.cnt[name];
  admAccSave();admAccRender();
}
function admAccClear(){ADM_ACC.cnt={};admAccSave();admAccRender();}
function admAccRender(){
  const box=document.getElementById('adm-acc-list');if(!box)return;
  const q=(document.getElementById('adm-acc-q')?.value||'').trim();
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const list=ACC_DB.filter(a=>!q||a.n.includes(q));
  box.innerHTML=list.map(a=>{
    const n=ADM_ACC.cnt[a.n]|0,nm=esc(a.n),js=esc(JSON.stringify(a.n));
    return `<div style="display:flex;align-items:center;gap:6px;padding:4px 6px;border:1px solid ${n?'var(--gold)':'var(--bd)'};border-radius:6px;font-size:12px">
      ${a.img?`<img src="${a.img}" style="width:24px;height:24px;object-fit:contain">`:''}
      <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${nm}">${nm}</span>
      <button type="button" onclick='admAccSet(${js},${n-1})' style="width:20px;border:1px solid var(--bd);border-radius:4px;background:var(--sf2);color:var(--text);cursor:pointer">−</button>
      <b style="width:12px;text-align:center">${n}</b>
      <button type="button" onclick='admAccSet(${js},${n+1})' style="width:20px;border:1px solid var(--bd);border-radius:4px;background:var(--sf2);color:var(--text);cursor:pointer">+</button>
    </div>`;
  }).join('');
  const picked=Object.entries(ADM_ACC.cnt).filter(([,v])=>v>0);
  const sum=document.getElementById('adm-acc-sum');
  if(sum)sum.textContent=picked.length?`선택 ${picked.reduce((t,[,v])=>t+v,0)}개 — 켜져 있으면 내 스펙 장신구 대신 이 목록으로 계산`:'선택한 장신구 없음 (없으면 내 스펙 장신구로 계산)';
}
(async function admAccInit(){
  try{
    const u=JSON.parse(localStorage.getItem('community_user')||'null');
    if(!u||u.id==null)return;
    for(let i=0;i<50&&typeof supabase!=='function';i++)await new Promise(r=>setTimeout(r,100));
    if(typeof supabase!=='function')return;
    const rows=await supabase('GET','users',null,'?id=eq.'+encodeURIComponent(u.id)+'&select=id,is_admin,is_banned&limit=1');
    const row=rows&&rows[0];
    if(!row||row.is_admin!==true||row.is_banned===true)return;
    const wrap=document.getElementById('adm-acc-pick');if(!wrap)return;
    _admAccOk=true;
    wrap.style.display='';
    document.getElementById('adm-acc-on').checked=ADM_ACC.on;
    document.getElementById('adm-acc-body').style.display=ADM_ACC.on?'':'none';
    if(ADM_ACC.on)admAccRender();
  }catch(_){}
})();
