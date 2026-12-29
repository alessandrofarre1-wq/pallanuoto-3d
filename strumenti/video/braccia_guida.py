# misure del braccio come nella guida delle giunture (src/grafica/giunture.js), sulle rotazioni delle clip
def vb(R,l): sp=1. if l=='r' else -1.; return lambda w:np.array([w[2]*sp,w[0],-w[1]])
def att(asse,da,a): return np.degrees(np.arctan2(np.cross(da,a)@asse,da@a))
def braccio_guida(Rf,l):      # gomito piegato, quanto gira l'avambraccio, quanto gira il braccio su se stesso, quanto è alto
    sp=1. if l=='r' else -1.; z=np.array([0,0,sp]); C=Rf[S('spine_03')]; v=vb(Rf,l); vp=lambda w:v(C.T@w)
    A,F,M=[Rf[S(o+l)] for o in('upperarm_','lowerarm_','hand_')]; a,f=A@z,F@z; g=np.degrees(np.arccos(np.clip(a@f,-1,1)))
    t=lambda x,y:uni(x-y*(x@y)); av=att(v(f),uni(np.cross(v(a),v(f))),t(v(M@np.array([1.,0,0])),v(f))) if g>1 else 0.
    pa,pf=vp(a),vp(f); r=np.cross([0,0,1.],pa); s=np.linalg.norm(r); su=np.array([0,1.,0]); alto=np.degrees(np.arccos(np.clip(pa[2],-1,1)))
    if s>1e-6: su=Ro.from_rotvec(r/s*np.arctan2(s,pa[2])).apply(su)
    return g,av,att(pa,su,t(pf,pa)) if g>1 else 0.,alto
