# 게임에 나오는 글자만 추린 주아체(OFL)
import re,subprocess,base64,glob
t=open('src/index.html').read()+''.join(open(f).read() for f in glob.glob('src/*.js'));ch=''.join(sorted(set(re.findall(r'[가-힣]',t))))+''.join(chr(i) for i in range(32,127))+'·…';o=''
css=open('node_modules/@fontsource/jua/400.css').read();open('/tmp/_all.txt','w').write(ch);seen=set()
for b in re.findall(r'@font-face \{(.*?)\}',css,re.S):
  f=re.search(r'files/(\S+?\.woff2)',b).group(1);r=re.search(r'unicode-range: (.*?);',b,re.S).group(1);cs=[]
  for u in r.split(','):
    p=u.strip()[2:].split('-');cs+=[c for c in ch if int(p[0],16)<=ord(c)<=int(p[-1],16)]
  cs=[c for c in cs if c not in seen]
  if not cs: continue
  seen|=set(cs);subprocess.run(['pyftsubset','node_modules/@fontsource/jua/files/'+f,'--text='+''.join(cs),'--flavor=woff2','--output-file=/tmp/_f.woff2'],check=True);d=base64.b64encode(open('/tmp/_f.woff2','rb').read()).decode();o+='@font-face{font-family:Jua;src:url(data:font/woff2;base64,'+d+') format("woff2");unicode-range:'+','.join('U+%X'%ord(c) for c in cs)+'}\n'
open('src/font.css','w').write(o);print(len(o)//1024,'KB',len(ch),'글자 중',len(seen))
