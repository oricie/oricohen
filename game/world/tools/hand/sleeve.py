# The sleeve of the flight suit (CWU-27/P) as cloth: a tube a little too long for the arm is pushed together over it, hangs, and keeps the folds it finds; at the wrist it is closed round the glove by its tab.
# python sleeve.py <this folder> -> sleeve.npz: both arms in the rest pose of glove.npz
import sys;sys.path.insert(0,sys.argv[1]);import numpy as np,bpy
G=np.load('glove.npz');JP=G['jp'];nm=[str(x) for x in G['nm']];ix=lambda s,n:nm.index(s+'_'+n);unit=lambda v:v/np.linalg.norm(v)
import os
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;K=10.   # scene: 1 unit = 100 mm, cloth likes it
NU,NV=120,108;H0,H1=.036,.285;LONG=1.20;FR=48
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rad=lambda h:(np.interp(h,[H0,.052,.075,.11,.16,.30],[.0370,.0385,.046,.0515,.054,.057]),np.interp(h,[H0,.052,.075,.11,.16,.30],[.0312,.0325,.041,.047,.050,.054]))
arm=lambda h:(np.interp(h,[0,.04,.10,.2,.32],[.029,.031,.038,.046,.049]),np.interp(h,[0,.04,.10,.2,.32],[.0225,.025,.032,.042,.046]))
def tube(nu,hs,R,z=None):
    a=np.arange(nu)/nu*2*np.pi;rx,ry=R(hs);z=hs if z is None else z;V=np.stack([rx[:,None]*np.cos(a),ry[:,None]*np.sin(a),np.broadcast_to(z[:,None],(len(hs),nu))],-1).reshape(-1,3);i=np.arange(len(hs)*nu).reshape(len(hs),nu);j=np.roll(i,-1,1);F=np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4);return V,F
def ob(n,V,F):me=bpy.data.meshes.new(n);me.from_pydata((V*K).tolist(),[],F.tolist());o=bpy.data.objects.new(n,me);S.collection.objects.link(o);return o
V,F=tube(64,np.linspace(-.02,.36,40),arm);a=ob('arm',V,F);a.modifiers.new('c','COLLISION');a.collision.thickness_outer=.012;a.collision.cloth_friction=12
hs=np.linspace(H0,H1,NV);zl=H0+(hs-H0)*LONG;zl[hs<.056]=hs[hs<.056];V,F=tube(NU,hs,rad,zl);r=np.random.default_rng(4);V+=r.normal(0,.00025,V.shape);o=ob('sl',V,F)
# the two ends are led: the cuff stays, the far end comes in and turns a little
o.shape_key_add(name='b');k=o.shape_key_add(name='k');V2=V.copy();h_=np.repeat(hs,NU);z0=V[:,2];t=ss(.06,H1,h_);tw=.16*t;c,s_=np.cos(tw),np.sin(tw);V2[:,0]=V[:,0]*c-V[:,1]*s_+.004*t;V2[:,1]=V[:,0]*s_+V[:,1]*c-.003*t;V2[:,2]=z0-(zl.max()-H1-.002)*t
for i,v in enumerate(V2*K):k.data[i].co=v
k.value=0;k.keyframe_insert('value',frame=1);k.value=1;k.keyframe_insert('value',frame=34)
g=o.vertex_groups.new(name='p');pin=np.clip((.0565-h_)/.006,0,1)+(h_>H1-.004);[g.add([int(i)],float(min(1,pin[i])),'REPLACE') for i in np.where(pin>0)[0]]
m=o.modifiers.new('c','CLOTH');q=m.settings;q.quality=5;q.mass=.28;q.air_damping=2.;q.tension_stiffness=q.compression_stiffness=28;q.shear_stiffness=7;q.bending_stiffness=.55;q.tension_damping=q.compression_damping=10;q.bending_damping=.6;q.vertex_group_mass='p';q.use_dynamic_mesh=False
m.collision_settings.distance_min=.012;m.collision_settings.use_self_collision=True;m.collision_settings.self_distance_min=.010;m.collision_settings.collision_quality=2;m.point_cache.frame_end=FR;S.gravity=(0,-9.8*.8,0);S.frame_end=FR
if not os.path.exists('sleeve_sim.npy'):
    for f in range(1,FR+1):S.frame_set(f);f%12 or print('f',f,flush=True)
    np.save('sleeve_sim.npy',np.array([v.co for v in o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh().vertices]))
Q=np.load('sleeve_sim.npy')/K;Q=Q.reshape(NV,NU,3);print('sim',Q.reshape(-1,3).min(0).round(3),Q.reshape(-1,3).max(0).round(3),np.isnan(Q).any())
for _ in range(2):   # the finest jitter is not cloth
    Z=(np.roll(Q,1,1)+np.roll(Q,-1,1))*.25+Q*.5;Z[1:-1]=Z[1:-1]*.5+(Z[2:]+Z[:-2])*.25;Q=Z
def smooth(a,n,m):
    for _ in range(n):a=(np.roll(a,1,1)+np.roll(a,-1,1))*.25+a*.5;b=a.copy();b[1:-1]=a[1:-1]*.5+(a[2:]+a[:-2])*.25;a=b
    return a
base=smooth(Q,40,40);g_=ss(.058,.085,hs)[:,None,None];Q=Q+(Q-base)*.9*g_;rr=np.linalg.norm(Q[...,:2],axis=2);CV=np.clip((rr-smooth(rr[...,None],22,22)[...,0])*1000,-3,3)   # the folds a little deeper than the stiff cloth of the sum made them; CV: ridge or valley, mm
print('radius at',[(round(float(hs[i]),3),(rr[i].min()*1000).round(),(rr[i].max()*1000).round()) for i in range(0,NV,20)],'roughness mm',(1000*(rr-np.mean([np.roll(rr,k,1) for k in range(-9,10)],0)))[25:-5].std().round(2))
# ---- what goes out: every second thread; the lip turns in; the tab lies on the back of the wrist as a strip of its own
U0,U1,V0,V1=.002,.556,.452,.998;rows=np.unique(np.r_[np.arange(0,14,1),np.arange(14,NV-6,2)]);cols=np.arange(0,NU+1,2);A_=np.arange(0,NU+1,2)%NU
ins=Q[0][None].copy()*1.;lip=np.concatenate([np.concatenate([(Q[0][None]*np.array([f,f,1])+np.array([0,0,z])) for f,z in((.93,.016),(.945,.004),(.972,-.0006))]),Q[rows]]);P=lip[:,A_];vv=np.r_[V0+np.array([.0,.0010,.0022]),V0+.0036+(V1-V0-.0036)*rows/(NV-1)];uu=U0+(U1-U0)*cols/NU
n,mw=P.shape[:2];UV=np.stack(np.broadcast_arrays(uu[None],vv[:,None]),-1).reshape(-1,2);i=np.arange(n*mw).reshape(n,mw);T=np.concatenate([np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[1:,:-1]],-1).reshape(-1,3)]);P=P.reshape(-1,3)
# the tab: 24 mm wide, 66 mm long, rounded end, 1.7 mm thick, follows the cuff from the little finger side over the back
def tab():
    nt,nw=30,9;s=np.linspace(0,1,nt);a0,a1=.15*np.pi,1.02*np.pi;an=a0+(a1-a0)*s;hw=np.where(s>.9,.0118*np.sqrt(np.clip(1-((s-.9)/.1)**2,.0,1))*.55+.0118*.45,.0118);w=np.linspace(-1,1,nw);pr=np.r_[0,1,1,1,1,1,1,1,0]*.0019;w2=np.r_[-1.0,-.97,-.6,-.3,0,.3,.6,.97,1.0]
    rx,ry=.0378,.0322;X=[];uvt=[]
    for j in range(nt):
        for q in range(nw):
            o_=pr[q]*(1 if 0<j<nt-1 else 0)+.0004;X.append([(rx+o_)*np.cos(an[j]),(ry+o_)*np.sin(an[j]),H0+.0035+.0118+w2[q]*hw[j]]);uvt.append([.566+.060*(w2[q]+1)/2,.462+.160*s[j]])
    i=np.arange(nt*nw).reshape(nt,nw);return np.array(X),np.array(uvt),np.concatenate([np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3)])
X,Ut,Tt=tab();P=np.concatenate([P,X]);P[:,:2]*=(1-.085*(1-ss(.045,.085,P[:,2])))[:,None];T=np.concatenate([T,Tt+len(UV)]);UV=np.concatenate([UV,Ut]);grp=np.r_[np.zeros(n*mw),np.ones(len(X))]
def normals(P,T):
    f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);N=np.zeros_like(P);[np.add.at(N,T[:,k],f) for k in range(3)];key=np.round(P*1e5).astype(int);_,iv=np.unique(np.c_[key,grp],axis=0,return_inverse=True);iv=iv.ravel();M=np.zeros((iv.max()+1,3));np.add.at(M,iv,N);N=M[iv];return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
N=normals(P,T);b=N[:n*mw].reshape(n,mw,3)[30];print('outward',((b*P[:n*mw].reshape(n,mw,3)[30])[:,:2].sum(1)>0).mean(),'tab',((N[n*mw:]*X)[:,:2].sum(1)>0).mean())
out={}
for s in 'RL':
    j=lambda q:JP[ix(s,q)];f=unit(j('middle1')-j('wrist'));c=j('point1')-j('pink1');c=unit(c-f*(c@f));nn=np.cross(f,c);nn=-nn if (j('middle4')-j('middle1'))@nn<0 else nn;ax=unit(j('elbow')-j('wrist'));cx=unit(c-ax*(c@ax));dy=np.cross(ax,cx);dy=-dy if dy@nn>0 else dy   # dy: towards the back of the hand
    E=np.stack([cx,dy,ax],1);mir=np.linalg.det(E)<0;gv=G['P'][[i for i in range(0,len(G['P'])) if nm[G['jo'][i,0]][0]==s]];e=(gv-j('wrist'))@E;md=e[abs(e[:,2]-.045)<.010];md=(md.min(0)+md.max(0))/2;print(s,'mirror',mir,'glove under the lip',(e[abs(e[:,2]-.04)<.01][:,:2]-md[:2]).min(0).round(3),(e[abs(e[:,2]-.04)<.01][:,:2]-md[:2]).max(0).round(3),'end of glove',e[:,2].max().round(3),md.round(4))
    o3=np.array([md[0],md[1],0]);out['P'+s]=j('wrist')+(P+o3)@E.T;out['N'+s]=N@E.T;out['I'+s]=T[:,::-1] if mir else T
cv=np.concatenate([np.concatenate([np.zeros((3,NU)),CV[rows]])[:,A_].ravel(),np.zeros(len(X))]);np.savez('sleeve.npz',cv=cv,U=UV,g=grp,**out);print('sleeve',len(UV),len(T))
