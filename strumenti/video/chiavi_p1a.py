# primo video del portiere (29/12), 4,15-5,45 s: USCITA A DUE MANI, di fianco a pelo d'acqua, testa a destra. Seduto basso con le mani avanti sott'acqua; le gambe spingono una
# dopo l'altra finché sono dritte, il busto esce fino al costume, le mani escono davanti al petto e salgono insieme davanti alla testa; poi ricade avanti e raccoglie le ginocchia.
# La registrazione ha fotogrammi a distanze diverse: prepara_portiere.py li riprende a 24 al secondo (T0). Sopra, il pelo dell'acqua di chi si allena sta a y=570; sotto comincia a 592.
import numpy as np
K,XR,YR=.65,442.,180.
T0,T1=4.15,5.45
OX,OY,D,Y0,S0=525.,253.,8.,262,227.
PESO_S,PESO_K,K0=400.,60.,1.08
SALTO_Y=(570,592)
Q='?'
# tempo (s): punti
_C={
4.19:dict(T=(1240,447),SR=(1202,598),GR=(1290,690),PR=(1385,697),MR=(1465,705),AR=(1148,760),KR=(1300,748),CR=(1197,880),OR=(1240,906),KL=(Q,1235,800),CL=(1130,840),OL=(1145,890)),
4.30:dict(T=(1240,432),SR=(1212,585),GR=(1298,690),PR=(1390,697),MR=(1462,705),AR=(1150,745),KR=(1262,728),CR=(1215,865),OR=(1268,903),KL=(1298,798),CL=(1150,818),OL=(1108,830)),
4.42:dict(T=(1235,410),SR=(1222,545),GR=(1285,665),PR=(1342,700),MR=(1378,724),AR=(1160,735),KR=(1255,728),CR=(1155,825),OR=(Q,1165,870),KL=(1270,825),CL=(1190,897),OL=(1122,935)),
4.52:dict(T=(1225,382),SR=(1232,475),GR=(1262,598),PR=(Q,1298,665),MR=(Q,1312,712),AR=(1172,695),KR=(1305,738),CR=(1150,795),OR=(1120,828),KL=(1228,830),CL=(1205,965),OL=(1220,1015)),
4.65:dict(T=(1210,342),SR=(1222,438),GR=(1290,478),PR=(Q,1345,462),MR=(Q,1372,462),AR=(1188,668),KR=(1258,808),CR=(1165,890),OR=(1122,908),KL=(1222,815),CL=(1208,960),OL=(1220,1028)),
4.73:dict(T=(1208,332),SR=(1217,428),GR=(1315,427),PR=(1333,350),MR=(1348,310),AR=(1190,668),KR=(1236,812),CR=(1195,945),OR=(1214,1028),KL=(1222,812),CL=(1190,962),OL=(1200,1036)),
4.78:dict(T=(1220,330),SR=(1218,420),GR=(1338,395),PR=(1330,285),MR=(1332,220),AR=(1190,670),KR=(1228,812),CR=(1192,955),OR=(1212,1030),KL=(1222,812),CL=(1188,965),OL=(1195,1040)),
4.82:dict(T=(1228,332),SR=(1226,420),GR=(1345,376),PR=(1340,267),MR=(1342,200),AR=(1190,672),KR=(1232,815),CR=(1192,955),OR=(1222,1028),KL=(1226,815),CL=(1182,972),OL=(1172,1050)),
4.90:dict(T=(1235,333),SR=(1232,420),GR=(1350,372),PR=(1418,272),MR=(1445,212),AR=(1186,676),KR=(1252,828),CR=(1188,952),OR=(1215,1010),KL=(1246,830),CL=(1168,965),OL=(1142,1040)),
4.94:dict(T=(1238,338),SR=(1236,428),GR=(1362,404),PR=(1440,312),MR=(1476,268),AR=(1185,675),KR=(1272,830),CR=(1182,930),OR=(1202,1000),KL=(1264,832),CL=(1160,948),OL=(1130,1028)),
4.98:dict(T=(1238,345),SR=(1240,447),GR=(1358,456),PR=(1432,374),MR=(1476,330),AR=(1182,680),KR=(1280,828),CR=(1185,915),OR=(1195,985),KL=(1272,830),CL=(1155,930),OL=(1130,1020)),
5.07:dict(T=(1250,365),SR=(1264,490),GR=(1338,542),PR=(1430,502),MR=(1486,480),AR=(1182,702),KR=(1296,830),CR=(1180,900),OR=(1172,985),KL=(1290,832),CL=(1160,905),OL=(1128,978)),
5.12:dict(T=(1285,410),SR=(1270,555),GR=(1352,662),PR=(1435,662),MR=(Q,1495,642),AR=(1186,732),KR=(1316,842),CR=(1190,880),OR=(1175,962),KL=(1308,846),CL=(1158,865),OL=(1132,930)),
5.17:dict(T=(1285,418),SR=(1270,562),GR=(1350,672),PR=(1440,680),MR=(Q,1500,660),AR=(1190,742),KR=(1308,848),CR=(1182,880),OR=(1165,962),KL=(1304,852),CL=(1152,868),OL=(1130,932)),
5.22:dict(T=(1280,435),SR=(1265,592),GR=(1342,690),PR=(1425,697),MR=(Q,1490,690),AR=(1170,760),KR=(1284,772),CR=(1165,872),OR=(1168,945),KL=(1310,856),CL=(1145,862),OL=(1120,908)),
5.32:dict(T=(1285,470),SR=(1256,602),GR=(1342,697),PR=(1432,707),MR=(Q,1500,700),AR=(1174,782),KR=(1298,775),CR=(1155,850),OR=(1140,905),KL=(1302,878),CL=(1172,898),OL=(1120,905)),
5.42:dict(T=(1290,495),SR=(1258,612),GR=(1350,714),PR=(1435,722),MR=(Q,1505,710),AR=(1170,798),KR=(1312,812),CR=(1150,855),OR=(1142,900),KL=(1285,890),CL=(1220,952),OL=(Q,1210,985)),
}
def _p(z):
    x,y=z[-2:]; y=y-(SALTO_Y[1]-SALTO_Y[0]) if y>=SALTO_Y[1] else y; w=((x-XR)*K,(y-YR)*K); return ('?',)+w if z[0]=='?' else w
ind=lambda t:int(round((t-T0)*24))
CHIAVI={}
for t,c in _C.items():
    c=dict(c); c['AL']=c['AR']      # il braccio di là fa lo stesso di quello di qua, tranne la profondità
    for a in 'SGPM':
        if a+'R' in c: c[a+'L']=(Q,)+tuple(c[a+'R'][-2:])
    CHIAVI[ind(t)]={n:_p(z) for n,z in c.items()}
fr=lambda d:{ind(t):v for t,v in d.items()}
GIRO={0:(90,90,90),31:(90,90,90)}
ALZA_TESTA=fr({4.19:0,4.62:0,4.77:12,4.92:8,5.07:0,5.42:0}); AVANTI={0:0,31:0}
GIU=(.1,-1,0)
# palmi: sott'acqua in giù, poi verso chi tira (avanti) mentre salgono, di nuovo in giù quando ricadono
PALMO_S=fr({4.19:(GIU,.3),4.55:(GIU,.3),4.69:((1,.1,0),.5),4.87:((1,-.1,0),.5),5.05:((.5,-1,0),.4),5.42:(GIU,.3)}); PALMO_D=PALMO_S; DITA_D={0:((1,0,0),0),31:((1,0,0),0)}
POLSO=dict(l=(-.35,.45),r=(-.45,.35))
PIEGA_S={0:0}; PIEGA_D={0:0}
GIN_AV=-1.; STACCO=-100
LISCIO=8.
PESO_TESTA=(8.,8.)
# di fianco non si vede quanto si aprono: le larghezze (m dalla mezzeria) vengono dallo stesso gesto visto dal campo (sesto video, 4,6-5,7 s, una scala di 185 pixel al metro):
# gomiti prima in fuori e alti, poi le mani escono unite davanti al viso e si aprono ai lati della testa; le gambe spingono larghe e si chiudono solo ricadendo
_G=((4.19,.27),(4.42,.32),(4.52,.39),(4.65,.38),(4.73,.33),(4.78,.29),(4.82,.28),(4.94,.30),(5.07,.30),(5.42,.28))
_P=((4.19,.27),(4.42,.24),(4.52,.18),(4.65,.10),(4.73,.11),(4.78,.14),(4.82,.23),(4.94,.26),(5.07,.27),(5.42,.28))
_K=((4.19,.26),(4.42,.30),(4.52,.34),(4.65,.31),(4.73,.29),(4.82,.25),(4.94,.20),(5.07,.20),(5.17,.26),(5.42,.28))
_A=((4.19,.24),(4.42,.36),(4.52,.52),(4.65,.55),(4.73,.50),(4.82,.37),(4.94,.28),(5.07,.24),(5.17,.24),(5.42,.24))
_z=lambda d,sg,w:fr({t:(sg*x,w) for t,x in d})
FONDO_F=dict(GR=_z(_G,1,4),GL=_z(_G,-1,4),PR=_z(_P,1,5),PL=_z(_P,-1,5),MR=_z(_P,1,3),ML=_z(_P,-1,3),KR=_z(_K,1,3),KL=_z(_K,-1,3),CR=_z(_A,1,2.5),CL=_z(_A,-1,2.5))
LIMITI=dict(apre=.86)
LARGHE=dict(coscia=62,stinco=42,piede=28,busto=80,braccio=34)
