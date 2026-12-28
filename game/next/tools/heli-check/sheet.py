from PIL import Image
S='/tmp/claude-0/s/079872964498/scratchpad/'
I=lambda p,b=None,z=None:(lambda a:(a.crop(b) if b else a).resize(z))(Image.open(S+p).convert('RGB'))
o=Image.new('RGB',(1960,1740));o.paste(I('ref/side.jpg',(215,330,865,635),(980,460)),(0,0));o.paste(I('v_side.png',None,(980,460)),(980,0))
o.paste(I('ref/tq.jpg',(270,180,850,560),(980,640)),(0,460));o.paste(I('v_tq.png',None,(980,640)),(980,460));o.paste(I('ref/tq2.jpg',(1000,420,1980,1060),(980,640)),(0,1100));o.paste(I('v_tq2.png'),(980,1100));o.save(S+'cmp.png')
