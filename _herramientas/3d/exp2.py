from PIL import Image
import os,glob
D='img/3d/'
for f in glob.glob(D+'mano-*')+glob.glob(D+'manga-*')+glob.glob(D+'puno-*')+glob.glob(D+'bien-*'): os.remove(f)
I={a:Image.open(f'/tmp/m3/g_{a}.png') for a in('mano','manga','frente','ok')}
bs=[I[a].getchannel('A').point(lambda v:255*(v>8)).getbbox() for a in('mano','manga','frente')]
b=(min(x[0] for x in bs)-24,min(x[1] for x in bs)-24,max(x[2] for x in bs)+24,max(x[3] for x in bs)+6);print('corte',b,b[2]-b[0],b[3]-b[1])
W=b[2]-b[0];H=b[3]-b[1]
import sys
pu=I['frente'].getchannel('A').point(lambda v:255*(v>8)).getbbox();print('puño desde',pu[1]-b[1],'de',H)
C=int(sys.argv[1]) if len(sys.argv)>1 else 0
def sale(i,n,ws):
  for w in ws:
    w=min(w,i.width);j=i if w==i.width else i.resize((w,round(i.height*w/i.width)),Image.LANCZOS);f=f'{D}{n}-{w}.webp';j.save(f,quality=86,method=6,alpha_quality=90);print(n,j.size,os.path.getsize(f)//1024,'KB')
for a,n in(('mano','mano'),('manga','manga'),('frente','puno')):
  i=I[a].crop(b)
  if a=='mano' and C: i.paste((0,0,0,0),(0,C,W,H))
  if a=='manga': i.paste((0,0,0,0),(0,940,W,H))
  sale(i,n,(W,380))
k=I['ok'];q=k.getchannel('A').point(lambda v:255*(v>8)).getbbox();sale(k.crop((max(0,q[0]-20),q[1]-20,q[2]+20,q[3]+20)),'bien',(900,))
