# ritaglio ingrandito del quarto video (32,4-33,8 s) nel formato di leggi3.py, con la sagoma presa per colore vicino alle articolazioni lette
import cv2,numpy as np
from chiavi_v4c import CHIAVI,DA0,K,XR,YR
c=cv2.VideoCapture('v4.mp4'); c.set(cv2.CAP_PROP_POS_MSEC,(DA0-1)*1000); T=[];F=[]
while True:
    t=c.get(cv2.CAP_PROP_POS_MSEC)/1000; r,f=c.read()
    if t>DA0+(max(CHIAVI)+.5)/24: break
    if t<DA0-.01: continue
    M=np.float32([[K,0,-XR*K],[0,K,-YR*K]]); T.append(t); F.append(cv2.warpAffine(f,M,(1050,592),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE))
N=len(F); ks=sorted(CHIAVI); m=[]; print(N,np.round(np.diff(T),4).min(),np.round(np.diff(T),4).max())
def pt(i,n):
    a=[k for k in ks if n in CHIAVI[k]]; return np.array([np.interp(i,a,[CHIAVI[k][n][-2:][j] for k in a]) for j in (0,1)])
for i,f in enumerate(F):
    z=np.zeros(f.shape[:2],np.uint8); q={n:pt(i,n) for n in ('SR','SL','AR','AL','KR','KL','CR','CL','OR','OL')}
    for a,b,w in (('AR','KR',54),('AL','KL',54),('KR','CR',42),('KL','CL',42),('CR','OR',30),('CL','OL',30),('AR','AL',62),('SL','AL',80),('SR','AR',80)): cv2.line(z,tuple(int(v) for v in q[a]),tuple(int(v) for v in q[b]),1,w)
    g_=cv2.GaussianBlur(f,(3,3),0).astype(float); acqua=np.median(np.concatenate([g_[:,250:330],g_[:,760:800]],1),axis=1,keepdims=True); d=np.abs(g_-acqua).sum(-1)
    corpo=d>40; m.append(cv2.morphologyEx(((z>0)&corpo).astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3)))>0)
np.savez_compressed('out/sagoma2-v4c-32.4.npz',t=np.array(T),m=np.array(m),B=F[0],f=np.array(F)); print([int(x.sum()) for x in m][::4])
im=[]
for i in range(4,N,2):
    g=F[i].copy(); g[m[i]]=(g[m[i]]*.55+np.array([0,0,255])*.45).astype(np.uint8)
    for a,b,co in (('AR','KR',(255,0,255)),('KR','CR',(255,0,255)),('CR','OR',(255,0,255)),('AL','KL',(0,255,255)),('KL','CL',(0,255,255)),('CL','OL',(0,255,255)),('SR','GR',(255,255,255)),('GR','PR',(255,255,255)),('SR','AR',(0,255,0)),('SL','AL',(0,255,0)),('SL','GL',(200,200,0)),('GL','PL',(200,200,0))): cv2.line(g,tuple(int(v) for v in pt(i,a)),tuple(int(v) for v in pt(i,b)),co,2,cv2.LINE_AA)
    cv2.putText(g,f'{i}',(400,560),0,1.2,(255,255,255),2); im.append(g[20:592,360:800])
while len(im)%6: im.append(np.zeros_like(im[0]))
cv2.imwrite('../v196/n1.jpg',np.vstack([np.hstack(im[i:i+6]) for i in range(0,len(im),6)]))
