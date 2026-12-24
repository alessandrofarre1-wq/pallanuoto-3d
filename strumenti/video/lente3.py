# lente3.py nome "i,i,i" x0,y0,w,h zoom uscita [righe] : fotogrammi ingranditi con la griglia in pixel
import numpy as np,cv2,sys
from lente import griglia
Z=np.load(f'out/sagoma2-{sys.argv[1]}.npz'); F=Z['f']; M=Z['m']; x0,y0,W,H=[int(x) for x in sys.argv[3].split(',')]; s=float(sys.argv[4]); G=[]
for i in [int(x) for x in sys.argv[2].split(',')]:
    f=F[i].astype(np.float32); f[240:]=np.clip((f[240:]-60)*1.35+45,0,255)
    g=cv2.resize(f.astype(np.uint8)[y0:y0+H,x0:x0+W],None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC); g=griglia(g,x0,y0,s); cv2.putText(g,f'#{i}',(int(W*s)-90,30),0,.9,(0,0,255),2); G.append(g)
cv2.imwrite(sys.argv[5],np.hstack(G),[1,88])
