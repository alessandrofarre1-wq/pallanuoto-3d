import assert from 'node:assert/strict';
import { LEGGENDE } from '../src/dati/leggende.js';
import { postiSuDueTribune, postiTridimensionali } from '../src/grafica/posti-pubblico.js';

globalThis.window ??= {};
const { posizionaPregara, preparaFiguranti, sincronizzaCinque, preparaScambi } = await import('../src/grafica/pregara-coreografia.js');
const { FASI_PREGARA } = await import('../src/pregara.js');
const cagliari=LEGGENDE.find(s=>s.codice==='RN09');
const squadre=Array.from({length:2},(_,idx)=>{
  const rosa=cagliari.giocatori.slice(0,13).map(g=>({...g,ovr:g.livello})),dir=idx?-1:1;
  const players=rosa.slice(0,7).map((scheda,i)=>({scheda,num:scheda.num,x:-dir*(i===0?11.8:12.2),z:dir*(i===0?3.75:i-3)}));
  return {idx,dir,rosa,players};
});
const originali=JSON.stringify(squadre);
const cast=squadre.map(preparaFiguranti),tutti=cast.flat();
const capitani=cast.map(gruppo=>gruppo.find(p=>p.capitano));
assert.deepEqual(capitani.map(p=>[p.scheda.nomeIntero,p.scheda.num]),[['Luca Terrosu',3],['Luca Terrosu',3]]);
assert.equal(tutti.length,26);
let tempo=0,incontri=0,palloni=0,aBraccia=0;
for(const {fase,durata} of FASI_PREGARA){
  for(let f=0;f<=120;f++){
    const u=f/120,t=tempo+u*durata;
    for(const p of tutti){posizionaPregara(p,fase,u,t);assert.ok([p.x,p.z,p.fx,p.fz].every(Number.isFinite));}
    if(fase==='cinque'){
      sincronizzaCinque(cast);
      for(const p of tutti.filter(p=>p.pesoCinque===1)){
        assert.equal(p.cinque.altro.cinque.altro,p);assert.deepEqual(p.cinque.punto,p.cinque.altro.cinque.punto);
        assert.ok(Math.abs(p.x-p.cinque.punto.x)<.07);assert.ok(Math.abs(p.z-p.cinque.punto.z)<.5);incontri++;
      }
    }
    if(fase==='acqua'){
      const gesti=new Set(tutti.map(p=>p.gesto));
      for(const tipo of ['scatto','tiro','portiere','passaggio'])assert.ok(gesti.has(tipo));
      for(const p of tutti.filter(p=>p.gesto==='scatto'))assert.ok(Math.abs(p.z)<=10&&Math.sign(p.x)===-p.team.dir&&Math.abs(p.x)<12.5);
      const scambi=preparaScambi(cast,u*durata);assert.equal(scambi.length,6);
      for(const r of scambi){
        assert.notEqual(r.da,r.aChi);assert.equal(r.da.team,r.aChi.team);
        if(r.inPorta)assert.equal(r.aChi.isGK,true);
        if(r.volo>0&&r.volo<1){palloni++;assert.equal(r.aChi.tiene,false);assert.equal(r.da.tiene,false);}
        else{aBraccia++;assert.ok(r.da.tiene||r.aChi.tiene);}
      }
    }
    if(fase==='cerchio')for(const gruppo of cast){
      const capitano=gruppo.find(p=>p.capitano);
      for(const p of gruppo.filter(p=>p!==capitano)){
        const dx=capitano.x-p.x,dz=capitano.z-p.z,dist=Math.hypot(dx,dz);
        assert.ok(dist>=1.64&&dist<2.1);assert.ok((p.fx*dx+p.fz*dz)/dist>.99999);
      }
    }
    if(fase==='linea'&&u===1)for(const p of tutti){
      assert.equal(p.visibile,!!p.titolare);
      if(p.titolare)assert.deepEqual([p.x,p.z],[p.titolare.x,p.titolare.z]);
    }
  }
  tempo+=durata;
}
assert.ok(incontri>130&&palloni>180&&aBraccia>250);
assert.equal(JSON.stringify(squadre),originali,'La coreografia deve lasciare intatti gli oggetti dei convocati');
const normali=postiTridimensionali(),pieni=postiTridimensionali(true);
assert.equal(normali.length,130);assert.ok(pieni.length>490);
assert.equal(new Set(postiSuDueTribune(pieni).map(p=>[p.x,p.y,p.z,p.ry].join())).size,pieni.length);
for(let tipo=0;tipo<4;tipo++)assert.ok(pieni.filter(p=>p.tipo===tipo).length<=160);
console.log(`Pregara: ${FASI_PREGARA.length} scene, ${incontri} coppie di palmi verificate nei frame di contatto, ${palloni} voli e ${aBraccia} prese nei frame del riscaldamento, ${pieni.length} posti di tribuna.`);
