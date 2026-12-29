# come prepara_salto.py per i video del portiere (29/12): fotogrammi ripresi a 24 al secondo da T0 a T1 (la registrazione li ha a distanze diverse), parte sott'acqua portata su
import cv2,numpy as np,sys,importlib
v,mod,nome=sys.argv[1:4]; M_=importlib.import_module(mod); CHIAVI,K,XR,YR,T0,T1=[getattr(M_,k) for k in ('CHIAVI','K','XR','YR','T0','T1')]; W_,H_=1050,592; sp=getattr(M_,'SPECCHIO',False)
c=cv2.VideoCapture(v+'.mp4'); tt=[];ff=[]
while True:
    t=c.get(cv2.CAP_PROP_POS_MSEC)/1000; r,f=c.read()
    if not r or t>T1+.1: break
    if t<T0-.1: continue
    if sp: f=f[:,::-1].copy()
    g=cv2.warpAffine(f,np.float32([[K,0,-XR*K],[0,K,-YR*K]]),(W_,H_),flags=cv2.INTER_AREA); a,b=[int((y-YR)*K) for y in M_.SALTO_Y]; g[a:a+H_-b]=g[b:].copy(); tt.append(t); ff.append(g)
tt=np.array(tt); T=T0+np.arange(int(round((T1-T0)*24))+1)/24; F=[ff[int(np.abs(tt-t).argmin())] for t in T]
ks=sorted(CHIAVI); nomi={n for k in ks for n in CHIAVI[k]}; m=[]
def pt(i,n):
    a=[k for k in ks if n in CHIAVI[k]]; return np.array([np.interp(i,a,[CHIAVI[k][n][-2:][j] for k in a]) for j in (0,1)])
larg=M_.LARGHE
for i,f in enumerate(F):
    z=np.zeros(f.shape[:2],np.uint8); q={n:pt(i,n) for n in nomi}
    for a,b,w in [('A'+l,'K'+l,larg['coscia']) for l in 'RL']+[('K'+l,'C'+l,larg['stinco']) for l in 'RL']+[('C'+l,'O'+l,larg['piede']) for l in 'RL']+[('SR','AR',larg['busto'])]+[('S'+l,'G'+l,larg['braccio']) for l in 'RL']+[('G'+l,'P'+l,larg['braccio']) for l in 'RL']+[('P'+l,'M'+l,larg['braccio']) for l in 'RL' if 'M'+l in q]:
        if a in q and b in q: cv2.line(z,tuple(int(x) for x in q[a]),tuple(int(x) for x in q[b]),1,int(w))
    # sott'acqua il corpo è scuro sull'azzurro acceso: poco blu
    b=cv2.GaussianBlur(f,(5,5),0).astype(int); m.append((z>0)&(b[...,0]<getattr(M_,'BLU',165)))
np.savez_compressed(f'out/sagoma2-{nome}.npz',t=T,m=np.array(m),B=F[0],f=np.array(F)); print(len(F),[int(x[M_.Y0:].sum()) for x in m][::4])
im=[]
for i in range(0,len(F),max(1,len(F)//11)):
    g=F[i].copy(); u=m[i].copy(); u[:M_.Y0]=False; g[u]=(g[u]*.55+np.array([0,0,255])*.45).astype(np.uint8)
    for a,b,co in (('AR','KR',(255,0,255)),('KR','CR',(255,0,255)),('CR','OR',(255,0,255)),('AL','KL',(0,255,255)),('KL','CL',(0,255,255)),('CL','OL',(0,255,255)),('SR','AR',(255,255,255)),('SR','GR',(255,120,0)),('GR','PR',(255,120,0)),('PR','MR',(255,120,0)),('SL','GL',(0,160,255)),('GL','PL',(0,160,255))):
        if a in nomi and b in nomi: cv2.line(g,tuple(int(x) for x in pt(i,a)),tuple(int(x) for x in pt(i,b)),co,2,cv2.LINE_AA)
    cv2.putText(g,f'{i} {T[i]:.2f}',(M_.RIT[0]+6 if hasattr(M_,'RIT') else 380,30),0,.9,(255,255,255),2); im.append(g[:,M_.RIT[0]:M_.RIT[1]] if hasattr(M_,'RIT') else g[:,330:800])
while len(im)%6: im.append(np.zeros_like(im[0]))
cv2.imwrite(f'out/sagoma-{nome}.jpg',np.vstack([np.hstack(im[i:i+6]) for i in range(0,len(im),6)]))
