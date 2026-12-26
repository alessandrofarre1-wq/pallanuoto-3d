# (adatta7: come adatta6, in più I LIMITI DI UNA PERSONA. Ale, 26/12: «non far assumere al corpo e soprattutto alle giunture posizioni innaturali con angolazioni
# estreme». Un video visto da un lato solo lascia libera la profondità: senza limiti la lettura segue i punti aprendo l'anca a spaccata, piegando il collo a 100 gradi
# o portando il braccio dietro la schiena, e vista da un'altra parte la posa è impossibile. LIMITI: anca aperta di lato, schiena e collo in tutto, braccio dietro
# la schiena e attraverso il petto; PESO_TESTA: quanto la testa deve stare dritta (meno per un corpo sdraiato, che la porta inclinata).)
# Lo scheletro del giocatore del gioco (stesse ossa, stessa pelle) adattato al video: punti chiave + sagoma di ogni fotogramma + continuità.
import json,sys,importlib,numpy as np,jax,jax.numpy as jnp,cv2
jax.config.update('jax_enable_x64',False)
v,a,modulo=sys.argv[1],sys.argv[2],sys.argv[3]; nome=f'{v}-{a}'; giri=int(sys.argv[4]) if len(sys.argv)>4 else 2500
CH=importlib.import_module(modulo).CHIAVI; EX=getattr(importlib.import_module(modulo),'EXTRA',{}); Z=np.load(f'out/sagoma2-{nome}.npz'); T=Z['t']; M=Z['m']; DA,A_=min(CH),max(CH)+1; T=T[DA:A_]; M=M[DA:A_]; N=len(T); CH={i-DA:c for i,c in CH.items()}
D=json.load(open('out/scheletro.json')); BM=np.array(D['bindMatrix']).reshape(4,4).T; nomi=[b['n'] for b in D['bones']]; pad=[b['p'] for b in D['bones']]; I={n:i for i,n in enumerate(nomi)}
bind=np.array([np.array(b['bind']).reshape(4,4).T for b in D['bones']]); rip=bind[:,:3,3]*D['scala']; pos=(np.c_[np.array(D['pos']).reshape(-1,3),np.ones(len(D['pos'])//3)]@BM.T)[:,:3]*D['scala']; SI=np.array(D['si']).reshape(-1,4); SW=np.array(D['sw']).reshape(-1,4); SW/=SW.sum(1,keepdims=True)
ord_=[]; 
def visita(i):
    ord_.append(i); [visita(j) for j in range(len(nomi)) if pad[j]==i]
visita(I['pelvis'])
rng=np.random.default_rng(3); corpo=np.nonzero(~np.isin(np.array([nomi[i] for i in SI[np.arange(len(SI)),SW.argmax(1)]]),['__']))[0]; sel=rng.choice(corpo,900,replace=False); vp,vi,vw=jnp.array(pos[sel]),SI[sel],jnp.array(SW[sel])
# gradi di libertà: (osso, asse o None=3 assi, minimo, massimo in gradi, forza del ritorno a zero)
X,Y,Q=(1,0,0),(0,1,0),(0,0,1)
def rot(w):                                    # vettore-angolo → matrice
    th=jnp.sqrt((w*w).sum(-1)+1e-12); k=w/th[...,None]; K=jnp.zeros(w.shape[:-1]+(3,3)); 
    K=K.at[...,0,1].set(-k[...,2]).at[...,0,2].set(k[...,1]).at[...,1,0].set(k[...,2]).at[...,1,2].set(-k[...,0]).at[...,2,0].set(-k[...,1]).at[...,2,1].set(k[...,0])
    s,c=jnp.sin(th)[...,None,None],jnp.cos(th)[...,None,None]; return jnp.eye(3)+s*K+(1-c)*(K@K)
def sei(d):                                    # rappresentazione continua a 6 numeri
    x=d[...,:3]; x=x/jnp.linalg.norm(x,axis=-1,keepdims=True); y=d[...,3:]; y=y-(x*y).sum(-1,keepdims=True)*x; y=y/jnp.linalg.norm(y,axis=-1,keepdims=True); return jnp.stack([x,y,jnp.cross(x,y)],-1)
FL=[I[f'{l}Hand{d}{k}'] for l in('left','right') for d in('Index','Middle','Ring','Pinky') for k in(1,2,3)]
def cinematica(p):
    n=p['rad'].shape[0]; I3=jnp.broadcast_to(jnp.eye(3),(n,3,3)); loc={}
    loc[I['pelvis']]=sei(p['bac'])
    for b in ('spine_01','spine_02','spine_03'): loc[I[b]]=rot(p['sch']/3)
    loc[I['neck_01']]=rot(p['col']*.5); loc[I['head']]=rot(p['col']*.5)
    for l,sg in (('l',1.),('r',-1.)):
        loc[I['clavicle_'+l]]=rot(p['cla_'+l]*jnp.array([.3,1.,1.])); loc[I['upperarm_'+l]]=sei(p['bra_'+l]); e=p['gom_'+l]
        loc[I['lowerarm_'+l]]=rot(jnp.stack([0*e[:,0],-sg*jnp.abs(e[:,0]),0*e[:,0]],-1))@rot(jnp.stack([e[:,1]*sg,0*e[:,0],0*e[:,0]],-1)); m=p['man_'+l]; loc[I['hand_'+l]]=rot(jnp.stack([0*m[:,0],m[:,0],m[:,1]],-1))
        loc[I['thigh_'+l]]=sei(p['cos_'+l]); g=p['gin_'+l]; loc[I['calf_'+l]]=rot(jnp.stack([jnp.abs(g[:,0]),g[:,1]*0,0*g[:,0]],-1))@rot(jnp.stack([0*g[:,0],g[:,1],0*g[:,0]],-1)); f=p['pie_'+l]; loc[I['foot_'+l]]=rot(jnp.stack([f[:,0],0*f[:,0],f[:,1]],-1))
    R=[None]*len(nomi); P=[None]*len(nomi)
    for i in ord_:
        q=pad[i]
        if q<0: R[i]=loc[i]; P[i]=p['rad']
        else: R[i]=R[q]@loc[i] if i in loc else R[q]; P[i]=P[q]+jnp.einsum('nij,j->ni',R[q],jnp.array(rip[i]-rip[q]))
    return jnp.stack(R,1),jnp.stack(P,1)
MM=importlib.import_module(modulo); import os; MM.D=float(os.environ.get('CAMERA',MM.D)); SUF=os.environ.get('SUF',''); G0=dict(ox=MM.OX,oy=MM.OY,D=MM.D)
def proietta(X3,g):                            # metri (x a destra, y su, z verso la camera; y=0 pelo dell'acqua) → pixel
    s=g['s']*G0['D']/(G0['D']-X3[...,2]); w=jax.nn.sigmoid(-X3[...,1]/.015); s=s*(1+(g['k']-1)*w); s0=g['s']*G0['D']/(G0['D']-X3[...,2]); xr=g['xr'] if X3.ndim==2 else g['xr'][:,None]; return jnp.stack([G0['ox']+X3[...,0]*s0+(X3[...,0]-xr)*(s-s0),G0['oy']-X3[...,1]*s],-1)
nn=lambda s:I[s]; punta={'OR':('ball_r',(0,0,.075)),'OL':('ball_l',(0,0,.075)),'MR':('rightHandMiddle3',(-.022,0,0)),'ML':('leftHandMiddle3',(.022,0,0)),'T':('head',tuple(np.array([-.004,1.665,-.02])*D['scala']-rip[I['head']]))}
gi={'SR':'upperarm_r','SL':'upperarm_l','GR':'lowerarm_r','GL':'lowerarm_l','PR':'hand_r','PL':'hand_l','AR':'thigh_r','AL':'thigh_l','KR':'calf_r','KL':'calf_l','CR':'foot_r','CL':'foot_l'}
def marcatori(R,P):
    o={k:P[:,nn(b)] for k,b in gi.items()}
    for k,(b,off) in punta.items(): o[k]=P[:,nn(b)]+jnp.einsum('nij,j->ni',R[:,nn(b)],jnp.array(off))
    return o
KEY=list(gi)+list(punta); W=np.zeros((N,len(KEY))); XY=np.zeros((N,len(KEY),2)); peso={'T':.45,'SR':.7,'SL':.7,'AR':.45,'AL':.45,'KR':1.3,'KL':1.3,'CR':1.4,'CL':1.4,'OR':1.,'OL':1.,'GR':1.,'GL':1.,'PR':1.2,'PL':1.2,'MR':.9,'ML':.9}
for i,c in CH.items():
    for k,z in c.items():
        j=KEY.index(k); q=z[0]=='?'; XY[i,j]=z[-2:]; W[i,j]=peso[k]*(.25 if q else 1)
W,XY=jnp.array(W),jnp.array(XY)
# sagoma: solo la parte sott'acqua sicura (y>316)
Y0=MM.Y0; dist=[];cont=[]
for m in M:
    m=m.copy(); m[:Y0]=False; m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3))); d=cv2.distanceTransform(1-m,cv2.DIST_L2,5); dist.append(np.minimum(d,60)); ys,xs=np.nonzero(m[Y0+3:]); r=np.random.default_rng(1).choice(len(xs),260,replace=len(xs)<260); cont.append(np.c_[xs[r],ys[r]+Y0+3])
dist=jnp.array(np.array(dist),jnp.float32); cont=jnp.array(np.array(cont),jnp.float32)
def camp(d,xy):
    x=jnp.clip(xy[:,0],0,1048.); y=jnp.clip(xy[:,1],0,590.); x0=jnp.floor(x).astype(int); y0=jnp.floor(y).astype(int); fx=x-x0; fy=y-y0
    return (d[y0,x0]*(1-fx)+d[y0,x0+1]*fx)*(1-fy)+(d[y0+1,x0]*(1-fx)+d[y0+1,x0+1]*fx)*fy
ru=lambda x,s:s*s*(jnp.sqrt(1+(x/s)**2)-1)
def pelle(R,P,vp=vp,vi=vi,vw=vw):
    Rv=R[:,vi]; Pv=P[:,vi]; q=jnp.einsum('nvbij,vbj->nvbi',Rv,vp[:,None]-jnp.array(rip)[vi])+Pv; return (q*vw[None,:,:,None]).sum(2)
dt=float(np.median(np.diff(T)))
def costo(p,fase,con=True):
    R,P=cinematica(p); m=marcatori(R,P); g=p['g']; g=dict(s=g[0]*100,k=g[1],xr=p['rad'][:,0]); u=jnp.stack([proietta(m[k],g) for k in KEY],1); e=((u-XY)**2).sum(-1); L=(W*ru(jnp.sqrt(e+1e-6),12.)).sum()/W.sum()*1.0
    if con:
        V=proietta(pelle(R,P),g); fuori=jax.vmap(camp)(dist,V)*(V[...,1]>Y0+4); L+=fase*.35*jnp.mean(ru(fuori,12.))*3
        d2=((cont[:,:,None]-V[:,None])**2).sum(-1); vic=jnp.sqrt(-jax.nn.logsumexp(-d2/30.,axis=2)*30.+400.)-0; L+=fase*.12*jnp.mean(jnp.maximum(vic-21.,0.)**1.5)
    J=P[:,jnp.array([I[b] for b in ['pelvis','spine_03','head','upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r']])]
    acc=(J[2:]-2*J[1:-1]+J[:-2])/dt**2; L+=jnp.mean(ru(acc[...,:2],25.))*.0035+jnp.mean(ru(acc[...,2],10.))*.02
    aR=R[2:]-2*R[1:-1]+R[:-2]; L+=(aR**2).sum((-1,-2)).mean()*getattr(MM,'LISCIO',6.)
    r=lambda x,lo,hi:(jnp.maximum(lo-x,0)**2+jnp.maximum(x-hi,0)**2).mean()
    duro=lambda x:x*x+.15*x      # oltre il limite la spinta non si spegne vicino al bordo: il limite tiene anche contro i punti
    for l in 'lr':
        L+=60*(r(jnp.abs(p['gin_'+l][:,0]),.05,2.35)+r(jnp.abs(p['gom_'+l][:,0]),getattr(MM,'GOMITO_MIN',.05),2.4)+r(p['pie_'+l][:,0],-.6,.95)+r(p['pie_'+l][:,1],-.5,.5)+r(p['gin_'+l][:,1],-.35,.35)+r(p['gom_'+l][:,1],-1.5,1.5)+r(p['man_'+l][:,0]*(1 if l=='l' else -1),*MM.POLSO[l])+4*r(p['man_'+l][:,1],-.12,.12))+.6*((p['man_'+l]**2).mean()*(.1 if l=='r' else 1.)+(p['cla_'+l]**2).mean()*4+(p['gom_'+l][:,1]**2).mean()*.3+(p['pie_'+l]**2).mean()*.4+(p['gin_'+l][:,1]**2).mean())
        # coscia: rotazione e apertura entro i limiti dell'anca (ginocchio in avanti e in fuori), braccio: niente avvitamenti
        C=sei(p['cos_'+l]); sg=1. if l=='l' else -1.; giu=C[...,1]*-1; L+=30*(jnp.maximum(-giu[:,2]-.45,0)**2).mean()+30*(jnp.maximum(-sg*giu[:,0]-.25,0)**2).mean()+2.5*(jnp.maximum(-(C[:,:,2]*jnp.array([sg*.5,0.,1.])).sum(-1)+.1,0)**2).mean()
        # l'anca non si apre di lato oltre il limite (coseno della coscia verso l'esterno del bacino) e il ginocchio sale verso il petto solo passando davanti, mai di lato (niente spaccata)
        L+=LIM['anca']*(duro(jnp.maximum(sg*giu[:,0]-LIM['apre'],0)).mean()+duro(jnp.maximum(giu[:,1]-.6*jnp.maximum(giu[:,2],0),0)).mean()+duro(jnp.maximum(-giu[:,2]-LIM['indietro'],0)).mean())
        B=sei(p['bra_'+l]); L+=.5*(jnp.maximum(-B[:,1,1]+.0,0)**2).mean()
    L+=1.*(p['sch']**2).mean()*3+8*(jnp.maximum(jnp.abs(p['sch'])-.7,0)**2).mean()*3+.5*(p['col']**2).mean()*.6+10*(jnp.maximum(jnp.abs(p['col'])-1.0,0)**2).mean()
    L+=LIM['schiena'][1]*(jnp.maximum(jnp.sqrt((p['sch']**2).sum(-1)+1e-9)-LIM['schiena'][0],0)**2).mean()+LIM['collo'][1]*(jnp.maximum(jnp.sqrt((p['col']**2).sum(-1)+1e-9)-LIM['collo'][0],0)**2).mean()      # schiena e collo: quanto si piegano in tutto
    L+=getattr(MM,'PESO_K',8.)*(g['k']-getattr(MM,'K0',1.05))**2+getattr(MM,'PESO_S',200.)*(g['s']/MM.S0-1)**2+sum(w*((m[k][:,2]-z)**2).mean() for k,(z,w) in getattr(MM,'FONDO',{}).items())+sum((w*(m[k][:,2]-z)**2).mean() for k,(z,w) in FF.items())+.05*(p['rad'][:,2]**2).mean()
    # orientamenti: la destra del corpo resta orizzontale anche quando il corpo si piega in avanti
    def destra(b): r=R[:,I[b],:,0]*-1; r=r*jnp.array([1.,0.,1.]); return r/(jnp.linalg.norm(r,axis=-1,keepdims=True)+1e-6)
    if BU is None: L+=9*((destra('spine_03')-DX[1])**2).sum(-1).mean()+9*((destra('pelvis')-DX[2])**2).sum(-1).mean()
    else:       # sdraiato di fianco: verso della testa (asse del busto) e della spalla destra, dati dal modulo
        for b_,(a_,r_) in (('spine_03',BU[0]),('pelvis',BU[1])): L+=PB*((R[:,I[b_],:,1]-a_)**2).sum(-1).mean()+PBR*((-R[:,I[b_],:,0]-r_)**2).sum(-1).mean()
    L+=PT[0]*((R[:,I['head'],:,2]-VT)**2).sum(-1).mean()+PT[1]*((R[:,I['head'],:,1]-SUT)**2).sum(-1).mean()      # testa dritta: gira ma non si inclina di lato (Ale, 24/12)
    if BU is None: fw=jnp.cross(jnp.array([0.,1.,0.]),DX[1]); dn=P[:,I['neck_01']]-P[:,I['pelvis']]; L+=60*(fw[:,2]**2*((dn*fw).sum(-1)-AV)**2).mean()+25*(fw[:,0]**2*(dn*DX[1]).sum(-1)**2).mean()
    for l,q in (('l',PS),('r',PD)): L+=2.2*(q[1]*((R[:,I['hand_'+l],:,2]-q[0])**2).sum(-1)).mean()
    L+=3*(DD[1]*((-R[:,I['hand_r'],:,0]-DD[0])**2).sum(-1)).mean()
    PET=R[:,I['spine_03']]
    for l,sg in (('l',1.),('r',-1.)):      # spalla, nel verso del petto (sinistra, su, avanti): il braccio non va dietro la schiena (meno ancora se è alzato) e non attraversa il busto se non gli passa davanti
        d=P[:,I['lowerarm_'+l]]-P[:,I['upperarm_'+l]]; d=jnp.einsum('nji,nj->ni',PET,d/jnp.linalg.norm(d,axis=-1,keepdims=True))
        L+=LIM['spalla']*((jnp.maximum(-d[:,2]-(LIM['dietro']-.3*jnp.maximum(d[:,1],0)),0)**2).mean()+(jnp.maximum(-sg*d[:,0]-(.15+.6*jnp.maximum(d[:,2],0)),0)**2).mean())
    fb=jnp.cross(jnp.array([0.,1.,0.]),DX[2]) if BU is None else R[:,I['pelvis'],:,2]
    if CO[0]+CO[1]>0:      # arti compatti in profondità: fra radice e punta poca distanza verso la camera
        for l in 'lr': L+=CO[0]*((P[:,I['foot_'+l],2]-P[:,I['thigh_'+l],2])**2).mean()+CO[1]*((P[:,I['hand_'+l],2]-P[:,I['upperarm_'+l],2])**2).mean()
    for l in 'lr':       # nel verso in cui guarda il bacino: ginocchio davanti all'anca quando la coscia è di lato o alzata, piede dietro al ginocchio
        k=((P[:,I['calf_'+l]]-P[:,I['thigh_'+l]])*fb).sum(-1); c=((P[:,I['foot_'+l]]-P[:,I['calf_'+l]])*fb).sum(-1); L+=70*(FR*jnp.maximum(.10-k,0)**2).mean()+45*(FR*jnp.maximum(c-.02,0)**2).mean()+30*((1-FR)*jnp.maximum(c-.05,0)**2).mean()
    BA=R[:,I['pelvis']]
    for l,sg in (('l',1.),('r',-1.)):      # l'anca non gira oltre 45 gradi: a ginocchio piegato lo stinco sta dietro alla coscia, non di lato (Ale, 24/12)
        t=jnp.einsum('nji,nj->ni',BA,P[:,I['calf_'+l]]-P[:,I['thigh_'+l]]); s_=jnp.einsum('nji,nj->ni',BA,P[:,I['foot_'+l]]-P[:,I['calf_'+l]]); t=t/jnp.linalg.norm(t,axis=-1,keepdims=True); d0=jnp.array([0.,-1.,0.]); v_=jnp.cross(d0,t); c_=(t*d0).sum(-1,keepdims=True)
        gir=lambda b: b*c_+jnp.cross(v_,b)+v_*(v_*b).sum(-1,keepdims=True)/(1.05+c_)      # la coscia dal riposo alla sua direzione, senza avvitarsi
        die=gir(jnp.array([0.,0.,-1.])); lat=gir(jnp.array([1.,0.,0.])*sg)
        d_=(s_*die).sum(-1); l_=(s_*lat).sum(-1); L+=160*(jnp.maximum(jnp.abs(l_)-1.0*jnp.maximum(d_,0)-.02,0)**2).mean()+160*(jnp.maximum(-d_-.02,0)**2).mean()
    if PRIMA is not None:      # LARGHEZZA DELLE GAMBE: di fianco non si vede; si prende dallo stesso gesto visto davanti e di tre quarti (3,0-6,3 s, giocatore uomo)
        G_=jnp.concatenate([jnp.einsum('nji,nj->ni',BA,P[:,I[b+l]]-P[:,I[a_+l]])/jnp.linalg.norm(rip_n[I[b+l]]-rip_n[I[a_+l]]) for l in 'rl' for a_,b in (('thigh_','calf_'),('calf_','foot_'))],1)
        for o_ in (0,6): d2=((G_[:,None,o_:o_+6]-PRIMA[None,:,o_:o_+6])**2).sum(-1); L+=PESO_P*jnp.mean(ru(jnp.sqrt(-jax.nn.logsumexp(-d2/.08,axis=1)*.08+.35),.6))
        L+=60*(jnp.maximum(-G_[:,3]-.12,0)**2).mean()+60*(jnp.maximum(G_[:,9]-.72,0)**2).mean()      # dalla parte della palla lo stinco rientra sotto il corpo, dall'altra esce poco
        L+=40*(jnp.maximum(-G_[:,3]+jnp.maximum(G_[:,9],0)-.62,0)**2).mean()                          # mai tutte e due in fuori insieme
        L+=60*(jnp.maximum(.06-G_[:,6],0)**2).mean()+60*(jnp.maximum(.06+G_[:,0],0)**2).mean()      # le cosce non si incrociano
        gin_=G_[:,6]-G_[:,0]; L+=80*(jnp.maximum(gin_-LARGO[0],0)**2).mean()+80*(jnp.maximum(gin_+G_[:,9]-G_[:,3]-LARGO[1],0)**2).mean()      # ginocchia e piedi mai più larghi che in quel pezzo
        L+=6*(jnp.maximum(((R[1:]-R[:-1])**2).sum((-1,-2))-.7,0)**2).sum(-1).mean()      # nessun osso gira più di 34 gradi fra due fotogrammi (24 al secondo)
    for l,q in (('l',PG[0]),('r',PG[1])):      # piega minima del ginocchio letta a occhio (gradi), dove la prospettiva non la mostra
        L+=40*(jnp.maximum(q-jnp.abs(p['gin_'+l][:,0]),0)**2).mean(); k=((P[:,I['calf_'+l]]-P[:,I['thigh_'+l]])*fb).sum(-1); c=((P[:,I['foot_'+l]]-P[:,I['calf_'+l]])*fb).sum(-1); L+=80*((q>.3)*(jnp.maximum(getattr(MM,'GIN_AV',.12)-k,0)**2+jnp.maximum(c+.05,0)**2)).mean()
    return L
LIM=dict(anca=60.,apre=.72,indietro=.4,schiena=(.55,40.),collo=(.87,40.),spalla=40.,dietro=.45); LIM.update(getattr(MM,'LIMITI',{})); PT=getattr(MM,'PESO_TESTA',(20.,60.))
LARGO=getattr(MM,'LARGO',(9.,9.)); PESO_P=getattr(MM,'PESO_PRIMA',6.); rip_n=np.array(rip)
def prima():
    if not hasattr(MM,'PRIMA'): return None
    o=[]
    for n in MM.PRIMA:
        z=np.load(f'out/posa-{n}.npz',allow_pickle=True); N_=list(z['nomi']); J_=[N_.index(b) for b in nomi]; P_=z['P'][:,J_]; B_=z['R'][:,N_.index('pelvis')]
        o.append(np.concatenate([np.einsum('nji,nj->ni',B_,P_[:,I[b+l]]-P_[:,I[a+l]])/np.linalg.norm(rip_n[I[b+l]]-rip_n[I[a+l]]) for l in 'rl' for a,b in (('thigh_','calf_'),('calf_','foot_'))],1))
    return jnp.array(np.concatenate(o),jnp.float32)
PRIMA=prima()
def busto():      # BUSTO = {fotogramma: ((verso della testa),(verso della spalla destra))} per petto e bacino
    if not hasattr(MM,'BUSTO'): return None
    o=[]
    for d in MM.BUSTO:
        f=sorted(d); A=np.stack([np.interp(np.arange(N)+DA,f,[d[i][0][c] for i in f]) for c in range(3)],1); A/=np.linalg.norm(A,axis=1,keepdims=True); Q_=np.stack([np.interp(np.arange(N)+DA,f,[d[i][1][c] for i in f]) for c in range(3)],1); Q_-=(Q_*A).sum(1,keepdims=True)*A; Q_/=np.linalg.norm(Q_,axis=1,keepdims=True); o.append((jnp.array(A,jnp.float32),jnp.array(Q_,jnp.float32)))
    return o
BU=busto(); PB=getattr(MM,'PESO_BUSTO',4.); PBR=getattr(MM,'PESO_ROLLIO',PB); CO=getattr(MM,'COMPATTO',(0.,0.))
def lin(d,j=None): f=sorted(d); return np.interp(np.arange(N),f,[d[i] if j is None else d[i][j] for i in f])
MO=importlib.import_module(modulo); [setattr(MO,n_,{i-DA:c for i,c in getattr(MO,n_).items()}) for n_ in ('GIRO','ALZA_TESTA','AVANTI','PALMO_S','PALMO_D','PIEGA_S','PIEGA_D') if hasattr(MO,n_)]; rd=np.radians; DX=[jnp.array(np.c_[-np.cos(rd(lin(MO.GIRO,j))),0*T,np.sin(rd(lin(MO.GIRO,j)))],jnp.float32) for j in range(3)]
vt,at=rd(lin(MO.GIRO,0)),rd(lin(MO.ALZA_TESTA)); VT=jnp.array(np.c_[np.sin(vt)*np.cos(at),np.sin(at),np.cos(vt)*np.cos(at)],jnp.float32); SUT=jnp.array([0.,1.,0.])-VT[:,1:2]*VT; SUT=SUT/jnp.linalg.norm(SUT,axis=1,keepdims=True); AV=jnp.array(lin(MO.AVANTI),jnp.float32)
def palmi(d): f=sorted(d); v=np.stack([np.interp(np.arange(N),f,[d[i][0][c] for i in f]) for c in range(3)],1); v/=np.linalg.norm(v,axis=1,keepdims=True); return jnp.array(v,jnp.float32),jnp.array(np.interp(np.arange(N),f,[d[i][1] for i in f]),jnp.float32)
PG=[jnp.array(rd(lin(getattr(MO,n,{0:0}))),jnp.float32) for n in ('PIEGA_S','PIEGA_D')]
PS,PD=palmi(MO.PALMO_S),palmi(MO.PALMO_D); DD=palmi({i-DA:c for i,c in MO.DITA_D.items()}); FF={k:tuple(jnp.array(np.interp(np.arange(N),[i-DA for i in sorted(d)],[d[i][j] for i in sorted(d)]),jnp.float32) for j in (0,1)) for k,d in getattr(MO,'FONDO_F',{}).items()}; FR=jnp.array(np.clip((getattr(MO,'STACCO',23)-DA-np.arange(N))/3+.5,0,1),jnp.float32)
idn=np.tile(np.array([1,0,0,0,1,0.]),(N,1)); fr=[i for i in sorted(CH) if 'AR' in CH[i] and 'AL' in CH[i]]; hip=np.array([[(CH[i]['AR'][-2]+CH[i]['AL'][-2])/2,(CH[i]['AR'][-1]+CH[i]['AL'][-1])/2] for i in fr],float); S0=float(sys.argv[5]) if len(sys.argv)>5 else MM.S0
rad=np.c_[(np.interp(np.arange(N),fr,hip[:,0])-525)/S0,(MM.OY-np.interp(np.arange(N),fr,hip[:,1]))/S0+.05,np.zeros(N)]
def giu(sg,ang): a=np.radians(ang)*sg; return np.tile(np.array([np.cos(a),np.sin(a),0,-np.sin(a),np.cos(a),0]),(N,1))
p=dict(g=np.array([S0/100,1.08]),rad=rad,bac=idn,sch=np.zeros((N,3)),col=np.zeros((N,3)))
for l,sg in(('l',1),('r',-1)): p.update({'cla_'+l:np.zeros((N,3)),'bra_'+l:giu(sg,-50),'gom_'+l:np.full((N,2),.6)*[1,0],'man_'+l:np.zeros((N,2)),'cos_'+l:giu(sg,40),'gin_'+l:np.full((N,2),.9)*[1,0],'pie_'+l:np.full((N,2),.3)*[1,0]})
# partenza ragionevole: bacino girato come nel video, cosce in avanti e in fuori, tibie dietro al ginocchio
def Rx(a): c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def Rz(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def Ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
gb=np.radians(np.interp(np.arange(N),sorted(MO.GIRO),[MO.GIRO[i][2] for i in sorted(MO.GIRO)])); p['bac']=np.array([Ry(g)[:,:2].T.ravel() for g in gb])
if BU is not None: p['bac']=np.c_[-np.array(BU[1][1]),np.array(BU[1][0])]
for l,sg in (('l',1),('r',-1)): p['cos_'+l]=np.tile((Rz(sg*np.radians(50))@Rx(np.radians(-45)))[:,:2].T.ravel(),(N,1))
p={k:jnp.array(x,jnp.float32) for k,x in p.items()}
if len(sys.argv)>6: p={k:jnp.array(x) for k,x in np.load(sys.argv[6]).items() if k in p}
m={k:jnp.zeros_like(x) for k,x in p.items()}; q={k:jnp.zeros_like(x) for k,x in p.items()}
lr0={'g':.004,'rad':.012}
from functools import partial
@partial(jax.jit,static_argnums=6)
def passo(p,m,q,t,fase,f,con):
    L,gr=jax.value_and_grad(costo)(p,fase,con); m={k:.9*m[k]+.1*gr[k] for k in p}; q={k:.995*q[k]+.005*gr[k]**2 for k in p}
    return {k:p[k]-f*lr0.get(k,.03)*(m[k]/(1-.9**t))/(jnp.sqrt(q[k]/(1-.995**t))+1e-7) for k in p},m,q,L
for t in range(1,giri+1):
    u=t/giri; fase=0. if u<.35 else min(1.,(u-.35)/.2); f=1. if u<.6 else .5*(1+np.cos(np.pi*(u-.6)/.4))*.98+.02
    p,m,q,L=passo(p,m,q,t,fase,f,fase>0)
    if t%(giri//6)==0: print(t,round(float(L),2),'scala',np.round(np.array(p['g']),3),flush=True)
R,P=cinematica(p); mk=marcatori(R,P); g=dict(s=p['g'][0]*100,k=p['g'][1],xr=p['rad'][:,0]); U=np.array(jnp.stack([proietta(mk[k],g) for k in KEY],1)); e=np.sqrt(((U-np.array(XY))**2).sum(-1)); w=np.array(W); cm=100/float(g['s'])
print('scarto dai punti letti (cm):',' '.join(f"{k} {np.mean(e[:,j][w[:,j]>.3])*cm:.1f}" for j,k in enumerate(KEY)),'| medio',round(float(e[w>.3].mean()*cm),1))
np.savez(f'out/adatta-{nome}{SUF}.npz',**{k:np.array(x) for k,x in p.items()}); np.savez(f'out/posa-{nome}{SUF}.npz',R=np.array(R),P=np.array(P),U=U,t=T,g=np.array(p['g']),nomi=np.array(nomi),da=DA)
