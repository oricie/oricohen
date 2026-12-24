# The shared detail sheet of surface.js: eight CC0 scans from ambientcg.com, 256 px each, in one grey picture of 1024 x 2048.
# Rows from the top: normal x, normal y, roughness (stretched, mean 128), light and dark of the colour (mean 128). usage: detail.py <folder with the unpacked 1K-JPG sets> <out.webp>
import sys,numpy as np
from PIL import Image
D,out=sys.argv[1:3];N=['Concrete034','PaintedPlaster017','PaintedMetal006','Fabric026','Metal038','Leather026','Rust006','CorrugatedSteel005'];S=256;K=[1.0,2.2,1.6,1.2,5.0,6.0,2.0,0.0];CR=[1,.5,1,.33,.6,.4,1,1]
o=np.zeros((S*8,S*4),np.uint8)
def rd(n,k,c):
    im=Image.open(f'{D}/{n}/{n}_1K-JPG_{k}.jpg').convert('RGB');return np.asarray(im.resize((S,S),Image.LANCZOS),np.float32)/255
def flat(a,w):  # take out the slow change so that the tile does not show, bring to mean 128
    f=np.fft.fft2(a);u=np.hypot(np.fft.fftfreq(S)*S,(np.fft.fftfreq(S)*S)[:,None]);f*=1-np.exp(-(u/2.2)**2);a=np.fft.ifft2(f).real;s=np.abs(a).mean()+1e-5;return np.clip(.5+a/s*w,0,1)
for i,n in enumerate(N):
    x,y=i%4*S,i//4*S;nm=rd(n,'NormalGL',1)*2-1;r=rd(n,'Roughness',1)[...,0];c=rd(n,'Color',1).mean(-1)
    for q,a in enumerate([.5+nm[...,0]*K[i]*.5,.5+nm[...,1]*K[i]*.5,flat(r,.13),flat(c,.13)]):o[q*S*2+y:q*S*2+y+S,x:x+S]=np.clip(a*255,0,255).astype(np.uint8)
Image.fromarray(o).save(out,quality=72,method=6)
