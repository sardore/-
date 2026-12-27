# 한 몸으로 그리는 틀: 안쪽 경계 = 재질의 어두운 색, 검은 테 = 전체 실루엣 바깥 1칸만
import math
from PIL import Image
H=lambda s:tuple(int(s[i:i+2],16) for i in (0,2,4))
G=lambda t:t.strip('\n').split('\n')
class Fig:
    def __init__(s,pal,line): s.o={}; s.P={a:H(v) for a,v in pal.items()}; s.ln={c:l for g,l in line.items() for c in g}
    def put(s,cells,edge=True):
        """cells: {(x,y):글자}. 이미 그려진 것 위에 얹힐 때만 재질색 경계선을 만든다"""
        if edge:
            for (x,y),c in cells.items():
                for q in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                    if q not in cells and q in s.o and s.ln.get(c): s.o[q]=s.ln[c]
        s.o.update(cells)
    def grid(s,g,x,y,edge=True,skew=0):
        r=G(g); s.put({(x+i+round((len(r)-1-j)*skew),y+j):c for j,q in enumerate(r) for i,c in enumerate(q) if c!='.'},edge)
    def limb(s,pts,ws,ramp,edge=True,bias=0,band=None):
        """관절을 지나는 하나의 덩어리. ws=관절별 반지름, ramp=밝은→어두운 글자"""
        cells={}; X=[p[0] for p in pts]; Y=[p[1] for p in pts]; R=int(max(ws))+2
        L=[math.dist(a,b) for a,b in zip(pts,pts[1:])]; T=sum(L)
        for y in range(int(min(Y))-R,int(max(Y))+R+1):
            for x in range(int(min(X))-R,int(max(X))+R+1):
                best=None; acc=0
                for (a,b,wa,wb,l) in zip(pts,pts[1:],ws,ws[1:],L):
                    dx,dy=b[0]-a[0],b[1]-a[1]; t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(l*l or 1))); px,py=a[0]+dx*t,a[1]+dy*t; w=wa+(wb-wa)*t; d=math.hypot(x-px,y-py)
                    if d<=w and (best is None or d-w<best[0]): best=(d-w,(x-px)/max(w,.8),(y-py)/max(w,.8),(acc+l*t)/T)
                    acc+=l
                if best:
                    v=.5*best[1]+.86*best[2]+bias; n=len(ramp); i=min(n-1,max(0,int((v+1)/2*n))); cells[(x,y)]=ramp[i]
                    if band:
                        for lo,hi,rp in band:
                            if lo<=best[3]<hi: cells[(x,y)]=rp[min(len(rp)-1,int((v+1)/2*len(rp)))]
        s.put(cells,edge); return cells
    def line(s,a,b,c):
        n=max(abs(b[0]-a[0]),abs(b[1]-a[1]))
        s.put({(round(a[0]+(b[0]-a[0])*i/n),round(a[1]+(b[1]-a[1])*i/n)):c for i in range(n+1)},False)
    def render(s,W=60,HH=48,bg='c8dcc4',halo=True,ox=1,oy=1):
        q={p:s.P[c] for p,c in s.o.items()}; k=s.P['k']
        for x,y in list(q):
            for e in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)): q.setdefault(e,k)
        if halo:
            for _ in range(2):
                for x,y in list(q):
                    for e in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)): q.setdefault(e,(255,255,255))
        im=Image.new('RGB',(W,HH),H(bg))
        for (x,y),c in q.items():
            if 0<=x+ox<W and 0<=y+oy<HH: im.putpixel((x+ox,y+oy),c)
        return im
