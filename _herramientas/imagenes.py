"""Crea versiones WebP (400, 640, 800, 1280, 1920 px o el tamaño original si es menor) de cada foto de img/ en img/w/ y el manifiesto img/w/manifest.json. Solo genera las que faltan."""
import os,sys,glob
from PIL import Image, ImageOps, ImageCms
import io
SRGB=ImageCms.createProfile('sRGB')
from concurrent.futures import ProcessPoolExecutor
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W=[400,640,800,1280,1920]
def job(f):
  rel=os.path.relpath(f,ROOT+'/img').replace(os.sep,'/'); base=os.path.splitext(rel)[0]
  im=Image.open(f); im=ImageOps.exif_transpose(im)
  icc=im.info.get('icc_profile')
  if icc:  # perfiles que no son sRGB (p. ej. Adobe RGB): convertir a sRGB para que los colores no cambien
    src=ImageCms.ImageCmsProfile(io.BytesIO(icc))
    if 'srgb' not in ImageCms.getProfileDescription(src).lower():
      im=ImageCms.profileToProfile(im.convert('RGBA' if 'A' in im.mode else 'RGB'),src,SRGB,outputMode='RGBA' if 'A' in im.mode else 'RGB')
  mode='RGBA' if im.mode in('RGBA','LA','P') and ('transparency' in im.info or im.mode!='P' and im.mode!='RGB') else 'RGB'
  im=im.convert(mode); w,h=im.size; out=[]
  for t in W:
    tw=min(t,w); dst=f'{ROOT}/img/w/{base}-{tw}.webp'
    os.makedirs(os.path.dirname(dst),exist_ok=True)
    if not os.path.exists(dst):
      r=im if tw==w else im.resize((tw,round(h*tw/w)),Image.LANCZOS)
      r.save(dst,'WEBP',quality=80,method=4)
    out.append(tw)
    if tw==w: break
  return rel,w,h,out
if __name__=='__main__':
  fs=[f for f in glob.glob(ROOT+'/img/**/*',recursive=True) if os.path.isfile(f) and '/img/w/' not in f.replace(os.sep,'/') and f.lower().endswith(('.jpg','.jpeg','.png'))]
  with ProcessPoolExecutor(2) as ex:
    res=list(ex.map(job,fs))
  import json; json.dump({r[0]:[r[1],r[2],r[3]] for r in res},open(ROOT+'/img/w/manifest.json','w',newline='\n'))
  print(len(res))
