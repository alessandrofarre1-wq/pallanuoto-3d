# Il duello al centro (v1.98), dai video del 25/12: dalle pose adattate ai dati del gioco (stesso formato di palla-video.js). seduto: il centroboa visto di fronte.
# fianco e cambio: il marcatore; qui l'asse avanti (x) non è lo sguardo ma il verso in cui punta la testa, cioè verso il centroboa.
import numpy as np,json,base64,sys
src=open('esporta-palla.py').read().split("Ra,Pa,da=")[0]; exec(src)
import chiavi_c4a as K4
S,T=lambda n:OSSA.index(n),lambda f,g:leggi2(f'out/posa-{f}.npz',g)
def liscia(R,quali,volte,giro=False):      # la lettura a mano fa scattare le ossa (soprattutto attorno al loro asse): più passate leggere sulle ossa indicate
    R=R.copy(); n=len(R); B=[i for i,o in enumerate(OSSA) if o.startswith(quali)]
    for _ in range(volte):
        O=R.copy()
        for f in range(n) if giro else range(1,n-1):
            for b in B: d=(Ro.from_matrix(R[(f-1)%n,b]@R[f,b].T).as_rotvec()+Ro.from_matrix(R[(f+1)%n,b]@R[f,b].T).as_rotvec())*.25; O[f,b]=Ro.from_rotvec(d).as_matrix()@R[f,b]
        R=O
    return R
def ginocchia(R,libero=95,resta=.35):      # la lettura può chiudere troppo il ginocchio: oltre «libero» gradi ne resta una parte, tibia e piede insieme
    R=R.copy()
    for l in 'lr':
        c,t,p=S('thigh_'+l),S('calf_'+l),S('foot_'+l)
        for f in range(len(R)):
            a,b=GIU_C@R[f,c].T,GIU_C@R[f,t].T; ang=np.degrees(np.arccos(np.clip(a@b,-1,1)))
            if ang>libero: x=np.cross(b,a); G=Ro.from_rotvec(x/np.linalg.norm(x)*np.radians((ang-libero)*(1-resta))).as_matrix(); R[f,t]=G@R[f,t]; R[f,p]=G@R[f,p]
    return R
GIU_C=np.array([0,-1.,0])
def braccia_avanti(R,P,rip):      # visto di fronte, un braccio avanti e uno dietro hanno la stessa sagoma: la lettura li metteva dietro la schiena. Stessa sagoma, ma davanti al petto
    R=R.copy(); u=lambda v:v/np.linalg.norm(v); I=np.array([1,1,-1.])
    for f in range(len(R)):
        a=u(np.cross(R[f,S('spine_03')]@[0,1.,0],R[f,S('spine_03')]@[0,0,1.]))
        A=np.eye(3)
        for o in ('upperarm_l','lowerarm_l'):
            R[f,S(o)]=A@R[f,S(o)]; d=u(R[f,S(o)]@rip[o]); x=d@a; n=u(d-x*a+(.12+.4*abs(x))*a); w=np.cross(d,n); m=np.linalg.norm(w); G=Ro.from_rotvec(w/m*np.arcsin(min(1,m))).as_matrix() if m>1e-6 else np.eye(3); R[f,S(o)]=G@R[f,S(o)]; A=G@A
        R[f,S('hand_l')]=A@R[f,S('hand_l')]
    # il braccio dalla parte del marcatore nel video è coperto: è quello di qua, allo specchio e mezzo giro dopo
    n=len(R); L=R.copy()
    for o in ('clavicle','upperarm','lowerarm','hand'): R[:,S(o+'_r')]=np.einsum('i,fij,j->fij',I,L[(np.arange(n)+n//2)%n,S(o+'_l')],I)
    return R
def riposo(R,P): return {o+l:(lambda v:v/np.linalg.norm(v))(np.einsum('fji,fj->fi',R[:,S(o+l)],P[:,S(q+l)]-P[:,S(o+l)]).mean(0)) for l in 'lr' for o,q in (('upperarm_','lowerarm_'),('lowerarm_','hand_'))}
BRACCIA=('clavicle','upperarm','lowerarm','hand'); GAMBE=('thigh','calf','foot')
Ra,Pa,_=T('c2a-7.11',0); RIP=riposo(Ra,Pa); print('riposo',RIP); Ra=morbido(Ra,.16); SEDUTO=chiudi(Ra[12:],orma(Ra,Pa)[12:],43); SEDUTO=(liscia(braccia_avanti(liscia(liscia(SEDUTO[0],BRACCIA,14,True),GAMBE,4,True),None,RIP),BRACCIA,4,True),SEDUTO[1])
# marcatore: una spinta di gambe in 15 fotogrammi (8-23); il braccio alto è quello dei fotogrammi in cui lo tiene su (6-14), con il suo piccolo dondolio
Rb,Pb,_=T('c2b-17.33',-90); Rb=morbido(Rb,.16); Xb=orma(Rb,Pb); F,X=chiudi(Rb[8:],Xb[8:],15); B=[S(o+'_r') for o in ('clavicle','upperarm','lowerarm','hand')]
def fra(R,u): i=int(u); return np.stack([Ro.from_rotvec(Ro.from_matrix(R[i+1,b]@R[i,b].T).as_rotvec()*(u-i)).as_matrix()@R[i,b] for b in range(R.shape[1])])
for f in range(15): F[f,B]=fra(Rb,10+3.5*np.sin(2*np.pi*f/15))[B]
F=liscia(F,GAMBE,2,True)
# cambio di lato: si toglie il giro su sé stesso (lo decide il gioco, secondo dove sta il centroboa)
z=np.load('out/posa-c4a-16.29.npz',allow_pickle=True); N=len(z['R']); O=[T('c4a-16.29',-90-K4._I(f+K4.F0)[0]) for f in range(N)]
Rc=np.stack([O[f][0][f] for f in range(N)]); Pc=np.stack([O[f][1][f] for f in range(N)]); Rc=liscia(liscia(morbido(Rc,.16),BRACCIA,4),GAMBE,3); CAMBIO=(Rc,orma(Rc,Pc))
# cambio di lato con le anche (v1.99): come sopra, il giro attorno alla testa lo fa il gioco; qui resta quanto ne è già passato, fotogramma per fotogramma (giro: millesimi)
import chiavi_c2c as K2
z=np.load('out/posa-c2c-4.24.npz',allow_pickle=True); N=len(z['R']); O=[T('c2c-4.24',-90-K2._I(f+K2.F0)[0]) for f in range(N)]
Rn=np.stack([O[f][0][f] for f in range(N)]); Pn=np.stack([O[f][1][f] for f in range(N)]); Rn=liscia(liscia(morbido(Rn,.16),BRACCIA,4),GAMBE,3); ANCHE=(Rn,orma(Rn,Pn))
GIRO=np.array([180-K2._I(f+K2.F0)[0] for f in range(N)])/180
for _ in range(3): GIRO[1:-1]=(GIRO[:-2]+2*GIRO[1:-1]+GIRO[2:])/4
clips=[];Q=[];off=0
for nome,(R,X_) in (('seduto',SEDUTO),('fianco',(F,X)),('cambio',CAMBIO),('anche',ANCHE)):
    R,X_=fluido(R,X_,nome in ('seduto','fianco'))
    R=ginocchia(polsi(R)); q=np.stack([[quat(R[f,b]) for b in range(R.shape[1])] for f in range(len(R))])
    for f in range(1,len(q)): s=np.sign((q[f]*q[f-1]).sum(-1)); s[s==0]=1; q[f]*=s[:,None]
    Q.append(q); clips.append(dict(nome=nome,frames=len(q),offset=off,orma=[int(round(v*1000)) for v in X_.ravel()])); off+=len(q)
    if nome=='anche': clips[-1]['giro']=[int(round(v*1000)) for v in GIRO]
    p=S('spine_03'); print(nome,len(q),'petto',np.degrees(np.arctan2(R[:,p][:,2,0],R[:,p][:,0,0])).mean().round(),'spalle su',X_[::6,1].round(2),'bacino su',X_[::6,4].round(2),'scatto max gradi',np.degrees(max(np.linalg.norm(Ro.from_matrix(R[1:,b]@R[:-1,b].transpose(0,2,1)).as_rotvec(),axis=1).max() for b in range(20))).round())
Q=np.concatenate(Q); b=base64.b64encode(np.round(Q*32767).astype('<i2').tobytes()).decode(); print(Q.shape,len(b)//1024,'KB')
open(sys.argv[1],'w').write("// Il duello al centro copiato dai video del 25/12/2026 (v1.98, v1.99): giunture lette fotogramma per fotogramma e adattate alle ossa del pallanuotista del gioco\n// (strumenti/video/esporta-duello.py). seduto: il centroboa con il marcatore addosso, busto dritto e gambe larghe che si danno il cambio, un giro in 1,75 s. fianco:\n// il marcatore sdraiato sul fianco sinistro, petto verso la sua destra, braccio destro alto, gambe lontane dal centroboa, una spinta ogni 0,6 s. cambio: dal fianco\n// destro al sinistro: raccoglie le ginocchia, bracciata sopra l'acqua, passa disteso, gira a ginocchia raccolte e ributta giù le gambe. anche (v1.99, con i fotogrammi\n// segnati da Ale): lo stesso cambio fatto davanti al centroboa passando con le anche, testa ferma e bacino che le gira attorno; il ginocchio di sopra va verso il\n// centroboa con il tallone raccolto sotto, l'altra gamba fa la «V» con il piede in alto, poi le due gambe calciano una dopo l'altra dal lato nuovo; giro: quanta\n// parte del giro attorno alla testa è già fatta, in millesimi. Per il marcatore l'asse\n// avanti (x) è il verso della testa, cioè il centroboa; il giro su sé stesso lo decide il gioco. Formato come palla-video.js.\n"+'export default '+json.dumps(dict(fps=24.6,ossa=OSSA,clips=clips,packed=b),separators=(',',':'))+';\n')
