# larghezza di ginocchia e piedi (in lunghezze di osso, + = in fuori) per ogni lettura: python larghezza.py <posa.npz>...
import sys,numpy as np
for f in sys.argv[1:]:
    z=np.load(f,allow_pickle=True); P=z['P'];R=z['R'];N=list(z['nomi']);I={k:i for i,k in enumerate(N)}; g=[];p=[]
    for i in range(len(P)):
        B=R[i,I['pelvis']]; a={}
        for l,sg in (('r',-1),('l',1)):
            t=B.T@(P[i,I['calf_'+l]]-P[i,I['thigh_'+l]]);c=B.T@(P[i,I['foot_'+l]]-P[i,I['calf_'+l]]); a[l]=(t[0]*sg/np.linalg.norm(t),c[0]*sg/np.linalg.norm(c))
        g.append(a['r'][0]+a['l'][0]); p.append(g[-1]+a['r'][1]+a['l'][1])
    g,p=np.array(g),np.array(p); print(f,'ginocchia med %.2f 90%% %.2f max %.2f | piedi med %.2f 90%% %.2f max %.2f'%(np.median(g),np.quantile(g,.9),g.max(),np.median(p),np.quantile(p,.9),p.max()))
    if 'v1-9.3' in f: da=int(z['da']); print('  piedi oltre 1.3:',' '.join(f'{da+i}:{x:.1f}' for i,x in enumerate(p) if x>1.3))
