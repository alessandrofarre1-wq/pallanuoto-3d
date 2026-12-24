# larghezza e salti delle gambe: python gambe-lato.py <posa.npz> [da a]
import sys,numpy as np
z=np.load(sys.argv[1],allow_pickle=True); P=z['P'];R=z['R'];N=list(z['nomi']);I={k:i for i,k in enumerate(N)}; da=int(z['da']); a,b=(int(sys.argv[2]),int(sys.argv[3])) if len(sys.argv)>3 else (da,da+len(P)-1)
pr=None
for f in range(len(P)):
    B=R[f,I['pelvis']]; r=[]; ve={}
    for l,sg in (('r',-1),('l',1)):
        t=B.T@(P[f,I['calf_'+l]]-P[f,I['thigh_'+l]]);c=B.T@(P[f,I['foot_'+l]]-P[f,I['calf_'+l]]);t/=np.linalg.norm(t);c/=np.linalg.norm(c); ve[l+'c']=t;ve[l+'s']=c
        r.append(f"{l}: coscia f{t[0]*sg:+.2f} g{-t[1]:+.2f} a{t[2]:+.2f} stinco f{c[0]*sg:+.2f} g{-c[1]:+.2f} d{-c[2]:+.2f}")
    s=' '.join(f"{k}{np.degrees(np.arccos(np.clip(ve[k]@pr[k],-1,1))):3.0f}" for k in ve) if pr else ''; pr=ve
    if a<=f+da<=b: print(f+da,'  '.join(r),'| salto',s)
