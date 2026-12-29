# secondo video della difesa (28/12), 17,65-18,57 s (fotogrammi 476-498): CHI DIFENDE SI SPOSTA DI LATO DA DISTESO, verso la sua destra, ripreso di fronte a pelo d'acqua.
# Un giro di gambe ogni 16 fotogrammi (0,67 s). La coscia davanti è aperta quasi in orizzontale (20-25 gradi sotto), l'altra scende a 55-60; i piedi girano a rana, uno per
# volta. Spalle e bacino vanno di 4 pixel a fotogramma: si danno come retta, le ginocchia e i piedi si leggono uno per uno.
import numpy as np
K,XR,YR,F0=1.4,280.,150.,476
OX,OY,D,Y0,S0=525.,206.,8.,212,252.
PESO_S,PESO_K,K0=120.,30.,1.08
Q='?'
_K={      # testa x, ginocchio destro, ginocchio sinistro
476:(712,(615,358),(742,389)),478:(702,(603,354),(735,392)),480:(694,(588,351),(728,392)),482:(684,(577,351),(714,390)),484:(674,(568,361),(704,390)),486:(664,(562,364),(699,391)),
488:(655,(560,365),(697,391)),490:(647,(559,363),(692,390)),492:(638,(551,360),(683,390)),494:(630,(540,358),(673,392)),496:(622,(526,356),(667,392)),498:(614,(517,361),(660,389))}
_P={      # caviglia e punta destra, caviglia e punta sinistra
476:dict(CR=(Q,633,336),OR=(Q,618,346)),478:dict(CR=(Q,630,352),OR=(Q,624,366),CL=(714,341)),480:dict(CR=(631,353),OR=(632,372),CL=(727,374),OL=(727,348)),482:dict(CR=(Q,628,350),OR=(Q,629,366),CL=(720,378),OL=(738,364)),
484:dict(CR=(618,326),CL=(730,375),OL=(747,387)),486:dict(CR=(600,324),OR=(Q,585,342),CL=(714,372),OL=(730,384)),488:dict(CR=(584,324),OR=(Q,568,340),CL=(Q,702,372),OL=(Q,705,384)),490:dict(CR=(563,341),OR=(545,350)),
492:dict(CR=(Q,574,346),OR=(Q,560,358),CL=(Q,668,350)),494:dict(CR=(Q,570,355),OR=(Q,565,372),CL=(654,340)),496:dict(CR=(570,355),OR=(568,377),CL=(664,374),OL=(663,347)),498:dict(CR=(Q,560,335),CL=(666,376),OL=(676,356))}
_B={      # gomito e polso (le braccia servono solo a tenere fermo il busto)
476:((640,309),(614,322),(750,311),(774,325)),480:((636,316),(668,330),(752,319),(728,318)),484:((604,299),(592,330),(728,315),(772,332)),488:((590,308),(550,327),(706,313),(748,338)),492:((580,314),(576,330),(684,315),(704,330)),496:((558,316),(590,340),(682,317),(662,322))}
_C={}
for f,(t,r,l) in _K.items():
    b=687-3.95*(f-476); c=dict(T=(t,276),SR=(b+8-31,302),SL=(b+8+31,302),AR=(b-18,337),AL=(b+18,339),KR=r,KL=l); c.update(_P[f])
    if f in _B: c.update({n:(Q,)+p for n,p in zip(('GR','PR','GL','PL'),_B[f])})
    _C[f]=c
def _p(z):
    x,y=z[-2:]; w=((x-XR)*K,(y-YR)*K); return ('?',)+w if z[0]=='?' else w
CHIAVI={f-F0:{n:_p(z) for n,z in c.items()} for f,c in _C.items()}
GIRO={0:(0,0,0),22:(0,0,0)}
def _b(su):      # di fronte: la testa viene verso la camera, «su» gradi sopra l'orizzontale; la sua destra è a sinistra nello schermo
    e=np.radians(su); return (0,np.sin(e),np.cos(e)),(-1,0,0)
BUSTO=({0:_b(28),22:_b(28)},{0:_b(20),22:_b(20)}); PESO_BUSTO=3.; PESO_ROLLIO=5.
ALZA_TESTA={0:4,22:4}; AVANTI={0:0,22:0}
PALMO_S={0:((0,-1,0),.1),22:((0,-1,0),.1)}; PALMO_D={0:((0,-1,0),.1),22:((0,-1,0),.1)}; DITA_D={0:((1,0,0),0),22:((1,0,0),0)}
POLSO=dict(l=(-.35,.45),r=(-.45,.35))
PIEGA_S={0:0}; PIEGA_D={0:0}
GIN_AV=-1.; STACCO=-100
LISCIO=14.
PESO_TESTA=(8.,8.)
COMPATTO=(0.,0.)
# di fronte non si vede quanto un punto è lontano (metri, + verso la camera): dal pezzo di fianco dello stesso video la coscia va in giù e un po' indietro, lo stinco indietro
FONDO=dict(KR=(-.10,2.5),KL=(-.18,2.5),CR=(-.36,1.2),CL=(-.40,1.2),GR=(.52,.5),GL=(.52,.5))
LIMITI=dict(apre=.90)
LARGHE=dict(coscia=40,stinco=26,piede=18,busto=70,braccio=20)
