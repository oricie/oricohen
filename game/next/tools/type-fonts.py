# python3 tools/type-fonts.py  ->  src/type-fonts.js: the letters of everything on the screen (src/type.js), subsets from Google Fonts, both OFL.
# Barlow Semi Condensed for all words; Noto Sans JP only for the Japanese characters found in the sources, so a new character needs one more run.
import base64,glob,os,re,urllib.parse,urllib.request
D=os.path.dirname(os.path.abspath(__file__))+'/../';UA={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126 Safari/537.36'}
def get(fam,text):
    u='https://fonts.googleapis.com/css2?family=%s&text=%s'%(fam,urllib.parse.quote(text))
    c=urllib.request.urlopen(urllib.request.Request(u,headers=UA)).read().decode();f=re.search(r'url\((https[^)]+)\)',c)[1]
    b=urllib.request.urlopen(urllib.request.Request(f,headers=UA)).read();print(fam,len(b));return base64.b64encode(b).decode()
LA=''.join(chr(i) for i in range(32,127))+'·©°×–…‘’“”éōŌ∞→←↑↓✓'
S=''.join(open(D+'src/'+n+'.js',encoding='utf8').read() for n in 'map radar mini arms game places type result story hud mission'.split())+open(D+'../world/walk/story.js',encoding='utf8').read()
JP=''.join(sorted(set(re.findall(r'[\u3000-\u30ff\u4e00-\u9fff]',S))));print(len(JP),JP)
R=[['Barlow Semi Condensed',str(w),get('Barlow+Semi+Condensed:wght@%d'%w,LA)] for w in(500,600,700)]+[['Night Mincho','800',get('Shippori+Mincho+B1:wght@800',''.join(chr(i) for i in range(32,127))+'’…·–敵友戻車龍塔米屋灯')]]+[['Noto Sans JP','500 900',get('Noto+Sans+JP:wght@700',JP)]]
open(D+'src/type-fonts.js','w').write('// made by tools/type-fonts.py: [family, weight, woff2]\nexport const FONTS=[\n'+',\n'.join('["%s","%s","%s"]'%tuple(r) for r in R)+'];\n')
