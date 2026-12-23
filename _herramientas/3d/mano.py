# mano de emoji propia: volumen por campos de distancia -> malla -> Cycles
import numpy as np, sys
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
f4=np.float32
def rot(ax,a):
  c,s=np.cos(a),np.sin(a);x,y,z=ax
  return np.array([[c+x*x*(1-c),x*y*(1-c)-z*s,x*z*(1-c)+y*s],[y*x*(1-c)+z*s,c+y*y*(1-c),y*z*(1-c)-x*s],[z*x*(1-c)-y*s,z*y*(1-c)+x*s,c+z*z*(1-c)]])
def smin(a,b,k):
  h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
class G:
  def __init__(s,lo,hi,h):
    s.lo,s.h=np.array(lo),h;ax=[np.arange(l,u,h,dtype=f4) for l,u in zip(lo,hi)]
    s.X,s.Y,s.Z=np.meshgrid(*ax,indexing='ij',sparse=True)
  def cone(s,a,b,r1,r2,want_t=False):
    a=np.asarray(a,f4);b=np.asarray(b,f4);d=b-a;L=float(d@d)
    px,py,pz=s.X-a[0],s.Y-a[1],s.Z-a[2]
    t=np.clip((px*d[0]+py*d[1]+pz*d[2])/L,0,1)
    q=np.sqrt((px-t*d[0])**2+(py-t*d[1])**2+(pz-t*d[2])**2)-(r1+(r2-r1)*t)
    return q.astype(f4)
  def ell(s,c,r,R=None):
    px,py,pz=s.X-f4(c[0]),s.Y-f4(c[1]),s.Z-f4(c[2])
    if R is not None: px,py,pz=[(R[0][i]*px+R[1][i]*py+R[2][i]*pz) for i in range(3)]
    k0=np.sqrt((px/r[0])**2+(py/r[1])**2+(pz/r[2])**2);k1=np.sqrt((px/r[0]**2)**2+(py/r[1]**2)**2+(pz/r[2]**2)**2)+1e-6
    return (k0*(k0-1)/k1).astype(f4)
  def rbox(s,c,b,r,tap=0):
    pz=s.Z-f4(c[2]);k=1+tap*pz/b[2]
    x=np.abs(s.X-f4(c[0]))/k-(b[0]-r);y=np.abs(s.Y-f4(c[1]))-(b[1]-r);z=np.abs(pz)-(b[2]-r)
    return (np.sqrt(np.maximum(x,0)**2+np.maximum(y,0)**2+np.maximum(z,0)**2)+np.minimum(np.maximum(np.maximum(x,y),z),0)-r).astype(f4)
  def mesh(s,d,sg=.8):
    d=gaussian_filter(d,sg);v,fc,_,_=marching_cubes(d,0);return v*s.h+s.lo,fc[:,::-1]
def dedo(g,base,spread,flex,L,r):
  # cadena de falanges: spread gira en el plano de la palma, flex dobla hacia la palma (-y)
  p=np.array(base,float);S=rot((0,1,0),spread);a=0;D=None;J=[p]
  n=len(L)
  for i in range(n):
    a+=flex[i];d=S@np.array([0,-np.sin(a),np.cos(a)]);q=p+d*L[i]
    c=g.cone(p,q,r[i],r[i+1]);D=c if D is None else np.minimum(D,c)
    p=q;J.append(p)
  return D,J
def surco(g,d,p,dirn,r,am=.016,w=.02,lado=-1):
  # pliegue fino en la cara de la palma
  t=(g.X-p[0])*dirn[0]+(g.Y-p[1])*dirn[1]+(g.Z-p[2])*dirn[2]
  q=(g.X-p[0])**2+(g.Y-p[1])**2+(g.Z-p[2])**2
  m=np.exp(-(t/w)**2)*np.exp(-q/(r*1.5)**2)*np.clip((p[1]-g.Y)/r-.35,0,1)
  return d+am*m
def mano(pose='hola',h=.009):
  if pose=='hola':
    g=G((-1.25,-.75,-1.5),(1.05,.6,1.62),h)
    F=[((-.385,0,.34),-.20,(.05,.15,.16),(.40,.28,.17),(.178,.172,.165,.156)),
       ((-.128,-.01,.42),-.045,(.01,.12,.14),(.45,.32,.19),(.182,.176,.168,.158)),
       ((.130,0,.39),.10,(.04,.14,.16),(.42,.29,.18),(.178,.172,.163,.154)),
       ((.372,.01,.28),.29,(.10,.18,.16),(.32,.22,.14),(.165,.158,.150,.141))]
    T=((-.33,-.10,-.42),-.90,(.10,.14,.24),(.36,.31,.19),(.22,.20,.186,.170))
  else:
    g=G((-1.6,-1.0,-1.5),(1.2,.6,1.2),h)
    F=[((-.375,0,.36),-.02,(1.45,1.62,1.1),(.36,.28,.16),(.17,.165,.158,.15)),
       ((-.125,-.01,.40),0,(1.45,1.62,1.1),(.38,.30,.17),(.172,.168,.16,.152)),
       ((.125,0,.38),.02,(1.45,1.62,1.1),(.36,.28,.16),(.17,.165,.158,.15)),
       ((.36,.01,.30),.04,(1.45,1.62,1.1),(.30,.23,.14),(.155,.15,.143,.135))]
    T=((-.30,-.12,-.10),-1.50,(.05,-.12,-.16),(.40,.30,.17),(.215,.20,.188,.170))
  dd=None
  for b,s,fl,L,r in F:
    d,J=dedo(g,b,s,fl,L,r)
    for k in (1,2):
      v=np.array(J[k+1])-np.array(J[k-1]);v/=np.linalg.norm(v);d=surco(g,d,J[k],v,r[k],.022,.020)
    dd=d if dd is None else smin(dd,d,.022)
  pal=g.rbox((0,.02,-.12),(.53,.205,.60),.19,.07)
  pal=smin(pal,g.ell((-.24,-.10,-.38),(.30,.22,.40),rot((0,1,0),-.35)),.16)   # base del pulgar
  pal=smin(pal,g.ell((.30,-.09,-.34),(.22,.18,.42)),.16)                        # canto
  pal=smin(pal,g.ell((-.02,-.07,.33),(.50,.17,.17)),.12)                        # nudillos por dentro
  pal=-smin(-pal,g.ell((.05,-.50,-.04),(.40,.27,.40)),.30)                      # hueco de la palma
  mu=g.cone((0,.03,-.66),(0,.05,-1.6),.30,.30)
  # muñeca algo aplastada
  px,py=(g.X)/1.12,(g.Y-.03)/.86
  mu=(np.sqrt(px**2+py**2)-.29)*.9;mu=np.maximum(mu,np.abs(g.Z+1.15)-.62).astype(f4)
  d=smin(pal,mu,.20)
  t,J=dedo(g,*T);v=np.array(J[2])-np.array(J[1]);v/=np.linalg.norm(v);t=surco(g,t,J[2],v,T[4][2],.012,.018)
  d=smin(d,t,.13);d=smin(d,dd,.075)
  if pose=='hola':
    # líneas de la palma
    for (ax,az),(bx,bz),(cx,cz),am in (((-.44,.10),(-.02,.06),(-.12,-.60),.024),((.47,.17),(.12,.02),(-.16,.30),.020)):
      m=0
      for u in np.linspace(0,1,40):
        x=(1-u)**2*ax+2*u*(1-u)*bx+u*u*cx;z=(1-u)**2*az+2*u*(1-u)*bz+u*u*cz
        e=np.exp(-((g.X-x)**2+(g.Z-z)**2)/.020**2)*min(1,5*u*(1-u));m=np.maximum(m,e)
      d=d+am*m*np.clip(-g.Y/.08,0,1)
  return g.mesh(d.astype(f4),1.5)
def puno(z0=-.86,h=.009):
  # manga: puño acanalado + tela
  g=G((-.70,-.62,-2.0),(.70,.70,-.62),h)
  th=np.arctan2(g.Y-.03,g.X)
  rx=np.sqrt((g.X/1.12)**2+((g.Y-.03)/.92)**2)
  R=.405+.010*np.cos(th*44)*(1)
  z=g.Z
  ban=np.maximum(np.abs(rx-R+.03)-.055,np.abs(z-(z0-.10))-.10+.0)
  b=.045;q1=np.abs(rx-(R-.02))-.02;q2=np.abs(z-(z0-.11))-.085
  ban=np.sqrt(np.maximum(q1,0)**2+np.maximum(q2,0)**2)+np.minimum(np.maximum(q1,q2),0)-b
  R2=.445+.05*np.clip((z0-.2-z)/.9,0,1)+.016*np.sin(z*17+1.4*np.sin(th*2+.6))+.010*np.sin(z*31+th*3)
  q1=np.abs(rx-(R2-.02))-.015;q2=np.abs(z-(z0-.80))-.55
  te=np.sqrt(np.maximum(q1,0)**2+np.maximum(q2,0)**2)+np.minimum(np.maximum(q1,q2),0)-.045
  return g.mesh((ban*.8).astype(f4),.7),g.mesh((te*.8).astype(f4),1.)
if __name__=='__main__':
  import time;t=time.time();h=float(sys.argv[2]) if len(sys.argv)>2 else .012
  v,f=mano(sys.argv[1],h);a,b=puno(h=h)
  np.savez(f'/tmp/m3/{sys.argv[1]}.npz',v=v,f=f,bv=a[0],bf=a[1],tv=b[0],tf=b[1]);print(len(v),time.time()-t)
