# LA POSIZIONE DI BASE DEL MARCATORE DI BOA (v2.65; Ale, 29/12: «sta sdraiato con la faccia in acqua … con una gamba sempre dritta anche quando si muove (non passa
# neanche più a fare bicicletta)»). Riscrive solo la clip «fianco» di src/grafica/dati/duello-video.js, le altre restano byte per byte. Nella prima lettura (v1.98) il
# petto guardava il fondo e le cosce andavano di lato, orizzontali: visto di fronte, un arto corto era stato letto come puntato verso la camera.
# Qui, dal primo video sul difensore centrale (14,5-15,6 s, un fotogramma ogni 0,067 s), gli arti si leggono come si vedono: il petto guarda il campo, la testa è dritta e
# fuori, la gamba di sotto scende verso il fondo e il tallone le torna sotto, quella di sopra spinge indietro; si danno il cambio, un giro in 0,55-0,6 s.
# Il busto è quello della fine del passaggio con le anche (clip «anche», fotogrammi segnati da Ale), un poco più dritto. Sistema delle clip: x verso della testa
# (il centroboa), y su, z a destra (qui il campo). Uso: rifai-fianco.py src/grafica/dati/duello-video.js
import numpy as np,json,base64,sys
from scipy.spatial.transform import Rotation as Ro
from scipy.interpolate import CubicSpline
F=sys.argv[1]; t=open(F).read(); i=t.index('export default '); d=json.loads(t[i+15:].rstrip().rstrip(';')); OSSA=d['ossa']; N=len(OSSA)
Q=np.frombuffer(base64.b64decode(d['packed']),'<i2').reshape(-1,N,4).copy(); clip={c['nome']:c for c in d['clips']}; A,C=clip['anche'],clip['fianco']; n=C['frames']
S=OSSA.index; uni=lambda v:np.asarray(v,float)/np.linalg.norm(v)
fine=Ro.from_quat(Q[A['offset']+A['frames']-1]/32767.).as_matrix()      # ultimo fotogramma del passaggio con le anche
def ciclo(chiavi):      # curva chiusa per i punti letti: fase (0-1) -> versore
    f=sorted(chiavi); x=np.array(f+[f[0]+1.]); y=np.array([uni(chiavi[k]) for k in f]+[uni(chiavi[f[0]])]); s=CubicSpline(x,y,bc_type='periodic'); return lambda u:uni(s(f[0]+(u-f[0])%1))
# gamba di sotto (sinistra): 0 tallone raccolto, 0,25 lo stinco gira in fuori, 0,5 distesa, 0,75 lo stinco torna indietro
SOTTO=dict(coscia=ciclo({0:(.12,-.93,.40),.25:(.02,-.93,.40),.5:(-.36,-.88,.31),.75:(-.10,-.93,.35)}),stinco=ciclo({0:(-.80,-.05,-.52),.25:(-.62,-.72,.22),.5:(-.70,-.70,-.10),.75:(-.90,-.36,-.25)}))
# gamba di sopra (destra), mezzo giro dopo: va indietro, si richiama con il ginocchio verso il campo e torna a spingere
SOPRA=dict(coscia=ciclo({0:(-.50,-.52,.69),.25:(-.66,-.60,.45),.5:(-.82,-.53,.22),.75:(-.70,-.52,.49)}),stinco=ciclo({0:(-.62,-.36,-.70),.25:(-.58,-.80,-.12),.5:(-.84,-.45,-.30),.75:(-.80,-.28,-.53)}))
PALMO=140      # quanto è girato l'avambraccio di sotto da «palmo in su» (90: pollice in alto, 180: palmo in giù)
PUNTA={0:18,.25:8,.5:38,.75:30}      # quanto è tesa la punta del piede: tirata mentre lo stinco gira in fuori, tesa quando spinge
BUSTO=dict(pelvis=25,spine_01=34,spine_02=43,spine_03=50,neck_01=70)      # gradi del busto sull'orizzontale
def assi(y,z): y=uni(y); z=uni(z-y*(z@y)); return np.stack([np.cross(y,z),y,z],1)
def gamba(c,s,punta,lato):
    a=np.cross(s,c); z=uni(a) if np.linalg.norm(a)>.12 else None; return c,s,z
R=np.zeros((n,N,3,3)); fase=np.arange(n)/n
for f in range(n):
    onda=np.sin(2*np.pi*fase[f])
    for o,g in BUSTO.items():
        g=np.radians(g+2.5*onda); su=np.array([np.cos(g),np.sin(g),.06]); avanti=np.array([.10,-.22+.05*onda,.97])      # petto verso il campo, appena in giù
        su=uni(su); x=uni(avanti-su*(avanti@su)); R[f,S(o)]=np.stack([x,su,np.cross(x,su)],1)
    P=R[f,S('spine_03')]@fine[S('spine_03')].T      # le braccia e la testa stanno sul petto come alla fine del passaggio con le anche
    for o in OSSA:
        if o.split('_')[0] in ('clavicle','upperarm','lowerarm','hand') or o=='head': R[f,S(o)]=P@fine[S(o)]
    # il braccio di sotto rema davanti al petto, sott'acqua: preso dal passaggio con le anche finiva piegato dietro la schiena e la mano spuntava dall'altra parte. Direzioni
    # rispetto al petto (avanti, su, a destra): il sinistro va in avanti e un poco in fuori, palmo in giù; la mano apre e chiude una volta per giro
    apre=.22*np.sin(2*np.pi*fase[f]); T=R[f,S('spine_03')]; om,av=T@uni((.58,-.55,-.60)),T@uni((.92,-.16,-.30-apre)); piega=-uni(np.cross(om,av))
    osso=lambda d:np.stack([np.cross(piega,-d),piega,-d],1)      # a riposo il braccio sinistro è aperto a sinistra (-z) con il palmo in avanti
    R[f,S('clavicle_l')]=T@Ro.from_rotvec([np.radians(6),np.radians(20),0]).as_matrix(); R[f,S('upperarm_l')]=osso(om); R[f,S('lowerarm_l')]=R[f,S('hand_l')]=Ro.from_rotvec(av*np.radians(PALMO)).as_matrix()@osso(av)
    R[f,S('clavicle_r')]=T@Ro.from_rotvec(np.radians([-12,0,0])).as_matrix()      # il braccio alto punta in avanti: la spalla va con lui, in su e non all’indietro (era 23 gradi indietro e la pelle si accartocciava)
    for l,G,m in (('l',SOTTO,0.),('r',SOPRA,.5)):
        u=(fase[f]+m)%1; c,s=G['coscia'](u),G['stinco'](u); z=uni(np.cross(s,c))
        punta=np.radians(np.interp(u,[0,.25,.5,.75,1],[PUNTA[0],PUNTA[.25],PUNTA[.5],PUNTA[.75],PUNTA[0]]))
        R[f,S('thigh_'+l)]=assi(-c,z); R[f,S('calf_'+l)]=assi(-s,z); R[f,S('foot_'+l)]=Ro.from_rotvec(-z*punta).as_matrix()@R[f,S('calf_'+l)]
q=Ro.from_matrix(R.reshape(-1,3,3)).as_quat().reshape(n,N,4)
for b in range(N):
    for f in range(n):
        if (q[f,b]@(q[f-1,b] if f else Q[C['offset'],b]))<0: q[f,b]*=-1
# il corpo sale e scende con la spinta delle gambe (nel video 46 mm in un giro; qui due terzi, così non saltella): sale di più appena dopo che i due piedi hanno spinto in giù più forte
giu=lambda l:-(R[:,S('thigh_'+l)][:,1,1]*.45+R[:,S('calf_'+l)][:,1,1]*.42)      # quanto sta in basso il piede (m, circa)
spinta=np.gradient(np.tile(giu('l')+giu('r'),3))[n:2*n]; a1=np.angle(np.sum(spinta*np.exp(-2j*np.pi*np.arange(n)/n)))
ALTO,SALE=(float(sys.argv[2]) if len(sys.argv)>2 else 52),16; onda=np.cos(2*np.pi*(np.arange(n)/n-.12)+a1); print('altezza spalle (mm)',np.round(ALTO+SALE*onda).astype(int),'spinta (mm)',np.round(spinta*1000).astype(int))
Q[C['offset']:C['offset']+n]=np.round(q*32767); X=np.array(C['orma'],float).reshape(-1,6); X[:,1]=ALTO+SALE*onda; X[:,4]=ALTO-330+SALE*onda; C['orma']=[int(round(v)) for v in X.ravel()]
d['packed']=base64.b64encode(Q.astype('<i2').tobytes()).decode()
fl=[np.degrees(np.arccos(np.clip(np.einsum('fi,fi->f',R[:,S('thigh_'+l)][:,:,1],R[:,S('calf_'+l)][:,:,1]),-1,1))).round().astype(int) for l in 'lr']; print('ginocchio sotto',fl[0],'sopra',fl[1])
print('scatto max gradi',np.degrees(max(np.linalg.norm(Ro.from_matrix(R[(f+1)%n,b]@R[f,b].T).as_rotvec()) for f in range(n) for b in range(N))).round())
open(F,'w').write(t[:i]+'export default '+json.dumps(d,separators=(',',':'),ensure_ascii=False)+';\n')
