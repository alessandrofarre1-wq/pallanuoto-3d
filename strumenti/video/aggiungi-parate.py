# LE PARATE DAI VIDEO DEL PORTIERE (v2.60, video del 29/12/2026): aggiunge ai dati del portiere «due» (tuffo a due mani), «bassa» (affondo sull'angolo basso) e
# «palombella» senza toccare le clip che ci sono già, che restano byte per byte quelle di prima. Uso: aggiungi-parate.py src/grafica/dati/portiere-video.js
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
def controlla(nome,R,X):
    n=range(len(R)); print(nome,len(R),'fotogrammi; ginocchia (cm)',[int(round(largo(R,f)[0]*100)) for f in n],'caviglie',[int(round(largo(R,f)[1]*100)) for f in n])
    print('  anca che gira',[round(max((abs(gira_anca(R[f,S('pelvis')],R[f,S('thigh_'+l)],R[f,S('calf_'+l)],l) or 0) for f in n))) for l in 'lr'],'spalle su',X[:,1].round(2),'bacino su',X[:,4].round(2))
def pronta(nome,file,gradi,da,a,simmetrica=False,apri=False):
    R,P,d=T(file,gradi); R=morbido(polsi(R),.18); X=orma(R,P); R,X=R[da-d:a-d+1],X[da-d:a-d+1]
    if simmetrica: R,X=pari(R,X)
    R,X=fluido(R,X,False); R=ginocchia(R); R=anche(R,42,.15)
    if apri: R=scrocia(R)
    R=palmo(caviglie(anche(R,42,.15))); X[:,[0,3]]-=X[0,3]; X[:,[2,5]]-=X[0,5]; controlla(nome,R,X); return nome,R,X
CLIPS=[pronta('due','p1a-a',-90,1,30,True),pronta('bassa','p2a-a',0,1,42),pronta('palombella','p3a-a',0,1,39,apri=True)] if len(sys.argv)<3 else [pronta('due','p1a-a',-90,1,30,True)]
t=open(USCITA).read(); i=t.index('export default '); d=json.loads(t[i+15:].rstrip().rstrip(';')); off=sum(c['frames'] for c in d['clips']); prima=base64.b64decode(d['packed']); assert len(prima)==off*len(d['ossa'])*8 and d['ossa']==OSSA
nuovi=[]; Q=[]
for nome,R,X in CLIPS:
    assert f'"nome":"{nome}"' not in t,'la clip c\'è già: '+nome
    q=np.stack([[quat(R[f,b]) for b in range(R.shape[1])] for f in range(len(R))])
    for f in range(1,len(q)): s=np.sign((q[f]*q[f-1]).sum(-1)); s[s==0]=1; q[f]*=s[:,None]
    nuovi.append(json.dumps(dict(nome=nome,frames=len(q),offset=off,orma=[int(round(x*1000)) for x in X.ravel()]),separators=(',',':'))); Q.append(q); off+=len(q)
insieme=base64.b64encode(prima+b''.join(np.round(q*32767).astype('<i2').tobytes() for q in Q)).decode(); a=t.index('],"packed":"'); b=t.index('"',a+12); assert insieme[:len(prima)//3*4]==t[a+12:a+12+len(prima)//3*4]
t=t[:a]+','+','.join(nuovi)+t[a:a+12]+insieme+t[b:]
nota='''// due, bassa e palombella (v2.60, video del 29/12/2026, strumenti/video/aggiungi-parate.py): il tuffo a due mani visto di fianco e di fronte, l'affondo
// sull'angolo basso verso la sinistra del portiere e il tuffo sulla palombella verso la sua sinistra, con il braccio destro che passa sopra la testa.
'''
i=t.index('export default '); open(USCITA,'w').write(t[:i]+nota+t[i:]); print('scritto',len(t)//1024,'KB',[(json.loads(n)['nome'],json.loads(n)['frames']) for n in nuovi])
