# fotogrammi specchiati con una griglia per leggere i punti: ogni riga 20 pixel del ritaglio 1050x592
import cv2,sys,numpy as np
XR=110
def fot(a,b):
    c=cv2.VideoCapture('v5.mp4'); c.set(cv2.CAP_PROP_POS_MSEC,(a-4)/24.517906*1000); o={}
    while True:
        n=int(c.get(cv2.CAP_PROP_POS_FRAMES)); t=c.get(cv2.CAP_PROP_POS_MSEC)/1000; r,f=c.read()
        if n>b: break
        if n>=a: o[n]=(t,f[:,XR:XR+1050][:,::-1].copy())
    return o
if __name__=='__main__':
    a,b,p=map(int,sys.argv[1:4]); x0,y0,x1,y1=map(int,sys.argv[4:8]); z=float(sys.argv[8]); out=sys.argv[9]; col=int(sys.argv[10]); F=fot(a,b); im=[]
    for n in range(a,b+1,p):
        t,f=F[n]; g=f[y0:y1,x0:x1].astype(np.float32); g=cv2.resize(g,None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC); w=int((200-y0)*z)
        q=g[max(0,w):]; m=q.mean((0,1)); q[:]=(q-m)*1.5+m*1.05; g=np.clip(g,0,255).astype(np.uint8)
        for x in range((x0+19)//20*20,x1,20):
            u=int((x-x0)*z); cv2.line(g,(u,0),(u,g.shape[0]),(255,255,255) if x%100==0 else (190,190,190),1); 
            if x%40==0: cv2.putText(g,str(x),(u+2,g.shape[0]-6),0,.42,(255,255,255),1)
        for y in range((y0+19)//20*20,y1,20):
            u=int((y-y0)*z); cv2.line(g,(0,u),(g.shape[1],u),(255,255,255) if y%100==0 else (190,190,190),1)
            if y%40==0: cv2.putText(g,str(y),(2,u-3),0,.42,(255,255,255),1)
        cv2.putText(g,f'f{n} {t:.2f}',(g.shape[1]//2-60,18),0,.6,(0,255,255),2); im.append(g)
    while len(im)%col: im.append(np.zeros_like(im[0]))
    a=np.vstack([np.hstack(im[i:i+col]) for i in range(0,len(im),col)]); cv2.imwrite(out,a); print(a.shape)
