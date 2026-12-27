from fig import *
def archer():
    f=Fig(dict(k='0c0a12',a='eafff2',b='a8ecc8',c='62bc98',d='2f7c74',e='184c50',
      s='ffe6cc',S='f2b48c',L='b86c50',p='ff9c8c',m='d03c40',W='ffffff',I='8c4010',i='e08420',j='ffc850',
      u='b4e058',U='68ac3c',X='347440',Y='1c4838',q='fff6e0',Q='d8c09c',z='9c8068',
      n='d89054',t='a8643c',T='6c3c28',M='40201c',G='ffe48c',g='f0b03c',E='a4681c',
      r='f05048',R='b02c40',x='6c1c38',y='b8c4d4',v='76849c'),
      {'abcd':'e','sSLp':'L','uUX':'Y','qQ':'z','ntT':'M','Gg':'E','E':'M','rR':'x','yW':'v'})
    # 망토: 어깨에서 뒤로 날리는 네 갈래, 안감은 어둡게
    f.limb([(18,25),(12,31),(8,37),(2,40)],[3.4,4,2.6,.4],'Rxx')
    f.limb([(18,24),(9,29),(1,30),(-6,34)],[3,4,2.8,.4],'rrRx')
    f.limb([(18,25),(10,31),(3,34),(-3,39)],[3,4,2.8,.4],'rrRx')
    f.limb([(18,26),(13,32),(9,36),(5,42)],[2.6,3.4,2.4,.4],'rRRx')
    # 뒷다리 → 앞다리 (엉덩이-무릎-발목이 한 덩어리)
    f.limb([(20,31),(17,37),(11,42)],[2.9,2.4,1.9],'sSSL',band=[(.42,.56,'GgE'),(.56,1.1,'ntTT')])
    f.grid('nttT...\nnnttTT.\nntttTTT\nTTTMMMM',8,41)
    f.limb([(25,31),(31,35),(32,42)],[3,2.5,2],'ssSL',band=[(.46,.58,'GgE'),(.58,1.1,'ntTT')])
    f.grid('nttT...\nnnttTT.\nnntttTT\nTTTMMMM',30,41)
    # 활시위 쪽 팔(뒤로 뺀 팔꿈치): 위팔
    f.limb([(18,25),(8,24)],[2.2,2],'uUUX')
    # 몸통: 허리에서 살짝 뒤로 젖힘
    f.grid('''
...qqSsSqQ....
..uUqsSqQUX...
.uuUUqqQUUXX..
.uUUtUQUUUXX..
.uUUUtUUUXXX..
..uUUUtUXXX...
..uUUUUtXXY...
..tntGGgtTT...
.uuUnGgTUXXX..
.uUUuUUXUUXXY.
uuUXuUUXuUXXXY
uUUXuUXXuUUXYY
.UX.uUX.XUUXY.
....UX...UX...''',15,20)
    # 활 (한 몸으로 휜 활대, 손잡이에 금장)
    f.limb([(37,5),(41,9),(43,15),(42,22)],[.5,1.1,1.3,1.4],'ntT',band=[(0,.1,'G'),(.42,.5,'g')])
    f.limb([(42,22),(43,29),(41,35),(37,39)],[1.4,1.3,1.1,.5],'ntT',band=[(.9,1.1,'G'),(.5,.58,'g')])
    f.line((37,5),(21,22),'y'); f.line((37,39),(21,22),'y')
    # 앞팔: 어깨-팔꿈치-손이 하나로
    f.limb([(25,24),(32,23),(41,22)],[2.3,1.9,1.5],'uUUX',band=[(.38,.5,'qqQ'),(.5,.82,'ntTT'),(.82,1.2,'ssS')])
    # 머리: 뒷머리 가닥(말총머리) 먼저
    for p,w in (([(8,8),(1,8),(-5,13),(-7,20)],[2.6,3,2,.3]),([(8,9),(3,13),(0,19),(-4,25)],[2.6,3,2,.3]),([(9,10),(6,16),(6,21),(3,26)],[2,2.4,1.6,.3])): f.limb(p,w,'abbcd')
    f.grid('rGR\nxRx',7,8)
    f.grid('''
........bb..bb........
......bbabbbabb.b.....
....bbbabbbbbabbbb....
...bbaabbbabbbabbbc...
..bbaabbbaabbbbabbbc..
.bbaabbcbaabbcbbabbcc.
.babbbccbabbcbbcbabbcc
bbabbcdbbabbcbbccbbbcc
bbbbcdcbbabccbbcsbbacd
.bbccdSbbbcdsbcsscbbcd
.bbcdSSbbcdssdcsssdbcd
..bcdSSdckkkkssssskkcd
..bcdLSskkWWIssssWIkd.
...cdLSssSWWissssWik..
...cddLSsSWWjssssWjk..
....cdLSSpsssssssps...
.....d.LSSsssssmmS....
.......LLSSsssssS.....
..........LSSSS.......''',8,1)
    f.grid('S.....\nsSS...\n.ssSS.\n..sSpS\n...SL.',8,10)
    # 화살과 당긴 손: 뺨 옆
    f.limb([(8,23),(17,22)],[2,1.6],'uUXX',band=[(.4,.58,'qQz'),(.58,1.2,'ntT')])
    f.put({(x,22):'y' for x in range(21,49)},False); f.put({(x,21):'W' for x in range(23,40)},False)
    f.grid('.Ww....\n.vyWw..\nyyWWWWw\n.vyyy..\n.vv....'.replace('w','W'),47,20)
    f.grid('.nt..\nnttsS\nttTsS\n.TTS.',16,20)
    f.grid('sSS\nssS\nSSL',40,21)
    return f
