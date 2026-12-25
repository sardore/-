"""소스를 한 파일 index.html 로 합쳐요.  쓰는 법: cd capsule && pip install fonttools brotli && python3 build.py"""
import base64,io,os,urllib.request
from fontTools import subset
from fontTools.ttLib import TTFont
src={f:open(f'src/{f}.js').read() for f in ['data','rules','art_food','art_folk','scene','cook','sound','machine','ui']}
css=open('src/style.css').read()
js='\n'.join(src.values())
# 글꼴은 처음 한 번 받아 두고, 게임에 나오는 글자만 남겨서 넣어요
GF='https://raw.githubusercontent.com/google/fonts/main/ofl/'
for p in ['dohyeon/DoHyeon-Regular.ttf','ibmplexsanskr/IBMPlexSansKR-Medium.ttf','ibmplexsanskr/IBMPlexSansKR-Bold.ttf']:
    t='fonts/'+p.split('/')[1]
    if not os.path.exists(t): urllib.request.urlretrieve(GF+p,t)
chars=set(js+css)|set(map(chr,range(32,127)))|set('·…—♥✕×')
def sub(path):
    o=subset.Options();o.flavor='woff2';o.layout_features=['kern'];o.hinting=False;o.name_IDs=[0,13,14]
    f=TTFont(path);s=subset.Subsetter(o);s.populate(text=''.join(chars));s.subset(f);b=io.BytesIO();f.flavor='woff2';f.save(b);return base64.b64encode(b.getvalue()).decode()
fonts=''.join(f"@font-face{{font-family:{n};font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{sub(p)}) format('woff2')}}\n" for n,w,p in [('Dohyeon','400','fonts/DoHyeon-Regular.ttf'),('Kitchen','500','fonts/IBMPlexSansKR-Medium.ttf'),('Kitchen','700','fonts/IBMPlexSansKR-Bold.ttf')])
html=f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>캡슐 키친</title>
<meta name="claude:search" content="캡슐 뽑기로 나온 재료를 골라 동물 손님 셋에게 요리를 내는 식당 경영 게임이에요. 손님의 입맛을 보고 재료와 조리법을 고르고, 박자에 맞춰 재료를 넣어 조리해요. 항구 언덕 마을 풍경과 그림으로 그린 요리 149가지가 나와요. 요리 퍼즐, 타이쿤, 캡슐 토이, cooking game.">
<!-- 글꼴: Do Hyeon, IBM Plex Sans KR (SIL Open Font License 1.1) -->
<style>
{css}
{fonts}</style>
</head>
<body>
<div id="app"><div class="scene"><canvas id="back"></canvas><canvas id="fx"></canvas></div><div class="panel"></div></div>
<script>
'use strict';
{js}
</script>
</body>
</html>
'''
open('index.html','w').write(html);print(len(html)//1024,'KB, 글자',len(chars))
