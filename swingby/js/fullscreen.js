/* 전체 화면(PC 전용): 우하단 버튼과 F 키. 마우스가 있고 브라우저가 전체 화면을 허용할 때만 켜진다. 나가기는 같은 버튼·F·Esc */
const root = document.documentElement, mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
const element = () => document.fullscreenElement || document.webkitFullscreenElement;
export const canFullscreen = () => mouse.matches && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
export const isFullscreen = () => !!element();
/** 브라우저가 거절하면(권한 없음 등) 창 모드로 그대로 둔다 */
export function toggleFullscreen() {
  if (!canFullscreen()) return;
  const p = isFullscreen() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
  if (p && p.catch) p.catch(() => {});
}
