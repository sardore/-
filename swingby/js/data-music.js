/* 정적 데이터 — 배경음악(audio.js 가 절차로 연주한다. 파일 없음). data.js 가 다시 내보낸다
 *
 * 곡(SONGS): 성도 지점 id 마다 하나, 그 밖에 title(타이틀·성도·정비소) · ops(블랙쉽) · escape(베텔게우스 탈출)
 *  key   으뜸음(MIDI) · sc 음계(SCALES) · prog 화음(음계 도수, 0부터) · bars 화음 하나의 마디 수 · bpm 빠르기
 *  pad   깔리는 화음 음색 · bass [리듬 16칸('x' 침 · '-' 한 옥타브 위), 음색] · arp [리듬 16칸, 화음음 차례, 옥타브, 음색]
 *  vol   곡 크기(없으면 1) · lead  주선율 [음색, 옥타브] · bell 반짝이는 종소리(마디마다 확률) · wind 바람 소리 크기 · drum 리듬(DRUMS) · swing 엇박 밀기(0~.3)
 *  fight 이 곡이 보스전에 따로 바뀌는 것(BOSS_MUSIC 기본 위에 덮는다)
 *  오케스트라 편성(테트리스 곡): pads 여러 화음 음색을 겹친다 · timp 팀파니 리듬 16칸(화음 근음) · swell 이 마디마다 크래시·큰북, 앞 마디 끝엔 스네어 롤
 *        ostinato [리듬 16칸, 음색, 옥타브] 근음·5도·옥타브를 몰아치는 현악 · layers [[음색, 옥타브, 크기, 좌우]…] 주선율을 겹치는 악기들 */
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

const A8 = 'x.x.x.x.x.x.x.x.', A16 = 'xxxxxxxxxxxxxxxx', A4 = 'x...x...x...x...';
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

export const SONGS = {
  // 로비: 느린 찬가. 합창과 현악 위로 호른이 선율을 부르고 현악이 한 옥타브 위에서 받친다
  noteLobby: { ...folk, vol: 1, bpm: 68, pads: ['choir', 'strings', 'dark'], bass: ['x.......x.......', 'contra'], timp: 'X.......x.......', swell: 8,
    arp: ['x.....x.....x...', [0, 2, 4, 3, 2, 1], 1, 'grand'], lead: ['resonantHorn', 1], layers: [['strings', 1, .9, .25], ['french', 0, .5, -.25], ['french', -1, .55, 0]], bell: .25,
    prog: [...bridge, ...theme, ...bridge],
    melody: score([...answer, ...refrain, 'E---.cE-', 'd---.bd-', 'c--ba---', 'b---#-e-']) },
  // 비행: 행진. 현악이 16분으로 몰아치고, 트럼펫 선율을 호른(옥타브 아래)과 현악(옥타브 위)이 겹친다
  noteFlight: { ...folk, vol: 1, bpm: 120, pads: ['strings', 'choir'], drum: 'drive', bass: ['X.....-.x..-..x.', 'sawBass'], timp: 'X.......x.....x.', swell: 8,
    ostinato: ['X.xxX.xxX.xxX.xx', 'spicc', 0], lead: ['trumpet', 1], layers: [['french', -1, .75, -.25], ['strings', 1, .7, .3]],
    prog: [...theme, ...bridge, 3, 5, 4, 0],
    melody: score([...refrain, 'E--.c-E-', 'd--.b-d-', 'c--.a-c-', '#-b-E---',
      '.d.FA-GF', 'E--c.Edc', 'b.cdE-b#', 'a---.ace']) },
  // 보스: 금관 강타·태고·팀파니(brass) 위로 합창·현악 화음과 16분 현악, 선율은 트럼펫+호른에 현악·합창을 옥타브로 겹친다
  noteBoss: { ...folk, vol: 1, fadeIn: .006, accent: 'resonantHorn', harmony: 'french', bpm: 148, lead: ['trumpet', 1],
    pads: ['choir', 'strings'], ostinato: ['XxxxXxxxXxxxXxxx', 'spicc', 0], swell: 4, layers: [['strings', 1, .8, .3], ['trumpet', 1, .35, -.3]],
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
  '2A':  { key: 62, sc: 'pdom', prog: [0, 1, 0, 6], bars: 2, bpm: 90, pad: 'warm', bass: ['x..x..x...x.....', 'pluckBass'], arp: ['x.xx.x.xx.x.x.x.', [0, 1, 2, 1, 3, 2], 1, 'pluck'], lead: ['reed', 1], wind: .05, drum: 'hand', swing: .12 },
  '2B':  { key: 59, sc: 'aeo', prog: [0, 5, 2, 6], bars: 2, bpm: 68, pad: 'glass', bass: ['x...............', 'sub'], arp: ['x...x.x.x...x.x.', [0, 2, 3, 1], 2, 'bell'], lead: ['soft', 1], bell: .5, wind: .05 },
  '3':   { vol: .85, key: 63, sc: 'dor', prog: [0, 3, 0, 4], bars: 2, bpm: 78, pad: 'murk', bass: ['x..x....x..x.x..', 'sub'], arp: ['x..x..x.x..x..x.', [0, 1, 0, 2], 0, 'bubble'], lead: ['hollow', 1], drum: 'soft', swing: .18 },
  '4':   { vol: .8, key: 57, sc: 'aeo', prog: [0, 5, 3, 4], bars: 4, bpm: 62, pad: 'glass', bass: ['x...............', 'sub'], arp: ['x.......x...x...', [0, 2, 3], 2, 'bell'], lead: ['soft', 1], bell: .45, wind: .07 },
  '5A':  { key: 60, sc: 'hmin', prog: [0, 5, 3, 4], bars: 2, bpm: 92, pad: 'dark', bass: ['x.x.x..xx.x.x...', 'sawBass'], arp: [A8, [0, 1, 2, 1], 0, 'pluck'], lead: ['horn', 1], drum: 'pulse' },
  '5B':  { key: 64, sc: 'lyd', prog: [0, 1, 5, 4], bars: 2, bpm: 96, pad: 'glass', bass: ['x.......x.x.....', 'sub'], arp: [A16, [0, 1, 2, 3, 2, 1, 2, 3], 1, 'mallet'], lead: ['soft', 2], bell: .4 },
  '6A':  { vol: 1.3, key: 55, sc: 'dor', prog: [0, 3, 6, 4], bars: 2, bpm: 82, pad: 'choir', bass: ['x.....x.....x...', 'sub'], arp: ['x..x..x..x..x.x.', [0, 2, 1, 3], 1, 'mallet'], lead: ['soft', 1], bell: .25, swing: .1 },
  // 쌍성의 춤: 리디아 음계로 몽환적이게. 펼침은 화음음 셋을 16분 네 박에 돌려 3 대 4로 엇갈리게 해 두 별이 마주 도는 느낌을, 점음표 베이스가 큰 궤도를 그린다
  '6B':  { key: 61, sc: 'lyd', prog: [0, 4, 1, 5], bars: 2, bpm: 94, pad: 'choir', bass: ['x.....x.....x...', 'sub'], arp: [A16, [0, 2, 1], 1, 'mallet'], lead: ['bell', 2], bell: .3, drum: 'soft', swing: .06,
           fight: { arp: [A16, [0, 2, 1], 1, 'pluck'] } },
  '7':   { key: 54, sc: 'phr', prog: [0, 1, 0, 6], bars: 2, bpm: 98, pad: 'dark', bass: ['x.xx.x.xx.xx.x.x', 'sawBass'], arp: [A16, [0, 1, 2, 1], 1, 'pluck'], lead: ['horn', 1], drum: 'pulse' },
  '8A':  { key: 58, sc: 'lyd', prog: [0, 1, 4, 5], bars: 2, bpm: 104, pad: 'choir', bass: ['x.x.x.x.x.x.x.x.', 'pulseBass'], arp: [A16, [0, 2, 1, 3, 2, 4, 3, 1], 1, 'mallet'], lead: ['horn', 1], bell: .3, drum: 'drive' },
  '8B':  { key: 61, sc: 'aeo', prog: [0, 5, 6, 4], bars: 2, bpm: 110, pad: 'hollow', bass: ['x..x..x.x..x..x.', 'pulseBass'], arp: [A16, [0, 1, 2, 3], 1, 'pluck'], lead: ['square', 1], drum: 'tick' },
  '9':   { key: 63, sc: 'mix', prog: [0, 3, 6, 4], bars: 2, bpm: 76, pad: 'choir', bass: ['x.......x...x...', 'sub'], arp: ['x...x...x.x.x...', [0, 2, 1, 3], 1, 'bell'], lead: ['horn', 1], bell: .4, wind: .03 },
  '10':  { vol: 1.15, key: 57, sc: 'mix', prog: [0, 6, 3, 4], bars: 2, bpm: 88, pad: 'choir', bass: ['x.....x.x.......', 'sub'], arp: [A8, [0, 1, 2, 3, 4, 3, 2, 1], 1, 'mallet'], lead: ['horn', 1], bell: .25, drum: 'soft' },
  '11':  { key: 62, sc: 'hmin', prog: [0, 3, 5, 4], bars: 2, bpm: 100, pad: 'dark', bass: ['x.xx.x.xx.x.x.xx', 'sawBass'], arp: [A16, [0, 1, 2, 3, 2, 1], 1, 'pluck'], lead: ['square', 1], drum: 'drive' },
  // 독수리 성운: 도리아 음계의 합창 위로 두 줄 펼침이 마주 오간다(둘로 나뉜 기체)
  '13':  { key: 58, sc: 'dor', prog: [0, 5, 3, 4], bars: 2, bpm: 98, pad: 'choir', bass: ['x..x....x..x.x..', 'pulseBass'], arp: [A16, [0, 2, 1, 3, 2, 1], 1, 'mallet'], lead: ['horn', 1], bell: .25, drum: 'drive' },
  // 시리우스 쌍성계: 리디아 음계의 맑은 유리 화음 위로 두 별처럼 높고 낮은 펼침이 엇갈린다
  '12':  { key: 64, sc: 'lyd', prog: [0, 4, 1, 5], bars: 2, bpm: 102, pad: 'glass', bass: ['x...x.x.x...x.x.', 'pulseBass'], arp: [A16, [0, 3, 1, 4, 2, 5], 1, 'bell'], lead: ['horn', 1], bell: .35, drum: 'drive' },
  hole:  { key: 47, sc: 'phr', prog: [0, 1], bars: 4, bpm: 60, pad: 'murk', bass: ['x...............', 'sub'], arp: ['x.......x.......', [0, 1, 2], 2, 'bell'], lead: ['hollow', 1], bell: .25, wind: .06 },
  fog:   { vol: .8, key: 60, sc: 'whole', prog: [0, 1, 0, 2], bars: 2, bpm: 66, pad: 'glass', bass: ['x...........x...', 'sub'], arp: ['x..x....x..x....', [0, 1, 2], 1, 'mallet'], lead: ['hollow', 1], bell: .3, wind: .08 },
  ops:   { key: 55, sc: 'aeo', prog: [0, 5, 2, 6], bars: 1, bpm: 120, pad: 'hollow', bass: ['x.xx.xx.x.xx.xx.', 'sawBass'], arp: [A16, [0, 1, 2, 3, 2, 1], 1, 'pluck'], lead: ['square', 1], drum: 'drive',
           fight: { bpm: 132, drum: 'boss2' } },
  escape:{ key: 60, sc: 'phr', prog: [0, 1, 6, 1], bars: 1, bpm: 156, pad: 'dark', bass: [A8, 'sawBass'], arp: [A16, [0, 1, 2, 1], 1, 'pluck'], lead: ['horn', 1], drum: 'run' }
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
