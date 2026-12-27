from fig import *
from archer import archer
SK=dict(k='0c0a12',s='ffe6cc',S='f2b48c',L='b86c50',p='ff9c8c',m='d03c40',W='ffffff',G='ffe48c',g='f0b03c',E='a4681c',e='30203c')
LN={'abcd':'e','sSLp':'L','Gg':'E','E':'k'}
def mk(p,l): return Fig({**SK,**p},{**LN,**l})
def strips(f,L):                               # 갈라진 천/머리/털: 끝이 뾰족한 가닥을 뒤에서 앞으로
    for pts,w,r in L: f.limb(pts,[w*.8,w,w*.68,.35][:len(pts)] if len(pts)==4 else [w*.85,w,.35],r)

def knight():
    f=mk(dict(a='fff6c0',b='fccc5c',c='dc8c34',d='9c4c20',e='54281c',I='1c4cb0',i='2c7ce0',j='5cc8ff',w='d4e0f0',v='98acd0',V='5c70a4',D='303a68',
      u='64a4ff',U='3068dc',X='1f4098',Y='122458',r='f85048',R='b82840',t='8c5030',T='54281c'),{'Wwv':'V','VD':'D','uUX':'Y','rR':'Y','tT':'T'})
    strips(f,[([(19,25),(13,32),(9,38),(3,42)],4,'XXY'),([(18,23),(9,25),(0,24),(-8,27)],3.6,'uUXY'),([(18,24),(9,29),(1,31),(-7,35)],4,'uuUX'),([(19,25),(11,32),(4,35),(-3,40)],3.8,'uUXY'),([(19,26),(14,33),(10,37),(6,42)],3.2,'uUUX')])
    f.limb([(20,31),(15,37),(10,41)],[3,2.7,2.2],'WwvVD',band=[(.4,.5,'GgE')])
    f.grid('.WWwvV..\nWWwwvvV.\nGGGgggEE\nwwvvVVVD',6,41)
    f.limb([(26,31),(32,35),(32,41)],[3.1,2.8,2.2],'WwvVD',band=[(.62,.72,'GgE')])
    f.grid('.WWvV.\nWwwvVD\nGWwvEE\n.gwvE.\n..gE..',29,32)
    f.grid('.WWwvV...\nWWwwvvVV.\nGGGgggEEE\nwwvvvVVVD',29,41)
    # 검
    f.limb([(38,24),(43,20)],[.9,.9],'tT')
    f.limb([(45,18),(62,1)],[2.3,1.9],'WWwvv'); f.limb([(61,2),(65,-2)],[1.6,.3],'Wwv'); f.line((46,18),(60,4),'V')
    f.grid('GG......\nGGg.....\n.Ggg....\n..ggrg..\n...rRgE.\n....gEE.\n.....gEE\n......EE',40,14)
    f.limb([(26,24),(33,25),(39,22)],[2.8,2.3,2],'WwvVD',band=[(.38,.5,'GgE')])
    f.grid('''
....wWVVwv....
...WWwGGwvV...
..WWwGrrGwvV..
.wWwwwGGwwvVV.
.wwwvwWWvwvVV.
..vvVwWwwvVD..
..VvVvwwvVVD..
..GGGGgWggEE..
.WwvTuUUXTwvV.
WwwvVuUUXVwwvV
wwvVDuUUXDvvVD
GggE.uUUX.GgEE
.....GUXE.....
......GE......''',15,20)
    f.limb([(18,24),(11,27),(8,32)],[2.6,2.4,2.1],'WwvVD',band=[(.42,.55,'GgE')])
    f.grid('.wWv.\nwWwvV\nwwvvV\nvwvVD\n.VVD.',6,30)
    f.grid('...wWWw...\n..WWWwwv..\n.WWwwwvvV.\nwWwwwvvvVV\nGWwwvvvVVE\n.GGgggEEE.\n..wvvVVD..\n...vVVD...',12,20)
    f.grid('''
...........b.............
.....b...bbb..bb.........
.....bb.bbabbbbb.bb......
..bb.bbbbabbbabbbbb......
...bbbaabbbabbbabbbc.....
..bbbaabbbaabbbbabbbcc...
bbbbaabbcbaabbcbbabbcc...
.bbaabbccbabbcbbcbabbccc.
..babbcdbbabbcbbccbbbcc..
.bbbbcdcbbabccbbcsbbccd..
bbbccdSbbbcdsbcsscbbcd...
..bcdSSbbcdssdcsssdbccd..
.bcddSSdkkkkssssskkccd...
..ccdLSsskWWIssssWIkd....
.cc.dLSssSWWissssWik.....
....ddLSsSWWjssssWjk.....
.....dLSSssssssssss......
......d.LSSssssmmS.......
........LLSSsssssS.......
...........LSSSS.........''',8,1)
    return f

def witch():
    f=mk(dict(a='ffe0a0',b='ffa040',c='dc602c',d='98341f',e='501818',I='145c3c',i='24a868',j='7cf0a4',**{'1':'c49cff','2':'8c58e8','3':'5c30b4','4':'341870','5':'1a0c40'},
      q='fff6ea',Q='d8c4e0',z='8c74a8',t='b8743c',T='7c4424',M='40201c',o='c8ffff',O='40c8f8',l='1c6cb8',r='f04858',R='a82848',u='38b4b0',U='1c7888',X='144c64',Y='0c2438'),{'uUX':'Y','1234':'5','qQ':'z','tT':'M','oO':'l','rR':'5'})
    strips(f,[([(18,24),(9,29),(1,30),(-7,34)],3.8,'uuUX'),([(18,25),(10,33),(2,36),(-5,41)],3.8,'uUXX'),([(19,26),(14,34),(9,39),(3,43)],3.4,'uUXX')])
    strips(f,[([(12,15),(4,17),(-2,22),(-9,21)],3.2,'abbc'),([(12,17),(6,22),(1,28),(-6,28)],3.4,'abbcd'),([(14,18),(10,25),(7,31),(2,33)],3,'abbcd'),([(16,19),(14,26),(13,31),(9,35)],2.4,'bbcd')])
    f.limb([(20,31),(14,35),(8,39)],[2.6,2,1.7],'sSSL',band=[(.36,.46,'qqQ'),(.46,.56,'234'),(.56,.66,'qqQ'),(.66,.76,'234'),(.76,1.1,'344')])
    f.grid('.23344.\n2233444\n3344444\n.4....4',2,38)
    f.limb([(26,31),(29,36),(28,42)],[2.7,2.1,1.8],'ssSL',band=[(.36,.46,'qqQ'),(.46,.56,'223'),(.56,.66,'qqQ'),(.66,.76,'223'),(.76,1.1,'234')])
    f.grid('.12334..\n12223344\n.3334444',25,42)
    # 지팡이
    f.limb([(35,42),(45,8)],[1.1,1.1],'ttTT')
    f.grid('''
....GGGG......
..GGGg........
.GGg....oO....
.GG...oWWoO...
GGg..oWWWoOO..
GGg..oWWooOl..
GGg..OoooOOl.g
.GGg..OOOll.gg
.GGgg...l..ggE
..GGggg.gggEE.
....ggggEEE...
......tT......''',39,-4)
    f.limb([(26,24),(33,26),(40,23)],[2.6,2.5,1.5],'12233',band=[(.55,.66,'GgE'),(.66,.82,'qqQ'),(.82,1.2,'ssS')])
    f.grid('sSs\nssS\nSSL',39,21)
    f.grid('''
.....qSSsQ.....
...qqqrrqqQ....
..12qrRRrqQ23..
..1222qrQ2233..
..11222q22233..
...1222222333..
...TGGGWGgEET..
..122322232334.
.11223222233334
.12233222233344
1122332223223344
1223322222322344
1GgGgGgGgGgEgE34
.qqQqqqQqqQqQQ4.
..qQ.qqQ.qQ.QQ..''',15,19)
    f.limb([(17,24),(10,27),(4,23)],[2.6,2.5,1.5],'1223',band=[(.55,.66,'GgE'),(.66,.82,'qqQ'),(.82,1.2,'ssS')])
    f.grid('.s.s\nssss\nSssS\n.SL.',1,19)
    f.grid('...o..\n..oWo.\n.OoWoO\n.OooOl\n..OOl.',-3,10)
    f.grid('''
....2211..................
..22111122................
.3311112222...............
.44..3111222..............
.G....31112223............
gE.....31112223...........
.......311122223..........
......31111222233.........
......GGGgggggEEE.........
.....31GGgWGgEEE333.......
.111111111222222222333....
111112222222222233333344..
.33333333333333344444444..
...ebbabbaabbcbbccdee.....
...bbaabbcabbcbbsbccd.....
..bbabbccbbbcdssbcsbcd....
..babbcdSbbcdssdcsssccd...
.bbabbcSSdkkkkssssskkcd...
.babbcdLSsskWWIssssWIcd...
bbabbcdLSssSWWissssWicd...
babbccddLSsSWWjssssWjcd...
babbc.cdLSSpsssssssps.cd..
bbbcc..d.LSSsssmmmsS..cd..
.bbcc....LLSSssmmsS...d...
..bccd......LSSSS.........''',6,-4)
    return f

def ninja():
    f=mk(dict(a='a8b8f8',b='5868bc',c='364290',d='202858',e='0e1230',I='8c1450',i='e02c78',j='ff8cc0',r='ff6858',R='d82c48',x='881c40',X='4c1028',n='8490d8',N='4c5aa4',M='2e3670',D='161a38',
      q='f0f4ff',Q='b4c0e0',y='6474a0',t='a8643c',T='5c3020'),{'nNM':'D','rRx':'X','qQ':'y','tT':'D'})
    strips(f,[([(20,24),(10,20),(1,23),(-9,19)],2.8,'rRx'),([(20,25),(9,25),(-1,30),(-12,27)],3,'rrRx'),([(20,26),(11,30),(4,36),(-6,36)],2.6,'rRRx')])
    CL='nNNMM'
    f.limb([(20,34),(12,36),(4,41)],[3,2.6,1.9],CL,band=[(.4,.5,'rRx'),(.55,.62,'qQ'),(.68,.75,'qQ'),(.81,.88,'qQ')]); f.grid('.nNM...\nnNNNMM.\nNNMMMMD',0,42)
    f.limb([(26,34),(35,35),(34,42)],[3.1,2.7,1.9],CL,band=[(.4,.48,'rRx'),(.6,.67,'qQ'),(.73,.8,'qQ'),(.86,.92,'qQ')]); f.grid('.nNM....\nnNNNMM..\nNNMMMMMD',31,42)
    # 뒷손 단검(역수)
    f.limb([(18,28),(10,31),(6,36)],[2.5,2.1,1.7],CL,band=[(.5,.6,'qQ'),(.66,.76,'qQ')])
    # 칼
    f.limb([(42,25),(62,12)],[1.4,1.1],'WWqQ'); f.limb([(61,13),(65,9)],[1,.3],'WQ'); f.limb([(36,29),(41,26)],[.9,.9],'rXr'); f.grid('.G.\nGgE\n.gE\n..E',40,23)
    f.limb([(26,28),(33,30),(38,27)],[2.5,2.2,1.8],CL,band=[(.45,.55,'qQ'),(.6,.7,'qQ')])
    f.grid('''
...rrrrRRRx..
..nNrRRRxNNM.
.nnNNrRxNNMM.
.nqqNNNNNQNM.
.nNqqNNNQNMM.
..nNNqqQNNM..
..nNNQqqNMM..
.rrrrrRRRRRx.
.RRrRRrRxRxx.
.nnNNrRNNNMM.
nnNNMrRxNNMMD
nNNMMRRxMNNMD
.NMM.rRx.MMD.
.....rRx.....
.....Rx......
.....R.......''',16,24)
    f.grid('qQQQQ......\n.qqqqQQ....\n..QqqqqQGt.\n.....QQQgtT\n........E.t'[::1],-5,35)
    f.grid('nN.\nNNM\nNMM\n.M.',5,35)
    f.grid('''
...........b............
....bb...bbb..bb........
..bbabb.bbabbbbbb.......
...bbaabbabbbabbbcb.....
bb.bbaaabbabbbabbbcc....
.bbbaaabbaabbcbbabbcc...
..bbaabbcabbccbbbabbccc.
.bbaabbccabbcbbcbbbbcccc
bbbbbccdbabbcbbccbbcccd.
..rrrrrrrrrrrrrRRRRRRR..
.rrrRRqqqqqQQQQRRRRRRx..
rrRRR.qyqqqyqQyRRRRxx...
..ccdSSbcdssscsssscd....
...cdSSdkkkkssssskkcd...
...cdLSsskWWIssssWIk....
....dLSssSWWissssWik....
....nnnNSSWWjssssWjN....
....nnnnNNNNNNNNNNNM....
.....nnnNNNNNNNNNNMM....
......nnNNNNNNNNMMM.....
........nNNNNNMMM.......''',9,4)
    return f

def fox():
    f=mk(dict(a='ffffff',b='ecebff',c='bfc0ec',d='7f80bc',e='40407a',I='a83810',i='f08020',j='ffd860',p='ff9ca0',q='ffffff',Q='d0cce8',z='8078b0',r='ff6c58',R='dc3048',x='8c1c40',X='4c1028',o='ffc070',O='f08030',l='9c4420',t='8c5030',T='54281c'),{'qQ':'z','rRx':'X','oO':'l','tT':'T'})
    def tail(p0,p1,p2,p3):
        n=(p2[1]-p1[1],p1[0]-p2[0]); l=math.hypot(*n); n=(n[0]/l,n[1]/l)
        off=lambda p,k:(p[0]+n[0]*k,p[1]+n[1]*k)
        mid=lambda a,b,t:(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
        f.limb([p0,off(p1,2.6),off(mid(p1,p2,.75),4.6)],[1.6,2.6,.35],'abbc'); f.limb([p0,off(p1,-2.6),off(mid(p1,p2,.75),-4.8)],[1.6,2.6,.35],'bcdd')
        a=mid(p2,p3,.4); e=mid(p2,p3,.95)
        cells=f.limb([p0,p1,p2,a,e],[1.8,3.8,4,2.8,.4],'aabbcd')
        n2=math.dist(p2,e); ux,uy=(e[0]-p2[0])/n2,(e[1]-p2[1])/n2; tip={}
        for (x,y),c in cells.items():                     # 끝만 물들임: 경계는 털 결 따라 들쭉날쭉
            t=(x-p2[0])*ux+(y-p2[1])*uy; w=round(-(x-p2[0])*uy+(y-p2[1])*ux)
            if math.dist((x,y),e)<n2+3 and t>n2*.3+(0,2.4,.6,2.9)[w%4]: tip[(x,y)]={'a':'o','b':'o'}.get(c,'O')
        f.put(tip,False)
    tail((18,33),(9,27),(0,20),(3,8)); tail((18,34),(6,38),(-6,40),(-14,33)); tail((18,33),(6,32),(-6,29),(-10,18))
    f.limb([(21,36),(20,42)],[1.6,1.5],'qqQ'); f.grid('.qqQ..\nrrRRx.\nTTTTTT',17,42); f.limb([(28,36),(30,42)],[1.6,1.5],'qqQ'); f.grid('.qqQ..\nrrRRx.\nTTTTTT',28,42)
    # 부채 든 팔 + 넓은 소매
    f.limb([(26,24),(34,25),(41,20)],[2.4,2.6,1.4],'aabQ',band=[(.8,1.2,'ssS')])
    f.grid('qqqqqqqqQ\n.qqqqqqqQ\n..qqqqqQQ\n..qqqqqQQ\n...qqqQQQ\n...qqqQQ.\n...rrRRx.\n....rRx..',30,23)
    import math as m
    fan={}; cx,cy=42,17
    for y in range(-2,18):
        for x in range(26,60):
            d=m.hypot(x-cx,y-cy); a=m.degrees(m.atan2(cy-y,x-cx))
            if d<=14.6 and 12<=a<=158:
                k=int((a-12)//16.3); rib=abs((a-12)/16.3-round((a-12)/16.3))*16.3*m.pi/180*d<.5
                if d>13.2: c='G' if a>70 else 'g'
                elif d>6: c='x' if rib else ('r' if k%2 else 'R')
                elif rib or d<2.5: c='t'
                else: continue
                if 8.2<d<11 and 74<a<96: c='G'
                fan[(x,y)]=c
    f.put(fan)
    f.grid('sSS\nssS\nSsL',40,16)
    f.grid('''
.....qSSsQ....
...qqqrsrqqQ..
..aqqqqrqqqQQ.
.aqqqqrrqqQQQ.
.qqqqrrqqqqQQ.
..qqqqqrqqQQ..
...GGgWgEEE...
..xrrRGRrRRx..
..rrRrRErRRxx.
.rrRrrRrRrRRx.
.rRrrRrrRrRRxx
rrRrrRrrRRrRxx
rRrrRrrRrRrRRxx
rRrrRrrRrRRrRxx
rrrRrrRrRRrRRxx.
.WWWWWWWWWWWWQ..'''.replace('W','q'),15,20)
    f.limb([(18,24),(12,28),(13,34)],[2.6,3,1.4],'aabQ',band=[(.84,1.2,'ssS')])
    f.grid('..qqqqQ\n.qqqqqQ\nqqqqqQQ\nqqqqqQQ\nqqqqQQ.\n.qqqQQ.\n.rrRR..\n..RRx..',8,27)
    f.grid('''
....bb..........bb......
....bpb........bppb.....
...bbppb......bbppcb....
...bapppb.bb.bbapppcb...
...baappbbbabbbbappcb...
...bbaabbaabbbabbbccb...
..bbaaabbaabbbbabbbbcc..
..baaabbcaabbcbbabbbbcc.
.bbaabbccabbccbbbabbbcc.
.babbbccbabbcbbcbbabbbcc
bbabbccdbabbcbbccbbabbcc
babbccdcbbbccbbcsbbbbccd
babbcdSbbbcdsbcsscbcbccd
babcdSSbbcdssdcsssdccbcd
babcdSSdkkkkssssskkcdbcd
bbccdLSrSkWWIssssWIrcbcd
.bbcdLSrsSWWissssWir.bcd
.bbbcdLSsSWWjssssWjS..cd
..bbcdLSSpssssssspS...d.
...cd..LSSssmsmsS.......
....cd.LLSSssmssS.......
...........LSSSL........''',8,0)
    return f

def demon():
    f=mk(dict(a='f0d4ff',b='b880f8',c='7c40cc',d='481f88',e='241048',I='780820',i='e02848',j='ff8c90',s='fbeaf4',S='dcb0d4',L='9468a8',p='ff9cb8',m='c02c50',u='7480b4',U='444a78',X='2a2c4c',Y='12121e',
      r='ff5c60',R='cc2448',x='781438',h='fff4d8',J='e0b880',q='906848',Q='4c3428',v='c4d0ec',V='7480b0',t='8c5030',T='54281c',o='ffd8ff',O='ff60d0',l='9c20a8'),{'uUX':'Y','rRx':'Y','hJq':'Q','vW':'V','V':'Y','tT':'Y','oO':'l'})
    strips(f,[([(19,24),(12,32),(7,39),(0,44)],3.6,'rRx'),([(18,23),(9,24),(0,22),(-9,17)],3.2,'uUXX'),([(18,24),(8,28),(-2,29),(-13,28)],3.6,'uUXX'),([(18,25),(9,32),(0,35),(-10,38)],3.6,'uUXX'),([(18,26),(12,34),(6,38),(-1,42)],3,'rRRx'),
      ([(26,25),(33,32),(38,38),(45,43)],3.4,'rRx'),([(27,24),(36,28),(43,33),(51,36)],3.2,'uUXX'),([(27,25),(34,32),(39,36),(47,41)],2.8,'UXX')])
    strips(f,[([(12,12),(8,20),(5,28),(-2,32)],3,'abbcd'),([(14,14),(12,22),(11,30),(6,37)],2.8,'abbcd'),([(30,12),(34,20),(34,27),(39,31)],2.4,'bbcd')])
    LG='uUXXY'
    f.limb([(20,32),(16,37),(14,42)],[2.7,2.3,1.8],LG,band=[(.4,.5,'GgE'),(.8,.88,'rRx')]); f.grid('.uUXX..\nuUUXXY.\nUXXXYYY',10,42)
    f.limb([(26,32),(30,36),(30,42)],[2.8,2.4,1.8],LG,band=[(.4,.5,'GgE'),(.8,.88,'rRx')]); f.grid('.uUXX...\nuUUXXXY.\nUXXXXYYY',27,42)
    # 낫: 앞으로 비껴 든 자루, 날은 바깥쪽 아래로
    f.limb([(31,44),(45,-2)],[1.1,1.1],'tTT')
    f.limb([(46,0),(55,0),(62,7),(63,17)],[2.6,3.4,2.4,.35],'WWvvV'); f.limb([(47,2),(54,4),(58,10)],[1,1.4,.35],'rR'); f.limb([(43,0),(39,-3)],[1.3,.35],'vV')
    f.grid('.GGg.\nGGggE\nGrRgE\nGggEE\n.gEE.',43,-2)
    f.limb([(27,24),(34,27),(39,22)],[2.7,2.3,1.6],LG,band=[(.42,.52,'GgE'),(.84,1.2,'sSS')])
    f.grid('sSs\nssS\nSSL',38,19)
    f.grid('''
...GuSSsXG....
..uUGsSsGXXX..
.uUUXGrGXXXXY.
.uUXXrRRXXXYY.
.uUgXrRRXgXYY.
..uUXrrRXXXY..
..uUgrRRgXXY..
..GGGgWggEEE..
..uUXGrgXXXY..
.uUUXrRRXXXXY.
.uUXXrrRxXXXY.
uUUXXrRRxXXXYY
uUXXYrrRxYXXYY
GggE.rRRx.GgEE
.....rRx......
......R.......''',16,20)
    f.limb([(18,24),(11,28),(14,33)],[2.7,2.3,1.2],LG,band=[(.42,.54,'GgE'),(.82,1.2,'sSS')])
    f.grid('.uuUU...\nuuUUXX..\nuUUXXXY.\nGUXXXXYE\n.GGggEE.',14,21)
    f.grid('''
..hh................hh..
.hhJ................hhJ.
.hJ..................hJq
hhJ.......G..........hJq
hhJ....G.GWG.G......hhJq
hhJJ...GGGrgGE....hhhJq.
.hhJJbbGgggggEbbbhhJJq..
..qJJJbabbabbbbbJJJqq...
...qqbbaabbabbbabbqq....
....bbaabbaabbcbbabbcc..
...bbaaabbaabbcbbbabbcc.
...baaabbcabbccbbbabbcc.
..bbaabbccabbcbbcbbabbcc
..babbbccbabbcbbccbbabcc
..babbcdSbabcdbbcsbbbccd
.bbabcdSbbbcdsbcsscbcbcd
.babbcSSdkkkkssssskkccbd
.babcdLSsskWWIssssWIcdcd
.babcdLSssSWWissssWic.cd
bbabcddLSsSWWjssssWjc.cd
babbccdLSSpssssssspSc.cd
babbc.d.LSSsssssmS..ccd.
bbbcd...LLSSsmmmS...cd..
.bbcd......LSSSS........
..bcd...................''',7,-3)
    return f
ALL=[('knight',knight),('witch',witch),('archer',archer),('ninja',ninja),('fox',fox),('demon',demon)]
if __name__=='__main__':
    c=Image.new('RGB',(84*3+4,58*2+2),(60,60,60)); z={}
    for i,(n,g) in enumerate(ALL):
        f=g(); X=[p[0] for p in f.o]; Y=[p[1] for p in f.o]; print(n,min(X),max(X),min(Y),max(Y))
        im=f.render(84,58,ox=(83-min(X)-max(X))//2,oy=54-max(Y)); im.save(n+'_n.png'); z[n]=im; c.paste(im,(i%3*86,i//3*60))
    c.save('six_n.png'); c.resize((c.width*8,c.height*8),0).save('six.png')

    for k,(a,b) in enumerate((('knight','witch'),('ninja','fox'),('demon','archer'))):
        q=Image.new('RGB',(170,58)); q.paste(z[a],(0,0)); q.paste(z[b],(86,0)); q.resize((2040,696),0).save(f'z{k}.png')
