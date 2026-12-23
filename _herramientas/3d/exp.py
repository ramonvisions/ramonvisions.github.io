from PIL import Image
import os
D='img/3d/'
def sale(i,n,ws,q=84):
  for w in [min(w,i.width) for w in ws]:
    j=i if w>=i.width else i.resize((w,round(i.height*w/i.width)),Image.LANCZOS)
    f=f'{D}{n}-{w}.webp';j.save(f,quality=q,method=6,alpha_quality=88);print(n,j.size,os.path.getsize(f)//1024,'KB')
C=(149,165,859,1495)
for a,n in(('mano','mano'),('manga','manga'),('frente','puno')):
  i=Image.open(f'/tmp/m3/f_hola_{a}.png').crop(C)
  if a=='mano': i.paste((0,0,0,0),(0,985,710,1330)) # lo que va dentro de la manga
  if a=='manga': # solo asoma el borde de atrás del puño
    i.paste((0,0,0,0),(0,980,710,1330))
  sale(i,n,(710,380))
for f in('mano.webp','manga.webp','puno.webp'):
  try: os.remove(D+f)
  except FileNotFoundError: pass
def rec(p,m=.03):
  i=Image.open(p);b=i.getchannel('A').point(lambda v:255*(v>6)).getbbox();k=int(i.width*m);return i.crop((max(0,b[0]-k),max(0,b[1]-k),min(i.width,b[2]+k),min(i.height,b[3]+k)))
for p,n,w in(('f_ok','bien',(732,)),('f_trofeo','trofeo',(700,380)),('f_pin','pin',(150,))):
  if os.path.exists(f'/tmp/m3/{p}.png'):
    i=rec(f'/tmp/m3/{p}.png');print(p,i.size);sale(i,n,w)
