# rilegge i tratti di Ale: allinea il foglio segnato a quello originale, isola il colore dei tratti e mostra ogni tessera ingrandita con la griglia in pixel del video
import cv2,sys,json,numpy as np
orig,segn,out=sys.argv[1],sys.argv[2],sys.argv[3]; O=cv2.imread(orig); M=cv2.imread(segn); print('originale',O.shape,'segnato',M.shape)
M=cv2.resize(M,(O.shape[1],O.shape[0]),interpolation=cv2.INTER_CUBIC); J=json.load(open(orig[:-4]+'.json')); tw,th=J['tessera']; b=J['bordo']
hsv=cv2.cvtColor(M,cv2.COLOR_BGR2HSV); d=np.abs(M.astype(int)-O.astype(int)).sum(2)
verde=(hsv[...,0]>32)&(hsv[...,0]<60)&(hsv[...,1]>120)&(d>90); rosso=((hsv[...,0]<12)|(hsv[...,0]>170))&(hsv[...,1]>150)&(d>90)
np.savez_compressed(out+'-maschere.npz',verde=verde,rosso=rosso)
for i,v in enumerate(J['voci']):
    ox,oy=(i%2)*tw,(i//2)*th; t=O[oy+b:oy+th-b,ox+b:ox+tw-b].copy(); g=verde[oy+b:oy+th-b,ox+b:ox+tw-b]; r=rosso[oy+b:oy+th-b,ox+b:ox+tw-b]
    t=(t*.55).astype(np.uint8); t[g]=(0,255,0); t[r]=(0,0,255); z=v['z']; Z=1.7; t=cv2.resize(t,None,fx=Z,fy=Z,interpolation=cv2.INTER_NEAREST)
    for X in range(int(v['x0']//20*20+20),int(v['x0']+t.shape[1]/Z/z),20):
        x=int((X-v['x0'])*z*Z); cv2.line(t,(x,0),(x,t.shape[0]),(255,255,255),1); cv2.putText(t,str(X),(x+2,12),cv2.FONT_HERSHEY_SIMPLEX,.4,(255,255,255),1)
    for Y in range(int(v['y0']//20*20+20),int(v['y0']+t.shape[0]/Z/z),20):
        y=int((Y-v['y0'])*z*Z); cv2.line(t,(0,y),(t.shape[1],y),(255,255,255),1); cv2.putText(t,str(Y),(2,y-2),cv2.FONT_HERSHEY_SIMPLEX,.4,(255,255,255),1)
    cv2.imwrite(f"{out}-{v['n']}.jpg",t,[cv2.IMWRITE_JPEG_QUALITY,88]); print(v['n'],v['f'],t.shape,int(g.sum()),int(r.sum()))
