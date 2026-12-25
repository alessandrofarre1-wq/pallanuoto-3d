# c4 da 16,29 a 18,62 s: IL CAMBIO DI LATO DEL MARCATORE, visto da dietro. Tiene (sul fianco destro, braccio sinistro alto), raccoglie le ginocchia, bracciata a
# stile libero sopra l'acqua, passa disteso quasi a pancia sotto, gira a ginocchia raccolte guardando il campo, tiene dall'altra parte (sul fianco sinistro, braccio destro alto).
import numpy as np
K,XR,YR,F0=1.9,300.,200.,477
OX,OY,D,Y0,S0=525.,108.,9.,130,362.
PESO_S,PESO_K,K0=6000.,2000.,1.08
Q='?'
_C={
477:dict(T=(536,229),AR=(464,314),AL=(444,298),KR=(483,396),CR=(415,450),OR=(423,495),KL=(407,322),CL=(325,292),OL=(311,282),SR=(563,277),GR=(590,287),PR=(637,292),SL=(Q,547,256)),
480:dict(T=(540,225),AR=(466,318),AL=(449,302),KR=(509,394),CR=(416,413),OR=(414,447),KL=(404,303),CL=(332,313),OL=(318,318),SR=(561,277),GR=(595,292),PR=(634,304),SL=(Q,549,255)),
483:dict(T=(559,216),AR=(463,318),AL=(448,298),KR=(508,392),CR=(436,359),OR=(418,403),KL=(397,294),CL=(366,308),OL=(360,322),SR=(566,277),GR=(590,298),PR=(623,308),SL=(Q,560,252)),
486:dict(T=(576,211),AR=(467,305),AL=(450,285),KR=(495,400),CR=(446,344),OR=(431,379),CL=(Q,403,292),OL=(388,300),SR=(580,277),GR=(594,304),PR=(Q,625,309),GL=(518,230),PL=(Q,470,222)),
489:dict(T=(610,204),AR=(490,294),AL=(474,277),KR=(480,389),CR=(410,389),OR=(406,428),KL=(Q,449,313),CL=(379,295),OL=(367,297),SR=(612,264),GR=(Q,614,293),GL=(Q,578,224)),
492:dict(T=(Q,645,206),AR=(549,283),AL=(527,274),KR=(483,348),CR=(409,420),OR=(417,463),KL=(487,305),CL=(393,303),OL=(376,326),GR=(Q,597,301),PR=(604,333)),
495:dict(T=(702,203),AR=(595,293),AL=(Q,582,282),KR=(512,326),CR=(456,396),OR=(450,436),KL=(Q,498,315),CL=(439,296),OL=(411,293),SL=(716,270),GL=(752,304),PL=(797,328),GR=(Q,702,301),PR=(Q,707,326)),
498:dict(T=(706,203),AR=(625,290),AL=(Q,618,284),KR=(537,315),CR=(442,337),OR=(426,349),KL=(Q,554,326),CL=(Q,470,343),SL=(711,273),GL=(697,307),PL=(725,325),GR=(Q,716,231)),
501:dict(T=(734,203),AR=(676,288),AL=(Q,670,282),KR=(585,302),CR=(488,297),OR=(469,301),KL=(Q,592,316),CL=(522,330),OL=(Q,490,366),PL=(Q,673,326)),
504:dict(T=(741,212),AR=(703,290),AL=(Q,697,284),KR=(621,289),CR=(537,296),OR=(512,303),KL=(Q,624,301),CL=(554,306),OL=(Q,515,319)),
507:dict(T=(739,233),AR=(Q,752,292),AL=(Q,745,288),KR=(Q,702,324),CR=(649,304),CL=(Q,638,273)),
510:dict(T=(734,237),AR=(Q,762,290),AL=(Q,752,290),KR=(759,350),KL=(Q,748,346),CR=(Q,697,293)),
513:dict(T=(730,232),AR=(Q,782,290),AL=(Q,770,300),KL=(Q,800,360),CL=(Q,730,322)),
516:dict(T=(700,225),AR=(Q,780,296),AL=(Q,762,312),KL=(Q,801,350)),
519:dict(T=(683,228),AR=(Q,775,298),AL=(755,316),KL=(799,356),CL=(Q,819,313)),
522:dict(T=(672,226),AR=(Q,778,298),AL=(762,318),KL=(799,384),CL=(Q,828,328)),
525:dict(T=(672,222),AR=(Q,784,300),AL=(772,321),KL=(802,394),CL=(Q,827,337),KR=(Q,830,300),PL=(590,282),GL=(Q,660,288)),
528:dict(T=(680,219),AR=(Q,785,301),AL=(777,321),KL=(808,396),CL=(Q,824,362),KR=(Q,832,300),CR=(Q,895,305),SR=(703,238),GR=(Q,736,239),PL=(Q,588,282),GL=(Q,654,284)),
531:dict(T=(685,212),AR=(Q,785,294),AL=(779,313),KL=(808,394),CL=(Q,831,433),KR=(Q,832,295),CR=(Q,900,302),SR=(710,238),GR=(745,238),PR=(775,231),PL=(584,282),GL=(650,277)),
534:dict(T=(691,216),AR=(Q,792,288),AL=(788,306),KL=(784,381),CL=(827,435),OL=(832,478),KR=(Q,836,292),CR=(Q,905,300),SR=(716,240),GR=(751,235),PR=(779,213),PL=(596,284),GL=(656,269)),
}
def _p(z): x,y=z[-2:]; w=((x-XR)*K,(y-YR)*K); return ('?',)+w if z[0]=='?' else w
CHIAVI={f-F0:{n:_p(z) for n,z in c.items()} for f,c in _C.items()}
fr=lambda d:{f-F0:v for f,v in d.items()}
GIRO=fr({477:(150,0,0),489:(125,0,0),498:(110,0,0),507:(165,0,0),516:(205,0,0),534:(205,0,0)})
# verso della testa nel piano (x a destra, y in alto, z verso la camera) e rollio: + sul fianco destro, - sul sinistro
def _b(yaw,su,rollio):      # yaw 0 = testa a destra, 90 = testa lontano dalla camera, 180 = testa a sinistra
    a,e,r=np.radians((yaw,su,rollio)); h=np.array([np.cos(a)*np.cos(e),np.sin(e),-np.sin(a)*np.cos(e)]); d=np.cross(h,[0,1,0]); d/=np.linalg.norm(d); u=np.cross(d,h)
    return tuple(h),tuple(np.cos(r)*d-np.sin(r)*u)
_P={477:(0,22,45),483:(0,22,45),486:(0,20,42),489:(0,12,35),492:(0,10,-5),495:(0,10,-42),498:(0,12,-42),501:(3,10,-28),504:(15,12,-20),507:(50,22,-10),510:(90,30,-8),513:(125,32,-15),516:(150,28,-28),519:(168,25,-40),525:(178,24,-45),534:(180,22,-45)}
_I=lambda f: tuple(np.interp(f,sorted(_P),[_P[k][j] for k in sorted(_P)]) for j in range(3))
_t={f-F0:_b(*_I(f)) for f in range(477,535)}
BUSTO=(_t,_t); PESO_BUSTO=2.
ALZA_TESTA={0:0,60:0}; AVANTI={0:0,60:0}
GIU=(0,-.95,-.3)
PALMO_S={0:(GIU,.2),60:(GIU,.2)}; PALMO_D={0:(GIU,.2),60:(GIU,.2)}; DITA_D={0:((1,0,0),0),60:((1,0,0),0)}
POLSO=dict(l=(-.35,.45),r=(-.45,.35))
PIEGA_S={0:0}; PIEGA_D={0:0}
GIN_AV=-1.; STACCO=-100
LISCIO=12.
SC=205.
LARGHE=dict(coscia=80,stinco=56,piede=38,busto=120,braccio=40)
def _z():      # le cosce vanno verso il petto (lontano dalla camera), gli stinchi tornano indietro
    f=sorted(_C); o={}
    for l in 'RL':
        kz={};cz={}; h=.05 if l=='R' else -.05
        for k in f:
            c=_C[k]; s=1 if k<516 else -1
            if 'A'+l not in c or 'K'+l not in c or 501<k<519: continue
            A,G=(np.array(c[n+l][-2:]) for n in 'AK'); u=np.linalg.norm(G-A)/SC; kz[k-F0]=(h*s-float(np.sqrt(max(.42**2-u*u,.02**2))),30.)
            if 'C'+l in c: u=np.linalg.norm(np.array(c['C'+l][-2:])-G)/SC; cz[k-F0]=(kz[k-F0][0]+float(np.sqrt(max(.389**2-u*u,0))),20.)
        o['K'+l]=kz; o['C'+l]=cz
    return o
FONDO_F=_z()
