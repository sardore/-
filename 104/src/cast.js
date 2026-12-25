// 등장인물 그림. 왼쪽을 비스듬히 바라보는 상반신을 도형으로 그린다. viewBox 0 0 400 460.
const INK = '#3b2622';
let uid = 0;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const dark = (c, t = .25) => mix(c, '#2a1530', t), light = (c, t = .25) => mix(c, '#fff3da', t);
const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, w = 2.4, c = INK, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;

const SKIN = { fair: '#f6d3b3', warm: '#efc096', tan: '#dba070', deep: '#c98a5c', old: '#e8bd97' };

/* 얼굴 윤곽: 먼 쪽(왼쪽)은 눈두덩이 들어가고 광대가 나온다. 가까운 쪽(오른쪽)은 턱이 귀로 이어진다. */
function headPath(f) {
  const { jaw = 0, chin = 0, cheek = 0, wide = 0 } = f, L = 145 - wide, R = 256 + wide, b = 254 + chin;
  return `M200 84C166 84 ${L + 1} 106 ${L} 138C${L} 150 ${L + 5} 157 ${L + 3} 165C${L - 3 - cheek} 176 ${L - 2 - cheek} 189 ${L + 3 - cheek * .6} 201C${L + 7 - jaw} ${220 + chin * .5} ${163 - jaw} ${b - 18} ${177 - jaw * .4} ${b - 6}C${186 - jaw * .2} ${b + 2} 200 ${b + 2.5} 212 ${b - 3}C${231 + jaw} ${b - 15} ${247 + jaw} 226 ${R - 3 + jaw * .5} 198C${R + 6} 170 ${R + 5} 128 ${R - 7} 110C${R - 20} 92 224 84 200 84Z`;
}

function eye(x, y, w, h, side, o) {
  // side -1: 먼 눈, 1: 가까운 눈. 바깥쪽 끝이 side 방향이다.
  const id = `e${++uid}`, s = side, tilt = o.tilt ?? 2, lid = o.lid ?? 0, look = o.look ?? -1.5;
  const inX = x - s * w / 2, outX = x + s * w / 2, inY = y + 2, outY = y - tilt, top = y - h * (1 - lid), bot = y + h * .62 * (1 - (o.squint ?? 0));
  const up = `C${inX + s * w * .18} ${top + 1} ${outX - s * w * .3} ${top - 1} ${outX} ${outY}`, low = `C${outX - s * w * .2} ${bot} ${inX + s * w * .28} ${bot + 1} ${inX} ${inY}`;
  const r = h * (o.iris ?? .82), cx = x + look * (side > 0 ? 1.15 : .8), cy = y - h * .12 + (o.lookY ?? 0), col = o.color || '#5b3524';
  const lash = `M${inX - s * 1} ${inY + .6}C${inX + s * w * .18} ${top} ${outX - s * w * .3} ${top - 2} ${outX + s * (o.wing ?? 3)} ${outY - (o.wing ?? 3) * .7}C${outX - s * w * .28} ${top + (o.lash ?? 3.4)} ${inX + s * w * .22} ${top + (o.lash ?? 3.4) * .8} ${inX - s * 1} ${inY + .6}Z`;
  return `<g class="eye" style="transform-origin:${x}px ${y + 1}px"><clipPath id="${id}"><path d="M${inX} ${inY}${up}${low}Z"/></clipPath>
  ${path(`M${inX} ${inY}${up}${low}Z`, '#fffaf0')}
  <g clip-path="url(#${id})"><g class="gaze"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${dark(col, .55)}"/><ellipse cx="${cx}" cy="${cy + r * .28}" rx="${r * .8}" ry="${r * .66}" fill="${col}"/><ellipse cx="${cx}" cy="${cy + r * .55}" rx="${r * .5}" ry="${r * .3}" fill="${light(col, .45)}" opacity=".8"/><circle cx="${cx}" cy="${cy}" r="${r * .44}" fill="#1c0f16"/><circle cx="${cx - r * .34}" cy="${cy - r * .34}" r="${r * .27}" fill="#fff"/><circle cx="${cx + r * .38}" cy="${cy + r * .34}" r="${r * .13}" fill="#fff" opacity=".8"/></g>
  ${path(`M${inX} ${inY}${up}L${outX} ${outY + 3.2}C${outX - s * w * .3} ${top + 5} ${inX + s * w * .2} ${top + 6} ${inX} ${inY}Z`, '#7a4a58', 'opacity=".34"')}</g>
  ${path(lash, o.lashColor || '#2a1719')}
  ${line(`M${inX + s * w * .14} ${top - 1 - (o.fold ?? 3.4)}C${x} ${top - 4 - (o.fold ?? 3.4)} ${outX - s * w * .2} ${top - 3.4 - (o.fold ?? 3.4)} ${outX + s * 1} ${outY - 4 - (o.fold ?? 3.4) * .5}`, 1.4, o.skinDark, 'opacity=".75"')}
  ${line(`M${outX - s * 2} ${outY + 3.4}C${outX - s * w * .22} ${bot + 1} ${x + s * w * .1} ${bot + 1.6} ${x - s * w * .08} ${bot + 1.2}`, 1.3, o.skinDark, 'opacity=".7"')}
  ${o.bag ? line(`M${inX + s * 3} ${bot + 5}C${x} ${bot + 9} ${outX - s * 5} ${bot + 7} ${outX - s * 1} ${bot + 2}`, 1.5, o.skinDark, 'opacity=".55"') : ''}</g>`;
}
function closedEye(x, y, w, side, c, happy) {
  const s = side, k = happy ? -1 : 1;
  return `<g>${line(`M${x - s * w / 2} ${y + 1}C${x - s * w * .2} ${y + 6 * k} ${x + s * w * .25} ${y + 6 * k} ${x + s * w / 2} ${y - 1}`, 3.4, '#2a1719')}${line(`M${x + s * w * .34} ${y + 3 * k}l${s * 5} ${2 * k}`, 2, '#2a1719')}</g>`;
}
function brow(x, y, w, side, o) {
  const s = side, t = o.browW ?? 5, inX = x - s * w / 2, outX = x + s * w / 2, inY = y + (o.browIn ?? 0), outY = y + (o.browOut ?? 2), arch = o.arch ?? 5;
  return path(`M${inX + s * w * .08} ${inY + t * .6}C${inX - s * 1.5} ${inY + t * .5} ${inX - s * 1.5} ${inY - t * .5} ${inX + s * w * .1} ${inY - t * .5}C${inX + s * w * .42} ${inY - t * .5 - arch} ${outX - s * w * .3} ${outY - arch * .9 - t * .2} ${outX} ${outY}C${outX - s * w * .3} ${outY - arch * .7 + t * .5} ${inX + s * w * .46} ${inY + t * .55 - arch * .72} ${inX + s * w * .08} ${inY + t * .6}Z`, o.browC);
}
function nose(o, sk, sd) {
  const n = o.nose ?? 1, w = o.noseW ?? 1, y = 192 + (n - 1) * 14, tip = 164 - (n - 1) * 9;
  return path(`M181 156C178 168 ${174 - (n - 1) * 5} 180 ${tip + 2} ${y - 3}C${tip - 1} ${y + 3} ${tip + 4} ${y + 6} ${tip + 10} ${y + 5}C${180 + 4 * w} ${y + 7} ${186 + 6 * w} ${y + 3} ${184 + 4 * w} ${y - 5}C${182 + w} 178 181 168 181 156Z`, sd, 'opacity=".42"')
    + path(`M${tip + 3} ${y - 9}C${tip + 6} ${y - 13} ${tip + 11} ${y - 11} ${tip + 10} ${y - 5}C${tip + 8} ${y - 2} ${tip + 3} ${y - 3} ${tip + 3} ${y - 9}Z`, light(sk, .6), 'opacity=".75"')
    + line(`M${tip} ${y - 4}C${tip - 2} ${y + 3} ${tip + 4} ${y + 6} ${tip + 10} ${y + 4}`, 2.2, dark(sd, .35)) + line(`M${184 + 5 * w} ${y - 3}C${187 + 5 * w} ${y + 3} ${183 + 3 * w} ${y + 6} ${180 + 2 * w} ${y + 4}`, 2, dark(sd, .35));
}
function mouth(mood, o, sd) {
  const y = (o.mouthY ?? 222), c = dark(sd, .5), x = 178, w = o.mouthW ?? 1, lip = o.lip || mix(sd, '#b8434a', .4);
  const under = path(`M${x - 9} ${y + 11}C${x - 3} ${y + 15} ${x + 7} ${y + 15} ${x + 12} ${y + 10}C${x + 6} ${y + 13} ${x - 3} ${y + 13} ${x - 9} ${y + 11}Z`, sd, 'opacity=".6"');
  if (mood === 'smile') return path(`M${x - 17 * w} ${y - 3}C${x - 8} ${y + 1} ${x + 10} ${y + 1} ${x + 22 * w} ${y - 6}C${x + 17 * w} ${y + 9} ${x - 10 * w} ${y + 13} ${x - 17 * w} ${y - 3}Z`, '#6d2430') + path(`M${x - 14 * w} ${y - 2}C${x - 6} ${y + 1} ${x + 9} ${y + 1} ${x + 19 * w} ${y - 4}C${x + 15 * w} ${y + 2} ${x - 8} ${y + 5} ${x - 14 * w} ${y - 2}Z`, '#fff8ec') + line(`M${x - 18 * w} ${y - 4}C${x - 8} ${y + 1} ${x + 10} ${y + 1} ${x + 24 * w} ${y - 8}`, 2.4, c) + under;
  if (mood === 'shock') return `<ellipse cx="${x}" cy="${y + 4}" rx="${8 * w}" ry="10" fill="#6d2430" stroke="${c}" stroke-width="2.2"/>` + path(`M${x - 5} ${y + 9}C${x - 2} ${y + 5} ${x + 4} ${y + 5} ${x + 6} ${y + 9}C${x + 3} ${y + 14} ${x - 3} ${y + 14} ${x - 5} ${y + 9}Z`, '#c65a5e');
  if (mood === 'angry') return path(`M${x - 15 * w} ${y + 5}C${x - 8} ${y - 4} ${x + 10} ${y - 5} ${x + 20 * w} ${y + 3}C${x + 16} ${y + 9} ${x - 9} ${y + 11} ${x - 15 * w} ${y + 5}Z`, '#fff8ec', `stroke="${c}" stroke-width="2.4" stroke-linejoin="round"`) + line(`M${x - 13} ${y + 4}C${x - 5} ${y + 1} ${x + 9} ${y + 1} ${x + 17} ${y + 3}M${x - 4} ${y - 1}v9M${x + 7} ${y - 2}v9`, 1.2, c, 'opacity=".5"');
  if (mood === 'sly') return line(`M${x - 13 * w} ${y + 2}C${x - 4} ${y + 5} ${x + 9} ${y + 3} ${x + 22 * w} ${y - 8}`, 2.8, c) + line(`M${x + 22 * w} ${y - 12}c4 2 4 7 1 9`, 1.8, c, 'opacity=".6"') + under;
  if (mood === 'down') return line(`M${x - 14 * w} ${y + 5}C${x - 6} ${y - 1} ${x + 9} ${y - 1} ${x + 17 * w} ${y + 5}`, 2.6, c) + under;
  return path(`M${x - 13 * w} ${y + 1}C${x - 7} ${y - 4} ${x - 3} ${y - 2} ${x} ${y - 1}C${x + 4} ${y - 4} ${x + 11} ${y - 3} ${x + 18 * w} ${y}C${x + 9} ${y + 3} ${x - 6} ${y + 3} ${x - 13 * w} ${y + 1}Z`, lip, 'opacity=".55"') + path(`M${x - 10 * w} ${y + 1.4}C${x - 4} ${y + 9} ${x + 9} ${y + 9} ${x + 15 * w} ${y + 1}Z`, lip, 'opacity=".38"') + line(`M${x - 14 * w} ${y + 1}C${x - 6} ${y + 2.6} ${x + 8} ${y + 2.6} ${x + 19 * w} ${y - .5}`, 2.3, c) + under;
}
const MOOD = {
  calm: {}, smile: { browIn: -1, browOut: 0, squint: .35 }, sly: { browIn: 2, browOut: -3, lid: .22, squint: .25 },
  angry: { browIn: 7, browOut: -5, lid: .18, arch: 1 }, shock: { browIn: -8, browOut: -6, lid: -.22, iris: .62, look: 0 }, down: { browIn: -5, browOut: 5, lid: .25, lookY: 2 }
};

/* 저고리: 어깨선, 동정이 붙은 깃, 고름, 주름 */
function clothes(c, o, flip) {
  const { main, collar = '#fdf6e6', band = dark(main, .28), tie = band, wide = 0, fold = dark(main, .22), hi = light(main, .22), vest } = c, W = wide;
  let s = path(`M${92 - W} 470L${92 - W} 460C${88 - W} 392 ${100 - W} 344 ${138 - W * .6} 324C164 312 176 304 181 292L236 292C241 304 254 313 ${284 + W * .5} 322C${326 + W} 338 ${342 + W} 388 ${342 + W} 470Z`, main, `stroke="${INK}" stroke-width="2.8"`);
  s += path(`M${262} 316C${300 + W} 328 ${330 + W} 356 ${340 + W} 458L${286 + W} 458C${292 + W} 408 286 356 262 316Z`, fold, 'opacity=".55"');
  s += path(`M${104 - W} 380C${106 - W} 352 ${122 - W} 334 ${146 - W * .5} 326C${132 - W} 346 ${122 - W} 380 ${120 - W} 420C${112 - W} 412 ${104 - W} 396 ${104 - W} 380Z`, hi, 'opacity=".7"');
  if (vest) s += path(`M${128 - W * .6} 460C${126 - W * .6} 400 ${138 - W * .5} 346 162 316L206 372L252 312C${282 + W * .5} 344 ${296 + W * .6} 400 ${298 + W * .6} 460Z`, vest, `stroke="${INK}" stroke-width="2.4"`) + path(`M256 330C${280 + W * .4} 356 ${290 + W * .5} 404 ${292 + W * .5} 458L262 458C268 410 268 366 256 330Z`, dark(vest, .3), 'opacity=".6"');
  s += flip ? '<g transform="translate(414 0) scale(-1 1)">' : '<g>';
  s += path('M172 300C180 322 198 352 224 380L240 368C216 344 200 318 192 292Z', band, `stroke="${INK}" stroke-width="2.2"`);
  s += path('M240 292C240 316 226 352 192 396L172 386C204 350 220 322 222 296Z', band, `stroke="${INK}" stroke-width="2.4"`);
  s += path('M173 298C181 318 192 336 204 350L210 342C200 326 192 310 189 292Z', collar, `stroke="${INK}" stroke-width="1.8"`) + path('M240 291C239 312 227 340 205 368L196 361C216 335 226 314 226 294Z', collar, `stroke="${INK}" stroke-width="1.8"`);
  if (tie) s += path('M190 392C178 408 170 430 168 460L186 460C188 432 194 412 204 398Z', tie, `stroke="${INK}" stroke-width="2"`) + path('M198 394C210 410 216 436 216 460L200 460C200 434 196 414 188 400Z', dark(tie, .12), `stroke="${INK}" stroke-width="2"`) + `<ellipse cx="195" cy="393" rx="10" ry="8" fill="${tie}" stroke="${INK}" stroke-width="2"/>`;
  s += '</g>';
  s += line(`M${128 - W * .6} 366C${134 - W * .6} 392 ${134 - W * .6} 424 ${130 - W * .6} 458M${300 + W * .5} 362C${296 + W * .5} 392 ${300 + W * .5} 426 ${306 + W * .5} 456`, 2, fold);
  return s;
}
const neck = (sk, sd, w = 0) => path(`M${184 - w} 236L${182 - w} 296C190 326 214 334 ${240 + w} 296L${242 + w} 220Z`, sk, `stroke="${INK}" stroke-width="2.4"`) + path(`M${184 - w} 250C202 262 226 254 ${242 + w} 222L${241 + w} 270C222 286 196 284 ${183 - w} 268Z`, sd, 'opacity=".75"');
const ear = (sk, sd) => path('M250 160C258 148 273 152 272 168C271 184 262 197 251 193Z', sk, `stroke="${INK}" stroke-width="2.4"`) + line('M257 164C263 160 267 165 266 171C265 179 260 183 257 182M258 173c3-1 4 2 2 5', 1.8, dark(sd, .2));

/* 갓: 양태는 비쳐 보인다. t 는 대우 높이 */
function gat(o = {}) {
  const y = o.y ?? 104, rx = o.rx ?? 128, c = o.c || '#17141f', h = o.h ?? 66;
  const strands = Array.from({ length: 9 }, (_, i) => { const k = .52 + i * .055; return `<ellipse cx="203" cy="${y}" rx="${rx * k}" ry="${23 * k}" fill="none" stroke="#5d5570" stroke-width=".8" opacity=".5"/>`; }).join('');
  return { back: '', front: `<g transform="rotate(${o.tilt ?? -3} 203 ${y})"><ellipse cx="203" cy="${y}" rx="${rx}" ry="23" fill="${c}" opacity=".83"/>${strands}<ellipse cx="203" cy="${y}" rx="${rx}" ry="23" fill="none" stroke="${c}" stroke-width="4"/>${path(`M${203 - rx + 6} ${y - 5}C${203 - rx * .6} ${y - 24} ${203 + rx * .5} ${y - 25} ${203 + rx - 8} ${y - 6}C${203 + rx * .5} ${y - 19} ${203 - rx * .5} ${y - 19} ${203 - rx + 6} ${y - 5}Z`, '#8d84a6', 'opacity=".4"')}
  ${path(`M146 ${y - 2}C146 ${y - 20} 152 ${y - h * .7} 158 ${y - h}C182 ${y - h - 9} 224 ${y - h - 9} 247 ${y - h}C253 ${y - h * .7} 260 ${y - 20} 260 ${y - 2}C228 ${y + 9} 178 ${y + 9} 146 ${y - 2}Z`, c, `stroke="#0d0b14" stroke-width="2"`)}
  ${path(`M157 ${y - h + 8}C154 ${y - 40} 153 ${y - 22} 153 ${y - 10}L168 ${y - 6}C166 ${y - 26} 168 ${y - 46} 172 ${y - h + 4}Z`, '#6f6787', 'opacity=".5"')}<ellipse cx="202" cy="${y - h}" rx="44" ry="7" fill="#332e42"/>${line(`M147 ${y - 9}C180 ${y + 2} 226 ${y + 2} 259 ${y - 9}`, 4.5, o.band || '#3b3450')}</g>` };
}
const gatString = (c = '#2c2536', beads) => line('M154 120C146 170 150 236 176 282M256 116C262 170 252 236 206 286', beads ? 2 : 4, c) + (beads ? Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = (1 - t) ** 3 * 256 + 3 * (1 - t) ** 2 * t * 262 + 3 * (1 - t) * t * t * 252 + t ** 3 * 206, y = (1 - t) ** 3 * 116 + 3 * (1 - t) ** 2 * t * 170 + 3 * (1 - t) * t * t * 236 + t ** 3 * 286; return `<ellipse cx="${x}" cy="${y}" rx="4.4" ry="6" fill="${beads}" stroke="${INK}" stroke-width="1.4"/><circle cx="${x - 1.4}" cy="${y - 2}" r="1.3" fill="#fff" opacity=".8"/>`; }).join('') : '');
/* 망건과 이마 머리 */
const tiedHair = (c, band = '#241b28') => path('M146 140C140 104 164 74 204 74C246 74 268 104 263 150C262 160 260 166 256 172L250 164C252 150 250 134 244 124C222 108 176 108 152 128Z', c, `stroke="${INK}" stroke-width="2.2"`) + (band ? path('M147 138C150 118 172 106 202 106C232 106 250 118 257 142L254 154C244 130 226 120 200 120C174 120 156 130 149 150Z', band, `stroke="${INK}" stroke-width="1.8"`) : '') + line('M168 96C182 86 214 82 238 96M180 88C198 80 222 80 246 104', 1.6, light(c, .3), 'opacity=".6"');

const wrinkles = (sd, n = 3) => [line('M160 128C172 124 192 124 210 129', 1.6, sd), line('M158 137C172 133 194 133 214 138', 1.6, sd), line('M228 168c6-1 10 0 14 3M228 174c5 1 9 3 11 6', 1.5, sd), line('M152 196C156 206 156 212 154 218M198 200C206 210 208 220 204 230', 1.8, sd)].slice(0, n + 1).join('');

const people = {
  dalgeum: { noEar: true, skin: 'warm', face: { jaw: -1, chin: -7, cheek: 2 }, eyes: { color: '#8a4d22', tilt: 3, wing: 5, fold: 3.6, iris: .86 }, eh: 15.5, ew: 1.04, mouthY: 218, browW: 5.4, browC: '#33201f', arch: 5, nose: .82, noseW: .6, blush: .5, lip: '#cf6257',
    cloth: { main: '#e8a33c', band: '#a83a3a', tie: '#a83a3a' },
    back: () => path('M262 96C292 120 290 190 276 238C284 262 294 300 286 356C284 384 292 404 284 428L262 424C254 400 262 380 262 352C262 300 250 268 244 236Z', '#2b1d25', `stroke="${INK}" stroke-width="2.6"`),
    front: () => {
      const h = '#2b1d25', g = '#5a3f49';
      return path('M150 152C143 108 158 66 206 64C258 62 284 100 276 160C274 176 268 190 262 198C262 180 262 168 256 154C246 128 216 112 180 96C166 108 154 126 150 152Z', h, `stroke="${INK}" stroke-width="2.4"`)
        + path('M150 152C146 126 156 104 180 96C172 112 160 128 157 146C156 152 153 156 150 152Z', '#3a2830')
        + line('M184 92C214 98 244 116 260 146M192 80C228 84 258 104 268 142M204 72C236 74 262 92 272 124', 2, g, 'opacity=".8"') + line('M176 96C164 106 156 122 153 140', 1.8, g, 'opacity=".8"')
        + line('M196 82C220 79 244 88 257 106', 8, '#86616a', 'opacity=".42"') + line('M206 92C224 94 238 100 248 110', 3, '#a98089', 'opacity=".4"')
        + line('M160 124C154 134 151 146 152 158M256 156C260 172 258 188 252 202', 2.2, h) + line('M166 102c-9 4-15 13-17 22', 1.6, h)
        + path('M271 150c10 4 14 14 12 24c-8 2-14-4-16-12Z', '#c9403c', `stroke="${INK}" stroke-width="2"`);
    },
    over: () => [0, 1, 2, 3, 4].map(i => path(`M${268 - i * 1.5} ${262 + i * 30}C${286 - i} ${264 + i * 30} ${294 - i} ${280 + i * 30} ${284 - i * 1.4} ${296 + i * 30}C${268 - i} ${298 + i * 30} ${256 - i} ${286 + i * 30} ${254 - i * 1.2} ${272 + i * 30}C${258 - i} ${264 + i * 30} ${262 - i} ${262 + i * 30} ${268 - i * 1.5} ${262 + i * 30}Z`, i % 2 ? '#35242d' : '#2b1d25', `stroke="${INK}" stroke-width="2.2"`) + line(`M${264 - i} ${270 + i * 30}c8 2 14 9 14 18`, 1.6, '#6d4d57', 'opacity=".8"')).join('') + path('M250 412L280 408L288 460L244 460Z', '#c9403c', `stroke="${INK}" stroke-width="2.4"`) + path('M262 411L272 410L276 460L262 460Z', '#8f2a30', 'opacity=".5"') + line('M249 414L281 409', 4, '#f2c14e') },

  baek: { skin: 'fair', face: { jaw: -2, chin: 4, cheek: -1 }, eyes: { color: '#4a4350', tilt: 1.5, lid: .2, wing: 3, bag: true, fold: 2.8 }, eh: 10.5, browW: 4.6, browC: '#2b2430', arch: 3, nose: 1.12, noseW: .9, lip: '#b86f66',
    cloth: { main: '#dfe3ea', band: '#c7cdd9', tie: '#7d8aa8', vest: '#3f5674', fold: '#aab3c6', hi: '#ffffff' },
    front: () => tiedHair('#2a2430'), hat: () => gat({ h: 74, rx: 132 }), string: () => gatString('#241f2e', '#e8b04a'),
    beard: () => path('M160 212C166 207 172 207 176 209C182 207 192 208 202 213C192 213 184 213 177 212C171 213 166 213 160 212Z', '#2b2430') + path('M170 236C174 232 186 232 192 236C192 250 188 264 182 276C176 264 171 250 170 236Z', '#2b2430') + line('M176 240C177 252 179 262 182 270M186 240C186 250 185 258 183 266', 1.2, '#6a6078') },

  gwak: { skin: 'warm', face: { jaw: 14, chin: 5, cheek: 7, wide: 8 }, eyes: { color: '#54301c', tilt: -1, lid: .22, squint: .2, wing: 2, bag: true }, eh: 10, ew: .84, browW: 7, browC: '#2d1c1a', arch: 6, nose: 1.1, noseW: 1.7, blush: .75, lip: '#b5524a',
    cloth: { main: '#8a4b74', band: '#5e2f52', tie: '#e7bb4b', wide: 26, vest: '#d59a3f' },
    front: () => tiedHair('#2a1c20', '#1d161c') , hat: () => ({ front: path('M150 112C150 84 160 58 172 46C190 36 222 36 238 46C252 58 260 86 260 116C228 98 180 98 150 112Z', '#241c26', `stroke="#120d14" stroke-width="2.4"`) + path('M176 52C168 66 162 86 160 102L172 98C172 80 178 62 188 48Z', '#6b5b72', 'opacity=".5"') + line('M172 47C178 66 226 66 238 47M154 104C182 90 228 90 257 108', 2.4, '#5a4a62') }),
    beard: () => path('M178 208C168 202 152 206 142 218C136 212 138 204 144 200C134 204 130 216 138 224C150 226 166 220 178 214C194 222 212 226 224 220C234 212 230 200 220 198C226 203 226 211 220 214C210 204 190 202 178 208Z', '#2d1c1a', `stroke="${INK}" stroke-width="1.6"`) + line('M176 211C166 208 154 212 146 219M182 211C194 208 208 212 216 216', 1.3, '#7d5a50') + path('M172 246C178 242 190 242 194 247C190 258 178 260 172 246Z', '#2d1c1a'),
    chin: sd => line('M176 268C192 276 214 272 230 256', 2.6, dark(sd, .2)) },

  mogap: { skin: 'deep', face: { jaw: 13, chin: 7, cheek: 4, wide: 5 }, eyes: { color: '#2f5a63', tilt: 1, lid: .12, wing: 2 }, eh: 10.5, browW: 9, browC: '#3a2018', browIn: 4, browOut: -1, arch: 3, nose: 1.2, noseW: 1.6, lip: '#a4493f',
    cloth: { main: '#2f6f86', band: '#1e4a5e', tie: null, wide: 34, collar: '#efe0c0' },
    front: () => path('M140 134C138 94 164 66 206 66C252 66 276 98 270 146C268 156 264 164 258 170C258 156 254 142 246 130C216 110 172 112 140 134Z', '#e9e0cd', `stroke="${INK}" stroke-width="2.6"`) + path('M140 134C170 108 222 106 250 134L258 168C264 160 270 150 270 138C262 104 216 92 180 98C160 102 144 116 140 134Z', '#c0452f', `stroke="${INK}" stroke-width="2.4"`) + path('M268 134C288 130 304 140 312 158C296 156 284 160 272 152ZM268 146C280 154 288 170 286 188C274 180 266 168 262 156Z', '#c0452f', `stroke="${INK}" stroke-width="2.4"`) + line('M160 112C190 98 226 102 254 124M176 82C196 74 226 76 246 92', 2, '#fff6e4', 'opacity=".5"'),
    beard: sd => path('M150 206C146 226 156 250 174 264C192 274 216 264 234 244C246 230 254 212 256 194C246 204 236 210 226 210C216 204 202 202 190 206C182 202 172 203 164 208C158 209 153 208 150 206Z', '#3a2018', `stroke="${INK}" stroke-width="2"`) + path('M160 216C168 210 192 210 204 216C200 232 172 236 160 216Z', mix('#c98a5c', '#3a2018', .15)) + line('M166 240C170 250 176 256 182 260M192 242C194 252 194 258 192 264M214 236C214 246 208 254 204 258M232 222C230 232 226 240 220 246', 1.8, '#744432'),
    scar: () => line('M226 184l14 18M229 194l7-3M233 199l7-3', 2, '#8f4f3a') },

  yun: { skin: 'fair', face: { jaw: -4, chin: -4, cheek: 0, wide: -3 }, eyes: { color: '#3f4a6b', tilt: 1, wing: 3, fold: 3 }, eh: 13.4, browW: 4.4, browC: '#27222e', arch: 2, browOut: 0, nose: .96, noseW: .6, lip: '#cb7a70', blush: .18, earRed: true,
    cloth: { main: '#4e6f63', band: '#30483f', tie: '#30483f', collar: '#ffffff' },
    front: () => tiedHair('#27202b'), hat: () => gat({ h: 58, rx: 108, y: 102, tilt: 0, band: '#53657e' }), string: () => gatString('#241f2e'),
    chin: () => path('M168 292C176 312 190 334 204 350L212 338C200 322 192 306 190 284Z', '#ffffff', `stroke="${INK}" stroke-width="2"`) + path('M244 282C244 306 230 338 206 368L194 358C216 332 226 310 226 288Z', '#ffffff', `stroke="${INK}" stroke-width="2"`) },

  duchil: { skin: 'warm', face: { jaw: -7, chin: 8, cheek: 6, wide: -2 }, eyes: { color: '#5d4b1e', tilt: 4, lid: .3, squint: .3, wing: 4, iris: .7 }, eh: 9.5, browW: 3.6, browC: '#33221c', arch: 7, browOut: -2, nose: 1.24, noseW: .8, lip: '#a8574c', base: 'sly',
    cloth: { main: '#6d7a3c', band: '#454f22', tie: '#454f22', wide: -6 },
    front: () => tiedHair('#2f2322', null) + line('M158 118c-4 10-6 18-5 26M168 112c-4 6-6 12-6 18', 1.8, '#2f2322'), hat: () => ({ front: `<g transform="rotate(-8 203 100)"><ellipse cx="203" cy="102" rx="104" ry="20" fill="#c9a05a" stroke="${INK}" stroke-width="2.6"/>${[.6, .74, .88].map(k => `<ellipse cx="203" cy="101" rx="${104 * k}" ry="${20 * k}" fill="none" stroke="#9a7434" stroke-width="1.5"/>`).join('')}${path('M154 98C156 66 172 46 203 46C236 46 250 68 252 98C224 108 182 108 154 98Z', '#d9b36c', `stroke="${INK}" stroke-width="2.6"`)}${line('M168 98C170 76 180 58 194 48M190 103C190 82 194 62 200 47M216 103C218 82 214 62 208 47M238 100C236 78 228 60 216 49M157 84C184 92 224 92 250 84M166 66C188 74 220 74 242 66', 1.4, '#a37b38')}${line('M154 97C182 108 224 108 252 97', 5, '#7a2f2a')}</g>` }),
    beard: () => line('M172 210C160 212 150 220 144 232M180 210C192 212 202 216 210 226', 2.6, '#33221c') + line('M178 246c0 6 1 10 3 14M184 246c0 5 0 8 1 12', 1.8, '#33221c') },

  wang: { skin: 'fair', face: { jaw: 5, chin: 3, cheek: 3, wide: 2 }, eyes: { color: '#3d2f28', tilt: 1, lid: .16, squint: .2, wing: 3 }, eh: 10.5, browW: 4, browC: '#8b8590', arch: 7, browOut: 4, nose: 1, noseW: 1.1, blush: .35, lip: '#b9655c', base: 'smile',
    cloth: { main: '#2f4a86', band: '#1d2f5c', tie: null, collar: '#f3e7c9', wide: 14, hi: '#6f8cc9' }, long: true,
    front: () => path('M150 134C152 118 164 104 176 100L246 104C258 118 264 140 260 166L252 166C252 146 246 130 238 122C210 112 170 114 150 134Z', '#4a444f', `stroke="${INK}" stroke-width="2"`), hat: () => ({ front: path('M142 112C140 74 168 50 204 50C242 50 268 76 264 116C228 98 180 96 142 112Z', '#1e1a28', `stroke="#0f0c16" stroke-width="2.6"`) + line('M204 50C186 62 172 80 166 102M204 50C202 66 202 82 202 98M204 50C224 62 238 82 244 106', 1.6, '#514a66') + path('M140 116C178 94 230 96 266 120L264 106C230 86 180 84 142 102Z', '#3a3350', `stroke="#0f0c16" stroke-width="2"`) + `<circle cx="204" cy="46" r="8" fill="#c9403c" stroke="${INK}" stroke-width="2.2"/><circle cx="201" cy="43" r="2.4" fill="#fff" opacity=".8"/>` + `<rect x="170" y="92" width="16" height="12" rx="3" fill="#7fc4a4" stroke="${INK}" stroke-width="1.8"/>` }),
    beard: () => path('M176 211C166 208 156 212 151 222C147 234 146 246 148 258C151 244 156 230 164 222C170 217 174 215 176 211Z', '#8b8590', `stroke="${INK}" stroke-width="1.4"`) + path('M182 211C194 208 206 212 211 222C216 236 216 250 213 262C211 246 206 232 198 223C191 217 185 215 182 211Z', '#8b8590', `stroke="${INK}" stroke-width="1.4"`) + path('M174 246C178 243 188 243 191 247C190 258 187 270 183 280C178 270 175 258 174 246Z', '#8b8590', `stroke="${INK}" stroke-width="1.4"`) },

  palbong: { skin: 'tan', face: { jaw: 17, chin: 9, cheek: 9, wide: 11 }, eyes: { color: '#4d3423', tilt: -3, lid: .46, squint: .1, wing: 1, fold: 2 }, eh: 11, browW: 8, browC: '#33211c', arch: 6, browIn: -5, browOut: 4, nose: 1.02, noseW: 1.8, blush: .5, lip: '#b0584b',
    cloth: { main: '#3c4a72', band: '#8f2f33', tie: '#8f2f33', wide: 44, vest: '#8f2f33' },
    front: () => tiedHair('#2b1d1e', null), hat: () => ({ front: `<ellipse cx="203" cy="106" rx="124" ry="24" fill="#2b2533" stroke="#120f18" stroke-width="2.8"/>` + path('M150 102C150 62 172 40 204 40C238 40 258 64 258 102C228 114 180 114 150 102Z', '#383042', `stroke="#120f18" stroke-width="2.8"`) + path('M166 90C166 70 174 56 186 48C178 64 176 80 178 98Z', '#74688a', 'opacity=".55"') + line('M150 101C182 113 226 113 258 101', 6, '#c9403c') + path('M206 42C224 14 256 12 276 30C262 32 252 40 246 54C236 46 220 42 206 42Z', '#c9403c', `stroke="${INK}" stroke-width="2.4"`) + line('M212 40C230 26 250 24 266 30', 1.6, '#f08a70') + path('M88 110C130 128 276 128 318 110C290 136 116 136 88 110Z', '#120f18', 'opacity=".5"') }), string: () => gatString('#241f2e') },

  hwangbo: { skin: 'old', face: { jaw: 1, chin: 4, cheek: 5 }, eyes: { color: '#5a4a3c', tilt: -1, lid: .24, wing: 2, bag: true, lashColor: '#4b3a38' }, eh: 10, browW: 9, browC: '#f0ece4', arch: 5, browIn: 3, browOut: 5, nose: 1.24, noseW: 1.2, lip: '#a96a5e',
    cloth: { main: '#b9a88c', band: '#8d7b60', tie: null, vest: '#6b4a36', collar: '#efe6d2' }, old: true,
    front: () => path('M147 138C142 104 166 78 204 76C244 76 266 104 262 150C261 160 259 166 255 172L250 160C250 144 246 130 238 122C214 108 176 110 147 138Z', '#e9e6e0', `stroke="${INK}" stroke-width="2.4"`) + path('M188 80C184 62 194 48 208 48C224 48 230 64 222 80Z', '#f6f4ee', `stroke="${INK}" stroke-width="2.4"`) + line('M188 78C198 84 212 84 222 78', 4, '#7a5a40') + line('M160 114C178 94 216 88 242 112M172 100C190 86 220 84 246 116M196 60C202 54 212 54 216 60', 1.7, '#aaa49e') + line('M254 158c6 8 6 18 3 26M150 132c-3 6-5 12-4 18', 2, '#d8d4cc'),
    beard: () => path('M150 212C160 204 170 204 177 208C188 203 206 204 220 214C234 212 246 204 254 192C252 224 238 252 220 276C206 298 194 312 186 322C176 304 160 282 154 256C150 240 148 226 150 212Z', '#f2efe8', `stroke="${INK}" stroke-width="2.4"`) + path('M164 219C172 215 190 215 200 219C196 229 172 231 164 219Z', '#c98f78') + line('M164 218C172 222 190 222 201 218', 2, '#6d3f38') + line('M166 240C170 262 178 284 186 304M184 238C186 260 188 280 188 300M204 236C204 256 198 276 194 290M224 226C222 246 214 262 206 276M158 226c2 10 4 18 8 26M240 214c-2 10-6 20-12 28', 1.8, '#bdb7ae'),
    glasses: () => `<g fill="#d9efff" fill-opacity=".22" stroke="#4d3426" stroke-width="3.2"><ellipse cx="207" cy="170" rx="23" ry="20"/><ellipse cx="160" cy="170" rx="16" ry="19"/></g>` + line('M184 168C180 163 178 163 176 167M230 166L256 160', 3, '#4d3426') + line('M194 160l8-8M198 166l12-12M153 160l6-6', 2, '#fff', 'opacity=".7"') },

  seok: { skin: 'tan', face: { jaw: 19, chin: 8, cheek: 4, wide: 7 }, eyes: { color: '#3c3b3a', tilt: 0, lid: .26, squint: .25, wing: 1 }, eh: 9.5, browW: 9.5, browC: '#2b2422', arch: 0, browIn: 4, browOut: 0, nose: 1.14, noseW: 1.7, lip: '#9a5a4a', base: 'down',
    cloth: { main: '#7b6f62', band: '#51473d', tie: null, wide: 38, vest: '#4d4a4b' },
    front: () => tiedHair('#2c2625', null) + path('M140 142C168 118 226 116 262 142L260 156C224 130 172 132 143 156Z', '#e6dcc6', `stroke="${INK}" stroke-width="2.4"`) + path('M260 142c16-4 26 4 32 16c-12 0-22 2-32-4Z', '#e6dcc6', `stroke="${INK}" stroke-width="2.2"`) + path('M196 76C192 60 200 48 212 48C226 50 228 64 222 78Z', '#2c2625', `stroke="${INK}" stroke-width="2.4"`) + line('M196 76C204 81 216 81 222 76', 4, '#8a3b2f'),
    beard: sd => `<g fill="#3a2f2c" opacity=".55">${Array.from({ length: 78 }, (_, i) => { const a = i * 2.399, r = Math.sqrt(i / 78), x = 196 + Math.cos(a) * r * 52, y = 234 + Math.sin(a) * r * 28; return (Math.abs(x - 180) < 24 && Math.abs(y - 222) < 7) || y < 210 ? '' : `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="1.1" ry="2.2"/>`; }).join('')}</g>` },

  jomak: { skin: 'tan', face: { jaw: -1, chin: -9, cheek: 5, wide: 1 }, eyes: { color: '#6b3f1c', tilt: 1, wing: 2, iris: .9 }, eh: 15, browW: 5.6, browC: '#2f1f1a', arch: 6, nose: .66, noseW: .5, blush: .6, lip: '#c4604f', mouthY: 217, base: 'smile',
    cloth: { main: '#c9b48c', band: '#a08a5e', tie: '#6e5b3a', wide: -12 },
    back: () => path('M258 110C284 130 282 176 270 210C284 224 290 246 280 266C268 262 256 246 250 224Z', '#2f1f1d', `stroke="${INK}" stroke-width="2.4"`),
    front: () => path('M144 144C134 100 160 60 208 60C258 60 284 100 272 160C270 172 264 184 258 190C260 170 256 150 248 138L240 152L230 132L216 148L204 128L188 146L178 126L164 146L160 130C154 134 148 138 144 144Z', '#2f1f1d', `stroke="${INK}" stroke-width="2.4"`) + path('M140 124C172 98 236 96 274 126L272 140C236 112 176 112 142 138Z', '#4a7d9c', `stroke="${INK}" stroke-width="2.2"`) + line('M176 82C196 72 228 74 250 92M190 72C214 66 240 74 258 92M212 58c4-8 10-10 16-10M202 59c0-8 4-14 10-17', 2, '#75504a') },

  okbun: { skin: 'deep', face: { jaw: 3, chin: 2, cheek: 4 }, eyes: { color: '#6a3a1c', tilt: 3, wing: 4, bag: true }, eh: 12, browW: 6.4, browC: '#2c1b18', browIn: 3, browOut: -1, arch: 5, nose: .96, noseW: 1, blush: .4, lip: '#b8493f',
    cloth: { main: '#efe9da', band: '#7ea2a8', tie: '#4d7f8c', wide: 8, fold: '#c3bba6' },
    back: () => path('M262 170C286 170 294 194 284 212C272 222 254 214 250 198Z', '#2a1c1e', `stroke="${INK}" stroke-width="2.4"`) + line('M246 202L306 190', 5, '#c9ccd2') + line('M246 202L306 190', 2, '#fff'),
    front: () => path('M150 146C142 108 164 74 206 74C252 74 276 108 270 158C268 172 264 180 258 186C258 168 256 154 248 142C230 124 204 116 182 106C168 114 156 128 150 146Z', '#2a1c1e', `stroke="${INK}" stroke-width="2.4"`) + path('M146 120C160 84 184 62 212 62C254 62 286 94 284 146C282 158 278 164 272 168C266 138 244 112 206 100C184 94 162 102 146 120Z', '#f4efe2', `stroke="${INK}" stroke-width="2.6"`) + path('M270 150C286 160 294 176 292 194C280 190 268 178 262 164Z', '#dcd4c0', `stroke="${INK}" stroke-width="2.4"`) + line('M176 88C200 76 236 84 260 118M196 74C226 74 254 92 270 126M160 104C172 92 188 90 204 94', 2, '#b9b09a') },

  bangsil: { skin: 'warm', face: { jaw: 9, chin: 1, cheek: 7, wide: 4 }, eyes: { color: '#5a3520', tilt: 0, wing: 3, bag: true }, eh: 11.5, browW: 4.6, browC: '#3a2622', browIn: -3, browOut: 3, arch: 6, nose: .86, noseW: 1.2, blush: .7, lip: '#c65a50', base: 'shock',
    cloth: { main: '#d98f93', band: '#8d3f55', tie: '#8d3f55', wide: 18, vest: '#f5efe2' },
    back: () => path('M262 170C286 170 294 194 284 212C272 222 254 214 250 198Z', '#33221f', `stroke="${INK}" stroke-width="2.4"`) + line('M248 202L302 192', 5, '#7fae8e'),
    front: () => path('M146 150C138 104 162 68 206 68C254 68 280 104 272 162C270 176 266 184 260 190C260 170 256 154 248 140C230 122 206 112 182 100C166 110 152 128 146 150Z', '#33221f', `stroke="${INK}" stroke-width="2.4"`) + line('M186 96C214 102 244 120 260 150M196 82C228 86 256 106 268 144', 2, '#7a564c') }
};
export const NAMES = { dalgeum: '달금', hwangbo: '황보근', jomak: '조막이', gwak: '곽되박', mogap: '모갑이', yun: '윤목', duchil: '두칠이', wang: '왕 대인', baek: '백도출', palbong: '팔봉이', seok: '석 감독', okbun: '어머니', bangsil: '방실이네' };

export function portrait(id, mood, flip) {
  const p = people[id], sk = SKIN[p.skin], sd = mix(sk, '#a34f4a', .42), m = mood || p.base || 'calm', cid = `h${++uid}`;
  const o = { ...p.eyes, browW: p.browW, browC: p.browC, arch: p.arch, browIn: p.browIn, browOut: p.browOut, skinDark: dark(sd, .15) }, mm = MOOD[m] || {};
  for (const k of ['browIn', 'browOut', 'lid', 'squint']) if (mm[k] != null) o[k] = Math.min(k === 'lid' || k === 'squint' ? .62 : 99, (o[k] || 0) + mm[k]);
  for (const k of ['iris', 'look', 'arch', 'lookY']) if (mm[k] != null) o[k] = mm[k];
  const hp = headPath(p.face), eh = p.eh, ew = p.ew ?? 1, face = path(hp, sk, `stroke="${INK}" stroke-width="2.8"`);
  const shade = `<clipPath id="${cid}"><path d="${hp}"/></clipPath><g clip-path="url(#${cid})">${path('M236 80C246 120 246 160 234 190C224 216 206 236 186 262L270 270L286 80Z', sd, 'opacity=".34"')}${path('M130 90L290 90L290 126C246 112 176 112 130 146Z', sd, 'opacity=".5"')}${path('M148 156C156 150 168 150 174 158C168 164 156 168 148 166ZM186 157C198 148 222 150 230 160C218 166 200 168 186 164Z', sd, 'opacity=".28"')}<radialGradient id="b${cid}"><stop offset="0" stop-color="#e0503c" stop-opacity="${.62 * (p.blush ?? .15)}"/><stop offset=".55" stop-color="#e0503c" stop-opacity="${.3 * (p.blush ?? .15)}"/><stop offset="1" stop-color="#e0503c" stop-opacity="0"/></radialGradient><ellipse cx="157" cy="195" rx="17" ry="13" fill="url(#b${cid})"/><ellipse cx="224" cy="197" rx="29" ry="18" fill="url(#b${cid})"/>${path('M150 176C148 186 150 194 154 200C160 196 162 186 158 178Z', light(sk, .5), 'opacity=".28"')}</g>`;
  const eyes = m === 'closed' ? closedEye(163, 170, 21 * ew, -1, sd) + closedEye(207, 171, 33 * ew, 1, sd) : eye(163, 169, 21 * ew, eh * .95, -1, o) + eye(207, 170, 34 * ew, eh, 1, o);
  const brows = brow(162, 148, 25 * ew, -1, o) + brow(208, 147, 40 * ew, 1, o), hat = p.hat?.() || { front: '' };
  const earRed = p.earRed ? `<ellipse class="ear" cx="262" cy="172" rx="13" ry="22" fill="#e0382c" opacity="${m === 'calm' || m === 'closed' ? 0 : .5}"/>` : '';
  const H = 'transform="translate(205 262) scale(1.12) translate(-205 -262)"', shoulder = p.cloth.wide > 20 ? -26 : -34;
  return `<svg class="bust${flip ? ' flip' : ''}" viewBox="0 0 400 424" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><g class="head"><g ${H}>${p.back?.() || ''}</g></g>${neck(sk, sd, (p.face.jaw || 0) > 8 ? 13 : 4)}<g class="body" transform="translate(0 ${shoulder})">${clothes(p.cloth, p, flip)}${p.long ? line('M206 372C228 382 252 392 262 412', 3, '#d9b45c') + `<circle cx="222" cy="380" r="5" fill="#d9b45c" stroke="${INK}" stroke-width="1.6"/><circle cx="254" cy="400" r="5" fill="#d9b45c" stroke="${INK}" stroke-width="1.6"/>` : ''}</g><g class="head"><g ${H}>${p.noEar ? '' : ear(sk, sd)}${earRed}${face}${shade}${p.old ? wrinkles(dark(sd, .1), 3) : ''}${nose(p, sk, sd)}<g class="mouth">${mouth(m, p, sd)}</g>${p.beard?.(sd) || ''}${p.scar?.() || ''}${eyes}${p.chin && p.id !== 'yun' && id !== 'yun' ? p.chin(sd) : ''}${p.front?.() || ''}${brows}${p.glasses?.() || ''}${hat.front}${p.string?.() || ''}</g></g>${id === 'yun' ? `<g transform="${flip ? 'translate(414 -30) scale(-1 1)' : 'translate(0 -30)'}">${p.chin()}</g>` : ''}<g transform="translate(6 -20)">${p.over?.() || ''}</g></svg>`;
}
export const CAST = Object.keys(people);
