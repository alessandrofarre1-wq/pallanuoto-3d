# Dalle pose adattate al video ai dati del gioco: per ogni osso la rotazione dal riposo nel sistema del giocatore (x avanti, y su, z destra)
import numpy as np,json,base64,sys
OSSA=['pelvis','spine_01','spine_02','spine_03','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','neck_01','head','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r']
C=np.array([[0,0,1.],[0,1,0],[-1,0,0]])
def quat(M):
    from scipy.spatial.transform import Rotation as Ro; q=Ro.from_matrix(M).as_quat(); return q
def leggi(f):
    z=np.load(f,allow_pickle=True); n=list(z['nomi']); ix=[n.index(o) for o in OSSA]; R=np.einsum('ij,fbjk,lk->fbil',C,z['R'][:,ix].astype(float),C); P=np.einsum('ij,fbj->fbi',C,z['P'][:,ix].astype(float)); return R,P,z['t']
def orma(R,P): # spalle (punto medio) e bacino: avanti, su, destra
    s=(P[:,OSSA.index('upperarm_l')]+P[:,OSSA.index('upperarm_r')])/2; return np.concatenate([s,P[:,0]],1)
from scipy.spatial.transform import Rotation as Ro
def polsi(R):        # il polso non si spezza: oltre 18 gradi la piega della mano rispetto all'avambraccio viene compressa, al massimo 28
    R=R.copy()
    for l,sg in (('l',-1.),('r',1.)):      # sistema del giocatore: braccio sinistro verso -z, destro verso +z
        f,h=OSSA.index('lowerarm_'+l),OSSA.index('hand_'+l)
        for i in range(len(R)):
            a,b=R[i,f][:,2]*sg,R[i,h][:,2]*sg; ang=np.degrees(np.arccos(np.clip(a@b,-1,1)))
            if ang>18:
                n=18+10*(1-np.exp(-(ang-18)/14)); ax=np.cross(b,a); ax/=np.linalg.norm(ax); R[i,h]=Ro.from_rotvec(ax*np.radians(ang-n)).as_matrix()@R[i,h]
    return R
def morbido(R,w):    # toglie il tremolio della lettura fra un fotogramma e il vicino
    O=R.copy()
    for b in range(R.shape[1]):
        for i in range(1,len(R)-1): d=(Ro.from_matrix(R[i-1,b]@R[i,b].T).as_rotvec()+Ro.from_matrix(R[i+1,b]@R[i,b].T).as_rotvec())*w; O[i,b]=Ro.from_rotvec(d).as_matrix()@R[i,b]
    print('morbido: scarto medio gradi',round(float(np.degrees(np.mean([np.linalg.norm(Ro.from_matrix(O[:,b]@R[:,b].transpose(0,2,1)).as_rotvec(),axis=1) for b in range(R.shape[1])]))),1)); return O
def chiudi(R,X,p):   # fotogrammi 0..p dove p deve coincidere con 0: la differenza si distribuisce lungo il giro
    R,X=R[:p+1].copy(),X[:p+1].copy()
    for b in range(R.shape[1]):
        d=Ro.from_matrix(R[0,b]@R[p,b].T).as_rotvec()
        for k in range(p+1): R[k,b]=Ro.from_rotvec(d*k/p).as_matrix()@R[k,b]
    e=X[0]-X[p]; X+=np.arange(p+1)[:,None]/p*e; return R[:p],X[:p]
Ra,Pa,_=leggi('out/posa-v3-27.4.npz'); Rb,Pb,_=leggi('out/posa-v2-11.7.npz'); Rc,Pc,_=leggi('out/posa-v3-11.6.npz'); Xa,Xb,Xc=orma(Ra,Pa),orma(Rb,Pb),orma(Rc,Pc); Ra,Rb,Rc=morbido(polsi(Ra),.14),morbido(polsi(Rb),.22),morbido(polsi(Rc),.2)
att=chiudi(Ra[1:14],Xa[1:14],12); passi=chiudi(Rb[1:11],Xb[1:11],9)
clips=[]; Q=[]; off=0
for nome,(R,X) in (('attesa',att),('scivolata',(Rb[14:34],Xb[14:34])),('tuffo',(Ra[16:47],Xa[16:47])),('alta',(Rc[5:34],Xc[5:34]))):
    q=np.stack([[quat(R[f,b]) for b in range(R.shape[1])] for f in range(len(R))])
    for f in range(1,len(q)):
        s=np.sign((q[f]*q[f-1]).sum(-1)); s[s==0]=1; q[f]*=s[:,None]
    Q.append(q); clips.append(dict(nome=nome,frames=len(q),offset=off,orma=[int(round(v*1000)) for v in X.ravel()])); off+=len(q)
Q=np.concatenate(Q); b=base64.b64encode(np.round(Q*32767).astype('<i2').tobytes()).decode()
print(Q.shape,len(b)//1024,'KB',[ (c['nome'],c['frames']) for c in clips])
open(sys.argv[1],'w').write("// Portiere copiato dai video di Ale (24/12/2026): giunture lette fotogramma per fotogramma e adattate alle ossa del gioco\n// (strumenti/video/). Per ogni osso la rotazione dal riposo nel sistema del giocatore (x avanti, y su, z a destra), quaternioni int16.\n// orma: per fotogramma, millimetri dal pelo dell'acqua: punto tra le spalle e bacino (avanti, su, destra).\nexport default "+json.dumps(dict(fps=24,ossa=OSSA,clips=clips,packed=b),separators=(',',':'))+";\n")
