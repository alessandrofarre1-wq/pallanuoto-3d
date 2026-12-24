# lettura dai fotogrammi con il contrasto tirato: sagoma pulita + articolazioni, più letture per fotogramma (ritagli, specchio)
import json,cv2,numpy as np,mediapipe as mp,sys
from lente import carica
from mediapipe.tasks.python import vision, BaseOptions
C=[(11,12),(11,13),(13,15),(12,14),(14,16),(11,23),(12,24),(23,24),(23,25),(25,27),(24,26),(26,28),(27,31),(28,32),(15,19),(16,20)]
SP=[0,4,5,6,1,2,3,8,7,10,9,12,11,14,13,16,15,18,17,20,19,22,21,24,23,26,25,28,27,30,29,32,31]
def rel(f,B): return cv2.bilateralFilter(((f.astype(np.float32)+3)/(B.astype(np.float32)+3))[...,:2].mean(2),7,.15,4)
def persona(f,B,acqua=291,g0=165):
    r=rel(f,B); sotto=np.clip((.90-r)/.13,0,1); d=np.abs(f.astype(np.float32)-B).max(2); sopra=cv2.GaussianBlur(np.clip((d-16)/20,0,1),(0,0),1.3)
    y=np.arange(f.shape[0])[:,None]; k=np.clip((y-acqua-1)/5+.5,0,1); a=sopra*(1-k)+sotto*k
    m=(a>.5); n,lab,st,ce=cv2.connectedComponentsWithStats(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,9)))); t=np.zeros_like(m)
    if n>1:
        big=1+int(np.argmax(st[1:,4])); t|=lab==big
        for i in range(1,n):
            if i!=big and st[i,4]>250 and abs(ce[i][0]-ce[big][0])<230: t|=lab==i
    a=a*cv2.dilate(t.astype(np.uint8),np.ones((5,5))); lum=np.clip(.62+(r-.55)*1.15,.45,1.15)[...,None]*np.array([112,146,196],np.float32); corpo=f*(1-k[...,None])+lum*k[...,None]
    return np.clip(corpo*a[...,None]+g0*(1-a[...,None]),0,255).astype(np.uint8),(m&t)
if __name__=='__main__':
    v,a,b=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]); B,fr=carica(v,a,b); nome=f'{v}-{a:.1f}'
    L=vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(base_options=BaseOptions(model_asset_path='modelli/heavy.task'),num_poses=1,min_pose_detection_confidence=.2,min_pose_presence_confidence=.2))
    out=[];T=[];box=None
    for t,f in fr:
        p,m=persona(f,B); ys,xs=np.nonzero(m); q=np.percentile(xs,[.5,99.5]).tolist()+np.percentile(ys,[.5,99.5]).tolist() if len(xs)>800 else None; q=np.array(q) if q else box; box=q if box is None else box*.45+q*.55
        cx,cy,l=(box[0]+box[1])/2,(box[2]+box[3])/2,max(box[1]-box[0],box[3]-box[2])*1.2+30; P=cv2.copyMakeBorder(p,300,300,300,300,cv2.BORDER_CONSTANT,value=(165,165,165)); R=[]
        for sc,sp in ((1.,0),(1.15,0),(.93,0),(1.3,0),(1.,1),(1.15,1),(1.3,1)):
            s=int(l*sc); x0=max(0,min(int(cx-s/2+300),1650-s)); y0=max(0,min(int(cy-s/2+300),1192-s)); g=cv2.resize(P[y0:y0+s,x0:x0+s],(768,768),interpolation=cv2.INTER_CUBIC)
            if sp: g=g[:,::-1].copy()
            k=L.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(g,cv2.COLOR_BGR2RGB)))
            if not k.pose_landmarks: continue
            u=np.array([[z.x,z.y,z.z,z.visibility] for z in k.pose_landmarks[0]]); w=np.array([[z.x,z.y,z.z] for z in k.pose_world_landmarks[0]])
            if sp: u=u[SP]; u[:,0]=1-u[:,0]; w=w[SP]*[-1,1,1]
            u=u*[s,s,s,1]+[x0-300,y0-300,0,0]; R.append((u,w))
        riga={'t':t,'p':None,'w':None,'tutte':[x[0][:,:2].round(1).tolist() for x in R]}
        if R: riga.update(p=np.median([x[0] for x in R],0).tolist(),w=np.median([x[1] for x in R],0).tolist())
        out.append(riga); T.append((t,f,p,riga['p'],m))
    json.dump(out,open(f'out/leggi2-{nome}.json','w')); np.savez_compressed(f'out/sagoma2-{nome}.npz',t=np.array([x[0] for x in T]),m=np.array([x[4] for x in T]),B=B)
    print(v,a,b,len(out),'letti',sum(1 for r in out if r['p']))
    idx=np.linspace(0,len(T)-1,16).astype(int); G=[]; X=np.concatenate([np.nonzero(x[4])[1] for x in T]); x0=int(max(0,np.percentile(X,.5)-30)); x1=int(min(1050,np.percentile(X,99.5)+30)); K=560/(x1-x0)
    for i in idx:
        t,f,p,k,m=T[i]; g=cv2.resize(p[150:520,x0:x1],None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC)
        if k:
            for A,Z in C: cv2.line(g,(int((k[A][0]-x0)*K),int((k[A][1]-150)*K)),(int((k[Z][0]-x0)*K),int((k[Z][1]-150)*K)),(0,255,255) if A%2 else (255,60,255),2,cv2.LINE_AA)
        cv2.putText(g,f'#{i} {t:.2f}',(8,28),0,.8,(0,0,0),2); G.append(g)
    cv2.imwrite(f'out/leggi2-{nome}.jpg',np.vstack([np.hstack(G[i:i+4]) for i in range(0,16,4)]))
