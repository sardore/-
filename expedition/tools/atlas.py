"""Ninja Adventure 팩(CC0)에서 쓰는 그림만 모아 img/art.png 와 js/atlas.js 를 만든다.  python3 tools/atlas.py <팩의 Assets 폴더>"""
import sys, json, os
from PIL import Image
A = sys.argv[1]; HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = 16; S = {}
op = lambda p: Image.open(os.path.join(A, p)).convert('RGBA')
def whole(n, p): S[n] = op(p)
def cut(sheet, d, trim=True):
    for n, (x, y, *wh) in d.items():
        w, h = wh or (1, 1); i = sheet.crop((x * T, y * T, (x + w) * T, (y + h) * T)); S[n] = i.crop(i.getbbox()) if trim else i
E, H, D = op('Backgrounds/Tilesets/TilesetElement.png'), op('Backgrounds/Tilesets/TilesetHouse.png'), op('Backgrounds/Tilesets/TilesetDungeon.png')
cut(E, dict(idol=(0, 1), urn=(1, 0), pot=(4, 1), stew=(8, 1), cupboard=(1, 7, 1, 2), drawers=(2, 7, 1, 2), shelf1=(3, 7, 1, 2), shelf1e=(4, 7, 1, 2), dresser=(6, 7, 2, 2), shelf2=(8, 7, 2, 2), shelf2e=(10, 7, 2, 2),
    chair=(0, 9), vase=(2, 9), table1=(3, 9), box=(4, 9), table3=(2, 10, 3, 1), rail3=(2, 11, 3, 1), celldoor=(5, 11), grate=(1, 11), stairs_down=(9, 11), stairs_up=(9, 12), tomb1=(0, 5, 1, 2), tomb2=(1, 5, 1, 2), grave1=(4, 2), grave2=(5, 2),
    straw=(12, 4, 1, 2), mat=(13, 4, 3, 3), redtable=(14, 0), plant=(0, 7, 1, 2), curtain=(8, 9, 3, 1), books=(5, 9), plank=(10, 2)))
cut(H, dict(barrel=(18, 14, 1, 2), barrel_open=(17, 14, 1, 2), barrel_full=(16, 14, 1, 2), fish=(16, 13), veg=(17, 13), apples=(18, 13), crate_a=(19, 14), crate_b=(20, 14), crate_c=(20, 15), crate_e=(19, 15), rack1=(14, 10, 2, 2), rack2=(14, 12, 2, 2), swords=(14, 18, 1, 2),
    bench=(29, 8, 2, 2), stove=(29, 10, 2, 1), oven=(29, 13, 2, 2), cauldron=(31, 10), anvil=(29, 15), logs=(31, 16, 2, 1), sack=(30, 16), jar1=(21, 12), jar2=(21, 14), jar3=(21, 15), paint1=(20, 18), paint2=(21, 18),
    flag_red=(23, 20, 1, 2), flag_blue=(24, 20, 1, 2), flag_green=(25, 20, 1, 2), flag_purple=(27, 20, 1, 2), flag_gold=(28, 20, 1, 2), pillar=(0, 19, 1, 3), pillar_s=(0, 15, 1, 3), bear=(1, 19, 2, 3), orbman=(3, 19, 2, 2), frog=(3, 21, 2, 2), sentinel=(5, 21, 2, 2), sentinel_s=(5, 17, 2, 2), stonebox=(2, 22), door=(2, 3), bars=(1, 3)))
cut(D, dict(lock=(0, 0), brazier=(2, 2), brazier_off=(2, 3), cushion=(1, 1), stool=(0, 1), block=(8, 3)))
whole('walls', 'Backgrounds/Tilesets/Interior/TilesetWallSimple.png'); whole('floors', 'Backgrounds/Tilesets/Interior/TilesetInteriorFloor.png')
for n, c in dict(knight='Knight', barbarian='CaveLion', mage='NinjaMageOrange', ranger='NinjaGreen', skel='Skeleton').items():
    whole(n, f'Actor/Characters/{c}/SpriteSheet.png')
    if n != 'skel': whole('f_' + n, f'Actor/Characters/{c}/Faceset.png')
whole('skull', 'Actor/Monsters/Skull/SpriteSheet.png')
for k in ('Idle', 'Walk', 'Hit'): whole('cy_' + k, f'Actor/Boss/DemonCyclop/{k}.png'); whole('bo_' + k, f'Actor/Boss/GiantRedSamurai/{k}.png')
for k in ('AttackLeft', 'AttackRight', 'ChargeLeft', 'ChargeRight'): whole('bo_' + k, f'Actor/Boss/GiantRedSamurai/{k}.png')
for n, p in dict(fx_slash='SlashFx/SlashCurved/SpriteSheet', fx_spin='SlashFx/CircularSlash/SpriteSheet', fx_smoke='Smoke/Smoke/SpriteSheet', fire='Particle/Fire', spark='Particle/Spark', rock='Particle/RockGray', ball='Projectile/EnergyBall', fireball='Projectile/Fireball', arrow='Projectile/Arrow').items(): whole(n, f'FX/{p}.png')
for n, p in dict(chest='Treasure/LittleTreasureChest', chest_gold='Treasure/BigTreasureChest', key='Treasure/GoldKey', meat='Food/Meat', gem='Potion/LifePot', w_knight='Weapons/Sword2/Sprite', w_barbarian='Weapons/Axe/Sprite', w_mage='Weapons/MagicWand/Sprite', w_ranger='Weapons/Bow/Sprite', coins='Object/MoneyBag', cup='Treasure/GoldCup').items(): whole(n, f'Items/{p}.png')
whole('hearts', 'Ui/Receptacle/Heart.png')
w = S['walls']; w.putdata([(0, 0, 0, 255) if p[3] and max(p[:3]) < 32 else p for p in w.getdata()]) # 벽 바깥이 어둠과 이어지게
def bed(a, b): # 팩에 침대가 없어 같은 색으로 직접 찍었다
    i = Image.new('RGBA', (14, 28)); K, F, G, P, Q = (20, 27, 27, 255), (176, 88, 60, 255), (240, 144, 78, 255), (255, 242, 220, 255), (216, 191, 176, 255)
    def box(x, y, w, h, c): i.paste(c, (x, y, x + w, y + h))
    box(1, 0, 12, 28, K); box(0, 1, 14, 26, K); box(1, 1, 12, 26, F); box(1, 1, 12, 2, G); box(2, 4, 10, 20, P); box(3, 5, 8, 4, (255, 255, 255, 255)); box(3, 9, 8, 1, Q); box(2, 11, 10, 13, a); box(2, 11, 10, 2, P); box(2, 13, 10, 1, b); box(4, 16, 1, 7, b); box(9, 16, 1, 7, b); box(2, 23, 10, 1, b); box(1, 25, 12, 2, G); box(1, 24, 12, 1, K); return i
S['bed_red'] = bed((228, 57, 75, 255), (181, 39, 63, 255)); S['bed_blue'] = bed((79, 143, 168, 255), (53, 105, 127, 255))
W = 600; x = y = rowh = 0; pos = {}
for n in sorted(S, key=lambda n: (-S[n].height, n)):
    i = S[n]
    if x + i.width > W: x = 0; y += rowh + 1; rowh = 0
    pos[n] = [x, y, i.width, i.height]; x += i.width + 1; rowh = max(rowh, i.height)
o = Image.new('RGBA', (max(p[0] + p[2] for p in pos.values()), max(p[1] + p[3] for p in pos.values())))
for n, (x, y, *_) in pos.items(): o.paste(S[n], (x, y))
o.save(os.path.join(HERE, 'img/art.png'), optimize=True)
import base64; open(os.path.join(HERE, 'js/art.js'), 'w').write("// tools/atlas.py 가 만든 파일. img/art.png 를 그대로 담았다. 따로 받으면 다른 주소로 넘기는 곳(githack)에서 브라우저가 아이콘 만들기를 막는다.\nexport const PNG = 'data:image/png;base64," + base64.b64encode(open(os.path.join(HERE, 'img/art.png'), 'rb').read()).decode() + "';\n")
open(os.path.join(HERE, 'js/atlas.js'), 'w').write('// tools/atlas.py 가 만든 파일. 이름: [x, y, 너비, 높이]\nexport const ART = ' + json.dumps(pos, separators=(',', ':')) + ';\n'); print(o.size, len(pos))
