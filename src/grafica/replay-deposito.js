// DEPOSITO DEGLI HIGHLIGHTS (v1.59): conserva più azioni del replay senza tenerle per intero.
// In un'azione registrata la gran parte dei valori non cambia mai (ossa ferme, scale, nodi nascosti): di quelle colonne si tiene un
// solo valore, delle altre tutti i fotogrammi. Nessuna perdita: circa 1,5 MB invece di 8,6 per azione. Il lavoro si divide fra più
// fotogrammi (avanza), così salvare una parata non fa scattare la partita. Solo numeri: né scena né regole.

// righe: indici delle righe da tenere dentro «sorgente» (righe consecutive larghe «larghezza»)
export function creaCompressione(sorgente,larghezza,righe){
  const o=righe[0]*larghezza;
  return {sorgente,larghezza,righe:Int32Array.from(righe),fase:righe.length>1?0:1,riga:righe.length>1?1:0,
    base:Float32Array.from(sorgente.subarray(o,o+larghezza)),varia:new Uint8Array(larghezza),colonne:null,valori:null,finita:false};
}

function chiudiColonne(c){
  let n=0;for(let j=0;j<c.larghezza;j++)n+=c.varia[j];
  c.colonne=new Uint32Array(n);
  for(let j=0,k=0;j<c.larghezza;j++)if(c.varia[j])c.colonne[k++]=j;
  c.valori=new Float32Array(n*c.righe.length);c.varia=null;c.fase=1;c.riga=0;
}

// Fa al massimo «quante» righe e dice se ha finito. Finché non ha finito la sorgente non deve cambiare.
export function avanzaCompressione(c,quante=Infinity){
  while(!c.finita&&quante-->0){
    const {sorgente:s,larghezza:L}=c,o=c.righe[c.riga]*L;
    if(c.fase===0){
      const {base,varia}=c;
      for(let j=0;j<L;j++)if(s[o+j]!==base[j])varia[j]=1;
      if(++c.riga>=c.righe.length)chiudiColonne(c);
    }else{
      if(!c.colonne){chiudiColonne(c);continue;}
      const {colonne,valori}=c,n=colonne.length,q=c.riga*n;
      for(let k=0;k<n;k++)valori[q+k]=s[o+colonne[k]];
      if(++c.riga>=c.righe.length){c.finita=true;c.sorgente=null;}
    }
  }
  return c.finita;
}

// Riscrive le righe, una di seguito all'altra dall'inizio di «dest».
export function espandi(c,dest){
  const {larghezza:L,base,colonne,valori}=c,n=colonne.length;
  for(let i=0;i<c.righe.length;i++){
    const o=i*L,q=i*n;
    dest.set(base,o);
    for(let k=0;k<n;k++)dest[o+colonne[k]]=valori[q+k];
  }
}

export const byteCompressione=c=>c.base.byteLength+c.righe.byteLength+(c.varia?.byteLength||0)+(c.colonne?.byteLength||0)+(c.valori?.byteLength||0);
