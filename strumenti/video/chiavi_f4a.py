# quarto video della difesa (28/12), 10,4-11,4 s (fotogrammi 282-306): AVVICINARSI A CHI HA LA PALLA CON LE DUE MANI FUORI DALL'ACQUA (niente fallo), ripreso di fianco a pelo
# d'acqua, testa a sinistra. Un giro intero di gambata a rana: 282 gambe lunghe, 285-291 raccoglie i talloni con le ginocchia aperte, 294-300 spinge, 303-306 di nuovo lunghe.
# Il braccio sinistro (dalla parte di chi guarda) è teso avanti a pelo d'acqua con la mano fuori, il destro sta alto fuori dall'acqua, di fianco.
import numpy as np
K,XR,YR,F0=.85,790.,385.,282
OX,OY,D,Y0,S0=525.,170.,8.,176,252.
PESO_S,PESO_K,K0=120.,30.,1.04
Q='?'
_C={
282:dict(T=(1388,543),SL=(1395,622),GL=(1290,616),PL=(1200,596),ML=(1155,560),SR=(Q,1425,592),GR=(1510,568),PR=(1562,500),MR=(1590,455),AL=(1505,702),KL=(1600,785),CL=(1735,840),OL=(1835,875),AR=(1540,685),KR=(1650,735),CR=(1755,765),OR=(1800,790)),
285:dict(T=(1352,530),SL=(1352,625),GL=(1240,625),PL=(1165,600),ML=(1125,562),SR=(Q,1400,592),GR=(1480,566),PR=(1530,500),MR=(1562,455),AL=(1455,715),KL=(1545,815),CL=(1690,797),OL=(1745,790),AR=(1500,690),KR=(1600,735),CR=(1715,760),OR=(1765,770)),
288:dict(T=(1335,545),SL=(1312,622),GL=(1200,632),PL=(1135,592),ML=(1092,556),SR=(Q,1362,592),GR=(1472,570),PR=(1508,492),MR=(1530,448),AL=(1425,725),KL=(1490,840),CL=(1595,797),OL=(1638,782),AR=(1478,700),KR=(1565,667),CR=(1650,715),OR=(1698,735)),
291:dict(T=(1292,565),SL=(1268,640),GL=(1180,650),PL=(1125,602),ML=(1087,570),SR=(Q,1350,598),GR=(1444,585),PR=(1457,512),MR=(1480,455),AL=(1392,738),KL=(1430,880),CL=(1492,835),OL=(1525,862),AR=(1448,695),KR=(1495,632),CR=(1580,650),OR=(1620,668)),
294:dict(T=(1250,575),SL=(1230,640),GL=(1145,650),PL=(1080,602),ML=(1048,570),SR=(Q,1310,598),GR=(1412,588),PR=(1420,510),MR=(1432,450),AL=(1370,745),KL=(1425,862),CL=(1500,925),OL=(1535,942),AR=(1428,690),KR=(1476,688),CR=(1545,632),OR=(1578,610)),
297:dict(T=(1205,575),SL=(1195,632),GL=(1100,635),PL=(1035,610),ML=(990,562),SR=(Q,1262,600),GR=(1345,570),PR=(1357,490),MR=(1370,440),AL=(1330,730),KL=(1420,830),CL=(1530,900),OL=(1572,925),AR=(1382,692),KR=(1480,702),CR=(1570,662),OR=(1612,650)),
300:dict(T=(1155,570),SL=(1150,632),GL=(1060,630),PL=(980,606),ML=(935,562),SR=(Q,1205,600),GR=(1290,565),PR=(1310,490),MR=(1323,437),AL=(1285,728),KL=(1400,792),CL=(1520,860),OL=(1590,888),AR=(1335,690),KR=(1460,712),CR=(1548,726),OR=(1608,730)),
303:dict(T=(1095,565),SL=(1088,628),GL=(1000,625),PL=(920,605),ML=(878,572),SR=(Q,1150,600),GR=(1238,569),PR=(1254,490),MR=(1262,438),AL=(1230,722),KL=(1350,790),CL=(1482,812),OL=(1545,832),AR=(1280,683),KR=(1400,726),CR=(1500,742),OR=(1555,752)),
306:dict(T=(1058,565),SL=(1052,626),GL=(960,625),PL=(888,605),ML=(848,575),SR=(Q,1110,600),GR=(1203,567),PR=(1202,490),MR=(1207,440),AL=(1195,722),KL=(1310,790),CL=(1445,792),OL=(1535,785),AR=(1240,682),KR=(1370,735),CR=(1482,737),OR=(1540,765)),
}
def _p(z):
    x,y=z[-2:]; w=((x-XR)*K,(y-YR)*K); return ('?',)+w if z[0]=='?' else w
CHIAVI={f-F0:{n:_p(z) for n,z in c.items()} for f,c in _C.items()}
GIRO={0:(-90,0,0),24:(-90,0,0)}
def _b(su,rollio):      # testa a sinistra; rollio: + la spalla sinistra più su, - la destra (quella del braccio alto)
    a,e,r=np.radians((180,su,rollio)); h=np.array([np.cos(a)*np.cos(e),np.sin(e),-np.sin(a)*np.cos(e)]); d=np.cross(h,[0,1,0]); d/=np.linalg.norm(d); u=np.cross(d,h)
    return tuple(h),tuple(np.cos(r)*d-np.sin(r)*u)
_su={0:(33,-12),6:(36,-12),12:(34,-12),18:(32,-12),24:(33,-12)}
BUSTO=({i:_b(s,r) for i,(s,r) in _su.items()},{i:_b(s*.9,r*.3) for i,(s,r) in _su.items()}); PESO_BUSTO=1.; PESO_ROLLIO=5.
ALZA_TESTA={0:4,24:4}; AVANTI={0:0,24:0}
PALMO_S={0:((-.5,-.8,0),.35),24:((-.5,-.8,0),.35)}; PALMO_D={0:((-.8,-.3,0),.35),24:((-.8,-.3,0),.35)}; DITA_D={0:((0,1,0),0),24:((0,1,0),0)}
POLSO=dict(l=(-.45,.45),r=(-.45,.45))
PIEGA_S={0:0}; PIEGA_D={0:0}
GIN_AV=-1.; STACCO=-100
LISCIO=10.
PESO_TESTA=(8.,8.)
COMPATTO=(0.,0.)
fr=lambda d:{f-F0:v for f,v in d.items()}
# quanto ginocchia e piedi si aprono di lato, che di fianco non si vede: rana, larghi quando i talloni sono raccolti, chiusi a gambe lunghe
FONDO_F=dict(KL=fr({282:(.16,1.5),288:(.28,1.5),292:(.34,1.5),297:(.24,1.5),303:(.15,1.5),306:(.16,1.5)}),KR=fr({282:(-.16,1.5),288:(-.28,1.5),292:(-.34,1.5),297:(-.24,1.5),303:(-.15,1.5),306:(-.16,1.5)}),
CL=fr({282:(.12,1.),288:(.26,1.),293:(.42,1.),297:(.30,1.),303:(.11,1.),306:(.12,1.)}),CR=fr({282:(-.12,1.),288:(-.26,1.),293:(-.42,1.),297:(-.30,1.),303:(-.11,1.),306:(-.12,1.)}))
LIMITI=dict(apre=.80)
LARGHE=dict(coscia=40,stinco=26,piede=18,busto=54,braccio=20)
