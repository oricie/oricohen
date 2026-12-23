# the typed sheet, the folder, prints and stamps as textures.   python page.py <folder of the prints>   (in the folder that holds f/ and tex/; PYTHONPATH: tools/kit)
# What a paper of the Army of 1989 carries, and from where we know it: tools/kit/REFERENCE.md
import sys,math,glob,re,numpy as np,truth as T
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageOps
T.TX='tex';PR=sys.argv[1];rng=np.random.default_rng(9);K=250
F=lambda d,n,s:ImageFont.truetype(f'f/fontsource-{d}/package/files/{n}.woff',int(s*K))
D={re.sub(r'.*fontsource-(.*?)-5.*',r'\1',p):re.sub(r'.*fontsource-','',p) for p in glob.glob('f/fontsource-*.tgz')};D={k:v[:-4] for k,v in D.items()}
CP=lambda b=0:f"f/fontsource-{D['courier-prime']}/package/files/courier-prime-latin-{700 if b else 400}-normal.woff"
hand=lambda s:F(D['homemade-apple'],'homemade-apple-latin-400-normal',s)
fr=lambda s:F(D['libre-franklin'],'libre-franklin-latin-800-normal',s)
jp=lambda s:F(D['noto-serif-jp'],'noto-serif-jp-japanese-900-normal',s)
sv=lambda a,n:Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(n)
W,H=int(7.7*K),int(9.15*K);keep=[(.1,.15,7.3,3.6),(.4,5.3,7.3,6.0),(.4,6.1,5,8.7)]
base=T.paper(rng,W,H,K,(.925,.905,.840),'Paper001',700,fib=.85,fox=0,grease=16,edge=.42,keep=keep)      # typed today: handled, folded, spilled on, but not old
for f in((0,3.05*1.27,7.7,3.05*1.27+.03,.55),(7.7,8.35,6.95,9.15,1.),(0,.42,.38,0,.9)):base=T.fold(rng,base,K,*f)      # carried in a pocket, corners bent
base=T.ring(rng,base,K,6.42,8.12,1.05,.75,.35)
yy,xx=T.grid(W,H);xx/=K;yy/=K
for x,y,l,a in((.42,.30,.42,.5),):                          # a staple was pulled here: two holes, its rust, its dent
    for q in(-1,1):e=np.hypot(xx-x-q*l/2*math.cos(a),yy-y-q*l/2*math.sin(a));base=T.tint(base,np.exp(-(e/.03)**2)*.45,(.6,.55,.48));base=T.cover(base,np.clip((.016-e)*K,0,1),(.10,.07,.05))
    t=(xx-x)*math.cos(a)+(yy-y)*math.sin(a);d=-(xx-x)*math.sin(a)+(yy-y)*math.cos(a);base=T.tint(base,np.exp(-(d/.014)**2)*(np.abs(t)<l/2)*.30,(.62,.60,.55))
out=np.zeros((H,W));R=lambda sz,p,b=0:T.Type(rng,CP(b),sz,p,K,bool(b));B22,N20,N21,N22=R(.225,.135,1),R(.20,.119),R(.212,.125),R(.215,.117);B20=R(.215,.118,1);BIG=R(.55,.326,1)
mid=lambda m,y,t:m.line(out,3.85-m.width(t)/2,y,t)
mid(B22,.80,'DEPARTMENT OF THE ARMY');mid(N20,1.04,'UNITED STATES ARMY JAPAN, CAMP ZAMA')
N21.line(out,.55,1.36,'APAJ-GC');t='24 Nov 1989';N21.line(out,7.15-N21.width(t),1.36,t);N21.line(out,.55,1.61,'SUBJECT: (S) Personnel Recovery, RAVEN 2-1')
BIG.line(out,.52,2.17,'ONE NIGHT IN TOKYO',1.05)
y=2.64
for i,l in enumerate(['Five of our own went down over Tokyo today.','Black Dragon gunmen are hunting them.','Recovery is on hold until morning.','You are not waiting.']):m=B20 if i==3 else N22;m.line(out,.55,y,f'{i+1}. '+l);y+=.283
C=[('HAYES','WO1 "DUSTY"','CO-PILOT'),('MARTINEZ','SGT "SPARKS"','GUNNER'),("O'BRIEN",'MSG "BULL"','CREW CHIEF'),('WASHINGTON','CPL "ROSIE"','MEDIC'),('KOWALSKI','SSG "DOC"','ENGINEER')]
n1,n2=R(.215,.125,1),R(.205,.1075)
for i,c in enumerate(C):
    for k,t in enumerate(c):(n1 if k==0 else n2).line(out,.52+i*1.36,5.66+k*.215,t)
out=T.smear(rng,out,K,4);gh=np.roll(out,(1,2),(0,1));base=T.cover(base,np.clip(out*.93,0,1),(.115,.108,.125))
m=Image.new('L',(W,H));d=ImageDraw.Draw(m);d.line([(.55*K,3.68*K),(7.15*K,3.70*K)],fill=170,width=3);base=T.press(rng,base,m,(.2,.2,.2),K,.5)
def stampin(im,x,y,rot,col,al=.92,cell=1.):                 # rubber stamp, centre x,y
    global base
    im=im.rotate(rot,expand=True,resample=Image.BICUBIC);m=Image.new('L',(W,H));m.paste(im,(int(x*K-im.width/2),int(y*K-im.height/2)));a=np.asarray(m.filter(ImageFilter.GaussianBlur(.004*K)),float)/255;base=T.cover(base,T.stamp(rng,a,K,cell)*al,col)
def word(t,s,sp=1):q=Image.new('L',(int(len(t)*s*K*1.5),int(s*K*2)));ImageDraw.Draw(q).text((q.width/2,q.height/2),(' '*sp).join(t),font=fr(s),fill=255,anchor='mm');return q
stampin(word('SECRET',.30),3.85,.36,.7,(.74,.085,.075));stampin(word('SECRET',.26),2.05,8.92,-1.3,(.74,.085,.075),.86)
q=Image.new('L',(int(1.1*K),)*2,0);d=ImageDraw.Draw(q);s=q.width;d.rounded_rectangle([9,9,s-9,s-9],20,outline=255,width=11)
for i,c in enumerate('一夜東京'):d.text((s*(.72 if i>1 else .29),s*(.3 if i%2==0 else .71)),c,font=jp(.40),fill=255,anchor='mm')
stampin(q,6.62,3.02,-5,(.76,.075,.06),.92)
# ball pen: pressed in, skipping, a blot where the pen rested
q=Image.new('L',(int(5.2*K),int(1.1*K)),0);ImageDraw.Draw(q).text((30,.18*K),'Leave no one behind.',font=hand(.36),fill=255);q=q.rotate(2.2,expand=True,resample=Image.BICUBIC);m=Image.new('L',(W,H));m.paste(q,(int(.55*K),int(6.11*K)));a=np.asarray(m.filter(ImageFilter.GaussianBlur(.7)),float)/255;a*=np.clip(1.05+.25*T.cloud(rng,W,H,8,3)-.6*np.clip(T.cloud(rng,W,H,5,2)-1.1,0,1),0,1);base=T.cover(base,a*.93,(.07,.12,.44))
sv(base,'t_page.png')
# the folder: manila card, soiled where it is held, scored and creased along the fold
W,H=int(9.06*K*.8),int(10.2*K*.8);s=K*.8;b=T.paper(rng,W,H,s,(.835,.685,.475),'Paper003',620,fib=1.3,fox=14,grease=0,edge=.2);b*=(1+.10*T.cloud(rng,W,H,1.2*s,4))[...,None]
for y in(3.1,6.9,9.6):yy,xx=T.grid(W,H);b=T.tint(b,np.exp(-((xx/s-8.62)/.22)**2-((yy/s-y)/.8)**2)*.55*np.clip(.6+.6*T.cloud(rng,W,H,.3*s,4),0,1),(.52,.40,.27))
b=T.tint(b,np.exp(-((xx/s-2.1)/1.6)**2-((yy/s-.22)/.16)**2)*.4*np.clip(.6+.7*T.cloud(rng,W,H,.2*s,4),0,1),(.5,.4,.28));b=T.fold(rng,b,s,.44,.3,.46,10,.8);b=T.fold(rng,b,s,8.0,.55,8.8,1.35,1.)
for _ in range(10):x,y,a,l=rng.uniform(.3,8.8),rng.uniform(.6,10),rng.uniform(0,3.1),rng.uniform(.2,.9);b=T.fold(rng,b,s,x,y,x+math.cos(a)*l,y+math.sin(a)*l,.0)
sv(b,'t_fold.png')
for n in 'dusty sparks bull rosie doc'.split():             # the prints: white border gone cream, one corner bent
    a=Image.open(f'{PR}/{n}_bw.png').convert('RGB');w,h=a.size;c=h*.36;z=w*.70;a=a.crop((int(w*.5-z/2),int(h*.05),int(w*.5+z/2),int(h*.05+z*1.25))).resize((336,420),Image.LANCZOS);b=T.paper(rng,372,456,300,(.90,.875,.80),'Paper001',500,fib=.2,fox=2,grease=3,edge=.7);b[18:438,18:354]=np.asarray(a,float)/255
    if n in('sparks','rosie'):b=T.fold(rng,b,300,.95,0,1.24,.30,1.)
    sv(b,f't_{n}.png')
b=T.paper(rng,760,100,300,(.885,.85,.74),'Paper001',500,fib=.6,fox=3,grease=3);o=np.zeros((100,760));Z=T.Type(rng,CP(1),.25,.121,300,True);Z.line(o,.12,.24,'201 FILE  RAVEN 2-1');b=T.cover(b,o*.93,(.11,.10,.12));sv(b,'t_lab.png')
# MIA / HOME stamps with alpha, for the page itself
o=np.zeros((720,780,4))
for i,(t,c) in enumerate((('MIA',(.70,.06,.055)),('HOME',(.05,.36,.17)))):
    q=Image.new('L',(780,360));d=ImageDraw.Draw(q);d.rounded_rectangle([24,38,756,322],24,outline=255,width=25);d.text((390,182),t,font=ImageFont.truetype(fr(.4).path,222),fill=255,anchor='mm');a=np.asarray(q.filter(ImageFilter.GaussianBlur(2)),float)/255;o[i*360:i*360+360,:,:3]=c;o[i*360:i*360+360,:,3]=T.stamp(rng,a,330)*.93
o[...,3]*=o[...,3]>.03;Image.fromarray((np.clip(o,0,1)*255).astype('uint8')).resize((364,336),Image.LANCZOS).save('stamps.webp',quality=70,alpha_quality=60,method=6)
