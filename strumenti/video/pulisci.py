# sfondo tolto (camera ferma: mediana del video) e parte sott'acqua riportata a colori di pelle, così il lettore vede un corpo intero
import cv2,numpy as np,sys
def sfondo(v,tratti,n=60):
    cap=cv2.VideoCapture(f'{v}.mp4'); fr=[]
    for a,b in tratti:
        for t in np.linspace(a,b,n//len(tratti)):
            cap.set(cv2.CAP_PROP_POS_MSEC,t*1000); r,f=cap.read()
            if r: fr.append(f[:,116:1166])
    return np.median(np.array(fr),0).astype(np.uint8)
def pulita(f,B,acqua=290,grigio=150):
    f32=f.astype(np.float32); b=B.astype(np.float32); out=np.full_like(f32,grigio)
    # sopra: la persona com'è, sfondo attenuato
    d=np.abs(f32-b).max(2); m=cv2.GaussianBlur(np.clip((d-14)/22,0,1),(0,0),1.6)[...,None]
    sopra=f32*m+(1-m)*(b*.12+grigio*.88)
    # sotto: la persona è più scura e meno blu dello sfondo → luminanza relativa, poi tinta di pelle
    rel=(f32+4)/(b+4); l=cv2.bilateralFilter(rel.mean(2).astype(np.float32),7,.12,5); ms=cv2.GaussianBlur(np.clip((np.abs(l-1)-.10)/.16,0,1),(0,0),1.4)[...,None]
    r=f32[...,2]*.5+f32[...,1]*.5; pelle=np.clip(.55+(l-.45)*1.1,.3,1.25)[...,None]*np.array([118,150,196],np.float32)
    sotto=pelle*ms+(1-ms)*grigio
    y=np.arange(f.shape[0])[:,None,None]; k=np.clip((y-acqua)/6+.5,0,1); return np.clip(sopra*(1-k)+sotto*k,0,255).astype(np.uint8)
if __name__=='__main__':
    B=sfondo('v3',[(0.3,11),(18,45)]); cv2.imwrite('out/sfondo-v3.png',B); cap=cv2.VideoCapture('v3.mp4'); T=[]
    for t in (27.67,27.87,28.26,28.42,28.62,28.79,29.01,29.37,1.2):
        cap.set(cv2.CAP_PROP_POS_MSEC,t*1000); f=cap.read()[1][:,116:1166]; T.append(cv2.resize(pulita(f,B)[80:560,120:860],(740,480)))
    cv2.imwrite('out/pulita-v3.jpg',np.vstack([np.hstack(T[i:i+3]) for i in (0,3,6)]))
