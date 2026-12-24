/* 공용 상수·수학·저장 도우미 */
export const W0 = 420;                      // 기본 월드 폭. 화면(HUD)·보스 아레나는 항상 이 폭이고, 항해 중에는 G.w 로 점점 넓어진다
export const PI = Math.PI, TAU = Math.PI * 2;
export const FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';

export const rnd = (a, b) => a + Math.random() * (b - a);
export const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const pickOf = a => a[Math.floor(Math.random() * a.length)];
export const easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
/** 부드러운 계단(0→1, 양끝에서 느리다). 0~1 밖은 그대로 넣지 않는다 */
export const smooth = f => f * f * (3 - 2 * f);
export const lerp = (a, b, f) => a + (b - a) * f;
export const frac = v => v - Math.floor(v);
/** 음수도 0~m 으로 접는 나머지 */
export const mod = (v, m) => ((v % m) + m) % m;
/** 고정 난수: 같은 i 면 늘 같은 0~1 */
export const h01 = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** 두 점({x, y}) 사이 거리 */
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** '#rrggbb' → 'rgba(r,g,b,a)' */
export const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; };

/* ---------- 저장: 봉인한 값만 믿는다 ----------
 * 모든 기록(별 조각·장비·성도 진행·최고 기록…)은 값 뒤에 서명을 붙여 저장한다. 저장소에서 값을 손으로 고치면 서명이 맞지 않아
 * 그 기록은 없던 것(기본값)이 된다. 서명이 없던 예전 기록은 처음 한 번만 그대로 받아 봉인한다(SEAL_MARK).
 * 디버그 훅(window.__dbg)에 손대면 그 판의 기록은 저장하지 않는다(taint). localStorage 는 막혀 있을 수 있으니 항상 try/catch 로 감싼다 */
const SEAL_MARK = 'swingby_seal', LOOSE = new Set(['swingby_mute', 'swingby_mode', 'swingby_quality']);   // 소리·모드·화질 설정은 봉인하지 않는다
const SEAL = { off: false, dead: false }, LEGACY_UNTIL = Date.UTC(2027, 0, 15);   // 서명 없는 예전 기록을 받아 주는 마지막 날(그 전에 한 번 열면 봉인된다)
function sign(key, v) { // cyrb53 변형: 키와 값과 고정된 소금을 섞은 53비트 해시
  const str = '\u2609' + key + '\u00b7' + v + '\u2604swingby', h = [0x9e3779b1, 0x85ebca6b];
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h[0] = Math.imul(h[0] ^ c, 2654435761); h[1] = Math.imul(h[1] ^ c, 1597334677); }
  h[0] = Math.imul(h[0] ^ (h[0] >>> 16), 2246822507) ^ Math.imul(h[1] ^ (h[1] >>> 13), 3266489909);
  h[1] = Math.imul(h[1] ^ (h[1] >>> 16), 2246822507) ^ Math.imul(h[0] ^ (h[0] >>> 13), 3266489909);
  return (4294967296 * (2097151 & h[1]) + (h[0] >>> 0)).toString(36);
}
const sealed = (key, v) => v + '\u0001' + sign(key, v);
function unseal(key, raw) { const i = raw.lastIndexOf('\u0001'); if (i < 0) return null; const v = raw.slice(0, i); return sign(key, v) === raw.slice(i + 1) ? v : null; }

/* ---------- 조작하면 영구히 멈춘다 ----------
 * 서명이 맞지 않는 기록, 봉인 표시만 지운 저장소, 바깥에서 써 넣은 별 조각(shop.js)을 만나면 이 기기에 표시를 여러 곳(localStorage ·
 * sessionStorage · 쿠키 · IndexedDB)에 남기고 게임을 멈춘다. 다음에 열어도 표시가 하나라도 남아 있으면 시작하지 않는다 */
const BAN = 'swingby_ban', BAN_DB = 'swingby_guard';
export const auto = () => { try { return !!navigator.webdriver; } catch (e) { return false; } };   // 자동 검사 브라우저(테스트 봇)
function banned() {
  try { if (localStorage.getItem(BAN) != null) return true; } catch (e) { /* 막힌 환경 */ }
  try { if (sessionStorage.getItem(BAN) != null) return true; } catch (e) { /* 막힌 환경 */ }
  try { return /(?:^|;\s*)swingby_ban=/.test(document.cookie); } catch (e) { return false; }
}
function mark() {
  try { localStorage.setItem(BAN, '1'); } catch (e) { /* 막힌 환경 */ }
  try { sessionStorage.setItem(BAN, '1'); } catch (e) { /* 막힌 환경 */ }
  try { document.cookie = BAN + '=1; max-age=315360000; path=/; SameSite=Lax'; } catch (e) { /* 막힌 환경 */ }
  try { const r = indexedDB.open(BAN_DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => { try { r.result.transaction('b', 'readwrite').objectStore('b').put(1, 'ban'); } catch (e) { /* 막힌 환경 */ } }; } catch (e) { /* 막힌 환경 */ }
}
/** 화면을 지우고 멈춘다. 다시 열어도 같다 */
function crash() {
  SEAL.off = true;
  try {
    const b = document.body; b.innerHTML = ''; b.style.cssText = 'margin:0;background:#000;color:#c33;font:14px monospace;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center';
    b.textContent = 'FATAL: save data integrity violation (0xE7)';
  } catch (e) { /* 문서 없음 */ }
  throw new Error('swingby: save data integrity violation');
}
/** 조작을 만나 멈췄는가(main.js 는 이때 루프를 돌리지 않는다) */
export const isDead = () => !!SEAL.dead;
/** 조작을 만났다: 표시를 남기고 멈춘다 */
export function ban(why) { if (SEAL.off && SEAL.dead) return; SEAL.dead = why || true; mark(); crash(); }
if (banned()) ban('mark');   // 이전에 걸렸다: 지워진 곳이 있으면 다시 남긴다
try { // IndexedDB 에만 남은 표시(다른 저장소를 지웠다)
  const r = indexedDB.open(BAN_DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('b');
  r.onsuccess = () => { try { const q = r.result.transaction('b').objectStore('b').get('ban'); q.onsuccess = () => { if (q.result) ban('idb'); }; } catch (e) { /* 막힌 환경 */ } };
} catch (e) { /* 막힌 환경 */ }
(function sealLegacy() { // 처음 한 번: 서명 없는 예전 기록을 봉인한다
  try {
    if (localStorage.getItem(SEAL_MARK) != null) return;
    const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    const own = keys.filter(k => k.startsWith('swingby_') && !LOOSE.has(k));
    // 봉인 표시만 지우고 값을 고친 경우(서명된 기록이 남아 있다)와, 봉인을 시작한 뒤 한참 지나 새로 생긴 서명 없는 기록은 받지 않는다
    if (own.some(k => (localStorage.getItem(k) || '').indexOf('\u0001') >= 0)) { ban('mark'); return; }   // 봉인 표시만 지웠다
    if (Date.now() > LEGACY_UNTIL && !auto()) { own.forEach(k => { if ((localStorage.getItem(k) || '').indexOf('\u0001') < 0) localStorage.removeItem(k); }); localStorage.setItem(SEAL_MARK, sealed(SEAL_MARK, '1')); return; }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), v = localStorage.getItem(k);
      if (k.startsWith('swingby_') && !LOOSE.has(k) && v != null && v.indexOf('\u0001') < 0) localStorage.setItem(k, sealed(k, v));
    }
    localStorage.setItem(SEAL_MARK, sealed(SEAL_MARK, '1'));
  } catch (e) { /* 저장 불가 환경 */ }
})();
export function load(key, def) {
  let raw; try { raw = localStorage.getItem(key); } catch (e) { return def; }
  if (raw == null) return def; if (LOOSE.has(key)) return raw;
  const v = unseal(key, raw); if (v == null) ban('seal:' + key);   // 서명이 맞지 않거나 봉인 뒤에 서명 없이 써 넣었다
  return v;
}
export function save(key, val) {
  if (SEAL.off && !LOOSE.has(key)) return;
  try { localStorage.setItem(key, LOOSE.has(key) ? String(val) : sealed(key, String(val))); } catch (e) { /* 저장 불가 환경 */ }
}
/** 이 판의 기록을 더는 저장하지 않는다(디버그 훅을 건드렸다) */
export const taint = () => { SEAL.off = true; };
/** 각도 차이(to - from)를 -π ~ π 로 접는다 */
export const angDiff = (to, from) => { let d = to - from; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
/** 케플러 방정식 M = E − e·sinE 를 뉴턴법으로 푼다(이심 근점 이각 E) */
export const kepler = (M, e) => { let E = M + e * Math.sin(M); for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; };
