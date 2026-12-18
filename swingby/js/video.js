/* 영상 모드(임시판 전용): 플레이 영상을 찍기 쉽게 화면 구석의 🎬 버튼으로 HUD 숨기기 · 무적 · 슬로모션 · 터치 표시 · 스테이지 바로 시작을 켜고 끈다.
 * 게임 로직은 건드리지 않고, draw.js · death.js · main.js 가 VID 값을 읽기만 한다. 설정은 이 기기에 저장된다. */
import { MAP } from './data.js';

const KEY = 'swingby_video';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }

/** hud: HUD(점수·산소·버튼·빌드 번호)를 그린다 · inv: 무적(죽으면 가장 가까운 행성으로 되돌아온다) · speed: 게임 속도 · taps: 터치 자국 · ghost: 🎬 버튼까지 투명하게 */
export const VID = Object.assign({ hud: false, inv: true, speed: 1, taps: true, ghost: false }, saved);
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(VID)); } catch (e) { /* 저장 못 해도 이번 판은 그대로 */ } };

const SPEEDS = [1, .75, .5, .25];

export function installVideo() {
  const css = document.createElement('style');
  css.textContent = `
#vid-btn{position:fixed;left:max(8px,env(safe-area-inset-left));bottom:max(8px,env(safe-area-inset-bottom));z-index:20;width:44px;height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(10,14,30,.7);color:#fff;font:20px/44px system-ui;text-align:center;cursor:pointer;touch-action:manipulation;transition:opacity .2s}
#vid-btn.ghost{opacity:0}
#vid-panel{position:fixed;left:max(8px,env(safe-area-inset-left));bottom:calc(max(8px,env(safe-area-inset-bottom)) + 52px);z-index:21;width:230px;padding:12px;border-radius:14px;background:rgba(8,11,24,.94);border:1px solid rgba(125,211,255,.3);color:#e8f4ff;font:13px/1.35 "Pretendard","Noto Sans KR",system-ui,sans-serif;display:none;box-shadow:0 8px 30px rgba(0,0,0,.5)}
#vid-panel.open{display:block}
#vid-panel h4{margin:0 0 8px;font-size:14px;color:#7dd3ff}
#vid-panel label{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid rgba(255,255,255,.07)}
#vid-panel input[type=checkbox]{width:20px;height:20px;accent-color:#7dd3ff}
#vid-panel select,#vid-panel button{font:inherit;color:#fff;background:#18213d;border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:5px 8px}
#vid-panel .row{display:flex;gap:6px;margin-top:8px}
#vid-panel .row button{flex:1}
#vid-panel small{display:block;margin-top:8px;color:rgba(232,244,255,.55);font-size:11px}`;
  document.head.appendChild(css);

  const btn = document.createElement('div');
  btn.id = 'vid-btn'; btn.textContent = '🎬'; btn.title = '영상 모드 설정 (V)';
  const panel = document.createElement('div');
  panel.id = 'vid-panel';
  const q = new URLSearchParams(location.search), cur = q.get('stage') || '';
  const stages = MAP.filter(n => n.boss).map(n => `<option value="${n.id}"${n.id === cur ? ' selected' : ''}>${n.id} · ${n.n}</option>`).join('');
  panel.innerHTML = `<h4>🎬 영상 모드</h4>
<label>HUD 보이기<input type="checkbox" data-k="hud"></label>
<label>무적<input type="checkbox" data-k="inv"></label>
<label>터치 자국<input type="checkbox" data-k="taps"></label>
<label>속도<select data-k="speed">${SPEEDS.map(s => `<option value="${s}">${s}x</option>`).join('')}</select></label>
<label>🎬 버튼 투명하게<input type="checkbox" data-k="ghost"></label>
<label>시작<select id="vid-stage"><option value="">처음부터(일반)</option>${stages}</select></label>
<div class="row"><button id="vid-go">이 조건으로 다시 시작</button></div>
<div class="row"><button id="vid-close">닫기</button></div>
<small>투명해져도 왼쪽 아래 구석을 누르면 다시 열립니다. 키보드: V 열기/닫기 · H HUD · 1~4 속도<br>스테이지 시작은 기록이 저장되지 않는 체험판입니다.</small>`;
  document.body.append(btn, panel);

  const sync = () => {
    for (const el of panel.querySelectorAll('[data-k]')) { const k = el.dataset.k; if (el.type === 'checkbox') el.checked = !!VID[k]; else el.value = String(VID[k]); }
    btn.classList.toggle('ghost', VID.ghost && !panel.classList.contains('open'));
  };
  const toggle = open => { panel.classList.toggle('open', open == null ? !panel.classList.contains('open') : open); sync(); };
  panel.addEventListener('change', e => {
    const el = e.target, k = el.dataset && el.dataset.k; if (!k) return;
    VID[k] = el.type === 'checkbox' ? el.checked : +el.value; keep(); sync();
  });
  // 패널·버튼을 누른 것이 게임 탭으로 새지 않게
  for (const el of [btn, panel]) for (const ev of ['pointerdown', 'pointerup']) el.addEventListener(ev, e => e.stopPropagation());
  btn.addEventListener('click', () => toggle());
  panel.querySelector('#vid-close').addEventListener('click', () => toggle(false));
  panel.querySelector('#vid-go').addEventListener('click', () => {
    const id = panel.querySelector('#vid-stage').value, u = new URL(location.href);
    u.searchParams.delete('stage'); if (id) u.searchParams.set('stage', id);
    location.href = u.toString();
  });
  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'v') toggle();
    else if (k === 'h') { VID.hud = !VID.hud; keep(); sync(); }
    else if (k >= '1' && k <= '4') { VID.speed = SPEEDS[+k - 1]; keep(); sync(); }
  });
  sync();
}
