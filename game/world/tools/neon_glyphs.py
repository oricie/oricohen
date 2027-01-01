# The bent glass of the neon signs: python neon_glyphs.py <folder with MPLUSRounded1c-Black/Thin as Black.ttf, Thin.ttf (OFL)> <out js> [sheet.png]
# Big words: one tube runs round each heavy stroke group, as in ref H. Small words: a single tube down the middle of the stroke.
import sys,json,math,numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon,LineString
from shapely.ops import unary_union
from skimage.morphology import skeletonize
from skimage.draw import polygon as fillp
F,out=sys.argv[1:3]
BIG=['喫茶','酒場','麻雀','焼鳥','珈琲','ホテル','サウナ','スナック','質','BAR','寿司','クラブ']
SMALL=['さくら','二階','地下','赤い鳥','あずま','みどり','深夜営業','三階','入口','夜想曲']
fonts={k:TTFont(f'{F}/{k}.ttf') for k in('Black','Thin')}
def rings(ch,w):
    f=fonts[w];gs=f.getGlyphSet();n=f.getBestCmap()[ord(ch)];p=DecomposingRecordingPen(gs);gs[n].draw(p);R=[];c=[]
    for op,a in p.value:
        if op=='moveTo':c=[a[0]]
        elif op=='lineTo':c.append(a[0])
        elif op=='qCurveTo':
            pts=list(a)
            if pts[-1] is None:m=((pts[-2][0]+pts[0][0])/2,(pts[-2][1]+pts[0][1])/2);pts[-1]=m;c=[m]   # a ring without corners
            p0=c[-1]
            for i in range(len(pts)-1):
                q=pts[i];e=pts[i+1] if i==len(pts)-2 else((q[0]+pts[i+1][0])/2,(q[1]+pts[i+1][1])/2)
                for t in np.linspace(0,1,9)[1:]:c.append(((1-t)**2*p0[0]+2*t*(1-t)*q[0]+t*t*e[0],(1-t)**2*p0[1]+2*t*(1-t)*q[1]+t*t*e[1]))
                p0=e
        elif op=='curveTo':
            p0=c[-1];a1,a2,e=a
            for t in np.linspace(0,1,9)[1:]:c.append(tuple((1-t)**3*p0[k]+3*t*(1-t)**2*a1[k]+3*t*t*(1-t)*a2[k]+t**3*e[k] for k in(0,1)))
        elif op=='closePath':R.append(c)
    return R,gs[n].width
def area(c):return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(c,c[1:]+c[:1]))/2
def shape(ch,w):
    R,wd=rings(ch,w);R=[r for r in R if len(r)>3];big=max(R,key=lambda r:abs(area(r)));s=math.copysign(1,area(big))
    pos=unary_union([Polygon(r).buffer(0) for r in R if area(r)*s>0]);neg=[Polygon(r).buffer(0) for r in R if area(r)*s<0]
    return(pos.difference(unary_union(neg)) if neg else pos),wd
def even(L,step):
    n=max(2,round(L.length/step));return[L.interpolate(i/n,normalized=True).coords[0] for i in range(n+1)]
def cut(ring,gap):   # open the ring in the middle of its longest straight piece, low if possible: there the two electrodes go back into the box
    c=list(ring.simplify(4).coords);b=max(range(len(c)-1),key=lambda i:math.dist(c[i],c[i+1])*(1.25 if (c[i][1]+c[i+1][1])/2<350 else 1));m=((c[b][0]+c[b+1][0])/2,(c[b][1]+c[b+1][1])/2)
    d=ring.project(__import__('shapely').geometry.Point(m));C=list(ring.coords);L=ring.length;p=[ring.interpolate((d+gap/2+(L-gap)*i/400)%L).coords[0] for i in range(401)];return LineString(p)
def simp(L):   # few points on the straights, enough in the bends
    return[[round(x),round(y)] for x,y in L.simplify(2.2).coords]
def big(ch):
    s,wd=shape(ch,'Black');ins=s.buffer(-30,join_style=1).buffer(-14).buffer(14);r=[]
    for g in(ins.geoms if hasattr(ins,'geoms') else[ins]):
        if g.is_empty or g.area<2500:continue
        for R in[g.exterior,*g.interiors]:
            if R.length>190:r.append(simp(cut(LineString(R.coords),42)))
    return r,wd
def small(ch):
    s,wd=shape(ch,'Thin');K=.5;im=np.zeros((620,620),bool)
    for g in(s.geoms if hasattr(s,'geoms') else[s]):
        def ras(R):
            a=np.array(R.coords);return fillp((a[:,1]+180)*K,a[:,0]*K+20,im.shape)
        m=np.zeros_like(im);m[ras(g.exterior)]=1
        for h in g.interiors:m[ras(h)]=0
        im|=m
    sk=skeletonize(im);P={(int(y),int(x)) for y,x in zip(*np.nonzero(sk))}
    nb=lambda p:[(p[0]+a,p[1]+b) for a in(-1,0,1) for b in(-1,0,1) if(a or b) and(p[0]+a,p[1]+b) in P]
    E=set();lines=[]
    def walk(p,q):
        l=[p,q];E.add(frozenset((p,q)))
        while 1:
            a,b=l[-2],l[-1]
            c=[n for n in nb(b) if frozenset((b,n)) not in E and n not in l[-4:]]
            if not c:break
            back=l[max(0,len(l)-9)];d=(b[0]-back[0],b[1]-back[1]);n=max(c,key=lambda n:((n[0]-b[0])*d[0]+(n[1]-b[1])*d[1])/math.hypot(n[0]-b[0],n[1]-b[1]))
            v=(n[0]-b[0],n[1]-b[1])
            if len(l)>8 and(v[0]*d[0]+v[1]*d[1])<-.2*math.hypot(*d)*math.hypot(*v):break
            E.add(frozenset((b,n)));l.append(n)
        return l
    seen=set()
    for p in sorted(P,key=lambda p:(len(nb(p))!=1,-p[0],p[1])):
        if p in seen:continue
        for q in nb(p):
            if frozenset((p,q)) in E or(q in seen and p in seen):continue
            l=walk(p,q);new=[x for x in l if x not in seen];seen.update(l)
            for x in l:seen.update(nb(x))
            if len(new)>7:lines.append(l)
            break
    r=[]
    for l in lines:
        a=np.array(l,float);k=np.ones(7)/7;n=len(a)
        if n>14:
            q=np.pad(a,((3,3),(0,0)),'edge');b=np.stack([np.convolve(q[:,i],k,'valid') for i in(0,1)],1);b[0]=a[0];b[-1]=a[-1];a=b
        L=LineString([((x-20)/K,y/K-180) for y,x in a])
        if L.length>36:r.append(simp(L))
    return r,wd
D={'big':{},'small':{}}
for w in BIG:
    for ch in w:D['big'][ch]=big(ch)
for w in SMALL:
    for ch in w:D['small'][ch]=small(ch)
open(out,'w').write('// made by world/tools/neon_glyphs.py from M PLUS Rounded 1c (SIL OFL 1.1): paths of glass tubes, 1000 units = one letter, y up\nexport const GLYPHS='+json.dumps({k:{c:[p,int(w)] for c,(p,w) in v.items()} for k,v in D.items()},ensure_ascii=False,separators=(',',':'))+';\n')
if len(sys.argv)>3:
    from PIL import Image,ImageDraw
    A=list(D['big'].items())+list(D['small'].items());im=Image.new('RGB',(14*110,110*math.ceil(len(A)/14)));d=ImageDraw.Draw(im)
    for i,(c,(r,_)) in enumerate(A):
        for l in r:d.line([(i%14*110+5+x*.1,i//14*110+92-y*.1) for x,y in l],fill=(255,210,150) if i<len(D['big']) else(255,90,70),width=2)
    im.save(sys.argv[3])
