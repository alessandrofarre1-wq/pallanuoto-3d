import sys,subprocess,numpy as np,cv2,os,re
sys.argv=['x','v3','27.4','29.7','0','/dev/null']+sys.argv[1:]
src=open('mostra.py').read().split('B,fr=carica')[0]
def gira(v,a,b,titolo,fine):
    g={'__name__':'m'}; sys.argv[1:5]=[v,a,str(b),'0']; exec(src,g); from lente import carica
    col=g['col']; nm=g['nm']; dom=g['dom']; col[:]=(125,165,225); pos=g['pos']
    for i,n in enumerate(nm):
        if n=='head': 
            m=dom==i; col[m]=(45,45,185); col[m&(pos[:,2]>.045)&(pos[:,1]<1.70)]=(130,170,228)
    s=((pos[:,1]>.83)&(pos[:,1]<1.0)&(abs(pos[:,0])<.2)); col[s]=(40,40,150)
    B,fr=carica(v,float(a),b); out=[]; Z=g['Z']; H,W=470,560; q=1.7
    for i in range(min(fine,len(Z['t']))):
        t,f=fr[i]; X=g['pelle'](i); U=g['pro'](X); x0=TAGLIO[v]; r=cv2.resize(f[110:560,x0:x0+W],None,fx=q,fy=q,interpolation=cv2.INTER_CUBIC)
        bg=np.zeros_like(r); yl=int((291-110)*q); bg[:yl]=(214,206,196); bg[yl:]=(178,120,46)
        s=lambda x,y:(int((x-x0)*q),int((y-110)*q)); 
        for p1,p2 in (((207,291),(207,125)),((752,291),(752,125)),((207,125),(752,125))): cv2.line(bg,s(*p1),s(*p2),(250,250,250),int(16*q/1.7),cv2.LINE_AA)
        d=g['disegna'](bg,(U-[x0,110])*q,X); acqua=d.copy(); acqua[yl:]=(d[yl:]*.80+np.array((178,120,46))*.20).astype(np.uint8); cv2.line(acqua,(0,yl),(acqua.shape[1],yl),(240,225,200),2)
        k=np.hstack([r,acqua]); cv2.rectangle(k,(0,0),(k.shape[1],40),(25,18,10),-1); f_=0
        cv2.putText(k,'VIDEO',(16,29),f_,.85,(255,255,255),2,cv2.LINE_AA); cv2.putText(k,'NOSTRO GIOCATORE',(r.shape[1]+16,29),f_,.85,(120,205,250),2,cv2.LINE_AA); cv2.putText(k,titolo,(r.shape[1]-250,29),f_,.7,(200,200,200),1,cv2.LINE_AA); out.append(k)
    return out
TAGLIO={'v3':245,'v2':190}
A=gira('v3','27.4',29.7,'tuffo',48); C=gira('v2','11.7',13.1,'scivolata',34); h=min(x.shape[0] for x in A+C)//2*2; w=min(x.shape[1] for x in A+C)//2*2
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','24','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','21','-movflags','+faststart','out/portiere-affiancato.mp4'],stdin=subprocess.PIPE)
for S in (A,C):
    for giro,rip in ((1,1),(2,3)):
        for x in S: 
            for _ in range(rip): p.stdin.write(x[:h,:w].tobytes())
        for _ in range(10): p.stdin.write(S[-1][:h,:w].tobytes())
p.stdin.close(); p.wait(); cv2.imwrite('out/filmato-prova.jpg',np.vstack([A[31][:h,:w],C[23][:h,:w]])); print(w,h,os.path.getsize('out/portiere-affiancato.mp4')//1024,'KB')
