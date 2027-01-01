# python -I pack.py <dir of car.py> <assets>: three cars and a wheel into cars.bin, cars-c.webp (colour), cars-n.webp (near: normal xy, shade; far: paint, lamp, chrome)
import sys,json,struct,numpy as np
from PIL import Image
D,A=sys.argv[1:3];S=2688
TILE={'crown0':(0,0,1344),'corolla0':(1344,0,1344),'carry0':(0,1344,1344),'crown1':(1344,1344,448),'corolla1':(1792,1344,448),'carry1':(2240,1344,448),'wheel0':(1344,1792,384),'wheel1':(1728,1792,128)}
IC=np.zeros((S,S,3),'f4');IN=np.zeros((S,S,3),'f4');IN[...,:2]=.5;IN[...,2]=1;H={};B=b''
def raster(p,u,R,use):   # where on the car every texel of these triangles lies
    P=np.full((R,R,3),np.nan,'f4')
    for i in np.nonzero(use)[0]:
        a=u[i*3:i*3+3]*R;q=p[i*3:i*3+3];lo=np.floor(a.min(0)).astype(int)-2;hi=np.ceil(a.max(0)).astype(int)+2;x,y=np.meshgrid(np.arange(max(lo[0],0),min(hi[0],R)),np.arange(max(lo[1],0),min(hi[1],R)))
        if not x.size:continue
        d=(a[1]-a[0]);e=(a[2]-a[0]);det=d[0]*e[1]-d[1]*e[0]
        if abs(det)<1e-9:continue
        X=x+.5-a[0][0];Y=y+.5-a[0][1];s=(X*e[1]-Y*e[0])/det;t=(d[0]*Y-d[1]*X)/det;m=2.2/np.sqrt(abs(det));ok=(s>-m)&(t>-m)&(s+t<1+m);P[y[ok],x[ok]]=(q[0]+s[...,None]*(q[1]-q[0])+t[...,None]*(q[2]-q[0]))[ok]
    return P
def lamps(c,P,on,it=''):   # a lens of the eighties: prisms standing in rows, a reflector that gathers in the middle
    n=~np.isnan(P[...,0])&on;r,g=c[...,0],c[...,1];q=g/np.maximum(r,.01);kind=np.where(r<.02,0,np.where(q>.85,1,np.where(q>.22,2,3)))*n;kind=np.where((kind==3)&(P[...,1]<0),2,kind)
    for front in(1,0):
        for k in(1,2,3):
            m=(kind==k)&((P[...,1]<0)==bool(front))
            if m.sum()<4:continue
            x,z=P[m][:,0],P[m][:,2];w=np.ones(len(x));X=np.minimum(x,0)
            # every lamp of this colour by itself, parted by height and by gaps across
            lab=np.zeros(len(x),int);o=np.argsort(z);zz=z[o];cut=np.nonzero(np.diff(zz)>.03)[0]+1;
            for a in cut:lab[o[a:]]+=1
            hot=np.zeros(len(x))
            for l in range(lab.max()+1):
                s=lab==l;cx,cz=np.percentile(x[s],[4,96]),np.percentile(z[s],[4,96]);hw,hh=max(.02,(cx[1]-cx[0])/2),max(.015,(cz[1]-cz[0])/2)
                two=k!=2 and hw>hh*1.7;cs=[cx[0]+hw*.5,cx[1]-hw*.5] if two else [(cx[0]+cx[1])/2];rr=min(hh*1.05,hw) if not two else hh*.95
                h=0
                for c0 in cs:h=np.maximum(h,np.exp(-(((x[s]-c0)/rr)**2+((z[s]-cz.mean())/(hh*.9))**2)*1.1))
                hot[s]=h;print('lamp',front,k,l,s.sum(),'x',cx.round(2),'z',cz.round(2))
            rib=.5+.5*np.cos(x*2*np.pi/(.0105 if k==1 else .009));row=.5+.5*np.cos(z*2*np.pi/(.021 if k==1 else .009));tex=(.62+.38*rib)*(.80+.20*row)
            if it=='crown' and k==1 and not front:c[m]=np.array([.20,.020,.016])*(.6+.4*rib)[:,None];continue
            base={1:np.array([.86,.88,.90]),2:np.array([.95,.36,.03]),3:np.array([.80,.030,.018])}[k];c[m]=base*((.20+.80*hot)*tex)[:,None]
    return c
for n,(x0,y0,R) in TILE.items():
    it,l=n[:-1],n[-1];d=np.load(f'{D}/{n}.npz');m=np.load(f"{D}/{it}m{'1' if l=='1' else ''}.npz");p,nr,u,k=d['p'],d['n'],d['u'],d['k'];c=m['c'].astype('f4');a=m['a'].astype('f4');N=m['n'].astype('f4')
    if it=='wheel':a=np.clip(a*1.3,.3,1);c=np.where(c>.3,c*.42,c*.8);k=np.where(k==3,4,k)
    if it!='wheel':
        tri=k[::3];P=raster(p,u,R,np.isin(tri,(5,6)) if l=='0' else np.ones(len(tri),bool));c=lamps(c,P,np.ones((R,R),bool) if l=='0' else N[...,1]>.5,it)
    if n=='carry0': # the maker's letters stood here and would be mirrored: plain steel
        G0=raster(p,u,R,k[::3]==0);f=(G0[...,1]<-1.30)&(G0[...,2]>.64)&(G0[...,2]<1.0)&(G0[...,0]>-.40);N[f]=(.5,.5,1);a[f]=.85;c[f]=1
    if l=='0':c=c*np.clip(.35+.65*a[...,None]*1.25,0,1);t=np.stack([N[...,0],N[...,1],np.clip(a*1.15,0,1)],-1)
    else:c=c*np.clip(.30+.7*np.where(a<.1,.75,a)[...,None]*1.2,0,1);t=N;t[...,2]=N[...,2] if it=='wheel' else N[...,2]
    Y=S-y0-R;IC[Y:Y+R,x0:x0+R]=c;IN[Y:Y+R,x0:x0+R]=t
    # game axes: x=-x, y=z, z=y
    G=np.stack([-p[:,0],p[:,2],p[:,1]],1);GN=np.stack([-nr[:,0],nr[:,2],nr[:,1]],1);U=(u*R+[x0,Y])/S;s=float(np.abs(G).max())
    if it!='wheel':e=np.abs(G[:,0])<.0015;G[e,0]=0
    row=np.concatenate([np.round(G/s*32767),np.round(GN*127),np.round(U*65535),k[:,None]],1).astype('i4');q,inv=np.unique(row,axis=0,return_inverse=True);inv=inv.ravel()
    o=len(B);pad=lambda b:b+b'\0'*(-len(b)%4)
    B+=pad(q[:,:3].astype('<i2').tobytes())+pad(q[:,3:6].astype('i1').tobytes())+pad(q[:,6:8].astype('<u2').tobytes())+pad(q[:,8].astype('u1').tobytes())+pad(inv.astype('<u2').tobytes());H[n]=dict(o=o,n=len(q),t=len(inv),s=s);print(n,'verts',len(q),'tris',len(inv)//3)
    assert len(q)<65536
h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(A+'/cars.bin','wb').write(struct.pack('<I',len(h))+h+B)
sr=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.clip(x,1e-6,1)**(1/2.4)-.055)
im=lambda x:Image.fromarray((np.clip(x[::-1],0,1)*255+.5).astype('u1'))
im(sr(np.clip(IC,0,1))).save(A+'/cars-c.webp',quality=86,method=6);im(IN).save(A+'/cars-n.webp',quality=95,method=6,use_sharp_yuv=True)
