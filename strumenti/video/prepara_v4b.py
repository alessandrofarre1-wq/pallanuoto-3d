# ritaglio ingrandito del quarto video (14,4-15,7 s) nel formato di leggi3.py, con la sagoma presa per colore vicino alle articolazioni lette
import cv2,numpy as np
from chiavi_v4b import CHIAVI,DA0,K,XR,YR
c=cv2.VideoCapture('v4.mp4'); c.set(cv2.CAP_PROP_POS_MSEC,14300); T=[];F=[]
while True:
    n=int(c.get(cv2.CAP_PROP_POS_FRAMES)); t=c.get(cv2.CAP_PROP_POS_MSEC)/1000; r,f=c.read()
    if n>409: break
    if n<DA0: continue
    M=np.float32([[K,0,-XR*K],[0,K,-YR*K]]); T.append(t); F.append(cv2.warpAffine(f,M,(1050,592),flags=cv2.INTER_CUBIC))
N=len(F); ks=sorted(CHIAVI); m=[]
def pt(i,n):
    a=[k for k in ks if n in CHIAVI[k]]; return np.array([np.interp(i,a,[CHIAVI[k][n][-2:][j] for k in a]) for j in (0,1)])
for i,f in enumerate(F):
    z=np.zeros(f.shape[:2],np.uint8); q={n:pt(i,n) for n in ('SR','SL','AR','AL','KR','KL','CR','CL')}
    for a,b,w in (('AR','KR',44),('AL','KL',44),('KR','CR',34),('KL','CL',34),('AR','AL',50),('SL','AL',70),('SR','AR',70)): cv2.line(z,tuple(int(v) for v in q[a]),tuple(int(v) for v in q[b]),1,w)
    h=cv2.cvtColor(cv2.GaussianBlur(f,(5,5),0),cv2.COLOR_BGR2HSV).astype(int); b=f.astype(int)
    corpo=(h[...,0]<106)&(h[...,2]<225)|(h[...,2]<150)      # corpo: più verde e più scuro dell'acqua; bollicine: chiare
    m.append((z>0)&corpo)
np.savez_compressed('out/sagoma2-v4b-14.4.npz',t=np.array(T),m=np.array(m),B=F[0],f=np.array(F)); print(N,[int(x.sum()) for x in m][::4])
im=[]
for i in range(0,N,3):
    g=F[i].copy(); g[m[i]]=(g[m[i]]*.5+np.array([0,0,255])*.5).astype(np.uint8)
    for a,b,co in (('AR','KR',(255,0,255)),('KR','CR',(255,0,255)),('AL','KL',(0,255,255)),('KL','CL',(0,255,255))): cv2.line(g,tuple(int(v) for v in pt(i,a)),tuple(int(v) for v in pt(i,b)),co,3,cv2.LINE_AA)
    cv2.putText(g,f'f{DA0+i}',(850,560),0,1.1,(255,255,255),2); im.append(cv2.resize(g[130:592,60:760],(700,462)))
while len(im)%3: im.append(np.zeros_like(im[0]))
cv2.imwrite('out/sagoma-v4b.jpg',np.vstack([np.hstack(im[i:i+3]) for i in range(0,len(im),3)]))
