"""Ninja Adventure 팩(CC0)에서 쓰는 그림만 모아 img/art.png 와 js/atlas.js 를 만든다.  python3 tools/atlas.py <팩의 Assets 폴더>"""
import sys, json, os
from PIL import Image
A = sys.argv[1]; HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = 16; S = {}
op = lambda p: Image.open(os.path.join(A, p)).convert('RGBA')
def whole(n, p): S[n] = op(p)
def cut(sheet, d, trim=True):
    for n, (x, y, *wh) in d.items():
        w, h = wh or (1, 1); i = sheet.crop((int(x * T), int(y * T), int((x + w) * T), int((y + h) * T))); S[n] = i.crop(i.getbbox()) if trim else i
N, H, E = op('Backgrounds/Tilesets/TilesetNature.png'), op('Backgrounds/Tilesets/TilesetHouse.png'), op('Backgrounds/Tilesets/TilesetElement.png')
cut(N, dict(t_green=(0, 0, 2, 2), t_pine=(2, 0, 2, 2), t_dead=(4, 0, 2, 2), t_snow1=(8, 0, 2, 2), t_snow2=(10, 0, 2, 2), t_snow3=(12, 0, 2, 2), t_pink=(14, 0, 2, 2), t_olive=(16, 0, 2, 2), g_green=(4, 2, 4, 3), g_snow=(8, 2, 4, 3), g_pink=(12, 2, 4, 3), g_olive=(16, 2, 4, 3), g_dead=(0, 5, 4, 3), g_pine=(0, 2, 4, 3), g_snowp=(8, 5, 4, 3),
    b_pink=(0, 18, 3, 3), b_green=(3, 18, 3, 3), b_snow=(6, 18, 3, 3), b_autumn=(9, 18, 3, 3), rock=(17, 13), rock_g=(17, 17), rocks=(15, 10, 2, 2), rocks_g=(15, 14, 2, 2), rockb_g=(21, 14, 2, 3), rockb=(21, 10, 2, 3), bush1=(0, 10), bush2=(3, 10), bush3=(7, 10), flower1=(0, 11), flower2=(6, 11), flower3=(3, 11), snowball=(10, 13), snowbush=(5, 12), snowtuft=(8, 13), stump=(4, 8), stump_d=(0, 8, 2, 2), deadbush=(4, 9), hay=(9, 8), mush=(4, 13), crystal=(1, 14), crystal2=(2, 14), mound=(16, 18), mound2=(18, 18)))
cut(H, dict(house=(0, 0, 4, 3), house_s=(4, 0, 4, 3), house_r=(12, 0, 4, 3), house_t=(8, 0, 4, 3), torii=(0, 5, 3, 2), dojo=(16, 0, 3, 3), tavern=(19, 0, 4, 3), barrel=(18, 14, 1, 2), swords=(14, 18, 1, 2), rack=(14, 10, 2, 2), stall=(16, 16, 3, 2), flag_r=(23, 20, 1, 2), flag_g=(25, 20, 1, 2), flag_b=(24, 20, 1, 2), flag_p=(27, 20, 1, 2), flag_y=(28, 20, 1, 2), bear=(1, 15, 2, 3), frogst=(3, 17, 2, 2), dummy=(14, 14, 1, 2), logs=(31, 16, 2, 1), crate=(19, 14), lantern=(6, 3)))
cut(H, dict(wall=(11, 9), walk=(17, 17.9)), False); del S['walk']
cut(E, dict(sign=(0, 2), lamp=(1, 5, 1, 2), well=(6, 1)))
S['floor'] = op('Backgrounds/Tilesets/TilesetFloor.png').crop((0, 0, 352, 336)); S['brick'] = op('Backgrounds/Tilesets/Interior/TilesetInteriorFloor.png').crop((16, 16, 32, 32)); 
C = dict(hero='NinjaBlue', archer='NinjaGreen', bomber='NinjaMageOrange', ice='NinjaEskimo', bolt='SorcererOrange')
for n, c in C.items(): whole(n, f'Actor/Characters/{c}/SpriteSheet.png'); whole('f_' + n, f'Actor/Characters/{c}/Faceset.png')
M = dict(slime='Slime', slime2='Slime2', mouse='Mouse', mouse2='MouseBlack', bat='BlueBat', bat2='YellowsBat', flam='Flam', flam2='Flam2', lantern='LanternRed', mole='Mole', mole2='Mole2', turtle='Mollusc2', turtle2='Mollusc', owl='Owl', owl2='Owl2', mush_m='Mushroom', mush_m2='Mushroom2')
for n, m in M.items():
    f = os.path.join(A, f'Actor/Monsters/{m}'); p = [x for x in sorted(os.listdir(f)) if x.endswith('.png') and 'Face' not in x][0]; whole('m_' + n, f'Actor/Monsters/{m}/{p}')
for n, d, k in (('m_slimeL', 'GiantSlime', 'Idle'), ('m_slimeL2', 'GiantSlime2', 'Idle'), ('m_beast', 'DemonCyclop', 'Walk'), ('m_beast2', 'DemonCyclop2', 'Walk')): whole(n, f'Actor/Boss/{d}/{k}.png')
for k in ('Attack', 'Charge', 'Hit', 'Jump'): whole('frog_' + k, f'Actor/Boss/GiantFrog/{k}.png')
f = [x for x in os.listdir(os.path.join(A, 'Actor/Boss/GiantFrog')) if x.startswith('Idle') and x.endswith('.png')][0]; whole('frog_Idle', 'Actor/Boss/GiantFrog/' + f)
for k in ('Attack', 'Charge', 'Idle', 'Jump'): whole('tanuki_' + k, f'Actor/Boss/GiantRacoonGold/{k}.png')
for k in ('Attack', 'Hit', 'Idle', 'Walk'): whole('tengu_' + k, f'Actor/Boss/TenguBlue/{k}.png')
for k in ('Head', 'Body1', 'Body2', 'BodyEnd', 'Wing'): whole('dragon_' + k, f'Actor/Boss/DragonGreen/{k}.png')
for n, p in dict(fx_boom='Elemental/Explosion/SpriteSheet', fx_ice='Elemental/Ice/SpriteSheetB', fx_snow='Elemental/Ice/SpriteSheetFlake', fx_bolt='Elemental/Thunder/SpriteSheet', fx_flam='Elemental/Flam/SpriteSheet', fx_smoke='Smoke/Smoke/SpriteSheet', fx_ring='Magic/Circle/SpriteSheetWhite', fx_ringo='Magic/Circle/SpriteSheetOrange', fx_spark='Magic/Spark/SpriteSheet', p_kunai='Projectile/Kunai', p_arrow='Projectile/Arrow', p_bomb='Projectile/CanonBall', p_ice='Projectile/IceSpike', p_ball='Projectile/EnergyBall', p_fire='Projectile/Fireball', p_shuriken='Projectile/Shuriken', p_big='Projectile/BigShuriken', p_rock='Projectile/SpriteSheetRock', fire='Particle/Fire', leaf='Particle/LeafPink', leaf_g='Particle/Leaf', snow='Particle/Snow').items(): whole(n, f'FX/{p}.png')
for n, p in dict(i_kunai='Projectile/Kunai', i_shuriken='Projectile/Shuriken', i_bomb='Projectile/Bomb', i_arrow='Projectile/Arrow', i_caltrop='Projectile/Caltrop', i_coin='Treasure/GoldCoin', i_bag='Object/MoneyBag', i_book='Object/Book', i_glass='Object/Hourglass', i_scroll='Scroll/Scroll', i_fire='Scroll/ScrollFire', i_ice='Scroll/ScrollIce', i_bolt='Scroll/ScrollThunder', i_rock='Scroll/ScrollRock', i_plant='Scroll/ScrollPlant', i_feather='Resource/feather', i_hammer='Weapons/Hammer/Sprite', i_dice='Object/Dice 20', i_katana='Weapons/Katana/Sprite').items():
    if os.path.exists(os.path.join(A, f'Items/{p}.png')): whole(n, f'Items/{p}.png')
    else: print('없음', p)
coin = op('Items/Treasure/Coin2.png'); S['coin'] = coin
W = 600; x = y = rowh = 0; pos = {}
for n in sorted(S, key=lambda n: (-S[n].height, n)):
    i = S[n]; W = max(W, i.width)
    if x + i.width > W: x = 0; y += rowh + 1; rowh = 0
    pos[n] = [x, y, i.width, i.height]; x += i.width + 1; rowh = max(rowh, i.height)
o = Image.new('RGBA', (max(p[0] + p[2] for p in pos.values()), max(p[1] + p[3] for p in pos.values())))
for n, (x, y, *_) in pos.items(): o.paste(S[n], (x, y))
o.save(os.path.join(HERE, 'img/art.png'), optimize=True)
import base64; open(os.path.join(HERE, 'js/art.js'), 'w').write("// tools/atlas.py 가 만든 파일. img/art.png 를 그대로 담았다. 따로 받으면 다른 주소로 넘기는 곳(githack)에서 브라우저가 아이콘 만들기를 막는다.\nexport const PNG = 'data:image/png;base64," + base64.b64encode(open(os.path.join(HERE, 'img/art.png'), 'rb').read()).decode() + "';\n")
open(os.path.join(HERE, 'js/atlas.js'), 'w').write('// tools/atlas.py 가 만든 파일. 이름: [x, y, 너비, 높이]\nexport const ART = ' + json.dumps(pos, separators=(',', ':')) + ';\n'); print(o.size, len(pos))
