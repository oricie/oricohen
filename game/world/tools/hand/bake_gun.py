# The pistol's pictures (g_d, g_n, g_r).  python bake_gun.py
import numpy as np;from PIL import Image,ImageFilter,ImageDraw
# ---- the pistol: dark phosphate finish, bare steel on the corners that rub in a holster
g=np.load('gun.npz');S=1024;im=lambda i:np.asarray(Image.open(f'tx/gun_Image_{i}.png').convert('RGB')).astype('f4')/255;c,o,nn=im(0),im(1),im(2);E=Image.new('L',(S*2,S*2),0);D=ImageDraw.Draw(E)
for k in(1,2,3,4):
    p,u,ii=g[f'p{k}'],g[f'u{k}'],g[f'i{k}'];fn=np.cross(p[ii[:,1]]-p[ii[:,0]],p[ii[:,2]]-p[ii[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;ed={};ce=p[ii].mean(1);key=np.round(p*2e5).astype(int)
    for t,q in enumerate(ii):
        for a,b in((0,1),(1,2),(2,0)):ed.setdefault(tuple(sorted((tuple(key[q[a]]),tuple(key[q[b]])))),[]).append((t,q[a],q[b]))
    for v in ed.values():
        if len(v)!=2:continue
        a,b=v;ca=fn[a[0]]@fn[b[0]]
        if ca<.86 and (ce[b[0]]-ce[a[0]])@fn[a[0]]<-1e-6 and np.linalg.norm(p[a[1]]-p[a[2]])>.002:
            for e in v:D.line([tuple(u[e[1]]*S*2),tuple(u[e[2]]*S*2)],fill=255,width=7)
E=np.asarray(E.filter(ImageFilter.GaussianBlur(2.6)).resize((S,S),Image.BOX)).astype('f4')/255;nz=lambda s,q:np.asarray(Image.fromarray(np.random.default_rng(q).random((S//s+3,S//s+3)).astype('f4')).resize((S,S),Image.BICUBIC))
met=o[:,:,2]>.5;ew=np.clip(E*1.5*np.clip(nz(26,1)*1.5-.35+.5*(nz(5,2)-.5),0,1),0,1)*met;brass=(c[:,:,0]-c[:,:,2])>.15
l=c**2.2;m=np.where(met[...,None],np.clip(l*1.9+.012,0,.5)*np.array([.97,1.,1.04]),l*.9+.004);m=np.where(brass[...,None],l,m);m=m*(1-ew[...,None])+np.array([.42,.41,.39])*ew[...,None]
scr=np.clip(nz(3,4)*nz(40,5)*2.2-1.05,0,1)*met;m+=scr[...,None]*.10
Image.fromarray((np.clip(m,0,1)**(1/2.2)*255).astype('u1')).save('g_d.webp',quality=86,method=6)
ro=np.where(met,np.clip(.30+.45*o[:,:,1]*.8+.10*(nz(60,7)-.5),.28,.7),np.clip(o[:,:,1],.5,.8));ro=ro*(1-ew)+.27*ew
Image.fromarray((np.stack([np.ones_like(ro),ro,met*1.],2)*255).astype('u1')).save('g_r.webp',quality=86,method=6);Image.fromarray((nn*255).astype('u1')).save('g_n.webp',quality=86,method=6)
