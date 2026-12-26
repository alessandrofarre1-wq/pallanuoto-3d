// La cornice deve compiere un solo giro: ad ogni angolo le due campiture
// condividono la diagonale, anche davanti alla gradinata e alla testata opposta.
import assert from 'node:assert/strict';
import { pavimentoForo } from '../src/grafica/foro-pavimento.js';

const spigoli=new Map(), motivi=new Set();
let superficie=0, quota;
const chiave=(a,b)=>[a,b].map(p=>p.map(v=>v.toFixed(3)).join(',')).sort().join('/');
pavimentoForo({PX:15,PZ:12.5,dipinto(g,zona){
  const pos=g.attributes.position, norm=g.attributes.normal;
  for(let i=0;i<pos.count;i+=3){
    const punti=[i,i+1,i+2].map(j=>{
      quota??=pos.getY(j);
      assert.equal(pos.getY(j),quota,'la decorazione è sullo stesso piano del resto del camminamento');
      assert.ok(norm.getY(j)>.99,'il piano del bordo guarda verso la vasca');
      return [pos.getX(j),pos.getZ(j)];
    });
    const [a,b,c]=punti;
    superficie+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2;
    if(zona[3]<170)continue; // pietra all’esterno della zona figurata
    motivi.add(zona.join(','));
    for(let k=0;k<3;k++){
      const id=chiave(punti[k],punti[(k+1)%3]);
      spigoli.set(id,(spigoli.get(id)||0)+1);
    }
  }
  g.dispose();
}},[2,2,2044,188]);

for(const x of [-1,1])for(const z of [-1,1]){
  const diagonale=chiave([x*15.75,z*13.35],[x*17.05,z*14.65]);
  assert.equal(spigoli.get(diagonale),2,'le fasce devono saldarsi a 45 gradi nell’angolo '+x+','+z);
}
assert.ok(Math.abs(superficie-(50*42.8-30.6*25.6))<.01,'il camminamento arriva dalla vasca alle pareti senza lacune');
assert.ok(motivi.size>=4,'il perimetro deve comprendere pietra, delfini, ippocampo e conchiglia');
