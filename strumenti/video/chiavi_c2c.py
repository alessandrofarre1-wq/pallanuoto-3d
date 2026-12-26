# c2 da 4,24 a 6,07 s: IL MARCATORE CAMBIA LATO PASSANDO CON LE ANCHE, davanti al centroboa. La testa resta vicina a quella del centroboa; il bacino gira attorno
# alla testa dalla parte del campo (verso la camera) restando a 30-40 cm sotto il pelo dell'acqua; il corpo rotola dal fianco destro alla pancia e al fianco sinistro.
# Le gambe fanno la bicicletta: la sinistra, che era di sopra, porta il ginocchio verso il centroboa con il tallone raccolto sotto e poi calcia in giù (5,0 s);
# la destra resta a «V» con il piede in alto, si raccoglie e calcia distendendosi dal lato nuovo (5,3-5,4 s). Il braccio sinistro va attorno al centroboa, il destro
# resta largo a pelo d'acqua.
# Punti in pixel del video; '?' = coperto o incerto. Fra 4,65 e 5,41 s (fotogrammi 127-146) i due corpi si coprono: lì i punti vengono dai tratti segnati da Ale
# il 26/12 su otto fotogrammi (verde il marcatore), riletti con strumenti/video/tratti.py.
import numpy as np
K,XR,YR,F0=2.5,420.,203.,117
OX,OY,D,Y0,S0=525.,137.,9.,165,392.
PESO_S,PESO_K,K0=20000.,2000.,1.08
Q='?'
_T={117:(651,241),120:(650,241),123:(650,243),126:(646,246),129:(661,244),132:(676,244),135:(677,241),138:(682,244),141:(688,243),144:(687,241),147:(677,242),150:(667,239),153:(665,239),156:(661,243),159:(655,244),162:(649,244)}
_B={117:(723,318),120:(723,320),123:(722,318),126:(716,322),127:(712,318),129:(705,315),131:(704,306),134:(691,300),138:(669,310),141:(644,305),143:(632,305),146:(629,313),147:(624,320),150:(620,327),153:(612,328),156:(601,328),159:(588,326),162:(586,326)}
_H={117:(4,12),126:(4,12),129:(8,10),131:(10,7),134:(13,3),138:(14,2),141:(10,-4),143:(6,-8),146:(1,-11),150:(-3,-12),162:(-3,-12)}      # anca destra rispetto al centro del bacino: sotto, poi a destra (visto di schiena), poi sopra
_R={      # gamba destra: ginocchio, caviglia, punta
117:((748,368),(805,374),(Q,820,382)),120:((Q,755,352),(Q,808,358)),123:((Q,757,338),(Q,801,346)),
127:((728,384),(760,335),(773,356)),129:((744,364),(787,337),(788,373)),131:((747,372),(793,299),(797,326)),134:((757,373),(780,292),(812,311)),138:((742,382),(742,293),(765,304)),
141:((687,315),(664,340),(679,361)),143:((694,348),(628,319),(Q,635,335)),146:((Q,595,319),(545,320),(Q,530,331)),
147:((575,320),(520,335),(507,340)),148:((568,322),(512,336)),150:((558,323),(500,338),(490,343)),153:((546,318),(482,321),(468,323)),156:((538,308),(466,318),(455,322)),
159:((512,322),(447,345),(Q,435,350)),162:((510,325),(440,343),(Q,428,348))}
_L={      # gamba sinistra: ginocchio, caviglia, punta
117:((765,293),(Q,822,312)),120:((767,290),(Q,825,303)),123:((770,297),(Q,832,305)),
127:((Q,685,300),(777,316),(802,333)),129:((655,316),(736,311)),131:((622,311),(705,313),(706,340)),134:((608,321),(700,316),(686,347)),138:((600,335),(578,373)),
141:((618,340),(586,305),(583,335)),143:((631,382),(600,314)),146:((648,369),(583,348),(580,376)),
150:((Q,605,372),(Q,575,412)),153:((Q,588,392),(Q,553,405)),156:((Q,575,388),)}
_BR={      # spalle (SL, SR) e braccia: gomito e polso sinistri (GL, PL) e destri (GR, PR). Il sinistro va attorno al centroboa, il destro resta largo a pelo d'acqua e poi si raccoglie
117:dict(GR=(Q,662,295),PR=(Q,640,283)),126:dict(GR=(Q,702,243),PR=(Q,745,244)),127:dict(SL=(Q,692,263),PL=(Q,630,251)),129:dict(SL=(678,269),SR=(692,263),PL=(Q,630,273),PR=(743,263)),
131:dict(SL=(678,263),SR=(688,262),PL=(600,247),PR=(753,272)),134:dict(SL=(673,261),SR=(697,258),PL=(605,290),PR=(763,262)),138:dict(SL=(669,275),SR=(675,271),PL=(580,293),PR=(751,287)),
141:dict(SL=(660,267),SR=(683,268),PL=(574,263),PR=(746,281)),143:dict(SL=(660,263),SR=(690,262),PL=(578,277),GR=(723,288),PR=(762,289)),146:dict(SR=(Q,672,262),GR=(672,287),PR=(729,310)),
147:dict(GL=(Q,668,292),PL=(Q,650,278)),156:dict(GL=(Q,655,295),PL=(Q,640,280)),162:dict(GL=(Q,645,295),PL=(Q,630,280))}
def _v(d,f): k=sorted(d); return tuple(np.interp(f,k,[d[i][j] for i in k]) for j in (0,1))
def _h(f): k=sorted(_H); return tuple(np.interp(f,k,[_H[i][j] for i in k]) for j in (0,1))
_C={}
for f in sorted(set(_T)|set(_R)|set(_L)|set(_BR)):
    (x,y),(dx,dy)=_v(_B,f),_h(f); c=dict(T=_v(_T,f),AR=(x+dx,y+dy),AL=(x-dx,y-dy))
    for l,d in (('R',_R),('L',_L)): c.update(dict(zip(('K'+l,'C'+l,'O'+l),d.get(f,()))))
    c.update(_BR.get(f,{})); _C[f]=c
# fra un fotogramma letto e il successivo i punti si interpolano (segnati come incerti): altrimenti il corpo segue i punti un fotogramma sì e due no, e trema
_k=sorted(_C)
for a,b in zip(_k,_k[1:]):
    for f in range(a+1,b):
        t=(f-a)/(b-a); _C[f]={n:(Q,)+tuple(_C[a][n][-2+i]*(1-t)+_C[b][n][-2+i]*t for i in (0,1)) for n in _C[a] if n in _C[b]}
def _p(z): x,y=z[-2:]; w=((x-XR)*K,(y-YR)*K); return ('?',)+w if z[0]=='?' else w
CHIAVI={f-F0:{n:_p(z) for n,z in c.items()} for f,c in _C.items()}
fr=lambda d:{f-F0:v for f,v in d.items()}
# dove guarda il viso (0 = la camera, -90 = a sinistra, 180 = lontano): la camera, poi avanti dove va la testa, poi di nuovo la camera
GIRO=fr({117:(0,0,0),123:(-60,0,0),126:(-100,0,0),129:(-140,0,0),132:(-170,0,0),135:(-180,0,0),137:(-198,0,0),138:(-230,0,0),139:(-270,0,0),140:(-290,0,0),141:(-310,0,0),142:(-325,0,0),143:(-337,0,0),145:(-355,0,0),147:(-360,0,0),150:(-360,0,0),162:(-360,0,0)})
# verso della testa (0 = a destra, 90 = lontano dalla camera, 180 = a sinistra), quanto sale, rollio: + sul fianco destro, 0 a pancia in giù, - sul sinistro
def _b(yaw,su,rollio):
    a,e,r=np.radians((yaw,su,rollio)); h=np.array([np.cos(a)*np.cos(e),np.sin(e),-np.sin(a)*np.cos(e)]); d=np.cross(h,[0,1,0]); d/=np.linalg.norm(d); u=np.cross(d,h)
    return tuple(h),tuple(np.cos(r)*d-np.sin(r)*u)
_P={117:(180,43,80),123:(178,44,80),126:(165,45,62),129:(140,45,40),132:(112,39,22),135:(98,35,8),138:(84,32,0),141:(52,36,-20),144:(36,34,-42),147:(22,45,-60),150:(15,48,-72),156:(5,48,-80),162:(0,46,-80)}
_I=lambda f: tuple(np.interp(f,sorted(_P),[_P[k][j] for k in sorted(_P)]) for j in range(3))
_t={f-F0:_b(*_I(f)) for f in range(117,163)}
BUSTO=(_t,_t); PESO_BUSTO=10.      # qui i punti da soli non bastano (le gambe si coprono): il busto segue di più il verso letto a occhio
# metri verso la camera: quando un ginocchio si raccoglie verso il petto viene verso la camera (la coscia si vede corta)
FONDO_F={'KR':fr({123:(0.,0.),126:(.15,10.),129:(.15,10.),132:(0.,0.)}),'KL':fr({123:(0.,0.),127:(.35,25.),129:(.2,10.),131:(0.,0.),144:(0.,0.),147:(.33,20.),156:(.3,20.),162:(.3,0.)})}
ALZA_TESTA={0:0,60:0}; AVANTI={0:0,60:0}
GIU=(0,-.95,-.3)
PALMO_S={0:(GIU,.2),60:(GIU,.2)}; PALMO_D={0:(GIU,.2),60:(GIU,.2)}; DITA_D={0:((1,0,0),0),60:((1,0,0),0)}
POLSO=dict(l=(-.35,.45),r=(-.45,.35))
PIEGA_S={0:0}; PIEGA_D={0:0}
GIN_AV=-1.; STACCO=-100
PESO_TESTA=(8.,5.)      # sdraiato di fianco la testa non sta dritta: segue il corpo fin dove il collo arriva (adatta7)
LIMITI=dict(anca=900.,apre=.66,spalla=400.)      # qui i punti sono tanti e tirano forte: i limiti di anca e spalla pesano di più
GOMITO_MIN=.3          # i tratti di Ale sono dritti dalla spalla alla mano: il gomito resta appena piegato
LISCIO=40.      # i punti sono radi e a mano: fra un fotogramma e l'altro il corpo non deve oscillare
LARGHE=dict(coscia=70,stinco=50,piede=36,busto=110,braccio=36)
PESO_ROLLIO=1.5      # da un lato solo non si vede quanto il bacino è girato sul fianco: lo decidono i limiti delle anche, non la lettura a occhio
COMPATTO=(8.,3.)       # gamba e braccio che si vedono corti sono piegati, non puntati dritti verso la camera (Ale, 24/12 e 26/12)
