# IL RITORNO A DORSO (v2.43, settimo video della difesa del 28/12/2026): aggiunge la clip «ritorno» ai dati della palla senza toccare le altre clip.
# Uso: aggiungi-ritorno.py src/grafica/dati/palla-video.js
# Comincia con il corpo disteso dopo l'affondo e finisce davanti all'avversario: un giro intero verso sinistra (testa, petto e gambe girano con le ossa del bacino).
import sys
LISCIA=2.2
DA=18
USCITA=sys.argv[1]; src=open('esporta-duello.py').read().split("Ra,Pa,_=T(")[0]; exec(src)
sal=open('aggiungi-salto.py').read(); exec(sal[sal.index('RIPOSO=dict('):sal.index("print('gambe prima")])      # la guida delle giunture: anche, caviglie, gambe che non si incrociano
# la coscia non si apre di lato oltre quello che un'anca può fare (src/grafica/giunture.js): la parte di lato si riduce, stinco e piede la seguono
def stringi(R,quanto,da=.45):
    R=R.copy()
    for f in range(len(R)):
        lato=R[f,S('pelvis')]@np.array([0,0,1.])
        for l in 'lr':
            d=uni(R[f,S('thigh_'+l)]@rip('calf',l)); x=(d@lato)*(1 if l=='r' else -1)
            if x<=da: continue
            y=da+(x-da)*quanto; e=uni(d-lato*(d@lato))*np.sqrt(1-y*y)+lato*y*(1 if l=='r' else -1); asse=np.cross(d,e)
            G=Ro.from_rotvec(uni(asse)*np.arcsin(min(1,np.linalg.norm(asse)))).as_matrix()
            for o in ('thigh_','calf_','foot_'): R[f,S(o+l)]=G@R[f,S(o+l)]
    return R
R,P,da=leggi2('out/posa-f7a-a.npz',90); R=morbido(R,.12); X=orma(R,P)
R,X=R[DA:],X[DA:]; N=len(R)
print('strada delle spalle (cm)',np.round((X[:,0]-X[0,0])[::6]*100).astype(int),'bacino avanti',np.round((X[:,3]-X[:,0])[::6]*100).astype(int))
X[:,[0,3]]-=X[:,[0]]; X[:,2]=0; X[:,5]=0
R,X=fluido(R,X,False); print('caviglie lette (cm)',[int(round(largo(R,f)[1]*100)) for f in range(0,N,3)]); R=ginocchia(polsi(R)); R=anche(R); print('dopo anche',[int(round(largo(R,f)[1]*100)) for f in range(0,N,3)]); R=scrocia(R,.18,.18,8); print('dopo scrocia',[int(round(largo(R,f)[1]*100)) for f in range(0,N,3)]); R=caviglie(R)
# la gambata si legge ogni tre fotogrammi e di fianco non si vede quanto la gamba è di lato: fra un punto e l'altro il piede scattava. Le gambe si lisciano ancora un po'
def lisciagambe(R,sigma,ossa=('thigh_','calf_','foot_')):
    R=R.copy(); f=np.arange(N)
    for o in ossa:
        for l in 'lr':
            b=S(o+l); Q=np.stack([Ro.from_matrix(R[i,b]).as_quat() for i in f])
            for i in range(1,N): Q[i]*=np.sign(Q[i]@Q[i-1]) or 1.
            W=np.exp(-.5*((f[:,None]-f[None])/sigma)**2); Q=W@Q; Q/=np.linalg.norm(Q,axis=1,keepdims=True)
            for i in f: R[i,b]=Ro.from_quat(Q[i]).as_matrix()
    return R
def piedi(R): return np.array([[gambe(R,f)[1][l][2] for l in 'lr'] for f in range(N)])
passo=lambda R:np.linalg.norm(np.diff(piedi(R),axis=0),axis=2)*24.6
print('piedi rispetto al bacino, m/s nel video: prima',passo(R).max(0).round(1)); R=lisciagambe(R,LISCIA)
for _ in range(3): R=lisciagambe(scrocia(anche(R,38,0),.18,.18,4),1.3)      # a metà girata la lettura della tibia sinistra passa dalla parte sbagliata per tre fotogrammi
R=caviglie(lisciagambe(stringi(R,.35),1.5)); R=lisciagambe(R,2.3,('clavicle_','upperarm_','lowerarm_','hand_')); print('dopo',passo(R).max(0).round(1),'dove',passo(R).argmax(0))
# il palmo del braccio che passa sopra l'acqua (il sinistro) era letto girato oltre mezzo giro: ne torna indietro PALMO gradi attorno all'avambraccio
PALMO=24.
for f in range(N):
    w=np.exp(-((f-11)/5.)**2); asse=R[f,S('lowerarm_l')]@np.array([0,0,-1.]); G=Ro.from_rotvec(asse*np.radians(PALMO*w)).as_matrix()
    for o in ('lowerarm_l','hand_l'): R[f,S(o)]=G@R[f,S(o)]
def g(v):
    f=np.arange(N); return np.array([(v*np.exp(-.5*((f-i)/1.5)**2)).sum()/np.exp(-.5*((f-i)/1.5)**2).sum() for i in f])
for c in range(6): X[:,c]=g(X[:,c])
# comincia e finisce alla quota delle spalle di chi è disteso (pressa: -2 cm in media); in mezzo quella del video: 29 cm fuori dall'acqua quando arriva sulla palla
dolce=lambda u:(lambda u:u*u*(3-2*u))(np.clip(u,0,1)); f_=np.arange(N); giu=(1-dolce(f_/9))*(X[0,1]+.02)+dolce((f_-N+13)/12)*(X[-1,1]+.02); X[:,1]-=giu; X[:,4]-=giu
q=np.stack([[quat(R[f,b]) for b in range(R.shape[1])] for f in range(N)])
for f in range(1,N): s=np.sign((q[f]*q[f-1]).sum(-1)); s[s==0]=1; q[f]*=s[:,None]
print('gambe: ginocchia (cm)',[int(round(largo(R,f)[0]*100)) for f in range(0,N,3)],'caviglie',[int(round(largo(R,f)[1]*100)) for f in range(0,N,3)])
for l in 'lr': print('anca che gira',l,[round(gira_anca(R[f,S('pelvis')],R[f,S('thigh_'+l)],R[f,S('calf_'+l)],l) or 0) for f in range(0,N,2)])
print('spalle su',X[::6,1].round(2),'bacino su',X[::6,4].round(2))
t=open(USCITA).read(); assert '"nome":"ritorno"' not in t,"la clip ritorno c'è già"; i=t.index('export default '); d=json.loads(t[i+15:].rstrip().rstrip(';')); off=sum(c['frames'] for c in d['clips'])
# con quale fase del giro di gambe di chi è disteso somigliano di più l'inizio e la fine
prima=base64.b64decode(d['packed']); Q=np.frombuffer(prima,'<i2').reshape(-1,len(OSSA),4)/32767.; m=next(c for c in d['clips'] if c['nome']=='pressa'); M=Q[m['offset']:m['offset']+m['frames']]; G=[OSSA.index(o+l) for o in ('thigh','calf','foot') for l in ('_l','_r')]
for f in (0,N-1): v=np.abs((M[:,G]*q[f][G]).sum(-1)).mean(1); print('posa',f,'come la pressa al fotogramma',int(np.argmax(v)),'di',m['frames'],'somiglianza',round(float(v.max()),3),'braccio',[round(float(np.degrees(2*np.arccos(min(1,abs((M[:,OSSA.index(o)]*q[f][OSSA.index(o)]).sum(-1)).max()))))) for o in ('upperarm_l','lowerarm_l','upperarm_r','spine_02')])
def giro(o): v=np.array([R[f,S(o)]@np.array([0,0,1.]) for f in range(N)]); return np.degrees(np.unwrap(np.arctan2(v[:,0],v[:,2])))
print('petto girato, gradi',giro('spine_03')[::3].round().astype(int),'bacino',giro('pelvis')[::3].round().astype(int))
clip=json.dumps(dict(nome='ritorno',frames=N,offset=off,orma=[int(round(x*1000)) for x in X.ravel()]),separators=(',',':'))
insieme=base64.b64encode(prima+np.round(q*32767).astype('<i2').tobytes()).decode(); a=t.index('],"packed":"'); b=t.index('"',a+12); assert insieme[:len(prima)//3*4]==t[a+12:a+12+len(prima)//3*4]
t=t[:a]+','+clip+t[a:a+12]+insieme+t[b:]
nota="// affondo (v2.42, video del 28/12/2026, strumenti/video/aggiungi-affondo.py): chi difende disteso raccoglie le ginocchia, sale con una gambata a rana e il\n// braccio teso alla palla, ricade in avanti, si raccoglie con le ginocchia aperte vicino alla pancia e torna disteso con il braccio fuori dall'acqua. 67 fotogrammi.\n"
i=t.index('export default '); open(USCITA,'w').write(t[:i]+nota+t[i:]); print('scritto',len(t)//1024,'KB')
