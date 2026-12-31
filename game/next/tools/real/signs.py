# python -I signs.py <folder of the ordinance's drawings> <out.webp>
# Road signs of Tokyo, 1989, drawn from the ordinance itself (道路標識、区画線及び道路標示に関する命令, 1960 no. 3; laws.e-gov.go.jp/api/1/lawdata/335M50004002003, ImageData is a zip of its drawings). Text of a law: no copyright in Japan (art. 13).
# All measures in cm as printed there. The stop sign has no "STOP": that came in 2017.
import sys
from PIL import Image,ImageDraw,ImageFilter,ImageChops
import random
D,O=sys.argv[1],sys.argv[2];K=8;A=3;RED=(190,18,28);BLUE=(0,74,152);WHITE=(236,236,230);BLACK=(24,24,24);CELL=512
law=lambda n:Image.open(D+'/S35F03102010003-%03d.jpg'%n).convert('L')
def new(w,h,c):return Image.new('RGB',(int(w*K*A),int(h*K*A)),c)
def px(*v):return [q*K*A for q in v]
# a drawn shape taken from the ordinance: box in its pixels, then its height in cm; light=True when it is white on dark
def trace(n,box,hcm,light=True):
    m=law(n).crop(box);k=hcm*K*A/m.height;m=m.resize((round(m.width*k),round(m.height*k)),Image.BICUBIC).filter(ImageFilter.GaussianBlur(k*.62));m=m if light else ImageChops.invert(m);return m.point(lambda v:0 if v<118 else 255 if v>138 else int((v-118)*12.75))
def put(M,mask,cx,cy,c):M.paste(c,(round(cx*K*A-mask.width/2),round(cy*K*A-mask.height/2)),mask)
def disc(bg,ring):
    M=new(60,60,WHITE);d=ImageDraw.Draw(M);C=lambda r,c:d.ellipse(px(30-r,30-r,30+r,30+r),fill=c);C(28.6,RED if ring else bg)
    if ring:C(20.6,bg)
    return M,d
def slash(M,ends,w):
    d=ImageDraw.Draw(M)
    for a in ends:
        import math;x,y=math.cos(a),math.sin(a);r=22;p,q=-y*w/2,x*w/2;d.polygon([*px(30-x*r+p,30-y*r+q),*px(30+x*r+p,30+y*r+q),*px(30+x*r-p,30+y*r-q),*px(30-x*r-p,30-y*r-q)],fill=RED)
S={}
five,zero=(52,53,79,111),(83,53,110,111)
def speed(t):
    M,d=disc(WHITE,True)
    w=3.3;W_=int(w*K*A)
    def st(P):
        for i in range(len(P)-1):d.line(px(*P[i],*P[i+1]),fill=BLUE,width=W_)
        for p in P[1:-1]:d.ellipse(px(p[0]-w/2,p[1]-w/2,p[0]+w/2,p[1]+w/2),fill=BLUE)
    arc=lambda cx,cy,rx,ry,a,b,n=18:[(cx+rx*math.cos(math.radians(a+(b-a)*i/n)),cy+ry*math.sin(math.radians(a+(b-a)*i/n))) for i in range(n+1)]
    def zero(x):l,r_=x+w/2,x+11.4-w/2;R=(r_-l)/2;c=(l+r_)/2;P=arc(c,18+w/2+R,R,R,180,360)+arc(c,42-w/2-R,R,R,0,180);st(P+[P[0],P[1]])
    zero(31.4)
    if t=='40':x=16.2;st([(x+7.2,18),(x+1.9,35.4),(x+12.2,35.4)]);st([(x+8.8,27.5),(x+8.8,42)])
    else:x=17.2;R=4.05;c=x+1.65+R;st([(x+11,19.65),(x+2.2,19.65),(x+1.75,29.6)]+arc(c,30.6,R,R,205,360)+arc(c,42-1.65-R,R,R,0,170))
    return M
import math
S['40']=speed('40');S['50']=speed('50')
import math
def nopark(x):
    M,d=disc(BLUE,True);slash(M,[math.atan2(12,20),-math.atan2(12,20)] if x else [math.radians(47)],3.6);q=370/max(law(144).size);m=trace(144,tuple(round(v/q) for v in (124,70,222,118)),5.2,True);put(M,m,30,5.6,WHITE);return M
S['np']=nopark(0);S['ns']=nopark(1)
M,d=disc(RED,False);d.rectangle(px(5,24,55,36),fill=WHITE);S['ne']=M
# one way: 60 x 35, arrow 50 long, shaft 8
def oneway(f):
    M=new(60,35,BLUE);d=ImageDraw.Draw(M);d.rounded_rectangle(px(1.2,1.2,58.8,33.8),radius=2.6*K*A,outline=WHITE,width=int(1.2*K*A));P=[(5,17.5),(22,5.2),(26.4,6.6),(24.8,13.5),(55,13.5),(55,21.5),(24.8,21.5),(26.4,28.4),(22,29.8)];d.polygon([q for x,y in P for q in px(60-x if f else x,y)],fill=WHITE);return M
S['wl']=oneway(0);S['wr']=oneway(1)
# stop: triangle of 80, corners R 5; white line 1.5 inside
def tri(M,ins,c):
    d=ImageDraw.Draw(M);h=80*math.sqrt(3)/2;r=5-ins;cx,cy=40,h/3;q=[(40+(x-cx)*1,y) for x,y in ((0,0),(80,0),(40,h))];R=h/3-5
    P=[(cx+2*R*math.cos(a),cy+2*R*math.sin(a)) for a in (math.radians(210),math.radians(330),math.radians(90))]
    for i in range(3):
        a,b=P[i],P[(i+1)%3];d.line(px(*a,*b),fill=c,width=int(2*r*K*A));d.ellipse(px(a[0]-r,a[1]-r,a[0]+r,a[1]+r),fill=c)
    d.polygon([v for p in P for v in px(*p)],fill=c)
M=new(80,70,RED);tri(M,1.6,WHITE);tri(M,3.0,RED);m=trace(179,(122,90,308,152),14.4);put(M,m,40,19.5,WHITE);S['st']=M
# crossing 407-A: 60 wide, 20 high sides, slopes of 50
M=new(60,64,BLUE);d=ImageDraw.Draw(M)
def house(i,c):
    r=3.5-i;P=[(3.5,60.5),(3.5,44+1.2),(30,3.5),(56.5,45.2),(56.5,60.5)];
    for k in range(5):
        a,b=P[k],P[(k+1)%5];d.line(px(*a,*b),fill=c,width=int(2*r*K*A));d.ellipse(px(a[0]-r,a[1]-r,a[0]+r,a[1]+r),fill=c)
    d.polygon([v for p in P for v in px(*p)],fill=c)
house(1.1,WHITE);house(2.1,BLUE);m=trace(191,(56,36,113,124),47).point(lambda v:255 if v>127 else 0);ImageDraw.floodfill(m,(m.width*52//100,m.height*42//100),128);m=m.point(lambda v:255 if v==128 else 0).filter(ImageFilter.GaussianBlur(5)).point(lambda v:max(0,min(255,(v-112)*8)));put(M,m,30,34.5,WHITE)
for P in ([(10,46),(20,46),(18.6,50),(8.6,50)],[(41,46),(50,46),(51.4,50),(42.6,50)],[(6.4,54.6),(53.6,54.6),(55.4,58.8),(4.6,58.8)]):d.polygon([v for p in P for v in px(*p)],fill=WHITE)
S['cr']=M
# plates below: 60 x 22 (law: 40-60 x 10-22), black on white
def plate(n,box):
    m=law(n).crop(box);M=new(50,18,WHITE);k=min(44*K*A/m.width,11*K*A/m.height);t=trace(n,box,m.height*k/K/A,False);put(M,t,25,9,BLACK);ImageDraw.Draw(M).rounded_rectangle(px(.8,.8,49.2,17.2),radius=1.5*K*A,outline=BLACK,width=int(.35*K*A));return M
W,H=law(200).size;S['p1']=plate(200,(int(W*.10),int(H*.12),int(W*.93),int(H*.31)));S['p2']=plate(200,(int(W*.24),int(H*.67),int(W*.74),int(H*.90)))
M=new(50,18,WHITE);d=ImageDraw.Draw(M);d.rounded_rectangle(px(.8,.8,49.2,17.2),radius=1.5*K*A,outline=BLACK,width=int(.35*K*A));d.polygon([v for p in ((5,9),(14,4.4),(12.6,7.6),(37.4,7.6),(36,4.4),(45,9),(36,13.6),(37.4,10.4),(12.6,10.4),(14,13.6)) for v in px(*p)],fill=BLACK);S['p3']=M
at={};B=Image.new('RGB',(2048,1536),(150,152,152));L=[k for k in S if k!='st'];cells=[(i%4*512,i//4*512) for i in range(12)]
S2={k:S[k].resize((S[k].width//A,S[k].height//A),Image.LANCZOS) for k in S}
order=['40','50','np','ns','ne','cr','wl','wr','st','p1','p2','p3'];pos={'40':(8,8),'50':(504,8),'np':(1000,8),'ns':(1496,8),'ne':(8,504),'cr':(504,504),'wl':(1000,504),'wr':(1496,504),'p1':(1000,800),'p2':(1496,800),'p3':(1000,960),'st':(8,1030)}
for k in order:
    im=S2[k];x,y=pos[k];e=im.resize((im.width+12,im.height+12)) ;B.paste(e,(x-6,y-6));B.paste(im,(x,y));at[k]=[x,y,im.width,im.height]
# years on a pole: thin film of soot, a little less at the foot
random.seed(3);n=Image.effect_noise((512,384),40).resize((2048,1536),Image.BICUBIC).filter(ImageFilter.GaussianBlur(9));B=ImageChops.multiply(B,Image.merge('RGB',[n.point(lambda v,g=g:max(0,min(255,int(236+(v-128)*.55)+g))) for g in (0,-2,-6)]))
B.save(O,quality=90,method=6);print(at)
