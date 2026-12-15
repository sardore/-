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

/** localStorage 는 막혀 있을 수 있으니 항상 try/catch 로 감싼다 */
export function load(key, def) { try { const v = localStorage.getItem(key); return v == null ? def : v; } catch (e) { return def; } }
export function save(key, val) { try { localStorage.setItem(key, String(val)); } catch (e) { /* 저장 불가 환경 */ } }
/** 각도 차이(to - from)를 -π ~ π 로 접는다 */
export const angDiff = (to, from) => { let d = to - from; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
/** 케플러 방정식 M = E − e·sinE 를 뉴턴법으로 푼다(이심 근점 이각 E) */
export const kepler = (M, e) => { let E = M + e * Math.sin(M); for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; };
