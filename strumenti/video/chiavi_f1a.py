# primo video della difesa (28/12), 33,7-35,1 s (fotogrammi 840-873): CHI DIFENDE DISTESO SU CHI HA LA PALLA, ripreso di fianco a pelo d'acqua, testa a destra.
# Busto a circa 35 gradi dall'orizzontale, bacino alto, mano destra (dalla parte di chi guarda) sulla spalla dell'avversario, braccio sinistro teso fuori dall'acqua,
# un giro di gambe a rana alternata ogni 18-20 fotogrammi. Sopra e sotto l'acqua combaciano: nessuno spostamento.
import numpy as np
K,XR,YR,F0=1.4,100.,150.,840
OX,OY,D,Y0,S0=525.,206.,8.,212,248.
PESO_S,PESO_K,K0=120.,30.,1.08
Q='?'
_C={
840:dict(T=(390,263),SR=(401,302),GR=(436,325.5),PR=(471,312),AR=(325,354),KR=(292.5,408),CR=(227.5,375.5),OR=(Q,212,385),GL=(411,263),PL=(435,224),ML=(438,211),SL=(Q,402,293)),
843:dict(T=(395,263),SR=(402,302),GR=(442.5,325.5),PR=(478,312),AR=(327.5,355.5),KR=(297.5,412),CR=(251,362),OR=(231,369),GL=(412.5,264),PL=(436,224),ML=(439,211),SL=(Q,404,293),KL=(Q,345,376),CL=(Q,303,369),OL=(Q,288,375)),
846:dict(T=(397,265.5),SR=(404,302),GR=(449,325.5),PR=(484,311),AR=(332,354),KR=(303,409),CR=(262,362),OR=(244.5,367),GL=(421,262),PL=(439,226),ML=(443,212),SL=(Q,408,293),KL=(355,376),CL=(Q,307,352),OL=(290,352)),
849:dict(T=(405,263),SR=(409,303),GR=(451,325.5),PR=(487,311),AR=(335,355.5),KR=(302.5,410.5),CR=(245,387),OR=(Q,232,378),GL=(426,262),PL=(447.5,224),ML=(451,211),SL=(Q,412,293),KL=(354,391),CL=(309,361),OL=(290,352)),
852:dict(T=(414.5,262),SR=(425,302),GR=(458,324),PR=(Q,494,311),AR=(353,352),KR=(306,404),CR=(237,400.5),OR=(226,413),GL=(434.5,260.5),PL=(458,220.5),ML=(462,208),SL=(Q,424,293),CL=(Q,300,378),OL=(Q,280,377)),
855:dict(T=(419,260.5),SR=(435,302.5),GR=(468,324),PR=(Q,503,311),AR=(360.5,350.5),KR=(314,402),CR=(245.5,394),OR=(235.5,408),GL=(447,258),PL=(467,218),ML=(471,206),SL=(Q,434,292),CL=(Q,304,387)),
858:dict(T=(434,262),SR=(443,302),GR=(475,325.5),PR=(Q,510,311),AR=(365,353),KR=(327.5,407),CR=(260,375.5),OR=(241,394),GL=(453,260),PL=(472,221),ML=(477,208),SL=(Q,441,293),CL=(Q,307,391),OL=(Q,296,407)),
861:dict(T=(437,263),SR=(446,302.5),GR=(480.5,325.5),PR=(515,312),AR=(363,355.5),KR=(334,413),CR=(293,363),OR=(265.5,375.5),GL=(455.5,263),PL=(479,223),ML=(482,210),SL=(Q,447,293),CL=(Q,322,377)),
864:dict(T=(441,265.5),SR=(451,303),GR=(487,325.5),PR=(521,312),AR=(367,354),KR=(339.5,412),CR=(307,358),OR=(288,367),GL=(459.5,262),PL=(483,224),ML=(487,212),SL=(Q,452,293),KL=(395,372),CL=(338,353),OL=(322,360)),
867:dict(T=(444.5,265.5),SR=(455,302),GR=(489.5,320.5),PR=(524,308),AR=(373,354),KR=(344.5,410.5),CR=(297,370.5),OR=(284,381),GL=(463,260.5),PL=(487,222),ML=(489,210),SL=(Q,456,293),KL=(402,375),CL=(352,344),OL=(333,346)),
870:dict(T=(450,263),SR=(463,302),GR=(497.5,323),PR=(532,310),AR=(384,354),KR=(347.5,409),CR=(285,400),OR=(Q,274,410),GL=(471,258),PL=(492.5,220.5),ML=(496,207),SL=(Q,464,293),KL=(396,387),CL=(354,362),OL=(333,349)),
873:dict(T=(460,260.5),SR=(477,302),GR=(506,324),PR=(Q,541,311),AR=(402.5,350.5),KR=(360,405.5),CR=(290,398),OR=(280,411),GL=(484,258),PL=(504,220.5),ML=(508,208),SL=(Q,476,292),CL=(346,375),OL=(325,377)),
}
for c in _C.values(): c['AL']=('?',c['AR'][0]+3,c['AR'][1]-4)      # l'anca di là, coperta: quasi sopra quella di qua
def _p(z):
    x,y=z[-2:]; w=((x-XR)*K,(y-YR)*K); return ('?',)+w if z[0]=='?' else w
CHIAVI={f-F0:{n:_p(z) for n,z in c.items()} for f,c in _C.items()}
GIRO={0:(90,0,0),33:(90,0,0)}
def _b(yaw,su,rollio):      # yaw 0 = testa a destra; rollio: + sul fianco destro (la spalla del braccio alzato sta più su)
    a,e,r=np.radians((yaw,su,rollio)); h=np.array([np.cos(a)*np.cos(e),np.sin(e),-np.sin(a)*np.cos(e)]); d=np.cross(h,[0,1,0]); d/=np.linalg.norm(d); u=np.cross(d,h)
    return tuple(h),tuple(np.cos(r)*d-np.sin(r)*u)
BUSTO=({0:_b(0,38,14),33:_b(0,38,14)},{0:_b(0,28,4),33:_b(0,28,4)}); PESO_BUSTO=2.; PESO_ROLLIO=6.
ALZA_TESTA={0:4,33:4}; AVANTI={0:0,33:0}
PALMO_S={0:((.95,-.3,0),.35),33:((.95,-.3,0),.35)}; PALMO_D={0:((.75,-.65,0),.3),33:((.75,-.65,0),.3)}; DITA_D={0:((1,0,0),0),33:((1,0,0),0)}
POLSO=dict(l=(-.35,.45),r=(-.45,.35))
PIEGA_S={0:0}; PIEGA_D={0:0}
GIN_AV=-1.; STACCO=-100
LISCIO=14.
PESO_TESTA=(8.,8.)
COMPATTO=(0.,0.)
# di fianco non si vede quanto si aprono le gambe: dal secondo video (di fronte) il ginocchio sta 32-45 cm in fuori dal centro del corpo, il piede poco più in dentro
FONDO=dict(KR=(.33,2.5),KL=(-.34,2.5),CR=(.26,1.),CL=(-.27,1.),PR=(.10,.8),PL=(-.20,.8),GL=(-.22,.6))
LIMITI=dict(apre=.80)
LARGHE=dict(coscia=40,stinco=26,piede=18,busto=56,braccio=20)
