import sys;sys.path.insert(0,sys.argv[1]);from solve import *
Z=np.load('sdf.npz');gun=SD(Z['D'],Z['lo'],float(Z['h']));g=np.load('gun.npz');p=g['p1'];u=unit(np.array([.209,.978,0]));v=np.array([u[1],-u[0],0]);a=p@u;b=p@v;OFF=.040
c0=u*(a.max()+a.min())/2+v*(b.max()+b.min())/2-u*OFF;hh=np.array([np.ptp(a)/2,.0155,.0098]);print('mag',hh,c0)
class Box:
    def __call__(s,q):
        r=q-c0;r=np.abs(np.stack([r@u,r@v,r[:,2]],1))-hh;m=np.linalg.norm(np.maximum(r,0),axis=1)+np.minimum(r.max(1),0);return np.minimum(m,gun(q))
base_=c0-u*hh[0]
f=unit(np.array([.66,.42,.55]));n=u-f*(f@u);n=unit(n);F,C,Nn=frame('L');h=np.sign(np.cross(F,C)@Nn);c=np.cross(n,f)*h   # n=f x c *h
print('c (thumb side)',c)
B=(f,c,n,base_+np.array([.030,-.018,.012]));x0=np.zeros(27);x0[11:]=[0,40,40,20]*4
S_=sets('L');wt={(F_,k):.10 for F_ in FN for k in(1,2,3)};wt.update({(F_,'tip'):.2 for F_ in FN});wt['palm']=.2;wt['thumb',3]=.25;wt['thumb',2]=.1
tg={'ttip':(base_+u*.035+np.array([0,0,-.016]),.45),('middle','tip'):(base_+u*.030+v*.008+np.array([0,0,.014]),.3),('point','tip'):(base_+u*.034+v*.018,.3)}
E,lo,hi=energy('L',B,Box(),tg,x0,S_,wt,.3,.5);r=cma(E,x0,np.array([8]*3+[10]*3+[12]*5+[4,15,15,12]*4),320,26,0,lo,hi);print(round(r[0],2),{str(k):round(float(x),2) for k,x in E(r[1],True).items() if x>.5},r[1].round(0).tolist())
np.savez('hold.npz',x=r[1],b=np.array(B),off=-u*OFF,u=u)
