# come prepara_c.py, per la ripresa a pelo d'acqua: la parte sott'acqua sale fino al pelo dell'acqua dei giocatori (SALTO_Y del modulo)
import cv2,numpy as np,sys,importlib
v,mod,nome=sys.argv[1:4]; sp=len(sys.argv)>4; M_=importlib.import_module(mod); CHIAVI,F0,K,XR,YR,Y0=[getattr(M_,k) for k in ('CHIAVI','F0','K','XR','YR','Y0')]
c=cv2.VideoCapture(v+'.mp4'); T=[];F=[]; A=max(CHIAVI)+F0; n=0
while n<=A:
    t=c.get(cv2.CAP_PROP_POS_MSEC)/1000; r,f=c.read()
    if n>=F0:
        if sp: f=f[:,::-1].copy()
        g=cv2.warpAffine(f,np.float32([[K,0,-XR*K],[0,K,-YR*K]]),(1050,592),flags=cv2.INTER_CUBIC); a_,b_=[int((y-YR)*K) for y in M_.SALTO_Y]; g[a_:a_+592-b_]=g[b_:].copy(); T.append(t); F.append(g)
    n+=1
ks=sorted(CHIAVI); m=[]; nomi={n for k in ks for n in CHIAVI[k]}
def pt(i,n):
    a=[k for k in ks if n in CHIAVI[k]]; return np.array([np.interp(i,a,[CHIAVI[k][n][-2:][j] for k in a]) for j in (0,1)])
larg=getattr(M_,'LARGHE',dict(coscia=62,stinco=46,piede=34,busto=100,braccio=36))
for i,f in enumerate(F):
    z=np.zeros(f.shape[:2],np.uint8); q={n:pt(i,n) for n in nomi}
    for a,b,w in [('A'+l,'K'+l,larg['coscia']) for l in 'RL']+[('K'+l,'C'+l,larg['stinco']) for l in 'RL']+[('C'+l,'O'+l,larg['piede']) for l in 'RL']+[('SR','AR',larg['busto']),('SL','AL',larg['busto'])]+[('S'+l,'G'+l,larg['braccio']) for l in 'RL']+[('G'+l,'P'+l,larg['braccio']) for l in 'RL']:
        if a in q and b in q: cv2.line(z,tuple(int(v) for v in q[a]),tuple(int(v) for v in q[b]),1,int(w))
    b=cv2.GaussianBlur(f,(5,5),0).astype(int); m.append((z>0)&(b[...,0]-b[...,1]<getattr(M_,'TAGLIO',70)))
np.savez_compressed(f'out/sagoma2-{nome}.npz',t=np.array(T),m=np.array(m),B=F[0],f=np.array(F)); print(len(F),[int(x.sum()) for x in m][::4],T[0],T[-1])
im=[]
for i in range(0,len(F),max(1,len(F)//12)):
    g=F[i].copy(); g[m[i]]=(g[m[i]]*.55+np.array([0,0,255])*.45).astype(np.uint8)
    for a,b,co in (('AR','KR',(255,0,255)),('KR','CR',(255,0,255)),('CR','OR',(255,0,255)),('AL','KL',(0,255,255)),('KL','CL',(0,255,255)),('CL','OL',(0,255,255)),('SR','AR',(255,255,255)),('SL','AL',(255,255,255)),('SR','GR',(255,120,0)),('GR','PR',(255,120,0)),('SL','GL',(0,160,255)),('GL','PL',(0,160,255))):
        if a in nomi and b in nomi: cv2.line(g,tuple(int(v) for v in pt(i,a)),tuple(int(v) for v in pt(i,b)),co,2,cv2.LINE_AA)
    cv2.putText(g,f'f{F0+i}',(20,40),0,1.1,(255,255,255),2); im.append(cv2.resize(g,None,fx=.6,fy=.6))
while len(im)%4: im.append(np.zeros_like(im[0]))
cv2.imwrite(f'out/sagoma-{nome}.jpg',np.vstack([np.hstack(im[i:i+4]) for i in range(0,len(im),4)]))
