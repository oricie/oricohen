# overture bbox extract with plain HTTPS range reads: pq.py theme type
import requests,io,re,sys,json,time
from concurrent.futures import ThreadPoolExecutor as X
import pyarrow.parquet as pq,pyarrow as pa,shapely.wkb as wkb
W,So,E,N=139.735,35.650,139.775,35.6785;B='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/';R='2026-11-18.0';th,ty=sys.argv[1:3];t0=time.time()
import threading;L=threading.local()
def ses():
    if not hasattr(L,'s'):L.s=requests.Session()
    return L.s
def rng(k,a,b):
    for i in range(5):
        try:
            r=ses().get(B+k,headers={'Range':f'bytes={a}-{b}'},timeout=40);r.raise_for_status();return r.content
        except Exception as e:
            if i==4:raise
            time.sleep(1+i)
keys=[];tok=''
import urllib.parse as U
while 1:
    x=requests.get(B,params={'list-type':2,'prefix':f'release/{R}/theme={th}/type={ty}/',**({'continuation-token':tok} if tok else {})},timeout=40).text
    keys+=[(k,int(s)) for k,s in re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)</Size>',x) if k.endswith('.parquet')];m=re.search(r'<NextContinuationToken>(.*?)<',x)
    if not m:break
    tok=m[1]
print(len(keys),'files',flush=True)
class F(io.RawIOBase):
    def __init__(s,k,n,tail):s.k,s.n,s.p,s.t=k,n,0,tail
    def readable(s):return True
    def seekable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def read(s,c=-1):
        c=s.n-s.p if c<0 else c;a,b=s.p,min(s.n,s.p+c);s.p=b;T=s.n-len(s.t)
        if a>=b:return b''
        return s.t[a-T:b-T] if a>=T else rng(s.k,a,b-1)
    def readinto(s,b):d=s.read(len(b));b[:len(d)]=d;return len(d)
def foot(kn):
    k,n=kn;t=rng(k,max(0,n-65536),n-1);l=int.from_bytes(t[-8:-4],'little')+8
    if l>len(t):t=rng(k,n-l,n-1)
    f=F(k,n,t);m=pq.read_metadata(f);ix={m.schema.column(i).path:i for i in range(m.num_columns)};h=[]
    for g in range(m.num_row_groups):
        r=m.row_group(g);s={a:r.column(ix['bbox.'+a]).statistics for a in('xmin','xmax','ymin','ymax')}
        if s['xmin'].min<E and s['xmax'].max>W and s['ymin'].min<N and s['ymax'].max>So:h.append(g)
    return (k,n,t,h) if h else None
with X(32) as x:hit=[h for h in x.map(foot,keys) if h]
print('hits',[(h[0][-20:],h[3]) for h in hit],round(time.time()-t0),'s',flush=True)
def grp(a):
    k,n,t,g=a;f=pq.ParquetFile(F(k,n,t),pre_buffer=False);c=[c for c in f.schema_arrow.names if c not in('sources','theme','type')]
    T=f.read_row_group(g,columns=c);b=T['bbox'].combine_chunks();import pyarrow.compute as C
    q=C.and_(C.and_(C.less(b.field('xmin'),E),C.greater(b.field('xmax'),W)),C.and_(C.less(b.field('ymin'),N),C.greater(b.field('ymax'),So)));return T.filter(q).to_pylist()
jobs=[(k,n,t,g) for k,n,t,h in hit for g in h];out=[]
with X(8) as x:
    for r in x.map(grp,jobs):out+=r
with open(ty+'.json','w') as f:
    for r in out:r['g']=wkb.loads(r.pop('geometry')).wkt;f.write(json.dumps(r,default=str,ensure_ascii=False)+'\n')
print(ty,len(out),round(time.time()-t0),'s')
