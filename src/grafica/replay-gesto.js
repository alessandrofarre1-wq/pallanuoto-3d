// Un solo atleta e la palla tra due campioni dell'intera vasca. La memoria ha
// la stessa durata dell'archivio anche con finte ripetute o schermi a 120 Hz.
import { Vector3 } from 'three';
const va=new Vector3(),vb=new Vector3();

export function creaArchivioGesto(numero,lunghezza){
  return {
    tempi:new Float64Array(numero), atleti:new Int16Array(numero).fill(-1),
    calotte:new Uint16Array(numero), prese:new Int16Array(numero),
    posa:new Float32Array(numero*lunghezza), palla:new Float32Array(numero*7),
    presaLocale:new Float32Array(numero*7), lunghezza
  };
}

export function copiaGesto(da,i,a,j){
  a.atleti[j]=da.atleti[i];
  if(a.atleti[j]<0)return;
  a.tempi[j]=da.tempi[i]; a.calotte[j]=da.calotte[i]; a.prese[j]=da.prese[i];
  for(const [chiave,n] of [['posa',da.lunghezza],['palla',7],['presaLocale',7]]){
    a[chiave].set(da[chiave].subarray(i*n,(i+1)*n),j*n);
  }
}

export function registraNodo(n,buffer,base){
  const o=n.oggetto,k=base+n.offset;
  if(n.soloRotazione){o.quaternion.toArray(buffer,k);return;}
  o.position.toArray(buffer,k);o.quaternion.toArray(buffer,k+3);o.scale.toArray(buffer,k+7);
  buffer[k+10]=o.visible?1:0;
}

export function interpolaNodo(n,A,a,B,b,k,qa,qb){
  const o=n.oggetto,ia=a+n.offset,ib=b+n.offset;
  if(n.soloRotazione){o.quaternion.copy(qa.fromArray(A,ia).slerp(qb.fromArray(B,ib),k));return;}
  o.position.lerpVectors(va.fromArray(A,ia),vb.fromArray(B,ib),k);
  o.quaternion.copy(qa.fromArray(A,ia+3).slerp(qb.fromArray(B,ib+3),k));
  o.scale.lerpVectors(va.fromArray(A,ia+7),vb.fromArray(B,ib+7),k);
  o.visible=!!(k<.5?A[ia+10]:B[ib+10]);
}
