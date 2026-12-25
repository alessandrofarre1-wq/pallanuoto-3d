# pelle del gioco nella posa adattata: sopra al video, e la stessa posa vista di lato e di tre quarti; misura la sovrapposizione delle sagome sott'acqua
import json,sys,numpy as np,cv2
from lente import carica,contrasto
v,a,modulo=sys.argv[1:4]; import importlib; MM=importlib.import_module(modulo); nome=f'{v}-{a}'; MM.D=float(__import__('os').environ.get('CAMERA',MM.D)); quali=[int(x) for x in sys.argv[4].split(',')]; uscita=sys.argv[5]
D=json.load(open('out/scheletro.json')); BM=np.array(D['bindMatrix']).reshape(4,4).T; bind=np.array([np.array(q['bind']).reshape(4,4).T for q in D['bones']]); rip=bind[:,:3,3]*D['scala']
pos=(np.c_[np.array(D['pos']).reshape(-1,3),np.ones(len(D['pos'])//3)]@BM.T)[:,:3]*D['scala']; SI=np.array(D['si']).reshape(-1,4); SW=np.array(D['sw']).reshape(-1,4); SW=SW/SW.sum(1,keepdims=True); F=np.array(D['idx']).reshape(-1,3)
Z=np.load(f'out/posa-{nome}'+__import__('os').environ.get('SUF','')+'.npz'); S=np.load(f'out/sagoma2-{nome}.npz'); s0,k=float(Z['g'][0]*100),float(Z['g'][1]); dom=SI[np.arange(len(SI)),SW.argmax(1)]
def pelle(i): R,P=Z['R'][i],Z['P'][i]; return (( np.einsum('vbij,vbj->vbi',R[SI],pos[:,None]-rip[SI])+P[SI])*SW[...,None]).sum(1)
def pro(X,xr=0.): s0_=s0*MM.D/(MM.D-X[:,2]); s=s0*MM.D/(MM.D-X[:,2]); w=1/(1+np.exp(np.clip(X[:,1]/.015,-50,50))); s=s*(1+(k-1)*w); return np.c_[525+X[:,0]*s0_+(X[:,0]-xr)*(s-s0_),MM.OY-X[:,1]*s]
col=np.zeros((len(pos),3)); col[:]=(120,165,215); nm=[q['n'] for q in D['bones']]
for i,n in enumerate(nm):
    if n in('head',): col[dom==i]=(60,60,190)
    if n.endswith('_r') or n.startswith('right'): col[dom==i]=(200,140,215)
    if n.endswith('_l') or n.startswith('left'): col[dom==i]=(120,215,225)
def disegna(img,U,X,assi=(0,1,2),alfa=1.,sc=1.):
    N=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; z=X[F].mean(1)[:,2]; o=img.copy(); luce=np.array([.3,.6,.74]); L=.45+.55*np.clip(N@luce,0,1)
    for j in np.argsort(z):
        if N[j,2]<-.05: continue
        c=col[F[j]].mean(0)*L[j]; cv2.fillConvexPoly(o,(U[F[j]]*sc*16).astype(np.int32),c.tolist(),lineType=cv2.LINE_AA,shift=4)
    return cv2.addWeighted(o,alfa,img,1-alfa,0)
def sagoma(U,h=592,w=1050):
    m=np.zeros((h,w),np.uint8)
    for t in F: cv2.fillConvexPoly(m,(U[t]*16).astype(np.int32),1,shift=4)
    return m.astype(bool)
I0=[q['n'] for q in D['bones']].index('pelvis'); T=[]; iou=[]; DA=int(Z['da'])
for i in range(len(Z['t'])):
    m=S['m'][i+DA].copy(); g=sagoma(pro(pelle(i),Z['P'][i,I0,0])); m[:MM.Y0]=False; g[:MM.Y0]=False; iou.append((m&g).sum()/max(1,(m|g).sum()))
print('sovrapposizione delle sagome sott\'acqua: media %.0f%%, minima %.0f%% (#%d)'%(100*np.mean(iou),100*min(iou),DA+int(np.argmin(iou))))
for i in quali:
    i-=DA; t,f=S['t'][i+DA],S['f'][i+DA].astype(np.float32); f[240:]=np.clip((f[240:]-60)*1.35+45,0,255); f=f.astype(np.uint8); X=pelle(i); U=pro(X,Z['P'][i,I0,0]); cx=int(np.clip(X[:,0].mean()*s0+525-200,0,650)); e=2; img=cv2.resize(f[70:520,cx:cx+400],None,fx=e*.8,fy=e*.8,interpolation=cv2.INTER_CUBIC); q=.8*e
    a1=disegna(img,(U-[cx,70])*q,X,alfa=.72); 
    def vista(ang):
        c,s=np.cos(np.radians(ang)),np.sin(np.radians(ang)); Y=X-X.mean(0)*[1,0,1]; Y=np.c_[Y[:,0]*c+Y[:,2]*s,Y[:,1],-Y[:,0]*s+Y[:,2]*c]; bg=np.full((int(450*q),int(300*q),3),235,np.uint8); yl=int((MM.OY-70)*q); bg[yl:]=(226,205,180); return disegna(bg,np.c_[Y[:,0]*s0*q+150*q,(MM.OY-70-Y[:,1]*s0)*q],Y)
    r=np.hstack([a1,vista(-90),vista(-35),vista(180)]); cv2.putText(r,f'#{i+DA} {t:.2f}  {iou[i]*100:.0f}%',(8,26),0,.8,(0,0,255),2); T.append(r)
C=int(sys.argv[6]) if len(sys.argv)>6 else 1
while len(T)%C: T.append(np.zeros_like(T[0]))
cv2.imwrite(uscita,np.vstack([np.hstack(T[k:k+C]) for k in range(0,len(T),C)]),[1,86])
