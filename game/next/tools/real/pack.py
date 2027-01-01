# python -I pack.py <dir of scan.py> <signs.webp> <assets>: real.bin (header, then positions int16, normals int8, uv uint16, index) and one picture a thing
import sys,json,struct,shutil,numpy as np
from PIL import Image
d,sg,o=sys.argv[1:4];PX={'digger':2048,'cub':1536,'van':1024,'drum':1024,'drum2':1024,'signal':1024,'pole':1024};H={};B=b''
def al(b):return b+b'\0'*(-len(b)%4)
for k in PX:
    z=np.load(d+'/'+k+'.npz');H[k]=[]
    for a,i in((z['a'],z['i']),(z['b'],z['j'])):
        # blender: x right, y back, z up -> game: x, y up, z
        p=np.stack([a[:,0],a[:,2],-a[:,1]],1);n=np.stack([a[:,3],a[:,5],-a[:,4]],1);s=float(np.abs(p).max());big=len(a)>65535
        H[k].append(dict(o=len(B),n=len(a),t=len(i),s=s,b=int(big)));B+=al((p/s*32767).round().astype('<i2').tobytes())+al((n*127).round().clip(-127,127).astype('i1').tobytes())+al((np.stack([a[:,6],a[:,7]],1).clip(0,1)*65535).round().astype('<u2').tobytes())+al(i.astype('<u4' if big else '<u2').tobytes())
    m=Image.open(d+'/'+k+'.png').convert('RGB').resize((PX[k],)*2,Image.LANCZOS)
    # white paint is 0.6 at most, and years of Tokyo rain lie on it
    if k=='van':a=np.asarray(m).astype(float);r=np.random.default_rng(2);g=lambda q:np.asarray(Image.fromarray((r.random((q,q))*255).astype('u1')).resize((PX[k],)*2,Image.BICUBIC))/255;w=.70+.10*g(24)+.10*g(160)+.05*g(700);a=a*w[...,None]*np.array([1,.975,.92]);m=Image.fromarray(a.clip(0,255).astype('u1'))
    if k=='cub':m=Image.fromarray((np.asarray(m)*.84).astype('u1'))
    if k=='pole':m=Image.fromarray((np.asarray(m)*.66).astype('u1'))   # years of soot
    if k=='signal':   # the lamps are lit by the game: the painted lenses are dark glass
        a=np.asarray(m).astype(float);mx,mn=a.max(2),a.min(2);q=((mx-mn)>.45*mx)&(mx>40)&(a[...,2]<a[...,1]*1.25);a[q]*=.22;m=Image.fromarray(a.clip(0,255).astype('u1'))
    m.save(o+'/real-'+k+'.webp',quality=84,method=6)
    # slope in r g, and shade, roughness, metal
    for q,e in(('n',80),('m',78)):
        if k in('digger','cub'):   # scans: no slope of their own, and roughness from how light the paint is: clean and light shines, dark is grease, dust and rubber
            if q=='n':continue
            f=np.asarray(Image.open(d+'/'+k+'-m.png').convert('RGB')).astype(float)/255;L=(np.asarray(Image.open(d+'/'+k+'.png').convert('L').resize(f.shape[1::-1]))/255.).clip(0,1);f[...,1]=(.80 if k=='digger' else .62)-.34*L;f[...,2]=.06 if k=='digger' else .30;Image.fromarray((f.clip(0,1)*255).astype('u1')).save(d+'/'+k+'-M.png');Image.open(d+'/'+k+'-M.png').resize((1024,1024),Image.LANCZOS).save(o+'/real-'+k+'-m.webp',quality=74,method=6);continue
        z=PX[k]//(2 if q=='m' and PX[k]>1024 else 1);Image.open(d+'/'+k+'-'+q+'.png').convert('RGB').resize((z,z),Image.LANCZOS).save(o+'/real-'+k+'-'+q+'.webp',quality=e,method=6)
h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(o+'/real.bin','wb').write(struct.pack('<I',len(h))+h+B);sg==o+'/real-signs.webp' or shutil.copy(sg,o+'/real-signs.webp');print(len(B)//1024,'KB',{k:[q['t']//3 for q in H[k]] for k in H})
