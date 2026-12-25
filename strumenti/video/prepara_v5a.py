# ritaglio specchiato del quinto video (27,9-29,2 s) nel formato di leggi3.py, con la sagoma presa per colore vicino alle articolazioni lette
import cv2,numpy as np
from chiavi_v5a import CHIAVI,DA0
from griglia5 import fot
A=max(CHIAVI)+DA0; X=fot(DA0,A); T=[X[n][0] for n in range(DA0,A+1)]; F=[np.ascontiguousarray(X[n][1]) for n in range(DA0,A+1)]; F=[np.pad(f,((0,592-f.shape[0]),(0,1050-f.shape[1]),(0,0)),mode='edge') if f.shape[:2]!=(592,1050) else f for f in F]
N=len(F); ks=sorted(CHIAVI); m=[]
def pt(i,n):
    a=[k for k in ks if n in CHIAVI[k]]; return np.array([np.interp(i,a,[CHIAVI[k][n][-2:][j] for k in a]) for j in (0,1)])
for i,f in enumerate(F):
    z=np.zeros(f.shape[:2],np.uint8); q={n:pt(i,n) for n in ('SR','AR','AL','KR','KL','CR','CL','OR','OL')}
    for a,b,w in (('AR','KR',50),('AL','KL',46),('KR','CR',40),('KL','CL',34),('CR','OR',30),('CL','OL',30),('AR','AL',62),('SR','AR',74)): cv2.line(z,tuple(int(v) for v in q[a]),tuple(int(v) for v in q[b]),1,w)
    g_=cv2.GaussianBlur(f,(3,3),0).astype(float); acqua=np.median(g_[:,330:470],axis=1,keepdims=True); d=np.abs(g_-acqua).sum(-1)      # l'acqua dietro è uguale lungo tutta la riga
    corpo=d>34; corpo[:262]=False
    m.append(cv2.morphologyEx(((z>0)&corpo).astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3)))>0)
np.savez_compressed('out/sagoma2-v5-27.9.npz',t=np.array(T),m=np.array(m),B=F[0],f=np.array(F)); print(N,F[0].shape,[int(x.sum()) for x in m][::4])
im=[]
for i in range(0,N,2):
    g=F[i].copy(); g[m[i]]=(g[m[i]]*.55+np.array([0,0,255])*.45).astype(np.uint8)
    for a,b,co in (('AR','KR',(255,0,255)),('KR','CR',(255,0,255)),('CR','OR',(255,0,255)),('AL','KL',(0,255,255)),('KL','CL',(0,255,255)),('CL','OL',(0,255,255)),('SR','GR',(255,255,255)),('GR','PR',(255,255,255))): cv2.line(g,tuple(int(v) for v in pt(i,a)),tuple(int(v) for v in pt(i,b)),co,2,cv2.LINE_AA)
    g=cv2.resize(g[190:556,500:770],None,fx=1.55,fy=1.55); cv2.putText(g,f'f{DA0+i}',(320,555),0,.9,(255,255,255),2); im.append(g)
while len(im)%6: im.append(np.zeros_like(im[0]))
cv2.imwrite('../v194/n5.jpg',np.vstack([np.hstack(im[i:i+6]) for i in range(0,len(im),6)]))
