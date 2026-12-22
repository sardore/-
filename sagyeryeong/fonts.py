import re,subprocess,base64,glob
t=open('src/index.html').read()+''.join(open(f).read() for f in glob.glob('src/*.js'));t=re.sub(r'//.*','',t);ch=''.join(sorted(set(re.findall(r'[가-힣]',t))))+''.join(chr(i) for i in range(32,127))+'·'
o=''
for fam,p,c in [('GB','gowun-batang/files/gowun-batang',ch),('DK','east-sea-dokdo/files/east-sea-dokdo','사계령봄여름가을겨울고개를넘었다 .,'+''.join(re.findall(r"PILLAR=(.*)",open('src/story.js').read())))]:
  for sub,rng in [('korean','U+AC00-D7A3'),('latin','U+20-FF')]:
    subprocess.run(['pyftsubset',f'node_modules/@fontsource/{p}-{sub}-400-normal.woff2','--text='+c,'--flavor=woff2','--output-file=/tmp/_f.woff2'],check=True);b=open('/tmp/_f.woff2','rb').read();print(fam,sub,len(b));o+=f'@font-face{{font-family:{fam};src:url(data:font/woff2;base64,{base64.b64encode(b).decode()}) format("woff2");unicode-range:{rng}}}\n'
open('src/fonts.css','w').write(o)
