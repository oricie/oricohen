import json,os,sys,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as E
o=sys.argv[1]
def g(x):return u.urlopen(u.Request(x,headers={'User-Agent':'texture-fetch/1.0'}),timeout=60).read()
def m(n):
    d=f'{o}/{n}'
    if os.path.exists(f'{d}/{n}.gltf'):return n+' had'
    try:
        q=json.loads(g(f'https://api.polyhaven.com/files/{n}'))['gltf']['1k']['gltf'];os.makedirs(d,exist_ok=True)
        for p,v in q.get('include',{}).items():
            f=os.path.normpath(f'{d}/{p}');assert f.startswith(os.path.abspath(d)+'/');os.makedirs(os.path.dirname(f),exist_ok=True);open(f,'wb').write(g(v['url']))
        open(f'{d}/{n}.gltf','wb').write(g(q['url']));return n
    except Exception as e:return f'{n} FAIL {e}'
with E(10) as p:print(*p.map(m,sys.argv[2:]))
