/* 정적 데이터 — 배경음악(audio.js 가 절차로 연주한다. 파일 없음). data.js 가 다시 내보낸다
 *
 * 곡(SONGS): 성도 지점 id 마다 하나, 그 밖에 title(타이틀·성도·정비소) · ops(블랙쉽) · escape(베텔게우스 탈출)
 *  key   으뜸음(MIDI) · sc 음계(SCALES) · prog 화음(음계 도수, 0부터) · bars 화음 하나의 마디 수 · bpm 빠르기
 *  pad   깔리는 화음 음색 · bass [리듬 16칸('x' 침 · '-' 한 옥타브 위), 음색] · arp [리듬 16칸, 화음음 차례, 옥타브, 음색]
 *  vol   곡 크기(없으면 1) · lead  주선율 [음색, 옥타브] · bell 반짝이는 종소리(마디마다 확률) · wind 바람 소리 크기 · drum 리듬(DRUMS) · swing 엇박 밀기(0~.3)
 *  fight 이 곡이 보스전에 따로 바뀌는 것(BOSS_MUSIC 기본 위에 덮는다) */
export const SCALES = {
  ion: [0, 2, 4, 5, 7, 9, 11], lyd: [0, 2, 4, 6, 7, 9, 11], mix: [0, 2, 4, 5, 7, 9, 10], dor: [0, 2, 3, 5, 7, 9, 10],
  aeo: [0, 2, 3, 5, 7, 8, 10], phr: [0, 1, 3, 5, 7, 8, 10], hmin: [0, 2, 3, 5, 7, 8, 11], pdom: [0, 1, 4, 5, 7, 8, 10],
  whole: [0, 2, 4, 6, 8, 10]
};

/** 드럼 리듬: 16칸 문자열. k 킥 · s 스네어 · h 하이햇 · r 림 · t 낮은 북 (대문자는 세게) */
export const DRUMS = {
  soft:   { k: 'x.......x.......', r: '....x.......x...' },
  pulse:  { k: 'x...x...x...x...', h: '..x...x...x...x.' },
  hand:   { t: 'x..x..x...x..x..', r: '....x.......x..x' },
  tick:   { k: 'x.......x.......', h: 'x.x.x.x.x.x.x.x.' },
  boss:   { k: 'X...x...X...x...', s: '....X.......X...', h: '..x...x...x...x.' },
  boss2:  { k: 'X..x..x.X..x....', s: '....X.......X..x', h: 'x.xxx.x.x.xxx.x.' },
  boss3:  { k: 'X.x.X..xX.x.X..x', s: '....X.......X.X.', h: 'xxxxxxxxxxxxxxxx', t: '..............xx' },
  drive:  { k: 'X...x..xX...x...', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' },
  run:    { k: 'X.x.X.x.X.x.X.x.', s: '....X.......X..X', h: 'xxxxxxxxxxxxxxxx' }
};

const A8 = 'x.x.x.x.x.x.x.x.', A16 = 'xxxxxxxxxxxxxxxx';
// 코로베이니키 민요 선율. 한 칸은 8분음표, -는 앞 음 연장, .은 쉼표.
// 화음이 바뀌어도 선율은 조의 으뜸음 기준으로 유지한다. 대문자는 위 옥타브, #은 솔♯.
const pitches = { e: -5, '#': -1, a: 0, b: 2, c: 3, d: 5, E: 7, F: 8, G: 10, A: 12 };
const refrain = ['E-bcd-cb', 'a-acE-dc', 'b--cd-E-', 'c-a-a---',
  'd-dFA-GF', 'E-cEE-dc', 'b-bcd-#-', 'a---a---'];
const answer = ['E---c---', 'd---b---', 'c---a---', '#---b---'];
function score(lines) {
  return lines.map(line => {
    const events = [];
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '-' || line[i] === '.') continue;
      let end = i + 1;
      while (line[end] === '-') end++;
      events.push([i * 2, (end - i) * 2, pitches[line[i]]]);
    }
    return events;
  });
}
const theme = [4, 0, 4, 0, 3, 0, 4, 0], bridge = [0, 3, 5, 4];
const folk = { chordScales: { 4: 'hmin' }, key: 57, sc: 'aeo', bars: 1, vol: .88 };

// 1~7은 음계 도수, 8·9·A·B·C는 위 옥타브. 한 칸은 8분음표.
// 앞 네 마디가 주제, 뒤 두 마디가 두 번째 종지. 전투는 짧은 선행음으로 강박을 치고 들어간다.
function route(key, sc, bpm, chords, tune, lead, pad, groove, arp = [0, 2, 1, 4, 2, 1]) {
  const scale = SCALES[sc], n = scale.length;
  const pitch = d => scale[d % n] + 12 * Math.floor(d / n);
  const [a,b,c,d,e,f] = tune.split(' ');
  const [i,j,k,l,m,p,q,r] = Array.from(chords, Number);
  const hook = [a,b,c,d,a,b,e,f];
  const progression = [i,j,k,l,i,j,m,p];
  // 브리지에서는 반주가 앞에 나오도록 선율을 길게 늘인다.
  const bridge = [q,r,m,p].map((root, index) => {
    const degree = step => (1 + root + step).toString(16);
    return index % 2 ? degree(2)+'--.'+degree(0)+'-'+degree(1)+degree(2)
      : degree(0)+'---'+degree(2)+'-'+degree(4)+'-';
  });
  function phrase(line, ornament) {
    const events = [];
    for (let x = 0; x < line.length; x++) {
      if (line[x] === '-' || line[x] === '.') continue;
      const degree = parseInt(line[x], 16) - 1;
      let end = x + 1;
      while (line[end] === '-') end++;
      const len = (end - x) * 2;
      const turn = ornament && len >= 4 && end < 8 && line[end] !== '.';
      events.push([x * 2, turn ? len - 1 : len, pitch(degree)]);
      if (turn) events.push([end * 2 - 1, 1, pitch(degree + (degree > 5 ? -1 : 1))]);
    }
    return events;
  }
  const chorus = hook.map(line => phrase(line, true));
  const verse = hook.map(line => phrase(line, false));
  const middle = bridge.map(line => phrase(line, false));
  // 보스의 응답부는 같은 도수를 16분음표 엇박으로 받아친다.
  const battle = chorus.map(bar => bar.flatMap(([at, len, note]) =>
    len >= 3 ? [[at, 2, note], [at + len - 1, 1, note - 12]] : [[at, len, note]]));
  const beat = grooves[groove];
  return {
    key, sc, bpm, bars: 1, pad, vol: .9, fadeIn: .09, lead: [lead, 1],
    bass: [beat.bass, beat.tone], arp: [beat.grid, arp, 1, beat.pluck], swing: beat.swing,
    prog: [...progression, q,r,m,p, i,j,m,p, ...progression],
    melody: [...verse, ...middle, ...verse.slice(4), ...chorus],
    groove: beat.drum,
    fight: { bpm: Math.min(172, bpm + 18), pad: 'dark', lead: ['trumpet', 1],
      melody: [...battle, ...middle, ...chorus.slice(4), ...battle.slice(0, 4), ...chorus.slice(4)],
      accent: 'resonantHorn', harmony: 'french', fadeIn: .012,
      bass: [beat.bass, 'sawBass'], arp: [A16, arp, 1, 'pluck'], swing: 0, vol: .84 }
  };
}
const grooves = {
  gallop: { bass:'x..-..x.x..-..x.', tone:'sawBass', grid:'..x.x..x..x.x..x', pluck:'pluck', drum:'drive' },
  orbit:  { bass:'x.....-.x..x..-.', tone:'pluckBass', grid:A16, pluck:'mallet', drum:'pulse' },
  bounce: { bass:'x..x..-.x.x..-..', tone:'pulseBass', grid:'..x..x.x..x..x.x', pluck:'bubble', drum:'boss2', swing:.14 },
  sprint: { bass:'x.x.-.x.x..x-.x.', tone:'sawBass', grid:A8, pluck:'pluck', drum:'boss2' },
  lift:   { bass:'x...-.x.x...-..x', tone:'pluckBass', grid:'..x...xx..x...xx', pluck:'mallet', drum:'boss' }
};

export const SONGS = {
  noteLobby: { ...folk, bpm: 76, pad: 'glass', bass: ['x...............', 'sub'],
    arp: ['....x.....x...x.', [2, 4, 1, 3, 2, 1], 1, 'mallet'], lead: ['soft', 1],
    prog: [...bridge, ...theme, ...bridge],
    melody: score([...answer, ...refrain, 'E---.cE-', 'd---.bd-', 'c--ba---', 'b---#-e-']) },
  noteFlight: { ...folk, bpm: 116, pad: 'warm', drum: 'drive', bass: ['x.....-.x..-..x.', 'pluckBass'],
    arp: ['..x.x..x..x.x..x', [0, 2, 4, 3, 2, 1], 1, 'pluck'], lead: ['reed', 1],
    prog: [...theme, ...bridge, 3, 5, 4, 0],
    melody: score([...refrain, 'E--.c-E-', 'd--.b-d-', 'c--.a-c-', '#-b-E---',
      '.d.FA-GF', 'E--c.Edc', 'b.cdE-b#', 'a---.ace']) },
  noteBoss: { ...folk, fadeIn: .006, accent: 'resonantHorn', harmony: 'french', bpm: 148, lead: ['trumpet', 1],
    // 대문자는 강세. R은 근음, F는 5도, C는 짧은 화음. 저음과 킥은 같은 악보를 쓴다.
    brass: [
      { line: 'R...f.R.F...r.c.', toms: '....X.......X...', hat: '..x...x...x...x.' },
      { line: 'R..r..c.F..f..c.', toms: '....X..x....X...', hat: '..x...X...x...X.' },
      { line: 'R.....c.F.....c.', toms: '........X.......', hat: '....x.......x...' },
      { line: 'R.c.F.c.R..rF.c.', toms: '....X.....x.X...', hat: '..x...x...x...xx' },
      { line: 'R...F...R.......', toms: '....X.....xxX.xx', hat: '..x...x.........' }
    ],
    rhythm: [0, 0, 1, 0, 1, 0, 1, 4, 2, 2, 2, 1, 2, 2, 1, 4, 3, 0, 3, 1, 3, 3, 1, 4],
    prog: [...theme, ...bridge, ...bridge, ...theme],
    melody: score([...refrain.slice(0, 3), 'c-a-a--.', 'd--FA-GF', 'E--cE-dc', 'b-bcd-E-', 'c-a-a---',
      ...answer, 'E---c-E-', 'd---b-d-', 'c--ba-c-', '#-b-E---',
      'E-bcdEcb', 'a-acEAdc', 'b-bcd-Eb', 'c-a-ea.c', 'd.FdA-GF', 'E-acE.dc', 'b.cdE-b#', 'a-a-a---']) },
  title: { key: 62, sc: 'lyd', prog: [0, 4, 5, 3], bars: 2, bpm: 70, pad: 'glass', bass: ['x.......x.......', 'sub'], arp: [A8, [0, 2, 1, 3, 2, 1, 0, 1], 1, 'mallet'], lead: ['soft', 1], bell: .35 },
  sun:   { key: 60, sc: 'ion', prog: [0, 5, 3, 4], bars: 2, bpm: 80, pad: 'warm', bass: ['x.......x...x...', 'sub'], arp: [A8, [0, 1, 2, 1], 1, 'pluck'], lead: ['soft', 1], bell: .2 },
  '1':   { key: 64, sc: 'mix', prog: [0, 6, 3, 0], bars: 2, bpm: 84, pad: 'warm', bass: ['x.....x...x.....', 'sub'], arp: [A8, [0, 1, 2, 3, 2, 1], 1, 'pluck'], lead: ['soft', 1], bell: .2 },
  '2A': route(62,'pdom',132,'01061031','5-535321 2-242-32 1.135-31 7-432-17 6-642342 2-421-21','reed','warm','gallop'),
  '2B': route(59,'aeo',126,'05263425','3-5.8-75 6-86A-98 5.553-21 2---.235 4-684-32 5-752-12','soft','glass','lift'),
  '3':  route(63,'dor',134,'03046323','1.35.353 4-6.8-64 3-13.531 2-572.32 7.27.542 4-64.321','reed','murk','bounce'),
  '4':  route(57,'aeo',128,'05263452','8--58-53 6.86A-98 5-35.3-2 7-2-7.25 4--68-64 5-752---','soft','glass','orbit'),
  '5A': route(60,'hmin',144,'05345432','1-151358 A-868-65 4.448-64 7-57B-97 6-8A8-65 7.575-32','french','dark','sprint'),
  '5B': route(64,'lyd',138,'01541450','3.5.8-53 4-646-42 6.86A-86 5---.234 9-642-46 5-752-35','soft','glass','orbit'),
  '6A': route(55,'dor',132,'03642360','5-3.1-35 6-4.8-64 7.275-42 5--32-15 A-985-32 4-648-65','horn','choir','lift'),
  // 쌍성의 춤은 16분음표 셋과 네 박의 엇갈림을 유지한다.
  '6B': route(61,'lyd',136,'04151450','158.158. 975.975. 246.9-64 6-8-A-98 246.246. 5-792-35','soft','choir','orbit',[0,2,1]),
  '7':  route(54,'phr',148,'01061634','1.118-75 2.226-42 1-351-53 7-427.21 6.426-42 7-247-21','reed','dark','sprint'),
  '8A': route(58,'lyd',142,'01451450','5-8.5358 9-646-89 C-975.35 A-868--- 9-946-42 5.579-75','horn','choir','orbit',[0,2,1,3,2,4,3,1]),
  '8B': route(61,'aeo',146,'05643425','3.313.58 6.646.8A 7.727-54 5-752-12 4.468.64 5-325-72','square','hollow','bounce'),
  '9':  route(63,'mix',124,'03643460','5--31.35 6--48.64 7-2.4-72 5---.234 6--48-96 5-752-35','soft','choir','lift'),
  '10': route(57,'mix',140,'06346435','1-35.585 7-24.742 4-68.864 5-79C-97 7-42.427 5-752---','french','choir','gallop'),
  '11': route(62,'hmin',150,'03543452','5.355.78 8.648.64 6-8A6-53 7-57.975 8.648-96 7-957-32','reed','dark','sprint'),
  '12': route(64,'lyd',144,'04151405','8.535.38 7.259.75 6.424.69 A-868-65 9.646.42 5-797-25','soft','glass','orbit',[0,3,1,4,2,5]),
  '13': route(58,'dor',146,'05346320','1-8.5351 6-A.8686 4-8.6468 9-752-35 7-B.9742 4-686-43','horn','choir','gallop'),
  hole: route(59,'phr',152,'01061634','1-1.8.51 2-2.9.62 1.358-53 7.427-42 2-649-86 7-427.21','french','murk','sprint'),
  fog:  route(60,'whole',130,'01021230','1.35.531 2.46.642 5-731-35 3--65-43 6.426.42 3-531-23','soft','glass','bounce'),
  ops:  route(55,'aeo',148,'05263462','1.158.53 6.68A.86 3.357.53 7-242-17 4.468.64 5-752.35','square','hollow','gallop'),
  escape: route(60,'phr',164,'01613106','8-858531 9-969642 7.247-42 2-642.46 8-648-64 2.429-62','reed','dark','sprint')
};

/** 보스전: 그 스테이지 곡의 조성·주선율을 그대로 쓰고 빠르기·리듬·음색만 바꾼다
 *  bpm 스테이지 단계(보스의 stage)별 빠르기 · phase 분노 단계마다 더하는 빠르기
 *  drum · bass 그 스테이지 안에서 몇 번째 보스인지(0·1·2)에 따른 리듬. 마지막 보스는 가장 빽빽하다
 *  pad 화음 음색 · arp 16분 화음 펼침 음색 · lead 주선율 음색 · vol 스테이지 곡 크기에 곱한다 */
export const BOSS_MUSIC = {
  bpm: [124, 128, 132, 136, 140, 144, 148], phase: 8,
  drum: ['boss', 'boss2', 'boss3'], bass: ['x.x.x.x.x.x.x.x.', 'x.xx.x.xx.xx.x.x', 'xxx.xx.xxxx.xx.x'],
  pad: 'dark', arp: 'pluck', lead: 'horn', vol: 1.2
};
