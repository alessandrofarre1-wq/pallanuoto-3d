# fotogrammi ingranditi, sott'acqua il contrasto è tirato (diviso per lo sfondo), griglia in pixel del fotogramma
import cv2,numpy as np,sys,json
from pulisci import sfondo
def carica(v,a,b,margine=9):
    B0=sfondo(v,[(max(0,a-margine),a),(b,b+margine)],70); rif=cv2.cvtColor(B0,cv2.COLOR_BGR2GRAY).astype(np.float32); cap=cv2.VideoCapture(f'{v}.mp4'); cap.set(cv2.CAP_PROP_POS_MSEC,(a-.5)*1000); fr=[]
    while True:
        r,f=cap.read(); t=cap.get(cv2.CAP_PROP_POS_MSEC)/1000
        if not r or t>b: break
        if t<a: continue
        f=f[:,116:1166]; g=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY).astype(np.float32); (dx,dy),_=cv2.phaseCorrelate(rif[60:240,60:900],g[60:240,60:900])
        if abs(dx)<6 and abs(dy)<6: f=cv2.warpAffine(f,np.float32([[1,0,-dx],[0,1,-dy]]),(1050,592),borderMode=cv2.BORDER_REPLICATE)
        fr.append((t,f))
    return B0,fr
def contrasto(f,B,acqua=291):
    rel=((f.astype(np.float32)+3)/(B.astype(np.float32)+3))[...,:2].mean(2); rel=cv2.bilateralFilter(rel,7,.15,4); s=np.clip((rel-.45)/(1.12-.45),0,1); s=(s**1.6*255).astype(np.uint8); s=cv2.cvtColor(s,cv2.COLOR_GRAY2BGR); o=f.copy(); o[acqua+4:]=s[acqua+4:]; return o
def griglia(g,x0,y0,s,passo=20):
    h,w=g.shape[:2]
    for x in range((x0//passo+1)*passo,int(x0+w/s),passo):
        X=int((x-x0)*s); forte=x%100==0; cv2.line(g,(X,0),(X,h),(0,200,255) if forte else (170,170,170),1); cv2.putText(g,str(x),(X+1,10),0,.36,(0,0,255),1)
    for y in range((y0//passo+1)*passo,int(y0+h/s),passo):
        Y=int((y-y0)*s); forte=y%100==0; cv2.line(g,(0,Y),(w,Y),(0,200,255) if forte else (170,170,170),1); cv2.putText(g,str(y),(1,Y-1),0,.36,(0,0,255),1)
    return g
if __name__=='__main__':
    v,a,b,nome=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),sys.argv[4]; quali=[int(x) for x in sys.argv[5].split(',')]; L,A,W,H=[int(x) for x in sys.argv[6].split(',')]; s=float(sys.argv[7]); col=int(sys.argv[8]); segui=len(sys.argv)>9
    B,fr=carica(v,a,b); P=json.load(open(f'out/{sys.argv[9]}.json')) if segui else None; G=[]
    for i in quali:
        t,f=fr[i]; x0,y0=L,A
        if P: 
            r=min(P,key=lambda r:abs(r['t']-t)); p=np.array(r['p']); x0=int(np.clip((p[11:29,0].min()+p[11:29,0].max())/2-W/2,0,1050-W))
        g=cv2.resize(contrasto(f,B)[y0:y0+H,x0:x0+W],None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC); g=griglia(g,x0,y0,s); cv2.putText(g,f'#{i} {t:.2f}',(int(W*s)-150,30),0,.8,(0,0,255),2); G.append(g)
    cv2.imwrite(f'out/lente-{nome}.jpg',np.vstack([np.hstack(G[i:i+col]) for i in range(0,len(G),col)]),[1,88]); print(len(fr),[round(x[0],2) for x in fr][:3])
