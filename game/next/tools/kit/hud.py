# the kit on the glass: checklist card, radio, gauges, map ring, caution caps, armament panel.   python hud.py <work> <out.png> [scale] [samples] [crop x,y,w,h]
# What is true and where it comes from: REFERENCE.md.  <work> holds tx (scans) and npm (fonts); PYTHONPATH needs Hershey-Fonts.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kitlib;from kitlib import *
import numpy as np,truth as T
from PIL import Image,ImageDraw,ImageFont,ImageFilter
wk,out=sys.argv[1:3];sc=float(sys.argv[3]) if len(sys.argv)>3 else 2.6;sm=int(sys.argv[4]) if len(sys.argv)>4 else 40
A,B=1148,380;fresh();rng=np.random.default_rng(11);kitlib.TX[0]=T.TX=wk+'/tx'
def save(a,n,mode='RGB'):p=f'{wk}/t_{n}.png';Image.fromarray((np.clip(a,0,1)*255).astype('uint8'),mode).save(p);return p
GRN=(.052,.056,.034);BLK=(.0165,.0165,.0165)                # FS 34031 aircraft green and FS 37038 aircraft black, as they look after some years of sun
od=paint('od',GRN,.66,chip=.62,scr=.6,dust=.45,seed=2);blk=paint('blk',BLK,.66,chip=.46,scr=.30,dust=.38,oil=.4,tooth=.30,ts=170,seed=1,prim=(.05,.052,.05),bare=(.50,.50,.48));blk2=paint('blk2',(.012,.012,.012),.55,chip=.58,scr=.4,dust=.5,seed=3,prim=(.04,.04,.04))
odr=paint('odr',GRN,.6,chip=-.9,scr=.7,dust=.5,seed=6)
krk=paint('krk',(.014,.014,.014),.60,chip=.42,scr=.22,dust=.75,crinkle=34,seed=5,prim=(.05,.052,.05),bare=(.50,.50,.48))
steel=bare('steel',(.30,.295,.28),.36,.75,.7,.55,seed=1);zinc=bare('zinc',(.34,.325,.27),.42,.8,.6,.25,seed=2);dark=mat('dark',(.004,.004,.004),.9);pit=mat('pit',(.003,.003,.003),.7);rubw=dead('rubw',(.016,.016,.015),.72,.6,bump=.35,bs=26)
ivory=dead('ivory',(.55,.52,.41),.6,.25,bump=.05,seed=4)    # paint in the engraving: gone cream, dirty
# ---------- 1 the card: aged index stock out of a checklist, amber tab, on an aluminium kneeboard with a spring clip ----------
s=5;W,H=338*s,140*s
keep=[(12,10,330,134)]
a=T.paper(rng,W,H,s,(.945,.885,.735),'Paper001',760,fib=1.0,fox=11,grease=9,edge=1.15,keep=keep)
a=T.fold(rng,a,s,338,96,268,140,1.);a=T.fold(rng,a,s,0,20,24,0,.8)
a=T.ring(rng,a,s,236,184,49.5,.75,.3)      # a mug, below the last line: never on a word
m=Image.new('L',(W,H));d=ImageDraw.Draw(m);d.rectangle([7*s,7*s,W-7*s,H-7*s],outline=255,width=int(1.25*s));d.rectangle([2.9*s,16*s,4.7*s,62*s],fill=255);a=T.press(rng,a,m,(.085,.075,.062),s,.30)   # rule round the step; the bar in the margin says: changed since the last issue
yy,xx=T.grid(W,H);alpha=np.ones((H,W));e=np.minimum(np.minimum(xx,W-1-xx),np.minimum(yy,H-1-yy))/s+T.cloud(rng,W,H,9*s,4)*.35;alpha=np.clip(e*s/1.6+.2,0,1)
for x in(176,222):                                          # ring holes; the paper has begun to tear above them
    q=np.hypot(xx/s-x,yy/s-4.4);alpha*=np.clip((q-3.5)*s,0,1);a=T.tint(a,np.exp(-np.clip(q-3.5,0,9)/1.0)*.5,(.6,.5,.36));t=(np.abs(xx/s-x-.8*np.sin(yy/s*2.2))<.22)&(yy/s<3.2)&(x==176);alpha[t]=0
hgt=.5+T.relief('Paper001',W,H,760)*4.2;save(np.dstack([a,alpha]),'card','RGBA');save(hgt,'cardh','L')
board=paint('board',(.060,.066,.041),.64,chip=.80,scr=.62,dust=.55,oil=.5,r=.05,seed=7)
slab(rr(8,26,356,158,9),0,5,board,1.9)
TW,TH=152,40;t=T.paper(rng,TW*s,TH*s,s,(.93,.60,.13),'Paper001',760,fib=.8,fox=2,grease=5,edge=1.,keep=[(14,3,146,26)]);t*=(1+T.cloud(rng,TW*s,TH*s,60*s,2)*.04)[...,None];yy,xx=T.grid(TW*s,TH*s);rad=6;qx=np.maximum(rad-np.minimum(xx,TW*s-xx)/s,0);qy=np.maximum(rad-yy/s,0);al=np.clip((rad-np.hypot(qx,qy)+T.cloud(rng,TW*s,TH*s,6*s,3)*.25)*s,0,1);save(np.dstack([t,al]),'tab','RGBA')
plane(9,197,TW,TH,1.0,picture('tab',f'{wk}/t_tab.png',f'{wk}/t_cardh.png',.78,True,coat=.12),20,8,lambda u,v:.5*math.sin(u*5))
def curl(u,v):return .5*math.sin(u*4+1)+.35*math.sin(u*9+v*5)+6.5*max(0,(u-.93)/.07)**2*max(0,(v-.76)/.24)**1.4+2.6*max(0,(.045-u)/.045)*max(0,(.14-v)/.14)
plane(1,223,338,140,1.6,picture('card',f'{wk}/t_card.png',f'{wk}/t_cardh.png',.84,True,dist=.008),90,44,curl)
# sleeve and spring clip, over everything, at 376,0: vinyl that has yellowed, been written on, wiped, and scratched
q=376;PW,PH=348*s,150*s;yy,xx=T.grid(PW,PH);u,v=xx/PW,yy/PH;mid=T.ss(0,.10,np.minimum(np.minimum(u,1-u),np.minimum(v*.8,(1-v)*.8)))
sr=T.ss(.25,.75,T.scan('Scratches005','Opacity',PW,PH,int(210*s)))*.55+T.ss(.35,.9,T.scan('Scratches005','Opacity',PW,PH,int(330*s),(90,40),True))*.45;fp=T.scan('Fingerprints002','Opacity',PW,PH,int(230*s));dst=T.ss(.35,.9,T.scan('SurfaceImperfections013','Opacity',PW,PH,int(190*s)))
n1=T.cloud(rng,PW,PH,70*s,3);hz=.050+.035*np.clip(n1,0,1)+.10*(1-mid);al=hz+sr*(.13+.30*(1-mid))+fp*(.05+.20*(1-mid))*np.clip(.6+n1,0,1)+dst*(.05+.42*(1-mid));col=np.ones((PH,PW,3))*np.array([.86,.82,.62]);col=T.cover(col,np.clip(dst*.8,0,1),(.40,.34,.22))
gl=np.exp(-(((u-.987)+(v-.4)*.05)/.016)**2)*T.ss(-.3,.5,v)*.8;gl+=.55*np.exp(-((v-.022)/.014)**2)*np.clip(np.sin(u*7+.5),0,1);al+=gl*.34*np.clip(.7+.5*T.cloud(rng,PW,PH,30*s,3),0,1);col=T.cover(col,np.clip(gl,0,1),(.88,.97,.93))
gh=np.zeros((PH,PW))                                        # marks of older nights: wiped, not gone; only where no word stands
for P,w_ in(([(330,42),(333,47),(341,34)],2.2),([(328,66),(332,71),(341,57)],2.2),([(329,92),(333,96),(341,83)],2.),([(262,146),(300,144.5),(333,145.5)],1.6)):gh=np.maximum(gh,T.wax(rng,PW,PH,P,w_,s))
wip=T.ss(.2,.9,T.scan('Smear007','Opacity',PW,PH,int(120*s)));g=np.maximum(gh*.36,T.blur(gh,2.2*s)*.75)*(.35+.65*wip);al=np.maximum(al,g*.62);col=T.cover(col,np.clip(g*2.4,0,1),(.58,.10,.05))
for _ in range(7):                                          # air under the vinyl
    bx,by,br=rng.uniform(4,344),rng.choice([rng.uniform(3,9),rng.uniform(142,147)]),rng.uniform(1.6,4.2);r=np.hypot(xx/s-bx,(yy/s-by)*1.3)/br;r+=.12*T.cloud(rng,PW,PH,5*s,2);sd=.5+.5*np.sin(np.arctan2(yy/s-by,xx/s-bx)+2.4);al+=np.exp(-((r-1)/.16)**2)*.16*sd;col=T.cover(col,np.exp(-((r-1)/.2)**2)*.7*sd,(.95,.95,.86))
save(np.dstack([col,np.clip(al,0,.92)]),'slv','RGBA');save(.5+n1*.12-sr*.35+fp*.12,'slvh','L')
plane(q+12,29,348,150,11,picture('slv',f'{wk}/t_slv.png',f'{wk}/t_slvh.png',.30,True,strength=.35),60,30,lambda u,v:.9*math.sin(u*9+v*4)*math.sin(v*5)+.5*math.sin(u*23))
WL=[];w1=T.cloud(rng,360*3,170*3,14*3,4)
def weld():                                                 # the welded rim: milky, brown with dirt on the outside, split at one corner
    W3,H3=350*s,152*s;yy,xx=T.grid(W3,H3);xx/=s;yy/=s;rr_=7;qx=np.maximum(rr_-np.minimum(xx,350-xx),0);qy=np.maximum(rr_-np.minimum(yy,152-yy),0);d=np.where((qx>0)&(qy>0),rr_-np.hypot(qx,qy),np.minimum(np.minimum(xx,350-xx),np.minimum(yy,152-yy)));n=T.cloud(rng,W3,H3,12*s,4);a=np.clip((d-.2)*s,0,1)*np.clip((4.9+.5*n-d)*s*.6,0,1);ser=.5+.5*np.sin((xx+yy)*2*math.pi/2.3);dirt=np.clip(.45+.7*n,0,1)*T.ss(4.6,1.,d)
    a=a*(.30+.13*ser+.36*dirt);a*=1-T.ss(.0,1.,(9-np.hypot((xx-346),(yy-150)))/5)*.9*(np.abs((xx-346)-(yy-150))<1.6);c=T.cover(np.ones((H3,W3,3))*np.array([.80,.77,.60]),dirt*.75,(.30,.245,.15));c=T.cover(c,np.exp(-((d-.9)/.35)**2)*.5,(.95,.96,.88));save(np.dstack([c,a]),'weld','RGBA');save(.5+.3*ser*np.exp(-((d-2.4)/1.6)**2),'weldh','L')
weld();plane(q+11,28,350,152,11.6,picture('weld',f'{wk}/t_weld.png',f'{wk}/t_weldh.png',.42,True,strength=.5),4,4)
x0=q+250;slab(rr(x0,-20,96,46,4),14,3,steel,1.0);tube([(x0+6,27,16),(x0+90,27,16)],3.2,steel);tube([(x0+14,20,20),(x0+30,8,22),(x0+66,8,22),(x0+82,20,20)],2.2,zinc)
for i in(12,84):cyl(x0+i,8,17,4.4,1.7,steel,.9);cyl(x0+i,8,18.6,1.6,.5,dark,.2)      # rivets, not screws: nobody takes this apart
# ---------- 2 the radio: aircraft black panel on quarter turn studs, a photo behind a frame, and the earcup hung on it, at 348,196 ----------
X0,Y=348,196;slab([rr(X0,Y+8,380,112,4)],0,6,blk,1.0);lx,ly,lw,lh=X0+8,Y+16,364,96
for P in([(lx+16,ly),(lx+lw-60,ly)],[(lx+16,ly+lh),(lx+lw-48,ly+lh)],[(lx,ly+16),(lx,ly+lh-16)]):tube([(*p,6.0) for p in P],.42,ivory,order=2)   # engraved border, open at the studs
slab([rr(X0+16,Y+23,82,82,2),rr(X0+19,Y+26,76,76,1.4)[::-1]],6,2.4,blk2,.7);slab(rr(X0+19,Y+26,76,76,2),5.4,.8,pit,.2)
for x,y in((X0+8.5,Y+16.5),(X0+8.5,Y+111.5),(X0+104,Y+111.5)):dzus(x,y,5.6,4.6,zinc,dark)
ex,ey=X0+390,Y+58;shell=paint('shell',(.020,.020,.019),.52,chip=.35,scr=.75,dust=.6,oil=.6,seed=9,prim=(.07,.07,.065),bare=(.13,.13,.12),coat=.05);rub=dead('rub',(.014,.014,.013),.62,.75,.2,.45,30)
torus(ex,ey,12,30,10,rub).scale=(.86,1.12,.9);ball(ex,ey,17,31,shell,(.86,1.14,.42));torus(ex,ey,22,22,1.3,shell).scale=(.84,1.14,1);cyl(ex,ey,29,9.5,2.4,shell,1);screw(ex,ey,31.2,4.6,zinc,dark)
for a_ in range(3):slab(rr(ex-10,ey+17+a_*3.2,20,1.5,.7),29.6-a_*.9,1.2,rub,.4)
tube([(ex-6+math.cos(i*1.0)*4.5+i*-.55,ey+34+i*.32,16+math.sin(i*1.0)*4.5) for i in range(70)],1.5,rub)
# ---------- 3 gauges: knots and feet. The needle still turns by 300 km/h and 200 m over 244 degrees, so the figures sit where those values fall ----------
BA='barlow-semi-condensed/package/files/barlow-semi-condensed-latin-600-normal.woff';F=lambda n,z:ImageFont.truetype(f'{wk}/npm/{n}',z)
def dial(n,mx,k,major,minor,med,unit,fs,div=1,red=None,grn=None):
    s=10;D=80*s;im=Image.new('L',(D,D));rd=Image.new('L',(D,D));gr=Image.new('L',(D,D));c=D/2;a0,a1=-122,122;an=lambda v:math.radians(a0+(a1-a0)*v*k/mx)
    def tick(v,r0,r1,w,g):a=an(v);g.line([(c+math.sin(a)*r0*s,c-math.cos(a)*r0*s),(c+math.sin(a)*r1*s,c-math.cos(a)*r1*s)],fill=255,width=int(w*s))
    g=ImageDraw.Draw(im);v=0
    while v*k<=mx+.01:tick(v,37.2,31.4 if v%major==0 else 33 if v%med==0 else 34.6,1.7 if v%major==0 else 1.15 if v%med==0 else .75,g);v+=minor
    v=0;f=F(BA,int(fs*s))
    while v*k<=mx:a=an(v);r=20.6 if v==0 else 22.6 if len(str(v//div))<3 else 20.6;g.text((c+math.sin(a)*r*s,c-math.cos(a)*r*s),str(v//div),font=f,fill=255,anchor='mm');v+=major
    g.text((c,c+25.7*s),unit,font=F('archivo-narrow/package/files/archivo-narrow-latin-700-normal.woff',int(16*s)),fill=255,anchor='mm')
    if red:tick(red,38.6,29.5,2.3,ImageDraw.Draw(rd))
    if grn:ImageDraw.Draw(gr).arc([c-38.4*s,c-38.4*s,c+38.4*s,c+38.4*s],math.degrees(an(grn[0]))-90,math.degrees(an(grn[1]))-90,fill=255,width=int(1.7*s))
    b=np.ones((D,D,3))*np.array([.030,.030,.029]);b*=(1+.25*T.cloud(rng,D,D,26*s,4))[...,None];yy,xx=T.grid(D,D);R=np.hypot(xx-c,yy-c)/s;fl=np.clip(T.cloud(rng,D,D,1.6*s,3)-1.05,0,1)
    for q_,col in((gr,(.16,.42,.20)),(rd,(.80,.10,.05)),(im,(.86,.83,.66))):b=T.cover(b,np.clip(np.asarray(q_.filter(ImageFilter.GaussianBlur(.09*s)),float)/255*(.93+.08*T.cloud(rng,D,D,5*s,3))-fl*1.6,0,1),col)
    b=T.cover(b,T.ss(33,40,R)*T.ss(-.2,.9,yy/D*1.6-.7+.3*T.cloud(rng,D,D,8*s,3))*.30,(.34,.30,.21));p=f'{wk}/t_d{n}.png';Image.fromarray((np.clip(b,0,1)*255).astype('uint8')).resize((D//2,D//2),Image.LANCZOS).save(p);return p
# the crystal: hairlines, a thumb, dust along the lower rim, the street lamp in it
D=800;yy,xx=T.grid(D,D);R=np.hypot(xx-400,yy-400)/10
for n_,o in(('a',0),('b',317)):
    al=.02+T.ss(.3,.85,T.scan('Scratches005','Opacity',D,D,900,(o,o*2)))*.22+T.scan('Fingerprints002','Opacity',D,D,1500,(o*3,o))*.10*T.ss(5,30,R)+T.ss(.35,.9,T.scan('SurfaceImperfections013','Opacity',D,D,900,(o,o)))*(.10+.5*T.ss(26,38,R));arc=np.exp(-((R-33)/2.6)**2)*T.ss(.72,1.,np.cos(np.arctan2(yy-400,xx-400)+2.25));al+=arc*.24;c_=T.cover(np.ones((D,D,3))*np.array([.72,.70,.58]),np.clip(arc*1.3,0,1),(1,.88,.66));save(np.dstack([c_,np.clip(al,0,.8)*(R<38)]),'gl'+n_,'RGBA')
def gauge(x,y,tex_,n):
    c=x+46,y+46;slab(rr(x+2,y+2,88,88,17),0,5,krk,1.4);slab([circ(*c,42),circ(*c,37.5)[::-1]],5,5,blk2,1.5);plane(c[0]-40,c[1]-40,80,80,5.6,picture('d'+n,tex_,None,.72));plane(c[0]-40,c[1]-40,80,80,8.8,picture('gl'+n,f'{wk}/t_gl{n}.png',None,.22,True))
    for sx,sy in((11,11),(81,11),(11,81),(81,81)):screw(x+sx,y+sy,5,4,zinc if (sx,sy)!=(81,81) or n=='b' else steel,dark)
gauge(760,0,dial('spd',300,1.852,50,5,10,'KNOTS',17.,red=150,grn=(0,150)),'a');gauge(856,0,dial('alt',200,.3048,200,20,100,'100 FT',18.5,100,red=50),'b')
nd=dead('nd',(.80,.76,.60),.55,.25,bump=.05);slab([(958,8),(960.4,14),(961.2,52),(961.8,66),(954.2,66),(954.8,52),(955.6,14)],12,1.4,nd,.3);cyl(958,46,11,5.4,3,blk2,.8)
# ---------- 4 the ring over the moving map ----------
cx,cy=1056,86;slab([circ(cx,cy,82,120),circ(cx,cy,73,120)[::-1]],0,8,blk2,2.4,5);slab([circ(cx,cy,75,120),circ(cx,cy,72,120)[::-1]],6,3,zinc,.8)
for i in range(6):
    a_=i/6*math.tau+math.pi/6;screw(cx+math.sin(a_)*77.8,cy-math.cos(a_)*77.8,8,3.1,zinc,dark)
D=146*6;yy,xx=T.grid(D,D);R=np.hypot(xx-D/2,yy-D/2)/6;al=(T.ss(.3,.85,T.scan('Scratches005','Opacity',D,D,1100))*.16+T.scan('Fingerprints002','Opacity',D,D,1700)*.13*T.ss(20,66,R)+T.ss(.35,.9,T.scan('SurfaceImperfections013','Opacity',D,D,1000))*(.05+.55*T.ss(58,72,R))+.20*T.ss(66,73,R));save(np.dstack([np.ones((D,D,3))*np.array([.62,.58,.44]),np.clip(al,0,.8)*(R<72.5)]),'ringg','RGBA');plane(cx-73,cy-73,146,146,4,picture('ringg',f'{wk}/t_ringg.png',None,.4,True))
# ---------- 5 caution caps: off, green, amber, red (52 x 24), then the two masters. Two lamps behind each lens, a mould ridge, dirt in the gap ----------
def lens(kind,w,h,k):
    s=8;W,H=int(w*s),int(h*s);yy,xx=T.grid(W,H);u,v=xx/W,yy/H;C=dict(off=(.060,.060,.050),g=(.115,.36,.15),a=(.98,.40,.004),r=(.86,.012,.006))[kind];b=np.ones((H,W,3))*np.array(C)
    if kind!='off':
        hot=sum(np.exp(-(((u-q)*w/h/.62)**2+((v-.5)/.55)**2)) for q in(.27,.73));b*=(.70+.50*np.clip(hot,0,1.1))[...,None];b=T.cover(b,np.clip(hot-.6,0,1)*.16,(1,.80,.35))
    d=np.minimum(np.minimum(xx,W-xx),np.minimum(yy,H-yy))/s;b*=(1-.55*np.exp(-d/.9))[...,None];b=T.cover(b,np.exp(-d/1.1)*np.clip(.3+.8*T.cloud(rng,W,H,5*s,3),0,1)*.7,(.10,.085,.055));b=T.cover(b,T.ss(.3,.85,T.scan('Scratches005','Opacity',W,H,520,(k*131,k*57)))*.28,np.clip(np.array(C)*1.5+.10,0,1));b*=(1-.28*T.scan('Fingerprints002','Opacity',W,H,900,(k*211,k*97)))[...,None];b*=(1+.05*np.sin(yy/s*2*math.pi/1.6))[...,None];return save(b,f'cap{kind}{k}')
def cap(x,y,w,h,kind,k):
    slab(rr(x,y,w,h,2.4),0,6,blk2,1.1);es=dict(off=0,g=.16,a=.34,r=.42)[kind];p=lens(kind,w-5.2,h-5.2,k);m=picture(f'cap{kind}{k}',p,None,.38,coat=.25)
    if es:N=m.node_tree;b=N.nodes['Principled BSDF'];i=[n for n in N.nodes if n.type=='TEX_IMAGE'][0];N.links.new(i.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=es
    slab(rr(x+2.6,y+2.6,w-5.2,h-5.2,2),5,4.2,dead('cs',(.05,.05,.04),.5),1.2);plane(x+3,y+3,w-6,h-6,9.3,m)
for i,k in enumerate('off g a r'.split()):cap(780+i*58,292,54,26,k,i)
for i,k in enumerate('off r a'.split()):cap(780+i*94,324,90,40,k,i+4)
# ---------- 6 blank panel (nine slices), toggles up and down, counter window ----------
X,Y=780,196;slab(rr(X,Y,120,90,4),0,6,blk,1.0)
for P in([(20,5),(100,5)],[(20,85),(100,85)],[(5,20),(5,70)],[(115,20),(115,70)]):tube([(X+u_,Y+v_,6.0) for u_,v_ in P],.42,ivory,order=2)
for x,y in((9.5,9.5),(110.5,9.5),(9.5,80.5),(110.5,80.5)):dzus(X+x,Y+y,5.6,4.6,zinc,dark)
bat=bare('bat',(.46,.45,.42),.30,.55,.7,seed=3);tip=dead('tip',(.62,.58,.45),.5,.5,bump=.08,seed=2)
def toggle(x,y,up):                                         # MS35058 pattern: keyed washer, hex nut, bat handle; a dab of paint on the end so it is found in the dark
    d=-1 if up else 1;cyl(x,y,1,12,1.2,zinc,.3);cyl(x,y,2,10.4,2.6,zinc,.7,6);cyl(x,y,4,6.4,2.8,bat,.8);slab([(x-2.0,y),(x+2.0,y),(x+4.0,y+d*10),(x+3.4,y+d*14),(x-3.4,y+d*14),(x-4.0,y+d*10)],7,5,bat,1.9);slab([(x-3.9,y+d*10.4),(x+3.9,y+d*10.4),(x+3.5,y+d*14.3),(x-3.5,y+d*14.3)],7.4,5.2,tip,1.7)
def window(x,y,w,h):slab([rr(x,y,w,h,2.4),rr(x+2.5,y+2.5,w-5,h-5,1.2)[::-1]],6,2.6,blk2,.7);slab(rr(x+2.5,y+2.5,w-5,h-5,1.5),5.6,.7,pit,.1)
toggle(925,218,True);toggle(963,208,False);window(984,196,44,24);slab(rr(1034,196,112,34,3),0,6,blk,1.);window(1041,200.5,98,25)
# ---------- 7 key plates: anodised with an engraved rim, corners rubbed bright, and an amber one; a strip of canopy rail with flush rivets ----------
def key(x,y,m,m2):
    slab(rr(x,y,56,44,5),0,7,m,2.0,5);c=rr(x+5,y+4.5,46,34,3);tube([(*p,7.05) for p in c[::2]],.5,m2,True,2)
key(908,236,paint('k1',(.015,.015,.015),.48,chip=.80,scr=.6,dust=.5,oil=.7,seed=12,prim=(.10,.10,.095),bare=(.60,.60,.57)),ivory);key(970,236,paint('k3',(.74,.34,.03),.52,chip=.72,scr=.55,dust=.5,oil=.6,seed=13,prim=(.30,.31,.12)),dark)
slab(rr(348,330,240,30,2),0,4,od,.9)
for i in range(9):cyl(359+i*27.2,336,3.75,2.6,.32,odr,.08,24);torus(359+i*27.2,336,4.02,2.7,.16,dark)
city(A,B,.25);crop=tuple(map(int,sys.argv[5].split(','))) if len(sys.argv)>5 else None;shoot(out,A,B,sc,sm,.1,crop)
