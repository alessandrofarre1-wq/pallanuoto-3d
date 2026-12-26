# fogli per Ale: fotogrammi grandi, colori naturali appena schiariti, numerati; le finestre restano in un json per rileggere i tratti
import cv2,sys,json,numpy as np
arg=[a for a in sys.argv[1:] if not a.startswith('--')]; Z=next((float(a[7:]) for a in sys.argv if a.startswith('--zoom=')),3.2)      # --zoom=1.2 per i video grandi
v,out=arg[0],arg[1]; voci=[a.split(',') for a in arg[2:]]      # n,fotogramma,x0,y0,x1,y1
c=cv2.VideoCapture(v); F={}; n=-1; vuoi={int(a[1]) for a in voci}
while True:
    n+=1; t=c.get(cv2.CAP_PROP_POS_MSEC)/1000; r,f=c.read()
    if not r: break
    if n in vuoi: F[n]=(f,t)
im=[]; reg=[]
for a in voci:
    k,fr,x0,y0,x1,y1=[int(q) for q in a]; f,t=F[fr]; g=f[y0:y1,x0:x1]
    lab=cv2.cvtColor(g,cv2.COLOR_BGR2LAB); lab[...,0]=cv2.createCLAHE(1.6,(4,4)).apply(lab[...,0]); g=cv2.cvtColor(lab,cv2.COLOR_LAB2BGR)
    g=cv2.resize(g,None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC); cv2.rectangle(g,(0,0),(118,44),(255,255,255),-1); cv2.putText(g,f'{k}',(10,34),cv2.FONT_HERSHEY_SIMPLEX,1.1,(0,0,0),3)
    cv2.putText(g,f'{t:.2f} s'.replace('.',','),(46,31),cv2.FONT_HERSHEY_SIMPLEX,.55,(0,0,0),2); g=cv2.copyMakeBorder(g,4,4,4,4,cv2.BORDER_CONSTANT,value=(255,255,255)); im.append(g); reg.append(dict(n=k,f=fr,t=t,x0=x0,y0=y0,z=Z))
foglio=np.vstack([np.hstack(im[i:i+2]) for i in range(0,len(im),2)]); cv2.imwrite(out,foglio,[cv2.IMWRITE_JPEG_QUALITY,93]); json.dump(dict(tessera=[im[0].shape[1],im[0].shape[0]],bordo=4,voci=reg),open(out[:-4]+'.json','w')); print(out,foglio.shape)
