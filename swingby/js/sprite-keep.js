/* 한 번 구워 두고 다시 쓰는 캔버스(스프라이트)가 살아 있는지 지켜본다.
 * 폰에서는 배경 복귀나 GPU 메모리 회수 뒤 캔버스 객체는 그대로인데 그림만 비는 일이 있다(contextlost 뒤 복구되며 지워지거나, 이벤트 없이 비기도 한다).
 * 그러면 다시 굽지 않는 한 그 그림(블랙홀 원반·창조의 기둥 등)이 통째로 사라진다.
 * keep(canvases) 는 검사 함수를 돌려준다: false 면 다시 구워야 한다. 잃음 이벤트 · isContextLost · 그림이 있던 한 픽셀을 주기적으로 읽어 확인한다 */
const CHECK_MS = 1000;   // 픽셀 확인 주기(매 프레임 GPU 를 읽지 않는다)
const TURN_MS = 200;     // 판이 많아도 읽기는 전체를 통틀어 이 간격에 한 번(읽을 때마다 GPU 가 멈춰 기다린다)
const GRID = 12;         // 처음 구운 그림에서 칠해진 픽셀을 찾는 격자

/** 칠해진 픽셀 하나(없으면 null). 구운 직후 한 번만 읽는다 */
function paintedPixel(c) {
  const w = c.width, h = c.height; if (!w || !h) return null;
  const d = c.getContext('2d').getImageData(0, 0, w, h).data;
  for (let j = 1; j < GRID; j++) for (let i = 1; i < GRID; i++) {
    const x = Math.floor(w * i / GRID), y = Math.floor(h * j / GRID);
    if (d[(y * w + x) * 4 + 3] > 8) return [x, y];
  }
  return null;
}
let turn = 0, alarm = 0;   // 다음에 읽어도 되는 때 · 빈 판을 찾은 횟수(하나가 비었으면 나머지도 차례를 기다리지 않고 바로 확인한다)
document.addEventListener('visibilitychange', () => { if (!document.hidden) alarm++; });   // 배경에서 돌아온 직후에도 바로 확인한다
/** canvases: 함께 구운 캔버스(하나 또는 배열). 첫 캔버스의 칠해진 픽셀로 그림이 남았는지 본다 */
export function keep(canvases) {
  const list = [].concat(canvases), c0 = list[0], x0 = c0.getContext('2d'), px = paintedPixel(c0);
  let lost = false, next = performance.now() + CHECK_MS * Math.random(), seen = alarm;
  for (const c of list) for (const ev of ['contextlost', 'contextrestored']) c.addEventListener(ev, () => { lost = true; });
  return () => {
    if (lost || x0.isContextLost?.() || !c0.width) return false;
    if (!px) return true;
    const now = performance.now(); if (seen === alarm && (now < next || now < turn)) return true;
    next = now + CHECK_MS; turn = now + TURN_MS; seen = alarm;
    if (x0.getImageData(px[0], px[1], 1, 1).data[3] > 0) return true;
    alarm++; return false;
  };
}
/** 한 번 굽는 묶음: build() 가 { ...캔버스들 } 을 돌려주고, canvasesOf(그 값) 이 지켜볼 캔버스들. 잃으면 다음에 부를 때 다시 굽는다 */
export function baked(build, canvasesOf) {
  let v = null, ok = null;
  return () => { if (!v || !ok()) { v = build(); ok = keep(canvasesOf(v)); } return v; };
}
