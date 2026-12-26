import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { LEGGENDE } from '../src/dati/leggende.js';
import { postiSuDueTribune, postiTridimensionali } from '../src/grafica/posti-pubblico.js';

globalThis.window ??= {};
const { posizionaPregara, preparaFiguranti, preparaScambi } = await import('../src/grafica/pregara-coreografia.js');
const { FASI_PREGARA, momentoPregara } = await import('../src/pregara.js');
const { campionaIncontro, campionaCammino, INCONTRI_REGISTRATI } = await import('../src/grafica/incontro-registrato.js');
const { quadroSaluto } = await import('../src/grafica/pregara-cinque.js');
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
let tempo=0,palloni=0,aBraccia=0;

for(const {fase,durata} of FASI_PREGARA){
  for(let f=0;f<=120;f++){
    const u=f/120,t=tempo+u*durata;
    for(const p of tutti){posizionaPregara(p,fase,u,t);assert.ok([p.x,p.z,p.fx,p.fz].every(Number.isFinite));}
    if((fase==='tuffo'||fase==='rientro')&&f===60)for(const squadra of cast){
      const alternaGesti=squadra.some((_,i)=>{
        const vicini=squadra.slice(i,i+4).filter(p=>p.tuffo!==null);
        return vicini.some(p=>p.tuffo<=.34)&&vicini.some(p=>p.tuffo>=.68&&p.tuffo<=.83)&&vicini.some(p=>p.tuffo>=.98);
      });
      assert.ok(alternaGesti,'A metà inquadratura quattro vicini mostrano carico, ingresso e nuoto');
    }
    if(fase==='acqua'){
      const gesti=new Set(tutti.map(p=>p.gesto));
      for(const tipo of ['scatto','tiro','portiere','passaggio'])assert.ok(gesti.has(tipo));
      for(const squadra of cast){assert.equal(squadra.filter(p=>p.conduce).length,1);assert.ok(squadra.find(p=>p.conduce).gesto==='scatto');}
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
        assert.ok(dist>1.25&&dist<3.1);assert.ok((p.fx*dx+p.fz*dz)/dist>.99999);
      }
    }
    if(fase==='linea'&&u===1)for(const p of tutti){
      assert.equal(p.visibile,!!p.titolare);
      if(p.titolare)assert.deepEqual([p.x,p.z],[p.titolare.x,p.titolare.z]);
    }
  }
  tempo+=durata;
}
assert.equal(tempo,59);
assert.ok(!FASI_PREGARA.some(f=>f.fase==='uscita'));
for(const squadra of squadre)for(const numero of [7,13]){
  const gruppo=preparaFiguranti({...squadra,rosa:squadra.rosa.slice(0,numero)});
  const forma=(fase,u,t)=>gruppo.map(p=>{
    posizionaPregara(p,fase,u,t);
    return {x:p.x,z:p.z,fx:p.fx,fz:p.fz};
  });
  const a=forma('cerchio',0,47), b=forma('cerchio',1,54);
  const c=gruppo.findIndex(p=>p.capitano);
  const compagni=b.filter((_,i)=>i!==c);
  const raggi=compagni.map(p=>Math.hypot(p.x-b[c].x,p.z-b[c].z));
  const angoli=compagni.map(p=>Math.atan2(p.z-b[c].z,p.x-b[c].x)).sort((x,y)=>x-y);
  const intervalli=angoli.map((v,i)=>(angoli[(i+1)%angoli.length]-v+Math.PI*2)%(Math.PI*2));
  assert.ok(Math.max(...raggi)-Math.min(...raggi)>.20 && Math.max(...intervalli)-Math.min(...intervalli)>.05);
  const spostamenti=b.map((p,i)=>Math.hypot(p.x-a[i].x,p.z-a[i].z));
  assert.ok(spostamenti.some(v=>v>.45)&&spostamenti.filter(v=>v<.10).length>=4);
  for(const [i,p] of b.entries())for(const vicino of b.slice(i+1))assert.ok(Math.hypot(p.x-vicino.x,p.z-vicino.z)>.53);
  // La nuotata aggiorna phase sul modello a ogni render. L'assetto del gruppo
  // deve dipendere dal posto del giocatore anche dopo un fotogramma disegnato.
  gruppo.forEach((p,i)=>{p.phase=48*7+i;});
  assert.deepEqual(forma('cerchio',1,54),b);
  const linea=forma('linea',0,54);
  for(const [i,p] of b.entries())assert.ok(Math.hypot(p.x-linea[i].x,p.z-linea[i].z,p.fx-linea[i].fx,p.fz-linea[i].fz)<.00001);
}
assert.ok(palloni>180&&aBraccia>250);
assert.equal(JSON.stringify(squadre),originali,'La coreografia deve lasciare intatti gli oggetti dei convocati');
const normali=postiTridimensionali(),pieni=postiTridimensionali(true);
assert.equal(normali.length,130);assert.ok(pieni.length>490);
assert.equal(new Set(postiSuDueTribune(pieni).map(p=>[p.x,p.y,p.z,p.ry].join())).size,pieni.length);
for(let tipo=0;tipo<4;tipo++)assert.ok(pieni.filter(p=>p.tipo===tipo).length<=160);
// Il tempo è quello delle due acquisizioni originali, comprese l'ultima
// mezza posa a 120 Hz e la piccola coda del secondo piano prima del tuffo.
const sceneSaluto=[
  {tipo:'alto', atleti:['20_11','21_11'], indice:3, origine:[-3,13.8], durata:1.925, attoreCasa:1},
  {tipo:'basso', atleti:['20_12','21_12'], indice:5, origine:[3,13.8], durata:245/120, attoreCasa:0},
];
const inizio=FASI_PREGARA.slice(0,FASI_PREGARA.findIndex(f=>f.fase==='cinque')).reduce((t,f)=>t+f.durata,0), durata=4, taglio=sceneSaluto[0].durata;
const cammini=new Set([campionaCammino(0,0).tipo,campionaCammino(1,0).tipo]);
const presso=(a,b,tol=1e-7)=>Math.abs(a-b)<tol;
assert.equal(momentoPregara(inizio-1/120).fase,'presentazione');
assert.equal(momentoPregara(inizio).fase,'cinque');
assert.equal(momentoPregara(inizio+durata-1/120).fase,'cinque');
assert.equal(momentoPregara(inizio+durata).fase,'rientro');

function posaSulBordo(gruppi,t){
  const u=t/durata;
  for(const p of gruppi.flat())posizionaPregara(p,'cinque',u,inizio+t);
  const c=sceneSaluto[t>=taglio?1:0];
  const quadro=quadroSaluto(u);
  assert.equal(quadro.tipo,c.tipo,'La camera segue la coppia che si sta salutando');
  assert.equal(quadro.indice,c.indice);
  const locale=Math.min(c.durata,t-(c.tipo==='alto'?0:taglio));
  const attivi=[];
  for(const p of gruppi.flat()){
    const s=p.registrazione;
    assert.ok(p.visibile&&p.secco&&p.z>=12.5,'I convocati restano sul bordo');
    if(p.i!==c.indice){
      assert.ok(cammini.has(s?.tipo),'Gli altri atleti proseguono con una camminata registrata');
      continue;
    }
    const attore=p.team.idx===0?c.attoreCasa:1-c.attoreCasa;
    assert.equal(s?.tipo,c.tipo);
    assert.equal(s.attore,attore);
    assert.ok(presso(s.tempo,locale),'Le due persone conservano il tempo della registrazione');
    const rif=campionaIncontro(c.tipo,attore,locale);
    assert.ok(presso(p.x,c.origine[0]+rif.x)&&presso(p.z,c.origine[1]+rif.z),
      'La coppia conserva la posizione relativa della ripresa su un solo punto del bordo');
    assert.ok(presso(p.fx,rif.fx)&&presso(p.fz,rif.fz));
    const [x,y,z]=s.mano;
    attivi.push([p.x+x,p.quota+s.y+s.a.dy+y,p.z+z]);
  }
  assert.equal(attivi.length,2,'Una sola coppia alla volta in entrambi i piani');
  const [a,b]=attivi;
  return {distanza:Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),altezza:(a[1]+b[1])/2};
}

const partenze=new Map(),posizioniPrecedenti=new Map();
let massimoPasso=0;
for(let frame=0;frame<=durata*60;frame++){
  posaSulBordo(cast,frame/60);
  for(const p of tutti){
    const prima=posizioniPrecedenti.get(p);
    if(prima)massimoPasso=Math.max(massimoPasso,Math.hypot(p.x-prima[0],p.z-prima[1]));
    posizioniPrecedenti.set(p,[p.x,p.z]);
    if(p.i===3||p.i===5)continue;
    if(frame===0)partenze.set(p,p.x);
    if(frame===durata*60)assert.ok(Math.abs(p.x-partenze.get(p))>2,'La fila continua a passare durante i due saluti');
  }
}
assert.ok(massimoPasso<.065,'Nessun atleta salta di posizione passando dalla camminata al saluto o al taglio di camera');
for(const t of [taglio-1e-5,taglio,taglio+1e-5])posaSulBordo(cast,t);
// Una rosa di soli sette convocati incontra quella da tredici. I sei atleti
// in più restano nella propria fila durante entrambe le inquadrature.
const castAsimmetrico=[cast[0].slice(0,7),cast[1]];
for(const t of [.5,taglio,3.8])posaSulBordo(castAsimmetrico,t);
const prove=sceneSaluto.map(c=>{
  const meta=INCONTRI_REGISTRATI[c.tipo];
  assert.deepEqual(meta.attori,c.atleti);
  assert.ok(presso(meta.durata,c.durata),'Nessuna accelerazione o pausa fra i campioni');
  const istante=(c.tipo==='alto'?0:taglio)+meta.contatto;
  const prima=posaSulBordo(cast,istante-.20),tocco=posaSulBordo(cast,istante),dopo=posaSulBordo(cast,istante+.20);
  assert.ok(tocco.distanza<.015,'I bersagli delle due mani si incontrano sullo stesso fotogramma');
  assert.ok(prima.distanza>.12&&dopo.distanza>.12,'Le mani si avvicinano e si separano');
  return {saluto:c.tipo,atletiCMU:c.atleti,postoInRosa:c.indice+1,secondiDellaRipresa:meta.durata,
    secondoDelContatto:inizio+istante,quotaBersaglioDalPavimentoMetri:+(tocco.altezza-.31).toFixed(3),
    distanzaBersagliCm:{primaDi200ms:+(100*prima.distanza).toFixed(2),alContatto:+(100*tocco.distanza).toFixed(2),dopo200ms:+(100*dopo.distanza).toFixed(2)}};
});
assert.ok(prove[0].quotaBersaglioDalPavimentoMetri-prove[1].quotaBersaglioDalPavimentoMetri>.55,
  'Il cinque basso incontra il palmo a una quota distinta da quello alto');
for(const p of tutti){
  posizionaPregara(p,'rientro',0,inizio+durata);
  assert.equal(p.registrazione,null,'I saluti terminano prima del tuffo');
}
const rapporto=process.argv.find(arg=>arg.startsWith('--rapporto='))?.slice(11);
if(rapporto)writeFileSync(rapporto,JSON.stringify({
  metodo:'Coreografia della scena campionata a 60 Hz da 40 a 44 s, più istanti esatti ai due lati del taglio. Le distanze riguardano i bersagli delle mani nella cattura adattata alla scena. Per la prova delle superfici dei palmi sul modello renderizzato si vedano le verifiche articolari.',
  scena:'cinque',inizioSecondi:inizio,durataSecondi:durata,frequenzaHz:60,campioniDiScena:durata*60+1,passaggioDiCameraSecondi:inizio+taglio,
  massimoPassoOrizzontaleCmPerFotogramma:+(100*massimoPasso).toFixed(2),camminate:[...cammini],formatiRose:[[13,13],[7,13]],incontri:prove
},null,2)+'\n');
console.log(`Pregara: ${FASI_PREGARA.length} scene, alto e basso registrati, ${palloni} voli e ${aBraccia} prese nei frame del riscaldamento, ${pieni.length} posti di tribuna.`);
