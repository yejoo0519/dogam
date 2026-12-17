// ── http 로 들어온 경우 https 로 이동 (http 에서는 로그인 암호화 기능이 동작하지 않음) ──
(function(){
  try {
    var h = location.hostname;
    if (location.protocol === 'http:' && (h === 'dbryong.com' || h === 'www.dbryong.com')) {
      location.replace('https://dbryong.com' + location.pathname + location.search + location.hash);
    }
  } catch (e) {}
})();

// ── 옛 주소(yejoo0519.github.io) 저장 데이터 1회 이동 ──
// dbryong.com 에서 처음 접속한 브라우저만, 옛 주소 쪽 이동 페이지를 한 번 거쳐 돌아옵니다.
(function(){
  try {
    var h = location.hostname;
    if (h !== 'dbryong.com' && h !== 'www.dbryong.com') return;
    if (/\/move\.html$/.test(location.pathname)) return;
    if (location.protocol !== 'https:') return; // http 이면 위에서 https 로 이동 중이므로 건너뜀
    if (localStorage.getItem('dbr_moved')) return;
    localStorage.setItem('dbr_moved', 'pending');
    if (localStorage.getItem('dbr_moved') !== 'pending') return; // 저장소 차단 시 무한 이동 방지
    document.documentElement.style.visibility = 'hidden';
    location.replace('https://yejoo0519.github.io/dogam-move/?r=' +
      encodeURIComponent(location.pathname + location.search + location.hash));
  } catch (e) {}
})();

// ── FOUC 방지: 렌더링 전 data-theme 즉시 설정 ──
(function(){
  var t = localStorage.getItem('theme') || 'dark';
  if (t === 'dark' || t === 'light' || t === 'beige') {
    document.documentElement.setAttribute('data-theme', t);
  }
})();

// 테마 관리
const THEME_ASSET_BASE=new URL('../',document.currentScript.src).href;
const THEMES = {
  dark:  { name: '🌙 Dark',   file: THEME_ASSET_BASE+'theme-dark.css' },
  light: { name: '☀️ Light', file: THEME_ASSET_BASE+'theme-light.css' },
  beige: { name: '🍂 Beige', file: THEME_ASSET_BASE+'theme-beige.css' },
  custom:{ name: '🎨 Custom', file: null }
};

function applyTheme(id, customVars) {
  const link = document.getElementById('theme-css');
  if(!link) return;
  if(id === 'custom' && customVars) {
    link.href = THEME_ASSET_BASE+'theme-dark.css'; // 베이스
    let style = document.getElementById('custom-theme-style');
    if(!style) { style = document.createElement('style'); style.id = 'custom-theme-style'; document.head.appendChild(style); }
    style.textContent = `:root {
      --bg: ${customVars.bg};
      --bg2: ${customVars.bg2};
      --bg3: ${customVars.bg3};
      --border: ${customVars.border};
      --border2: ${customVars.border};
      --border3: ${customVars.border};
      --text: ${customVars.text};
      --text2: ${customVars.text2};
      --text3: ${customVars.text3};
      --text4: ${customVars.text4};
      --accent: ${customVars.accent};
      --accent-bg: ${customVars.accent}26;
      --accent-border: ${customVars.accent}66;
    }`;
  } else {
    const style = document.getElementById('custom-theme-style');
    if(style) style.textContent = '';
    link.href = THEMES[id]?.file || THEME_ASSET_BASE+'theme-dark.css';
  }
}

function loadSavedTheme() {
  const saved = localStorage.getItem('theme') || 'dark';
  const custom = JSON.parse(localStorage.getItem('theme-custom') || 'null');
  applyTheme(saved, custom);
}

function saveTheme(id, customVars) {
  localStorage.setItem('theme', id);
  if(id === 'custom' && customVars) localStorage.setItem('theme-custom', JSON.stringify(customVars));
  applyTheme(id, customVars);
}

// 테마 설정 모달 열기
function openThemeModal() {
  const existing = document.getElementById('theme-modal-overlay');
  if(existing) { existing.style.display = 'flex'; return; }

  const current = localStorage.getItem('theme') || 'dark';
  const custom = JSON.parse(localStorage.getItem('theme-custom') || 'null') || {
    bg:'#1a1a2e', bg2:'#1e1e30', bg3:'#252538',
    border:'#333', text:'#eeeeee', text2:'#aaaaaa',
    text3:'#888888', text4:'#666666', accent:'#5dcff5'
  };

  const overlay = document.createElement('div');
  overlay.id = 'theme-modal-overlay';
  overlay.style.cssText = 'display:flex;position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:9999;align-items:center;justify-content:center';
  overlay.onclick = e => { if(e.target === overlay) overlay.style.display = 'none'; };

  overlay.innerHTML = `
    <div style="background:var(--bg2);border:1px solid var(--border);border-radius:12px;padding:24px;width:90%;max-width:380px;position:relative">
      <button onclick="document.getElementById('theme-modal-overlay').style.display='none'" style="position:absolute;top:12px;right:14px;background:none;border:none;color:var(--text2);font-size:18px;cursor:pointer">✕</button>
      <div style="font-size:16px;font-weight:700;color:var(--text);margin-bottom:16px">🎨 Theme Settings</div>

      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px">
        ${Object.entries(THEMES).map(([id, t]) => `
          <button onclick="selectTheme('${id}')" id="theme-btn-${id}"
            style="padding:10px 14px;border-radius:8px;border:2px solid ${current===id ? 'var(--accent)' : 'var(--border)'};
            background:${current===id ? 'var(--accent-bg)' : 'var(--bg3)'};
            color:${current===id ? 'var(--accent)' : 'var(--text2)'};
            font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;text-align:left">
            ${t.name}
          </button>
        `).join('')}
      </div>

      <div id="custom-options" style="display:${current==='custom'?'block':'none'}">
        <div style="font-size:12px;color:var(--text3);margin-bottom:8px">Custom Colors</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          ${[
            ['bg','Background'],['bg2','Card BG'],['bg3','Button BG'],
            ['border','Border'],['text','Text'],['text2','Subtext'],
            ['accent','Accent']
          ].map(([key, label]) => `
            <div style="display:flex;align-items:center;gap:6px">
              <input type="color" id="cv-${key}" value="${custom[key]||'#5dcff5'}"
                style="width:28px;height:28px;border:none;border-radius:4px;cursor:pointer;background:none">
              <span style="font-size:11px;color:var(--text3)">${label}</span>
            </div>
          `).join('')}
        </div>
        <button onclick="applyCustom()" style="margin-top:12px;width:100%;padding:9px;background:var(--accent-bg);border:1px solid var(--accent-border);border-radius:8px;color:var(--accent);font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">
          Apply
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

function selectTheme(id) {
  document.querySelectorAll('[id^="theme-btn-"]').forEach(b => {
    b.style.border = '2px solid var(--border)';
    b.style.background = 'var(--bg3)';
    b.style.color = 'var(--text2)';
  });
  const btn = document.getElementById(`theme-btn-${id}`);
  if(btn) {
    btn.style.border = '2px solid var(--accent)';
    btn.style.background = 'var(--accent-bg)';
    btn.style.color = 'var(--accent)';
  }
  document.getElementById('custom-options').style.display = id === 'custom' ? 'block' : 'none';
  if(id !== 'custom') saveTheme(id);
}

function applyCustom() {
  const keys = ['bg','bg2','bg3','border','text','text2','text3','text4','accent'];
  const vals = {};
  keys.forEach(k => {
    const el = document.getElementById(`cv-${k}`);
    if(el) vals[k] = el.value;
  });
  // text3, text4 자동 계산
  if(!vals.text3) vals.text3 = vals.text2;
  if(!vals.text4) vals.text4 = vals.text2;
  saveTheme('custom', vals);
  document.getElementById('theme-modal-overlay').style.display = 'none';
}

// 페이지 로드 시 테마 적용
loadSavedTheme();
