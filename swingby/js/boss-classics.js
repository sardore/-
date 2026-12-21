// 고전 원곡의 주제를 직접 기보한 전투 변주. 녹음이나 현대 편곡 악보를 가져오지 않는다.
// 0~B = 으뜸음에서 반음 0~11, c~g = 12~19, X/Y/Z = 아래 솔/라/시.
// 한 마디 8칸 또는 16칸. '-'는 연장, '.'은 쉼.
function notes(line) {
  const scale = 16 / line.length, events = [];
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '.' || c === '-') continue;
    const semis = ({ X:-5, Y:-3, Z:-1, c:12, d:14, e:15, E:16, f:17, g:19 })[c] ?? parseInt(c, 16);
    let end = i + 1;
    while (line[end] === '-') end++;
    events.push([i * scale, (end - i) * scale, semis]);
  }
  return events;
}

function theme(title, instrument, lead, answer, key, sc, bpm, chords, drum, line) {
  const verse = line.split(' ').map(notes);
  // 마지막 여덟 마디는 긴 음 끝을 한 옥타브 아래로 짧게 받아친다.
  const reprise = verse.map(bar => bar.flatMap(([at, len, pitch]) =>
    len >= 4 ? [[at, len - 1, pitch], [at + len - 1, 1, pitch - 12]] : [[at, len, pitch]]));
  return { title, instrument, lead:[lead,1], answer, key, sc, bpm, drum,
    prog: Array.from(chords, Number), verse, reprise };
}

const library = {
  // 엘리제를 위하여 WoO 59, 반음 이웃음과 왼손 분산화음
  elise: theme('베토벤 · 엘리제를 위하여','피아노','piano','strings',57,'hmin',144,'04040440','drive',
    '76767253 0-X0357- 2-XB72-- 3-035767 67672530 0-X0357- 2-73532B 0---.767'),
  fate: theme('베토벤 · 운명 교향곡','디스토션 기타','guitar','organ',60,'aeo',150,'04042040','boss2',
    '.7773--- .5552--- .7773-88 8-5.7773 .ccc8--- .AAA7-53 2.227-52 0-307-30'),
  joy: theme('베토벤 · 환희의 송가','아코디언','accordion','piccolo',60,'ion',148,'04040440','drive',
    '4-4-5-7- 7-5-4-2- 0-0-2-4- 4--22--- 4-4-5-7- 7-5-4-2- 0-0-2-4- 2--00---'),
  turk: theme('모차르트 · 터키 행진곡','하프시코드','cembalo','reed',57,'hmin',154,'04040440','boss2',
    '20Z03---53237--- 87572-0-30Z0Z--- 20Z03---53237--- 8757c-B-87-53-20 0-3-7-3-0-3-7-c- B-9-87537-5-3-2- 20Z03---53237--- 8757cB8753200---'),
  night: theme('모차르트 · 아이네 클라이네 나흐트무지크','바이올린','strings','piano',55,'ion',148,'00440040','boss',
    '0-.X0-.X 0-X-0-47 c-.7B-.7 B-7-B-7- c-cBcBc7 4-40X-04 5-542-Z2 0---.X47'),
  hall: theme('그리그 · 산왕의 궁전에서','클라리넷','clarinet','guitar',59,'aeo',152,'04400440','boss2',
    '0235737- 626-515- 0235737- c-B-737B 0235737- 626-515- 0235737B c---.X02'),
  organ: theme('바흐 · 토카타와 푸가 BWV 565','파이프 오르간','organ','strings',62,'hmin',140,'04040340','boss',
    '757----- 5320Z0-- 7-57.530 2-B-0--- cBc----- 875320B0 2-57B-75 0---.357'),
  spring: theme('비발디 · 사계 중 봄','피콜로','piccolo','strings',64,'ion',142,'00040040','drive',
    '0444420- 7-774442 0-044442 0-777542 0444420- 7-774442 0-245742 0---.024'),
  canon: theme('파헬벨 · 카논','첼레스타','celeste','piano',62,'ion',138,'04523034','pulse',
    'E---E-dE d---d-cd c---c-Bc B---B-9B 9---9-79 7---7-57 9---9-79 B---B-cd'),
  galop: theme('오펜바흐 · 캉캉','트럼펫','trumpet','accordion',60,'ion',162,'00440040','boss2',
    '0-025427 7-794522 24579Bc9 5-2-7--- 0-025427 7-794522 24579Bc9 7-2-0---')
};

// 한 항로에서 세 번 같은 악기로 싸우지 않도록 보스 순서별로 배정한다.
const stages = {
  '2A':['turk','hall','fate'], '2B':['canon','spring','night'],
  '3':['hall','galop','organ'], '4':['elise','canon','spring'],
  '5A':['fate','night','turk'], '5B':['spring','joy','galop'],
  '6A':['joy','elise','hall'], '6B':['night','spring','canon'],
  '7':['organ','turk','fate'], '8A':['galop','canon','joy'],
  '8B':['turk','fate','night'], '9':['canon','joy','elise'],
  '10':['spring','night','galop'], '11':['hall','organ','fate'],
  '12':['night','turk','spring'], '13':['joy','hall','canon'],
  hole:['elise','fate','organ'], fog:['organ','galop','hall'],
  ops:['hall','turk','fate']
};

export function bossTheme(song, index = 0) {
  return library[stages[song]?.[Math.max(0, Math.min(2, index))]];
}
