# the typed sheet, prints and stamps as textures
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageOps,ImageEnhance
rng=np.random.default_rng(9);K=340
F=lambda d,n,s:ImageFont.truetype(f'f/fontsource-{d}/package/files/{n}.woff',int(s*K))
import glob,re
D={re.sub(r'.*fontsource-(.*?)-5.*',r'\1',p):re.sub(r'.*fontsource-','',p) for p in glob.glob('f/fontsource-*.tgz')};D={k:v[:-4] for k,v in D.items()}
tw=lambda s,b=0:F(D['courier-prime'],f'courier-prime-latin-{700 if b else 400}-normal',s)
hand=lambda s:F(D['homemade-apple'],'homemade-apple-latin-400-normal',s)
fr=lambda s:F(D['libre-franklin'],'libre-franklin-latin-800-normal',s)
jp=lambda s:F(D['noto-serif-jp'],'noto-serif-jp-japanese-900-normal',s)
W,H=int(7.7*K),int(9.15*K)
paper=ImageOps.fit(Image.open(glob.glob('tex/Paper001/*Color*')[0]).convert('RGB'),(W,H));p=np.asarray(paper,float)/255;p=p/p.mean((0,1))
yy,xx=np.mgrid[0:H,0:W];base=np.array([.905,.872,.775])*(1+(p-1)*.8)
ed=np.minimum(np.minimum(xx,W-xx),np.minimum(yy,H-yy))/K;base*=(1-.13*np.exp(-ed/.16)-.05*np.exp(-ed/.9))[...,None]*np.array([1,.99,.96])**(np.exp(-ed/.5)[...,None])
def noise(r,s):
    n=rng.normal(0,1,(H//r+2,W//r+2));return np.asarray(Image.fromarray(n.astype('float32')).resize((W,H),Image.BICUBIC))*s
def ink(m,col,wear=.35,blur=1.2,al=1.):
    global base
    a=np.asarray(m.filter(ImageFilter.GaussianBlur(blur)),float)/255;a=np.clip(a*(1.02+noise(3,wear*.55)+noise(40,wear*.35)),0,1)*al
    base=base*(1-a[...,None])+base*np.array(col)*a[...,None]
new=lambda:Image.new('L',(W,H),0)
def typed(d,x,y,t,f,sp=0):
    for w in t:
        d.text((x*K+rng.normal(0,1.2),y*K+rng.normal(0,1.8)),w,font=f,fill=int(np.clip(rng.normal(238,17),170,255)));x+=f.getlength(w)/K+sp
    return x
def width(t,f,sp=0):return sum(f.getlength(c) for c in t)/K+sp*len(t)
m=new();d=ImageDraw.Draw(m)
f=tw(.2,1);t='DEPARTMENT OF THE ARMY';typed(d,3.85-width(t,f)/2,.62,t,f);f=tw(.155);t='UNITED STATES ARMY JAPAN, CAMP ZAMA';typed(d,3.85-width(t,f)/2,.88,t,f)
f=tw(.178);typed(d,.55,1.26,'SUBJECT: Personnel Recovery, RAVEN 2-1',f);t='24 Nov 1989';typed(d,7.15-width(t,f),1.26,t,f)
typed(d,.52,1.66,'ONE NIGHT IN TOKYO',tw(.53,1),-.005)
y=2.46
for l in ['Five of our own went down over Tokyo today.','Black Dragon gunmen are hunting them.','Recovery is on hold until morning.','You are not waiting.']:typed(d,.55,y,l,tw(.2,l.startswith('You')));y+=.275
C=[("HAYES, J.",'WO1 "DUSTY"','CO-PILOT'),("MARTINEZ, R.",'SGT "SPARKS"','GUNNER'),("O'BRIEN, T.",'MSGT "BULL"','CREW CHIEF'),("WASHINGTON, D.",'CPL "ROSIE"','MEDIC'),("KOWALSKI, K.",'SSGT "DOC"','ENGINEER')]
for i,(a,b,c) in enumerate(C):
    x=.52+i*1.36
    for k,(t,s,bo) in enumerate(((a,.147,1),(b,.143,0),(c,.143,0))):typed(d,x,5.53+k*.18,t,tw(s,bo),-.004)
ink(m,(.13,.12,.14),.5)
m=new();d=ImageDraw.Draw(m);d.line([(.55*K,3.62*K),(7.15*K,3.62*K)],fill=150,width=5);ink(m,(.2,.2,.2),.6)
# stamps in red
for (t,x,y,s,r) in (('SECRET',3.85,.33,.29,0),):
    m=new();d=ImageDraw.Draw(m);d.text((x*K,y*K),' '.join(t),font=fr(s),fill=255,anchor='mm');ink(m,(.80,.10,.10),.9,1.6,.92)
q=Image.new('L',(int(1.1*K),)*2,0);d=ImageDraw.Draw(q);s=q.width;d.rounded_rectangle([12,12,s-12,s-12],30,outline=255,width=16)
for i,c in enumerate('一夜東京'):d.text((s*(.72 if i>1 else .29),s*(.3 if i%2==0 else .71)),c,font=jp(.40),fill=255,anchor='mm')
q=q.rotate(-5,expand=True,resample=Image.BICUBIC);m=new();m.paste(q,(int(6.05*K),int(2.36*K)));ink(m,(.80,.09,.10),1.,1.8,.9)
# ball pen, and a coffee ring
q=Image.new('L',(int(5.2*K),int(1.1*K)),0);ImageDraw.Draw(q).text((40,.18*K),'Leave no one behind.',font=hand(.36),fill=255);q=q.rotate(2.2,expand=True,resample=Image.BICUBIC);m=new();m.paste(q,(int(.55*K),int(6.12*K)));ink(m,(.10,.16,.52),.3,1.4,.95)
r=np.hypot(xx/K-6.5,yy/K-8.2);an=np.arctan2(yy/K-8.2,xx/K-6.5);ring=np.exp(-((r-1.02)/.035)**2)*(.6+.4*np.sin(an*1.5+1))+.18*np.clip(1-r/1.02,0,1)**.1*(r<1.02);base*=1-ring[...,None]*np.array([.18,.28,.42])*.8
Image.fromarray((np.clip(base,0,1)*255).astype('uint8')).save('t_page.png')
for n in 'dusty sparks bull rosie doc'.split():
    a=Image.open(f'p/{n}_bw.png').convert('RGB');w,h=a.size;a=a.crop((int(w*.14),int(h*.04),int(w*.86),int(h*.94))).resize((560,700),Image.LANCZOS);b=Image.new('RGB',(620,760),(228,222,206));b.paste(a,(30,30));b.save(f't_{n}.png')
q=Image.new('RGB',(900,116),(222,214,192));d=ImageDraw.Draw(q);d.text((450,62),'201 FILE  RAVEN 2-1',font=ImageFont.truetype(tw(.2,1).path,64),fill=(32,30,34),anchor='mm');q.save('t_lab.png')
# the citation: cream stock, engraved border
W,H=int(8.4*K),int(8.6*K);yy,xx=np.mgrid[0:H,0:W];pp=np.asarray(ImageOps.fit(Image.open(glob.glob('tex/Paper003/*Color*')[0]).convert('RGB'),(W,H)),float)/255;pp=pp/pp.mean((0,1));base=np.array([.93,.895,.80])*(1+(pp-1)*.45);noise0=noise
m=new();d=ImageDraw.Draw(m);G=(.60,.43,.15)
for a,w in((.36,12),(.44,4),(.80,4),(.86,9)):d.rectangle([a*K,a*K,W-a*K,H-a*K],outline=255,width=w)
import math
def braid(x0,y0,x1,y1):
    n=round(math.hypot(x1-x0,y1-y0)/.03)
    for ph in range(4):
        P=[]
        for i in range(n+1):
            t=i/n;o=.135*math.sin(t*math.hypot(x1-x0,y1-y0)/.36*math.pi+ph*math.pi/2);v=x0==x1;P.append(((x0+(x1-x0)*t+(o if v else 0))*K,(y0+(y1-y0)*t+(0 if v else o))*K))
        d.line(P,fill=235,width=5)
a=.62;braid(a+.2,a,8.4-a-.2,a);braid(a+.2,8.6-a,8.4-a-.2,8.6-a);braid(a,a+.2,a,8.6-a-.2);braid(8.4-a,a+.2,8.4-a,8.6-a-.2)
for x in(a,8.4-a):
    for y in(a,8.6-a):
        for r in(.2,.13,.05):d.ellipse([(x-r)*K,(y-r)*K,(x+r)*K,(y+r)*K],outline=255,width=6)
ink(m,G,.12,1.)
m=new();d=ImageDraw.Draw(m);rf=ImageFont.truetype('f/'+[k for k in D.values() if 'noto-serif' in k][0].join(['fontsource-','/package/files/noto-serif-jp-latin-700-normal.woff']),int(.27*K))
d.text((4.2*K,1.28*K),'UNITED STATES OF AMERICA',font=rf,fill=255,anchor='mm');d.text((4.2*K,1.62*K),'DEPARTMENT OF THE ARMY',font=ImageFont.truetype(rf.path,int(.17*K)),fill=255,anchor='mm')
d.text((4.2*K,4.58*K),'THE DISTINGUISHED FLYING CROSS',font=ImageFont.truetype(rf.path,int(.31*K)),fill=255,anchor='mm');ink(m,(.13,.12,.15),.08,.8)
Image.fromarray((np.clip(base,0,1)*255).astype('uint8')).save('t_cert.png')
# MIA / HOME stamps with alpha, for the page itself
o=Image.new('RGBA',(520,480))
for i,(t,c) in enumerate((('MIA',(190,24,30)),('HOME',(24,104,52)))):
    q=Image.new('L',(520,240),0);d=ImageDraw.Draw(q);d.rounded_rectangle([14,24,506,216],20,outline=255,width=18);d.text((260,122),t,font=ImageFont.truetype(fr(.4).path,150),fill=255,anchor='mm');a=np.asarray(q.filter(ImageFilter.GaussianBlur(1.6)),float)/255
    n=np.asarray(Image.fromarray(rng.normal(0,1,(80,174)).astype('float32')).resize((520,240),Image.BICUBIC));n2=np.asarray(Image.fromarray(rng.normal(0,1,(9,18)).astype('float32')).resize((520,240),Image.BICUBIC));a=np.clip(a*(.95+n*.28+n2*.22),0,1)
    im=np.zeros((240,520,4),'uint8');im[...,:3]=c;im[...,3]=a*240;o.paste(Image.fromarray(im),(0,i*240))
o.resize((260,240),Image.LANCZOS).save('stamps.webp',quality=80)
