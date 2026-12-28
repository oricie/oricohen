# One stretch of Chuo-dori, Ginza 4-chome, November 1989: every wall, window, shop and sign as real geometry with real depth.
# Pure Python: makes a list of quads. scene.py turns them into a Blender scene, bakes the light and writes the files of the game.
# World: metres, x east, y up, z south (the game's). A quad: 4 points counter-clockwise from outside, uv, layer, tint, kind, two parameters, chart size
import math,random,json
import numpy as np
O=np.array([966.7,-826.4]);U=np.array([.6515,-.7586]);N=np.array([.7586,.6515])        # u along the street (north-east), v across it (south-east)
HALF,WALK=10.2,14.0
CONC,TILE_G,TILE_B,TILE_W,MOSAIC,GRANITE,MARBLE,DIRTY,SHUTTER,RUST,STUCCO,PLASTER,ASPHALT,PAVE,METAL=range(15)
SOLID,SIGN,ROOM,LAMP,PRINT,GLASS,ROAD=range(7)
class Mesh:
    def __init__(s):s.P=[];s.UV=[];s.M=[];s.S=[]
    def quad(s,p,uv,layer,tint,kind=SOLID,a=0,b=0,size=None):
        s.P.append(p);s.UV.append(uv);s.M.append((layer,*[max(0,min(255,int(c*255))) for c in tint],kind,int(a),int(b)))
        if size is None:size=(math.dist(p[0],p[1]),math.dist(p[0],p[3]))
        s.S.append(size)
Q=Mesh();props=[];streaks=[];wires=[]
R=random.Random(1989);rr=R.uniform;pick=R.choice
class Face:                                                                                  # a wall: s to the right as seen from outside, y up, d outward
    def __init__(f,A,n,W):f.A=np.array(A,float);f.n=np.array(n,float);f.r=np.array([n[1],-n[0]],float);f.W=W;f.o=rr(0,40)
    def p(f,s,y,d):q=f.A+f.r*s+f.n*d;return(q[0],y,q[1])
    def box(f,s0,s1,y0,y1,d0,d1,layer,tint,faces='frltb',kind=SOLID,a=0,b=0,uv=None,m=None):  # front right left top bottom back
        p,o=f.p,f.o
        def q(P,uvs,**k):Q.quad(P,uvs,layer,tint,k.get('kind',SOLID if m is None else m),k.get('a',0),k.get('b',0))
        if 'f' in faces:
            U_=uv or [(s0+o,y0),(s1+o,y0),(s1+o,y1),(s0+o,y1)];q([p(s0,y0,d1),p(s1,y0,d1),p(s1,y1,d1),p(s0,y1,d1)],U_,kind=kind,a=a,b=b)
        if 'r' in faces:q([p(s1,y0,d1),p(s1,y0,d0),p(s1,y1,d0),p(s1,y1,d1)],[(o-d1,y0),(o-d0,y0),(o-d0,y1),(o-d1,y1)])
        if 'l' in faces:q([p(s0,y0,d0),p(s0,y0,d1),p(s0,y1,d1),p(s0,y1,d0)],[(d0+o,y0),(d1+o,y0),(d1+o,y1),(d0+o,y1)])
        if 't' in faces:q([p(s0,y1,d1),p(s1,y1,d1),p(s1,y1,d0),p(s0,y1,d0)],[(s0,o-d1),(s1,o-d1),(s1,o-d0),(s0,o-d0)])
        if 'b' in faces:q([p(s0,y0,d0),p(s1,y0,d0),p(s1,y0,d1),p(s0,y0,d1)],[(s0,d0),(s1,d0),(s1,d1),(s0,d1)])
        if 'k' in faces:q([p(s1,y0,d0),p(s0,y0,d0),p(s0,y1,d0),p(s1,y1,d0)],[(0,y0),(s1-s0,y0),(s1-s0,y1),(0,y1)])
    # the inside of a box: what one sees looking into a room. mats: back, sides, floor, ceiling
    def inside(f,s0,s1,y0,y1,d0,d1,back,side,floor,ceil):
        p=f.p;q=lambda P,uv,m:Q.quad(P,uv,m[0],m[1])
        q([p(s0,y0,d0),p(s1,y0,d0),p(s1,y1,d0),p(s0,y1,d0)],[(s0,y0),(s1,y0),(s1,y1),(s0,y1)],back)
        q([p(s0,y0,d1),p(s0,y0,d0),p(s0,y1,d0),p(s0,y1,d1)],[(0,y0),(d1-d0,y0),(d1-d0,y1),(0,y1)],side);q([p(s1,y0,d0),p(s1,y0,d1),p(s1,y1,d1),p(s1,y1,d0)],[(0,y0),(d1-d0,y0),(d1-d0,y1),(0,y1)],side)
        q([p(s0,y0,d1),p(s1,y0,d1),p(s1,y0,d0),p(s0,y0,d0)],[(s0,0),(s1,0),(s1,d1-d0),(s0,d1-d0)],floor);q([p(s0,y1,d0),p(s1,y1,d0),p(s1,y1,d1),p(s0,y1,d1)],[(s0,0),(s1,0),(s1,d1-d0),(s0,d1-d0)],ceil)
    def lamp(f,s0,s1,y0,y1,d0,d1,col,e,faces='frltb'):f.box(s0,s1,y0,y1,d0,d1,0,col,faces,kind=LAMP,a=min(255,e*4),m=None) if faces=='f' else [f.box(s0,s1,y0,y1,d0,d1,0,col,faces,m=LAMPm(e))]
class LAMPm(int):pass
_box=Face.box
def box(f,s0,s1,y0,y1,d0,d1,layer,tint,faces='frltb',kind=SOLID,a=0,b=0,uv=None,m=None):
    if m is None:return _box(f,s0,s1,y0,y1,d0,d1,layer,tint,faces,kind,a,b,uv)
    n=len(Q.M);_box(f,s0,s1,y0,y1,d0,d1,layer,tint,faces,LAMP,min(255,int(m*4)),0,uv)
    for i in range(n,len(Q.M)):Q.M[i]=(*Q.M[i][:4],LAMP,min(255,int(m*4)),0)
Face.box=box
AT=json.load(open(__import__('os').environ['ATLAS']))['rects']
def rect(r):x,y,w,h=r;return[(x,y),(x+w,y),(x+w,y+h),(x,y+h)]
def art(k,i=None):
    L=AT[k] if not isinstance(AT[k],dict) else [x for v in AT[k].values() for x in v];return L[i%len(L)] if i is not None else pick(L)
ALU=(METAL,(.62,.64,.66));DARK=(METAL,(.10,.10,.11));BRONZE=(METAL,(.24,.17,.11));WHITEM=(METAL,(.78,.78,.74));GREY=(METAL,(.40,.41,.42))
def sign_box(f,s0,s1,y0,y1,d0,d1,r,e,neon=0,edge=DARK,faces='frltb'):
    f.box(s0,s1,y0,y1,d0,d1,edge[0],edge[1],faces.replace('f',''));t=.05                       # housing, a lip round the acrylic
    for a,b,c,d in((s0,s1,y0,y0+t),(s0,s1,y1-t,y1),(s0,s0+t,y0+t,y1-t),(s1-t,s1,y0+t,y1-t)):f.box(a,b,c,d,d1,d1+.03,*edge,'frltb')
    f.box(s0+t,s1-t,y0+t,y1-t,d0,d1+.004,0,(1,1,1),'f',kind=SIGN,a=min(255,e*40),b=neon,uv=rect(r))
ROOMS={'office':[0,1,2,0,1,3],'bar':[8,9,10,11],'shop':[10,14,15,1],'hotel':[12,4,7]}
# ---------- windows ----------
def window(f,s0,s1,y0,y1,d,cell,room,lit,style,fr,o=(0,0)):
    """pane behind frames at depth d. cell: the room this window belongs to (s0,s1,y0,y1); lit 0..1"""
    c0,c1,e0,e1=cell;uv=[((s-c0)/(c1-c0),(y-e0)/(e1-e0)) for s,y in((s0,y0),(s1,y0),(s1,y1),(s0,y1))]
    blind=R.randrange(6) if R.random()<.55 else 0;Q.quad([f.p(s0,y0,d),f.p(s1,y0,d),f.p(s1,y1,d),f.p(s0,y1,d)],uv,room,(1,1,1),ROOM,int(lit*255),blind*40+R.randrange(40))
    t=.055
    for a,b,c,e in((s0,s1,y0,y0+t),(s0,s1,y1-t,y1),(s0,s0+t,y0+t,y1-t),(s1-t,s1,y0+t,y1-t)):f.box(a,b,c,e,d,d+.07,*fr)
    if style=='slide':
        m=(s0+s1)/2;f.box(m-.035,m+.035,y0+t,y1-t,d,d+.06,*fr,'frl');f.box(s0+t,m,y0+(y1-y0)*.0+t,y0+t+.05,d,d+.045,*fr,'ft')
    elif style=='grid':
        n=max(1,round((s1-s0)/1.3))
        for i in range(1,n):m=s0+(s1-s0)*i/n;f.box(m-.03,m+.03,y0+t,y1-t,d,d+.09,*fr,'frl')
        if y1-y0>1.7:m=y0+(y1-y0)*.72;f.box(s0+t,s1-t,m-.025,m+.025,d,d+.08,*fr,'ftb')
    elif style=='hopper':m=y0+(y1-y0)*.3;f.box(s0+t,s1-t,m-.03,m+.03,d,d+.07,*fr,'ftb')
def aircon(f,s,y,d,sc=1):props.append(('exterior_aircon_unit',f.p(s,y,d+.18),math.atan2(f.n[0],f.n[1]),sc));[f.box(s+k-.02,s+k+.02,y-.35,y,d,d+.42,*GREY,'frlb') for k in(-.32,.32)]
def pipe(f,s,y0,y1,d,w=.10,c=GREY):
    f.box(s-w/2,s+w/2,y0,y1,d+.05,d+.05+w,*c,'frl');y=y0+.8
    while y<y1:f.box(s-w,s+w,y,y+.05,d,d+.06+w,*c,'frltb');y+=2.4
def streak(f,s,y,w,h,d,k=.6):streaks.append(([f.p(s-w/2,y-h,d),f.p(s+w/2,y-h,d),f.p(s+w/2,y,d),f.p(s-w/2,y,d)],R.randrange(8),k))
# ---------- upper storeys ----------
def upper(f,W,y0,H,sp,back=False):
    bw,fh,ph,pw,rd=sp['bay'],sp['fh'],sp.get('sill',.9),sp.get('pier',.6),sp.get('recess',.32);nb=max(1,round((W-.3)/bw));bw=(W)/nb;par=sp.get('par',1.);nf=max(1,int((H-par-y0)/fh+.25));fh=(H-par-y0)/nf
    wall=(sp['wall'],sp['tint']);sec=sp.get('sec',wall);pd,sd=sp.get('pd',0),sp.get('sd',0);fr=sp.get('frame',ALU);head=sp.get('head',.45)
    for i in range(nb+1):                                                                          # piers
        a=max(0,i*bw-pw/2);b=min(W,i*bw+pw/2);f.box(a,b,y0,H,-rd,pd,*wall,'frl' if pd>sd or 1 else 'f')
    for k in range(nf+1):                                                                          # spandrels, floor by floor
        a=y0+k*fh-(head if k else 0);b=y0+k*fh+ph if k<nf else H
        for i in range(nb):f.box(i*bw+pw/2,(i+1)*bw-pw/2,a,b,-rd,sd,*sec,'ftb')
        if sp.get('ledge') and k:f.box(0,W,y0+k*fh-.12,y0+k*fh+.02,0,max(pd,sd)+sp['ledge'],*wall,'frltb')
    for k in range(nf):
        ten=pick(ROOMS[sp.get('rooms','office')]);lf=R.random()<sp.get('lit',.6);wn=max(1,sp.get('group',2))
        for i in range(nb):
            c=i//wn;cw=max(1,round(4.6/bw));ci=i//cw;Rk=random.Random(sp['seed']*77+k*13+c);on=(lf and Rk.random()<.82) or Rk.random()<.10;room=ten if Rk.random()<.75 else pick(ROOMS[sp.get('rooms','office')])
            s0,s1,a,b=i*bw+pw/2,(i+1)*bw-pw/2,y0+k*fh+ph,y0+(k+1)*fh-head
            window(f,s0,s1,a,b,-rd+.03,(ci*cw*bw,(ci+1)*cw*bw,y0+k*fh+.05,y0+(k+1)*fh-.3),room,rr(.35,1) if on else 0,sp.get('win','slide'),fr)
            f.box(s0-.05,s1+.05,a-.06,a,-rd,sd+.07,*sp.get('sillm',(CONC,(.55,.55,.53))),'frltb')
            for q in(s0-.02,s1+.02):
                if R.random()<sp.get('dirt',.7):streak(f,q+rr(-.05,.05),a-.05,rr(.18,.5),rr(.6,min(1.9,fh)),sd+.012 if q>s0+.1 and q<s1-.1 else max(sd,pd)+.012,rr(.35,.95))
            if R.random()<sp.get('ac',0):aircon(f,(s0+s1)/2+rr(-.2,.2),a-.72,sd)
    if par>.3:
        f.box(-.03,W+.03,H-.14,H,-.3,max(pd,sd)+.09,*sp.get('cap',(CONC,(.5,.5,.48))),'frltbk')
        for _ in range(int(W/1.1)):streak(f,rr(.2,W-.2),H-.14,rr(.3,1.1),rr(.8,3.2),max(sd,pd)+.011,rr(.3,.9))
# ---------- what hangs on it ----------
def blade(f,s,y0,y1,sw,n=1,neonp=.35,dark=DARK):                                                # upright signs stacked at right angles to the wall
    a=.32;g=Face(f.p(s,0,0)[::2],(1,0),1);y=y0
    for k in(-1,1):                                                                                # two standing tubes carry the whole stack
        f.box(s-.04,s+.04,y0-.3,y1,a-.06,a+.02,*GREY,'frltb')
    while y<y1-1.5:
        neon=R.random()<neonp;r=art('neon' if neon else 'v');h=min(sw/r['a'],y1-y);h=max(h,1.6);w=min(sw,h*r['a']*1.08);e=3.2 if neon else rr(2.0,3.0)
        for sgn in(1,-1):                                                                          # both faces
            n_=f.r*sgn;g=Face(np.array(f.p(s+.14*sgn,0,a if sgn<0 else a+w))[[0,2]],n_,w);
            g.box(0,w,y,y+h,-.14,0,*dark,'tb');t=.05
            for A,B,C,D in((0,w,y,y+t),(0,w,y+h-t,y+h),(0,t,y+t,y+h-t),(w-t,w,y+t,y+h-t)):g.box(A,B,C,D,0,.03,*dark)
            g.box(t,w-t,y+t,y+h-t,-.14,.004,0,(1,1,1),'f',kind=SIGN,a=e*40,b=int(neon)*(1+R.randrange(100)),uv=rect(r['r']))
        f.box(s-.14,s+.14,y,y+h,a,a+w,*dark,'f');f.box(s-.14,s+.14,y,y+h,a,a+w,*dark,'k')
        for q in(y+.15,y+h-.2):f.box(s-.03,s+.03,q,q+.05,0,a,*GREY,'rltb')
        streak(f,s+rr(-.1,.1),y+.1,rr(.3,.7),rr(1,2.6),.013,rr(.5,1));y+=h+rr(.06,.2)
    wires.append([f.p(s-.1,y0-.2,.05),f.p(s-.25,y0-.6,.07),f.p(s-.2,3.6,.05)])
def board(f,s0,s1,y0,y1,d,r,e,truss=True,neon=0):
    sign_box(f,s0,s1,y0,y1,d-.35,d,r,e,neon,GREY);n=max(2,int((s1-s0)/2.2))
    if truss:
        for i in range(n+1):
            s=s0+.2+(s1-s0-.4)*i/n
            f.box(s-.05,s+.05,y0-1.3,y1-.2,d-.5,d-.4,*GREY,'frlk');f.box(s-.05,s+.05,y0-1.3,y1-1,d-1.7,d-1.6,*GREY,'frlk')
            for k in range(3):y=y0+(y1-y0)*k/2.4;f.box(s-.03,s+.03,y,y+.06,d-1.65,d-.45,*GREY,'rltb')
    else:
        for i in range(n):                                                                         # lamps on arms above a painted or printed board
            s=s0+(s1-s0)*(i+.5)/n;f.box(s-.02,s+.02,y1+.1,y1+.14,d-.2,d+.9,*DARK,'frltb');f.box(s-.2,s+.2,y1-.02,y1+.12,d+.8,d+1.0,*DARK,'frlt');f.lamp(s-.17,s+.17,y1-.03,y1-.02,d+.82,d+.98,(1,.86,.66),14,'b')
# ---------- shops ----------
GOODS=[(.72,.10,.08),(.85,.70,.12),(.10,.22,.52),(.88,.88,.84),(.08,.36,.22),(.80,.38,.10),(.18,.18,.20),(.62,.52,.40),(.75,.30,.45)]
def shelf(f,s0,s1,d0,d1,y1,kind):
    f.box(s0,s1,0.02,y1,d0-.02,d0,*WHITEM,'f');n=int(y1/.42)
    for k in range(n):
        y=.12+k*.42;f.box(s0,s1,y,y+.03,d0,d1,*WHITEM,'ft');s=s0+.03;c=pick(GOODS)
        while s<s1-.12:
            w=rr(.10,.30) if kind!='books' else rr(.03,.06)*4;h=rr(.14,.33);w=min(w,s1-s-.02)
            if R.random()<.25:c=pick(GOODS)
            if R.random()<.93:f.box(s,s+w-.012,y+.03,y+.03+h,d0+.02,d1-rr(.02,.12),PLASTER if R.random()<.2 else STUCCO,tuple(min(1,q*rr(.8,1.15)) for q in c),'frt' if k<4 else 'fr')
            s+=w
def figure(f,s,d,c,h=1.72):                                                                    # a dressed dummy in a show window
    def ring(y,rx,rd,cx=0):return[(s+cx+math.cos(t*math.pi/4)*rx,y,d+math.sin(t*math.pi/4)*rd) for t in range(8)]
    def tube(L,col,layer=PLASTER):
        for A,B in zip(L,L[1:]):
            for t in range(8):u=(t+1)%8;P=[A[u],A[t],B[t],B[u]];Q.quad([f.p(*q) for q in P],[(t*.1,P[0][1]),(t*.1+.1,P[0][1]),(t*.1+.1,P[2][1]),(t*.1,P[2][1])],layer,col)
    k=h/1.72;skirt=R.random()<.6;skin=(.82,.74,.66)
    tube([ring(y*k,a,b) for y,a,b in(((.62,.27,.20),(.95,.20,.15),(1.05,.15,.11)) if skirt else ((.05,.14,.10),(.5,.15,.11),(.95,.19,.13),(1.05,.16,.11)))],pick(GOODS))
    if skirt:[tube([ring(y*k,a,a,cx) for y,a in((.03,.04),(.35,.055),(.65,.06))],skin,STUCCO) for cx in(-.09,.09)]
    tube([ring(y*k,a,b) for y,a,b in((1.03,.16,.12),(1.25,.19,.13),(1.42,.21,.11),(1.49,.10,.07))],c);[tube([ring(y*k,.05,.055,cx) for y,cx in((.85,x*1.25),(1.15,x*1.15),(1.42,x))],c) for x in(-.22,.22)]
    tube([ring(y*k,a,a*1.1) for y,a in((1.47,.05),(1.54,.055),(1.60,.085),(1.68,.088),(1.74,.05),(1.76,.004))],skin,STUCCO)
def shop(f,s0,s1,h,typ,fascia,D=3.6,e=2.4):
    """open or glazed front with the whole room behind it"""
    warm={'bar':(1,.62,.30),'jewel':(1,.84,.62),'boutique':(1,.90,.76),'cafe':(1,.74,.46)}.get(typ,(.90,1.,.93));wall={'bar':(CONC,(.36,.20,.12)),'jewel':(MARBLE,(.9,.88,.84)),'cafe':(PLASTER,(.6,.42,.28))}.get(typ,(STUCCO,(.86,.86,.82)))
    y0=.04;f.inside(s0,s1,y0,h,-D,-.05,wall,wall,(PAVE if typ!='jewel' else MARBLE,(.75,.73,.70)),(STUCCO,(.86,.86,.84)))
    n=max(1,int((s1-s0)/1.6))
    for i in range(n):
        for d in(-D+.8,-D*.5,-.7):
            s=s0+(s1-s0)*(i+.5)/n
            if typ in('bar','cafe','jewel'):f.lamp(s-.12,s+.12,h-.10,h-.07,d-.12,d+.12,warm,34 if typ!='bar' else 16,'frlb')
            else:f.lamp(s-.6,s+.6,h-.09,h-.05,d-.07,d+.07,warm,22,'frlb')
    if typ in('books','drug','electric','grocer'):
        shelf(f,s0+.05,s1-.05,-D+.02,-D+.4,2.3,typ)
        s=s0+1.1
        while s<s1-.8:                                                                              # gondolas end-on to the street
            for d in np.arange(-D+1.2,-1.0,.62):
                for k in range(3):y=.1+k*.42;f.box(s-.25,s+.25,y,y+.03,d,d+.6,*WHITEM,'ft');[f.box(s-.24+j*.16,s-.10+j*.16,y+.03,y+rr(.18,.36),d+.05,d+.55,STUCCO,pick(GOODS),'frlt') for j in range(3)]
            s+=1.7
    elif typ in('boutique','jewel'):
        for s in np.arange(s0+.7,s1-.4,1.15):
            if typ=='boutique':figure(f,s+rr(-.1,.1),rr(-1.0,-.6),pick(GOODS[2:]+[(.85,.82,.75),(.12,.12,.14)]))
            else:f.box(s-.35,s+.35,.04,.95,-1.1,-.5,MARBLE,(.8,.78,.74));f.box(s-.28,s+.28,.95,1.25,-1.0,-.6,STUCCO,(.05,.05,.12),'frlt');f.box(s-.05,s+.05,1.0,1.18,-.6,-.55,METAL,(1,.85,.45))
        f.box(s0+.4,s1-.4,.04,1.05,-D+.9,-D+1.4,CONC,(.42,.30,.20));f.box(s0+.6,s1-.6,1.35,2.5,-D+.02,-D+.05,0,(1,1,1),'f',kind=PRINT,uv=rect(art('w')['r']))
    else:
        f.box(s0+.5,s1-.5,.04,1.05,-D+1.0,-D+1.5,CONC,(.34,.18,.10));shelf(f,s0+.4,s1-.4,-D+.02,-D+.3,2.2,'b')
        for s in np.arange(s0+.8,s1-.6,.75):f.box(s-.16,s+.16,.72,.78,-D+1.8,-D+2.1,CONC,(.5,.10,.08));f.box(s-.03,s+.03,.04,.72,-D+1.92,-D+1.98,*ALU,'frl')
    fr={'jewel':BRONZE,'bar':DARK,'cafe':BRONZE}.get(typ,ALU);n=max(2,round((s1-s0)/1.5))              # mullions, plinth, glass
    f.box(s0,s1,y0,.38 if typ!='grocer' else .06,-.12,-.02,GRANITE,(.5,.5,.52),'ftb')
    for i in range(n+1):s=s0+(s1-s0)*i/n;f.box(s-.035,s+.035,.04,h,-.12,0,*fr,'frl')
    f.box(s0,s1,h-.5,h-.44,-.12,0,*fr,'ftb');f.box(s0,s1,h-.05,h,-.12,0,*fr,'fb')
    if typ!='grocer':
        Q.quad([f.p(s0,.38,-.07),f.p(s1,.38,-.07),f.p(s1,h-.05,-.07),f.p(s0,h-.05,-.07)],[(s0,.38),(s1,.38),(s1,h),(s0,h)],0,(1,1,1),GLASS)
        for i in range(n):
            if R.random()<.5:s=s0+(s1-s0)*(i+rr(.2,.6))/n;w=rr(.32,.5);r=art('p');y=rr(.55,1.3);f.box(s,s+w,y,y+w/r['a'],-.07,-.062,0,(.92,.92,.9),'f',kind=PRINT,uv=rect(r['r']))
    if fascia:
        r=fascia['r'];hh=min(.95,(s1-s0)/fascia['a']);w=min(s1-s0,hh*fascia['a']);m=(s0+s1)/2
        f.box(s0,s1,h,h+1.05,-.1,.06,*DARK,'frltb');sign_box(f,m-w/2,m+w/2,h+.05,h+.05+hh,.06,.34,r,e,0,ALU)
def shutter(f,s0,s1,h):
    f.box(s0,s1,.02,h,-.2,-.16,SHUTTER,(.62,.64,.63),'f');f.box(s0,s1,h-.4,h,-.2,.03,*GREY,'fb');[f.box(s-.04,s+.04,.02,h,-.2,-.08,*GREY,'frl') for s in(s0+.04,s1-.04)]
    for _ in range(R.randrange(1,4)):w=rr(.3,.5);r=art('p');s=rr(s0+.1,s1-.6);y=rr(.9,1.6);f.box(s,s+w,y,y+w/r['a'],-.16,-.155,0,(.7,.69,.64),'f',kind=PRINT,uv=rect(r['r']))
def stairway(f,s0,s1,h):                                                                       # the door to the tenants upstairs, one tube, a board of names
    D=4.;c=(MOSAIC,(.62,.60,.55));f.inside(s0,s1,.02,h,-D,0,c,c,(PAVE,(.5,.5,.5)),(STUCCO,(.7,.7,.68)));f.lamp((s0+s1)/2-.3,(s0+s1)/2+.3,h-.1,h-.06,-1.2,-1.1,(.84,1,.90),26,'frlb')
    for k in range(9):f.box(s0,s1,.02,.02+(k+1)*.18,-1.6-k*.27-.27,-1.6-k*.27,PAVE,(.55,.55,.54),'ft')
    f.box(s0,s0+.05,.02,h,-.1,.0,*ALU);f.box(s1-.05,s1,.02,h,-.1,0,*ALU)
def tenants(f,s,y,w=.62,n=7):
    f.box(s,s+w,y-.05,y+n*.17+.05,0,.10,*DARK)
    for k in range(n):r=art('h');f.box(s+.03,s+w-.03,y+k*.17,y+k*.17+.15,0,.104,0,(1,1,1),'f',kind=SIGN,a=1.6*40,uv=rect(r['r']))
# ---------- a whole house ----------
def outline(P):
    a=sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)));L=[]
    for i in range(len(P)):
        A,B=np.array(P[i],float),np.array(P[(i+1)%len(P)],float);l=np.linalg.norm(B-A);t=(B-A)/l;n=np.array([t[1],-t[0]])*(1 if a>0 else -1);r=np.array([n[1],-n[0]]);S=A if np.dot(r,t)>0 else B;L.append((i,S,n,l))
    return L
def roof(P,H,par):
    c=np.mean(P,0);Q2=[(x,H-par,z) for x,z in P]
    for i in range(len(P)):                                                                        # a fan is enough for these plans
        a,b=Q2[i],Q2[(i+1)%len(P)];m=(c[0],H-par,c[1]);T=[m,b,a,m] if sum(P[j][0]*P[(j+1)%len(P)][1]-P[(j+1)%len(P)][0]*P[j][1] for j in range(len(P)))>0 else [m,a,b,m]
        Q.quad(T,[(q[0],q[2]) for q in T],DIRTY,(.42,.44,.43),size=(math.dist(a,b)*.6,math.dist(m,a)*.6))
def clutter(P,H,par,n):
    c=np.mean(P,0);y=H-par
    for k in range(n):
        p=c+(np.array(P[R.randrange(len(P))])-c)*rr(.15,.62);w,d,h=pick([(3,2.4,2.6),(1.6,1.6,1.9),(2.2,1.,1.3),(.9,.9,1.2)]);f=Face(p,N if k%2 else -N,w);col=pick([(CONC,(.5,.5,.48)),GREY,WHITEM,(RUST,(.6,.6,.6))])
        f.box(-w/2,w/2,y,y+h,-d/2,d/2,*col,'frltk');f.box(-w/2+.15,w/2-.15,y+.3,y+h-.4,d/2,d/2+.03,*DARK,'f')
        if h>2:f.lamp(-.2,.2,y+2.15,y+2.3,d/2,d/2+.08,(1,.9,.7),8,'fb')
def house(B,front,sp,shops,H=None):
    P=[tuple(q) for q in np.array(B['p']).reshape(-1,2)];H=H or B['h'];gf=sp.get('gf',4.3);roof(P,H,sp.get('par',1.));clutter(P,H,sp.get('par',1.),sp.get('clutter',3))
    for i,A,n,l in outline(P):
        f=Face(A,n,l);e=B['e'][i]
        if l<.4:continue
        if i in front:
            upper(f,l,gf,H,sp);shops(f,l,gf)
        elif e>=2:upper(f,l,gf,H,{**sp,'lit':sp.get('lit',.6)*.8});plain(f,l,gf,sp)
        else:rear(f,l,H,sp)
def plain(f,W,gf,sp):
    f.box(0,W,0,gf,-.3,0,sp['wall'],sp['tint'],'frl')
def rear(f,W,H,sp):
    f.box(0,W,0,H,-.3,0,CONC if sp['seed']%2 else PLASTER,(.62,.61,.57),'frl')
    for _ in range(int(W/1.6)):streak(f,rr(.3,W-.3),H-rr(.1,2),rr(.4,1.3),rr(2,6),.012,rr(.5,1))
    for s in(rr(.4,1),W-rr(.4,1)):
        if W>3:pipe(f,s,0,H+.4,0,rr(.09,.16),pick([GREY,WHITEM,(RUST,(.7,.7,.7))]))
