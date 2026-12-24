# sagoma sott'acqua per colore: dove il blu è più basso dello sfondo della stessa altezza (la pelle toglie blu). sagoma3.py nome acqua x0,x1
import numpy as np,cv2,sys
nome,acqua=sys.argv[1],int(sys.argv[2]); X0,X1=[int(x) for x in sys.argv[3].split(',')]; Z=dict(np.load(f'out/sagoma2-{nome}.npz')); B=Z['B'].astype(np.float32); F=Z['f'].astype(np.float32)
fuori=np.r_[np.arange(max(0,X0-200),X0),np.arange(X1,min(930,X1+150))]; M=[]
for f in F:
    r=np.median(f[:,fuori],1)/np.maximum(np.median(B[:,fuori],1),1); r=cv2.GaussianBlur(r.astype(np.float32),(1,31),0); b=B*r[:,None]      # luce della riga
    rap=(f+4)/(b+4); s=(1-rap[...,0])*1.0+(rap[...,1]-rap[...,0])*.9+np.clip(rap[...,2]-rap[...,0],-.3,1)*.25      # meno blu, più verde e rosso
    s=cv2.bilateralFilter(s.astype(np.float32),7,.2,4); m=(s>.24)
    m[:acqua+5]=False; m[:,:X0]=False; m[:,X1:]=False; m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3))); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7)))
    n,lab,st,ce=cv2.connectedComponentsWithStats(m); big=1+int(np.argmax(st[1:,4])); t=np.zeros(m.shape,bool)
    for i in range(1,n):
        if i==big or st[i,4]>160: t|=lab==i
    M.append(t)
M=np.array(M); Z['m']=M; np.savez_compressed(f'out/sagoma2-{nome}.npz',**Z)
G=[]
for i,(f,m) in enumerate(zip(Z['f'],M)):
    g=f.copy(); c,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cv2.drawContours(g,c,-1,(0,0,255),2); g=cv2.resize(g[acqua-20:560,X0:X1],None,fx=.75,fy=.75); cv2.putText(g,f'#{i}',(5,20),0,.6,(0,255,255),2); G.append(g)
while len(G)%9: G.append(np.zeros_like(G[0]))
cv2.imwrite(f'out/sag-{nome}.jpg',np.vstack([np.hstack(G[i:i+9]) for i in range(0,len(G),9)]),[1,85])
