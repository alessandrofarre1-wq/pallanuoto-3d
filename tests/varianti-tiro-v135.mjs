import assert from 'node:assert/strict';
globalThis.window={};
const {confermaSottoBraccio, finestraControtempo, miraSottoBraccio, osservaScivolamento, passaSottoBraccio, pausaControtempo}=await import('../src/varianti-tiro.js');
const {creaAttesaPortiere,creaTentativoPortiere,avanzaTentativoPortiere}=await import('../src/parata-portiere.js');
const {contattoPortiere}=await import('../src/contatto-portiere.js');
const {FINTA_DIETRO}=await import('../src/taratura.js');
const {P}=await import('../src/fisica-palla/parametri.js');

const finta={kind:'fake',done:true,ferma:.14,recupero:.54};
assert.equal(pausaControtempo(finta,.05),0);
assert.equal(pausaControtempo(finta,.34),.11);
assert.equal(pausaControtempo(finta,.49),0);
assert.equal(pausaControtempo({...finta,done:false},.34),0);
assert.equal(pausaControtempo({...finta,kind:'pass'},.34),0);

for(const dir of [-1,1]){
  const g={x:12*dir,z:0,fx:-dir,fz:0,uid:1,num:1,scheda:{},vz:0,team:{dir:-dir}};
  const gx=12.5*dir, origine={x:7*dir,y:.8,z:0};
  for(const lato of [-1,1]){
    g.z=0;g.vz=0;
    osservaScivolamento(g,1);
    g.z=.021*lato;
    osservaScivolamento(g,1.02);
    const scelta=finestraControtempo(g,1.02,origine,gx,.85*lato,false,20);
    assert.equal(scelta.variante,'controtempoLato');
    assert.equal(Math.sign(scelta.az),-lato,'mira dietro lo spostamento reale con vz nullo');
    assert.equal(finestraControtempo(g,1.02,origine,gx,.85*lato,true,20),null,'rispetta una mira manuale contraria alla variante');
    assert.equal(finestraControtempo(g,1.02,origine,gx,-.85*lato,true,20).az,-.85*lato);

    // Il portiere si sposta, ma resta davanti al palo che lascia: il lato
    // originario è ancora più aperto del controtempo quando arriverà la palla.
    const rientra={...g,z:-.85*lato,vz:lato};
    assert.equal(finestraControtempo(rientra,2,origine,gx,.98*lato,false,20),null);
    assert.equal(finestraControtempo(rientra,2,origine,gx,-1.37*lato,true,20).az,-1.37*lato,'un tiratore può comunque scegliere manualmente quel palo');

    g.z=0;g.saltoFinta=3;
    assert.equal(finestraControtempo(g,3.15,origine,gx,lato,true,20),null);
    assert.equal(finestraControtempo(g,3+.75*FINTA_DIETRO.aria,origine,gx,.79*lato,true,20).variante,'controtempoRicaduta');
    assert.equal(finestraControtempo(g,3+.75*FINTA_DIETRO.aria,origine,gx,.79*lato,true,20).az,.79*lato);
    assert.equal(finestraControtempo(g,4,origine,gx,lato,true,20),null);
    delete g.saltoFinta;

    const mira=miraSottoBraccio(g,origine,gx,.85*lato,20,true,1);
    assert(mira && mira.ay>P.raggioUrti && mira.ay<.36 && Math.sign(mira.az)===lato);
    // v1.60: il portiere aspetta a mani basse; il varco c'è solo quando ha le braccia alte perché ha abboccato a una finta.
    assert.equal(miraSottoBraccio(g,origine,gx,.85*lato,20,true),null,'mani basse: niente varco');
    assert.equal(miraSottoBraccio(g,origine,gx,1.35*lato,20,true,1),null,'non ruba la quadrella scelta');
    assert.equal(miraSottoBraccio({...g,x:10*dir},origine,gx,.85*lato,20,true,1),null,'una porta troppo lontana dietro il portiere non offre un corridoio sopra l’acqua');

    const t=creaAttesaPortiere(g,{},{time:5,alte:1});
    t.revisione=9;
    const h=t.sfere[lato===dir?25:24].centro;
    const z=h[2]*.978;
    const da=[g.x-dir*.35,.185,z], a=[g.x+dir*.06,.155,z];
    assert(passaSottoBraccio(da,a,t),'passaggio davvero sotto l’avambraccio');
    for(const quota of [.02,.60])assert(!passaSottoBraccio([da[0],quota,z],[a[0],quota,z],t));
    for(const laterale of [0,.9*lato])assert(!passaSottoBraccio([da[0],.17,laterale],[a[0],.17,laterale],t));
    const b={x:a[0],y:a[1],z:a[2],kind:'shot',varianteTiro:null,revisioneTiro:9,tentativoPortiere:t,tracciaSottoBraccio:{dir,revisione:9,punto:[...da]}};
    assert(confermaSottoBraccio(b),'vale anche per un tiro ordinario che passa davvero sotto il braccio');
    assert(confermaSottoBraccio(b),'l’ultima lettura al gol non consuma la prova');
    const doppio={...b,varianteTiro:'controtempoLato',sottoBraccioConfermato:false,tracciaSottoBraccio:{dir,revisione:9,punto:[...da]}};
    assert(confermaSottoBraccio(doppio));
    assert.equal(doppio.varianteTiro,'controtempoLato','il passaggio fisico conserva la firma del gesto al rilascio');
    b.kind='rebound';assert(!confermaSottoBraccio(b),'una respinta o un palo tolgono la conferma');
    const basse=creaAttesaPortiere(g,{},{time:5,basse:true});
    assert(!passaSottoBraccio(da,a,basse),'mani basse non offrono il varco');
  }
}
// Rilascio registrato in partita: il varco utile sotto il polso è stretto
// dalla linea d'acqua al traguardo. Il limite cambia con la quota di rilascio.
const gk={x:11.8,z:.0025,fx:-1,fz:.001,oriz:0};
const origine={x:8.277,y:.882,z:.197};
const sotto=miraSottoBraccio(gk,origine,12.5,.744,18.27,true,1);
assert(sotto && sotto.ay>P.raggioUrti+.01 && sotto.ay<.135 && sotto.az>.71 && sotto.az<.74);
assert.equal(miraSottoBraccio(gk,{...origine,y:1.04},12.5,.744,18.27,true,1),null);
// Parata alta davvero eseguita: resta una luce tra busto e gomito. Qui
// l'avambraccio è più esterno e non giustificherebbe da solo la conferma.
for(const dir of [-1,1])for(const lato of [-1,1]){
  const g={x:dir*12.1,z:0,fx:-dir,fz:0,uid:7,num:1,scheda:{},s:{rif:80},stamina:1,team:{dir:-dir}};
  const palla={x:7*dir,y:1,z:0,vx:15*dir,vy:1,vz:3*lato,flightT:0};
  const t=creaTentativoPortiere(g,palla,{probabilita:1,caso:0,time:0,precedente:creaAttesaPortiere(g,palla,{time:0})});
  for(const time of [.5,.52]){
    palla.flightT=time;
    avanzaTentativoPortiere(t,g,palla,time);
  }
  g.tentativoPortiere=t;
  // v1.60: il corpo si butta di più dal lato della palla, il gomito e il varco sono 12 cm più in fuori (0,70 → 0,82).
  const mira=miraSottoBraccio(g,{x:6*dir,y:.8,z:0},12.5*dir,.8*lato,23,true);
  assert(mira && Math.abs(mira.az-.82*lato)<.035,'mira sotto il gomito raggiungibile');
  const da=[g.x-dir*.55,.18,.72*lato],a=[g.x+dir*.2,.18,.72*lato];
  assert.equal(contattoPortiere(da,a,P.raggioUrti,t.sferePrima,t.sfere),null,'nessun urto con la sagoma intera');
  assert(passaSottoBraccio(da,a,t));
  const [inizio,fine]=lato===dir?[13,25]:[8,24];
  assert([t.sferePrima,t.sfere].every(sfere=>Math.abs(sfere[inizio].centro[2])>.72 && Math.abs(sfere[fine].centro[2])>.72));
}
// Il centro del polso supera tardi la traiettoria, ma il bordo del palmo
// passa sopra il pallone a 1,44 cm in pianta (mano di raggio 6,45 cm).
const mobile=creaAttesaPortiere({x:0,z:0,fx:-1,fz:0},{},{time:0,alte:1});
mobile.sfere[8].centro=[-.06307,.213762,-.56292];
mobile.sfere[24].centro=[-.13313,.506,-.56798];
assert(passaSottoBraccio([-.35,.21455,-.62563],[-.10822,.21455,-.58304],mobile));
// Sul tratto mobile il prolungamento dell'asse incrocia troppo tardi:
// qui la palla manca anche il bordo della mano delle dimensioni reali.
mobile.sfere[8].centro=[-.06407510,.21670051,-.53803045];
mobile.sfere[24].centro=[-.13771915,.47926879,-.64768061];
assert(!passaSottoBraccio([-.35,.12185353,-.54451330],[-.03735389,.12185353,-.57409979],mobile));

// Un gol dal motore, caso202: il punto più vicino all'asse della mano mobile
// dista 1,010 cm in pianta; la luce verticale in quel momento è 41,94 cm.
const posPrima=[[12.125301,.233055,.016902],[12.131482,.314818,.336553],[12.049891,.607055,.435047]];
const posDopo=[[12.137197,.252405,-.053500],[12.183182,.334167,.262886],[12.114507,.626405,.370784]];
for(const lato of [-1,1]){
  const ripresa=creaAttesaPortiere({x:12,z:0,fx:-1,fz:0},{},{time:0,alte:1});
  const specchia=([x,y,z])=>[x,y,z*lato];
  for(const [j,i] of (lato>0?[9,13,25]:[4,8,24]).entries()){
    ripresa.sferePrima[i].centro=specchia(posPrima[j]);
    ripresa.sfere[i].centro=specchia(posDopo[j]);
  }
  const dentro=(prima,dopo)=>passaSottoBraccio(specchia(prima),specchia(dopo),ripresa);
  assert(dentro([11.927788,.222080,.393594],[12.295815,.153075,.459664]));
  // Tracce parallele al tiro vero, a −0,1 mm e +0,1 mm dal contorno esatto.
  assert(dentro([11.906365,.222080,.443465],[12.274391,.153075,.509536]));
  assert(!dentro([11.906286,.222080,.443649],[12.274313,.153075,.509719]));
}
for(const dir of [-1,1]){
  for(const [x,primaDellaLinea] of [[12.38,true],[12.85,false]]){
    const t=creaAttesaPortiere({x:x*dir,z:0,fx:-dir,fz:0},{},{time:0,alte:1});
    t.revisione=4;
    const da=[12.0*dir,.17,.60], a=[12.90*dir,.17,.60];
    assert(passaSottoBraccio(da,a,t),'il passo intero attraversa sempre l’arto');
    const b={x:a[0],y:a[1],z:a[2],inRete:true,kind:'shot',revisioneTiro:4,tentativoPortiere:t,tracciaSottoBraccio:{revisione:4,dir,punto:da}};
    assert.equal(confermaSottoBraccio(b),primaDellaLinea,'sul gol conta solo il tratto in campo');
  }
}
console.log('PASS tiri contestuali: apertura vera, mira con entrambe le porte e i lati, scivolamento, ricaduta e pausa nel ritorno.');
