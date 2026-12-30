# LO SCIVOLAMENTO LUNGO DEL PORTIERE (v2.61, quinto video del 29/12/2026): aggiunge ai dati del portiere «lunga», da palo a palo. Delle clip del 24/12 corregge
# solo le mani, girate oltre misura; le altre restano come sono. Uso: aggiungi-lunga.py src/grafica/dati/portiere-video.js
import sys
USCITA=sys.argv[1]; src=open('esporta-duello.py').read().split("Ra,Pa,_=T(")[0]; exec(src)
sal=open('aggiungi-salto.py').read(); exec(sal[sal.index('RIPOSO=dict('):sal.index("print('gambe prima")])      # la guida delle giunture
from scipy.spatial.transform import Slerp
def pari(R,X):      # visto di fianco il braccio lontano è una supposizione, e il gesto a due mani è uguale dalle due parti: media fra la posa e la stessa allo specchio
    M=np.diag([1.,1.,-1.]); O=R.copy(); op=lambda o:o[:-2]+('_r' if o.endswith('_l') else '_l') if o[-2:] in('_l','_r') else o
    for i,o in enumerate(OSSA):
        j=OSSA.index(op(o)); gamba=o.startswith(GAMBE); k=.5
        if gamba or o=='pelvis': continue                                          # le gambe si leggono tutte e due: restano come nel video
        for f in range(len(R)): v=Ro.from_matrix(np.stack([R[f,i],M@R[f,j]@M])); O[f,i]=Slerp([0,1],v)(k).as_matrix()
    X=X.copy(); X[:,2]=0; X[:,5]*=.5; return O,X
exec(open('braccia_guida.py').read())
def palmo(R,libero=70,resta=.2):      # il palmo gira al massimo di mezzo giro (guida delle giunture: 90 per parte): del braccio che nel video sta sotto l'acqua o lontano è una supposizione,
    R=R.copy(); n=range(len(R))       # e girava fino a 178. Oltre «libero» ne resta una parte, e la correzione è lisciata nel tempo
    for l in 'lr':
        v=np.array([(lambda b:np.clip(abs(b[1])-libero,0,None)*np.sign(b[1])*(1-resta)*np.clip((b[0]-12)/14,0,1))(braccio_guida(R[f],l)) for f in n])
        largo_=np.array([max(np.abs(v[max(0,f-1):f+2]))*np.sign(v[max(0,f-1)+int(np.argmax(np.abs(v[max(0,f-1):f+2])))]) for f in n]); k=np.exp(-.5*(np.arange(-5,6)/1.7)**2); k/=k.sum(); v=np.convolve(np.pad(largo_,5,'edge'),k,'valid')
        sp=1. if l=='r' else -1.
        for f in n:
            o=S('hand_'+l); G=Ro.from_rotvec(R[f,S('lowerarm_'+l)]@np.array([0,0,sp])*np.radians(v[f])*sp).as_matrix(); R[f,o]=G@R[f,o]
        print('  palmo',l,'corretto al massimo',round(float(np.abs(v).max())))
    return R
def girabraccio(R,l,libero=60,resta=.25):      # il braccio che spinge passa sotto l'acqua e non si vede bene: letto così girava su se stesso fino a 160 gradi, la mano dietro la schiena (guida: 90)
    R=R.copy(); n=range(len(R)); v=[]
    for f in n: b=braccio_guida(R[f],l); v.append(np.clip(abs(b[2])-libero,0,None)*np.sign(b[2])*(1-resta)*np.clip((b[0]-10)/14,0,1)*np.clip((170-b[3])/20,0,1))
    v=np.array(v); k=np.exp(-.5*(np.arange(-5,6)/1.5)**2); k/=k.sum(); w=np.convolve(np.pad(v,5,'edge'),k,'valid'); w=np.where(np.abs(w)>np.abs(v),w,v*.6+w*.4); w=np.convolve(np.pad(w,5,'edge'),k,'valid')*1.12
    sp=1. if l=='r' else -1.
    for f in n:
        prova=[]
        for segno in (1,-1):
            G=Ro.from_rotvec(R[f,S('upperarm_'+l)]@np.array([0,0,sp])*np.radians(w[f])*segno).as_matrix(); Q=R[f].copy()
            for o in ('upperarm_','lowerarm_','hand_'): Q[S(o+l)]=G@Q[S(o+l)]
            prova.append((abs(braccio_guida(Q,l)[2]),segno,Q))
        if abs(w[f])>.5: R[f]=min(prova,key=lambda p:p[0])[2]
    print('  braccio',l,'girato di meno al massimo di',round(float(np.abs(w).max())),'; ora al massimo',round(max(abs(b[2]) for b in (braccio_guida(R[f],l) for f in n) if b[0]>25)))
    return R
def controlla(nome,R,X):
    n=range(len(R)); print(nome,len(R),'fotogrammi; ginocchia (cm)',[int(round(largo(R,f)[0]*100)) for f in n],'caviglie',[int(round(largo(R,f)[1]*100)) for f in n])
    print('  anca che gira',[round(max((abs(gira_anca(R[f,S('pelvis')],R[f,S('thigh_'+l)],R[f,S('calf_'+l)],l) or 0) for f in n))) for l in 'lr'],'spalle su',X[:,1].round(2),'bacino su',X[:,4].round(2))
def pronta(nome,file,gradi,da,a,simmetrica=False,apri=False):
    R,P,d=T(file,gradi); R=morbido(polsi(R),.18); X=orma(R,P); R,X=R[da-d:a-d+1],X[da-d:a-d+1]
    if simmetrica: R,X=pari(R,X)
    R,X=fluido(R,X,False); R=ginocchia(R); R=anche(R,42,.15)
    if apri: R=scrocia(R)
    R=palmo(girabraccio(girabraccio(caviglie(anche(R,42,.15)),'r'),'l')); X[:,[0,3]]-=X[0,3]; X[:,[2,5]]-=X[0,5]; controlla(nome,R,X); return nome,R,X
CLIPS=[pronta('lunga','p5a-a',0,2,49)]
t=open(USCITA).read(); i=t.index('export default '); d=json.loads(t[i+15:].rstrip().rstrip(';')); off=sum(c['frames'] for c in d['clips']); prima=base64.b64decode(d['packed']); assert len(prima)==off*len(d['ossa'])*8 and d['ossa']==OSSA
nuovi=[]; Q=[]
for nome,R,X in CLIPS:
    assert f'"nome":"{nome}"' not in t,'la clip c\'è già: '+nome
    q=np.stack([[quat(R[f,b]) for b in range(R.shape[1])] for f in range(len(R))])
    for f in range(1,len(q)): s=np.sign((q[f]*q[f-1]).sum(-1)); s[s==0]=1; q[f]*=s[:,None]
    nuovi.append(json.dumps(dict(nome=nome,frames=len(q),offset=off,orma=[int(round(x*1000)) for x in X.ravel()]),separators=(',',':'))); Q.append(q); off+=len(q)
# il palmo girato oltre misura c'era anche nelle clip del 24/12 (scivolata, tuffo, parata alta: fino a 175 gradi): si corregge allo stesso modo, solo le mani
vecchi=np.frombuffer(prima,'<i2').reshape(-1,len(OSSA),4).copy()
for c in d['clips']:
    if c['nome'] not in ('scivolata','tuffo','alta'): continue
    print(c['nome']); i0,n0=c['offset'],c['frames']; q=vecchi[i0:i0+n0]/32767.; R=palmo(np.stack([Ro.from_quat(q[f]).as_matrix() for f in range(n0)]))
    for l in 'lr':
        o=S('hand_'+l); w=np.stack([quat(R[f,o]) for f in range(n0)]); w*=np.where((w*q[:,o]).sum(-1)<0,-1,1)[:,None]; vecchi[i0:i0+n0,o]=np.round(w*32767)
prima=vecchi.astype('<i2').tobytes()
insieme=base64.b64encode(prima+b''.join(np.round(q*32767).astype('<i2').tobytes() for q in Q)).decode(); a=t.index('],"packed":"'); b=t.index('"',a+12)
t=t[:a]+','+','.join(nuovi)+t[a:a+12]+insieme+t[b:]
nota='''// lunga (v2.61, quinto video del 29/12/2026, strumenti/video/aggiungi-lunga.py): lo scivolamento da palo a palo verso la sinistra del portiere.
'''
i=t.index('export default '); open(USCITA,'w').write(t[:i]+nota+t[i:]); print('scritto',len(t)//1024,'KB',[(json.loads(n)['nome'],json.loads(n)['frames']) for n in nuovi])
