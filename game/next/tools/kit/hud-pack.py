# grades the card and writes the sheet: python hud-pack.py <render.png> <out.webp> [quality]. The sheet may have any density: the game reads it from the width.
import sys,os,numpy as np
from PIL import Image
a=Image.open(sys.argv[1]).convert('RGBA');q=int(sys.argv[3]) if len(sys.argv)>3 else 66;b=np.asarray(a,float).copy();s=a.width/1148
def grade(x,y,w,h,mul,lift=0,gam=1.):X,Y,W,H=[int(round(v*s)) for v in(x,y,w,h)];r=b[Y:Y+H,X:X+W,:3]/255;r=np.clip(r**gam*np.array(mul)+lift*r.mean(-1,keepdims=True),0,1);b[Y:Y+H,X:X+W,:3]=r*255
grade(0,223,346,157,(1.16,1.075,.90),.02);grade(0,196,164,27,(1.06,1.16,.8))      # the lamp over the map table is warmer than the street
def lamp(x,y,w,h,mul,sat):X,Y,W,H=[int(round(v*s)) for v in(x,y,w,h)];r=b[Y:Y+H,X:X+W,:3]/255;l=r.mean(-1,keepdims=True);k=np.clip((r.max(-1,keepdims=True)-r.min(-1,keepdims=True)-.12)/.25,0,1);b[Y:Y+H,X:X+W,:3]=(r*(1-k)+np.clip((l+(r-l)*sat)*np.array(mul),0,1)*k)*255
grade(841,295,48,20,(1.30,1.42,1.25),.05);lamp(896,292,54,26,(1.0,1.10,.6),1.35);lamp(968,324,90,40,(1.0,1.10,.6),1.35);lamp(954,292,54,26,(.95,.7,.6),1.25);lamp(874,324,90,40,(.95,.7,.6),1.25)   # the film curve bleaches a lit lens; give the glass its colour back
b[b[...,3]<2]=0;Image.fromarray(b.astype('uint8')).save(sys.argv[2],quality=q,method=6,alpha_quality=55);print(a.size,os.path.getsize(sys.argv[2]))
