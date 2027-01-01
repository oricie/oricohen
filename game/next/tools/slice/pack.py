# Light, quads and scans -> files of the game (assets/slice-*.webp, slice.bin).    TEX=.. python pack.py <bakedir> <assets> [light|tex|mesh ...]
import sys,os,json,gzip,struct
import numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
B,A=sys.argv[1:3];what=sys.argv[3:] or ['light','tex','mesh'];MAX=16.
enc=lambda a:(np.clip(a/MAX,0,1)**(1/3.)*255+.5).astype(np.uint8)                                    # cube root: dark walls keep their steps
def clean(a):
    import oidn
    h,w=a.shape[:2];d=oidn.NewDevice();oidn.CommitDevice(d);f=oidn.NewFilter(d,'RTLightmap');a=np.ascontiguousarray(a,np.float32);r=np.zeros_like(a)
    oidn.SetSharedFilterImage(f,'color',a,oidn.FORMAT_FLOAT3,w,h);oidn.SetSharedFilterImage(f,'output',r,oidn.FORMAT_FLOAT3,w,h);oidn.CommitFilter(f);oidn.ExecuteFilter(f);return r
if what!=['tex']:m=np.load(B+'/mesh.npz');M=m['M'];L=m['L'];P=m['P']
LMS=np.array([2048,4096])
if 'light' in what:
    a=np.load(B+'/lm.npy');out=np.zeros_like(a);ch=np.round(L*LMS).astype(int)
    r=clean(a)
    # the cleaner sees a patchwork; small patches keep their own mean, large ones the cleaned picture, and every patch gets a border of its own colour
    for c in ch:
        x0,y0=c[0];x1,y1=c[2];s=a[y0:y1,x0:x1];w,h=x1-x0,y1-y0
        if w*h<=36:k=s.mean((0,1));t=np.broadcast_to(k,s.shape)
        else:t=r[y0:y1,x0:x1];t=t*(s.mean((0,1))/np.maximum(t.mean((0,1)),1e-5)).clip(.7,1.4)
        out[y0-1:y1+1,x0-1:x1+1]=np.pad(t,((1,1),(1,1),(0,0)),'edge')
    np.save(B+'/clean.npy',out);Image.fromarray(enc(out[::-1])).save(A+'/slice-l.webp',quality=90,method=6)
    fl=np.zeros((252,792,3),np.float32);i=np.where(M[:,4]==6)[0]
    for j in i:                                                                                     # the street from above: u to the right, v downwards from the north-west wall
        x0,y0=ch[j][0];x1,y1=ch[j][2];t=out[y0:y1,x0:x1][::-1];p=P[j];O=np.array([966.7,-826.4]);U=np.array([.6515,-.7586]);N=np.array([.7586,.6515]);q=p[:,[0,2]]-O;u,v=q@U,q@N
        X0,X1=[int(round((z+36)*9)) for z in(u.min(),u.max())];Y0,Y1=[int(round((z+14.7)*9)) for z in(v.min(),v.max())];T=np.stack([np.asarray(Image.fromarray(np.ascontiguousarray(t[...,c])).resize((X1-X0,Y1-Y0),Image.BILINEAR)) for c in range(3)],-1)[::-1];fl[Y0:Y1,X0:X1]=T
    Image.fromarray(enc(fl)).save(A+'/slice-f.webp',quality=92,method=6)
    g=np.load(B+'/cage.npy');ny,nv,nu=g.shape[:3];Image.fromarray(enc(g.transpose(0,1,3,2,4).reshape(ny*nv,6*nu,3))).save(A+'/slice-g.webp',lossless=True,method=6);print('cage',ny,nv,nu)
if 'tex' in what:
    import scene as Sc
    T=os.environ['TEX'];S=768;C=[];K=[]
    for i,n in enumerate(Sc.LAY[:14]):
        o=lambda k,mode:Image.open(f'{T}/{n}_{k}.jpg').convert(mode).resize((S,S),Image.LANCZOS)
        c=np.asarray(o('c','RGB'),np.float32)/255;l=(c**2.2)@np.array([.3,.59,.11]);c=np.where(1,l[...,None]+((c**2.2)-l[...,None])*.35,0)*Sc.GAINS[i];C.append((np.clip(c,0,1)**(1/2.2)*255).astype(np.uint8))
        k=np.asarray(o('n','RGB')).copy();k[...,2]=np.asarray(o('r','L'));K.append(k)
    Image.fromarray(np.concatenate(C)).save(A+'/slice-c.webp',quality=82,method=6);Image.fromarray(np.concatenate(K)).save(A+'/slice-n.webp',quality=84,method=6);Image.open(os.environ['GRIME']).save(A+'/slice-d.webp',quality=80)
if 'mesh' in what:
    k=M[:,4]!=6;P,U,Mk,Lk=P[k],m['UV'][k],M[k],L[k];o=np.argsort(Mk[:,4]==5,kind='stable');P,U,Mk,Lk=P[o],U[o],Mk[o],Lk[o];n=len(P);ng=int((Mk[:,4]==5).sum());R=json.load(open(B+'/rest.json'));O=np.array([966.7,0,-826.4],np.float32)
    st=R['streaks'];sp=np.array([q[0] for q in st],np.float32)-O;sk=np.array([[q[1],int(q[2]*255)] for q in st],np.uint8)
    lm=np.stack([Lk[...,0],Lk[...,1]],-1);b=b''.join([struct.pack('<4I',n,ng,len(st),0),(P-O).astype('<f4').tobytes(),U.astype('<f4').tobytes(),(lm*65535+.5).astype('<u2').tobytes(),Mk[:,[0,4,5,6]].tobytes(),Mk[:,1:4].tobytes(),b'\0'*(-n*7%4),sp.astype('<f4').tobytes(),sk.tobytes()])
    open(A+'/slice.bin','wb').write(b);print('quads',n,'glass',ng,'streaks',len(st),'gz',len(gzip.compress(b))//1024,'KB')
