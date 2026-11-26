from PIL import Image,ImageDraw
from math import sin,cos,exp
from pathlib import Path
p=Path('docs/icons')
for n,name in [(192,'icon192'),(512,'icon512'),(180,'apple')]:
 im=Image.new('RGB',(n,n),'#202630')
 d=ImageDraw.Draw(im)
 for pts in [[(.18,.70),(.46,.24),(.55,.39),(.36,.70)],[(.56,.43),(.75,.70),(.56,.70),(.47,.57)]]:
  d.polygon([(int(x*n),int(y*n)) for x,y in pts],fill='#f8faff')
 im.save(p/(name+'.png'))
def point(u,v):
 z=.6*sin(2.6*u+1.1*v)*cos(v*2.4)+.52*exp(-((u-.3)**2+(v+.25)**2)*4)
 return '%.2f,%.2f'%(250+144*u+99*v,114+28*v-27*u-68*z)
lines=[]
for axis in range(2):
 for i in range(43):
  a=-1+i/21
  pts=[point(a,-1+j/40) if axis else point(-1+j/40,a) for j in range(81)]
  lines.append('<polyline points="'+' '.join(pts)+'"/>')
Path('docs/icons/surface.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 210"><g fill="none" stroke="#a8c4e4" stroke-opacity=".71" stroke-width=".72">'+''.join(lines)+'</g></svg>')
