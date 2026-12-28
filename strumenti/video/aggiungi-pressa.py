# CHI DIFENDE DISTESO (v2.41, primo video della difesa del 28/12/2026): aggiunge la clip «pressa» ai dati della palla senza toccare le altre clip, che restano byte per
# byte quelle di prima. Uso: aggiungi-pressa.py src/grafica/dati/palla-video.js
# Un giro di gambe intero (19 fotogrammi, dal 5 al 24: i due estremi distano 9 gradi in media), braccio sinistro alto, mano destra avanti sotto il pelo dell'acqua.
import sys
USCITA=sys.argv[1]; src=open('esporta-duello.py').read().split("Ra,Pa,_=T(")[0]; exec(src)
sal=open('aggiungi-salto.py').read(); exec(sal[sal.index('RIPOSO=dict('):sal.index("print('gambe prima")])      # la guida delle giunture: anche, caviglie, gambe che non si incrociano
R,P,da=leggi2('out/posa-f1a-a.npz',-90); R=morbido(R,.16); X=orma(R,P)
# dalla quinta alla ventiquattresima posa; il giro si chiude, poi il filtro che toglie il tremolio passa anche dalla fine all'inizio
R,X=chiudi(R[5:],X[5:],19); N=len(R)
# la strada fatta in avanti non serve (dove sta lo decide il gioco) e le spalle restano a pelo d'acqua: nel video salgono e scendono di 3 cm da un fotogramma all'altro
# perché i punti si leggono ogni tre
X[:,[0,3]]-=X[:,[0]]; X[:,2]=0; X[:,5]=0
R,X=fluido(R,X,True); R=ginocchia(polsi(R)); R=caviglie(anche(R)); g=lambda v:np.array([(v*np.exp(-.5*((((np.arange(N)-i+N//2)%N)-N//2)/2.5)**2)).sum()/np.exp(-.5*((((np.arange(N)-i+N//2)%N)-N//2)/2.5)**2).sum() for i in range(N)])
for c in range(6): X[:,c]=g(X[:,c])
X[:,4]+=-.02-X[:,1].mean(); X[:,1]+=-.02-X[:,1].mean()
q=np.stack([[quat(R[f,b]) for b in range(R.shape[1])] for f in range(N)])
for f in range(1,N): s=np.sign((q[f]*q[f-1]).sum(-1)); s[s==0]=1; q[f]*=s[:,None]
print('gambe: ginocchia (cm)',[int(round(largo(R,f)[0]*100)) for f in range(N)],'caviglie',[int(round(largo(R,f)[1]*100)) for f in range(N)])
print('anca che gira, gradi',[round(max(abs(gira_anca(R[f,S('pelvis')],R[f,S('thigh_'+l)],R[f,S('calf_'+l)],l) or 0) for f in range(N))) for l in 'lr'])
print('spalle su',X[:,1].round(3),'bacino su',X[:,4].round(3),'giuntura fine-inizio gradi',np.degrees(np.max(np.linalg.norm(Ro.from_matrix(R[0]@R[-1].transpose(0,2,1)).as_rotvec(),axis=1))).round(1))
t=open(USCITA).read(); assert '"nome":"pressa"' not in t,"la clip pressa c'è già"; i=t.index('export default '); d=json.loads(t[i+15:].rstrip().rstrip(';')); off=sum(c['frames'] for c in d['clips']); prima=base64.b64decode(d['packed']); assert len(prima)==off*len(d['ossa'])*8 and d['ossa']==OSSA
# con quale fase le gambe somigliano di più a quelle di chi difende dritto (marca): le due clip si mescolano a pari gambe
Q=np.frombuffer(prima,'<i2').reshape(-1,len(OSSA),4)/32767.; m=next(c for c in d['clips'] if c['nome']=='marca'); M=Q[m['offset']:m['offset']+m['frames']]; G=[OSSA.index(o+l) for o in ('thigh','calf','foot') for l in ('_l','_r')]
def punti(fase,specchio=False): return np.mean([np.abs((M[int(k*len(M)/24)][G]*q[int((k/24+fase)%1*N)][G]).sum(-1)).mean() for k in range(24)])
v=[punti(k/20) for k in range(20)]; print('fase migliore rispetto a marca',np.argmax(v)/20,'somiglianza',np.round(v,2))
clip=json.dumps(dict(nome='pressa',frames=N,offset=off,orma=[int(round(x*1000)) for x in X.ravel()]),separators=(',',':'))
insieme=base64.b64encode(prima+np.round(q*32767).astype('<i2').tobytes()).decode(); a=t.index('],"packed":"'); b=t.index('"',a+12); assert insieme[:len(prima)//3*4]==t[a+12:a+12+len(prima)//3*4]
t=t[:a]+','+clip+t[a:a+12]+insieme+t[b:]
nota="// pressa (v2.41, video del 28/12/2026, strumenti/video/aggiungi-pressa.py): chi difende sull'uomo, disteso a 35 gradi con le anche alte, un braccio teso fuori\n// dall'acqua e l'altra mano avanti, sulla spalla dell'avversario; un giro di gambe in 19 fotogrammi.\n"
i=t.index('export default '); open(USCITA,'w').write(t[:i]+nota+t[i:]); print('scritto',len(t)//1024,'KB')
