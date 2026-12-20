// AI도 사람과 같은 hold/release 입력만 보낸다. 한 바퀴 안에서 첫 충돌 대상을 평가.
import { CAP, CHARGE, HZ, ORBIT, TURN, heading, threatens } from './siege-core.js';

export function pilot(level=1) {
  let launchAt=0, planet=-1, visits=0;
  return (m,team) => {
    const ship=m.ships[team], foe=m.ships[1-team], base=m.bases[1-team];
    if(ship.p<0) { planet=-1; return ''; }
    if(ship.p!==planet || launchAt<m.tick) {
      planet=ship.p;
      const p=m.planets[planet], wait=[96,54,24][level]+(visits*17+team*9)%21;
      let best=-Infinity;
      visits++;
      const targets=[...m.planets,base], home=m.bases[team];
      for(let f=wait;f<wait+120;f++) {
        const a=heading(ship)+ship.dir*f*TURN/HZ;
        const dx=Math.cos(a),dy=Math.sin(a);
        const x=p.x+ship.dir*dy*ORBIT,y=p.y-ship.dir*dx*ORBIT;
        let closest=Infinity, score=-999;
        for(const q of targets) {
          if(q===p) continue;
          const along=(q.x-x)*dx+(q.y-y)*dy, miss=Math.abs((q.x-x)*dy-(q.y-y)*dx);
          const radius=q===base?38:CAP-4;
          if(along<=0 || miss>radius) continue;
          const entry=along-Math.sqrt(radius*radius-miss*miss);
          if(entry>=closest) continue;
          closest=entry;
          const steal=q.id===foe.p && !foe.shield;
          score=q===base?1500:800-Math.hypot(q.x-base.x,q.y-base.y)
            +(q.item?95:0)+(steal?160:0);
          if(level>0 && q!==base) {
            // 방어선에 들어온 적을 쫓아내고, 손상된 기지를 수리할 기회를 찾는다.
            if(steal && Math.hypot(q.x-home.x,q.y-home.y)<240) score+=220;
            if(q.item==='repair') score+=home.hp<75?130:-90;
            if(q.id===foe.p && foe.shield) score-=260;
          }
          score-=miss*1.3+f*.72;
        }
        if(score>best) { best=score; launchAt=m.tick+f; }
      }
    }
    if(m.tick>=launchAt) return 'release';
    // 에이스만 이미 예고된 공격에 맞을 공전 위치를 내다보고 일찍 떠난다.
    if(level===2 && !ship.shield) {
      const p=m.planets[ship.p];
      for(const h of m.hazards) {
        const left=h.at-m.tick;
        if(h.team===team || left!==18 || launchAt<=m.tick+left) continue;
        const a=ship.angle+ship.dir*TURN*left/HZ;
        if(threatens(h,{x:p.x+ORBIT*Math.cos(a),y:p.y+ORBIT*Math.sin(a)})) return 'release';
      }
    }
    return level===0 && visits%2===1 && launchAt-m.tick>CHARGE-3 ? '' : 'hold';
  };
}
