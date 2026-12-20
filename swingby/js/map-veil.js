/* 지도에서 못 가는(또는 안 고른) 노드를 흐리게 그리는 장막(성도 map-ui.js · 블랙쉽 작전 지도 ops-map-ui.js 공용).
 * 그림 자체를 어둡게 한 장으로 그린 뒤 그 한 장을 반투명하게 얹는다(겹친 장식끼리 비치지 않는다).
 * 노드를 그릴 때 모아 두었다가(add) 한 번에 처리한다(flush): 밑바탕을 떠 두고 → 투명하게 비운 띠에 노드만 그려 →
 * 그림 위에만(source-atop) 어두운 남빛을 덮고 → 그림 전체를 한 번에 덜 불투명하게(destination-out) → (blur 면 띠 한 장을 흐리게 다시 얹고) → 떠 둔 밑바탕을 뒤에 깐다(destination-over).
 * 메인 캔버스를 읽는 것은 무리마다 한 번. 흐림 필터는 면마다가 아니라 띠 한 장에 한 번만 건다(면 수백 개마다 필터가 돌면 크게 느려진다).
 * 무리 o: { a 남는 불투명도 · k 덮는 어둠 · blur 흐림(화면 픽셀, 없으면 0) } */
import { g } from './state.js';
import { clamp } from './util.js';

const BG = document.createElement('canvas'), BGX = BG.getContext('2d');
const FG = document.createElement('canvas'), FGX = FG.getContext('2d');
const fit = (c, W, h) => { if (c.width < W || c.height < h) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, h); } };

/** groups: 그리는 순서대로의 무리 목록 */
export function veilQueue(groups) {
  const Q = [];
  return {
    add(y, o, draw) { Q.push({ y, o, draw }); },
    /** R: 노드 하나가 위아래로 번지는 넉넉한 반지름 */
    flush(R) {
      if (!Q.length) return;
      const m = g.getTransform(), W = g.canvas.width, H = g.canvas.height;
      for (const o of groups) {   // 무리마다: 가로 전체 띠를 비우고 노드만 그린 뒤, 띠 전체를 한 번에 어둡게·반투명하게
        const q = Q.filter(e => e.o === o); if (!q.length) continue;
        let t = Infinity, u = -Infinity; for (const e of q) { t = Math.min(t, e.y - R); u = Math.max(u, e.y + R); }
        const y0 = clamp(Math.floor(m.d * t + m.f), 0, H), h = clamp(Math.ceil(m.d * u + m.f), 0, H) - y0;
        if (h <= 0) continue;
        fit(BG, W, h);
        BGX.clearRect(0, 0, W, h); BGX.drawImage(g.canvas, 0, y0, W, h, 0, 0, W, h);   // 밑바탕을 떠 두고
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, y0, W, h); g.beginPath(); g.rect(0, y0, W, h); g.restore();
        g.save(); g.clip(); for (const e of q) e.draw(); g.restore();   // 비운 띠 안에만 노드를 그린다(띠 밖으로 번지지 않게)
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8,10,26,' + o.k + ')'; g.fillRect(0, y0, W, h);   // 그림 위에만 어둡게
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,' + (1 - o.a) + ')'; g.fillRect(0, y0, W, h);   // 그림 전체를 한 번에 반투명하게
        if (o.blur) {   // 띠 한 장을 떠서 흐리게 다시 얹는다
          fit(FG, W, h); FGX.clearRect(0, 0, W, h); FGX.drawImage(g.canvas, 0, y0, W, h, 0, 0, W, h);
          g.globalCompositeOperation = 'source-over'; g.clearRect(0, y0, W, h);
          g.filter = 'blur(' + o.blur * m.a + 'px)'; g.drawImage(FG, 0, 0, W, h, 0, y0, W, h); g.filter = 'none';
        }
        g.globalCompositeOperation = 'destination-over'; g.drawImage(BG, 0, 0, W, h, 0, y0, W, h);   // 밑바탕을 뒤에
        g.restore();
      }
      Q.length = 0;
    }
  };
}
