# The game's own film curve (post.js) on a Blender picture, so that both can be judged side by side.   develop.py in.exr out.png [exposure]
import bpy,sys,numpy as np
i=bpy.data.images.load(sys.argv[1]);w,h=i.size;a=np.array(i.pixels[:],np.float32).reshape(h,w,4)[::-1,:,:3]*float(sys.argv[3] if len(sys.argv)>3 else 1)
from PIL import Image
b=np.clip(a-1.2,0,20)
fy,fx=np.fft.fftfreq(h)[:,None],np.fft.rfftfreq(w)[None];F=np.fft.rfft2(b,axes=(0,1));k=np.fft.irfft2(F*sum(np.exp(-2*(np.pi*r)**2*(fx**2+fy**2))*g for r,g in((3,.05),(12,.025),(50,.012)))[...,None],(h,w),axes=(0,1)).astype(np.float32);a=np.minimum(a,60)+k
x=a@np.array([[.905,.065,.030],[.045,.895,.060],[.055,.075,.870]]);y=np.power(np.maximum(x,0),1.22)*2.25;c=y*(1+y/9)/(1+y);l=(c@np.array([.24,.68,.08]))[...,None];s=np.clip((l-.10)/.45,0,1);s=s*s*(3-2*s)
c=np.maximum(l+(c-l)*(.90+.14*s),0);c=c*.45+c*c*(3-2*np.minimum(c,1))*.55;c=np.clip(c,0,1);c=np.where(c<.0031308,c*12.92,1.055*np.power(np.maximum(c,.0031308),1/2.4)-.055);Image.fromarray((c*255).astype(np.uint8)).save(sys.argv[2])
