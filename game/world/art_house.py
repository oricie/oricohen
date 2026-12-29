# What is printed, woven or painted in the geisha house.  python art_house.py <out> <fonts> <microsoft-rocketbox/Assets>
import sys,os,glob,random,numpy as np;from math import *;from PIL import Image,ImageDraw,ImageFont,ImageFilter
O,F_,RB=sys.argv[1:4];sys.argv=[sys.argv[0],O,F_];src=open(os.path.dirname(os.path.abspath(__file__))+'/art.py').read().split("lantern('lan_teppan'")[0];exec(src.replace("NotoSansJP-Bold.ttf","YujiSyuku-Regular.ttf"))
sv=lambda im,n,q=88:im.save(f'{O}/{n}.jpg',quality=q)
rn=np.random.default_rng(3)
def noise(h,w,q,seed=0):return np.asarray(Image.fromarray((np.random.default_rng(seed).random((max(2,h//q),max(2,w//q)))*255).astype('u1')).resize((w,h),3)).astype('f4')/255
def weave(im,k=.10,s=2):
    a=np.asarray(im).astype('f4')/255;h,w=a.shape[:2];y,x=np.mgrid[0:h,0:w];a*=(1-k+k*((x//s+y//s)%2)+k*(rn.random((h,w))-.5))[...,None]*(.86+.28*noise(h,w,64,2))[...,None];return Image.fromarray((a.clip(0,1)*255).astype('u1'))
def blossom(d,x,y,r,c,c2,n=5,a0=0):
    for i in range(n):a=a0+i/n*tau;d.ellipse((x+cos(a)*r*.62-r*.45,y+sin(a)*r*.62-r*.45,x+cos(a)*r*.62+r*.45,y+sin(a)*r*.62+r*.45),c)
    d.ellipse((x-r*.2,y-r*.2,x+r*.2,y+r*.2),c2)
def mum(d,x,y,r,c,c2):
    for k,q in((1,16),(.66,12)):
        for i in range(q):a=i/q*tau+k;d.line((x,y,x+cos(a)*r*k,y+sin(a)*r*k),c if i%2 else c2,max(2,int(r*.15*k)))
    d.ellipse((x-r*.16,y-r*.16,x+r*.16,y+r*.16),c2)
def silk(n,bg,cols,S=1024,k=46,wave=None,seed=1,rr=(26,70)):
    r=random.Random(seed);im=Image.new('RGB',(S,S),bg);d=ImageDraw.Draw(im)
    if wave:
        for j in range(-1,S//32+2):
            for i in range(-1,S//64+2):
                x,y=i*64+(j%2)*32,j*32
                for q in(30,21,12):d.arc((x-q,y-q,x+q,y+q),180,360,wave,2)
    for i in range(k//3):
        x,y=r.random()*S,r.random()*S;p=[(x,y)]
        for j in range(5):x+=r.uniform(-60,60);y-=r.uniform(20,50);p.append((x,y))
        for ox in(-S,0,S):d.line([(a+ox,b) for a,b in p],cols[-1],4)
    for i in range(k):
        x,y,q,c=r.random()*S,r.random()*S,r.uniform(*rr),r.choice(cols[:-1]);f=r.random()
        for ox in(-S,0,S):
            for oy in(-S,0,S):
                if f<.6:blossom(d,x+ox,y+oy,q,c,cols[-1],5,f*9)
                else:mum(d,x+ox,y+oy,q,c,cols[-1])
    sv(weave(im),n)
silk('silk_red',(58,8,10),[(150,30,24),(196,150,120),(120,70,30),(20,10,14),(186,140,60)],wave=(82,16,16));silk('silk_purple',(30,12,34),[(92,40,86),(140,90,110),(70,30,60),(150,120,90)],seed=5,k=26,rr=(20,54));silk('silk_edge',(24,8,10),[(90,20,20),(150,110,50)],k=16,seed=8)
for n,c in(('silk_white',(226,218,204)),('silk_brown',(44,34,28)),('silk_grey',(120,116,110)),('haori',(15,14,16)),('cord_red',(170,30,24)),('hair',(13,11,12))):
    a=np.ones((512,512,3),'f4')*np.array(c)
    if n=='hair':a*=(.55+1.1*rn.random((1,512,1))*(.7+.6*noise(512,512,40,4)[...,None]))
    if n=='silk_brown':a*=(1+.35*((np.arange(512)//6)%5==0))[None,:,None]
    if n=='cord_red':a*=(.7+.5*(((np.arange(512)[:,None]+np.arange(512)[None])//16)%2))[...,None]
    sv(weave(Image.fromarray(a.clip(0,255).astype('u1')),.05 if n=='hair' else .12),n)
a=np.zeros((512,512,3),'f4');y,x=np.mgrid[0:512,0:512];a[:]=(150,118,70);a*=(.62+.55*(((x+y*2)//9)%3>0))[...,None];sv(Image.fromarray(a.clip(0,255).astype('u1')),'rope')
def brocade(n,bg,fg,ac):
    im=Image.new('RGB',(1024,512),bg);d=ImageDraw.Draw(im)
    for j in range(-1,9):
        for i in range(-1,17):
            x,y=i*64+(j%2)*32,j*64;d.polygon([(x,y-30),(x+30,y),(x,y+30),(x-30,y)],outline=fg,width=4);mum(d,x,y,16,fg,ac)
    sv(weave(im,.16),n)
brocade('obi_gold',(122,84,30),(204,160,80),(120,24,18));brocade('obi_dark',(26,24,28),(64,58,60),(96,74,44))
# faces and hands
def tga(p,k,S=1024):return np.asarray(Image.open(sorted(glob.glob(f'{RB}/Avatars/{p}/Textures/*{k}*.tga'))[0]).convert('RGB').resize((S,S),3)).astype('f4')/255
def G(cx,cy,rx,ry,p=2):y,x=np.mgrid[0:1024,0:1024]/1024;return np.exp(-(np.abs((x-cx)/rx)**p+np.abs((y-cy)/ry)**p))[...,None]
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def im(a):return Image.fromarray((np.clip(a,0,1)*255).astype('u1'))
def bl(a,r):return np.asarray(im(a).filter(ImageFilter.GaussianBlur(r))).astype('f4')/255
h=tga('Adults/Female_Adult_11','head_color');y,x=np.mgrid[0:1024,0:1024]/1024;l=h.mean(-1,keepdims=True)
skin=ss(.40,.58,h[...,:1])*((y>.13)&(y<.82)&(x>.03))[...,None]*(1-((y>.60)&(x<.24))[...,None]);skin=bl(np.repeat(skin,3,-1),2)[...,:1]
w=(l/np.maximum(bl(l.repeat(3,-1),30).mean(-1,keepdims=True),.1)).clip(.4,1.15)**1.2*np.array([.90,.86,.82]);g=h*(1-skin*.86)+w*skin*.86
eye=(G(.405,.283,.040,.011)+G(.583,.283,.040,.011)).clip(0,1);g=g*(1-eye)+h*.72*eye
br=(G(.40,.243,.042,.0075,3)+G(.588,.243,.042,.0075,3)).clip(0,1);g=g*(1-.8*br)+np.array([.06,.04,.04])*.8*br
li=(G(.494,.408,.040,.010,2.5)+G(.494,.421,.034,.011,2.5)).clip(0,1);g=g*(1-.88*li)+np.array([.50,.03,.04])*(l/.55).clip(.5,1.3)*.88*li
g=g*(1-.22*(G(.36,.30,.05,.03)+G(.63,.30,.05,.03))*np.array([.2,1,.8]));sv(im(g),'gei_head',92)
# the older woman: the same bones, thirty years on
m=h*np.array([.94,.90,.88]);d=bl(m,9);m=(m+(m-d)*1.1);
for cx in(.40,.59):m*=1-.22*G(cx,.318,.045,.014)
for cx,sg in((.435,-1),(.553,1)):
    q=np.exp(-((x-(cx+sg*(y-.36)*.55))/.006)**2)*ss(.35,.37,y)*(1-ss(.42,.45,y));m*=1-.30*q[...,None]
for yy in(.175,.19,.206):m*=1-.10*(np.exp(-((y-yy-.004*np.sin(x*60))/.003)**2)*(np.abs(x-.494)<.09))[...,None]
m=m*(1-.6*li)+np.array([.36,.07,.07])*.6*li;grey=(l<.16)*((y<.45))[...,None]*(noise(1024,1024,2,8)[...,None]>.62);m+=grey*.13;sv(im(m),'mama_head',92);b=tga('Adults/Female_Adult_11','body_color');sv(im(b*np.array([1.04,.98,.95])),'gei_body',90)
# the owner: grey, sallow, sunken
h=tga('Adults/Male_Adult_09','head_color');l=h.mean(-1,keepdims=True);dk=1-ss(.16,.42,l);m=h*np.array([.93,.90,.78]);d=bl(m,10);m=m+(m-d)*1.2;m=m*(1-dk)+(l*1.6+.20*noise(1024,1024,2,5)[...,None]+.12)*np.array([.95,.95,.97])*dk*((y<.62))[...,None]+m*dk*((y>=.62))[...,None]
for cx in(.40,.59):m*=1-.32*G(cx,.315,.05,.018);m*=1-.20*G(cx+(-.045 if cx<.5 else .045),.395,.035,.045)
for yy in(.17,.187,.204,.222):m*=1-.16*(np.exp(-((y-yy-.004*np.sin(x*50))/.0032)**2)*(np.abs(x-.494)<.10))[...,None]
sv(im(m),'pimp_head',92);sv(im(tga('Adults/Male_Adult_01','body_color')),'man_body',90)
# BULL: pale, two days unshaven, a blow on the cheekbone; his jacket is olive, torn and dirty
h=tga('Adults/Male_Adult_16','head_color');m=h*np.array([.90,.86,.82]);m=m+(m-bl(m,8))*.7;br=G(.612,.318,.045,.026)+.6*G(.64,.35,.04,.03);m=m*(1-.62*br*np.array([.35,.95,.70]));
for cx in(.40,.588):m*=1-.30*G(cx,.305,.045,.018)*np.array([.6,1,.8])
be=G(.494,.445,.13,.075,3)*(.35+.65*noise(1024,1024,3,6)[...,None]);m*=1-.34*be*np.array([.8,.95,1]);cut=np.exp(-((x-.655-(y-.30)*.5)/.004)**2)*ss(.29,.30,y)*(1-ss(.335,.345,y));m=m*(1-cut[...,None]*.8)+np.array([.25,.02,.02])*cut[...,None]*.8;m*=1-.25*noise(1024,1024,60,7)[...,None]*ss(.35,.5,h[...,:1]);sv(im(m),'sol_head',92)
b=tga('Professions/Construction_Male_02','body_color');l=b.mean(-1,keepdims=True);bs=ss(.06,.20,b[...,2:]-b[...,:1]);q=(l*1.35+.02)*np.array([.52,.52,.33])
q=b*np.array([.80,.76,.68])*(1-bs)+q*bs;q*=(1-.45*np.clip(noise(1024,1024,50,9)*1.6-.6,0,1)[...,None]);n=(noise(1024,1024,26,12)*noise(1024,1024,8,13));t=ss(.52,.58,n)[...,None]*bs;q=q*(1-t)+np.array([.10,.085,.06])*t;e=(ss(.48,.52,n)*(1-ss(.52,.55,n)))[...,None]*bs;q+=e*.10;sv(im(q),'sol_body',90)
# paper, straw, cloth, signs
a=np.ones((1024,512,3),'f4')*np.array([.60,.55,.36]);yy,xx=np.mgrid[0:1024,0:512];a*=(.80+.26*((yy//3)%2)*(.8+.4*rn.random((1024,1))))[...,None]*(.90+.2*noise(1024,512,90,1))[...,None];a*=(1-.12*((xx//8)%8==0))[...,None];ed=((xx<20)|(xx>491));a[ed]=np.array([.075,.06,.05])*(.8+.5*((yy[ed]//10+xx[ed]//5)%2))[...,None];sv(im(a),'tatami',86)
a=np.ones((512,512,3),'f4')*np.array([1.,.80,.52]);f_=np.zeros((512,512),'u1');I=Image.fromarray(f_);d=ImageDraw.Draw(I)
for i in range(900):x0,y0,t=R.random()*512,R.random()*512,R.random()*pi;d.line((x0,y0,x0+cos(t)*22,y0+sin(t)*22),R.randint(60,200),1)
a*=(.93+.05*noise(512,512,40,2)+.05*np.asarray(I)/255)[...,None];sv(im(a),'shoji',88)
def scroll(n,t,s):
    im_=Image.new('RGB',(512,1400),(64,48,34));d=ImageDraw.Draw(im_);d.rectangle((40,150,472,1250),(206,190,152));
    for i in range(60):d.point((R.random()*512,R.random()*1400))
    vert(d,256,190,t,Y,s,(22,18,16),1.0,2);d.rectangle((400,1130,440,1170),(150,24,18));sv(weave(dirt(im_,.22,4),.08),n)
scroll('scroll_a','花無十日紅',200);scroll('scroll_b','一期一会',250)
im_=Image.new('RGB',(1200,900),(122,10,12));d=ImageDraw.Draw(im_);d.text((600,430),'花',(214,170,110),f(Y,520),'mm',stroke_width=6,stroke_fill=(214,170,110));sv(weave(dirt(im_,.22,3),.14),'noren_hana')
im_=Image.new('RGB',(300,1100),(26,18,14));d=ImageDraw.Draw(im_);vert(d,150,70,'地下木綿',Y,215,(232,222,200),1.12,3);sv(dirt(im_,.16,2),'bd_chika')
lantern('lan_momen','木綿',(214,16,14),(14,6,6),230)
im_=Image.new('RGB',(1024,1024),(196,196,190));d=ImageDraw.Draw(im_)
for j in range(24):
    for i in range(12):q=R.randint(-14,10);d.rectangle((i*86+2,j*43+2,i*86+83,j*43+40),(198+q,200+q,196+q))
for j in range(25):d.rectangle((0,j*43-1,1024,j*43+1),(92,90,86))
for i in range(13):d.rectangle((i*86-1,0,i*86+1,1024),(92,90,86))
sv(dirt(im_,.55,6),'tiles')
im_=Image.new('RGB',(1024,1024),(70,10,14));d=ImageDraw.Draw(im_)
for i in range(4):
    for j in range(4):mum(d,128+i*256+(j%2)*128,128+j*256,96,(150,96,40),(110,30,24));blossom(d,i*256+(j%2)*128,128+j*256,46,(38,30,60),(170,120,60))
sv(weave(im_,.2,3),'cushion')
im_=Image.new('RGB',(1600,800),(58,44,26));d=ImageDraw.Draw(im_)
for i in range(1600//80):
    for j in range(10):q=R.randint(-8,8);d.rectangle((i*80,j*80,i*80+79,j*80+79),(92+q,70+q,34+q//2))
def tr(x,y,a,l,w):
    if l<14:
        for _ in range(3):blossom(d,x+R.uniform(-22,22),y+R.uniform(-22,22),R.uniform(8,14),(196,176,164),(120,40,40))
        return
    x1,y1=x+cos(a)*l,y+sin(a)*l;d.line((x,y,x1,y1),(18,13,10),max(2,int(w)))
    for _ in range(2):tr(x1,y1,a+R.uniform(-.75,.75),l*R.uniform(.62,.84),w*.68)
tr(260,820,-1.1,210,40);tr(1240,820,-1.9,190,34);sv(weave(dirt(im_,.35,8),.1),'fusuma')
print(len(os.listdir(O)))
