// Posizione fisica delle persone in relazione alla geometria effettiva dei
// gradoni delle due sale, inclusi i piani di appoggio dei GLB.
import assert from 'node:assert/strict';
import { gradinateCoperte } from '../src/grafica/gradinate-coperte.js';
import { postiSuDueTribune, postiTridimensionali } from '../src/grafica/posti-pubblico.js';

const base=postiTridimensionali(), posti=postiSuDueTribune(base);
assert.equal(posti.length,130);
assert.equal(new Set(posti.map(p=>[p.x,p.y,p.z].join('/'))).size,130,'un solo spettatore per posto');
for(const s of [-1,1]) assert.equal(posti.filter(p=>Math.sign(p.z)===s).length,65,'due tribune popolate');
for(const impianto of ['scandone','monumentale']){
  const pedate=[];
  const dipinto=g=>{
    g.computeBoundingBox();const {min,max}=g.boundingBox;
    if(max.y-min.y<.001) pedate.push(g.boundingBox);
    g.dispose();
  };
  gradinateCoperte({PZ:12.5,dipinto,muro:g=>g.dispose()},impianto);
  function appoggio(x,y,z){
    return pedate.some(({min,max})=>Math.abs(min.y-y)<.005&&min.x<=x&&max.x>=x&&min.z<=z&&max.z>=z);
  }
  for(const [i,p] of posti.entries()){
    const s=Math.sign(p.z);
    assert.ok(Math.cos(p.ry)*s<-.999,'sguardo rivolto verso il campo');
    assert.ok(appoggio(p.x,p.y,p.z),'il piano della fila sostiene i piedi del tifoso');
    if(base[i].seduto) assert.ok(appoggio(p.x,p.y+.37,p.z),impianto+' ha una seduta all’altezza del bacino');
    assert.ok(Math.abs(Math.abs(p.x)-7.4)>.6,'nessuno nella scala');
  }
}
