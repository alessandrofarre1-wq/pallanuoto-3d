# L'AFFONDO SULLA PALLA (v2.42, terzo video della difesa del 28/12/2026): aggiunge la clip «affondo» ai dati della palla senza toccare le altre clip, che restano byte per
# byte quelle di prima. Uso: aggiungi-affondo.py src/grafica/dati/palla-video.js
# Parte e finisce nella posa di chi difende disteso, braccio sinistro alto. La strada in avanti non serve (dove va lo decide palla-video.js), la salita delle spalle sì.
import sys
LISCIA=2.2
USCITA=sys.argv[1]; src=open('esporta-duello.py').read().split("Ra,Pa,_=T(")[0]; exec(src)
sal=open('aggiungi-salto.py').read(); exec(sal[sal.index('RIPOSO=dict('):sal.index("print('gambe prima")])      # la guida delle giunture: anche, caviglie, gambe che non si incrociano
R,P,da=leggi2('out/posa-f3a-a.npz',90); R=morbido(R,.12); X=orma(R,P)
R,X=R[:67],X[:67]; N=len(R)
print('strada delle spalle (cm)',np.round((X[:,0]-X[0,0])[::6]*100).astype(int),'bacino avanti',np.round((X[:,3]-X[:,0])[::6]*100).astype(int))
X[:,[0,3]]-=X[:,[0]]; X[:,2]=0; X[:,5]=0
R,X=fluido(R,X,False); print('caviglie lette (cm)',[int(round(largo(R,f)[1]*100)) for f in range(0,N,3)]); R=ginocchia(polsi(R)); R=anche(R); print('dopo anche',[int(round(largo(R,f)[1]*100)) for f in range(0,N,3)]); R=caviglie(R)
# la gambata si legge ogni tre fotogrammi e di fianco non si vede quanto la gamba è di lato: fra un punto e l'altro il piede scattava. Le gambe si lisciano ancora un po'
def lisciagambe(R,sigma):
    R=R.copy(); f=np.arange(N)
    for o in ('thigh_','calf_','foot_'):
        for l in 'lr':
            b=S(o+l); Q=np.stack([Ro.from_matrix(R[i,b]).as_quat() for i in f])
            for i in range(1,N): Q[i]*=np.sign(Q[i]@Q[i-1]) or 1.
            W=np.exp(-.5*((f[:,None]-f[None])/sigma)**2); Q=W@Q; Q/=np.linalg.norm(Q,axis=1,keepdims=True)
            for i in f: R[i,b]=Ro.from_quat(Q[i]).as_matrix()
    return R
def piedi(R): return np.array([[gambe(R,f)[1][l][2] for l in 'lr'] for f in range(N)])
passo=lambda R:np.linalg.norm(np.diff(piedi(R),axis=0),axis=2)*24.6
print('piedi rispetto al bacino, m/s nel video: prima',passo(R).max(0).round(1)); R=lisciagambe(R,LISCIA); print('dopo',passo(R).max(0).round(1),'dove',passo(R).argmax(0))
def g(v):
    f=np.arange(N); return np.array([(v*np.exp(-.5*((f-i)/1.5)**2)).sum()/np.exp(-.5*((f-i)/1.5)**2).sum() for i in f])
for c in range(6): X[:,c]=g(X[:,c])
# comincia e finisce alla quota delle spalle di chi è disteso (pressa: -2 cm in media); in mezzo quella del video: 29 cm fuori dall'acqua quando arriva sulla palla
dolce=lambda u:(lambda u:u*u*(3-2*u))(np.clip(u,0,1)); f_=np.arange(N); giu=(1-dolce(f_/9))*(X[0,1]+.02)+dolce((f_-N+13)/12)*(X[-1,1]+.02); X[:,1]-=giu; X[:,4]-=giu
q=np.stack([[quat(R[f,b]) for b in range(R.shape[1])] for f in range(N)])
for f in range(1,N): s=np.sign((q[f]*q[f-1]).sum(-1)); s[s==0]=1; q[f]*=s[:,None]
print('gambe: ginocchia (cm)',[int(round(largo(R,f)[0]*100)) for f in range(0,N,3)],'caviglie',[int(round(largo(R,f)[1]*100)) for f in range(0,N,3)])
print('anca che gira, gradi',[round(max(abs(gira_anca(R[f,S('pelvis')],R[f,S('thigh_'+l)],R[f,S('calf_'+l)],l) or 0) for f in range(N))) for l in 'lr'])
print('spalle su',X[::6,1].round(2),'bacino su',X[::6,4].round(2))
t=open(USCITA).read(); assert '"nome":"affondo"' not in t,"la clip affondo c'è già"; i=t.index('export default '); d=json.loads(t[i+15:].rstrip().rstrip(';')); off=sum(c['frames'] for c in d['clips'])
# con quale fase del giro di gambe di chi è disteso somigliano di più l'inizio e la fine
prima=base64.b64decode(d['packed']); Q=np.frombuffer(prima,'<i2').reshape(-1,len(OSSA),4)/32767.; m=next(c for c in d['clips'] if c['nome']=='pressa'); M=Q[m['offset']:m['offset']+m['frames']]; G=[OSSA.index(o+l) for o in ('thigh','calf','foot') for l in ('_l','_r')]
for f in (0,N-1): v=np.abs((M[:,G]*q[f][G]).sum(-1)).mean(1); print('posa',f,'come la pressa al fotogramma',int(np.argmax(v)),'di',m['frames'],'somiglianza',round(float(v.max()),3),'braccio',[round(float(np.degrees(2*np.arccos(min(1,abs((M[:,OSSA.index(o)]*q[f][OSSA.index(o)]).sum(-1)).max()))))) for o in ('upperarm_l','lowerarm_l','upperarm_r','spine_02')])
clip=json.dumps(dict(nome='affondo',frames=N,offset=off,orma=[int(round(x*1000)) for x in X.ravel()]),separators=(',',':'))
insieme=base64.b64encode(prima+np.round(q*32767).astype('<i2').tobytes()).decode(); a=t.index('],"packed":"'); b=t.index('"',a+12); assert insieme[:len(prima)//3*4]==t[a+12:a+12+len(prima)//3*4]
t=t[:a]+','+clip+t[a:a+12]+insieme+t[b:]
nota="// affondo (v2.42, video del 28/12/2026, strumenti/video/aggiungi-affondo.py): chi difende disteso raccoglie le ginocchia, sale con una gambata a rana e il\n// braccio teso alla palla, ricade in avanti, si raccoglie con le ginocchia aperte vicino alla pancia e torna disteso con il braccio fuori dall'acqua. 67 fotogrammi.\n"
i=t.index('export default '); open(USCITA,'w').write(t[:i]+nota+t[i:]); print('scritto',len(t)//1024,'KB')
