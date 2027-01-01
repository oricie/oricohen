# Everything printed in the street: lantern paper, light boxes, boards, posters, menus, cloth. All names are invented.  python art.py <out> <fonts>
import sys,os,random,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
O,F=sys.argv[1:3];os.makedirs(O,exist_ok=True);R=random.Random(4)
Y,N,M=F+'/YujiSyuku-Regular.ttf',F+'/NotoSansJP-Bold.ttf',F+'/NotoSansJP-Bold.ttf'
def f(p,s):
    k=ImageFont.truetype(p,int(s))
    if 'Noto' in p:
        try:k.set_variation_by_axes([800])
        except Exception:pass
    return k
def vert(d,x,y,t,p,s,c,st=1.0,sw=0):
    for i,k in enumerate(t):
        if k=='ー':
            g=Image.new('L',(int(s*1.4),)*2);ImageDraw.Draw(g).text((s*.7,s*.7),k,255,f(p,s),'mm',stroke_width=sw);g=g.rotate(90);d._image.paste(Image.new('RGB',g.size,c),(int(x-s*.7),int(y+s*st*(i+.5)-s*.7)),g)
        else:d.text((x,y+s*st*(i+.5)),k,c,f(p,s),'mm',stroke_width=sw,stroke_fill=c)
def dirt(im,k=.12,seed=0):
    r=np.random.default_rng(seed);a=np.asarray(im).astype('f4')/255;h,w=a.shape[:2];n=0
    for q,m in((6,.5),(24,.3),(120,.2)):n=n+m*np.asarray(Image.fromarray((r.random((max(2,h//q),max(2,w//q)))*255).astype('u1')).resize((w,h),3)).astype('f4')/255
    v=np.linspace(0,1,h)[:,None]**3*.25;a*=(1-k*2*np.clip(n-.35,0,1)-v*k*2)[...,None];return Image.fromarray((np.clip(a,0,1)*255).astype('u1'))
def lantern(n,t,bg,fg,s):
    im=Image.new('RGB',(1024,512),bg);d=ImageDraw.Draw(im);k=min(s,500/len(t))
    for x in(256,768):vert(d,x,256-k*len(t)/2,t,Y,k,fg,1.0,int(k*.035))
    a=np.asarray(im).astype('f4')*(.93+.07*np.random.default_rng(1).random((1,1024,1)));Image.fromarray(a.clip(0,255).astype('u1')).save(f'{O}/{n}.jpg',quality=88)
lantern('lan_teppan','鉄板焼き',(196,22,20),(14,6,6),124);lantern('lan_yakitori','やきとり',(236,218,184),(20,10,8),124);lantern('lan_oden','おでん',(200,26,20),(16,6,6),140);lantern('lan_sake','酒',(238,222,192),(150,14,12),260);lantern('lan_motsu','もつ煮',(238,220,186),(18,8,8),140);lantern('lan_plain','　',(246,234,210),(0,0,0),100);lantern('lan_maru','月の家',(244,232,208),(170,20,16),130)
# light box on the ground
im=Image.new('RGB',(620,1024),(250,150,176));d=ImageDraw.Draw(im);vert(d,300,70,'とら八',Y,190,(214,34,70),1.0,4);vert(d,500,90,'炭火焼・地酒',M,58,(214,34,70),1.05);c=(18,40,70)
d.ellipse((120,800,440,930),c);d.polygon([(420,865),(530,790),(505,865),(530,940)],c);d.ellipse((165,835,190,860),(250,150,176));d.arc((200,810,280,920),-70,70,(250,150,176),6);dirt(im,.06).save(O+'/box_pink.jpg',quality=88)
def board(n,t,bg,fg,w,h,sub='',p=Y):
    im=Image.new('RGB',(w,h),bg);d=ImageDraw.Draw(im);d.rectangle((10,10,w-10,h-10),outline=fg,width=5)
    if w>h:
        s=min(h*.6,w*.86/len(t));d.text((w/2,h*(.58 if sub else .5)),t,fg,f(p,s),'mm',stroke_width=int(s*.02),stroke_fill=fg)
        if sub:d.text((w/2,h*.17),sub,(180,24,20),f(M,h*.13),'mm')
    else:vert(d,w/2,h*.06,t,p,min(w*.8,h*.88/len(t)),fg,1.0,3)
    dirt(im,.16,len(t)).save(f'{O}/{n}.jpg',quality=88)
board('bd_maruyoshi','まるよし',(240,232,212),(18,14,12),1024,512,'もつ焼 ・ 煮込み');board('bd_sushi','寿司',(236,240,244),(20,30,60),768,512,'江戸前');board('bd_tsuki','月の家',(24,20,18),(226,196,120),420,1200);board('bd_sakaba','大衆酒場',(150,18,16),(244,230,200),360,1200);board('bd_ramen','らーめん',(228,170,30),(130,12,10),360,1100);board('bd_snack','スナック 灯',(26,30,60),(240,220,240),900,300,'',N)
# paper: menus and a wall of offers
def menu(n,w,h,cols,bg,seed):
    r=random.Random(seed);im=Image.new('RGB',(w,h),bg);d=ImageDraw.Draw(im);I='焼き鳥 煮込み 冷奴 枝豆 もつ焼 串カツ お新香 熱燗 冷酒 生ビール 塩辛 焼魚 玉子焼 おでん 茶漬け ハイボール'.split();s=w/cols*.52
    for c in range(cols):vert(d,w-(c+.5)*w/cols,h*.04,r.choice(I),Y,s,(20,14,12) if r.random()<.75 else (170,20,18),1.02,1);d.text((w-(c+.5)*w/cols,h*.93),r.choice(['三百円','四百円','五百円','六百円','二百八十円']),(150,20,16),f(M,s*.34),'mm')
    dirt(im,.22,seed).save(f'{O}/{n}.jpg',quality=88)
menu('menu_a',900,900,6,(226,206,160),1);menu('menu_b',700,1000,4,(238,230,210),2);menu('menu_c',1400,420,12,(232,214,170),3)
im=Image.new('RGB',(1400,2048),(236,232,226));d=ImageDraw.Draw(im)
for j in range(2):
    y0=60+j*1000;d.rectangle((40,y0,1360,y0+190),(206,40,62));d.text((700,y0+95),['高価買取','飲み放題'][j],(255,250,240),f(N,150),'mm')
    for r_ in range(5):
        for c in range(8):
            x,y=58+c*162,y0+215+r_*150;q=R.choice([(60,60,66),(120,80,40),(170,140,90),(40,50,90),(90,40,36),(190,190,186)]);d.rectangle((x,y,x+148,y+138),(250,248,244));g=R.random()
            if g<.4:d.rounded_rectangle((x+38,y+12,x+108,y+90),10,q)
            elif g<.7:d.ellipse((x+30,y+14,x+118,y+92),q);d.ellipse((x+52,y+32,x+96,y+74),(230,226,216))
            else:d.polygon([(x+34,y+90),(x+58,y+16),(x+92,y+16),(x+116,y+90)],q)
            d.text((x+74,y+116),str(R.randint(2,98)*100)+'円',(196,24,40),f(M,28),'mm')
dirt(im,.14,9).save(O+'/posters.jpg',quality=88)
for n,bg,fg,t in(('noren_navy',(22,30,58),(226,220,204),'酒処'),('noren_red',(150,24,20),(236,226,206),'もつ焼'),('noren_white',(222,214,196),(24,20,18),'月の家')):
    im=Image.new('RGB',(1200,400),bg);d=ImageDraw.Draw(im)
    for i,k in enumerate(t):d.text((1200*(i+.5)/len(t),200),k,fg,f(Y,230),'mm',stroke_width=3,stroke_fill=fg)
    dirt(im,.18,3).save(f'{O}/{n}.jpg',quality=88)
# stickers and small papers that collect on every post
im=Image.new('RGB',(1024,1024),(34,30,28));d=ImageDraw.Draw(im)
for i in range(90):
    x,y=R.randint(0,1000),R.randint(0,1000);w,h=R.randint(60,170),R.randint(50,190);g=Image.new('RGBA',(w,h),R.choice([(230,226,214,255),(200,40,36,255),(30,60,120,255),(236,190,40,255),(20,20,22,255),(60,120,80,255)]));e=ImageDraw.Draw(g);e.text((w/2,h/2),R.choice(['禁煙','貸店舗','猫','祭','夜','防犯','募集','月','音']),R.choice([(20,16,14),(240,236,226),(190,20,20)]),f(N,min(w,h)*.42),'mm');g=g.rotate(R.uniform(-9,9),expand=True,resample=3);im.paste(g,(x,y),g)
dirt(im,.3,5).save(O+'/stickers.jpg',quality=88)
