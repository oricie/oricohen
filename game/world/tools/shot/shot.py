# The report of a 9 mm pistol as the shooter hears it, made by calculation: python shot.py <out.bin.gz> [demo.wav]
# blast wave + its echo from the ground, hiss of the gas, the blow in the chest (80-200 Hz), the slide, and then the place: a lane three metres wide with an open top, or low rooms of wood and paper.
import sys,json,gzip,wave,numpy as np
SR=44100;rg=np.random.default_rng(9);t_=lambda d:np.arange(int(d*SR))/SR
def band(x,lo,hi,s=1.):   # soft edged band by spectrum
    f=np.fft.rfftfreq(2*len(x),1/SR);g=1/(1+(lo/np.maximum(f,1))**(4*s))/(1+(f/hi)**(4*s));return np.fft.irfft(np.fft.rfft(x,2*len(x))*g**.5)[:len(x)]
def conv(a,b,n):return np.fft.irfft(np.fft.rfft(a,2*n)*np.fft.rfft(b,2*n))[:n]
def add(o,x,at,g=1.):
    i=int(at*SR);n=min(len(x),len(o)-i);o[i:i+n]+=g*x[:n]
def modes(d,fs,ds,am,sd):
    r=np.random.default_rng(sd);t=t_(d);return sum(a*np.sin(2*np.pi*f*t+r.random()*6)*np.exp(-t/q) for f,q,a in zip(fs,ds,am))
def dry(k):
    r=np.random.default_rng(40+k);v=lambda a,b:a+(b-a)*r.random();n=int(.30*SR);o=np.zeros(n);t=np.arange(n)/SR;tau=v(.00042,.00055)
    fr=(1-t/tau)*np.exp(-t/tau);fr=band(fr,20,15000);add(o,fr,.0,2.6)                                    # the blast itself
    add(o,band(fr,60,3200),v(.0058,.0070),.95);add(o,band(fr,80,2200),v(.0098,.0115),.45)                       # from the ground, from the arms and the nearest wall
    w=r.standard_normal(n);add(o,band(w*np.exp(-t/.0035),1800,15000),0,1.25);add(o,band(w*np.exp(-t/.019),350,6500),.0006,1.05)
    add(o,band(r.standard_normal(n)*(1-np.exp(-t/.0015))*np.exp(-t/.036),130,1100),.001,2.3)
    f=88+v(105,125)*np.exp(-t/.020);ph=2*np.pi*np.cumsum(f)/SR;add(o,np.sin(ph+.4)*(1-np.exp(-t/.0012))*np.exp(-t/v(.050,.060)),.0008,.60);add(o,np.sin(2*ph)*np.exp(-t/.018),.001,.30)
    o=np.tanh(o*1.3)*(.62+1.0*np.exp(-t/.0035))
    for at,g in((v(.034,.040),.20),(v(.072,.082),.26)):                                                        # the slide: back, and home
        c=modes(.06,[v(1900,2150),v(3000,3400),v(4700,5300),v(7200,8200),v(620,700)],[.011,.008,.006,.004,.012],[1,.8,.7,.4,.9],k*7+int(at*1e4));c+=band(r.standard_normal(len(c))*np.exp(-t_(.06)/.0022),1500,12000)*1.4;add(o,c,at,g*.33)
    e=np.ones(n);m=int(.06*SR);e[-m:]=np.cos(np.linspace(0,np.pi/2,m))**2;return o*e
def air(x,d):return band(x,30,max(700,15000/(1+d/9)))
def lane(src,k):
    r=np.random.default_rng(70+k);n=int(1.15*SR);o=np.zeros(n);W=(1.9,2.5) # walls left and right of the shooter; shutters and wood give back about two thirds
    for m in range(1,15):
        for s in(0,1):
            j=(m+1)//2;i=m//2;d=2*(j*W[s]+i*W[1-s])*(1+.02*r.standard_normal());x=band(src,120,7500*.80**m+500);add(o,x,d/343,.50*.70**(m-1)*(1 if m<2 else .9))
    for d,g in((9.6,.20),(14,.17),(23,.20),(31,.15),(36,.15),(52,.10),(71,.07)):                            # signs, eaves, the two ends of the lane, the houses behind
        for _ in range(5):add(o,air(band(src,110,3800),d*2),(d+2.2*r.random())/343,g*.52)
    t=np.arange(n)/SR;tail=np.zeros(n)
    for lo,hi,q,g in((70,220,.20,.75),(200,700,.170,1.25),(650,2000,.120,.95),(1900,6000,.060,.26)):tail+=g*band(r.standard_normal(n),lo,hi)*np.exp(-t/q)*(1-np.exp(-t/.014))
    o+=.34*tail*(1+.35*band(r.standard_normal(n),.5,9)*12).clip(.3,1.8);m=int(.2*SR);o[-m:]*=np.cos(np.linspace(0,np.pi/2,m))**2;return o
def house(src,k):
    r=np.random.default_rng(90+k);n=int(.62*SR);o=np.zeros(n)
    for _ in range(46):
        d=2.0+13*r.random()**1.3;add(o,band(src,90,5200/(1+d*.16)),d/343,.52/(1+d*.34)*(1 if r.random()<.8 else -1))
    t=np.arange(n)/SR;tail=np.zeros(n)
    for lo,hi,q,g in((70,190,.100,.9),(180,600,.080,1.1),(550,1800,.055,.55),(1700,5000,.032,.25)):tail+=g*band(r.standard_normal(n),lo,hi)*np.exp(-t/q)*(1-np.exp(-t/.004))
    o+=.30*tail;m=int(.12*SR);o[-m:]*=np.cos(np.linspace(0,np.pi/2,m))**2;return o
def brass(k,hard):
    r=np.random.default_rng(120+k);o=np.zeros(int(.62*SR));at=0.;gap=.17+.05*r.random();g=1.
    f=np.array([3650,5900,8300,11200])*(1+.05*(r.random()-.5))
    for b in range(5 if hard else 3):
        if hard:c=modes(.16,f*(1+.012*r.standard_normal(4)),[.030,.024,.014,.008],[.8,1,.7,.5]*(.6+.8*r.random(4)),k*9+b);c+=band(r.standard_normal(len(c))*np.exp(-t_(.16)/.0012),2500,14000)*.9
        else:c=modes(.09,f*(1+.012*r.standard_normal(4)),[.010,.008,.005,.004],[.25,.25,.15,.1],k*9+b);c+=band(r.standard_normal(len(c))*np.exp(-t_(.09)/.006),250,1600)*1.6
        add(o,c,at,g);at+=gap;gap*=.62+.1*r.random();g*=.58
    return o/abs(o).max()
def thud(k):   # a bullet into cloth and body: a dull slap and a little of something wet
    r=np.random.default_rng(150+k);n=int(.16*SR);t=np.arange(n)/SR;f=70+(95+20*r.random())*np.exp(-t/.012);o=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.032)+1.1*band(r.standard_normal(n)*np.exp(-t/.010),180,1500)+.5*band(r.standard_normal(n)*np.exp(-((t-.016)/.010)**2),900,4200);o=np.tanh(1.4*o);return o*np.clip((.16-t)/.03,0,1)/abs(o).max()
def fall(k):   # knees, hip and shoulder, an arm; clothes
    r=np.random.default_rng(170+k);n=int(.85*SR);o=np.zeros(n);t=np.arange(n)/SR
    for at,g,f0 in((.02,.55,95),(.20+.05*r.random(),1.,72),(.33+.06*r.random(),.45,110),(.46+.08*r.random(),.30,140)):
        u=t_(.22);b=np.sin(2*np.pi*np.cumsum(f0*(.75+.6*np.exp(-u/.02)))/SR)*np.exp(-u/.045)+.8*band(r.standard_normal(len(u))*np.exp(-u/.022),80,850)+.10*band(r.standard_normal(len(u))*np.exp(-u/.03),1200,5000);add(o,b,at,g)
    o+=.05*band(r.standard_normal(n),900,5000)*np.clip(t/.05,0,1)*np.exp(-t/.28);o=np.tanh(1.2*o);return o*np.clip((.85-t)/.1,0,1)/abs(o).max()
if __name__=='__main__':
    D=[dry(k) for k in range(4)];H=[];B=b''
    def put(n,x,peak,sr=SR):
        global B
        x=x/abs(x).max()*peak;q=np.round(x*32767).astype('<i2');H.append([n,len(B)//2,len(q)]);B+=q.tobytes()
    for k,d in enumerate(D):put(f'dry{k}',d,.98)
    P=[np.concatenate([d[:int(.12*SR)],np.zeros(0)]) for d in D];T={}
    for k in range(3):T['lane',k]=lane(P[k],k);put(f'lane{k}',T['lane',k],.98)
    for k in range(3):T['house',k]=house(P[k],k);put(f'house{k}',T['house',k],.98)
    for k in range(3):put(f'brass{k}',brass(k,True),.9)
    for k in range(2):put(f'tap{k}',brass(k,False),.9)
    for k in range(4):put(f'thud{k}',thud(k),.95)
    for k in range(3):put(f'fall{k}',fall(k),.95)
    h=json.dumps(dict(sr=SR,a=H)).encode();h+=b' '*(-len(h)%4);b=gzip.compress(len(h).to_bytes(4,'little')+h+B,9);open(sys.argv[1],'wb').write(b);print('bytes',len(b))
    for pl,g in(('lane',.62),('house',.66)):
        y=np.zeros(int(1.2*SR));add(y,D[0]/abs(D[0]).max(),0,.90);a=T[pl,0];add(y,a/abs(a).max(),0,g*.9);y=np.tanh(y*1.1)/1.0;n=int(.3*SR);X=abs(np.fft.rfft(y[:n]))**2;f=np.fft.rfftfreq(n,1/SR);S=lambda a,b:10*np.log10(X[(f>=a)&(f<b)].sum()/X.sum());e=np.cumsum(y[::-1]**2)[::-1];e=10*np.log10(e/e[0]+1e-12);pk=abs(y).max();i=np.where(abs(y)>.9*pk)[0][0]
        rms=lambda d:np.sqrt((y[:int(d*SR)]**2).mean())
        print(pl,'peak %.2f'%pk,'crest dB over 50/300 ms %.1f %.1f'%(20*np.log10(pk/rms(.05)),20*np.log10(pk/rms(.3))),'rise ms %.2f'%(i/SR*1000),'energy dB <80 %.1f 80-200 %.1f 200-300 %.1f 300-1k %.1f 1-4k %.1f >4k %.1f'%(S(0,80),S(80,200),S(200,300),S(300,1000),S(1000,4000),S(4000,2e4)),'below 300 Hz %.0f%%'%(100*X[f<300].sum()/X.sum()),'decay to -20/-40 dB ms %d %d'%(np.where(e<-20)[0][0]/44.1,np.where(e<-40)[0][0]/44.1))
