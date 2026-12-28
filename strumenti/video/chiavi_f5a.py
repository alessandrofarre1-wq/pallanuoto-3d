# quinto video della difesa (28/12), 0,4-1,2 s (fotogrammi 24-48): SALTO IN AVANTI per intercettare la palla, ripreso di fianco a pelo d'acqua, testa a sinistra.
# 24-27 ginocchia raccolte e aperte, il braccio di chi guarda (sinistro) passa sopra l'acqua, l'altro spinge l'acqua in giù; 30-34 gambata a rana, il corpo esce a 35-40 gradi; 34-38 tutto
# disteso, braccio alto, testa fuori fino alle spalle; 40-44 ricade in avanti sul braccio; 44-48 raccoglie di nuovo le ginocchia. Sinistra = dalla parte di chi guarda.
import numpy as np
K,XR,YR,F0=1.4,45.,150.,24
OX,OY,D,Y0,S0=525.,201.,8.,207,252.
PESO_S,PESO_K,K0=120.,30.,1.04
Q='?'
_C={
24:dict(T=(487,285),SL=(503,307),GL=(553,290),PL=(540,262),ML=(535,246),AL=(558,331),KL=(562,362),CL=(638,342),OL=(657,345),AR=(552,337),KR=(Q,585,345),SR=(478,318),GR=(440,345),PR=(395,357),MR=(376,362),CR=(Q,628,352),OR=(Q,655,356)),
27:dict(T=(482,284),SL=(494,307),GL=(543,284),PL=(503,275),ML=(492,266),AL=(545,333),KL=(548,388),CL=(603,342),OL=(620,336),AR=(540,338),KR=(Q,572,385),SR=(468,319),GR=(436,358),PR=(396,384),MR=(380,394),CR=(Q,612,352),OR=(Q,633,334)),
30:dict(T=(462,281),SL=(473,293),GL=(478,270),PL=(428,262),ML=(420,246),AL=(524,330),KL=(556,406),CL=(612,372),OL=(626,352),AR=(518,335),KR=(Q,560,398),SR=(456,311),GR=(462,358),PR=(438,388),CR=(Q,614,364),OR=(Q,637,349)),
32:dict(T=(448,258),SL=(450,284),GL=(420,260),PL=(399,228),ML=(400,212),AL=(500,329),KL=(541,386),CL=(616,405),OL=(633,440),AR=(494,334),KR=(Q,552,384),SR=(Q,441,297),GR=(466,346),PR=(462,394),CR=(Q,612,398),OR=(Q,639,404)),
34:dict(T=(437,257),SL=(438,282),GL=(405,255),PL=(385,219),ML=(389,203),AL=(486,328),KL=(534,382),CL=(613,410),OL=(633,443),AR=(480,333),KR=(Q,545,378),SR=(Q,428,295),GR=(Q,466,346),PR=(Q,478,386),CR=(Q,604,402),OR=(Q,629,412)),
36:dict(T=(424,246),SL=(406,278),GL=(362,252),PL=(355,206),ML=(357,189),AL=(468,327),KL=(522,378),CL=(588,402),OL=(609,430),AR=(464,331),KR=(Q,535,368),SR=(Q,416,283),CR=(Q,586,388),OR=(Q,612,398)),
38:dict(T=(400,247),SL=(387,278),GL=(342,255),PL=(322,211),ML=(316,195),AL=(446,330),KL=(508,385),CL=(572,394),OL=(592,410),AR=(444,328),KR=(Q,520,368),CR=(Q,578,376),SR=(Q,398,276),GR=(Q,430,290),PR=(452,292),OR=(Q,605,379)),
40:dict(T=(371,255),SL=(361,282),GL=(306,265),PL=(262,243),ML=(246,235),AL=(432,336),KL=(485,392),CL=(560,393),OL=(589,408),AR=(434,328),KR=(506,360),CR=(570,358),OR=(596,374),SR=(Q,378,273),GR=(418,288),PR=(448,296)),
42:dict(T=(364,261),SL=(346,288),GL=(291,283),PL=(246,275),ML=(227,268),AL=(420,339),KL=(479,400),CL=(555,392),OL=(584,411),AR=(424,331),KR=(500,362),CR=(560,360),OR=(583,378),SR=(Q,366,275),GR=(405,281),PR=(440,295)),
44:dict(T=(343,272),SL=(338,310),GL=(285,304),PL=(233,308),ML=(213,312),AL=(417,341),KL=(465,410),CL=(530,388),OL=(563,398),AR=(423,331),KR=(494,350),CR=(Q,538,362),SR=(Q,356,297),GR=(410,289),PR=(456,288),OR=(Q,565,369)),
46:dict(T=(327,287),SL=(322,322),GL=(266,316),PL=(216,323),ML=(196,326),AL=(405,346),KL=(444,424),CL=(505,376),OL=(529,385),AR=(413,336),KR=(486,346),SR=(Q,342,302),GR=(403,288),PR=(438,278),CR=(Q,536,370),OR=(Q,561,382)),
48:dict(T=(323,292),SL=(306,331),GL=(250,333),PL=(196,338),ML=(176,342),AL=(400,349),KL=(426,430),CL=(463,366),OL=(497,372),AR=(410,338),KR=(478,346),SR=(Q,330,306),GR=(392,295),PR=(398,264),CR=(Q,512,382),OR=(Q,531,402)),
}
def _p(z):
    x,y=z[-2:]; w=((x-XR)*K,(y-YR)*K); return ('?',)+w if z[0]=='?' else w
CHIAVI={f-F0:{n:_p(z) for n,z in c.items()} for f,c in _C.items()}
fr=lambda d:{f-F0:v for f,v in d.items()}
GIRO=fr({24:(-90,0,0),48:(-90,0,0)})
def _b(yaw,su,rollio):      # yaw 180 = testa a sinistra; rollio: + sul fianco destro (la spalla del braccio alzato sta più su)
    a,e,r=np.radians((yaw,su,rollio)); h=np.array([np.cos(a)*np.cos(e),np.sin(e),-np.sin(a)*np.cos(e)]); d=np.cross(h,[0,1,0]); d/=np.linalg.norm(d); u=np.cross(d,h)
    return tuple(h),tuple(np.cos(r)*d-np.sin(r)*u)
_su=fr({24:(14,12),27:(16,14),30:(24,16),32:(36,16),34:(37,16),36:(40,14),38:(40,8),40:(36,2),42:(33,-2),44:(22,-8),46:(15,-12),48:(13,-14)})
BUSTO=({i:_b(180,s,r) for i,(s,r) in _su.items()},{i:_b(180,s*.85,r*.3) for i,(s,r) in _su.items()}); PESO_BUSTO=1.; PESO_ROLLIO=5.
ALZA_TESTA={0:6,24:6}; AVANTI={0:0,24:0}
PALMO_S=fr({24:((-.6,-.8,0),.2),36:((-.95,-.3,0),.35),42:((-.3,-.95,0),.35),48:((-.3,-.95,0),.35)}); PALMO_D={0:((-.3,-.9,0),.2),24:((-.3,-.9,0),.2)}; DITA_D={0:((-1,0,0),0),24:((-1,0,0),0)}
POLSO=dict(l=(-.35,.45),r=(-.45,.35))
PIEGA_S={0:0}; PIEGA_D={0:0}
GIN_AV=-1.; STACCO=-100
LISCIO=10.
PESO_TESTA=(8.,8.)
COMPATTO=(0.,0.)
# quanto ginocchia e piedi stanno verso la camera (+) o lontano: di fianco non si vede. Aperti quando raccoglie, vicini quando è disteso
FONDO_F=dict(KR=fr({24:(-.32,1.5),30:(-.3,1.5),34:(-.18,1.5),38:(-.15,1.5),42:(-.2,1.5),48:(-.32,1.5)}),KL=fr({24:(.32,1.5),30:(.3,1.5),34:(.18,1.5),38:(.15,1.5),42:(.2,1.5),48:(.32,1.5)}),
CR=fr({24:(-.26,1.5),30:(-.36,1.5),34:(-.2,3),36:(-.15,3.5),40:(-.13,3.5),44:(-.18,2.5),48:(-.26,1.5)}),CL=fr({24:(.26,1.5),30:(.36,1.5),34:(.2,3),36:(.15,3.5),40:(.13,3.5),44:(.18,2.5),48:(.26,1.5)}))
LIMITI=dict(apre=.80)
LARGHE=dict(coscia=52,stinco=32,piede=22,busto=70,braccio=26)
