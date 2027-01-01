# python3 tools/pit-pack.py <workdir> [folder with ambientCG scans]: m.npy, v.npy from pit.py -> assets/pit-m.webp, pit-v.webp; the scans -> assets/pit-g.webp
import numpy as np,sys,os
from PIL import Image,ImageFilter
D=sys.argv[1];A=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/assets/'
sv=lambda a,n,q:(Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(A+n,quality=q,method=6),print(n,os.path.getsize(A+n)//1024,'KB'))
if os.path.exists(D+'/m.npy'):sv(np.load(D+'/m.npy').astype(np.float32),'pit-m.webp',50)
if os.path.exists(D+'/v.npy'):
    l=np.load(D+'/v.npy').astype(np.float32);l=l/np.percentile(l.reshape(-1,3),99.5,axis=0);im=Image.fromarray((np.sqrt(np.clip(l,0,1))*255+.5).astype(np.uint8)).filter(ImageFilter.MedianFilter(3));im.save(A+'pit-v.webp',quality=70,method=6);print('pit-v.webp',os.path.getsize(A+'pit-v.webp')//1024,'KB')
if len(sys.argv)>2: # one tile of wear, 35 cm: r how easily the paint lets go here, g scratches, b fingers and dust
    T=sys.argv[2];rd=lambda n,k:np.asarray(Image.open(f'{T}/{n}/{n}_1K-JPG_{k}.jpg').convert('L')).astype(np.float32)/255
    rng=np.random.default_rng(5);S=1024;fx=np.fft.fftfreq(S)*S;k=np.hypot(fx,fx[:,None]);k[0,0]=1
    def fbm(p,lo,hi):
        n=np.fft.ifft2(np.fft.fft2(rng.standard_normal((S,S)))*k**-p*(k>lo)*(k<hi)).real;return np.clip(.5+n/n.std()*.18,0,1)
    m=rd('PaintedMetal004','Metalness');mb=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))).astype(np.float32)/255
    r=np.clip(.52*fbm(1.0,3,420)+.30*fbm(.5,30,420)+.30*np.maximum(m*.9,mb),0,1)
    s=rd('Scratches005','Opacity');s1=rd('Scratches001','Opacity');g=np.clip(np.maximum(np.maximum(s*1.6,np.rot90(s)*1.3),np.maximum(s1-.3,0)*.8+np.maximum(np.rot90(s1)-.45,0)*.8),0,1)
    b=np.clip(rd('Fingerprints009','Opacity')*.8+rd('SurfaceImperfections013','Opacity')*.45,0,1);sv(np.stack([r,g,b],-1),'pit-g.webp',74)
