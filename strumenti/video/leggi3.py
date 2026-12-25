# come leggi2.py, con sfondo preso da altri tratti dello stesso video, luce riallineata fotogramma per fotogramma e pelo dell'acqua a scelta
# leggi3.py video a b acqua "a1,b1;a2,b2" x0,x1
import json,cv2,numpy as np,mediapipe as mp,sys
from pulisci import sfondo
from leggi2 import persona,C,SP
from mediapipe.tasks.python import vision, BaseOptions
v,a,b,acqua=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),int(sys.argv[4]); tratti=[tuple(float(z) for z in x.split(',')) for x in sys.argv[5].split(';')]; X0,X1=[int(x) for x in sys.argv[6].split(',')]; nome=f'{v}-{a:.1f}'
B0=sfondo(v,tratti,70); cap=cv2.VideoCapture(f'{v}.mp4'); cap.set(cv2.CAP_PROP_POS_MSEC,(a-.5)*1000); fr=[]
while True:
    r,f=cap.read(); t=cap.get(cv2.CAP_PROP_POS_MSEC)/1000
    if not r or t>b: break
    if t<a: continue
    f=f[:,116:1166]
    if fr and np.abs(f.astype(int)-fr[-1][1]).mean()<.25: continue      # fotogramma ripetuto dalla registrazione
    fr.append((t,f))
print(len(fr),'fotogrammi diversi',[round(x[0],2) for x in fr][:6])
fuori=np.ones(1050,bool); fuori[X0:X1]=False; fuori[930:]=False
def allinea(f):
    o=B0.astype(np.float32).copy()
    for y0,y1 in ((0,acqua-6),(acqua+6,592)):
        for c in range(3): o[y0:y1,:,c]*=np.median(f[y0:y1][:,fuori,c].astype(np.float32))/max(1,np.median(B0[y0:y1][:,fuori,c]))
    return np.clip(o,0,255).astype(np.uint8)
L=vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(base_options=BaseOptions(model_asset_path='modelli/heavy.task'),num_poses=1,min_pose_detection_confidence=.2,min_pose_presence_confidence=.2))
out=[];T=[];box=None
for t,f in fr:
    B=allinea(f); p,m=persona(f,B,acqua); m[:,:X0]=False; m[:,X1:]=False; ys,xs=np.nonzero(m)
    if len(xs)>800: q=np.array(np.percentile(xs,[.5,99.5]).tolist()+np.percentile(ys,[.5,99.5]).tolist()); box=q if box is None else box*.45+q*.55
    cx,cy,l=(box[0]+box[1])/2,(box[2]+box[3])/2,max(box[1]-box[0],box[3]-box[2])*1.2+30; P=cv2.copyMakeBorder(p,300,300,300,300,cv2.BORDER_CONSTANT,value=(165,165,165)); R=[]
    for sc,sp in ((1.,0),(1.15,0),(.93,0),(1.3,0),(1.,1),(1.15,1),(1.3,1)):
        s=int(l*sc); x0=max(0,min(int(cx-s/2+300),1650-s)); y0=max(0,min(int(cy-s/2+300),1192-s)); g=cv2.resize(P[y0:y0+s,x0:x0+s],(768,768),interpolation=cv2.INTER_CUBIC)
        if sp: g=g[:,::-1].copy()
        k=L.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(g,cv2.COLOR_BGR2RGB)))
        if not k.pose_landmarks: continue
        u=np.array([[z.x,z.y,z.z,z.visibility] for z in k.pose_landmarks[0]]); w=np.array([[z.x,z.y,z.z] for z in k.pose_world_landmarks[0]])
        if sp: u=u[SP]; u[:,0]=1-u[:,0]; w=w[SP]*[-1,1,1]
        u=u*[s,s,s,1]+[x0-300,y0-300,0,0]; R.append((u,w))
    riga={'t':t,'p':None,'w':None}
    if R: riga.update(p=np.median([x[0] for x in R],0).tolist(),w=np.median([x[1] for x in R],0).tolist())
    out.append(riga); T.append((t,f,p,riga['p'],m,B))
json.dump(out,open(f'out/leggi2-{nome}.json','w')); np.savez_compressed(f'out/sagoma2-{nome}.npz',t=np.array([x[0] for x in T]),m=np.array([x[4] for x in T]),B=B0,f=np.array([x[1] for x in T]))
idx=range(len(T)); G=[]; X=np.concatenate([np.nonzero(x[4])[1] for x in T]); x0=int(max(0,X.min()-20)); x1=int(min(1050,X.max()+20)); K=430/(x1-x0)
for i in idx:
    t,f,p,k,m,B=T[i]; g=cv2.resize(p[60:560,x0:x1],None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC)
    if k:
        for A,Z in C: cv2.line(g,(int((k[A][0]-x0)*K),int((k[A][1]-60)*K)),(int((k[Z][0]-x0)*K),int((k[Z][1]-60)*K)),(0,255,255) if A%2 else (255,60,255),2,cv2.LINE_AA)
    cv2.putText(g,f'#{i} {t:.2f}',(8,24),0,.7,(0,0,0),2); G.append(g)
while len(G)%7: G.append(np.zeros_like(G[0]))
cv2.imwrite(f'out/leggi2-{nome}.jpg',np.vstack([np.hstack(G[i:i+7]) for i in range(0,len(G),7)]),[1,85])
