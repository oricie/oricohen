# The patches: every design is a list of cloth and thread layers drawn as masks, 100 mm square, 12 px to the mm. Invented units and jokes only.
import math,glob,numpy as np
from PIL import Image,ImageDraw,ImageFont
R=12;N=100*R
C=dict(k='#0d0e10',nv='#16203a',bl='#23417a',cy='#2f9fb0',od='#3c4427',gn='#2f6a3c',am='#f0a02c',ye='#f2cc3a',re='#c42a1c',dr='#7c1712',wh='#eee8d6',gr='#8b8f8c',br='#6b4022',bf='#d2b27a',pk='#d89a86',or_='#dd6a20',st='#4d565c')
rgb=lambda h:tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in(1,3,5))
class D:
    wk=''
    def __init__(s,shape,ground,edge,twill=True):s.shape=shape;s.ground=ground;s.edge=edge;s.twill=twill;s.L=[]
    def layer(s,col,ang=0,h=.5,pitch=.40,split=0):
        im=Image.new('L',(N,N),0);d=ImageDraw.Draw(im);s.L.append([im,col,ang,h,pitch,split]);return d
def font(n,sz):
    m=dict(b='archivo-narrow/package/files/archivo-narrow-latin-700-normal.woff',s='stardos-stencil/package/files/stardos-stencil-latin-700-normal.woff',h='covered-by-your-grace/package/files/covered-by-your-grace-latin-400-normal.woff')
    p=D.wk+'/npm/'+m[n] if n in m else glob.glob(D.wk+'/../bl/f/fontsource-noto-serif-jp-*/package/files/noto-serif-jp-japanese-900-normal.woff')[0]
    return ImageFont.truetype(p,int(sz*R))
mm=lambda P:[(x*R,y*R) for x,y in P]
def poly(d,P,f=255):d.polygon(mm(P),fill=f)
def line(d,P,w,f=255):
    d.line(mm(P),fill=f,width=int(w*R),joint='curve')
    for x,y in P:d.ellipse([(x-w/2)*R,(y-w/2)*R,(x+w/2)*R,(y+w/2)*R],fill=f)
def disc(d,x,y,r,f=255,ry=None):ry=ry or r;d.ellipse([(x-r)*R,(y-ry)*R,(x+r)*R,(y+ry)*R],fill=f)
def ring(d,x,y,r,w,a0=0,a1=360):d.arc([(x-r)*R,(y-r)*R,(x+r)*R,(y+r)*R],a0,a1,fill=255,width=int(w*R))
def text(d,t,x,y,sz,f='b',sp=.6,f_=255,rot=0):
    F=font(f,sz);w=sum(F.getlength(c)/R+sp for c in t)-sp;im=Image.new('L',(N,N),0);q=ImageDraw.Draw(im);X=50-w/2
    for c in t:q.text((X*R,50*R),c,font=F,fill=255,anchor='lm',stroke_width=2);X+=F.getlength(c)/R+sp
    im=im.rotate(rot,resample=Image.BICUBIC,translate=(int((x-50)*R),int((y-50)*R)));d._image.paste(f_,(0,0),im)
def arc(d,t,r,sz,top=True,cx=50,cy=50,f='b',sp=.9,off=0):
    F=font(f,sz);w=[F.getlength(c)/R+sp for c in t];tot=sum(w);a=-tot/2/r
    for c,q in zip(t,w):
        m=a+q/2/r;a+=q/r;th=m if top else -m;ch=Image.new('L',(int(sz*2.4*R),)*2,0);ImageDraw.Draw(ch).text((ch.width/2,ch.height/2),c,font=F,fill=255,anchor='mm',stroke_width=2)
        ch=ch.rotate(-math.degrees(th),resample=Image.BICUBIC);X=cx+math.sin(m+off)*r;Y=cy+(-1 if top else 1)*math.cos(th+off)*r;d._image.paste(255,(int(X*R-ch.width/2),int(Y*R-ch.height/2)),ch)
circle=lambda r=46,cx=50,cy=50,n=360:[(cx+r*math.cos(i/n*math.tau),cy+r*math.sin(i/n*math.tau)) for i in range(n)]
def rrect(x0,y0,x1,y1,r=5):
    P=[]
    for cx,cy,a0 in((x1-r,y0+r,-90),(x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180)):P+=[(cx+r*math.cos(math.radians(a0+k*9)),cy+r*math.sin(math.radians(a0+k*9))) for k in range(11)]
    return P
def smooth(P,n=24):
    O=[];m=len(P)
    for i in range(m):
        a,b,c,d=[np.array(P[(i+k)%m],float) for k in(-1,0,1,2)]
        for j in range(n):t=j/n;O.append(tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)))
    return O
def shield():return [(10,8)]+[(10+80*t,8+math.sin(t*math.pi)*3) for t in np.linspace(.02,.98,30)]+[(90,8)]+[(90-40*(1-math.cos(t*math.pi/2)),50+46*math.sin(t*math.pi/2)) for t in np.linspace(0,1,40)]+[(50-40*math.sin(t*math.pi/2),96-46*(1-math.cos(t*math.pi/2))) for t in np.linspace(0,1,40)]
# an attack helicopter from the side, nose right, about 60 wide around x,y
def heli(d,x,y,k=1.,rot=0,rotor=True):
    c,s=math.cos(rot),math.sin(rot);T=lambda P:[(x+(a*c-b*s)*k,y+(a*s+b*c)*k) for a,b in P]
    # stepped canopy for two in a row, engine on the shoulder, chin gun, tail wheel at the very end
    poly(d,T([(27,3),(27.5,6),(23,8.5),(6,8.5),(-2,6.4),(-9,3.6),(-32,1),(-34.4,-1),(-38,-12),(-33.8,-12),(-29.5,-3),(-9,-4),(-7,-8),(3,-8.8),(6,-6.4),(9.4,-6.8),(12.4,-3.6),(15.6,-3.6),(18.6,-.4),(23,.6)]));poly(d,T([(-3,8),(8,8),(8,11.6),(-3,11.6)]));poly(d,T([(15,8),(17.5,8),(26.5,12.2),(25.8,13.8)]))
    line(d,T([(11.4,8),(10,13)]),1.5*k);disc(d,*T([(10,14.2)])[0],2.7*k);line(d,T([(-31.5,0),(-33.4,5)]),1.1*k);disc(d,*T([(-33.7,6)])[0],1.7*k);line(d,T([(-38.5,-17),(-34,-6)]),1.1*k)
    if rotor:poly(d,T([(-33,-13.2),(2,-14.9),(37,-13.2),(37,-11.9),(2,-13.1),(-33,-11.9)]));poly(d,T([(.4,-13.6),(3.6,-13.6),(4.4,-8),(-.4,-8)]));disc(d,*T([(2,-14.4)])[0],1.5*k)
def star(d,x,y,r,n=5,q=.42,a0=0):poly(d,[(x+math.sin(a0+i*math.pi/n)*r*(1 if i%2==0 else q),y-math.cos(a0+i*math.pi/n)*r*(1 if i%2==0 else q)) for i in range(2*n)])
P={}
def reg(k):
    def w(f):P[k]=f;return f
    return w
c=C
def names(p,t,b,col=c['wh'],sz=8.6,r=37.5,bs=None):
    d=p.layer(col,0,.65);arc(d,t,r,sz);arc(d,b,r+1,bs or sz,False)
@reg('s1')
def _():
    p=D(circle(),c['nv'],c['am']);d=p.layer(c['bl'],90,.3,.42,4);disc(d,50,50,30);d=p.layer(c['ye'],20,.45);disc(d,64,38,9)
    d=p.layer(c['k'],0,.6);heli(d,49,38,.66);d=p.layer(c['wh'],0,.7);line(d,[(50,44),(50,56)],1.1);d=p.layer(c['or_'],0,.75);disc(d,50,58,3.2);poly(d,[(46,61),(54,61),(55,70),(52.5,78),(50,71),(47.5,78),(45,70)]);line(d,[(47,63),(43,56)],2);line(d,[(53,63),(57,56)],2)
    names(p,'DUSTY','FIRST ONE UP',c['am'],10,37.5,7.6);return p
@reg('s2')
def _():
    p=D(circle(),c['dr'],c['wh']);d=p.layer(c['re'],90,.3,.42,4);disc(d,50,50,29)
    d=p.layer(c['wh'],0,.4)
    for x in(41,50,59):line(d,[(x+2.6*math.sin(t*1.1),46-t*2.4) for t in range(9)],1.7)
    d=p.layer(c['ye'],90,.6);[line(d,[(34+i*4,53),(36+i*4,49),(38+i*4,53)],1.6) for i in range(8)]
    d=p.layer(c['nv'],0,.7);d.pieslice([29*R,32*R,71*R,74*R],0,180,fill=255);poly(d,[(43,73),(57,73),(58,77),(42,77)]);d=p.layer(c['wh'],0,.8);poly(d,[(30,55),(70,55),(69.4,58),(30.6,58)])
    d=p.layer(c['bf'],45,.9);line(d,[(56,55),(76,33)],1.6);line(d,[(60,55),(79,36)],1.6);names(p,'TWELVE BOWLS','NO RECEIPT',c['wh'],8.2,37.5,8.2);return p
@reg('s3')
def _():
    p=D(shield(),c['od'],c['ye']);d=p.layer(c['nv'],90,.3,.42,4);poly(d,[(15,28),(85,28),(83,60),(17,60)]);d=p.layer(c['ye'],30,.8);poly(d,[(55,22),(38,50),(49,50),(42,74),(66,42),(54,42),(64,22)])
    d=p.layer(c['k'],0,.7);poly(d,[(17,60),(17,54),(29,54),(29,48),(37,48),(37,60)]);poly(d,[(66,60),(66,52),(76,52),(76,57),(83,57),(83,60)])
    d=p.layer(c['br'],0,.95);poly(d,smooth([(50,81),(43,77.5),(34,80),(31,85),(37,84),(43,87),(50,84.5),(57,87),(63,84),(69,85),(66,80),(57,77.5)]));d=p.layer(c['wh'],0,.7);text(d,'SPARKS',50,18,11);text(d,'ROOF DUTY',50,68.5,7.4);return p
@reg('s4')
def _():
    p=D(circle(),c['nv'],c['cy']);d=p.layer(c['bl'],90,.3,.42,4);disc(d,50,50,29);d=p.layer(c['re'],0,.7);line(d,[(40,76),(50,38)],2);line(d,[(60,76),(50,38)],2);line(d,[(43,65),(57,65)],1.6);line(d,[(46,54),(54,54)],1.5);line(d,[(43,65),(56,54)],1.1);line(d,[(57,65),(45,54)],1.1);d=p.layer(c['ye'],0,.8);disc(d,50,36,3.2)
    d=p.layer(c['cy'],45,.6)
    for r in(9,15,21):ring(d,50,36,r,1.8,-38,38);ring(d,50,36,r,1.8,142,218)
    names(p,'DENKI-DO','TALL AERIAL',c['wh']);return p
@reg('s5')
def _():
    p=D(circle(),c['k'],c['re']);d=p.layer(c['ye'],90,.25,.42,5);poly(d,[(26,24),(34,20),(60,79),(40,79)]);poly(d,[(74,24),(66,20),(40,79),(60,79)])
    d=p.layer(c['wh'],20,.75);poly(d,smooth([(36,40),(26,38),(20,28),(23,42),(34,48)]));poly(d,smooth([(64,40),(74,38),(80,28),(77,42),(66,48)]));d=p.layer(c['br'],90,.8);poly(d,smooth([(36,37),(64,37),(66,48),(60,62),(57,72),(50,75),(43,72),(40,62),(34,48)]));d=p.layer(c['bf'],0,.95);disc(d,50,68,8.5,ry=6)
    d=p.layer(c['re'],0,1.1);poly(d,smooth([(50,60),(42,58),(32,63),(29,58),(31,68),(42,67),(50,64),(58,67),(69,68),(71,58),(68,63),(58,58)]));d=p.layer(c['k'],0,1.);disc(d,43,48,2.4);disc(d,57,48,2.4);disc(d,46.5,70,1.4);disc(d,53.5,70,1.4);names(p,'BULL','LIGHTS OUT',c['wh'],9.4);return p
@reg('s6')
def _():
    p=D(circle(),c['gn'],c['ye']);d=p.layer(c['wh'],10,.6)
    for s in(-1,1):
        for i in range(4):poly(d,[(50+s*18,46+i*5),(50+s*(37-i*3),40+i*6),(50+s*(36-i*3),44+i*6),(50+s*18,50+i*5)])
    d=p.layer(c['ye'],0,.75);poly(d,smooth([(36,48),(40,38),(60,38),(64,48),(68,52),(68,62),(32,62),(32,52)]));d=p.layer(c['nv'],0,.9);poly(d,[(39,48),(42,40.5),(58,40.5),(61,48)]);d=p.layer(c['k'],0,.95);poly(d,[(42,53),(58,53),(57,58),(43,58)]);poly(d,[(33,62),(41,62),(41,67),(33,67)]);poly(d,[(59,62),(67,62),(67,67),(59,67)]);d=p.layer(c['wh'],0,1.);disc(d,36.5,54.5,2.6);disc(d,63.5,54.5,2.6);d=p.layer(c['re'],0,1.);poly(d,[(43,33),(57,33),(57,38),(43,38)])
    names(p,'NIGHT SHIFT','METER RUNNING',c['wh'],8.6,37.5,7.4);return p
@reg('s7')
def _():
    p=D(circle(),c['wh'],c['re']);d=p.layer(c['gn'],0,.6);line(d,[(50,56),(49,70),(52,80)],2.4);poly(d,smooth([(50,68),(40,60),(32,63),(38,70)]));poly(d,smooth([(51,72),(60,64),(69,66),(62,74)]))
    d=p.layer(c['re'],30,.8);[disc(d,50+math.sin(a)*8.5,43-math.cos(a)*8.5,8.4) for a in np.linspace(0,math.tau,6)[:-1]];d=p.layer(c['dr'],60,1.);[ring(d,50,43,r,1.5,a,a+230) for r,a in((12,20),(8.2,150),(4.6,280))];disc(d,50,43,1.6);d=p.layer(c['nv'],0,.8)
    for x,y in((27,40),(74,38)):disc(d,x,y+7,2.6,ry=2);line(d,[(x+2,y+7),(x+2,y-3)],1.1);line(d,[(x+2,y-3),(x+6,y-1)],1.6)
    names(p,'ROSIE','STILL SINGING',c['nv'],9.4,37.5,8);return p
@reg('s8')
def _():
    p=D(circle(),c['k'],c['am']);d=p.layer(c['re'],0,.6);text(d,'龍',50,50,50,'jp');d=p.layer(c['am'],45,1.1,.42,5);line(d,[(24,70),(76,30)],3.4);d=p.layer(c['wh'],0,1.2);ring(d,41.5,49,7.4,2);ring(d,59,49,7.4,2);line(d,[(48.5,48),(52,48)],1.7);names(p,'DRAGON DOWN','DOC SAW A BLUR',c['am'],8.4,37.5,7.2);return p
@reg('GENZO')
def _():
    p=D(rrect(6,18,94,82,3),c['nv'],c['nv']);d=p.layer(c['wh'],0,.6);text(d,'麺',30,49,31,'jp');d=p.layer(c['re'],0,.6);disc(d,69,44,14);d=p.layer(c['wh'],0,.8);text(d,'12',69,44,15);text(d,'SOUP COURIER',50,73.5,8.4);return p
@reg('KEN')
def _():
    p=D(rrect(6,20,94,80,9),c['ye'],c['k']);d=p.layer(c['k'],0,.55);[poly(d,[(9+i*6,24+(i%2)*5),(15+i*6,24+(i%2)*5),(15+i*6,29+(i%2)*5),(9+i*6,29+(i%2)*5)]) for i in range(14)];text(d,'SASAKI TAXI',50,45,12);d=p.layer(c['re'],0,.6);text(d,'¥48,200',50,58,11);d=p.layer(c['k'],0,.55);text(d,'PAID IN FULL',50,70.5,8.6);return p
@reg('MINA')
def _():
    p=D(rrect(12,10,88,90,8),c['cy'],c['wh']);d=p.layer(c['k'],0,.5);poly(d,rrect(24,34,76,66,3));d=p.layer(c['ye'],0,.65);poly(d,rrect(50,39,72,46,1));d=p.layer(c['gr'],45,.65);disc(d,37,50,10);d=p.layer(c['k'],45,.8);[ring(d,37,50,r,1.1) for r in(7,4)];d=p.layer(c['wh'],0,.7);disc(d,55,56,3.6);disc(d,66,56,3.6);line(d,[(70,34),(80,16)],1.2);text(d,'水野ラジオ',44,24,9.4,'jp',.4);text(d,'HEARS ALL',50,77.5,9.4,'b',.5);return p
@reg('SAYO')
def _():
    p=D(circle(45),c['wh'],c['re']);d=p.layer(c['re'],0,.6);poly(d,smooth([(18,30),(35,33),(65,33),(82,30),(81,36),(66,38.5),(34,38.5),(19,36)]));poly(d,[(26,43),(74,43),(74,47),(26,47)]);poly(d,[(31,38),(36,38),(35,72),(29,72)]);poly(d,[(64,38),(69,38),(71,72),(65,72)]);d=p.layer(c['bf'],0,.75);poly(d,smooth([(50,48),(57,53),(59,64),(63,68),(37,68),(41,64),(43,53)]));disc(d,50,70,2.6);d=p.layer(c['nv'],0,.65);arc(d,'NOT ONE SHOT',36.5,7.6,False);arc(d,'SAYO',36,8.4);return p
@reg('KURODA')
def _():
    p=D([(50,4),(96,50),(50,96),(4,50)],c['ye'],c['k']);d=p.layer(c['k'],0,.55);poly(d,[(27,37),(73,37),(73,42),(53,42),(53,53),(73,53),(73,58),(27,58),(27,53),(47,53),(47,42),(27,42)]);line(d,[(50,38),(50,26)],1.4);line(d,[(50,26),(38,38)],1.1);line(d,[(50,26),(62,38)],1.1);text(d,'TOWER',50,67.5,9,'b',.4);d=p.layer(c['re'],0,.6);text(d,'9',50,78.5,11,'b',.3);return p
@reg('ONIZUKA')
def _():
    p=D(circle(45),c['re'],c['ye']);d=p.layer(c['ye'],45,.7);[disc(d,50+math.sin(a)*24,50-math.cos(a)*24,4.4) for a in np.linspace(0,math.tau,13)[:-1]];d=p.layer(c['wh'],45,.8);[disc(d,49+math.sin(a)*24,48.8-math.cos(a)*24,1.3) for a in np.linspace(0,math.tau,13)[:-1]];d=p.layer(c['gr'],45,.7);disc(d,50,50,17);d=p.layer(c['wh'],45,.85);disc(d,44,43,3.6);d=p.layer(c['k'],0,.95);text(d,'玉',50.5,51,21,'jp');names(p,'PACHINKO','WE NEVER MET',c['ye'],8.2,36);return p
def shell(d,x,y,k,rot):
    a,b=math.cos(rot),math.sin(rot);poly(d,[(x+(u*a-v*b)*k,y+(u*b+v*a)*k) for u,v in((-3.6,18),(3.6,18),(3.6,-4),(3,-8),(3,-12),(1.2,-20),(-1.2,-20),(-3,-12),(-3,-8),(-3.6,-4))])
@reg('w1')
def _():
    p=D(shield(),c['k'],c['am']);d=p.layer(c['am'],0,.7);shell(d,31,51,1.1,-.32);shell(d,69,51,1.1,.32);shell(d,50,51,1.2,0);d=p.layer(c['br'],0,.75);[line(d,[(x-4.2*math.cos(r),y-4.2*math.sin(r)),(x+4.2*math.cos(r),y+4.2*math.sin(r))],1.6) for x,y,r in((50,67,0),(35.6,66,-.32),(64.4,66,.32))];d=p.layer(c['wh'],0,.7);text(d,'CHAIN GANG',50,19,9.6);text(d,'30 MM',50,78,8.4);return p
@reg('w2')
def _():
    p=D([(50,5),(95,88),(5,88)],c['re'],c['wh']);d=p.layer(c['wh'],90,.7)
    for x,y in((38,54),(50,46),(62,54)):poly(d,[(x,y-16),(x+2.8,y-9),(x+2.8,y+10),(x+6,y+16),(x-6,y+16),(x-2.8,y+10),(x-2.8,y-9)])
    d=p.layer(c['am'],90,.6);[poly(d,[(x-2.6,y+16),(x+2.6,y+16),(x,y+25)]) for x,y in((38,50),(50,44),(62,50))];d=p.layer(c['wh'],0,.7);text(d,'BY THE FOUR',50,81,8.6);return p
@reg('w3')
def _():
    p=D(circle(45),c['od'],c['k']);d=p.layer(c['am'],45,.5,.42,4);poly(d,[(16,70),(50,42),(56,48),(24,76)]);d=p.layer(c['re'],45,.6);poly(d,[(28,66),(50,46),(54,50),(34,70)]);d=p.layer(c['k'],45,.8);poly(d,[(46,46),(68,26),(75,24),(73,31),(53,53)]);poly(d,[(47,41),(43,52),(50,49)]);poly(d,[(59,53),(48,57),(51,50)]);names(p,'LONG ARM','LOCK THEN KNOCK',c['wh'],8.8,36,7);return p
@reg('w4')
def _():
    p=D(rrect(8,12,92,88,4),c['bf'],c['br']);d=p.layer(c['st'],45,.75)
    for s in(-1,1):
        Q=[(-15,-23),(-9,-27),(-8,-25.5),(-10.6,-23.6),(12,16),(15,24),(8.4,18.6),(-13,-21.6),(-14,-20.8)];poly(d,[(50+s*x*1.1,46+y*.95) for x,y in Q])
    d=p.layer(c['br'],0,.6);text(d,'HARDWARE',50,20.5,10.4);text(d,'WE DELIVER',50,79.5,9.2,'b',.5);return p
@reg('w5')
def _():
    p=D(circle(45),c['nv'],c['re'])
    for col,n,r0,r1,w,o in((c['re'],16,12,28,1.7,0),(c['ye'],16,8,22,1.5,.196),(c['cy'],8,4,14,1.5,0)):
        d=p.layer(col,60,.7)
        for i in range(n):a=o+i/n*math.tau;line(d,[(50+math.sin(a)*r0,50-math.cos(a)*r0),(50+math.sin(a)*r1,50-math.cos(a)*r1)],w);disc(d,50+math.sin(a)*r1,50-math.cos(a)*r1,w*.95)
    names(p,'HANABI','LOOK UP, SIR',c['wh'],8.8,36.5);return p
@reg('land')
def _():
    p=D(rrect(5,14,95,86,14),c['or_'],c['k']);d=p.layer(c['br'],0,.4,.42,4);poly(d,[(9,66),(91,66),(91,71),(9,71)]);d=p.layer(c['k'],0,.7);heli(d,48,49,.74,.36,False);line(d,[(38,28),(47,36),(58,27)],1.8);line(d,[(66,30),(78,24)],1.8);d=p.layer(c['ye'],0,.8);star(d,77,53,6);star(d,86,43,4);star(d,28,33,3.6);d=p.layer(c['wh'],0,.75);text(d,'WORST LANDING',50,21,8.4);text(d,'ALL WHEELS FOUND',50,78,7.4);return p
@reg('coffee')
def _():
    p=D(circle(45),c['bf'],c['br']);d=p.layer(c['gn'],0,.7);poly(d,smooth([(32,44),(62,44),(61,60),(56,69),(38,69),(33,60)]));ring(d,64,54,8,3.4,-80,100);d=p.layer(c['br'],0,.85);disc(d,47,45,14.4,ry=3.4);d=p.layer(c['wh'],0,.6);[line(d,[(x+2*math.sin(t*1.2),39-t*2) for t in range(7)],1.6) for x in(41,48,55)];names(p,'FIFTH CUP','STILL AWAKE, SIR',c['br'],8.6,36.5,7.2);return p
@reg('bridge')
def _():
    p=D(rrect(4,20,96,80,30),c['cy'],c['wh']);d=p.layer(c['gr'],90,.55,.42,4);poly(d,[(9,34),(91,34),(91,41),(9,41)]);poly(d,[(18,41),(25,41),(25,66),(18,66)]);poly(d,[(75,41),(82,41),(82,66),(75,66)]);d=p.layer(c['k'],0,.7);heli(d,49,57,.52);d=p.layer(c['nv'],0,.6);text(d,'UNDER IT',50,28,8.2,'b',.5);text(d,'NOT OVER',50,72,8.2,'b',.5);return p
@reg('quiet')
def _():
    p=D(circle(45),c['nv'],c['gr']);d=p.layer(c['ye'],30,.6);disc(d,50,49,19);disc(d,59,44,17,0);d=p.layer(c['wh'],0,.6);text(d,'Z',63,52,10);text(d,'Z',70,43,8);text(d,'Z',75,35,6);names(p,'NOT A SHOT','NOBODY SAW',c['wh'],8.4,36.5,8.4);return p
@reg('loud')
def _():
    p=D(circle(45),c['ye'],c['re']);d=p.layer(c['re'],0,.6);disc(d,38,34,7);disc(d,62,34,7);line(d,[(36,68),(40,62)],3);line(d,[(64,68),(60,62)],3);disc(d,50,50,18);d=p.layer(c['wh'],90,.8);disc(d,50,50,13.6);d=p.layer(c['k'],0,.95);line(d,[(50,50),(50,40.5)],2);line(d,[(50,50),(57,53)],2);d=p.layer(c['k'],0,.6);line(d,[(23,44),(18,42)],1.8);line(d,[(23,52),(17,53)],1.8);line(d,[(77,44),(82,42)],1.8);line(d,[(77,52),(83,53)],1.8);names(p,'WOKE THE BLOCK','SUMIMASEN',c['k'],7.8,37,8);return p
@reg('raven')
def _():
    p=D(circle(),c['od'],c['k']);d=p.layer(c['am'],20,.4,.42,4);disc(d,56,44,20);d=p.layer(c['k'],25,.85)
    poly(d,[(21,49),(27.5,44.6),(33,42),(38,42.6),(43,45.5),(52,48),(61,51.5),(77,56),(80,59.5),(75,59.6),(77,63),(71,61.4),(70,64),(60,60),(50,59.5),(42,57.5),(36,53.5),(31.5,50.4),(27,50)])
    poly(d,[(41,47),(45,34),(52,26),(61,20.5),(59.5,24.5),(68,22.5),(64.5,27),(73,26.5),(68,31),(76,31.8),(69.5,35.4),(76,38),(68,40),(71,43.5),(63,45),(60,54),(48,55)]);poly(d,[(38,45),(33.5,34),(34,25.5),(37,28.5),(38.5,23.5),(41,28),(43.5,24.5),(44.4,31),(42.8,38),(43.5,46)]);d=p.layer(c['wh'],0,1.);disc(d,33.6,45.6,1.1);names(p,'RAVEN 2-1','ZAMA',c['wh'],9.6);return p
@reg('tnf')
def _():
    p=D(shield(),c['k'],c['re']);d=p.layer(c['nv'],90,.3,.42,4);poly(d,[(15,28),(85,28),(83,62),(72,78),(50,90),(28,78),(17,62)]);d=p.layer(c['ye'],30,.5);disc(d,34,44,11);d=p.layer(c['re'],0,.6);poly(d,[(66,30),(68,30),(71,52),(77,72),(72.5,74),(67,60),(61.5,79),(57,81),(63,52)]);d=p.layer(c['wh'],0,.85);heli(d,42,58,.56);d=p.layer(c['wh'],0,.65);text(d,'NIGHT FLIERS',50,18.5,9.6,'b',.4);text(d,'東京',49,78,9,'jp');return p
