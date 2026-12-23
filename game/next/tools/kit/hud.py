# the kit on the glass: checklist card, radio, gauges, map ring, caution caps, armament panel. python hud.py <work> <out.png> [scale] [samples]
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kitlib import *
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
wk,out=sys.argv[1:3];sc=float(sys.argv[3]) if len(sys.argv)>3 else 2;sm=int(sys.argv[4]) if len(sys.argv)>4 else 40
A,B=1148,380;fresh();rng=np.random.default_rng(3);tx=wk+'/tx/';bl=wk+'/../bl/'
F=lambda n,s:ImageFont.truetype(f'{wk}/npm/{n}',s);GO='archivo-narrow/package/files/archivo-narrow-latin-700-normal.woff';BA='barlow-semi-condensed/package/files/barlow-semi-condensed-latin-600-normal.woff'
od=mat('od',(.10,.115,.068),.55,wear=.55,bump=.25,bs=110,grime=.35);blk=mat('blk',(.022,.023,.021),.58,wear=.5,wcol=(.30,.30,.29),bump=.55,bs=150,grime=.3);blk2=mat('blk2',(.006,.006,.006),.45,wear=.25,bump=.2,bs=90)
steel=mat('steel',(.55,.55,.53),.3,1,bump=.1,bs=40);dark=mat('dark',(.004,.004,.004),.9);zinc=mat('zinc',(.32,.31,.27),.42,1,bump=.25,bs=70);pit=mat('pit',(.003,.003,.003),.7)
# ---------- 1 the card: buff stock in a clear sleeve, amber index tab, the board's spring clip ----------
def paper(name,w,h,col,ring=True):
    s=4;W,H=int(w*s),int(h*s);base=Image.open(glob.glob(bl+'tex/Paper003/*Color*')[0]).convert('L').resize((W,H));p=np.asarray(base,float);p=p/p.mean();yy,xx=np.mgrid[0:H,0:W]/s;a=np.array(col)*(1+(p-1)*.45)[...,None]
    n=np.asarray(Image.fromarray(rng.normal(0,1,(9,20)).astype('float32')).resize((W,H),Image.BICUBIC));a*=(1+n*.022)[...,None]
    if ring:
        r=np.hypot(xx-w*.93,yy-h*.96);q=np.exp(-((r-44)/1.4)**2)*(.5+.5*np.sin(np.arctan2(yy-h*.96,xx-w*.93)*1.5+1));a*=1-q[...,None]*np.array([.16,.26,.40])
    for t in range(5):                                        # thumb marks and fold
        x,y=rng.uniform(0,w),rng.uniform(0,h);a*=1-(np.exp(-(((xx-x)/18)**2+((yy-y)/12)**2))*.06)[...,None]
    d=np.minimum(np.minimum(xx,w-xx),np.minimum(yy,h-yy));a*=(1-.16*np.exp(-d/5))[...,None]
    im=Image.fromarray((np.clip(a,0,1)*255).astype('uint8'));d=ImageDraw.Draw(im);d.rectangle([7*s,7*s,W-7*s,H-7*s],outline=(52,46,36),width=5);im.save(f'{wk}/t_{name}.png');return f'{wk}/t_{name}.png'
card=mat('card',(1,1,1),.8,tex=paper('card',338,140,(1.0,.915,.70)),mapping='UV')
board=mat('board',(.075,.086,.054),.6,wear=.7,bump=.3,bs=80,grime=.4)
slab(rr(8,26,356,158,9),0,5,board,1.6)
# the card slides on its own: tab and sheet, at 0,196
amber=mat('amber',(1,.60,.09),.7,bump=.12,bs=30,grime=.12);slab(rr(9,197,152,40,5),0,1.2,amber,.4)
plane(1,223,338,140,1.6,card,40,20,lambda u,v:.6*math.sin(u*4+1)+1.2*max(0,u-.8)*5*max(0,v-.7))
# sleeve and spring clip, over everything, at 376,0
q=376;vin=mat('vin',(1,1,1),.14,alpha=.06,bump=.10,bs=3.2);plane(q+12,29,348,150,11,vin,60,30,lambda u,v:.9*math.sin(u*9+v*4)*math.sin(v*5)+.5*math.sin(u*23))
weld=mat('weld',(.80,.82,.78),.25,alpha=.30,bump=.6,bs=60);R=lambda i:rr(q+12+i,29+i,348-2*i,150-2*i,7-i*.8);slab([R(0),R(3.6)[::-1]],10.5,1.6,weld,.5)
x0=q+250;slab(rr(x0,-20,96,46,4),14,3,steel,1.2);tube([(x0+6,27,16),(x0+90,27,16)],3.2,steel);tube([(x0+14,20,20),(x0+30,8,22),(x0+66,8,22),(x0+82,20,20)],2.2,zinc)
for i in(12,84):screw(x0+i,8,17,4.2,zinc,dark)
# ---------- 2 the radio: black crinkle plate, photo pocket, and the earcup hung on it, at 348,196 ----------
X0,Y=348,196;slab([rr(X0,Y+8,380,112,6)],0,6,blk,1.8);slab([rr(X0+7,Y+15,366,98,4),rr(X0+8.2,Y+16.2,363.6,95.6,3)[::-1]],5.8,.7,mat('line',(.34,.35,.31),.6),.1,1)
slab([rr(X0+16,Y+23,82,82,3),rr(X0+19,Y+26,76,76,2)[::-1]],6,2.4,blk2,.7);slab(rr(X0+19,Y+26,76,76,2),5.4,.8,pit,.2)
ex,ey=X0+390,Y+58;shell=mat('shell',(.125,.142,.088),.38,wear=.3,bump=.12,bs=60,coat=.15,grime=.3);rub=mat('rub',(.014,.014,.014),.55,bump=.35,bs=26,sheen=.2)
torus(ex,ey,12,30,10,rub).scale=(.86,1.12,.9);ball(ex,ey,18,31,shell,(.86,1.14,.42));torus(ex,ey,23,22,1.5,shell).scale=(.84,1.14,1);cyl(ex,ey,30,9,3,blk2,1);screw(ex,ey,33,5,zinc,dark)
slab(rr(ex-11,ey+17,22,8,2),30,1.6,zinc,.5)
tube([(ex-6+math.cos(i*1.0)*4.5+i*-.55,ey+34+i*.32,16+math.sin(i*1.0)*4.5) for i in range(70)],1.5,rub)
# ---------- 3 gauges ----------
def dial(n,mx,major,minor,lab,unit,red=None):
    s=8;D=80*s;im=Image.new('RGB',(D,D),(9,10,9));d=ImageDraw.Draw(im);c=D/2;a0,a1=-122,122
    def tick(v,l,w,col=(232,228,212)):
        a=math.radians(a0+(a1-a0)*v/mx);d.line([(c+math.sin(a)*37*s,c-math.cos(a)*37*s),(c+math.sin(a)*(37-l)*s,c-math.cos(a)*(37-l)*s)],fill=col,width=w)
    v=0
    while v<=mx:tick(v,3.4,int(.8*s));v+=minor
    v=0;f=F(BA,int(18*s))
    while v<=mx:
        tick(v,6.5,int(1.7*s));a=math.radians(a0+(a1-a0)*v/mx);d.text((c+math.sin(a)*22*s,c-math.cos(a)*22*s),str(lab(v)),font=f,fill=(236,232,216),anchor='mm');v+=major
    if red:
        A0=a0+(a1-a0)*red[0]/mx-90;A1=a0+(a1-a0)*red[1]/mx-90;d.arc([c-39*s,c-39*s,c+39*s,c+39*s],A0,A1,fill=(214,48,24),width=int(2.6*s))
    d.text((c,c+27*s),unit,font=F(BA,int(15.5*s)),fill=(226,221,200),anchor='mm');p=f'{wk}/t_d{n}.png';im.resize((D//2,D//2),Image.LANCZOS).save(p);return p
glass=mat('glass',(1,1,1),.05,alpha=.05)
def gauge(x,y,tex,n):
    c=x+46,y+46;slab(rr(x+2,y+2,88,88,17),0,5,blk,1.6);slab([circ(*c,42),circ(*c,37.5)[::-1]],5,5,blk2,1.5);plane(c[0]-40,c[1]-40,80,80,5.6,mat('d'+n,(1,1,1),.7,tex=tex,mapping='UV'));cyl(*c,8.6,38,.3,glass,0)
    for sx,sy in((11,11),(81,11),(11,81),(81,81)):screw(x+sx,y+sy,5,4,zinc,dark)
gauge(760,0,dial('spd',300,100,20,lambda v:v//100,'KM/H',(250,300)),'a');gauge(856,0,dial('alt',200,100,10,lambda v:v,'M',(0,12)),'b')
nd=mat('nd',(.93,.90,.80),.45,bump=.05);slab([(958,8),(961.2,52),(961.8,66),(954.2,66),(954.8,52)],12,1.4,nd,.3);cyl(958,46,11,5.4,3,blk2,.8)
# ---------- 4 the ring over the moving map, with a heading mark ----------
cx,cy=1056,86;slab([circ(cx,cy,82,120),circ(cx,cy,73,120)[::-1]],0,8,blk2,2.4,5);slab([circ(cx,cy,75,120),circ(cx,cy,72,120)[::-1]],6,3,zinc,.8)
for i in range(6):
    a=i/6*math.tau+math.pi/6;screw(cx+math.sin(a)*77.8,cy-math.cos(a)*77.8,8,3.1,zinc,dark)
# ---------- 5 caution caps: off, green, amber, red (52 x 24), then the two masters ----------
def cap(x,y,w,h,kind,big=False):
    slab(rr(x,y,w,h,3),0,6,blk2,1.3);C={'off':((.020,.018,.013),None,0),'g':((.12,.34,.14),(.05,.42,.10),.16),'a':((.55,.25,.03),(1,.24,.004),.62),'r':((.45,.02,.012),(1,.012,.006),.62)}[kind]
    o=slab(rr(x+2.6,y+2.6,w-5.2,h-5.2,2),5,4.5,mat('c'+kind+str(x),C[0],.35,emit=C[1],es=C[2],bump=.10,bs=30,coat=.3),1.3)
for i,k in enumerate('off g a r'.split()):cap(780+i*58,292,54,26,k)
for i,k in enumerate('off r a'.split()):cap(780+i*94,324,90,40,k)
# ---------- 6 blank panel (nine slices), toggles up and down, counter window ----------
X,Y=780,196;slab(rr(X,Y,120,90,6),0,6,blk,1.8);slab([rr(X+5,Y+5,110,80,4),rr(X+6.1,Y+6.1,107.8,77.8,3)[::-1]],5.8,.7,mat('line2',(.30,.31,.27),.6),.1,1)
for x,y in((13,13),(107,13),(13,77),(107,77)):screw(X+x,Y+y,6,4.6,zinc,dark)
white=mat('white',(.86,.83,.72),.4)
def toggle(x,y,up):
    d=-1 if up else 1;cyl(x,y,1,11,2.4,blk2,.8,6);cyl(x,y,3,7,2.6,zinc,.8);slab([(x-2.2,y),(x+2.2,y),(x+4.2,y+d*10),(x+3.4,y+d*14),(x-3.4,y+d*14),(x-4.2,y+d*10)],7,5,steel,1.8);slab([(x-4.0,y+d*9.4),(x+4.0,y+d*9.4),(x+3.6,y+d*14.4),(x-3.6,y+d*14.4)],7.5,5.6,white,1.6)
def window(x,y,w,h):slab([rr(x,y,w,h,3),rr(x+2.5,y+2.5,w-5,h-5,1.5)[::-1]],6,2.6,blk2,.7);slab(rr(x+2.5,y+2.5,w-5,h-5,1.5),5.6,.7,pit,.1)
toggle(925,218,True);toggle(963,208,False);window(984,196,44,24);slab(rr(1034,196,112,34,4),0,6,blk,1.6);window(1041,200.5,98,25)
# ---------- 7 key plates: black anodised with a raised rim, and an amber one; a strip of canopy rail ----------
def key(x,y,m,m2):slab(rr(x,y,56,44,6),0,7,m,2.4,5);slab([rr(x+4.5,y+4,47,35,4),rr(x+5.7,y+5.2,44.6,32.6,3)[::-1]],6.8,.8,m2,.2)
key(908,236,mat('k1',(.02,.02,.02),.42,wear=.6,wcol=(.5,.5,.47),bump=.18,bs=70,coat=.2),mat('k2',(.72,.70,.62),.6));key(970,236,mat('k3',(1,.50,.05),.45,wear=.45,wcol=(.75,.72,.62),bump=.15,bs=60,coat=.25),mat('k4',(.05,.03,.01),.6))
slab(rr(348,330,240,30,3),0,4,od,1.2)
for i in range(9):cyl(359+i*27.2,336,4,1.9,1,od,.5,20)
city(A,B,.25);crop=tuple(map(int,sys.argv[5].split(','))) if len(sys.argv)>5 else None;shoot(out,A,B,sc,sm,.1,crop)
