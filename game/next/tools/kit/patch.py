# Sews the patches: every stitch is a real strand (Cycles thick curves) laid over the cloth, with a merrowed edge and loose ends.
#   python patch.py <work> <out folder> <px> <samples> name,name...
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,math,numpy as np,designs as Q
from kitlib import mat,area,V,link,P as PX
from PIL import Image,ImageDraw,ImageFilter
def binary_erosion(a,iterations):return np.asarray(Image.fromarray((a*255).astype('uint8')).filter(ImageFilter.MinFilter(iterations*2+1)))>127
wk,out,px,sm=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);Q.D.wk=wk;R=Q.R;os.makedirs(out,exist_ok=True)
for name in sys.argv[5].split(','):
    rng=np.random.default_rng(sum(map(ord,name)));bpy.ops.wm.read_factory_settings(use_empty=True);p=Q.P[name]();S=[]          # strands: points, radius, colour
    outl=np.array(p.shape,float);im=Image.new('L',(Q.N,Q.N),0);ImageDraw.Draw(im).polygon([tuple(q) for q in outl*R],fill=255);inside=np.asarray(im)>0
    wob=lambda a:a*(1+rng.normal(0,.055))
    def fill(mask,col,ang,h,pitch,split,z0):
        c=np.array(Q.rgb(col));t=math.radians(ang);u=np.array([math.cos(t),math.sin(t)]);v=np.array([-u[1],u[0]]);ys,xs=np.nonzero(mask)
        if not len(xs):return
        pr=(xs*v[0]+ys*v[1])/R;pa=(xs*u[0]+ys*u[1])/R;s=pr.min()+pitch/2;k=0;T=np.arange(pa.min()-.3,pa.max()+.3,.12)
        while s<pr.max():
            X=T*u[0]+s*v[0];Y=T*u[1]+s*v[1];xi=np.clip((X*R).astype(int),0,Q.N-1);yi=np.clip((Y*R).astype(int),0,Q.N-1);m=mask[yi,xi]&(X>0)&(X<100)&(Y>0)&(Y<100);e=np.flatnonzero(np.diff(np.concatenate([[0],m.astype(int),[0]])))
            for a,b in zip(e[::2],e[1::2]):
                a,b=T[a]-.12,T[min(b,len(T)-1)]
                if b-a<.25:continue
                cut=[a,b];L=split or(7.5 if b-a>9 else 0)
                if L:q=a+((k%4)*.25+rng.uniform(-.05,.05))*L;cut=[a]+[w for w in np.arange(q,b,L) if a+.7<w<b-.7]+[b]
                for f,g in zip(cut,cut[1:]):
                    l=g-f;n=6;w=np.linspace(0,1,n);hh=min(h,.16+l*.13)*(2.3 if rng.random()<.006 else 1)*(1+rng.normal(0,.06));sl=rng.normal(0,.05);pts=np.stack([(f+l*w)*u[0]+(s+sl*w)*v[0],(f+l*w)*u[1]+(s+sl*w)*v[1],z0+hh*np.sin(np.pi*w)**.55],1);S.append((pts,pitch*.56,wob(c)))
            s+=pitch;k+=1
    if not p.twill:fill(inside,p.ground,0,.3,.42,4,.1)
    M=[np.asarray(l[0])>127 for l in p.L];up=np.zeros_like(inside)                     # what lies under later thread is left out, a hair of overlap stays
    for i in range(len(M)-1,-1,-1):m=M[i];M[i]=m&~binary_erosion(up,iterations=3);up=up|m
    for i,(m,(_,col,ang,h,pitch,split)) in enumerate(zip(M,p.L)):fill(m&inside,col,ang,h,pitch,split,.12+i*.07)
    # merrowed edge: heavy yarn thrown over the rim, leaning
    d=np.roll(outl,-1,0)-outl;ln=np.hypot(*d.T);cum=np.concatenate([[0],np.cumsum(ln)]);ct=outl.mean(0);c=np.array(Q.rgb(p.edge));n=int(cum[-1]/.62)
    at=lambda s:(lambda j:outl[j]+d[j]*((s%cum[-1])-cum[j])/max(ln[j],1e-6))(min(len(outl)-1,np.searchsorted(cum,s%cum[-1],'right')-1))
    area2=sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(outl,np.roll(outl,-1,0)));sg=1 if area2>0 else -1
    for i in range(n):
        s=i*cum[-1]/n;A=at(s);B=at(s+.9);g=at(s+.6)-at(s-.6);g=g/max(1e-6,np.hypot(*g));o=np.array([g[1],-g[0]])*sg;r=1+rng.normal(0,.03);q=[]
        for w,(e,z) in zip(np.linspace(0,1,7),((-3.0,.25),(-2.5,1.0),(-1.6,1.55),(-.5,1.6),(.4,1.1),(.75,.25),(.45,-.6))):b=A+(B-A)*w+o*e*r;q.append((b[0],b[1],z*r))
        S.append((np.array(q),.40,wob(c)))
    for i in range(9):                                      # loose ends
        A=at(rng.uniform(0,cum[-1]));a=rng.uniform(0,6.28);l=rng.uniform(2,6);w=np.linspace(0,1,8);S.append((np.stack([A[0]+np.cos(a+w*rng.uniform(-2,2))*l*w,A[1]+np.sin(a+w*rng.uniform(-2,2))*l*w,.8+w*1.2],1),.09,wob(c)))
    # worn on a jacket for a year: sun has eaten one side, a hand has greased the other, soot sits at the rim, some rows are rubbed to fluff, lint clings
    g=lambda c_:np.asarray(Image.fromarray(rng.normal(0,1,(c_,c_)).astype('float32')).resize((200,200),Image.BICUBIC));F1,F2,F3=g(5),g(12),g(34);ab=F2*.7+F3*.5;DI=np.array([.055,.045,.028]);W=[]
    for q,(pt,rd,cc) in enumerate(S):
        x,y,z=pt.mean(0);X,Y=int(np.clip(x*2,0,199)),int(np.clip(y*2,0,199));e=min(1,max(0,(np.hypot(x-50,y-50)-36)/12));su=np.clip(.42+.5*F1[Y,X],0,1);k=cc*(1-.0)+0;lu=k.mean();k=k*(1-.30*su)+(lu*.55+.13)*.30*su;d_=np.clip(.10+.20*F2[Y,X]+.10*F3[Y,X]+.20*e,0,.62);k=k*(1-d_)+DI*d_
        if ab[Y,X]>1.05:k=k*.72+.28*np.array([.42,.40,.34]);rd=rd*.86;pt=pt.copy();pt[:,:2]+=rng.normal(0,.09,(len(pt),2));pt[:,2]+=np.abs(rng.normal(0,.10,len(pt)))
        W.append((pt,rd,np.clip(k,0,1)))
        if (ab[Y,X]>.8 and rng.random()<.10) or rng.random()<.012:
            a=rng.uniform(0,6.28);l=rng.uniform(.6,2.);w=np.linspace(0,1,5);b=a+w*rng.uniform(-2,2);W.append((np.stack([x+np.cos(b)*l*w,y+np.sin(b)*l*w,z+.35+.5*w],1),.035,np.clip(k*1.4+.05,0,1)))
    for _ in range(26):
        x,y,a,l=rng.uniform(12,88),rng.uniform(12,88),rng.uniform(0,6.28),rng.uniform(1.2,5);w=np.linspace(0,1,7);b=a+w*rng.uniform(-2.6,2.6);W.append((np.stack([x+np.cos(b)*l*w,y+np.sin(b)*l*w,np.full(7,1.5)],1),.04,np.array([.42,.41,.38])))
    S=W
    cu=bpy.data.hair_curves.new('t');cu.add_curves([len(s[0]) for s in S]);K=.01
    pos=np.concatenate([s[0] for s in S]);pos=np.stack([pos[:,0]*K,-pos[:,1]*K,pos[:,2]*K],1).astype('float32');cu.points.foreach_set('position',pos.ravel());rad=np.concatenate([np.full(len(s[0]),s[1]*K) for s in S]).astype('float32')
    a=cu.attributes.get('radius') or cu.attributes.new('radius','FLOAT','POINT');a.data.foreach_set('value',rad);a=cu.attributes.new('c','FLOAT_COLOR','CURVE');a.data.foreach_set('color',np.array([(*np.clip(s[2],0,1),1) for s in S],'float32').ravel())
    link(bpy.data.objects.new('t',cu));m=mat('th',ro=.50,sheen=.2);N=m.node_tree;b=N.nodes['Principled BSDF'];b.inputs['Specular IOR Level'].default_value=.55;q=N.nodes.new('ShaderNodeAttribute');q.attribute_name='c';N.links.new(q.outputs['Color'],b.inputs['Base Color']);cu.materials.append(m)
    # the cloth: diagonal twill
    me=bpy.data.meshes.new('g');me.from_pydata([(x*K,-y*K,0) for x,y in outl],[],[list(range(len(outl)))]);g=bpy.data.objects.new('g',me);link(g);m=mat('tw',Q.rgb(p.ground),.85,sheen=.35);me.materials.append(m);N=m.node_tree;b=N.nodes['Principled BSDF'];co=N.nodes.new('ShaderNodeTexCoord').outputs['Object'];w=N.nodes.new('ShaderNodeTexWave');w.bands_direction='DIAGONAL';w.inputs['Scale'].default_value=23;w.inputs['Distortion'].default_value=.6;N.links.new(co,w.inputs['Vector']);bu=N.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.7;bu.inputs['Distance'].default_value=.004;N.links.new(w.outputs[1],bu.inputs['Height']);N.links.new(bu.outputs[0],b.inputs['Normal']);mp=N.nodes.new('ShaderNodeMapRange');mp.inputs[3].default_value=.55;mp.inputs[4].default_value=1.15;N.links.new(w.outputs[1],mp.inputs[0]);x=N.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[6].default_value=(*Q.rgb(p.ground),1);N.links.new(mp.outputs[0],x.inputs[7]);N.links.new(x.outputs[2],b.inputs['Base Color'])
    o=V((.5,-.5,0));area(o+V((-.8,.85,.75)),o,.16,24,(1,.84,.62));area(o+V((1.1,-.3,.6)),o,.4,7,(.5,.82,1));area(o+V((0,.1,1.8)),o,1.2,16,(.95,1,.95))
    sc=bpy.context.scene;wo=bpy.data.worlds.new('w');sc.world=wo;wo.use_nodes=True;wo.node_tree.nodes['Background'].inputs[0].default_value=(.07,.08,.085,1)
    ca=bpy.data.cameras.new('c');ca.type='ORTHO';ca.ortho_scale=1.;co=link(bpy.data.objects.new('c',ca));co.location=(.5,-.5,5);sc.camera=co;r=sc.render;r.engine='CYCLES';sc.cycles.samples=sm;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.cycles_curves.shape='THICK';sc.cycles_curves.subdivisions=2;r.film_transparent=True;r.resolution_x=r.resolution_y=px;r.threads_mode='FIXED';r.threads=2;v=sc.view_settings;v.view_transform='AgX';v.look='AgX - Medium High Contrast';v.exposure=-.35;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.filepath=f'{out}/{name}.png';bpy.ops.render.render(write_still=True);print('SEWN',name,len(S))
