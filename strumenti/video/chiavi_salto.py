# salto.mp4 da 10,97 a 13,36 s (fotogrammi 375-432): IL CAMBIO DI LATO DEL MARCATORE CON IL SALTO, ripreso a pelo d'acqua. Disteso sul fianco con la testa sul
# centroboa, raccoglie i talloni e si alza sul busto, gambata a rana e si lancia disteso a pancia sotto davanti al centroboa con le braccia avanti fuori dall'acqua,
# scivola, raccoglie le ginocchia girandosi e ributta le gambe dall'altra parte, disteso sull'altro fianco.
# La ripresa è a metà fra sopra e sotto: sopra, il pelo dell'acqua dei giocatori sta a y=282; sotto, comincia a y=300. I punti letti sott'acqua (y>=300) salgono di 18.
import numpy as np
K,XR,YR,F0=2.0,320.,190.,375
OX,OY,D,Y0,S0=525.,184.,8.,190,245.
PESO_S,PESO_K,K0=200.,30.,1.15
SALTO_Y=(282,300)
Q='?'
_C={
375:dict(T=(475,256),SL=(464,268),GL=(435,259),PL=(411,254),SR=(Q,470,278),GR=(Q,492,280),PR=(Q,510,280),AL=(404,303),AR=(408,311),KR=(Q,436,360),CR=(Q,410,412),KL=(Q,446,356),CL=(Q,450,415)),
381:dict(T=(505,230),SL=(490,243),GL=(466,210),PL=(Q,474,232),SR=(Q,498,256),GR=(Q,510,270),PR=(Q,522,278),AL=(420,280),AR=(424,281),KR=(Q,440,348),CR=(Q,412,368),KL=(Q,436,342),CL=(Q,408,360)),
384:dict(T=(523,229),SL=(504,242),GL=(498,207),PL=(Q,518,210),SR=(Q,512,254),GR=(Q,530,262),PR=(Q,545,262),AL=(430,280),AR=(434,281),KR=(Q,431,352),CR=(Q,402,392),KL=(Q,428,346),CL=(Q,396,384)),
387:dict(T=(549,230),SL=(519,247),GL=(Q,537,236),PL=(Q,556,238),SR=(Q,524,256),GR=(Q,545,256),PR=(Q,566,256),AL=(438,302),AR=(442,306),KR=(428,360),CR=(401,412),OR=(396,424),KL=(Q,436,356),CL=(Q,412,406)),
390:dict(T=(572,241),SL=(552,266),GL=(Q,568,270),PL=(Q,585,277),SR=(Q,554,272),GR=(Q,572,276),PR=(Q,590,280),AL=(474,302),AR=(478,306),KR=(432,346),CR=(393,390),OR=(376,409),KL=(416,321),CL=(361,341),OL=(Q,342,349)),
393:dict(T=(579,251),SL=(566,302),SR=(Q,568,308),GL=(Q,590,280),PL=(Q,612,274),GR=(Q,594,281),PR=(Q,616,278),AL=(480,304),AR=(484,308),KL=(425,313),CL=(367,322),OL=(Q,350,326),KR=(430,332),CR=(378,357),OR=(354,369)),
399:dict(T=(594,261),SL=(Q,596,310),SR=(Q,598,316),GR=(Q,612,332),PR=(624,348),GL=(Q,616,328),PL=(Q,630,340),AL=(520,318),AR=(524,322),KL=(464,325),CL=(406,328),OL=(Q,388,330),KR=(Q,470,350),CR=(Q,442,405)),
405:dict(T=(608,273),SL=(Q,614,308),SR=(Q,618,314),GL=(Q,630,330),PL=(Q,650,345),AL=(557,336),AR=(561,341),KL=(Q,500,366),CL=(Q,446,350),OL=(Q,421,346),KR=(Q,505,374),CR=(Q,440,400),OR=(Q,413,415)),
411:dict(T=(588,269),SL=(Q,596,302),SR=(Q,606,306),GR=(Q,656,328),PR=(698,346),AL=(Q,572,344),AR=(Q,578,348),KL=(Q,512,335),CL=(Q,520,390),KR=(Q,552,368),CR=(Q,555,415)),
417:dict(T=(563,265),SL=(Q,572,300),SR=(Q,586,302),AL=(Q,586,344),AR=(Q,592,346),KR=(Q,575,385),CR=(Q,580,435),KL=(Q,548,372),CL=(Q,540,418)),
423:dict(T=(545,247),SR=(563,270),GR=(594,272),PR=(626,274),SL=(Q,558,281),AL=(592,342),AR=(596,338),KL=(556,384),CL=(519,428),OL=(507,442),KR=(650,372),CR=(Q,690,408)),
432:dict(T=(528,247),SR=(549,270),GR=(559,246),PR=(Q,520,268),SL=(Q,545,281),AL=(589,318),AR=(593,314),KR=(622,358),CR=(645,408),OR=(Q,650,420),KL=(Q,566,378),CL=(Q,552,398)),
}
# la punta del piede dove non si legge: in fila con lo stinco (piede disteso), come dubbia
for _c in _C.values():
    for _l in 'RL':
        if 'C'+_l in _c and 'K'+_l in _c and 'O'+_l not in _c:
            _a,_k=np.array(_c['C'+_l][-2:],float),np.array(_c['K'+_l][-2:],float); _o=_a+(_a-_k)/np.linalg.norm(_a-_k)*22; _c['O'+_l]=(Q,float(_o[0]),float(_o[1]))
def _p(z):
    x,y=z[-2:]; y=y-(SALTO_Y[1]-SALTO_Y[0]) if y>=SALTO_Y[1] else y; w=((x-XR)*K,(y-YR)*K); return ('?',)+w if z[0]=='?' else w
CHIAVI={f-F0:{n:_p(z) for n,z in c.items()} for f,c in _C.items()}
fr=lambda d:{f-F0:v for f,v in d.items()}
# dove guarda (0 = verso la camera, 90 = a destra, 180 = lontano dalla camera)
GIRO=fr({375:(120,0,0),387:(95,0,0),399:(90,0,0),405:(110,0,0),411:(180,0,0),417:(230,0,0),423:(250,0,0),432:(250,0,0)})
def _b(yaw,su,rollio):      # yaw 0 = testa a destra, 90 = testa lontano dalla camera, 180 = testa a sinistra; rollio: + sul fianco destro, - sul sinistro
    a,e,r=np.radians((yaw,su,rollio)); h=np.array([np.cos(a)*np.cos(e),np.sin(e),-np.sin(a)*np.cos(e)]); d=np.cross(h,[0,1,0]); d/=np.linalg.norm(d); u=np.cross(d,h)
    return tuple(h),tuple(np.cos(r)*d-np.sin(r)*u)
_P={375:(0,26,45),381:(0,30,35),384:(0,30,22),387:(0,25,8),390:(0,10,0),393:(0,2,0),399:(0,8,0),405:(20,30,-5),411:(90,65,-15),417:(150,68,-30),423:(175,50,-42),432:(180,32,-45)}
_I=lambda f: tuple(np.interp(f,sorted(_P),[_P[k][j] for k in sorted(_P)]) for j in range(3))
_t={f-F0:_b(*_I(f)) for f in range(375,433)}
BUSTO=(_t,_t); PESO_BUSTO=3.; PESO_ROLLIO=1.5
ALZA_TESTA={0:0,9:-8,15:-22,24:-18,36:0,57:0}; AVANTI={0:0,60:0}
GIU=(0,-.95,-.3)
PALMO_S={0:(GIU,.2),60:(GIU,.2)}; PALMO_D={0:(GIU,.2),60:(GIU,.2)}; DITA_D={0:((1,0,0),0),60:((1,0,0),0)}
POLSO=dict(l=(-.35,.45),r=(-.45,.35))
PIEGA_S={0:0}; PIEGA_D={0:0}
GIN_AV=-1.; STACCO=-100
LISCIO=14.
PESO_TESTA=(8.,5.)
COMPATTO=(4.,2.)
LARGHE=dict(coscia=54,stinco=38,piede=26,busto=80,braccio=27)
