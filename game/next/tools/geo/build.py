# The true plan of central Tokyo (Overture Maps: OpenStreetMap and others), turned back to November 1989 -> tokyo.bin
import json,math,struct,re,random,collections,sys,os
import numpy as np
from shapely import wkt,affinity
from shapely.geometry import Polygon,Point,LineString,box,MultiPolygon
from shapely.ops import unary_union,substring,transform
from shapely.strtree import STRtree
R=random.Random(1989);LA,LO=35.6642,139.7548;kx=111320*math.cos(math.radians(LA));ky=110950
X0,X1,Z0,Z1=-1780,1780,-1580,1580                      # metres, x east, z south, true north up
BB=box(X0,Z0,X1,Z1);L=lambda f:[json.loads(l) for l in open(f)]
G=lambda r:transform(lambda x,y,z=None:((np.asarray(x)-LO)*kx,-(np.asarray(y)-LA)*ky),wkt.loads(r['g']))
nm=lambda r:(r.get('names')or{}).get('primary') or ''
polys=lambda g:[g] if g.geom_type=='Polygon' else [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
# ---------- streets and rails ----------
NEW=re.compile('環二通り|新虎通り|築地虎ノ門トンネル|環状二号')                   # opened after 1989
W={'motorway':(4.6,8.6),'trunk':(6.8,11),'primary':(6.4,10),'secondary':(5.2,8),'tertiary':(4,5.4),'unclassified':(2.6,3.2),'residential':(2.2,2.7),'pedestrian':(2.5,2.5),'living_street':(2.2,2.4),'service':(1.8,2)}
roads=[];rails=[];late=[];gone=[];nodes={}
def cuts(r,k,n):
    I=[]
    for f in r.get(k) or []:
        if n in f['values']:I.append(tuple(f['between'] or (0,1)))
    return I
for r in L('segment.json'):
    g=G(r);c=r.get('class');n=nm(r)
    if g.geom_type!='LineString':continue
    if r['subtype']=='rail':
        if c in('standard_gauge','narrow_gauge','monorail'):
            T=cuts(r,'rail_flags','is_tunnel');cp=sorted({0,1,*[v for i in T for v in i]})
            if not T:rails.append((g.intersection(BB),c,n));continue
            for a,b in zip(cp,cp[1:]):                                              # a line may dive somewhere far away and still run on the viaduct here
                if b-a>1e-6 and not any(p<=(a+b)/2<=q for p,q in T) and '京葉' not in n:late.append((substring(g,a,b,normalized=True).intersection(BB),c,n))
        continue
    if r['subtype']!='road' or c not in W:continue
    if c=='service' and (g.length<35 or r.get('subclass') in('parking_aisle','driveway')):continue
    if NEW.search(n):gone.append(g.buffer(13));continue
    ow=any((a.get('when')or{}).get('heading')=='backward' and a.get('access_type')=='denied' for a in r.get('access_restrictions') or [])
    T=cuts(r,'road_flags','is_tunnel');B=cuts(r,'road_flags','is_bridge');cp=sorted({0,1,*[v for i in T+B for v in i]})
    for a,b in zip(cp,cp[1:]):
        if b-a<1e-6:continue
        m=(a+b)/2;inn=lambda I:any(p<=m<=q for p,q in I)
        if inn(T):continue
        s=substring(g,a,b,normalized=True).simplify(.35)
        if s.geom_type!='LineString' or not s.intersects(BB):continue
        roads.append(dict(g=s,c=c,n=n,w=W[c][0 if ow else 1],br=inn(B),ow=ow))
rails,late=[[(p,c,n) for g,c,n in l for p in ([g] if g.geom_type=='LineString' else getattr(g,'geoms',[])) if p.geom_type=='LineString' and p.length>20] for l in(rails,late)]
gone=unary_union(gone)
# ---------- water, parks ----------
wat=[];park=[]
for r in L('water.json'):
    for p in polys(G(r).intersection(BB)):
        if p.area>60:wat.append(p.simplify(1.))
wat=[p.simplify(1.) for p in polys(unary_union(wat)) if p.area>120]
PK={'park':0,'garden':0,'cemetery':1,'pitch':2,'recreation_ground':2,'grass':0,'playground':0,'religious':3,'school':2}
for r in L('land_use.json'):
    if r['class'] in PK:
        for p in polys(G(r).intersection(BB)):
            if p.area>150:park.append((p.simplify(.8),PK[r['class']],nm(r)))
# ---------- buildings ----------
rg=[r['g'] for r in roads];rt=STRtree(rg);HI={'motorway':0,'trunk':4,'primary':4,'secondary':4,'tertiary':3,'unclassified':2,'residential':2,'pedestrian':2,'living_street':2,'service':1}
def near(p,d):return [(rg[i].distance(p),i) for i in rt.query(p.buffer(d)) if rg[i].distance(p)<d]
def street(p):
    q=sorted((d-roads[i]['w'],-HI[roads[i]['c']],i) for d,i in near(p,34) if roads[i]['c']!='motorway');k=[(HI[roads[i]['c']]) for d,_,i in q if d<13];return max(k) if k else 0
def lots(P,a=13,b=17,ang=None):
    if P.is_empty:return []
    m=P.minimum_rotated_rectangle
    if m.geom_type!='Polygon':return []
    c=list(m.exterior.coords);e=max(zip(c,c[1:]),key=lambda e:math.dist(*e));an=math.degrees(math.atan2(e[1][1]-e[0][1],e[1][0]-e[0][0])) if ang is None else ang
    o=P.centroid;q=affinity.rotate(P,-an,origin=o);x0,y0,x1,y1=q.bounds;out=[];y=y0
    while y<y1-6:
        h=min(b*R.uniform(.8,1.2),y1-y);x=x0
        while x<x1-5:
            w=min(a*R.uniform(.55,1.5),x1-x);k=box(x+.25,y+.25,x+w-.25,y+h-.25).intersection(q)
            for u in polys(k):
                if u.area>.72*w*h and u.area>40:out.append(affinity.rotate(u,an,origin=o))
            x+=w
        y+=h+(4.5 if round((y-y0)/b)%2 else .3)
    return out
def ginza(p):return (p.x-930)*.70-(p.y+800)*.0+0>-900 and abs((p.x-1010)*.74+(p.y+640)*.67)<360 and abs((p.x-1010)*-.67+(p.y+640)*.74)<640
DROP=re.compile('ゆりかもめ|汐留|地下鉄|出入口|出口|公衆トイレ|虎ノ門ヒルズ|麻布台ヒルズ|HARUMI|グラントウキョウ')
KEEP={'霞が関ビルディング':147,'浜松町ビルディング':0,'静岡新聞静岡放送ビル':57,'和光':30}     # 0: let it be judged as new (rebuilt)
raw=[]
SHIO=Polygon([(345,-210),(560,-235),(700,-110),(655,30),(560,150),(470,330),(452,560),(395,540),(372,250),(338,40)])   # Shiodome: the closed freight yard in 1989
TSUK=Polygon([(790,60),(1015,170),(1290,420),(1500,330),(1290,95),(1140,-30),(985,-190),(870,-140)])                    # Tsukiji market
for r in L('building.json'):
    n=nm(r)
    for p in polys(G(r)):
        if not p.is_valid:p=p.buffer(0)
        for p in polys(p):
            if p.area<22 or not BB.contains(p.centroid) or (r.get('class')=='roof' and p.area<400) or (n and DROP.search(n) and p.area<2500 and 'ヒルズ' not in n):continue
            raw.append([p,r.get('height') or 0,r.get('num_floors') or 0,r.get('class') or '',n])
t=STRtree([a[0] for a in raw]);dead=set()                                                              # parts drawn on top of a whole
for i,a in enumerate(raw):
    for j in t.query(a[0]):
        if j!=i and j not in dead and raw[j][0].area<=a[0].area and i not in dead and raw[j][0].intersection(a[0]).area>.6*raw[j][0].area:
            dead.add(j);a[1]=max(a[1],raw[j][1]) if a[1] else raw[j][1]
raw=[a for i,a in enumerate(raw) if i not in dead];B=[];redo=[];TW=Point(-846,622)
for p,h,f,c,n in raw:
    q=p.centroid
    if q.distance(TW)<70 or SHIO.contains(q) or TSUK.contains(q) or gone.contains(q):continue
    if n in KEEP and KEEP[n]:h=KEEP[n]
    H=h or f*3.7
    if H>112 and n not in('霞が関ビルディング',) or (p.area>5200 and H>70) or (n and 'ヒルズ' in n and p.area>900):redo.append(p);continue
    B.append([p,H,c,n,0])
site=unary_union(redo).buffer(6);extra=[]
for P in polys(site)+polys(gone):extra+=lots(P)
rb=unary_union([r['g'].buffer(r['w']+1.6) for r in roads if r['c']!='motorway']+[g.buffer(9) for g,c,n in rails]);wu=unary_union(wat);old=STRtree([b[0] for b in B])
for p in extra:
    p=p.difference(rb) if p.intersects(rb) else p
    for p in polys(p):
        if p.area>40 and not p.intersects(wu) and all(B[j][0].intersection(p).area<2 for j in old.query(p)):B.append([p,0,'','',1])
# the empty plots of 2026 were full of people in 1989
pu=unary_union([p for p,k,n in park]+wat);bu=unary_union([b[0].buffer(2.2) for b in B]);free=BB.buffer(-25).difference(unary_union([bu,rb,pu.buffer(3),SHIO,TSUK,TW.buffer(75)])).buffer(-7).buffer(6);nv=0
for P in polys(free):
    if 420<P.area<26000:
        for p in lots(P,14,16):B.append([p,0,'','',1]);nv+=1
# landmarks and special grounds. kinds: see geo.js
LM=[('TOWER',-846,622,333,0),('WTC',166,935,152,0),('KASUMIGASEKI',-693,-782,147,0),('DIET',-899,-1297,65,0),('ZOZOJI',-640,772,25,0),('KABUKIZA',1197,-605,26,0),('WAKO',925,-826,30,0),('HONGANJI',1312,-255,34,0),('SHIMBASHI_STN',330,-240,14,0),('MARION',718,-1041,48,0),('NAKAGIN',690,-190,54,0),('SONY',760,-880,40,0),('ARK_MORI',-1318,-245,153,0),('MARKET',1130,-150,12,0)]
def add(x,z,w,d,h,a,k,n):B.append([affinity.rotate(box(x-w/2,z-d/2,x+w/2,z+d/2),a),h,k,n,2])
def clear(P):
    global B;B=[b for b in B if b[0].intersection(P).area<.25*b[0].area]
for P in(Point(166,935).buffer(36),Point(-1318,-245).buffer(46),Point(690,-190).buffer(17)):clear(P)
add(166,935,46,48,152,-8,'office','WTC');add(-1318,-245,62,48,153,28,'office','ARK_MORI');add(684,-190,13,14,54,30,'landmark','NAKAGIN');add(698,-196,13,14,47,30,'landmark','NAKAGIN')
# edges and heights
S1=STRtree([b[0] for b in B]);out=[];cnt=collections.Counter()
for i,(p,h,c,n,syn) in enumerate(B):
    p=p.simplify(.55)
    if p.geom_type!='Polygon' or p.area<20:continue
    P=list(p.exterior.coords)[:-1]
    if Polygon(P).exterior.is_ccw:P=P[::-1]
    if len(P)>40:P=list(Polygon(P).simplify(1.6).exterior.coords)[:-1]
    if len(P)<3 or len(P)>60:continue
    a=p.area;q=p.centroid;E=[];best=0;nb=[B[j][0] for j in S1.query(p.buffer(3)) if j!=i]
    for u,v in zip(P,P[1:]+P[:1]):
        l=math.dist(u,v)
        if l<.4:E.append(1);continue
        nx,ny=(v[1]-u[1])/l,-(v[0]-u[0])/l;m=((u[0]+v[0])/2,(u[1]+v[1])/2);t1=Point(m[0]+nx*1.4,m[1]+ny*1.4)
        if p.contains(t1):nx,ny=-nx,-ny;t1=Point(m[0]+nx*1.4,m[1]+ny*1.4)
        if any(o.distance(t1)<.35 for o in nb):E.append(0);continue
        ray=LineString([(m[0]+nx*.3,m[1]+ny*.3),(m[0]+nx*20,m[1]+ny*20)]);hit=min([ray.distance(Point(ray.coords[0]))]+[1e9]) if 0 else None
        d=1e9;k=0
        for j in rt.query(ray):
            x=rg[j].intersection(ray)
            if not x.is_empty and roads[j]['c']!='motorway':
                dd=Point(m).distance(x)
                if dd<d:d=dd;k=HI[roads[j]['c']]
                if dd<13+0*k:k=max(k,HI[roads[j]['c']])
        if k:
            sg=LineString([m,(m[0]+nx*d,m[1]+ny*d)])
            if any(o.intersects(sg) for o in nb):k=0
        E.append(max(1,k));best=max(best,k)
    gz=ginza(q);rel=c in('temple','shrine','religious') or bool(re.search('寺|院$|神社|本堂|稲荷',n or ''))
    if not h:                                                                   # judged from plot, street and district; 31 m was the law until 1963 and still the skyline
        if rel:h=7+min(9,a/90)
        elif c in('house','detached'):h=R.choice([6.4,6.8,9])
        elif best==4:h=min(31,R.choice([21,24,26,28,31,31,31])) if a>90 else R.choice([14,18,22])
        elif best==3:h=R.choice([14,18,21,25,28]) if a>110 else R.choice([7,10,14])
        else:h=(R.choice([6.4,7,9.6,10]) if a<95 else R.choice([9.6,13,16,20]) if a<320 else R.choice([13,17,24,28,31])) 
        if gz and not rel:h=max(h,R.choice([17,21,25,29,31]) if a>60 else R.choice([10,14,18]))
        if a>1500 and not rel:h=R.choice([24,31,31,38,44])
        h*=R.uniform(.95,1.05) if h!=31 else 1
    west=q.x<-1100 and q.y>-250
    k=8 if c=='landmark' else 5 if rel else 4 if h<8 and a<150 else 6 if c in('roof','train_station','industrial','warehouse','transportation','service') or (n and re.search('駅$|市場|倉庫',n)) else 7 if n and re.search('ホテル',n) else 9 if n and re.search('三越|松屋|松坂|阪急|西武|和光|マリオン',n) else 3 if c in('apartments','residential','dormitory') or (n and re.search('マンション|ハイツ|コーポ|レジデンス|パレス|ハウス',n)) or (west and R.random()<.45) else 0 if a<260 and best>=2 and h>12 else 2 if a>420 and R.random()<.45 else 1
    cnt[k]+=1;out.append((P,E,round(h,1),k,1 if gz else 0,n))
# towers that came after 1989, given back the height of what stood there (matched by place, so nothing else moves)
LATER=[(695,-883,31),(836,-594,31),(813,-1118,38),(762,-1106,34),(-108,-743,31),(-1534,27,33),(-1503,-151,31),(-447,27,28),(-1383,436,24),(-1376,-667,31),(-677,-445,31),(1423,963,24),(-553,1532,24),(-1406,-773,31),(170,808,31),(-2,294,28),(-1311,-117,31),(184,629,31),(-1010,-132,31),(978,-1349,31),(624,-974,31),(497,-1236,31),(1702,636,24),(1327,-450,31),(1160,-218,28),(291,215,28)]
for x,z,h in LATER:
    i=min(range(len(out)),key=lambda i:math.dist((sum(p[0] for p in out[i][0])/len(out[i][0]),sum(p[1] for p in out[i][0])/len(out[i][0])),(x,z)));o=out[i];assert o[2]>50,(x,z,o[2]);out[i]=o[:2]+(h,)+o[3:]
# ---------- write ----------
rails+=late                                                                     # added last: the plots above were laid out without them and must keep their numbers
LINE={'東海道新幹線':1,'東海道本線':2,'Yamanote-Linie':3,'Keihin-Tōhoku-Linie':4,'東京モノレール':5}   # geo.rails[i].n: which line runs there, 0 connecting track
Q=lambda v:max(-32767,min(32767,round(v*10)));hd=dict(v=1,box=[X0,Z0,X1,Z1],landmarks=LM,names={},yard=[[round(x),round(z)] for x,z in SHIO.exterior.coords[:-1]],market=[[round(x),round(z)] for x,z in TSUK.exterior.coords[:-1]])
pts=[];eb=bytearray();ob=bytearray()
for i,(P,E,h,k,gz,n) in enumerate(out):
    ob+=struct.pack('<BBH',len(P),k|(gz<<7),round(h*10));pts+=[Q(v) for p in P for v in p];eb+=bytes(E)
    if n and k in(5,6,7,8,9):hd['names'][i]=n
CL=list(W);RC=['standard_gauge','narrow_gauge','monorail'];nl=sorted({r['n'] for r in roads});hd.update(classes=CL,streets=nl,nb=len(out));rb_=bytearray()
def line(g,*m):
    global rb_;c=list(g.coords);rb_+=struct.pack('<HHBBH',len(c),0,*m);[pts.extend((Q(x),Q(y))) for x,y in c]
RL=[(r['g'],CL.index(r['c'])|(16 if r['br'] else 0)|(32 if r['ow'] else 0),round(r['w']*10),nl.index(r['n'])) for r in roads]
for g,a,b,c in RL:line(g,a,b,c)
hd['nr']=len(RL);hd['nt']=len(rails)
for g,c,n in rails:line(g,RC.index(c),17,LINE.get(n,0))
A=[(p,10,'') for p in wat]+[(p,k,n) for p,k,n in park];hd['na']=len(A)
for p,k,n in A:line(LineString(p.exterior.coords),k,0,0)
js=json.dumps(hd,ensure_ascii=False,separators=(',',':')).encode();js+=b' '*(-len(js)%4);pb=struct.pack(f'<{len(pts)}h',*pts);bl=[bytes(ob),bytes(rb_),pb,bytes(eb)]
f=struct.pack('<4sI4I',b'TKY1',len(js),*[len(b) for b in bl])+js+b''.join(bl);open('tokyo.bin','wb').write(f)
import gzip;print('bytes',len(f),'gz',len(gzip.compress(f)),'buildings',len(out),'kinds',dict(cnt),'refilled',nv,'extra',len(extra),'roads',len(RL),'rails',len(rails),'areas',len(A),'verts',sum(len(o[0]) for o in out))
print('edges',collections.Counter(e for o in out for e in o[1]),'tall',sorted([(round(o[2]),o[5]) for o in out],reverse=True)[:25])
from PIL import Image,ImageDraw
s=.5;im=Image.new('RGB',(1800,1600),(44,44,52));d=ImageDraw.Draw(im);T=lambda x,z:(900+x*s,800+z*s)
for p,k,n in A:d.polygon([T(*c) for c in p.exterior.coords],fill=(20,46,84) if k==10 else (24,62,36))
for r in roads:d.line([T(*c) for c in r['g'].coords],fill=(255,130,50) if r['c']=='motorway' else (120,120,128),width=max(1,round(r['w']*2*s)))
for P,E,h,k,gz,n in out:
    v=min(1,h/60);d.polygon([T(*c) for c in P],fill=[(int(90+150*v),int(80+130*v),int(120)),(int(90+150*v),int(90+130*v),100),(80,int(110+120*v),130),(130,100,110),(90,80,74),(200,60,60),(90,120,90),(200,170,80),(255,0,255),(255,120,190)][k])
for g,c,n in rails:d.line([T(*c) for c in g.coords],fill=(90,200,255),width=2)
for n,x,z,h,_ in LM:d.text(T(x,z),n,fill='white')
im.save('map89.png')
