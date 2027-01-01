import sys;from PIL import Image
o,w,*f=sys.argv[1:];w=int(w);I=[Image.open(x).convert('RGB') for x in f];h=[round(i.height*w/i.width) for i in I];n=2 if len(I)>1 else 1;H=max(h);s=Image.new('RGB',(w*n,H*((len(I)+n-1)//n)));[s.paste(i.resize((w,k)),(j%n*w,j//n*H)) for j,(i,k) in enumerate(zip(I,h))];s.save(o,quality=88)
