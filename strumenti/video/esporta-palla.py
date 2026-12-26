# La catena del primo video (aspetta, prende, tiene, protegge, passa e torna ad aspettare): dalle pose adattate al video ai dati del gioco (stesso formato del portiere). La clip di lato viene girata
# finché lo sguardo è in avanti.
import numpy as np,json,base64,sys
src=open('esporta.py').read().split("Ra,Pa,_=")[0]; exec(src)
def gira(R,P,gradi):
    a=np.radians(gradi); M=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); return np.einsum('ij,fbjk,lk->fbil',M,R,M),np.einsum('ij,fbj->fbi',M,P)
def leggi2(f,gradi):
    z=np.load(f,allow_pickle=True); n=list(z['nomi']); ix=[n.index(o) for o in OSSA]; R=z['R'][:,ix].astype(float); P=z['P'][:,ix].astype(float); X0=P[:,0].mean(0)*[1,0,1]; a=np.radians(gradi); M=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); K=C@M
    # R porta dal riposo (modello guarda z) alla posa: il riposo nel sistema del giocatore si legge con C, la posa con C·M
    return np.einsum('ij,fbjk,lk->fbil',K,R,C),np.einsum('ij,fbj->fbi',K,P-X0),int(z['da'])
Ra,Pa,da=leggi2('out/posa-v1-3.0.npz',0); Rb,Pb,db=leggi2('out/posa-v1-4.9.npz',-92); Rc,Pc,dc=leggi2('out/posa-v1-9.3.npz',-90); Rd,Pd,dd=leggi2('out/posa-v4-5.4.npz',-90)
Ra,Rb,Rc,Rd=morbido(Ra,.16),morbido(Rb,.16),morbido(Rc,.16),morbido(Rd,.16); Xa,Xb,Xc,Xd=orma(Ra,Pa),orma(Rb,Pb),orma(Rc,Pc),orma(Rd,Pd)
i=12-da; A=chiudi(Ra[i:],Xa[i:],11); i=14-db; B=chiudi(Rb[i:],Xb[i:],10)
# stesso giocatore, stessa ripresa: prende (36-56, tocca la palla al 47), passa (78-107, la lascia fra 86 e 87), aspetta (giro 109-122)
tratto=lambda da,a:(Rc[da-dc:a-dc+1],Xc[da-dc:a-dc+1])
CATENA=(('aspetta',chiudi(*tratto(109,123),13)),('prende',tratto(36,56)),('passa',tratto(78,107)))
# quarto video, altro giocatore: avanza con la palla in mano a mezzo metro al secondo; un giro di gambe e una spinta della palla (9-21). La strada fatta si toglie
Xd[:,[0,3]]-=np.polyval(np.polyfit(np.arange(len(Xd)),Xd[:,3],1),np.arange(len(Xd)))[:,None]; AVANZA=(('avanza',chiudi(Rd[9-dd:],Xd[9-dd:],12)),)
# quarto video, terzo giocatore: arriva a nuoto e si alza (14,4-15,3 s). Il bacino gira con la gamba che resta dietro; il petto no, quello lo
# decide il gioco (protezione, palla che arriva): il giro del bacino si smorza lungo la schiena
Re,Pe,de=leggi2('out/posa-v4b-14.4.npz',-90); Re=morbido(Re,.16); Xe=orma(Re,Pe); Re,Xe=Re[2-de:22-de].copy(),Xe[2-de:22-de].copy()
def giro_su(M): q=quat(M); return 2*np.arctan2(q[1],q[3])
def dritto_petto(R):
    for f in range(len(R)):
        g=giro_su(R[f,0]); g=(g+np.pi)%(2*np.pi)-np.pi
        for b,k in (('spine_01',.66),('spine_02',.33),('spine_03',0.)):
            i=OSSA.index(b); R[f,i]=Ro.from_rotvec([0,g*k-giro_su(R[f,i]),0]).as_matrix()@R[f,i]
dritto_petto(Re)
ALZA=(('alza',(Re,Xe)),)
# quinto video, due uomini: chi marca, dritto, con le mani avanti sull'avversario (27,9-29,2 s, specchiato). Un giro di gambe in 23 fotogrammi (8-31)
Rf,Pf,df=leggi2('out/posa-v5-27.9.npz',-90); Rf=morbido(Rf,.16); Xf=orma(Rf,Pf)
# fra 24 e 26 la gamba destra passa dietro in due fotogrammi (il piede a 5 m/s, tutto il resto sotto 2,5): lo stesso giro su sei
G=[OSSA.index(o+'_r') for o in ('thigh','calf','foot')]
for _ in range(6): Rm=morbido(Rf[:,G],.5); Rf[np.ix_(range(21-df,30-df),G)]=Rm[21-df:30-df]
MARCA=(('marca',chiudi(Rf[8-df:],Xf[8-df:],23)),)
# terzo video, di fronte: la palla alzata dall'acqua (11,6-12,1 s): mano sopra la palla (0-3), gira sotto (4-5), gomito a L e palla sopra la spalla (11)
Rg,Pg,dg=leggi2('out/posa-v3b-11.6.npz',0); Rg=morbido(Rg,.16); Xg=orma(Rg,Pg); RACCOGLIE=(('raccoglie',(Rg[:12-dg],Xg[:12-dg])),)
# quarto video, di lato: arriva a nuoto, sale con le gambe e prende la palla in alto (32,57-33,74 s). La mano la tocca al 14, a braccio teso; al 18
# il gomito è a L e la palla sopra la spalla, poi il corpo riscende. Guarda a destra dello schermo; la palla gli arriva da dietro, dalla parte della mano.
Rh,Ph,dh=leggi2('out/posa-v4c-32.4.npz',-90); Rh=morbido(Rh,.16); Xh=orma(Rh,Ph); ALTA=(('alta',(Rh[4-dh:33-dh],Xh[4-dh:33-dh])),)
# primo video, di lato e specchiato: da dritto parte a nuoto (17,66-18,58 s). La gamba destra spinge indietro (0-5), le ginocchia si piegano mentre il busto va
# giù in avanti (8-10), sforbiciata (12-16), corpo lungo (18-20). Ripresa una donna, posa sulle ossa del pallanuotista del gioco (Ale, 25/12).
Ri,Pi,di=leggi2('out/posa-v1d-17.45.npz',-90); Ri=morbido(Ri,.16); Xi=orma(Ri,Pi); Ri,Xi=Ri[5-di:28-di].copy(),Xi[5-di:28-di].copy(); dritto_petto(Ri); PARTE=(('parte',(Ri,Xi)),)
clips=[];Q=[];off=0
for nome,(R,X) in (('fronte',A),('protetta',B))+CATENA+AVANZA+ALZA+MARCA+RACCOGLIE+ALTA+PARTE:
    R,X=fluido(R,X,nome in ('fronte','protetta','aspetta','avanza','marca'))
    q=np.stack([[quat(R[f,b]) for b in range(R.shape[1])] for f in range(len(R))])
    for f in range(1,len(q)): s=np.sign((q[f]*q[f-1]).sum(-1)); s[s==0]=1; q[f]*=s[:,None]
    Q.append(q); clips.append(dict(nome=nome,frames=len(q),offset=off,orma=[int(round(v*1000)) for v in X.ravel()])); off+=len(q)
    p=OSSA.index('spine_03'); g=np.degrees(np.arctan2(R[:,p][:,2,0],R[:,p][:,0,0])); b=np.degrees(np.arctan2(R[:,0][:,2,0],R[:,0][:,0,0])); h=np.degrees(np.arctan2(R[:,13][:,2,0],R[:,13][:,0,0]))
    print(nome,'petto',g.mean().round(1),'bacino',b.mean().round(1),'testa',h.mean().round(1),'spalle (su)',X[:,1].min().round(3),X[:,1].max().round(3),'bacino (su)',X[:,4].mean().round(3),'giuntura fine-inizio gradi',np.degrees(np.max(np.linalg.norm(Ro.from_matrix(R[0]@R[-1].transpose(0,2,1)).as_rotvec(),axis=1))).round(1))
Q=np.concatenate(Q); b=base64.b64encode(np.round(Q*32767).astype('<i2').tobytes()).decode(); print(Q.shape,len(b)//1024,'KB')
open(sys.argv[1],'w').write("// Palla in mano copiata dal primo video di Ale (24/12/2026): giunture lette fotogramma per fotogramma e adattate alle ossa del gioco\n// (strumenti/video/). fronte: palla tenuta, corpo dritto e gambe a bicicletta; protetta: petto girato dalla parte della palla, mano\n// libera avanti. aspetta, prende, passa: due compagni che si passano la palla, dallo stesso giocatore (prende: tocca la palla al\n// fotogramma 11; passa: la lascia a 8,5). avanza (v1.92, quarto video): va avanti a mezzo metro al secondo, forbice delle gambe e palla\n// che va e viene. alza (v1.93, quarto video): da disteso nel nuoto a dritto, una gamba resta dietro e l'altra passa piegata sotto il corpo e si stende\n// (petto senza giro). marca (v1.94, quinto video): chi difende, dritto, mani avanti sull'avversario; una gamba si stende mentre l'altra si raccoglie\n// dietro, un giro in quasi un secondo. raccoglie (v1.95, terzo video): la palla alzata dall'acqua; la mano è sopra la palla fino al 3, poi ci\n// gira sotto e all'11 la palla è sopra la spalla. alta (v1.96, quarto video): sale con le gambe e la prende\n// a braccio teso (la tocca al 14), poi la porta sopra la spalla e riscende. Un giro di gambe ogni 0,45-0,6 s circa. Formato come portiere-video.js. Sistema del giocatore: sguardo in avanti (x).\nexport default "+json.dumps(dict(fps=24.6,ossa=OSSA,clips=clips,packed=b),separators=(',',':'))+";\n")
