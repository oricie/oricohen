import urllib.parse,urllib.request,re,sys
UA={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126 Safari/537.36'}
def get(fam,text,out):
    u='https://fonts.googleapis.com/css2?family=%s&text=%s'%(fam,urllib.parse.quote(text))
    c=urllib.request.urlopen(urllib.request.Request(u,headers=UA)).read().decode();f=re.search(r'url\((https[^)]+)\)',c)[1]
    b=urllib.request.urlopen(urllib.request.Request(f,headers=UA)).read();open(out,'wb').write(b);print(out,len(b))
JP='東京の一夜平成元年十一月二十四日金曜出撃座間二三四五六黒龍準備中再'
get('Shippori+Mincho+B1:wght@800',JP+'ONE NIGHT IN TOKYO ABCDEFGHIJKLMNOPQRSTUVWXYZ','t.woff2')
get('Archivo+Narrow:wght@400..700',''.join(chr(i) for i in range(32,127))+'·©’→▲▼◀▶','a.woff2')
