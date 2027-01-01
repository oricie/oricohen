# One photograph -> a street one can step into: colour and depth of what is seen, and of what stands behind it.
# The street floor sets the scale: along it depth must run as a plane does under an eye 1.5 m up, so horizon and lens give true metres.
#   layers.py model photo outdir [crop x0,y0,x1,y1] [horizon, part of the height] [floor strip x0,x1,y0] [vertical fov]
import sys,json,numpy as np,onnxruntime as ort
from PIL import Image,ImageFilter
A=sys.argv+['']*9;im=Image.open(A[2]).convert('RGB');O=A[3]
if A[4]:
    b=[float(v) for v in A[4].split(',')];w,h=im.size;im=im.crop((int(b[0]*w),int(b[1]*h),int(b[2]*w),int(b[3]*h)))
VH=float(A[5] or .55);G=[float(v) for v in (A[6] or '.4,.6,.75').split(',')];FOV=float(A[7] or 54.4);EYE=1.5;ZF=70.
s=ort.InferenceSession(A[1],providers=['CPUExecutionProvider']);M=np.array([.485,.456,.406]);D=np.array([.229,.224,.225])
def dep(im,L):
    w,h=im.size;k=L/max(w,h);W,H=[max(14,round(v*k/14)*14) for v in (w,h)];x=((np.asarray(im.resize((W,H),3))/255-M)/D).transpose(2,0,1)[None].astype('f4');return s.run(None,{'image':x})[0].squeeze()
def rs(a,W,H):return np.asarray(Image.fromarray(a.astype('f4')).resize((W,H),Image.BILINEAR))
# the coarse pass knows the whole street, the fine one the edges
c=dep(im,700);f=dep(im,1680);H,W=f.shape;c=rs(c,W,H)
bl=lambda a,r:rs(rs(a,max(2,W//r),max(2,H//r)),W,H)
k=np.polyfit(f.ravel()[::7],c.ravel()[::7],1);d=np.polyval(k,f);d=d+bl(c-d,24)
v=(np.arange(H)+.5)/H;sel=d[int(G[2]*H):int(.99*H),int(G[0]*W):int(G[1]*W)];a,b0=np.polyfit(v[int(G[2]*H):int(.99*H)],np.median(sel,1),1)
F=.5/np.tan(np.radians(FOV)/2);inv=(d-(a*VH+b0))/(a*F*EYE)          # 1/z in 1/m, z along the floor = F*EYE/(v-horizon)
inv=np.clip(inv,1/ZF,1/1.1);print('inv pct',np.percentile(inv,[1,25,50,75,99]).round(3),'below floor of range',float((d<a*VH+b0).mean()));d=inv
def ext(a,r,fn):
    for _ in range(r):
        p=np.pad(a,1,'edge');a=fn.reduce([p[1:-1,1:-1],p[:-2,1:-1],p[2:,1:-1],p[1:-1,:-2],p[1:-1,2:]])
    return a
# snap soft edges to one side or the other
mn,mx=ext(d,3,np.minimum),ext(d,3,np.maximum);J=mx-mn;J2=ext(d,13,np.maximum)-ext(d,13,np.minimum);e=(J>.09*mx)&(J>.5*J2)   # a real step, not a wall that runs away from us: that one climbs evenly
d=np.where(e,np.where(d-mn<mx-d,mn,mx),d)
# behind: only what is farther than the things that cover it, spread under them from their edges
far=ext(d,26,np.minimum);far=np.minimum(d,bl(far,8)*1.0+.002);nearE=ext(e.astype('f4'),26,np.maximum)>0;cover=ext((((d-far)>.12*d)&nearE).astype('f4'),3,np.maximum)
col=np.asarray(im.resize((W,H),3)).astype('f4');w=1-cover;pyr=[]
def down(a):return np.asarray(a[:a.shape[0]//2*2,:a.shape[1]//2*2]).reshape(a.shape[0]//2,2,a.shape[1]//2,2,-1).mean((1,3))
cur=np.dstack([col*w[...,None],d*w,w])
while min(cur.shape[:2])>4:pyr.append(cur);cur=down(cur)
fill=cur[...,:4]/np.maximum(cur[...,4:],1e-4)
for p in reversed(pyr):
    h2,w2=p.shape[:2];up=np.dstack([rs(fill[...,i],w2,h2) for i in range(4)]);a=np.clip(p[...,4:]*1.0,0,1);fill=np.where(a>1e-3,p[...,:4]/np.maximum(a,1e-3)*a+up*(1-a),up)
bc=fill[...,:3];bd=np.minimum(fill[...,3],d)
def pack(a,b=None):v=np.clip(a*65535,0,65535).astype('u2');return Image.fromarray(np.dstack([v>>8,v&255,v*0 if b is None else b*255]).astype('u1'))
full=im.resize((round(im.width*min(1,4200/max(im.size))),round(im.height*min(1,4200/max(im.size)))),3)
full.save(O+'/front.webp',quality=82,method=5);Image.fromarray(np.clip(bc,0,255).astype('u1')).save(O+'/back.webp',quality=82)
E2=ext(e.astype('f4'),2,np.maximum)[::2,::2]>0;g=lambda a,b=None:pack(a[::2,::2],b);g(d,E2).save(O+'/fd.webp',lossless=True,exact=True);g(bd).save(O+'/bd.webp',lossless=True,exact=True)
json.dump(dict(w=len(d[0,::2]),h=len(d[::2]),vh=VH,fov=FOV,asp=im.width/im.height),open(O+'/m.json','w'));Image.fromarray((np.clip(d/d.max(),0,1)**.5*255).astype('u1')).save(O+'/depth.jpg')
print(im.size,W,H,open(O+'/m.json').read())
