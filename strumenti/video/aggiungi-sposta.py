# CHI DIFENDE DISTESO SI SPOSTA DI LATO (v2.45, secondo video della difesa del 28/12/2026): aggiunge la clip «sposta» ai dati della palla senza toccare le altre, che
# restano byte per byte quelle di prima. Uso: aggiungi-sposta.py src/grafica/dati/palla-video.js
# Un giro di gambe intero (16 fotogrammi, dal 3 al 19), verso la sua destra: la coscia destra è aperta e quasi in orizzontale, la sinistra scende. Del video servono solo le gambe,
# che nel gioco si leggono rispetto al bacino: braccia e busto restano quelli di chi difende.
import sys
USCITA=sys.argv[1]; src=open('esporta-duello.py').read().split("Ra,Pa,_=T(")[0]; exec(src)
sal=open('aggiungi-salto.py').read(); exec(sal[sal.index('RIPOSO=dict('):sal.index("print('gambe prima")])      # la guida delle giunture: anche, caviglie, gambe che non si incrociano
R,P,da=leggi2('out/posa-f2a-a.npz',0); R=morbido(R,.16); X=orma(R,P); k=3-da if da<=3 else 0
R,X=chiudi(R[k:],X[k:],16); N=len(R)
X[:,[0,3]]-=X[:,[0]]; X[:,2]=0; X[:,5]=0
R,X=fluido(R,X,True); R=ginocchia(polsi(R)); R=caviglie(anche(R)); g=lambda v:np.array([(v*np.exp(-.5*((((np.arange(N)-i+N//2)%N)-N//2)/2.5)**2)).sum()/np.exp(-.5*((((np.arange(N)-i+N//2)%N)-N//2)/2.5)**2).sum() for i in range(N)])
for c in range(6): X[:,c]=g(X[:,c])
q=np.stack([[quat(R[f,b]) for b in range(R.shape[1])] for f in range(N)])
for f in range(1,N): s=np.sign((q[f]*q[f-1]).sum(-1)); s[s==0]=1; q[f]*=s[:,None]
print('ginocchia (cm)',[int(round(largo(R,f)[0]*100)) for f in range(N)],'caviglie',[int(round(largo(R,f)[1]*100)) for f in range(N)])
print('anca che gira, gradi',[round(max(abs(gira_anca(R[f,S('pelvis')],R[f,S('thigh_'+l)],R[f,S('calf_'+l)],l) or 0) for f in range(N))) for l in 'lr'])
print('passo più lungo fra due fotogrammi, gradi',round(np.degrees(max(np.linalg.norm(Ro.from_matrix(R[(f+1)%N]@R[f].transpose(0,2,1)).as_rotvec(),axis=1).max() for f in range(N))),1))
t=open(USCITA).read(); assert '"nome":"sposta"' not in t,"la clip sposta c'è già"; i=t.index('export default '); d=json.loads(t[i+15:].rstrip().rstrip(';')); off=sum(c['frames'] for c in d['clips']); prima=base64.b64decode(d['packed']); assert len(prima)==off*len(d['ossa'])*8 and d['ossa']==OSSA
# con quale fase il giro delle gambe somiglia di più a quello di chi sta disteso fermo (pressa), rispetto al bacino, da questo lato e a specchio: le due clip si mescolano a pari gambe
Q=np.frombuffer(prima,'<i2').reshape(-1,len(OSSA),4)/32767.; m=next(c for c in d['clips'] if c['nome']=='pressa'); M=Q[m['offset']:m['offset']+m['frames']]; bac=OSSA.index('pelvis'); RQ=lambda u:Ro.from_quat(u)
def versi(u,l):      # coscia e stinco rispetto al bacino (verso dell'osso, dall'alto in giù)
    b=RQ(u[bac]).inv(); return np.concatenate([(b*RQ(u[OSSA.index(o+l)])).apply([0,-1,0]) for o in ('thigh','calf')])
def distanza(fase): return np.mean([np.linalg.norm(versi(M[int(k/24*len(M))%len(M)],l)-versi(q[int((k/24+fase)%1*N)],l)) for k in range(24) for l in ('_l','_r')])
v=[distanza(k/16) for k in range(16)]; print('fase migliore rispetto a pressa',np.argmin(v)/16,np.round(v,2))
clip=json.dumps(dict(nome='sposta',frames=N,offset=off,orma=[int(round(x*1000)) for x in X.ravel()]),separators=(',',':'))
insieme=base64.b64encode(prima+np.round(q*32767).astype('<i2').tobytes()).decode(); a=t.index('],"packed":"'); b=t.index('"',a+12); taglio=len(prima)//3*4; assert insieme[:taglio]==t[a+12:a+12+taglio]
t=t[:a]+','+clip+t[a:a+12]+insieme+t[b:]
nota="// sposta (v2.45, video del 28/12/2026, strumenti/video/aggiungi-sposta.py): le gambe di chi difende disteso e si sposta di lato, verso la sua destra: la coscia davanti è\n// aperta quasi in orizzontale, l'altra scende; un giro di gambe in 16 fotogrammi.\n"
i=t.index('export default '); open(USCITA,'w').write(t[:i]+nota+t[i:]); print('scritto',len(t)//1024,'KB')
