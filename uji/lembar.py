import sys,glob
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'/*.jpg')); k=int(sys.argv[3]) if len(sys.argv)>3 else 3; w=1410//k; h=w*16//9
o=Image.new('RGB',(k*w,-(-len(f)//k)*h)); [o.paste(Image.open(x).resize((w-4,h-4)),((i%k)*w,i//k*h)) for i,x in enumerate(f)]; o.save(sys.argv[2],quality=90)
