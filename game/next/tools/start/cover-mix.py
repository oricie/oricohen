# THE COVER, put together: street + the fire's light on the walls + fire + aircraft + sparks + bloom + grade, the left side dark for the words.
#   python tools/start/cover-mix.py <plate.png> <fire.npy> <craft.png> <out.webp|png> [width=1920]
# The picture of the game was made with (B = a work folder outside the repo):
#   node tools/start/cover.js B/big 700:14:-511:760:21:-618:46:4 w=1280 d=1.5;  python tools/start/fireball.py B 208 .4,.65,.95,1.3
#   python tools/start/cover.py craft B/big_0.png B/c.png 128 1920
#   python tools/start/cover.py fire B/big_0.png B/f.png 40 1280 'B/ball2.vdb:12,51,-12,62,0:6,3,50,.08;B/ball1.vdb:16,46,-9,40,130:6,3,13,.15;B/ball3.vdb:13,59,1,74,70:9,3,12,.10'
#   python tools/start/cover-mix.py B/big_0.png B/f.npy B/c.png assets/start.webp
import sys,json,math,random,numpy as np
from PIL import Image,ImageDraw,ImageFilter
PL,FI,CR,OUT=sys.argv[1:5];W=int(sys.argv[5]) if len(sys.argv)>5 else 1920;H=W*9//16;E=np.float32;K=W/1920
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4).astype(E)
enc=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-9,None)**(1/2.4)-.055)
def fit(a):   # any float picture to the size of the cover
    return np.stack([np.asarray(Image.fromarray(a[...,i].astype(E)).resize((W,H),Image.LANCZOS)) for i in range(a.shape[2])],2)
def blur(a,s):   # wide blurs are made small first
    f=max(1,int(s/4));w,h=max(8,W//f),max(8,H//f);out=[]
    for i in range(a.shape[2]):
        c=np.asarray(Image.fromarray(a[...,i].astype(E)).resize((w,h),Image.BOX));r=s*w/W;n=int(r*3)+1;k=np.exp(-.5*(np.arange(-n,n+1)/r)**2);k/=k.sum()
        for ax in(0,1):
            p=[(0,0),(0,0)];p[ax]=(n,n);q=np.pad(c,p,mode='edge');c=sum(k[j]*(q[j:j+c.shape[0]] if ax==0 else q[:,j:j+c.shape[1]]) for j in range(2*n+1))
        out.append(np.asarray(Image.fromarray(c.astype(E)).resize((W,H),Image.BICUBIC)))
    return np.stack(out,2)
rd=lambda p,m:np.asarray(Image.open(p).convert(m).resize((W,H),Image.LANCZOS)).astype(E)/255
y,x=np.mgrid[0:H,0:W].astype(E);x/=W;y/=W          # both in widths
lum=lambda a:a@np.array([.25,.65,.10],E)
info=json.load(open(CR.rsplit('.',1)[0]+'.json'))
# ---- the street, night first
p=lin(rd(PL,'RGB'));g=lum(p)[...,None];p=p*.62*np.array([.86,1.0,1.10],E)+.10*np.maximum(p-.25,0)
# ---- the fire: scene light to film, orange to yellow to white
f=np.clip(fit(np.load(FI).astype(E)),0,None);fa=np.clip(f[...,3],0,1);c=f[...,:3]*np.array([1.0,.64,.40],E);c=1-np.exp(-c*1.75);fl=c*np.array([1.0,1.0,1.0],E)
hot=np.clip(lum(f[...,:3]),0,4);ys,xs=y[hot>.35],x[hot>.35];w=hot[hot>.35];cx,cy=((xs*w).sum()/w.sum(),(ys*w).sum()/w.sum()) if w.size else(.78,.36);print('fire centre',round(float(cx),3),round(float(cy*W/H),3))
r=np.sqrt((x-cx)**2+((y-cy)*1.1)**2);glow=(np.exp(-(r/.13)**2)*1.8+np.exp(-(r/.32)**2)*1.1)[...,None]
alb=np.clip(blur(np.minimum(p,.30),1.2*K)**.75,0,.6);p=p+alb*glow*np.array([1.0,.40,.12],E)*1.5
im=p*(1-fa[...,None])+fl
# the fire in the damp road: its picture turned over at the foot of the street, drawn out downwards
yh=.70;src=np.clip((yh-(np.arange(H)/H-yh)*1.7)*H,0,H-1).astype(int);rf=blur(fl,16*K)[src];road=np.clip((y*W/H-yh)/.05,0,1)*np.clip(1-np.abs(x-.62-.10*(y*W/H-yh))/(.05+.62*np.clip(y*W/H-yh,0,1)),0,1)**.6
im=im+rf*(road*(.10+1.3*np.clip(lum(p),0,.25)))[...,None]
# ---- sparks and pieces thrown out of it
random.seed(9);Q=2;L=Image.new('RGB',(W*Q,H*Q));d=ImageDraw.Draw(L);B=Image.new('L',(W*Q,H*Q));db=ImageDraw.Draw(B)
for i in range(230):
    a=random.uniform(0,2*math.pi);sp=random.uniform(.05,.36)*random.random()**.35;vx,vy=math.cos(a)*sp*1.25,math.sin(a)*sp-.09;t=random.uniform(.45,1.0);g0=.20;l=random.uniform(.012,.045)
    if cx+vx*t<.44:continue
    h=random.random()**1.4;b=random.random()*.6+.4;w=Q*K*random.choice([1,1,1.4,1.8,2.8]);n=9   # thin and dim at the tail, white at the head
    for j in range(n):
        q=[((cx+vx*u)*W*Q,(cy+vy*u+g0*u*u)*W*Q) for u in(t-l*3*(1-j/n),t-l*3*(1-(j+1)/n))];e=b*((j+1)/n)**1.2;d.line(q,fill=(int(255*e),int((110+120*h)*e),int((35+140*h)*e)),width=max(1,round(w*(.6+.6*j/n))))
for i in range(34):
    a=random.uniform(math.pi,2*math.pi);sp=random.uniform(.12,.30);t=random.uniform(.6,1);px,py=cx+math.cos(a)*sp*t*1.1,cy+math.sin(a)*sp*t+.1*t*t;q=random.uniform(.0008,.0030);k=random.uniform(0,6)
    db.polygon([((px+math.cos(k+j)*q*random.uniform(.5,1.2))*W*Q,(py+math.sin(k+j)*q*random.uniform(.4,1))*W*Q) for j in(0,1.3,2.4,3.6,5)],fill=250)
sk=lin(np.asarray(L.resize((W,H),Image.LANCZOS)).astype(E)/255);bt=np.asarray(B.resize((W,H),Image.LANCZOS)).astype(E)[...,None]/255
im=im*(1-bt)+bt*np.array([.010,.006,.005],E);far=4.5*(sk+blur(sk,3*K)*.6)
im=im+far
# ---- the light that spills over the lens behind the aircraft, then the aircraft
im=im+blur(np.maximum(im-.55,0),28*K)*.55
a=rd(CR,'RGBA');al=a[...,3:];cr=lin(a[...,:3])*1.15;im=im*(1-al)+cr*al
# flame of the missile, sharp core
m=info['nozzle'];mx,my=m[0]/100,m[1]/100*H/W;rm=np.sqrt((x-mx)**2+(y-my)**2);im=im+(np.exp(-(rm/.0045)**2)*2.2+np.exp(-(rm/.020)**2)*.30+np.exp(-(rm/.07)**2)*.05)[...,None]*np.array([1,.66,.32],E)
# ---- bloom
hi=np.maximum(im-.62,0);im=im+blur(hi,6*K)*.28+blur(hi,30*K)*.26+blur(hi,110*K)*.24
# ---- calm and dark on the left, the edges fall away
s=np.clip((x-.20)/(.60-.20),0,1);s=s*s*(3-2*s);low=np.clip((y*W/H-.35)/.6,0,1);dk=.13+.87*s;dk*=1-.45*low*(1-s);dk*=1-.55*np.clip((y*W/H-.80)/.2,0,1);im=im*dk[...,None]
gl=lum(im)[...,None];im=gl+(im-gl)*(.80+.28*s[...,None])
v=((x-.60)/.75)**2+((y*W/H-.48)/.95)**2;im*=(1-.42*np.clip(v,0,1.4))[...,None]
# ---- grade: teal in the blacks, a soft shoulder, contrast
im=im*np.array([.97,1.0,1.03],E)+np.array([.0004,.0016,.0026],E);im=np.where(im>.7,.7+.3*(1-np.exp(-(im-.7)/.45)),im)
o=enc(np.clip(im,0,1));o=o+.10*(o*o*(3-2*o)-o)*2;o+=np.random.default_rng(1).normal(0,.006,(H,W,1))
I=Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.1*K,55,2))
if OUT.endswith('.webp'):
    import os
    for q in range(90,40,-3):
        I.save(OUT,quality=q,method=6)
        if os.path.getsize(OUT)<325*1024:break
    print('quality',q,os.path.getsize(OUT)//1024,'KB')
else:I.save(OUT)
print({k:info[k] for k in('beacon','missile','nose')})
