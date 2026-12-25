# v3 da 11,6 s: il portiere (uomo) alza la palla dall'acqua: mano sopra la palla, gira sotto in due fotogrammi, gomito a L, palla sopra la spalla.
# Stesso pezzo di chiavi_su.py (parata alta), riletto per il braccio: qui la palla parte davanti e di lato e finisce sopra la spalla, non davanti
# alla faccia. R = la sua destra (a sinistra nello schermo). Pixel del fotogramma 1050x592.
from chiavi_su import CHIAVI as SU
OX,OY,D,Y0,S0=525.,291.,9.,318,196.
CHIAVI={f:dict(c) for f,c in SU.items() if f<=18}
for f in list(CHIAVI):
    for k in ('SR','GR','PR','MR'): CHIAVI[f].pop(k,None)
# spalla, gomito, polso della destra, letti sui fotogrammi ingranditi tre volte; la mano è dietro o sotto la palla: il polso si vede, le dita no
_B={0:((462,283),('?',444,301),(424,312)),1:((464,278),('?',442,298),(422,304)),2:((465,273),(438,291),(418,294)),3:((466,269),(438,285),(419,289)),4:((468,264),(442,277),(424,280)),5:((468,258),(438,270),(423,262)),
6:((466,253),(431,264),(419,242)),7:((466,246),(429,254),(417,221)),9:((467,240),(423,240),(425,197)),10:((466,233),(420,219),(437,178)),11:((467,233),(422,209),(451,178)),12:((465,232),(424,199),(456,189)),13:((465,231),(424,194),(460,191)),
14:((469,230),(427,187),(461,191)),15:((469,228),(434,184),(464,187)),18:((478,225),(458,185),(470,150))}
for f,(a,b,c) in _B.items(): CHIAVI.setdefault(f,{}).update(SR=a,GR=b,PR=c)
GIRO={0:(0,4,2),4:(0,2,0),7:(0,-8,-4),9:(0,-16,-6),12:(0,-24,-10),15:(0,-20,-10),18:(0,2,-3)}
ALZA_TESTA={0:0,18:4}
AVANTI={0:.10,4:.08,9:.04,18:.03}
PALMO_S={0:((0,-1,.2),.6),18:((0,-1,.1),.6)}
# palmo: sopra la palla e verso l'esterno finché è in acqua; sotto la palla da quando esce
PALMO_D={0:((-.45,-.85,.25),1.4),2:((-.75,-.6,.3),1.4),3:((-.95,-.1,.3),1.5),4:((-.8,.55,.2),1.5),5:((-.45,.88,.15),1.5),6:((-.2,.97,.1),1.6),9:((0,.97,.1),1.6),12:((.15,.95,.25),1.6),15:((.15,.95,.25),1.6),18:((.05,.8,.6),1.)}
# dita: in fuori e avanti sopra la palla, poi di lato sotto la palla, infine all'indietro
DITA_D={0:((-.75,-.3,.6),.7),3:((-.35,-.2,.9),.7),4:((-.45,-.2,.85),.7),6:((-.75,.1,.55),.8),9:((-.75,.1,-.45),.8),12:((.2,.05,-.95),.8),15:((.3,.05,-.95),.8),18:((.1,.7,-.6),.4)}
STACCO=60
POLSO=dict(l=(-.35,.45),r=(-.5,1.2))
LISCIO=14.
# quanto il braccio è davanti (metri, positivo verso la camera): dalla lunghezza vista di braccio e avambraccio e da quanto è grande la palla
FONDO_F={'SR':{0:(.06,30),4:(.05,30),9:(-.03,30),12:(-.07,30),18:(0,30)},'GR':{0:(.28,40),3:(.28,40),4:(.27,40),6:(.25,40),7:(.22,40),9:(.16,40),10:(.12,40),12:(.05,40),14:(.02,40),18:(.10,10)},
 'PR':{0:(.40,40),3:(.41,40),4:(.40,40),6:(.34,40),7:(.27,40),9:(.16,40),10:(.09,40),12:(-.07,40),14:(-.10,40),18:(.08,10)},'AR':{0:(0,20),18:(0,20)},'AL':{0:(0,20),18:(0,20)}}
PIEGA_S={0:100,1:70,2:25,3:12,6:20,9:70,12:105,14:75,15:55,17:15,18:5}
PIEGA_D={0:60,3:70,5:100,6:110,9:105,11:45,12:12,18:5}
