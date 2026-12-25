# fotogrammi di un video con una griglia per leggere i punti: griglia6.py v1 da a passo x0 y0 x1 y1 zoom out colonne [specchia]
import cv2,sys,numpy as np
v=sys.argv[1]; a,b=float(sys.argv[2]),float(sys.argv[3]); p=int(sys.argv[4]); x0,y0,x1,y1=map(int,sys.argv[5:9]); z=float(sys.argv[9]); out=sys.argv[10]; col=int(sys.argv[11]); sp=len(sys.argv)>12
c=cv2.VideoCapture(v+'.mp4'); im=[]; n=-1      # si conta dal primo fotogramma: dopo un salto il numero del lettore può essere sbagliato
while True:
    n+=1; t=c.get(cv2.CAP_PROP_POS_MSEC)/1000; r,f=c.read()
    if not r or t>b+1e-3: break
    if t<a-1e-3 or n%p: continue
    if sp: f=f[:,::-1]
    g=cv2.resize(f[y0:y1,x0:x1].astype(np.float32),None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC); q=g[int(60*z):]; m=q.mean((0,1)); q[:]=(q-m)*1.9+m*1.25; g=np.clip(g,0,255).astype(np.uint8)
    for x in range((x0+19)//20*20,x1,20):
        u=int((x-x0)*z); cv2.line(g,(u,0),(u,g.shape[0]),(235,235,235) if x%100==0 else (150,150,150),1)
        if x%40==0: cv2.putText(g,str(x),(u+2,g.shape[0]-5),0,.4,(255,255,255),1)
    for y in range((y0+19)//20*20,y1,20):
        u=int((y-y0)*z); cv2.line(g,(0,u),(g.shape[1],u),(235,235,235) if y%100==0 else (150,150,150),1)
        if y%40==0: cv2.putText(g,str(y),(2,u-3),0,.4,(255,255,255),1)
    cv2.putText(g,f'f{n} {t:.2f}',(6,18),0,.6,(0,255,255),2); im.append(g)
while len(im)%col: im.append(np.zeros_like(im[0]))
s=np.vstack([np.hstack(im[i:i+col]) for i in range(0,len(im),col)]); cv2.imwrite(out,s); print(s.shape)
