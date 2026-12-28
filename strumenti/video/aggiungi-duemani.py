# LE DUE MANI FUORI DALL'ACQUA (v2.43, quarto video della difesa del 28/12/2026): aggiunge la clip «duemani» ai dati della palla senza toccare le altre clip.
# Uso: aggiungi-duemani.py src/grafica/dati/palla-video.js
# Una gambata a rana intera (24 fotogrammi, 1,1 m di strada): braccio sinistro teso avanti a pelo d'acqua con la mano fuori, destro alto di fianco.
import sys
USCITA=sys.argv[1]; src=open('esporta-duello.py').read().split("Ra,Pa,_=T(")[0]; exec(src)
sal=open('aggiungi-salto.py').read(); exec(sal[sal.index('RIPOSO=dict('):sal.index("print('gambe prima")])      # la guida delle giunture: anche, caviglie, gambe che non si incrociano
# la gamba destra è dietro e si legge male: la rana è simmetrica, quindi per tre quarti è la sinistra allo specchio (rispetto al bacino)
def specchia(R,quanto=.75):
    R=R.copy(); M=np.diag([1.,1.,-1.])
    for f in range(len(R)):
        B=R[f,S('pelvis')]
        for o in ('thigh_','calf_','foot_'):
            v=Ro.from_matrix(np.stack([B.T@R[f,S(o+'r')],M@B.T@R[f,S(o+'l')]@M])); R[f,S(o+'r')]=B@Slerp([0,1],v)(quanto).as_matrix()
    return R
from scipy.spatial.transform import Slerp
R,P,da=leggi2('out/posa-f4a-a.npz',90)
# da che parte va l'osso dopo, a riposo, per il braccio destro
qui=lambda o,dopo:uni(np.mean([R[f,S(o)].T@(P[f,S(dopo)]-P[f,S(o)]) for f in range(len(R))],0)); BR,AV=qui('upperarm_r','lowerarm_r'),qui('lowerarm_r','hand_r'); print('a riposo',BR.round(2),AV.round(2))
R=morbido(R,.16); X=orma(R,P)
# il giro si chiude, poi il filtro che toglie il tremolio passa anche dalla fine all'inizio
R,X=chiudi(R,X,24); N=len(R)
# la strada fatta in avanti non serve (dove sta lo decide il gioco) e le spalle restano a pelo d'acqua: nel video salgono e scendono di 3 cm da un fotogramma all'altro
# perché i punti si leggono ogni tre
X[:,[0,3]]-=X[:,[0]]; X[:,2]=0; X[:,5]=0
R,X=fluido(R,X,True); R=ginocchia(polsi(R)); R=caviglie(anche(anche(specchia(R)),40,0)); g=lambda v:np.array([(v*np.exp(-.5*((((np.arange(N)-i+N//2)%N)-N//2)/2.5)**2)).sum()/np.exp(-.5*((((np.arange(N)-i+N//2)%N)-N//2)/2.5)**2).sum() for i in range(N)])
for c in range(6): X[:,c]=g(X[:,c])
# il braccio alto (il destro, lontano da chi guarda) nel video si vede di fianco: quanto è di lato non si sa, e la lettura lo portava dietro la schiena con la spalla girata
# di 170 gradi. Resta alto e teso, un po' più di lato: rispetto al petto [avanti, verso la testa, verso destra]
BRACCIO=uni(np.array([-.31,.36,.88])); AVAMBRACCIO=uni(np.array([-.52,.56,.65]))
def telaio(a,b): n=uni(np.cross(a,b)); return np.stack([a,np.cross(n,a),n],1)
for f in range(N):
    B=R[f,S('spine_03')]; u0,f0=uni(R[f,S('upperarm_r')]@BR),uni(R[f,S('lowerarm_r')]@AV); u1,f1=B@BRACCIO,B@AVAMBRACCIO
    Gu=telaio(u1,f1)@telaio(u0,f0).T; Gf=telaio(f1,uni(np.cross(np.cross(u1,f1),f1)))@telaio(f0,uni(np.cross(np.cross(u0,f0),f0))).T
    R[f,S('upperarm_r')]=Gu@R[f,S('upperarm_r')]
    for o in ('lowerarm_r','hand_r'): R[f,S(o)]=Gf@R[f,S(o)]
X[:,[1,4]]+=.035; print('spalle in media',X[:,1].mean().round(3))      # nel gioco la testa resta tutta fuori anche quando raccoglie le gambe
q=np.stack([[quat(R[f,b]) for b in range(R.shape[1])] for f in range(N)])
for f in range(1,N): s=np.sign((q[f]*q[f-1]).sum(-1)); s[s==0]=1; q[f]*=s[:,None]
print('gambe: ginocchia (cm)',[int(round(largo(R,f)[0]*100)) for f in range(N)],'caviglie',[int(round(largo(R,f)[1]*100)) for f in range(N)])
print('anca che gira, gradi',[round(max(abs(gira_anca(R[f,S('pelvis')],R[f,S('thigh_'+l)],R[f,S('calf_'+l)],l) or 0) for f in range(N))) for l in 'lr'])
print('spalle su',X[:,1].round(3),'bacino su',X[:,4].round(3),'giuntura fine-inizio gradi',np.degrees(np.max(np.linalg.norm(Ro.from_matrix(R[0]@R[-1].transpose(0,2,1)).as_rotvec(),axis=1))).round(1))
t=open(USCITA).read(); assert '"nome":"duemani"' not in t,"la clip duemani c'è già"; i=t.index('export default '); d=json.loads(t[i+15:].rstrip().rstrip(';')); off=sum(c['frames'] for c in d['clips']); prima=base64.b64decode(d['packed']); assert len(prima)==off*len(d['ossa'])*8 and d['ossa']==OSSA
clip=json.dumps(dict(nome='duemani',frames=N,offset=off,orma=[int(round(x*1000)) for x in X.ravel()]),separators=(',',':'))
insieme=base64.b64encode(prima+np.round(q*32767).astype('<i2').tobytes()).decode(); a=t.index('],"packed":"'); b=t.index('"',a+12); assert insieme[:len(prima)//3*4]==t[a+12:a+12+len(prima)//3*4]
t=t[:a]+','+clip+t[a:a+12]+insieme+t[b:]
nota="// duemani (v2.43, video del 28/12/2026, strumenti/video/aggiungi-duemani.py): chi si avvicina a chi ha la palla con le due mani fuori dall'acqua e la\n// gambata a rana: un braccio teso avanti, l'altro alto. Una gambata in 24 fotogrammi.\n"
i=t.index('export default '); open(USCITA,'w').write(t[:i]+nota+t[i:]); print('scritto',len(t)//1024,'KB')
