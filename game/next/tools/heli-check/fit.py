# python3 tools/heli-check/fit.py : where did the camera of each photograph stand? Points of the model [x right, height, z from the nose] against
# their pixels in the photo -> cams.json (used by render.py and sheet.py). The left-over error in pixels is itself a test of the proportions.
import json,os,numpy as np
def solve(f,x):   # Levenberg-Marquardt with a soft loss, so one badly read point does not bend the camera
    x=np.array(x,float);L=1e-2
    g=lambda x:(lambda r:r*np.sqrt(np.minimum(1,8/np.maximum(np.abs(r),1e-9))))(f(x));r=g(x)
    for _ in range(300):
        J=np.stack([(g(x+h)-r)/1e-5 for h in np.eye(len(x))*1e-5],1);A=J.T@J;d=np.linalg.solve(A+L*np.diag(np.diag(A)+1e-9),-J.T@r);n=g(x+d)
        if np.isfinite(n).all() and n@n<r@r:x,r,L=x+d,n,L*.4
        else:L*=4
        if L>1e12:break
    return r@r,x
D=os.path.dirname(os.path.abspath(__file__))+'/';T=json.load(open(D+'truth.json'))
X=lambda z,h:.55+.02*(z-4.16)-.115*(h-1.7);W=lambda s,z,h:[s*X(z,h),h,z]
hub=[0,3.80,5.10];gb=lambda s:[s,2.435,5.24]
P={'a':dict(crop=[180,90,1190,680],pts=[(hub,(512,262)),([-1.13,.10,3.98],(577,533)),([1.13,.10,3.98],(459,585)),([0,.48,14.2],(1107,462)),([-.55,3.5,14.03],(1070,222)),([-.44,1.38,.345],(266,472)),(gb(-1),(600,335)),([-2.26,1.22,4.73],(641,411)),(W(-1,2.83,2.79),(418,336)),(W(-1,3.71,2.29),(476,378)),(W(-1,2.8,2.2),(424,385))]),
 'tq':dict(crop=[40,130,850,600],pts=[(hub,(371,150)),([.245,1.38,.15],(742,404)),(gb(1),(258,303)),([2.26,1.22,4.73],(128,480)),(W(1,2.68,2.715),(470,234)),(W(1,2.8,2.2),(449,309)),(W(1,1.73,1.645),(549,357)),(W(1,3.97,2.9),(388,232)),(W(1,2.83,2.79),(456,224)),([0,1.845,.27],(742,308))]),
 'tq2':dict(crop=[160,400,1700,1240],pts=[(hub,(1121,346)),(gb(1),(946,612)),([.245,1.38,.15],(1538,718)),([1.13,.10,3.98],(1035,1055)),([-1.13,.10,3.98],(1437,1070)),([0,.48,14.2],(447,1150)),([0,3.97,13.95],(425,535)),(W(1,2.68,2.715),(1266,500)),(W(1,2.8,2.2),(1222,622)),(W(1,1.73,1.645),(1318,682)),(W(1,3.97,2.9),(1150,506)),([0,1.845,.27],(1550,622))])}
def cam(v):
    yaw,pit,rol,dist,lf,tx,ty,tz=v;d=np.array([np.sin(yaw)*np.cos(pit),np.cos(yaw)*np.cos(pit),np.sin(pit)]) # from target to camera
    z=d;r=np.cross([0,0,1],z);r/=np.linalg.norm(r);u=np.cross(z,r);c,s=np.cos(rol),np.sin(rol);r,u=r*c+u*s,u*c-r*s;return np.stack([r,u,z],1),np.array([tx,ty,tz])+d*dist,np.exp(lf)
B=lambda p:np.array([p[0],5.25-p[2],p[1]-1.86]);out={}
for k,q in P.items():
    x0,y0,x1,y1=q['crop'];cx,cy=(x0+x1)/2,(y0+y1)/2;A=np.array([B(p) for p,_ in q['pts']]);U=np.array([u for _,u in q['pts']],float)
    def pr(v):
        m,o,f=cam(v);e=(A-o)@m;return np.stack([cx-f*e[:,0]/e[:,2],cy+f*e[:,1]/e[:,2]],1)
    best=None
    for y in((-.7,-1.0,-1.3) if k=='a' else(.35,.6,.9)):
        for d in(12,25,50):
            r=solve(lambda v:np.r_[(pr(v)-U).ravel(),v[5:]*.05],[y,.0,0,d,np.log(d*(x1-x0)/11),0,0,0])
            if best is None or r[0]<best[0]:best=r
    m,o,f=cam(best[1]);e=pr(best[1])-U;S=980/(x1-x0);print(k,'yaw %.0f pitch %.0f dist %.1f'%(*np.degrees(best[1][:2]),best[1][3]),'px per m %.0f'%(f/best[1][3]),'errors',np.round(np.hypot(*e.T)).astype(int).tolist())
    out[k]=dict(crop=q['crop'],size=[980,round((y1-y0)*S)],m=m.tolist(),pos=o.tolist(),f=f*S)
v=T['view'];c,s=np.cos(np.radians(v['yaw'])),np.sin(np.radians(v['yaw']));x0,y0,x1,y1=200,60,1840,740;u=((x0+x1)/2-v['nose_px'])/v['px_per_m']/c;h=v['ref_height']+(v['ref_row']-(y0+y1)/2)/v['px_per_m']
r=np.array([-s,-c,0]);z=np.array([-c,s,0]);out={'side':dict(crop=[x0,y0,x1,y1],size=[x1-x0,y1-y0],m=np.stack([r,[0,0,1],z],1).tolist(),pos=(np.array([0,5.25-u,h-1.86])+z*40).tolist(),ortho=(x1-x0)/v['px_per_m']),**out}
json.dump(out,open(D+'cams.json','w'),indent=0)
