# Cries of men who are hit, out of free recordings (CC0, see walk/LICENSE-people.txt): python -I voices.py <folder with yell*.wav of megaboots and x.wav of Pompei2> <out.mp3> <out.json>
# each is cut to where it sounds, lowered a little, freed of rumble, evened in loudness; 80 ms of silence on both sides
import sys,json,subprocess,numpy as np
SR=32000;D,OUT,TAB=sys.argv[1:4]
# three men: (file, from, length, how much lower) - hits, and the long ones of a man who goes down
M=[dict(h=[('yell6',.34,.60,.97),('yell7',.20,.58,.93),('yell8',.39,.73,.96),('yell3',.44,.71,.97),('yell13',.33,.46,.88),('yell12',.23,.47,.86)],f=[('yell2',.35,1.28,.93),('yell5',.45,1.16,.92),('yell4',.48,1.02,.92)]),
   dict(h=[('3yell3',.26,.29,.92),('3yell4',.23,.40,.92),('3yell5',.56,.65,.92),('3grunt1',.54,.32,.84),('3grunt4',.27,.19,.84),('3yell8',.19,.70,.90)],f=[('3yell2',.26,1.20,.92),('3yell10',.21,1.21,.90),('3yell1',.39,1.46,.92)]),
   dict(h=[('1yell1',.32,.31,.92),('1yell7',.53,.40,.90),('1yell6',.50,.44,.92),('1yell2',.16,.43,.92),('1yell9',.26,.20,.90),('1yell15',.28,.32,.94)],f=[('2yell6',1.13,.84,.95),('x',35.98,1.23,.90),('1yell3',.77,.66,.90)])]
def load(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{D}/{f}.wav','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'<f4').astype(float)
B=[np.zeros(int(.08*SR))];n=len(B[0]);tab=[]
for m in M:
    r={}
    for k in 'hf':
        r[k]=[]
        for f,a,l,p in m[k]:
            x=load(f)[int((a-.01)*SR):int((a+l+.06)*SR)];x=np.interp(np.arange(0,len(x)-1,p),np.arange(len(x)),x);F=np.fft.rfftfreq(2*len(x),1/SR);g=1/(1+(95/np.maximum(F,1))**6)*(1+.5*np.exp(-((F-3000)/1300)**2));x=np.fft.irfft(np.fft.rfft(x,2*len(x))*g)[:len(x)]
            w=np.ones(len(x));i=int(.006*SR);o=int(.07*SR);w[:i]=np.linspace(0,1,i);w[-o:]=np.cos(np.linspace(0,np.pi/2,o))**2;x=x*w;e=np.sqrt(np.convolve(x*x,np.ones(1600)/1600,'same')).max();x=x/e*.30;x=np.tanh(x*1.25)/1.25;x*=min(1,.93/abs(x).max())
            r[k].append([round(n/SR,3),round(len(x)/SR,3)]);z=np.zeros(int(.16*SR));B+=[x,z];n+=len(x)+len(z)
    tab.append(r)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','72k',OUT],input=np.concatenate(B).astype('<f4').tobytes());json.dump(tab,open(TAB,'w'),separators=(',',':'));print('seconds',round(n/SR,1))
