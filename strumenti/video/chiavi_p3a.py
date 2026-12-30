# terzo video del portiere (29/12), 4,37-6,04 s: TUFFO SULLA PALOMBELLA, visto dal campo. Scivola indietro e di lato verso la sua sinistra (a destra nell'immagine) disteso sul
# fianco con il petto al campo; il braccio dall'altra parte (destro) esce dall'acqua dietro, passa sopra la testa e nell'ultimo tratto si allunga sopra la traversa; ricade a pancia sotto.
import numpy as np
K,XR,YR=1.6,272.,118.
T0,T1=4.37,6.04
OX,OY,D,Y0,S0=525.,266.,8.,288,300.
PESO_S,PESO_K,K0=600.,60.,1.10
SALTO_Y=(284,297)
RIT=(130,960); BLU=165
Q='?'
_C={
4.37:dict(T=(452,208),SL=(490,264),SR=(Q,470,270),GL=(Q,503,300),PL=(Q,470,345),GR=(Q,430,330),PR=(Q,398,350),AL=(495,362),AR=(Q,480,362),KL=(Q,464,388),CL=(515,441),OL=(531,457),KR=(Q,432,365),CR=(Q,405,402),OR=(Q,391,421)),
4.54:dict(T=(472,203),SL=(510,258),SR=(Q,478,264),GL=(551,268),PL=(Q,540,300),GR=(Q,440,290),PR=(Q,405,300),AL=(505,350),AR=(482,350),KL=(Q,511,396),CL=(493,441),OL=(475,462),KR=(Q,435,360),CR=(395,370),OR=(Q,372,380)),
4.70:dict(T=(535,207),SL=(560,260),SR=(492,266),GL=(620,275),PL=(665,281),ML=(Q,695,285),GR=(435,278),PR=(Q,392,284),AL=(512,348),AR=(488,348),KL=(Q,518,392),CL=(512,432),OL=(506,449),KR=(432,358),CR=(396,372),OR=(380,385)),
4.82:dict(T=(583,210),SL=(Q,608,264),SR=(550,260),GL=(656,277),PL=(Q,700,283),ML=(Q,725,286),GR=(499,247),PR=(466,228),MR=(Q,443,224),AL=(528,343),AR=(505,338),KL=(491,395),CL=(505,440),OL=(515,472),KR=(442,355),CR=(397,372),OR=(Q,378,386)),
4.95:dict(T=(628,217),SL=(Q,642,278),SR=(597,250),GL=(Q,690,314),PL=(Q,738,325),ML=(Q,765,332),GR=(546,215),PR=(586,184),MR=(592,163),AL=(548,348),AR=(530,336),KL=(510,402),CL=(478,460),OL=(460,500),KR=(446,350),CR=(402,394),OR=(384,416)),
5.07:dict(T=(663,218),SL=(Q,674,280),SR=(636,250),GL=(730,336),PL=(775,354),ML=(797,360),GR=(622,203),PR=(655,165),MR=(666,143),AL=(578,350),AR=(560,336),KL=(530,404),CL=(470,460),OL=(425,486),KR=(486,364),CR=(425,400),OR=(402,419)),
5.20:dict(T=(690,222),SL=(Q,698,288),SR=(662,255),GL=(724,356),PL=(Q,750,385),ML=(Q,766,406),GR=(663,200),PR=(697,150),MR=(706,123),AL=(612,353),AR=(594,338),KL=(555,398),CL=(470,440),OL=(424,466),KR=(520,368),CR=(445,405),OR=(417,426)),
5.32:dict(T=(Q,725,228),SL=(Q,722,302),SR=(710,265),GL=(696,362),PL=(Q,700,396),GR=(716,214),PR=(743,155),MR=(756,127),AL=(640,360),AR=(624,346),KL=(570,396),CL=(480,416),OL=(449,441),KR=(560,374),CR=(470,396),OR=(439,413)),
5.45:dict(T=(Q,726,235),SL=(Q,735,312),SR=(728,268),GL=(675,368),PL=(667,404),GR=(741,215),PR=(763,160),MR=(773,134),AL=(658,362),AR=(646,346),KL=(590,396),CL=(500,415),OL=(462,433),KR=(580,378),CR=(480,395),OR=(444,409)),
5.57:dict(T=(770,240),SL=(Q,765,316),SR=(Q,780,288),GL=(Q,752,366),GR=(804,242),PR=(816,214),MR=(Q,824,205),AL=(674,362),AR=(667,347),KL=(600,401),CL=(515,411),OL=(477,426),KR=(590,380),CR=(500,386),OR=(459,401)),
5.74:dict(T=(Q,792,262),SL=(Q,775,322),SR=(Q,778,306),GR=(Q,815,296),PR=(Q,850,300),GL=(Q,770,370),PL=(Q,775,405),AL=(690,362),AR=(682,348),KL=(622,412),CL=(532,406),OL=(499,406),KR=(610,375),CR=(526,370),OR=(484,381)),
5.90:dict(T=(Q,802,262),SL=(Q,790,328),SR=(Q,788,318),GR=(Q,825,330),PR=(Q,860,345),GL=(Q,800,375),PL=(Q,825,400),AL=(704,350),AR=(697,340),KL=(645,436),CL=(585,405),OL=(546,391),KR=(628,385),CR=(552,351),OR=(512,344)),
6.04:dict(T=(Q,800,258),SL=(Q,790,330),SR=(Q,788,322),GR=(Q,825,340),PR=(Q,862,350),GL=(Q,800,375),PL=(Q,830,395),AL=(718,356),AR=(712,346),KL=(657,447),CL=(602,402),OL=(Q,578,380),KR=(630,386),CR=(560,347),OR=(524,331)),
}
for _c in _C.values():      # la mano dove non si legge: in fila con l'avambraccio, come dubbia
    for _l in 'RL':
        if 'M'+_l not in _c and 'P'+_l in _c:
            _g,_h=np.array(_c['G'+_l][-2:],float),np.array(_c['P'+_l][-2:],float); _d=_h+(_h-_g)/max(1.,np.linalg.norm(_h-_g))*25; _c['M'+_l]=(Q,float(_d[0]),float(_d[1]))
def _p(z):
    x,y=z[-2:]; y=y-(SALTO_Y[1]-SALTO_Y[0]) if y>=SALTO_Y[1] else y; w=((x-XR)*K,(y-YR)*K); return ('?',)+w if z[0]=='?' else w
ind=lambda t:int(round((t-T0)*24))
CHIAVI={ind(t):{n:_p(z) for n,z in c.items()} for t,c in _C.items()}
fr=lambda d:{ind(t):v for t,v in d.items()}
# testa: 0 guarda il campo (la camera), 90 a destra, -90 a sinistra
GIRO=fr({4.37:(-70,0,0),4.54:(-25,0,0),4.70:(5,0,0),4.95:(15,0,0),5.20:(20,0,0),5.32:(45,0,0),5.45:(70,0,0),5.57:(90,0,0),6.04:(90,0,0)})
def _b(yaw,su,rollio):      # yaw 0 = testa a destra; su = quanto il busto è dritto; rollio: -180 petto a sinistra, -90 petto al campo, 0 a pancia sotto
    a,e,r=np.radians((yaw,su,rollio)); h=np.array([np.cos(a)*np.cos(e),np.sin(e),-np.sin(a)*np.cos(e)]); d=np.cross(h,[0,1,0]); d/=np.linalg.norm(d); u=np.cross(d,h)
    return tuple(h),tuple(np.cos(r)*d-np.sin(r)*u)
_P={4.37:(0,82,-165),4.54:(0,82,-125),4.70:(0,68,-92),4.82:(0,46,-88),4.95:(0,36,-88),5.07:(0,34,-86),5.20:(0,30,-82),5.32:(0,30,-64),5.45:(0,30,-42),5.57:(0,28,-14),5.74:(0,24,0),5.90:(0,16,0),6.04:(0,18,0)}
_I=lambda t: tuple(np.interp(t,sorted(_P),[_P[k][j] for k in sorted(_P)]) for j in range(3))
_t={i:_b(*_I(T0+i/24)) for i in range(int(round((T1-T0)*24))+1)}
BUSTO=(_t,_t); PESO_BUSTO=3.; PESO_ROLLIO=2.
ALZA_TESTA=fr({4.37:0,4.82:8,5.20:12,5.45:5,6.04:0}); AVANTI={0:0,41:0}
GIU=(.1,-1,0)
# la mano che incrocia ha il palmo verso la palla (il campo) e le dita lunghe; l'altra spinge in giù sull'acqua
PALMO_D=fr({4.37:(GIU,.2),4.82:((0,-.3,1),.3),5.07:((0,0,1),.4),5.45:((.2,-.2,1),.4),5.74:(GIU,.2),6.04:(GIU,.2)}); PALMO_S={0:(GIU,.3),41:(GIU,.3)}; DITA_D={0:((1,0,0),0),41:((1,0,0),0)}
POLSO=dict(l=(-.35,.45),r=(-.45,.35))
PIEGA_S={0:0}; PIEGA_D={0:0}
GIN_AV=-1.; STACCO=-100
LISCIO=9.
PESO_TESTA=(8.,4.)
COMPATTO=(2.,1.)
LIMITI=dict(apre=.86)
LARGHE=dict(coscia=68,stinco=44,piede=30,busto=92,braccio=34)
