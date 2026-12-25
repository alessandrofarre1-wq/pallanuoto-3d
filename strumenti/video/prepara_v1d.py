# ritaglio ingrandito e specchiato del primo video (17,45-18,70 s) nel formato di leggi3.py; sagoma: scuro sull'acqua azzurra, vicino alle articolazioni lette
import cv2,numpy as np
from chiavi_v1d import CHIAVI,F0,K,XR,YR,Y0
c=cv2.VideoCapture('v1.mp4'); c.set(cv2.CAP_PROP_POS_MSEC,17200); T=[];F=[]; A=max(CHIAVI)+F0
while True:
    n=int(c.get(cv2.CAP_PROP_POS_FRAMES)); t=c.get(cv2.CAP_PROP_POS_MSEC)/1000; r,f=c.read()
    if n>A: break
    if n<F0: continue
    M=np.float32([[K,0,-XR*K],[0,K,-YR*K]]); T.append(t); F.append(cv2.warpAffine(f[:,::-1].copy(),M,(1050,592),flags=cv2.INTER_CUBIC))
ks=sorted(CHIAVI); m=[]
def pt(i,n):
    a=[k for k in ks if n in CHIAVI[k]]; return np.array([np.interp(i,a,[CHIAVI[k][n][-2:][j] for k in a]) for j in (0,1)])
for i,f in enumerate(F):
    z=np.zeros(f.shape[:2],np.uint8); q={n:pt(i,n) for n in ('SR','AR','AL','KR','KL','CR','CL','OR','OL','GR','PR')}
    for a,b,w in (('AR','KR',58),('AL','KL',50),('KR','CR',42),('KL','CL',36),('CR','OR',34),('CL','OL',28),('SR','AR',80),('SR','GR',36),('GR','PR',30)): cv2.line(z,tuple(int(v) for v in q[a]),tuple(int(v) for v in q[b]),1,w)
    b=cv2.GaussianBlur(f,(5,5),0).astype(int); m.append((z>0)&(b[...,0]<b[...,0].max()*.0+118))
np.savez_compressed('out/sagoma2-v1d-17.45.npz',t=np.array(T),m=np.array(m),B=F[0],f=np.array(F)); print(len(F),[int(x.sum()) for x in m][::4],T[0],T[-1])
im=[]
for i in range(0,len(F),2):
    g=F[i].copy(); g[m[i]]=(g[m[i]]*.45+np.array([0,0,255])*.55).astype(np.uint8)
    for a,b,co in (('AR','KR',(255,0,255)),('KR','CR',(255,0,255)),('CR','OR',(255,0,255)),('AL','KL',(0,255,255)),('KL','CL',(0,255,255)),('SR','AR',(255,255,255))): cv2.line(g,tuple(int(v) for v in pt(i,a)),tuple(int(v) for v in pt(i,b)),co,2,cv2.LINE_AA)
    cv2.putText(g,f'f{F0+i}',(760,560),0,1.1,(255,255,255),2); im.append(g[130:500,280:880])
while len(im)%4: im.append(np.zeros_like(im[0]))
cv2.imwrite('../ripasso/s1.jpg',np.vstack([np.hstack(im[i:i+4]) for i in range(0,len(im),4)]))
