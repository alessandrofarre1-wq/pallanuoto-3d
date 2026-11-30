// Posti delle tribune: coordinate comuni al confronto storico e ai personaggi3D.
export function postiPubblico(){
  const posti=[];
  const aggiungi=(x,y,z,ry,r,i,seduto=true)=>posti.push({x,y,z,ry,seduto,tipo:(r*7+i)%4,fase:((r*17+i*11)%37)/37,squadra:i%5===0?2:x<0?0:1});
  for(let r=0;r<8;r++)for(const [centro,w] of [[-15.1,13.8],[0,13.2],[15.1,13.8]]){
    const n=Math.floor(w),y=.3+(r+1)*.52,z=-17.9-r*.82;
    for(let i=0;i<n;i++){
      const seduto=!(r===7&&i%4===0),tipo=(r*7+i)%4,offset=[.1017,.1907,.1076,.1042][tipo];
      aggiungi(centro+(i-(n-1)/2),y,z-(seduto?.19+offset:.1),0,r,i,seduto);
    }
  }
  for(const s of [-1,1])for(let r=0;r<3;r++)for(let i=0;i<13;i++){
    const z=-1.8+(i-6), x=s*(17.8+(r+.5)*.82),y=.34+(r+1)*.34;
    aggiungi(x,y,z,-s*Math.PI/2,r,i);
  }
  return posti;
}
