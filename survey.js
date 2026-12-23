/* 메인 화면 설문조사 — 아이콘을 누르면 설문 창이 열린다.
   PUBLIC 이 true 면 모두에게, false 면 관리자에게만 보인다.
   응답은 Supabase submit_survey 함수로만 저장 (survey_responses 는 관리자만 조회 가능) */
(function(w,d){
  'use strict';
  const PUBLIC=true;
  const ID='2026-12';
  const KEY_KEY='dbr_survey_key';   // 로그인 전용으로 바꾸기 전에 비로그인으로 낸 답변을 계정에 이어주는 키
  const base=new URL('.',d.currentScript.src);
  const ETC='기타';
  const QS=[
    {id:'q1',t:'디비룡에 없어서 다른 데서 해결하는 게 있나요?',multi:1,etc:'예: OO 계산은 엑셀로 해요',only:'디비룡으로 다 해결됨',
      o:['다른 계산기·사이트','엑셀·메모장','길드원·오픈채팅에 질문','공식 게시판 검색','디비룡으로 다 해결됨',ETC]},
    {id:'q2',t:'자주 쓰는 기능은 뭔가요?',multi:1,etc:'자주 쓰는 기능을 적어주세요',
      o:['길드전 계산기','챔대 계산기','콜로세움 계산기','요르문간드 계산기','정령 계산·배분','도감·등급표','뽑기 시뮬레이션','패키지 효율','공략·레이드 정보',ETC]},
    {id:'q3',t:'쓰면서 가장 불편한 점은 뭔가요?',multi:1,etc:'불편한 점을 적어주세요',only:'딱히 없음',
      o:['내 스펙 입력이 번거로움','사용법이 어려움','계산이 느림','결과가 맞는지 모르겠음','모바일에서 보기 불편함','원하는 메뉴 찾기 어려움','딱히 없음',ETC]},
    {id:'q4',t:'다음에 뭐가 나오면 제일 좋을까요?',ph:'있으면 좋겠는 기능을 자유롭게 적어주세요'},
    {id:'q5',t:'하고 싶은 말이나 버그 제보',ph:'버그는 어느 페이지에서 생겼는지도 적어주시면 좋아요'}
  ];
  w.DBSurvey={ID,ETC,QS};   // 결과 페이지(admin_survey.html)도 같은 질문 목록을 쓴다
  const CSS=`
.sv-open{position:absolute;right:24px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;padding:0;background:none;border:0;color:var(--text);cursor:pointer;font-family:inherit}
.sv-open img{width:132px;height:auto;display:block;transition:transform .2s}
.sv-open:hover img{transform:translateY(-4px) rotate(-2deg)}
.sv-open span{padding:5px 12px;border:1px solid var(--border);border-radius:999px;background:var(--bg2);font-size:12px;font-weight:700;white-space:nowrap}
.sv-open:hover span{border-color:var(--accent)}
.sv-open:focus-visible,.sv-box button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.hero.sv-has{position:relative}
.sv-ov{position:fixed;inset:0;z-index:600;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.7)}
.sv-ov.open{display:flex}
.sv-box{display:flex;flex-direction:column;width:100%;max-width:560px;max-height:min(86vh,820px);max-height:min(86dvh,820px);background:var(--bg2);color:var(--text);border:1px solid var(--border);border-radius:14px;overflow:hidden}
.sv-hd{display:flex;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid var(--border)}
.sv-hd img{width:44px;height:auto}
.sv-hd h2{font-size:17px;font-weight:700;line-height:1.3}
.sv-hd p{margin-top:2px;font-size:12px;color:var(--text2)}
.sv-x{margin-left:auto;width:36px;height:36px;border-radius:8px;font-size:18px;color:var(--text2);flex-shrink:0}
.sv-x:hover{background:var(--bg3);color:var(--text)}
.sv-bd{flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--border3) transparent;padding:4px 20px 20px;overscroll-behavior:contain}
.sv-q{padding-top:22px}
.sv-q .t{display:block;font-size:14px;font-weight:700;line-height:1.5;word-break:keep-all}
.sv-q .t small{margin-left:6px;font-size:11px;font-weight:500;color:var(--text3);white-space:nowrap}
.sv-os{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.sv-o{min-height:36px;padding:7px 13px;border:1px solid var(--border3);border-radius:999px;background:var(--bg);color:var(--text2);font-size:13px;line-height:1.4}
.sv-o:hover{border-color:var(--accent)}
.sv-o[aria-pressed=true]{border-color:var(--accent);background:var(--accent-bg);color:var(--text);font-weight:700}
.sv-in{display:block;width:100%;margin-top:10px;padding:10px 12px;border:1px solid var(--border3);border-radius:8px;background:var(--bg);color:var(--text);font:inherit;font-size:14px;line-height:1.5}
.sv-in:focus{outline:none;border-color:var(--accent)}
.sv-in::placeholder{color:var(--text3)}
textarea.sv-in{min-height:76px;resize:vertical}
.sv-in[hidden]{display:none}
.sv-err{display:none;margin-top:8px;font-size:12px;color:#ef5350}
.sv-q.bad .sv-err{display:block}
.sv-ft{padding:14px 20px calc(14px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--border)}
.sv-msg{margin-bottom:10px;font-size:12px;line-height:1.5;color:#ef5350}
.sv-msg:empty{display:none}
.sv-go{width:100%;min-height:46px;border-radius:10px;background:#d8453b;color:#fff;font-size:15px;font-weight:700}
.sv-go:hover{background:#c63c33}
.sv-go:disabled{opacity:.6;cursor:default}
.sv-end{padding:36px 20px;text-align:center}
.sv-end img{width:120px}
.sv-no{margin-top:14px;font-size:18px;font-weight:700}
.sv-no b{margin-right:2px;font-size:44px;font-weight:800;line-height:1.1;color:var(--accent);font-variant-numeric:tabular-nums}
.sv-re{width:100%;min-height:44px;margin-top:8px;border:1px solid var(--border3);border-radius:10px;font-size:14px;font-weight:600;color:var(--text2)}
.sv-re:hover{border-color:var(--accent);color:var(--text)}
a.sv-go,a.sv-re{display:flex;align-items:center;justify-content:center;text-decoration:none}
.sv-later{margin-top:8px;padding:10px 16px;font-size:13px;color:var(--text2)}
.sv-end h2{margin-top:8px;font-size:18px}
.sv-end p{margin:6px 0 22px;font-size:13px;color:var(--text2)}
@media(max-width:700px){
  .sv-open{right:0;top:auto;bottom:-25px;transform:none;gap:3px}
  .sv-open img{width:48px}
  .sv-open span{padding:3px 9px;font-size:11px}
  .sv-ov{align-items:flex-end;padding:0}
  .sv-box{max-width:none;max-height:92vh;max-height:92dvh;border-radius:16px 16px 0 0;border-width:1px 0 0}
  .sv-in{font-size:16px}
}
@media(prefers-reduced-motion:reduce){.sv-open img{transition:none}}`;
  const IMG=new URL('icon/survey.webp',base).href;
  let ov=null,opener=null,sending=false,no=0;   // no: 내가 몇 번째 참여인지 (0이면 아직 안 함)

  let mine=null;   // 내가 낸 답변 (수정할 때 채워 넣는다)
  function key(){try{return localStorage.getItem(KEY_KEY);}catch(_){return null;}}
  function setMine(n,a){no=n;mine=a;opener.querySelector('span').textContent='설문 참여 인증';}
  const logged=()=>typeof getUser==='function'&&!!getUser()&&!!sbGetSession();
  function needLogin(){
    return `<div class="sv-end"><img src="${IMG}" alt=""><h2 id="sv-title">로그인하면 참여할 수 있어요</h2><p>중복 참여를 막으려고 계정당 한 번만 받고 있어요.</p><a class="sv-go" href="${new URL('login.html',base).href}">로그인</a><a class="sv-re" href="${new URL('register.html',base).href}">회원가입</a><button type="button" class="sv-later" data-close>닫기</button></div>`;
  }
  function cert(){
    return `<div class="sv-end"><img src="${IMG}" alt=""><div class="sv-no"><b>${Number(no).toLocaleString()}</b>번째 참여</div><h2 id="sv-title">답변 고마워요!</h2><p>남겨주신 의견은 업데이트에 참고할게요.</p><button type="button" class="sv-go" data-close>닫기</button><button type="button" class="sv-re">답변 수정</button></div>`;
  }

  function form(){
    return `<div class="sv-hd"><img src="${IMG}" alt=""><div><h2 id="sv-title">디비룡 설문조사</h2><p>질문 5개 · 1분이면 끝나요</p></div><button type="button" class="sv-x" data-close aria-label="닫기">✕</button></div>
    <div class="sv-bd">${QS.map((q,i)=>q.multi
      ?`<div class="sv-q" role="group" aria-labelledby="sv-${q.id}" data-q="${q.id}"><span class="t" id="sv-${q.id}">${i+1}. ${q.t}<small>여러 개 선택</small></span>
        <div class="sv-os">${q.o.map(o=>`<button type="button" class="sv-o" aria-pressed="false" data-o="${o}">${o===ETC?'기타 (직접 입력)':o}</button>`).join('')}</div>
        <input class="sv-in" maxlength="200" placeholder="${q.etc}" aria-label="기타 내용" hidden><div class="sv-err" role="alert"></div></div>`
      :`<div class="sv-q" data-q="${q.id}"><label class="t" for="sv-${q.id}">${i+1}. ${q.t}<small>선택</small></label>
        <textarea class="sv-in" id="sv-${q.id}" maxlength="1000" placeholder="${q.ph}"></textarea></div>`).join('')}</div>
    <div class="sv-ft"><div class="sv-msg" role="alert"></div><button type="button" class="sv-go">제출하기</button></div>`;
  }
  // 설문 창 그리기 — 이미 낸 답변이 있으면 채워서 보여준다
  function showForm(){
    ov.querySelector('.sv-box').innerHTML=form();
    if(!mine)return;
    ov.querySelector('.sv-hd p').textContent='답변을 고친 뒤 [수정하기]를 눌러주세요';
    ov.querySelector('.sv-go').textContent='수정하기';
    QS.forEach(q=>{
      const box=ov.querySelector(`[data-q="${q.id}"]`),inp=box.querySelector('.sv-in'),v=mine[q.id];
      if(!q.multi){inp.value=typeof v==='string'?v:'';return;}
      const sel=v&&Array.isArray(v.pick)?v.pick:[];
      box.querySelectorAll('.sv-o').forEach(b=>b.setAttribute('aria-pressed',sel.includes(b.dataset.o)));
      inp.hidden=!sel.includes(ETC);inp.value=v&&v.etc||'';
    });
  }
  function pick(btn){
    const box=btn.closest('.sv-q'),q=QS.find(x=>x.id===box.dataset.q);
    const on=btn.getAttribute('aria-pressed')!=='true';
    btn.setAttribute('aria-pressed',on);
    // '다 해결됨 / 딱히 없음'은 다른 답과 같이 고를 수 없다
    if(on&&q.only)box.querySelectorAll('.sv-o').forEach(b=>{
      if(b!==btn&&(btn.dataset.o===q.only||b.dataset.o===q.only))b.setAttribute('aria-pressed',false);});
    const etc=box.querySelector(`[data-o="${ETC}"]`).getAttribute('aria-pressed')==='true',inp=box.querySelector('.sv-in');
    const was=inp.hidden;inp.hidden=!etc;
    if(etc&&was&&btn.dataset.o===ETC)inp.focus();
    box.classList.remove('bad');
  }
  function collect(){
    const a={};let bad=null;
    QS.forEach(q=>{
      const box=ov.querySelector(`[data-q="${q.id}"]`),inp=box.querySelector('.sv-in'),txt=inp.value.trim();
      if(!q.multi){a[q.id]=txt;return;}
      const sel=[...box.querySelectorAll('.sv-o[aria-pressed=true]')].map(b=>b.dataset.o);
      const etc=sel.includes(ETC);
      const err=!sel.length?'하나 이상 골라주세요.':(etc&&!txt?'기타 내용을 적어주세요.':'');
      box.querySelector('.sv-err').textContent=err;box.classList.toggle('bad',!!err);
      if(err&&!bad)bad=box;
      a[q.id]={pick:sel,etc:etc?txt:''};
    });
    if(bad){bad.scrollIntoView({behavior:'smooth',block:'center'});return null;}
    return a;
  }
  async function submit(){
    if(sending)return;
    const a=collect();if(!a)return;
    const go=ov.querySelector('.sv-go'),msg=ov.querySelector('.sv-msg');
    sending=true;go.disabled=true;go.textContent='저장 중…';msg.textContent='';
    try{
      const n=await sbRpc('submit_survey',{p_survey:ID,p_answers:a,p_key:key()});
      setMine(Number(n)||1,a);
      ov.querySelector('.sv-box').innerHTML=cert();
      ov.querySelector('[data-close]').focus();
    }catch(e){
      msg.textContent=!logged()?'로그인이 풀렸어요. 다시 로그인한 뒤 제출해주세요.':'저장하지 못했어요. 잠시 후 다시 눌러주세요.'+(PUBLIC?'':' [관리자용] '+(e.message||e));
      go.disabled=false;go.textContent=mine?'수정하기':'제출하기';
    }
    sending=false;
  }
  function open(){
    if(!ov){
      ov=d.createElement('div');ov.className='sv-ov';
      ov.innerHTML='<div class="sv-box" role="dialog" aria-modal="true" aria-labelledby="sv-title"></div>';
      d.body.appendChild(ov);
      let downOnBg=false;
      ov.addEventListener('pointerdown',e=>{downOnBg=e.target===ov;});
      ov.addEventListener('click',e=>{
        if((e.target===ov&&downOnBg)||e.target.closest('[data-close]'))return close();
        const o=e.target.closest('.sv-o');if(o)return pick(o);
        if(e.target.closest('.sv-re')){showForm();return ov.querySelector('[data-close]').focus();}
        if(e.target.closest('.sv-go'))submit();
      });
      ov.addEventListener('keydown',e=>{
        if(e.key==='Escape')return close();
        if(e.key!=='Tab')return;
        const f=[...ov.querySelectorAll('a,button,input,textarea')].filter(x=>!x.disabled&&!x.hidden);
        const first=f[0],last=f[f.length-1];
        if(e.shiftKey&&d.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&d.activeElement===last){e.preventDefault();first.focus();}
      });
      showForm();
    }
    if(!logged())ov.querySelector('.sv-box').innerHTML=needLogin();
    else if(no)ov.querySelector('.sv-box').innerHTML=cert();
    else if(!ov.querySelector('.sv-bd'))showForm();
    ov.classList.add('open');d.body.style.overflow='hidden';
    ov.querySelector('[data-close]').focus();
  }
  function close(){ov.classList.remove('open');d.body.style.overflow='';if(opener)opener.focus();}

  async function start(){
    const hero=d.querySelector('.hero');if(!hero||typeof sbRpc!=='function')return;
    if(!PUBLIC&&(!w.ChamAccess||!await ChamAccess.isAdmin()))return;
    const st=d.createElement('style');st.textContent=CSS;d.head.appendChild(st);
    opener=d.createElement('button');opener.type='button';opener.className='sv-open';
    opener.innerHTML=`<img src="${IMG}" alt="" width="132"><span>설문조사 참여</span>`;
    opener.addEventListener('click',open);
    // 이미 참여했으면 누를 때 인증 화면부터 보여준다
    const k=key();
    if(logged()){
      try{const m=await sbRpc('my_survey',{p_survey:ID,p_key:k});if(m&&m.no)setMine(m.no,m.answers);}catch(_){}
    }
    hero.classList.add('sv-has');hero.appendChild(opener);
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(window,document);
