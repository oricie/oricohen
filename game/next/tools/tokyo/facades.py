# Facade bays of 1960-1989 Tokyo, modelled with real depth and rendered straight on (Blender as a module, Cycles).
#   python facades.py <outDir> [first] [last]      one bay x one storey per tile; passes: albedo, normal, occlusion, material id, depth
#   python facades.py <outDir> pack <assets dir>   packs every rendered tile
import sys,os,math,random
import numpy as np
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);PX=512
W1,W2,FX,GL=0.,.34,.67,1.          # material ids: wall (takes the first tint), second wall colour, own colour, glass
class Tile:
    def __init__(s,w,h):s.w,s.h,s.b,s.f,s.o=w,h,[],[],[]   # b: boxes, also the near geometry; f: small things, only drawn into the pictures
    # x0,x1,z0,z1 in metres, d0 (front) and d1 (back): depth behind the wall face, negative stands out
    def box(s,x0,x1,z0,z1,d0,d1,c=(.62,)*3,i=W1,r=.6):s.b.append((x0,x1,z0,z1,d0,d1,c if isinstance(c,tuple) else (c,)*3,i));return s
    def wall(s,holes,d=.35,c=.62,i=W1,f=0.):                       # a wall with rectangular openings, cut into boxes
        s.o+=holes;X=sorted({0,s.w,*[v for h in holes for v in h[:2]]});Z=sorted({0,s.h,*[v for h in holes for v in h[2:]]})
        for a,b in zip(X,X[1:]):
            for e,g in zip(Z,Z[1:]):
                m,n=(a+b)/2,(e+g)/2
                if not any(q[0]<m<q[1] and q[2]<n<q[3] for q in holes):s.box(a,b,e,g,f,f+d,c,i)
        return s
    def win(s,x0,x1,z0,z1,d=.14,n=2,fr=(.60,.62,.63),t=.05,rail=0,slide=1): # frame, sashes, glass
        s.o.append((x0,x1,z0,z1));s.box(x0,x1,z0,z1,d+.05,d+.06,.06,GL)
        for a,b,e,g in((x0,x1,z1-t,z1),(x0,x1,z0,z0+t),(x0,x0+t,z0,z1),(x1-t,x1,z0,z1)):s.box(a,b,e,g,d-.05,d+.06,fr,FX)
        for k in range(1,n):x=x0+(x1-x0)*k/n;s.box(x-t*.5,x+t*.5,z0,z1,d-(.03 if slide else .05),d+.05,fr,FX)
        if rail:z=z0+(z1-z0)*rail;s.box(x0,x1,z-t*.5,z+t*.5,d-.03,d+.05,fr,FX)
        return s
    def ac(s,x,z,d=0,w=.8):                                       # condenser unit standing out
        g=(.66,.64,.58);s.box(x,x+w,z,z+.56,d-.34,d,g,FX);s.box(x+.06,x+w*.62,z+.05,z+.5,d-.35,d-.34,(.22,.22,.22),FX)
        for k in range(7):s.box(x+.06,x+w*.62,z+.08+k*.06,z+.1+k*.06,d-.36,d-.35,(.5,.5,.47),FX)
        s.box(x+w*.66,x+w-.04,z+.1,z+.46,d-.345,d-.34,(.52,.51,.47),FX);s.box(x+.05,x+.1,z-.12,z,d-.3,d,(.3,.3,.3),FX);s.box(x+w-.1,x+w-.05,z-.12,z,d-.3,d,(.3,.3,.3),FX);return s
    def bars(s,x0,x1,z0,z1,d,n,c=(.55,.56,.56),t=.022):
        for k in range(n+1):x=x0+(x1-x0)*k/n;s.box(x-t/2,x+t/2,z0,z1,d,d+t,c,FX)
        s.box(x0,x1,z1-.04,z1,d-.01,d+t+.01,c,FX);s.box(x0,x1,z0,z0+.04,d-.01,d+t+.01,c,FX);return s
    # ---- small things: kind 'b' box, 'v' upright tube, 'h' level tube, 'o' round lid facing out
    def fine(s,k,x0,x1,z0,z1,d0,d1,c,i=FX):s.f.append((k,x0,x1,z0,z1,d0,d1,c if isinstance(c,tuple) else (c,)*3,i));return s
    def seam(s,x0,x1,z0,z1,c=.26,d=0,i=W1):return s.fine('b',x0,x1,z0,z1,d-.0015,d+.002,c,i)
    def joints(s,V=(),H=(),d=0,t=.012,c=.26,i=W1):                 # open joints of the cladding, filled and gone dark
        def gaps(u,L,a):                                           # an opening interrupts the joint
            q=[0]
            for e,g in sorted((o[2],o[3]) if a else (o[0],o[1]) for o in s.o if (o[0]<u<o[1] if a else o[2]<u<o[3])):q+=[max(e,q[-1]),max(g,q[-1])]
            q.append(L);return [(a,b) for a,b in zip(q[::2],q[1::2]) if b-a>.02]
        for x in V:
            for a,b in gaps(x,s.h,1):s.seam(x-t/2,x+t/2,a,b,c,d,i)
        for z in H:
            for a,b in gaps(z,s.w,0):s.seam(a,b,z-t/2,z+t/2,c,d,i)
        return s
    def seal(s,x0,x1,z0,z1,d=0,t=.016,c=(.13,.13,.13)):            # mastic round an opening, four slim lines
        for a,b,e,g in((x0-t,x1+t,z1,z1+t),(x0-t,x1+t,z0-t,z0),(x0-t,x0,z0,z1),(x1,x1+t,z0,z1)):s.fine('b',a,b,e,g,d-.004,d,c)
        return s
    def sash(s,x0,x1,z0,z1,d,n=2):                                 # rubber line, latch, pull and rail screws of a sliding sash
        for k in range(n):
            a=x0+(x1-x0)*k/n;b=x0+(x1-x0)*(k+1)/n
            for u,v,e,g in((a+.05,b-.05,z1-.062,z1-.05),(a+.05,b-.05,z0+.05,z0+.062),(a+.05,a+.06,z0+.05,z1-.05),(b-.06,b-.05,z0+.05,z1-.05)):s.fine('b',u,v,e,g,d-.0,d+.045,(.05,.05,.05))
            s.fine('b',(b-.045 if k==0 else a+.02),(b-.02 if k==0 else a+.045),(z0+z1)/2-.09,(z0+z1)/2+.06,d-.055,d-.03,(.2,.2,.2))
        return s
    def hood(s,x,z,r=.075,d=0,c=(.60,.61,.61)):                    # steel weather hood of a kitchen or bath fan
        return s.fine('o',x-r*1.2,x+r*1.2,z-r*1.2,z+r*1.2,d-.012,d,c).fine('o',x-r,x+r,z-r,z+r,d-.085,d,c).fine('b',x-r*.72,x+r*.72,z-r*.95,z-r*.35,d-.088,d-.08,(.05,.05,.05))
    def conduit(s,x,z0=0,z1=None,r=.013,d=0,c=(.42,.42,.40)):
        z1=s.h if z1 is None else z1;s.fine('v',x-r,x+r,z0,z1,d-2*r-.012,d-.012,c);k=z0+.35
        while k<z1:s.fine('b',x-r-.018,x+r+.018,k,k+.022,d-2*r-.018,d,(.5,.5,.48));k+=.8
        return s
    def cable(s,z,d=0,r=.009,c=(.04,.04,.045)):s.fine('h',0,s.w,z-r,z+r,d-2*r-.01,d-.01,c);[s.fine('b',x,x+.02,z-.022,z+.022,d-.034,d,(.4,.4,.38)) for x in(s.w*.2,s.w*.7)];return s
    def meter(s,x,z,d=0,c=(.55,.55,.50)):s.fine('b',x,x+.19,z,z+.27,d-.09,d,c).fine('o',x+.035,x+.155,z+.11,z+.23,d-.10,d,(.10,.11,.12)).fine('b',x+.04,x+.15,z+.03,z+.075,d-.095,d,(.75,.75,.7));return s.conduit(x+.09,z+.27,s.h,.012,d).conduit(x+.09,0,z,.012,d)
    def panel(s,x,z,w=.3,h=.4,d=0,c=(.50,.50,.46)):s.fine('b',x,x+w,z,z+h,d-.085,d,c).fine('b',x+.012,x+w-.012,z+.012,z+h-.012,d-.092,d,tuple(v*1.12 for v in c)).fine('b',x+w-.05,x+w-.03,z+h*.45,z+h*.6,d-.10,d,(.12,.12,.12));return s
    def trunk(s,x,z0,z1,w=.075,d=0,c=(.62,.59,.50)):               # plastic cover over the cooler's pipes
        s.fine('b',x,x+w,z0,z1,d-.06,d,c);k=z0+.3
        while k<z1:s.fine('b',x-.006,x+w+.006,k,k+.05,d-.066,d,tuple(v*.92 for v in c));k+=.9
        return s
    def bolts(s,P,d=0,r=.012,c=(.34,.27,.2)):[s.fine('o',x-r,x+r,z-r,z+r,d-.012,d,c) for x,z in P];return s
    def iron(s,x,z,d=0,h=.5):return s.fine('b',x-.03,x+.03,z,z+h,d-.012,d,(.30,.22,.17)).fine('b',x-.006,x+.006,z+.04,z+h-.04,d-.08,d,(.32,.24,.18)).bolts([(x-.018,z+.05),(x+.018,z+.05),(x-.018,z+h-.05),(x+.018,z+h-.05)],d-.012,.009)  # bracket a sign once hung on
    def patch(s,x0,x1,z0,z1,d=0,c=.50):return s.fine('b',x0,x1,z0,z1,d-.003,d,c,W1)
    def pipe(s,x,r=.05,d=0,c=(.52,.5,.46)):s.box(x-r,x+r,0,s.h,d-2*r-.03,d-.03,c,FX);s.fine('v',x-r,x+r,0,s.h,d-2*r-.034,d-.03,c);s.box(x-r*1.5,x+r*1.5,s.h*.5,s.h*.5+.05,d-2*r-.05,d,c,FX);return s
R=random.Random(7);T=[]
AL=(.60,.62,.63);BR=(.20,.135,.08);BK=(.05,.05,.055);WH=(.78,.78,.76)
def tile(n,w,h):
    def d(f):t=Tile(w,h);f(t);T.append((n,t));return f
    return d
# ---- offices and small commercial buildings
@tile('punch',3,3.3)
def _(t):t.wall([(.45,2.55,.95,2.6)]).win(.45,2.55,.95,2.6).box(.38,2.62,.86,.95,-.07,.12,.55,W2)
@tile('punch2',3,3.3)
def _(t):
    t.wall([(.3,1.35,.95,2.65),(1.65,2.7,.95,2.65)]);t.win(.3,1.35,.95,2.65,n=1,rail=.72).win(1.65,2.7,.95,2.65,n=1,rail=.72)
    for x in(.24,1.59):t.box(x,x+1.17,.87,.95,-.06,.1,.55,W2)
@tile('ribbon',3,3.5)
def _(t):t.wall([(0,3,1.05,2.75)]).win(-.05,3.05,1.05,2.75,d=.1,n=3,slide=0).box(0,3,.99,1.05,-.05,.1,AL,FX)
@tile('ribbonfin',3,3.5)
def _(t):t.wall([(0,3,1.15,2.8)]).win(-.05,3.05,1.15,2.8,d=.22,n=2,rail=.28,slide=0).box(0,3,2.8,2.95,-.38,.1,.6,W2).box(0,3,1.0,1.15,-.12,.1,.6,W2)
@tile('grid',3,3.4)
def _(t):t.wall([(.28,2.72,.42,3.05)],d=.6).win(.28,2.72,.42,3.05,d=.45,n=2,rail=.3,slide=0).box(0,.28,0,3.4,-.12,0,.62,W1).box(2.72,3,0,3.4,-.12,0,.62,W1)
@tile('fins',3,3.6)
def _(t):
    t.box(0,3,0,1.05,.12,.3,.5,W2).win(-.05,3.05,1.05,3.0,d=.16,n=2,slide=0).box(0,3,3.0,3.6,.12,.3,.5,W2)
    for x in(0,1.5,3):t.box(x-.09,x+.09,0,3.6,-.3,.2,.68,W1)
@tile('curtain',3,3.6)
def _(t):
    t.box(0,3,0,.95,.03,.1,(.10,.14,.17),W2).win(-.02,3.02,.95,3.6,d=.02,n=2,slide=0,t=.045)
    for x in(0,1.5,3):t.box(x-.035,x+.035,0,3.6,-.1,.05,AL,FX)
    t.box(0,3,.92,.98,-.05,.05,AL,FX).box(0,3,3.56,3.6,-.05,.05,AL,FX)
@tile('bronze',3,3.6)
def _(t):
    t.box(0,3,0,.8,.03,.1,(.16,.105,.06),W2).win(-.02,3.02,.8,3.6,d=.02,n=2,slide=0,fr=BR)
    for x in(0,1,2,3):t.box(x-.03,x+.03,0,3.6,-.13,.05,BR,FX)
    t.box(0,3,.78,.84,-.03,.05,BR,FX)
@tile('silver',3,3.6)
def _(t):
    t.box(0,3,0,3.6,.05,.1,.06,GL)
    for x in(0,1,2,3):t.box(x-.014,x+.014,0,3.6,.035,.05,BK,FX)
    for z in(0,1.2,2.4,3.6):t.box(0,3,z-.014,z+.014,.035,.05,BK,FX)
@tile('capsule',3,3.4)
def _(t): # pressed panels with rounded openings
    t.wall([(.55,2.45,.75,2.75)],d=.3);t.win(.55,2.45,.75,2.75,d=.2,n=1,fr=BK)
    for k in range(6):
        a=.3*(1-math.sin(k/6*math.pi/2));q=.3*(1-math.cos(k/6*math.pi/2))
        for sx in(0,1):
            for sz in(0,1):x0=.55 if not sx else 2.45-a;z=.75+q if not sz else 2.75-q-.06;t.box(x0,x0+a,z,z+.07,.0,.2,.62,W1)
    t.box(0,3,0,.02,-.0,.01,.2,W2).box(0,.02,0,3.4,-.0,.01,.2,W2)
@tile('slit',3,3.4)
def _(t):
    H=[(x,x+.5,.35,3.05) for x in(.25,1.25,2.25)];t.wall(H,d=.4)
    for h in H:t.win(*h,d=.28,n=1,rail=.35)
@tile('arch',3,3.5)
def _(t):
    t.wall([(.6,2.4,.7,2.9)],d=.4).win(.6,2.4,.7,2.9,d=.25,n=2,fr=(.16,.15,.14))
    for k in range(8):
        z=2.0+k*.9/8;y=(k+1)/8;a=.9*(1-math.sqrt(max(0,1-y*y)));t.box(.6,.6+a,z,z+.115,0,.26,.62,W1);t.box(2.4-a,2.4,z,z+.115,0,.26,.62,W1)
    t.box(.52,2.48,.6,.7,-.08,.1,.55,W2)
@tile('zakkyo',3,3.2)
def _(t):t.wall([(.3,2.7,1.0,2.55)]).win(.3,2.7,1.0,2.55,n=2).ac(1.7,.25).box(.24,2.76,2.55,2.66,-.3,.1,.55,W2)
@tile('zakkyo2',3,3.2)
def _(t): # windows papered with a business name, grille below
    t.wall([(.2,2.8,1.0,2.6)]).win(.2,2.8,1.0,2.6,n=4)
    for k,c in enumerate([(.62,.10,.08),(.62,.10,.08),(.08,.16,.45),(.08,.16,.45)]):x=.2+.65*k;t.box(x+.12,x+.53,1.35,2.2,.175,.18,c,FX)
    t.bars(.2,2.8,1.0,1.45,-.12,10)
@tile('louvre',3,3.4)
def _(t):
    t.wall([(.15,2.85,.3,3.1)],d=.4).box(.15,2.85,.3,3.1,.33,.35,.05,GL)
    for k in range(15):t.box(.15+k*.186,.2+k*.186,.3,3.1,.0,.2,(.62,.62,.60),FX)
@tile('spandrel',3,3.5)
def _(t): # coloured panels under strip windows
    t.box(0,3,0,1.1,.05,.2,.6,W2).win(-.05,3.05,1.1,2.75,d=.1,n=2,rail=.25,slide=0).box(0,3,2.75,3.5,.05,.2,.6,W2)
    for x in(0,1,2,3):t.box(x-.02,x+.02,0,3.5,0,.1,AL,FX)
    t.box(0,.15,0,3.5,-.15,.1,.62,W1).box(2.85,3,0,3.5,-.15,.1,.62,W1)
@tile('glassblock',3,3.2)
def _(t):
    t.wall([(.5,2.5,.0,3.2)],d=.2).box(.5,2.5,0,3.2,.1,.12,(.30,.36,.35),FX)
    for i in range(10):
        for j in range(16):t.box(.51+i*.2,.69+i*.2,.01+j*.2,.19+j*.2,.05,.1,.06,GL)
@tile('stonewin',3.4,3.6)
def _(t): # heavy pre-war stone front with paired sashes
    t.wall([(.5,1.55,.8,2.85),(1.85,2.9,.8,2.85)],d=.6)
    for x in(.5,1.85):t.win(x,x+1.05,.8,2.85,d=.4,n=2,rail=.68,fr=(.13,.12,.11));t.box(x-.1,x+1.15,.65,.8,-.12,.2,.6,W2);t.box(x-.08,x+1.13,2.85,3.05,-.07,.2,.6,W2)
    t.box(0,.3,0,3.6,-.14,0,.62,W1).box(3.1,3.4,0,3.6,-.14,0,.62,W1)
# ---- department stores, hotels
@tile('screen',3,3.6)
def _(t): # aluminium screen over blank floors
    t.box(0,3,0,3.6,.25,.3,.35,W2)
    for i in range(6):
        for j in range(7):
            o=(i+j)%2;x=i*.5;z=j*.5143;t.box(x+.03,x+.47,z+.03,z+.48,-.1 if o else .02,.0 if o else .1,(.7,.69,.66),W1);t.box(x+.13,x+.37,z+.13,z+.38,-.13 if o else .0,.12,(.35,.35,.33),W2)
@tile('ribs',3,3.6)
def _(t):
    t.box(0,3,0,3.6,.12,.3,.6,W1)
    for k in range(10):t.box(k*.3+.05,k*.3+.19,0,3.6,-.05,.12,.66,W1)
    t.box(0,3,0,.12,-.1,.12,.5,W2)
@tile('hotel',3.4,3.1)
def _(t):t.wall([(.6,2.8,.55,2.4)],d=.4).win(.6,2.8,.55,2.4,d=.26,n=2,slide=0,fr=(.25,.22,.19)).box(.5,2.9,.43,.55,-.05,.1,.55,W2).box(.6,2.8,.1,.43,.1,.2,(.28,.27,.25),FX)
# ---- flats
def balc(t,rail,extra=None):
    W,H=t.w,t.h;D=1.15;t.wall([(.35,W-.55,.12,2.15)],d=.2,f=D).win(.35,W-.55,.12,2.15,d=D+.1,n=2).box(0,W,0,.14,0,D,.55,W2).box(0,W,H-.05,H,0,D,.5,W2).box(W-.03,W+.03,.14,H,.05,D,(.62,.62,.58),FX).box(-.03,.03,.14,H,.05,D,(.62,.62,.58),FX);rail(t);extra and extra(t)
def solid(t):t.box(0,t.w,.14,1.15,0,.12,.62,W1).box(0,t.w,1.15,1.2,-.03,.15,.55,W2)
def steel(t):t.bars(0,t.w,.2,1.18,.03,24,c=(.42,.44,.44))
def smoke(t):
    t.box(0,t.w,.22,1.1,.05,.07,(.16,.13,.10),FX);t.bars(0,t.w,.16,1.18,.02,3,c=(.55,.55,.53),t=.05)
def wash(t):
    t.box(.3,t.w-.5,1.95,1.98,.55,.58,(.6,.6,.58),FX);x=.4
    for c,w,l in(((.75,.75,.72),.42,.75),((.28,.36,.55),.35,.6),((.72,.60,.60),.5,.95),((.76,.76,.75),.3,.4),((.60,.22,.2),.28,.5)):t.box(x,x+w,1.95-l,1.95,.55,.58,c,FX);x+=w+.05
def futon(t):t.box(.5,1.5,.45,1.24,-.08,.0,(.70,.62,.60),FX).box(1.65,2.6,.55,1.24,-.08,.0,(.45,.52,.66),FX)
tile('balc',3.6,2.9)(lambda t:balc(t,solid))
tile('balcfuton',3.6,2.9)(lambda t:balc(t,solid,futon))
tile('balcsteel',3.6,2.9)(lambda t:balc(t,steel,lambda t:t.ac(2.6,.14,1.0,.75)))
tile('balcwash',3.6,2.9)(lambda t:balc(t,steel,wash))
tile('balcsmoke',3.6,2.9)(lambda t:balc(t,smoke,wash))
@tile('corridor',3.6,2.9)
def _(t): # the back of a block of flats: open gallery, steel doors
    D=1.2;t.box(0,3.6,0,2.9,D,D+.2,.62,W1).box(.5,1.35,.1,2.1,D-.03,D,(.24,.32,.36),FX).box(1.25,1.3,1,1.1,D-.08,D,AL,FX).win(1.9,3.0,1.0,1.95,d=D-.02,n=2).bars(1.85,3.05,.98,1.98,D-.12,9);t.box(1.45,1.7,.3,1.2,D-.12,D,(.5,.5,.47),FX);solid(t);t.box(0,3.6,0,.14,0,D,.55,W2).box(0,3.6,2.85,2.9,0,D,.5,W2).box(.7,1.1,2.72,2.8,.5,.6,(.9,.95,.9),GL)
@tile('bay',3,2.9)
def _(t):t.wall([(.6,2.4,.9,2.1)]).win(.6,2.4,.9,2.1,n=2).bars(.55,2.45,.72,1.25,-.32,12).box(.55,2.45,.7,.74,-.32,0,AL,FX).box(.9,1.15,.74,.95,-.28,-.05,(.42,.2,.12),FX).box(.85,1.2,.95,1.2,-.3,-.03,(.12,.26,.1),FX).box(1.5,1.7,.74,.9,-.28,-.05,(.42,.2,.12),FX)
# ---- houses, sheds
@tile('mortar',3,2.8)
def _(t):t.wall([(.6,2.3,.85,2.05)]).win(.6,2.3,.85,2.05,n=2,d=.02).box(2.3,2.75,.8,2.12,-.13,0,(.42,.36,.28),FX).box(.55,2.75,2.05,2.12,-.18,.0,(.42,.36,.28),FX).bars(.6,2.3,.85,1.2,-.16,8)
@tile('boards',3,2.8)
def _(t):
    for k in range(12):z=k*.2333;t.box(0,3,z,z+.225,0 if k%2 else .008,.1,(.27+.02*(k%3),.18,.115),W1)
    t.box(.5,2.5,.4,2.1,.04,.09,.05,GL).box(.42,2.58,2.1,2.2,-.08,.1,(.18,.12,.08),FX).box(.42,2.58,.3,.4,-.08,.1,(.18,.12,.08),FX)
    for k in range(17):t.box(.5+k*.122,.55+k*.122,.4,2.1,-.02,.03,(.18,.12,.08),FX)
@tile('sheet',3,3)
def _(t):
    for k in range(30):t.box(k*.1,k*.1+.05,0,3,0,.05,.6,W1)
    t.box(0,3,0,3,.03,.05,.55,W1).win(.9,2.1,1.1,2.0,d=-.09,n=2)
@tile('shed',3,4)
def _(t):
    for k in range(24):t.box(k*.125,k*.125+.07,0,2.5,0,.06,.6,W1)
    t.box(0,3,0,2.5,.04,.06,.55,W1).win(-.05,3.05,2.5,3.7,d=.05,n=4,slide=0).box(0,3,3.7,4,0,.1,.55,W2).box(1.42,1.58,0,4,-.12,0,(.3,.36,.34),FX)
# ---- backs and blind walls
@tile('back',3,3.2)
def _(t):t.wall([(.4,1.2,1.3,2.2)]).win(.4,1.2,1.3,2.2,n=2,d=.08).ac(1.6,.5).ac(1.6,1.25).pipe(2.75).pipe(2.6,.03).box(.15,.35,2.35,2.6,-.2,0,AL,FX)
@tile('backduct',3,3.2)
def _(t):t.wall([(.3,.9,1.4,2.1)]).win(.3,.9,1.4,2.1,n=1,d=.08).box(1.5,2.0,0,3.2,-.4,0,(.55,.56,.56),FX).box(1.46,2.04,1.5,1.56,-.42,0,(.45,.46,.46),FX).pipe(2.4,.06).ac(2.05,.4,-.0,.75)
@tile('smallwin',3,3.1)
def _(t):t.wall([(.5,1.0,1.4,2.0),(1.9,2.4,1.4,2.0)]).win(.5,1.0,1.4,2.0,n=1,d=.1).win(1.9,2.4,1.4,2.0,n=1,d=.1).box(1.35,1.55,2.3,2.5,-.14,0,AL,FX).pipe(2.8,.045)
@tile('entry',3,3.2)
def _(t): # office lobby / small plain ground floor
    t.wall([(.25,2.75,0,2.6)],d=.5).win(.25,2.75,0,2.6,d=.35,n=3,slide=0,fr=(.3,.3,.3)).box(0,3,2.7,2.85,-.35,.1,.5,W2)
@tile('shutter',3,3.2)
def _(t):
    t.wall([(.2,2.8,0,2.7)],d=.3).box(.2,2.8,2.4,2.7,.02,.3,(.5,.5,.48),FX)
    for k in range(30):t.box(.2,2.8,k*.08,k*.08+.07,.1,.2,(.52+.02*(k%3),.53,.51),FX)
# ---- roof covering
@tile('kawara',1.8,1.8)
def _(t):
    for j in range(6):
        for i in range(6):
            for k in range(6):a=k/6;t.box(i*.3+a*.3,i*.3+a*.3+.052,j*.3,j*.3+.31,.05-.05*math.sin(a*math.pi*2)-j%1+.03*0,.12,(.42+.05*((i*3+j*5)%4)/4,)*3,W1)
        t.box(0,1.8,j*.3,j*.3+.02,.10,.12,.1,W1)
# ---------- what thirty years leave on a wall: small things for every module ----------
def dress():
    D=dict(T);SF=(.70,.70,.66)
    t=D['punch'];t.joints(H=(.02,.80),V=(.0,3)).seal(.45,2.55,.95,2.6).sash(.45,2.55,.95,2.6,.14).hood(.2,2.88).conduit(2.78).cable(3.12).bolts([(.1,.1),(2.9,.1),(.1,3.2),(2.9,3.2)]).patch(1.1,1.75,.25,.62,c=.54)
    t=D['punch2'];t.joints(H=(.02,.80,2.75),V=(1.5,)).seal(.3,1.35,.95,2.65).seal(1.65,2.7,.95,2.65).hood(1.5,2.98,.06).hood(.16,3.0,.06).cable(.42).conduit(2.86,0,3.3).iron(1.5,1.6)
    t=D['ribbon'];t.joints(V=(0,1,2,3),H=(.5,2.97)).sash(-.05,3.05,1.05,2.75,.1,3).bolts([(x,z) for x in(.06,.94,1.06,1.94,2.06,2.94) for z in(.08,.42,.58,.92)],r=.008).hood(.5,.26,.06).hood(1.5,.26,.06)
    t=D['ribbonfin'];t.joints(V=(0,1.5,3),H=(.58,)).conduit(.12,0,1.0).bolts([(x,z) for x in(.1,1.4,1.6,2.9) for z in(.1,.9)],r=.01).fine('h',0,3,3.0,3.03,-.05,-.02,(.4,.4,.38)).panel(2.2,.2,.35,.3)
    t=D['grid'];t.joints(V=(.14,2.86),H=(.0,1.7),d=-.12).joints(H=(.2,3.2)).seal(.28,2.72,.42,3.05,.4).bolts([(.05,.1),(.23,.1),(2.77,.1),(2.95,.1)],-.12).fine('b',.5,1.4,.28,.36,-.006,0,(.30,.30,.29))
    t=D['fins'];t.joints(V=(.75,2.25),H=(.5,3.3),d=.12,i=W2).joints(H=(1.8,),d=-.3).bolts([(x,z) for x in(.2,1.3,1.7,2.8) for z in(.1,.95)],.12,.009)
    t=D['curtain'];t.joints(V=(.75,2.25),H=(.47,),d=.03,i=W2,t=.008).bolts([(x+dx,z) for x in(0,1.5,3) for dx in(-.018,.018) for z in(.2,1.1,2.2,3.3)],-.1,.006)
    for x in(.2,1.7):t.fine('b',x,x+1.1,3.44,3.47,.0,.02,(.10,.10,.10))
    t=D['bronze'];t.joints(H=(.4,),d=.03,i=W2,t=.008).fine('b',.1,2.9,.68,.74,.015,.03,(.05,.04,.03)).bolts([(x,z) for x in(0,1,2,3) for z in(.1,.7,1.9,3.0)],-.13,.006,(.1,.07,.04))
    t=D['capsule'];t.joints(V=(0,),H=(0,),t=.03,c=.12).bolts([(x,z) for x in(.12,1.5,2.88) for z in(.12,3.28)],r=.02).fine('b',.7,2.3,.34,.52,-.004,0,(.12,.12,.12)).seal(.55,2.45,.75,2.75,.18)
    for k in range(9):t.fine('b',.72,2.28,.35+k*.019,.358+k*.019,-.012,0,(.5,.5,.48))
    t=D['slit'];t.joints(H=(.17,3.22),V=(0,1,2)).bolts([(x,z) for x in(.08,.92,1.08,1.92,2.08,2.92) for z in(.1,3.3)],r=.009).cable(3.3).hood(1.0,.1,.045)
    t=D['arch'];t.joints(H=(.35,3.15),V=(0,)).seam(.3,.312,0,3.5).conduit(2.8).hood(.28,3.3).iron(.3,1.5).sash(.6,2.4,.7,2.0,.25)
    t=D['zakkyo'];t.seal(.3,2.7,1.0,2.55).sash(.3,2.7,1.0,2.55,.14).trunk(1.6,0,.6).hood(.35,2.95).hood(.62,2.95,.055).meter(.06,.35).cable(2.86).cable(2.90).conduit(2.86).iron(.16,1.4).joints(H=(.02,)).patch(.9,1.35,.1,.55,c=.52)
    t=D['zakkyo2'];t.seal(.2,2.8,1.0,2.6).joints(H=(.02,.9)).panel(2.3,.3,.36,.46).conduit(2.48,0,.3).conduit(2.4,.7,3.2).cable(2.82).cable(.16).hood(.3,.6).hood(.6,.6,.055).iron(1.5,2.68,h=.45).trunk(.08,0,3.2)
    t=D['louvre'];t.joints(H=(.12,3.25),V=(0,)).bolts([(x,z) for x in(.08,2.92) for z in(.3,1.7,3.1)],r=.012).fine('b',.15,2.85,1.66,1.72,-.02,.02,(.5,.5,.48)).cable(.06)
    t=D['spandrel'];t.joints(V=(.5,1.5,2.5),H=(.55,3.1),d=.05,i=W2,t=.009).bolts([(x+dx,z) for x in(1,2) for dx in(-.05,.05) for z in(.1,1.0,2.85,3.4)],.05,.008).sash(-.05,3.05,1.1,2.75,.1,2)
    t=D['glassblock'];t.joints(H=(1.6,),V=(.25,2.75)).conduit(.38).hood(2.72,2.7).cable(3.0).panel(2.56,.5,.3,.42)
    t=D['stonewin'];t.joints(H=(.35,.68,1.0,1.4,1.8,2.2,2.6,3.0,3.3),t=.016,c=.2).joints(V=(.4,1.7,3.0)).joints(V=(.15,3.25),d=-.14).seal(.5,1.55,.8,2.85,.3).seal(1.85,2.9,.8,2.85,.3)
    for z in(.35,1.0,1.8,2.6,3.3):t.seam(0,.3,z,z+.018,.2,-.14).seam(3.1,3.4,z,z+.018,.2,-.14)
    D['screen'].bolts([(i*.5,j*.5143) for i in range(1,6) for j in range(1,7)],-.0,.014)
    t=D['ribs'];t.joints(H=(1.2,2.4),d=-.05,t=.014).conduit(.27,0,3.6,.016,.12).joints(H=(1.2,2.4),d=.12)
    t=D['hotel'];t.seal(.6,2.8,.55,2.4).joints(H=(.02,2.75),V=(0,)).hood(3.1,2.6,.06).hood(3.1,2.85,.06).conduit(.25).bolts([(.1,.1),(3.3,.1)])
    for k in range(9):t.fine('b',.64,2.76,.12+k*.034,.135+k*.034,.085,.10,(.12,.12,.11))
    for n in('balc','balcfuton','balcsteel','balcwash','balcsmoke'):
        t=D[n];W=t.w;t.joints(H=(1.55,),d=1.15).hood(W-.3,2.45,.07,1.15).hood(W-.3,2.22,.05,1.15).sash(.35,W-.55,.12,2.15,1.25).fine('v',W-.13,W-.07,.14,2.9,.95,1.02,(.55,.54,.48)).fine('b',.02,.2,.14,.17,.02,.2,(.2,.2,.2)).cable(2.5,1.15).fine('b',1.4,1.62,2.66,2.78,1.06,1.15,(.72,.72,.68))
        t.fine('v',.10,.16,-.02,.16,-.06,-.01,(.5,.5,.46)).seam(0,W,.13,.145,.2,-.003,W2)
        if n in('balc','balcfuton'):t.joints(V=(0,1.8),t=.014).seam(0,W,.62,.63,.34).bolts([(x,1.05) for x in(.3,1.5,2.1,3.3)],r=.01).patch(2.5,2.95,.35,.7,c=.54)
    t=D['corridor'];t.meter(1.5,1.35,1.2).cable(2.6,1.2).cable(2.65,1.2).conduit(.3,0,2.9,.014,1.2).joints(V=(0,1.8),t=.014).fine('b',1.02,1.24,1.62,1.75,1.155,1.17,(.7,.7,.66)).fine('b',.58,.72,1.2,1.3,1.16,1.17,(.55,.12,.1)).hood(3.25,2.3,.07,1.2)
    t=D['bay'];t.seal(.6,2.4,.9,2.1).sash(.6,2.4,.9,2.1,.14).hood(.3,2.45).hood(2.75,2.3,.055).conduit(.12).trunk(2.62,0,1.8).joints(H=(.02,)).cable(2.72).meter(.22,1.2)
    t=D['mortar'];t.hood(.3,2.35).trunk(.12,0,1.9).cable(2.6).conduit(2.9).meter(.32,1.05).joints(H=(.1,)).patch(1.3,2.1,.2,.6,c=.54).seam(1.0,1.006,.1,.8,.36).seam(1.0,1.3,.52,.526,.36)
    t=D['boards'];t.bolts([(x,k*.2333+.1) for x in(.12,1.5,2.88) for k in range(12)],-.0,.006,(.12,.09,.07)).conduit(2.72).meter(2.66,1.1).cable(2.45)
    t=D['sheet'];t.bolts([(k*.2+.025,z) for k in range(15) for z in(.15,1.05,2.1,2.85)],0,.009).fine('b',0,3,1.5,1.52,-.004,.0,(.3,.28,.26)).conduit(.35).meter(.42,1.3).cable(2.7).hood(2.6,2.4)
    D['shed'].bolts([(k*.25+.03,z) for k in range(12) for z in(.2,1.25,2.35)],0,.01).cable(2.42)
    t=D['back'];t.trunk(1.44,0,1.9).trunk(2.45,0,3.2,.09).seal(.4,1.2,1.3,2.2).meter(.1,.5).cable(2.75).cable(2.79).cable(2.84).conduit(1.32).hood(.85,2.62,.09).joints(H=(.02,)).patch(.45,1.1,.2,.42,c=.52).iron(2.2,2.3)
    t=D['backduct'];t.panel(.95,.4,.42,.6).conduit(1.1,1.0,3.2).conduit(1.2,1.0,3.2).cable(2.6).cable(2.66).hood(.5,2.5,.09).hood(.8,2.5,.06).seal(.3,.9,1.4,2.1).trunk(2.75,0,3.2).joints(H=(.02,)).bolts([(1.53,z) for z in(.2,.8,2.2,2.9)]+[(1.97,z) for z in(.2,.8,2.2,2.9)],-.4)
    t=D['smallwin'];t.seal(.5,1.0,1.4,2.0).seal(1.9,2.4,1.4,2.0).hood(.75,2.45).hood(2.15,2.45).trunk(1.2,0,3.1).conduit(.2).cable(2.8).joints(H=(.02,1.1)).meter(2.5,.5).patch(.4,1.0,.4,.9,c=.53)
    t=D['entry'];t.joints(H=(1.3,3.05),V=(.12,2.88)).panel(2.78,1.1,.16,.3).seal(.25,2.75,0,2.6)
    t=D['shutter'];t.joints(H=(3.0,)).panel(.02,1.0,.14,.24).fine('b',1.35,1.65,.05,.09,.07,.1,(.15,.15,.15)).cable(2.95).fine('b',.6,1.0,1.2,1.5,.09,.1,(.72,.70,.62))
dress()
soft=lambda a:sum(np.roll(np.roll(a,i,0),j,1) for i in(-1,0,1) for j in(-1,0,1))/9   # few rays were shot: take the grain out of the shade
# what sticks out is laid once more on a map: rain runs from it and leaves its mark (column by column, over the storey joint)
def rain(z,idm,w,h):                                              # z: depth behind the wall face in metres, first row on top
    import numpy as np
    n,m=z.shape;R=np.random.RandomState(int(abs(z).sum()*10)%9999);k=n/h
    def n1(f):x=np.arange(m)/m*f;i=x.astype(int);t=x-i;t=t*t*(3-2*t);v=R.rand(f);return v[i%f]*(1-t)+v[(i+1)%f]*t
    N=np.clip((.40*n1(14)+.35*n1(47)+.25*n1(130)-.36)*2.6,0,1)                       # streaks, not a curtain
    up=np.roll(z,1,0);src=np.clip((z-up-.012)/.05,0,1)                                 # the pixel above stood further out: a drip edge
    lr=np.maximum(np.roll(src,1,1),np.roll(src,-1,1));end=np.clip(np.abs(np.roll(src,3,1)-np.roll(src,-3,1)),0,1);src=src*(N*.9+.1)+np.minimum(end,lr+src)*.9
    o=np.zeros_like(z);a=np.zeros(m);dec=.5**(1/(k*(.22+.75*n1(23))))
    for p in range(2):
        for y in range(n):
            a=np.maximum(a*dec,src[y]);a=np.where((np.roll(z,1,0)[y]-z[y])>.05,a*.35,a)  # a new ledge catches it
            if p:o[y]=a
    under=np.zeros_like(z);b=np.zeros(m);d2=.5**(1/(k*.07))
    for y in range(n):b=np.maximum(b*d2,np.clip((z[y]-up[y])/.12,0,1));under[y]=b      # soot just below
    q=(o+np.roll(o,1,1)*.5+np.roll(o,-1,1)*.5)/2;gl=idm>.85
    return np.clip(1-.62*q*np.where(gl,.25,1)-.22*under,.2,1)
NAMES=[n for n,_ in T]
def render(a,b):
    import bpy
    from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=12;S.cycles.use_denoising=False;S.cycles.max_bounces=0
    vl=S.view_layers[0];vl.use_pass_ambient_occlusion=True;vl.use_pass_normal=True;vl.use_pass_z=True;vl.use_pass_diffuse_color=True;TH=os.environ.get('TH');S.render.threads_mode='FIXED' if TH else 'AUTO';S.render.threads=int(TH or 4)
    av=vl.aovs.add();av.name='id';av.type='VALUE';w=bpy.data.worlds.new('w');S.world=w;w.light_settings.distance=1.2
    cd=bpy.data.cameras.new('c');cd.type='ORTHO';cam=bpy.data.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam;cam.rotation_euler=(math.pi/2,0,0);cd.clip_end=50
    S.render.image_settings.media_type='MULTI_LAYER_IMAGE';S.render.image_settings.file_format='OPEN_EXR_MULTILAYER'
    mats={}
    def mat(c,i):
        k=(tuple(round(v,3) for v in c),i)
        if k in mats:return mats[k]
        m=bpy.data.materials.new('m');m.use_nodes=True;n=m.node_tree;n.nodes.clear();o=n.nodes.new('ShaderNodeOutputMaterial');d=n.nodes.new('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(*c,1);n.links.new(d.outputs[0],o.inputs[0]);a=n.nodes.new('ShaderNodeOutputAOV');a.aov_name='id';a.inputs['Value'].default_value=i;v=n.nodes.new('ShaderNodeBevel');v.samples=2;v.inputs[0].default_value=.010;n.links.new(v.outputs[0],d.inputs['Normal']);mats[k]=m;return m
    for q,(name,t) in enumerate(T):
        if not a<=q<b or os.path.exists(f"{OUT}/{name}.exr"):continue
        for o in [o for o in S.collection.objects if o.type=='MESH']:bpy.data.objects.remove(o)
        V=[];F=[];MI=[];ML=[]
        for sx in(-1,0,1):
            for sz in(-1,0,1):
                for x0,x1,z0,z1,d0,d1,c,i in t.b:
                    m=mat(c,i)
                    if m not in ML:ML.append(m)
                    e=len(V);X=sx*t.w;Z=sz*t.h;V+=[(x+X,d,z+Z) for d in(d0,d1) for z in(z0,z1) for x in(x0,x1)];F+=[tuple(e+v for v in f) for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))];MI+=[ML.index(m)]*6
                for k,x0,x1,z0,z1,d0,d1,c,i in t.f:
                    m=mat(c,i)
                    if m not in ML:ML.append(m)
                    e=len(V);X=sx*t.w;Z=sz*t.h
                    if k=='b':V+=[(x+X,d,z+Z) for d in(d0,d1) for z in(z0,z1) for x in(x0,x1)];f=((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))
                    else:
                        q=16;A=[(math.cos(j*2*math.pi/q),math.sin(j*2*math.pi/q)) for j in range(q)];xm,zm,dm=(x0+x1)/2,(z0+z1)/2,(d0+d1)/2;rx,rz,rd=(x1-x0)/2,(z1-z0)/2,(d1-d0)/2
                        V+=[(xm+rx*u+X,dm+rd*w,p+Z) for p in(z0,z1) for u,w in A] if k=='v' else [(p+X,dm+rd*w,zm+rz*u+Z) for p in(x0,x1) for u,w in A] if k=='h' else [(xm+rx*u*g+X,p,zm+rz*w*g+Z) for p,g in((d0,.86),(d0+(d1-d0)*.18,1)) for u,w in A]
                        f=[(j,(j+1)%q,q+(j+1)%q,q+j) for j in range(q)]+[tuple(range(q))]
                        if k=='o':V+=[(xm+rx*u+X,d1,zm+rz*w+Z) for u,w in A];f+=[(q+j,q+(j+1)%q,2*q+(j+1)%q,2*q+j) for j in range(q)]
                    F+=[tuple(e+v for v in g) for g in f];MI+=[ML.index(m)]*len(f)
        me=bpy.data.meshes.new('t');me.from_pydata(V,[],F)
        for m in ML:me.materials.append(m)
        me.polygons.foreach_set('material_index',MI);me.update();import bmesh;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();o=bpy.data.objects.new('t',me);S.collection.objects.link(o)
        S.render.resolution_x=PX*2;S.render.resolution_y=PX*2;S.render.pixel_aspect_x=1;S.render.pixel_aspect_y=1
        s=max(t.w,t.h);S.render.resolution_x=round(PX*2*t.w/s);S.render.resolution_y=round(PX*2*t.h/s);cd.ortho_scale=s;cam.location=(t.w/2,-10,t.h/2);S.render.filepath=f'{OUT}/{name}.exr';bpy.ops.render.render(write_still=True);print('tile',q,name,flush=True)
def pack(dst):
    import OpenEXR
    from PIL import Image
    n=len(T);C=[];P=[[] for _ in range(5)]
    for name,t in T:
        f=OpenEXR.File(f'{OUT}/{name}.exr',separate_channels=True);ch={}
        for part in f.parts:
            for k,v in part.channels.items():ch[k]=np.asarray(v.pixels,dtype=np.float32)
        g=lambda s:next(v for k,v in ch.items() if k.endswith(s))
        rs=lambda a,b=0:np.asarray(Image.fromarray(a.astype(np.float32),'F').resize((PX,PX),Image.BOX if not b else Image.LANCZOS))
        col=np.stack([rs(g('Diffuse Color.'+c)) if any(k.endswith('Diffuse Color.'+c) for k in ch) else rs(g('DiffCol.'+c)) for c in 'RGB'],-1);col=np.where(col<=.0031308,col*12.92,1.055*np.maximum(col,1e-6)**(1/2.4)-.055)
        N=[rs(g('Normal.'+c)) for c in 'XYZ'];ao=rs(next(v for k,v in ch.items() if 'Occlusion' in k and k.endswith('.R') or k.endswith('AO.R')));idk=next(v for k,v in ch.items() if 'id' in k.split('.')[-2:] or k.endswith('id.V') or k.endswith('id.X'));z=next(v for k,v in ch.items() if k.endswith('Depth.V') or k.endswith('Depth.Z') or k.endswith('Z.V'))
        dz=rs(z)-10;ids=rs(idk);ao=soft(ao)*rain(dz,ids,t.w,t.h);C.append((np.clip(col,0,1)*255).round().astype(np.uint8));u=lambda a:(np.clip(a,0,1)*255).round().astype(np.uint8)
        for q,a in enumerate((u(N[0]*.5+.5),u(N[2]*.5+.5),u(ao),u(rs(idk)),u((rs(z)-10+.45)/1.8))):P[q].append(a)
    cols=8;rows=math.ceil(n/cols)
    def sheet(L,ch):
        o=np.zeros((rows*PX,cols*PX)+((3,) if ch==3 else ()),np.uint8)
        for i,a in enumerate(L):o[i//cols*PX:i//cols*PX+PX,i%cols*PX:i%cols*PX+PX]=a
        return o
    Image.fromarray(sheet(C,3)).save(dst+'/bays-c.webp',quality=82,method=4)
    Image.fromarray(np.concatenate([sheet(P[q],1) for q in(0,1,2,4)],0)).convert('RGB').save(dst+'/bays-n.webp',quality=66,method=4)
    Image.fromarray(sheet(P[3],1)).convert('RGB').save(dst+'/bays-i.webp',quality=84,method=4)
    print(n,NAMES,[os.path.getsize(dst+'/bays-%s.webp'%k) for k in 'cni'])
if __name__=='__main__':
    if len(sys.argv)>2 and sys.argv[2]=='pack':pack(sys.argv[3])
    else:render(int(sys.argv[2]) if len(sys.argv)>2 else 0,int(sys.argv[3]) if len(sys.argv)>3 else 999)
