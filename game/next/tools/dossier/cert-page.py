# the printed sheet of the medal: engraved border on laid stock, folded once by somebody who should not have.   python cert-page.py   (folder with f/, tex/, npm/; writes t_cert.png)
import math,numpy as np,truth as T
from PIL import Image,ImageDraw,ImageFont
T.TX='tex';rng=np.random.default_rng(21);K=250;W,H=int(8.4*K),int(8.6*K)
b=T.paper(rng,W,H,K,(.915,.880,.785),'Paper003',800,fib=.75,fox=20,grease=8,edge=1.05,keep=[(.9,.9,7.5,1.8),(.9,4.3,7.5,7.8)])
b=T.fold(rng,b,K,0,4.27,8.4,4.25,.75);b=T.fold(rng,b,K,7.6,8.6,8.4,7.75,1.)
m=Image.new('L',(W,H));d=ImageDraw.Draw(m)
for a,w in((.40,9),(.475,2),(.80,2),(.86,5)):d.rectangle([a*K,a*K,W-a*K,H-a*K],outline=255,width=w)
def braid(x0,y0,x1,y1):                                     # guilloche: fine lines of two periods, as a rose engine cuts them
    L=math.hypot(x1-x0,y1-y0);n=round(L/.012);v=x0==x1
    for k,(am,per) in enumerate(((.13,L/round(L/.36)),(.085,L/round(L/.36)))):
        for ph in range(8 if k==0 else 4):
            P=[]
            for i in range(n+1):t=i/n*L;o=am*math.sin(t/per*math.pi+ph*math.pi/(4 if k==0 else 2));P.append(((x0+(0 if v else t)+(o if v else 0))*K,(y0+(t if v else 0)+(0 if v else o))*K))
            d.line(P,fill=235,width=2)
a=.638
for q in((a+.2,a,8.4-a-.2,a),(a+.2,8.6-a,8.4-a-.2,8.6-a),(a,a+.2,a,8.6-a-.2),(8.4-a,a+.2,8.4-a,8.6-a-.2)):braid(*q)
for x in(a,8.4-a):
    for y in(a,8.6-a):
        d.ellipse([(x-.2)*K,(y-.2)*K,(x+.2)*K,(y+.2)*K],fill=0);P=[(x+math.cos(t)*(.12+.07*math.cos(t*9)),y+math.sin(t)*(.12+.07*math.cos(t*9))) for t in np.linspace(0,math.tau,300)];d.line([(u*K,v*K) for u,v in P],fill=255,width=2);P=[(x+math.cos(t)*(.09+.05*math.cos(t*7)),y+math.sin(t)*(.09+.05*math.cos(t*7))) for t in np.linspace(0,math.tau,300)];d.line([(u*K,v*K) for u,v in P],fill=255,width=2)
        for r in(.2,.035):d.ellipse([(x-r)*K,(y-r)*K,(x+r)*K,(y+r)*K],outline=255,width=4)
b=T.press(rng,b,m,(.42,.305,.12),K/60,.16,.95,.2)
m=Image.new('L',(W,H));d=ImageDraw.Draw(m);f=lambda s:ImageFont.truetype('npm/old-standard-tt/package/files/old-standard-tt-latin-700-normal.woff',int(s*K))
def line(t,y,s,sp):
    F=f(s);w=sum(F.getlength(c)+sp*K for c in t)-sp*K;x=W/2-w/2
    for c in t:d.text((x,y*K),c,font=F,fill=255,anchor='ls',stroke_width=1);x+=F.getlength(c)+sp*K
line('THE UNITED STATES OF AMERICA',1.33,.30,.012);line('AUTHORIZED BY ACT OF CONGRESS, JULY 2, 1926',1.66,.192,.008);line('THE DISTINGUISHED FLYING CROSS',4.70,.335,.004)
b=T.press(rng,b,m,(.095,.085,.10),K/60,.12,.97,.2);Image.fromarray((np.clip(b,0,1)*255).astype('uint8')).save('t_cert.png')
