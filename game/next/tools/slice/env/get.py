# get.py tex|mdl <dir> names...   Poly Haven CC0 downloads
import sys,json,os,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as P
def g(url,f):
    if os.path.exists(f):return
    os.makedirs(os.path.dirname(f),exist_ok=True)
    r=u.Request(url,headers={'User-Agent':'curl/8'});open(f,'wb').write(u.urlopen(r,timeout=90).read())
def files(n):return json.load(u.urlopen(u.Request('https://api.polyhaven.com/files/'+n,headers={'User-Agent':'curl/8'}),timeout=60))
def one(n):
    try:
        F=files(n);d=sys.argv[2]
        if sys.argv[1]=='tex':
            for k,o in(('Diffuse','c'),('nor_gl','n'),('Rough','r')):
                if k in F:g(F[k]['1k']['jpg']['url'],f'{d}/{n}_{o}.jpg')
        elif sys.argv[1]=='mdl':
            q=F['blend']['1k']['blend'];g(q['url'],f'{d}/{n}/{n}.blend')
            for p,i in q.get('include',{}).items():g(i['url'],f'{d}/{n}/{p}')
        else:g(F['tonemapped']['url'],f'{d}/{n}.jpg')
        return n+' ok'
    except Exception as e:return n+' '+repr(e)[:90]
print('\n'.join(x for x in P(8).map(one,sys.argv[3:]) if not x.endswith('ok')))
