# People who sit or stand still in a room, posed and dressed here and baked with it: heads and hands from Microsoft Rocketbox (MIT), kimonos built as cloth lofts over the pose.
# A figure faces -y, stands at the origin, z up; place() turns it and sets it down. Everyone is an adult and dressed.
import bpy,numpy as np,random
from math import sin,cos,pi,tau,sqrt
from mathutils import Vector as V,Matrix as X,Quaternion as Q
RB='/home/user/microsoft/microsoft-rocketbox/Assets/Avatars/'
def load(d):
    was=set(bpy.data.objects);bpy.ops.wm.fbx_import(filepath=RB+d+'/Export/'+d.split('/')[1]+'.fbx');N=[o for o in bpy.data.objects if o not in was];a=[o for o in N if o.type=='ARMATURE'][0];m=max((o for o in N if o.type=='MESH'),key=lambda o:len(o.data.vertices));mw,me=a.matrix_world.copy(),m.data
    B={b.name.replace('Bip01 ',''):(mw@b.head_local,b.parent.name.replace('Bip01 ','') if b.parent else None) for b in a.data.bones};gn=[g.name.replace('Bip01 ','') for g in m.vertex_groups];mm=m.matrix_world
    vs=[mm@v.co for v in me.vertices];ws=[[(gn[g.group],g.weight) for g in v.groups if g.weight>.004 and gn[g.group] in B] for v in me.vertices];uv=me.uv_layers[0].data;K=[1 if 'head' in q.name else 2 if 'opac' in q.name else 0 for q in me.materials]
    F=[(tuple(p.vertices),[tuple(uv[l].uv) for l in p.loop_indices],K[p.material_index]) for p in me.polygons]
    for o in N:bpy.data.objects.remove(o,do_unlink=True)
    return dict(B=B,v=vs,w=ws,f=F)
class Body:
    def __init__(s,d,head=None):
        A=s.A=load(d);s.B=A['B'];s.order=list(A['B']);s.D={};s.T={};s.O={}
        if head:
            H=load(head);of=A['B']['Head'][0]-H['B']['Head'][0];n=len(A['v']);A['f']=[f for f in A['f'] if f[2]==0]+[(tuple(i+n for i in f[0]),f[1],f[2]) for f in H['f'] if f[2]!=0]
            A['v']+=[v+of for v in H['v']];A['w']+=H['w']
            for b in H['B']:
                if b not in s.B:s.B[b]=(H['B'][b][0]+of,H['B'][b][1]);s.order.append(b)
        A['f']=[f for f in A['f'] if f[2]!=0 or not all(any(b in('Head','MJaw') and x>.6 for b,x in A['w'][i]) for i in f[0])]   # no caps, no helmets
        for b in s.order:s.D[b]=None
        s.root=V((0,0,0))
    def lids(s,d):
        for q in 'LR':s.O[q+'EyeBlinkTop']=V((0,-.001,-d))
    def solve(s):
        for b in s.order:
            h,p=s.B[b]
            if p is None or p not in s.T:s.T[b]=(h+s.root,s.D[b] or X.Identity(3));continue
            P,R=s.T[p];s.T[b]=(P+R@(h-s.B[p][0]+s.O.get(b,V())),s.D[b] if s.D[b] is not None else R)
        return s
    def rest(s,a,b):return s.B[b][0]-s.B[a][0]
    def par(s,b):s.solve();return s.T[s.B[b][1]][1]
    def aim(s,b,ch,d,twist=0):
        R=s.par(b);r=(R@s.rest(b,ch)).normalized();d=V(d).normalized();q=r.rotation_difference(d).to_matrix();s.D[b]=X.Rotation(twist,3,d)@q@R
    def ik(s,a,b,c,t,pole,tw=0):
        s.solve();o=s.T[a][0];t=V(t);l1,l2=s.rest(a,b).length,s.rest(b,c).length;d=t-o;L=min(d.length,(l1+l2)*.998);n=d.normalized();q=(l1*l1-l2*l2+L*L)/(2*L);h=sqrt(max(0,l1*l1-q*q));p=V(pole);p=(p-n*p.dot(n)).normalized();e=o+n*q+p*h;s.aim(a,b,e-o,tw);s.aim(b,c,o+n*L-e,tw);return e,o+n*L
    def mesh(s,keep=None):
        s.solve();out=[]
        for v,w in zip(s.A['v'],s.A['w']):
            p=V((0,0,0));t=0
            for b,x in w:P,R=s.T[b];p+=x*(P+R@(v-s.B[b][0]));t+=x
            out.append(p/t if t else v+s.root)
        F=[f for f in s.A['f'] if f[2]!=2 and (keep is None or keep(f))];return out,F
    def share(s,i,pre):return sum(x for b,x in s.A['w'][i] if any(b.startswith(q) for q in pre))
class Fig:
    """a figure under construction: parts in its own space, then set down in the kit"""
    def __init__(s,seed=1):s.g={};s.R=random.Random(seed)
    def add(s,m,pts,faces,uvs):
        a,b,c=s.g.setdefault(m,([],[],[]));i=len(a);a.extend(pts);b.extend(tuple(j+i for j in f) for f in faces);c.extend(uvs)
    def body(s,B,head,body,keep=None):
        P,F=B.mesh(keep)
        for k,m in((1,head),(0,body)):
            FF=[f for f in F if f[2]==k];ix={}
            for f in FF:
                for i in f[0]:ix.setdefault(i,len(ix))
            if FF:s.add(m,[P[i] for i in ix],[tuple(ix[i] for i in f[0]) for f in FF],[f[1] for f in FF])
    def loft(s,m,rings,uv=(1,1),close=True,cap=False,flip=False,off=(0,0)):
        n=len(rings[0]);pts=[V(p) for r in rings for p in r];F=[];U=[];q=n if close else n-1;c=sum(pts,V())/len(pts);H=[0]
        for j in range(1,len(rings)):H.append(H[-1]+sum((V(a)-V(b)).length for a,b in zip(rings[j],rings[j-1]))/n)
        for j in range(len(rings)-1):
            for i in range(q):
                F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i));U.append([(off[0]+a/n*uv[0],off[1]+H[b]*uv[1]) for a,b in((i,j),(i+1,j),(i+1,j+1),(i,j+1))])
        if cap:
            for j in(0,len(rings)-1):F.append(tuple(j*n+i for i in range(n)) if j else tuple(j*n+i for i in range(n))[::-1]);U.append([(off[0]+.5+.5*cos(i/n*tau),off[1]+.5+.5*sin(i/n*tau)) for i in range(n)])
        # which way is out: away from the middle of the ring it belongs to
        sg=0
        for f in F[:q*(len(rings)-1)]:
            a,b,cc,d=[pts[i] for i in f];j=f[0]//n;mid=sum((V(p) for p in rings[j]),V())/n;sg+=(cc-a).cross(d-b).dot((a+cc)/2-mid)
        if (sg<0)!=flip:F=[f[::-1] for f in F];U=[u[::-1] for u in U]
        s.add(m,pts,F,U)
    def ball(s,m,c,r,rot=None,n=18,uv=(2,2)):
        c=V(c);A=rot or X.Identity(3);s.loft(m,[[c+A@V((r[0]*sin(t)*cos(a),r[1]*sin(t)*sin(a),-r[2]*cos(t))) for a in [i/n*tau for i in range(n)]] for t in [.02+(pi-.04)*j/10 for j in range(11)]],uv)
    def ribbon(s,m,path,nrm,w,uv=(1,4),th=.006):
        """a flat band along a path, a little thick; nrm = which way its face looks at each point"""
        P=[V(p) for p in path];r=[]
        for i,p in enumerate(P):
            d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized();n=V(nrm[i]).normalized();x=d.cross(n).normalized();n=x.cross(d);r.append([p+x*w/2,p+x*w*.42+n*th,p-x*w*.42+n*th,p-x*w/2,p-x*w*.42-n*th*.3,p+x*w*.42-n*th*.3])
        s.loft(m,r,uv,cap=True)
    def cord(s,m,path,r,n=8):
        P=[V(p) for p in path];rr=[];x=None
        for i,p in enumerate(P):
            d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized();x=d.orthogonal().normalized() if x is None else (x-d*x.dot(d)).normalized();y=d.cross(x);rr.append([p+(x*cos(a/n*tau)+y*sin(a/n*tau))*r for a in range(n)])
        s.loft(m,rr,(1,8),cap=True)
    def place(s,k,p,rot=0,sc=1.,tag=''):
        A=X.Rotation(rot,3,'Z')*sc;p=V(p)
        for m,(v,f,u) in s.g.items():
            a,b,c=k.bag(m+tag);i=len(a);a.extend(p+A@V(q) for q in v);b.extend(tuple(j+i for j in q) for q in f);c.extend(u)
def spl(P,n):
    """a smooth path through points"""
    P=[V(p) for p in P];Z=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]];o=[]
    for i in range(len(P)-1):
        a,b,c,d=Z[i:i+4]
        for j in range(n):t=j/n;o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return o+[P[-1]]
def ring(cy,rx,ry,z,n=48,e=2.3,fold=0,ph=0,k=9):
    o=[]
    for i in range(n):
        a=i/n*tau;c,q=cos(a),sin(a);r=(abs(c)**e+abs(q)**e)**(-1/e);r*=1+fold*(sin(a*k+ph+z*4)+.5*sin(a*(k*2+1)+ph*2-z*7));o.append(V((rx*r*c,cy+ry*r*q,z)))
    return o
def lerpR(L,m):
    """rings between key rings (cy,rx,ry,z,fold)"""
    o=[]
    for a,b in zip(L,L[1:]):
        for j in range(m):t=j/m;t2=t;o.append([x+(y-x)*t2 for x,y in zip(a,b)])
    return o+[list(L[-1])]
def torso(F,M,cloth,lining,obi,wide=1.,man=False,sash='art:cord_red::1',bow=True):
    """the upper kimono in standing coordinates (waist at 1.04, neck at 1.45), moved by M; crossed collar, sash, knot"""
    W=wide;K=[(.03,.17*W,.145*W,.98,.004),(.035,.158*W,.128*W,1.06,.004),(.03,.165*W,.132*W,1.14,.006),(.028,.178*W,.138*W,1.24,.010),(.040,.195*W,.118*W,1.33,.008),(.055,.185*W,.092*W,1.385,.004),(.068,.125*W,.078*W,1.425,.0),(.080,.078*W,.074*W,1.445,0)];R=[]
    for cy,rx,ry,z,f in lerpR(K,4):
        r=ring(cy,rx,ry,z,56,2.25,f,1.3,7)
        for p in r:
            t=(z-1.24)*.46
            if p.y<cy and abs(p.x)<t+.02:p.y+=.10*min(1,max(0,(t+.02-abs(p.x))/.03))
        R.append([M@p for p in r])
    F.loft(cloth,R,(2.2,2.2))
    front=lambda z:.03-(.142 if z<1.28 else .142-.55*(z-1.28))*W
    for i,(m,w,o) in enumerate(((lining,.050,.0),(cloth if man else lining.replace('white','edge'),.056,.010))):
        for sd in((-1,1) if i==0 else (1,-1)):
            sh=.014*i;top=1.455-.012*i;up=0 if man else .03
            P=spl([(0,.150*W+up+o,top-.03),(sd*.055*W,.118*W+up*.6+o*.6,top-.012),(sd*(.088*W+sh),.055,top-.012),(sd*(.076*W+sh),-.018-o,1.405),(sd*(.045+sh),front(1.33)-o-.004,1.32),(sd*(-.004+sh),front(1.24)-o-.008-(.006 if sd>0 else 0),1.235),(-sd*(.052-sh),front(1.13)-o-.004-(.006 if sd>0 else 0),1.125)],5)
            nr=[]
            for p in P:
                q=V((p.x,p.y-.05,.25*(1 if p.z>1.35 else .1)));nr.append(q)
            F.ribbon(m,[M@p for p in P],[M.to_3x3()@q for q in nr],w,(1,3))
    if obi:
        z0,z1=(1.00,1.09) if man else (1.035,1.225);F.loft(obi,[[M@p for p in ring(.031,(.168+b)*W,(.140+b)*W,z,56,2.3,.002,0,5)] for z,b in((z0,.0),(z0+.004,.010),((z0+z1)/2,.013),(z1-.004,.010),(z1,.0))],(3,5))
        if sash:F.loft(sash,[[M@p for p in ring(.031,(.183+b)*W,(.155+b)*W,z,56,2.3)] for z,b in((1.115,.0),(1.119,.006),(1.128,.008),(1.137,.006),(1.141,.0))],(24,1));F.ball(sash,M@V((0,-.128*W,1.128)),(.014,.010,.011))
        if bow:
            def sq(w,h,y):return [M@V((w*(abs(cos(a))**.35)*(1 if cos(a)>=0 else -1),y,1.17+h*(abs(sin(a))**.35)*(1 if sin(a)>=0 else -1))) for a in [i/32*tau for i in range(32)]]
            F.loft(obi,[sq(.135,.115,.150),sq(.15,.13,.17),sq(.152,.132,.225),sq(.14,.118,.25),sq(.02,.02,.258)],(1.4,3));F.loft(obi,[[M@V((x*.11,.165+y,z)) for x,y in((-1,0),(1,0),(1,.028),(-1,.028))] for z in(1.05,.93)],(1,3),cap=True)
def sleeve(F,cloth,lining,S,E,W,drop=.40,wid0=.075,floor=.012,side=1,body=0.):
    """a kimono sleeve: a tube to the elbow, then a wide bag that hangs from the forearm and lies on whatever is under it"""
    S=S+V((-side*.03,0,-.035));P=spl([S+(S-E)*.10,S,E,W+(W-E).normalized()*-.03],7);R=[];n=30;N=len(P);R0=random.Random(side+7);ph=R0.uniform(0,6)
    for j,p in enumerate(P):
        t=j/(N-1);d=(P[min(j+1,N-1)]-P[max(j-1,0)]).normalized();sd=d.cross(V((0,0,1)));sd=sd.normalized() if sd.length>.15 else V((1,0,0));dn=(V((0,0,-1))+d*d.z*.3).normalized();q=max(0,(t-.30)/.70);wid=wid0*(.80+.20*min(1,t/.3));dr=wid*1.0+drop*min(1,q*2.2)**1.2;r=[]
        for i in range(n):
            a=i/n*tau;c,z=cos(a),sin(a);w=wid*(1-.35*q)*(1-.25*max(0,-z)*q)
            v=p+sd*(c*w+.012*q*sin(5*a+ph+t*6))+(dn*(-z)*dr if z<0 else -dn*z*wid*.92)
            if z<0:v+=sd*.018*sin(-z*5+t*9+ph)*q
            if v.z<floor:v+=sd*(floor-v.z)*.35*(1 if c>0 else -1)*(1 if abs(c)>.02 else 0)+d*(floor-v.z)*.15;v.z=floor+.006+.010*abs(sin(a*3+j))*(1 if c>0 else .4)
            r.append(v)
        R.append(r)
    F.loft(cloth,R,(1.6,2.2));e=R[-1];c=sum(e,V())/n;d=(P[-1]-P[-3]).normalized();F.loft(lining,[[c+(p-c)*.995 for p in e],[c+(p-c)*.93-d*.012 for p in e],[c+(p-c)*.80-d*.14 for p in e]],(1.6,2.2),flip=True)
def hands_head(B,arm=.75):
    def keep(f):
        if f[2]==1:return True
        for L in 'LR':
            if all(B.share(i,[L+' Hand',L+' Finger'])>.02 or (B.share(i,[L+' Forearm'])>.5 and (B.A['v'][i]-B.B[L+' Hand'][0]).length<.11) for i in f[0]):return True
        return False
    return keep
def nihongami(F,c,A,flowers=True):
    """the dressed hair: a roll over the brow, two wings, the back, the knot; comb, pins, a spray of blossom"""
    h='art:hair::1';q=lambda x,y,z:c+A@V((x,y,z))
    for p,r in(((0,-.012,.082),(.098,.078,.048)),((-.086,.020,.012),(.036,.078,.066)),((.086,.020,.012),(.036,.078,.066)),((0,.088,-.012),(.078,.056,.080)),((0,.045,.070),(.088,.085,.045)),((0,.048,.128),(.060,.062,.034)),((0,.085,.135),(.044,.040,.040))):F.ball(h,q(*p),r,A,22,(3,1.2))
    F.loft('gold',[[q((.050+.004)*cos(a)*s,-.028+.006*s*0+y,.120+.030*abs(sin(a))*s) for a in [i/20*pi for i in range(21)]] for s,y in((1,0),(1.02,.006),(.78,.006),(.78,0),(1,0))],(1,1),close=False)
    for x,y,z in((.13,.03,.10),(-.13,.05,.09)):F.cord('gold',[q(-x*.3,.05,.115),q(x,y,z)],.0028,6);F.ball('red' if x>0 else 'gold',q(x,y,z),(.010,.010,.010),A,10)
    if flowers:
        R=F.R
        for i in range(13):
            p=q(.082+R.uniform(-.018,.022),-.040+R.uniform(-.03,.035),.055+R.uniform(-.035,.040));n=(A@V((.8,-.6,.3))).normalized();x=n.orthogonal().normalized();y=n.cross(x);m=R.choice(['blossom','blossom','flower_red']);s=R.uniform(.011,.016)
            for j in range(5):a=j/5*tau+i;d=x*cos(a)+y*sin(a);e=x*-sin(a)+y*cos(a);F.add(m,[p,p+d*s*.6+e*s*.42+n*.003,p+d*s+n*.005,p+d*s*.6-e*s*.42+n*.003],[(0,1,2,3)],[[(0,0)]*4])
        for i in range(5):t=q(.100+.004*i,-.055+.009*i,.030);F.cord('gold',[t,t+V((0,0,-.055-.006*(i%2)))],.0011,5);F.ball('blossom',t+V((0,0,-.058)),(.004,.004,.006),None,8)
def flask(F,p,A,m='white_glaze',s=1.):
    n=20
    F.loft(m,[[p+A@V((r*cos(i/n*tau)*s,r*sin(i/n*tau)*s,z*s)) for i in range(n)] for r,z in((.001,0),(.024,0),(.031,.012),(.033,.045),(.026,.078),(.012,.100),(.0105,.115),(.017,.130),(.014,.130),(.008,.112))],(1,1))
def waist(z,lean,twist=0,side=0):
    """moves the upper body: standing coordinates -> the hips at height z, bent forward by lean"""
    return X.Translation((0,0,z-1.0))@X.Translation((0,.03,1.0))@X.Rotation(twist,4,'Z')@X.Rotation(side,4,'Y')@X.Rotation(lean,4,'X')@X.Translation((0,-.03,-1.0))
def upper(B,M):
    """bones of the upper body go with it"""
    R=M.to_3x3();o=M@B.B['Spine'][0];B.root=o-B.B['Spine'][0]
    for b in('Spine','Spine1','Spine2','Neck','Head','L Clavicle','R Clavicle'):
        if b in B.D:B.D[b]=R.copy()
    # the pelvis is not drawn; its place is what puts the spine right
    B.D['Pelvis']=X.Identity(3);return R
def geisha():
    """kneeling, she pours"""
    F=Fig(3);B=Body('Adults/Female_Adult_11');M=waist(.36,.20,.06);R=upper(B,M);C,L,O='art:silk_red::1','art:silk_white::1','art:obi_gold::1'
    B.D['Neck']=X.Rotation(.12,3,'X')@R;B.D['Head']=X.Rotation(-.16,3,'Z')@X.Rotation(.30,3,'X')@R;B.solve();pts={}
    for s,L_,t,pole,hd in((1,'L',(.085,-.36,.50),(.9,.2,-.5),(-.35,-.8,-.25)),(-1,'R',(-.10,-.40,.545),(-.9,.2,-.4),(.45,-.8,-.05))):
        o=B.solve().T[L_+' UpperArm'][0].copy();e,w=B.ik(L_+' UpperArm',L_+' Forearm',L_+' Hand',t,pole);B.aim(L_+' Hand',L_+' Finger2',hd,-s*.5);pts[L_]=(o,e,w)
        for f in range(1,5):B.solve();r=B.T[L_+' Hand'][1];B.D[f'{L_} Finger{f}']=X.Rotation(-s*.5,3,r@V((0,1,0)))@X.Rotation(.35,3,'X')@r
    B.lids(.0075);F.body(B,'art:gei_head::1','art:gei_body::1',hands_head(B))
    lo=[(-.10,.315,.47,.004,.006),(-.10,.320,.475,.03,.012),(-.10,.310,.455,.10,.012),(-.085,.290,.415,.16,.010),(-.055,.262,.355,.205,.010),(-.005,.235,.265,.25,.010),(.030,.212,.205,.30,.008),(.040,.190,.172,.36,.005),(.040,.172,.150,.42,.003)]
    F.loft(C,[ring(cy,rx,ry,z,64,2.5,f,.7,8) for cy,rx,ry,z,f in lerpR(lo,3)],(2.6,2.2));F.ribbon('art:silk_edge::1',spl([(.02,-.578,.05),(.045,-.555,.12),(.06,-.47,.185),(.055,-.33,.235),(.03,-.19,.30),(0,-.13,.36)],5),[(0,-1,.2),(0,-1,.6),(0,-.6,1),(0,-.5,1),(0,-.8,1),(0,-1,.3)]*6,.05)
    torso(F,M,C,L,O)
    for s,q in((1,'L'),(-1,'R')):sleeve(F,C,L,*pts[q],drop=.34,side=s)
    c=B.T['Head'][0]+B.T['Head'][1]@V((0,-.03,.105));nihongami(F,c,B.T['Head'][1]);w=pts['R'][2];flask(F,V((-.045,-.455,.50)),X.Rotation(.9,3,'X'));return F
def mama():
    """the older woman: standing, hands at the sash"""
    F=Fig(5);B=Body('Adults/Female_Adult_11');M=waist(1.0,.03,0);R=upper(B,M);C,L,O='art:silk_purple::1','art:silk_white::1','art:obi_dark::1';B.D['Head']=X.Rotation(.10,3,'Z')@X.Rotation(-.04,3,'X')@R;pts={}
    for s,q,t,hd in((1,'L',(.045,-.175,1.075),(-.9,-.25,-.12)),(-1,'R',(-.05,-.195,1.09),(.9,-.2,-.18))):
        o=B.solve().T[q+' UpperArm'][0].copy();e,w=B.ik(q+' UpperArm',q+' Forearm',q+' Hand',t,(s*.75,.5,-.35));B.aim(q+' Hand',q+' Finger2',hd,s*.3);pts[q]=(o,e,w)
    F.body(B,'art:mama_head::1','art:gei_body::1',hands_head(B))
    lo=[(-.01,.235,.205,.004,.03),(-.005,.212,.180,.05,.03),(.0,.192,.158,.18,.022),(.01,.182,.148,.45,.016),(.015,.186,.150,.75,.010),(.028,.188,.155,.90,.006),(.03,.176,.148,1.02,.003)]
    F.loft(C,[ring(cy,rx,ry,z,64,2.35,f,.9,7) for cy,rx,ry,z,f in lerpR(lo,5)],(2.2,1.6));F.ribbon('art:silk_edge::1',spl([(.10,-.195,.02),(.085,-.158,.2),(.06,-.142,.5),(.03,-.135,.8),(0,-.125,1.0)],5),[(.4,-1,0)]*21,.045)
    torso(F,M,C,L,O,sash='art:silk_white::1')
    for s,q in((1,'L'),(-1,'R')):sleeve(F,C,L,*pts[q],drop=.42,side=s)
    nihongami(F,B.T['Head'][0]+B.T['Head'][1]@V((0,-.03,.105)),B.T['Head'][1],False);return F
def pimp():
    """the old man who owns the place, cross-legged on a cushion with his pipe"""
    F=Fig(9);B=Body('Adults/Male_Adult_01','Adults/Male_Adult_09');k=1.10;M=waist(.27,.26,-.05,.05);R=upper(B,M);C,L,O='art:silk_brown::1','art:silk_grey::1','art:obi_dark::1';hz=B.B['Neck'][0].z-1.475
    B.root.z-=hz;B.D['Neck']=X.Rotation(.10,3,'X')@R;B.D['Head']=X.Rotation(.16,3,'Z')@X.Rotation(-.12,3,'X')@R;pts={}
    for s,q,t,hd in((1,'L',(.30,-.26,.30),(.1,-1,-.35)),(-1,'R',(-.20,-.33,.46),(.35,-.8,.3))):
        o=B.solve().T[q+' UpperArm'][0].copy();e,w=B.ik(q+' UpperArm',q+' Forearm',q+' Hand',t,(s*.9,.35,-.3));B.aim(q+' Hand',q+' Finger2',hd,-s*.4);pts[q]=(o,e,w)
    B.lids(.0040);F.body(B,'art:pimp_head::1','art:man_body::1',hands_head(B))
    lo=[(-.12,.44,.36,.004,.010),(-.12,.45,.37,.04,.014),(-.12,.44,.355,.11,.014),(-.10,.38,.31,.165,.012),(-.05,.29,.24,.205,.010),(.0,.225,.185,.25,.006),(.03,.195,.16,.32,.004)]
    F.loft(C,[ring(cy,rx,ry,z,64,2.4,f,.4,9) for cy,rx,ry,z,f in lerpR(lo,3)],(2.6,2.2));torso(F,M,C,L,O,k*1.06,True,None,False)
    for s,q in((1,'L'),(-1,'R')):sleeve(F,'art:haori::1',C,*pts[q],drop=.30,wid0=.088,side=s)
    # the short black coat over it, open in front
    for s in(-1,1):
        rr=[]
        for cy,rx,ry,z,_ in lerpR([(.06,.215*k,.17*k,.86,0),(.035,.195*k,.160*k,1.0,0),(.03,.190*k,.156*k,1.14,0),(.03,.205*k,.158*k,1.25,0),(.042,.215*k,.134*k,1.34,0),(.058,.200*k,.106*k,1.40,0),(.07,.135*k,.094*k,1.45,0)],3):
            a0=.42 if z<1.36 else .42+(z-1.36)*3;rr.append([M@V((s*rx*sin(a)*(1+.012*sin(a*9+z*8)),cy-ry*cos(a)*(1+.012*sin(a*7+z*9)),z)) for a in [a0+(pi-a0)*i/28 for i in range(29)]])
        F.loft('art:haori::1',rr,(1.2,2),close=False)
    w=pts['R'][2];d=V((.62,-.55,.30)).normalized();p=B.solve().T['R Hand'][0]+B.T['R Hand'][1]@(B.B['R Finger2'][0]-B.B['R Hand'][0])*1.1;F.cord('twig',[p-d*.22,p+d*.12],.0052);F.cord('gold',[p-d*.30,p-d*.22],.0056);F.cord('gold',[p+d*.12,p+d*.19],.0056);F.ball('gold',p+d*.19+V((0,0,.012)),(.011,.011,.013));return F
def soldier():
    """BULL: against the post, wrists tied, far away from himself"""
    F=Fig(11);B=Body('Professions/Construction_Male_02','Adults/Male_Adult_16');T=lambda a,ax:X.Rotation(a,3,ax);z=.12;B.root=V((0,.0,z-.92 if False else z-B.B['Pelvis'][0].z));b0=T(-.20,'X')
    B.D['Pelvis']=b0.copy();B.D['Spine']=T(-.12,'X');B.D['Spine1']=T(-.02,'X');B.D['Spine2']=T(.08,'X');B.D['Neck']=T(.10,'Y')@T(.18,'X');B.D['Head']=T(.30,'Z')@T(.22,'Y')@T(.08,'X')
    for s,q,t in((1,'L',(.24,-.72,.10)),(-1,'R',(-.21,-.80,.10))):B.ik(q+' Thigh',q+' Calf',q+' Foot',t,(s*.35,-.25,1));B.aim(q+' Foot',q+' Toe0',(s*.35,-.55,.62))
    W={}
    for s,q,t,hd in((1,'L',(.045,-.30,.30),(-.45,-.85,-.25)),(-1,'R',(-.045,-.325,.315),(.45,-.85,-.25))):e,w=B.ik(q+' UpperArm',q+' Forearm',q+' Hand',t,(s*1,.15,-.45));B.aim(q+' Hand',q+' Finger2',hd,s*.2);W[q]=w
    B.lids(.0062);F.body(B,'art:sol_head::1','art:sol_body::1');c=(W['L']+W['R'])/2+V((0,.012,0))
    for j in range(5):F.cord('art:rope::1',[c+V((.074*cos(a)+.004*sin(a*3+j),.022*(j-2)+.010*sin(a*2+j),.040*sin(a)+.004*cos(a*2+j))) for a in [i/24*tau for i in range(25)]],.0085)
    for j in(-1,1):F.cord('art:rope::1',spl([c+V((0,.05*j,.05)),c+V((.004*j,0,.064)),c+V((0,-.05*j,-.03)),c+V((.06*j,-.10,-.10)),c+V((.09*j,-.13,-.16))],6),.0075)
    n=B.T['Neck'][0];r=B.T['Spine2'][1];o=lambda x,y,z:B.T['Spine2'][0]+r@V((x,y,z));F.cord('steel',spl([o(-.07,.02,.15),o(-.06,-.085,.08),o(-.01,-.135,-.06),o(.0,-.137,-.07),o(.01,-.135,-.06),o(.06,-.085,.08),o(.07,.02,.15)],6),.0016,5)
    for i in(0,1):q=o(.008*i,-.139-.003*i,-.092);F.ball('steel',q,(.012,.0022,.020),r@T(.2*i,'Y'),14)
    return F
if __name__=='__main__':
    import sys;from kit import *
    ph,art,out=sys.argv[1:4];k=Kit('fig',ph,art,1);k.W=9
    for i,f in enumerate((geisha,mama,pimp,soldier)):f().place(k,(i*1.0-1.5,.6 if i==1 else 0,0),(.35,.2,0,-.5)[i])
    k.quad('art:tatami',[V((-4,-4,0)),V((4,-4,0)),V((4,4,0)),V((-4,4,0))],[(0,0),(8,0),(8,8),(0,8)],V((0,0,-1)));k.light((-1.5,-2.6,2.3),(1,.75,.5),120,.2);k.light((2.2,-1.8,1.6),(1,.7,.42),70,.2);k.light((0,2,2),(.7,.8,1),50,.3)
    k.build();print('tris',sum(len(f)-2 for _,(v,F,_) in k.g.items() for f in F));k.shot(out,(0,-3.7,1.25),(0,0,.68),38,(1600,800),32,1.1)
