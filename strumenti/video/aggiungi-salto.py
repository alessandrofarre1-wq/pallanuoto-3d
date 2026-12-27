# Il cambio di lato con il salto (v2.18, video del 27/12/2026): aggiunge la clip «salto» ai dati del duello senza toccare le altre clip, che restano byte per byte
# quelle di prima (le pose da cui erano nate sono state rilette più volte: riesportarle le cambierebbe). Uso: aggiungi-salto.py src/grafica/dati/duello-video.js
# Come per gli altri cambi di lato, il giro su sé stesso si toglie (lo decide il gioco). giro: 0-1000 le gambe vanno di traverso mentre si alza e si lancia,
# 1000-2000 girano al lato nuovo, con i tempi del video (si gira fra i fotogrammi 28 e 50).
import numpy as np,json,base64,sys
src=open('esporta-duello.py').read().split("Ra,Pa,_=T(")[0]; exec(src)
import chiavi_salto as KS
z=np.load('out/posa-salto-a.npz',allow_pickle=True); N=len(z['R']); O=[T('salto-a',-90-KS._I(f+KS.F0)[0]) for f in range(N)]
R=np.stack([O[f][0][f] for f in range(N)]); P=np.stack([O[f][1][f] for f in range(N)]); R=liscia(liscia(morbido(R,.16),BRACCIA,4),GAMBE,3); X=orma(R,P)
R,X=fluido(R,X,False); R=ginocchia(polsi(liscia(R,('pelvis','spine','neck','head'),3)))
# LA GUIDA DELLE GIUNTURE (src/grafica/giunture.js; Ale, 27/12: «attenzione alla posizione delle gambe»). L'anca gira su se stessa 50 gradi per parte: è lei che
# decide da che parte va lo stinco. Nella lettura, mentre ricade sul fianco, lo stinco di sinistra girava fino a 83 gradi verso l'altra gamba: oltre `libero`
# gradi ne resta una parte (coscia, tibia e piede girano insieme attorno alla coscia). Stessa misura della guida: prima quanto la coscia sale, poi quanto gira.
# La punta del piede non si tira verso lo stinco più di 25 gradi (`su`).
# dove sta l'osso dopo, a riposo, nel modello (x sinistra, y su, z avanti; gamba sinistra) e lo stesso nel sistema delle clip (x avanti, y su, z destra)
RIPOSO=dict(calf=np.array([.05,-.42,0.]),foot=np.array([.02,-.39,-.01]),ball=np.array([.02,-.05,.11])); uni=lambda v:v/np.linalg.norm(v)
rip=lambda k,l:(lambda m:np.array([m[2],m[1],-m[0]]))(RIPOSO[k]*np.array([1. if l=='l' else -1.,1,1]))
def gira_anca(Rb,Rc,Rt,l):
    sp=1. if l=='l' else -1.; v=lambda M,k:(lambda w:np.array([-w[2]*sp,w[0],-w[1]]))(Rb.T@(M@rip(k,l)))      # [in fuori, avanti, in giù] nel bacino
    d,t=uni(v(Rc,'calf')),uni(v(Rt,'foot')); pg=np.degrees(np.arccos(np.clip(d@t,-1,1)))
    if pg<25 or np.hypot(d[1],d[2])<.35: return None
    sale=np.arctan2(d[1],d[2]); tolto=lambda x:uni(x-d*(x@d)); b0,tp=tolto(np.array([0,-np.cos(sale),np.sin(sale)])),tolto(t)
    return -np.degrees(np.arctan2(np.cross(b0,tp)@d,b0@tp))
def anche(R,libero=40,resta=.3):
    R=R.copy(); quanti=0
    for l in 'lr':
        c,t,p=S('thigh_'+l),S('calf_'+l),S('foot_'+l)
        for f in range(len(R)):
            g=gira_anca(R[f,S('pelvis')],R[f,c],R[f,t],l)
            if g is None or abs(g)<=libero: continue
            asse=uni(R[f,c]@rip('calf',l)); via=np.radians((abs(g)-libero)*(1-resta)); quanti+=1
            for verso in (1,-1):
                G=Ro.from_rotvec(asse*via*verso).as_matrix(); g2=gira_anca(R[f,S('pelvis')],G@R[f,c],G@R[f,t],l)
                if g2 is not None and abs(g2)<abs(g): R[f,c],R[f,t],R[f,p]=G@R[f,c],G@R[f,t],G@R[f,p]; break
    print('anche riportate in',quanti,'fotogrammi'); return R
def caviglie(R,su=25,riposo=64):
    R=R.copy()
    for l in 'lr':
        t,p=S('calf_'+l),S('foot_'+l)
        for f in range(len(R)):
            a,b=uni(R[f,t]@rip('foot',l)),uni(R[f,p]@rip('ball',l)); ang=np.degrees(np.arccos(np.clip(a@b,-1,1)))-riposo
            if ang>su: x=np.cross(b,a); R[f,p]=Ro.from_rotvec(x/np.linalg.norm(x)*np.radians(ang-su)).as_matrix()@R[f,p]
    return R
# LE GAMBE NON SI INCROCIANO (Ale, 27/12, sul lancio: «Queste gambe incrociate hanno poco senso»). Dopo la gambata a rana le gambe si chiudono una accanto
# all'altra: nella lettura la sinistra passava sopra la destra. Guardando dal bacino, ginocchio e caviglia di sinistra restano a sinistra di quelli di destra di
# almeno `ginocchia` e `caviglie` metri (i centri: sotto, le gambe entrano una nell'altra). Ogni gamba gira intera attorno alla sua anca di metà di quello che
# manca; l'angolo è lisciato nel tempo e ripassato `giri` volte, così non nascono scatti.
ANCA=np.array([.08,-.036,-.02])
def gambe(R,f):
    Rb=R[f,S('pelvis')]; sin=Rb@np.array([0,0,-1.]); G={}
    for l in 'lr':
        m=ANCA*np.array([1. if l=='l' else -1.,1,1]); h=Rb@np.array([m[2],m[1],-m[0]]); k=h+R[f,S('thigh_'+l)]@rip('calf',l); G[l]=(h,k,k+R[f,S('calf_'+l)]@rip('foot',l))
    return sin,G
largo=lambda R,f:(lambda sin,G:((G['l'][1]-G['r'][1])@sin,(G['l'][2]-G['r'][2])@sin))(*gambe(R,f))
def scrocia(R,ginocchia=.15,caviglie=.12,giri=6):
    from scipy.ndimage import gaussian_filter1d
    R=R.copy(); n=len(R)
    for _ in range(giri):
        th=np.zeros((n,2))
        for f in range(n):
            sin,G=gambe(R,f); k,a=largo(R,f); mk,ma=max(0,ginocchia-k),max(0,caviglie-a)
            for i,l in enumerate('lr'):
                leva=lambda v:max(np.linalg.norm(v-sin*(v@sin)),.15); th[f,i]=max(mk/2/leva(G[l][1]-G[l][0]),ma/2/leva(G[l][2]-G[l][0]))
        th=gaussian_filter1d(th,1.2,axis=0,mode='nearest')
        for f in range(n):
            sin,G=gambe(R,f)
            for i,l in enumerate('lr'):
                if th[f,i]<1e-4: continue
                v=uni(G[l][2]-G[l][0]); x=np.cross(v,sin)
                if np.linalg.norm(x)<.2: continue
                M=Ro.from_rotvec(uni(x)*th[f,i]*(1 if l=='l' else -1)).as_matrix()
                for o in ('thigh_','calf_','foot_'): R[f,S(o+l)]=M@R[f,S(o+l)]
    return R
print('gambe prima: ginocchia (cm)',[int(round(largo(R,f)[0]*100)) for f in range(N)],'caviglie',[int(round(largo(R,f)[1]*100)) for f in range(N)])
R=caviglie(scrocia(anche(scrocia(R)))); print('gambe dopo: ginocchia (cm)',[int(round(largo(R,f)[0]*100)) for f in range(N)],'caviglie',[int(round(largo(R,f)[1]*100)) for f in range(N)])
print('anca che gira, gradi al massimo: sinistra',max(abs(gira_anca(R[f,S('pelvis')],R[f,S('thigh_l')],R[f,S('calf_l')],'l') or 0) for f in range(N)).round(),'destra',max(abs(gira_anca(R[f,S('pelvis')],R[f,S('thigh_r')],R[f,S('calf_r')],'r') or 0) for f in range(N)).round())
# dopo il lancio le spalle si leggono solo ogni sei fotogrammi (sopra l'acqua la sagoma non aiuta) e in mezzo l'adattamento le faceva ballare di 10 cm in un decimo di
# secondo: da lì in poi l'altezza passa per una curva morbida (campana di 2,2 fotogrammi); la salita del salto resta quella letta
gauss=lambda v,s:np.array([(lambda w:(w*v).sum()/w.sum())(np.exp(-.5*((np.arange(len(v))-i)/s)**2)) for i in range(len(v))])
for c in (1,4): m=np.clip((np.arange(N)-12)/6,0,1); X[:,c]=X[:,c]*(1-m)+gauss(X[:,c],2.2)*m
# nel video sta appoggiata al centroboa con le spalle fuori dall'acqua anche prima e dopo; nel gioco il marcatore disteso le tiene al pelo dell'acqua (clip fianco:
# -0,04 m): il salto parte e finisce a quella quota, in mezzo resta quello del video (le spalle salgono di 30 cm)
ease=lambda x:(lambda x:x*x*(3-2*x))(min(1,max(0,x))); FIANCO=-.04
a0,a1=X[0,1]-FIANCO,X[-1,1]-FIANCO
for f in range(N): X[f,1]-=a0*(1-ease(f/8))+a1*ease((f-36)/18)
q=np.stack([[quat(R[f,b]) for b in range(R.shape[1])] for f in range(N)])
for f in range(1,N): s=np.sign((q[f]*q[f-1]).sum(-1)); s[s==0]=1; q[f]*=s[:,None]
GIRO=[ease((f-3)/11)+ease((f-28)/22) for f in range(N)]
print('spalle su (mm)',(X[:,1]*1000).round().astype(int)); p=S('spine_03'); print('salto',N,'spalle su',X[::6,1].round(2),'bacino su',X[::6,4].round(2),'scatto max gradi',np.degrees(max(np.linalg.norm(Ro.from_matrix(R[1:,b]@R[:-1,b].transpose(0,2,1)).as_rotvec(),axis=1).max() for b in range(20))).round())
t=open(sys.argv[1]).read(); assert '"nome":"salto"' not in t,'la clip salto c\'è già'; i=t.index('export default '); d=json.loads(t[i+15:].rstrip().rstrip(';')); off=sum(c['frames'] for c in d['clips']); assert len(base64.b64decode(d['packed']))==off*len(d['ossa'])*8 and off*len(d['ossa'])*8%3==0
clip=json.dumps(dict(nome='salto',frames=N,offset=off,orma=[int(round(v*1000)) for v in X.ravel()],giro=[int(round(v*1000)) for v in GIRO]),separators=(',',':'))
a=t.index('],"packed":"'); b=t.index('"',a+12); nuovo=base64.b64encode(np.round(q*32767).astype('<i2').tobytes()).decode()
t=t[:a]+','+clip+t[a:b]+nuovo+t[b:]
nota="// salto (v2.18, video del 27/12/2026, strumenti/video/aggiungi-salto.py): il cambio di lato con il salto, di chi è finito dietro al centroboa. Dal fianco destro raccoglie i\n// talloni e si alza sul busto, gambata a rana, si lancia disteso a pancia sotto con le braccia avanti fuori dall'acqua, scivola, raccoglie le ginocchia e ributta giù\n// le gambe sul fianco sinistro; giro: 0-1000 le gambe vanno di traverso, 1000-2000 girano al lato nuovo.\n"
i=t.index('export default '); open(sys.argv[1],'w').write(t[:i]+nota+t[i:]); print('scritto',len(t)//1024,'KB')
