import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { LEGGENDE } from '../src/dati/leggende.js';
import { postiSuDueTribune, postiTridimensionali } from '../src/grafica/posti-pubblico.js';

globalThis.window ??= {};
const { formazioneScatto }=await import('../src/scatto-inizio.js');
const { HL,KICK_Z,GW,GH }=await import('../src/costanti.js');
const { posizionaPregara, preparaFiguranti, preparaScambi } = await import('../src/grafica/pregara-coreografia.js');
const { FASI_PREGARA, momentoPregara } = await import('../src/pregara.js');
const { campionaCammino, INCONTRI_REGISTRATI } = await import('../src/grafica/incontro-registrato.js');
const { inquadraPregara }=await import('../src/grafica/pregara-camera.js');
const { TIRI_PREGARA, pallaRipresa }=await import('../src/grafica/pregara-tiri.js');
const { quadroSaluto, DURATA_SALUTI } = await import('../src/grafica/pregara-cinque.js');
const cagliari=LEGGENDE.find(s=>s.codice==='RN09');
const squadre=Array.from({length:2},(_,idx)=>{
  const rosa=cagliari.giocatori.slice(0,13).map(g=>({...g,ovr:g.livello})),dir=idx?-1:1;
  const players=rosa.slice(0,7).map((scheda,i)=>({scheda,num:scheda.num,i,isGK:i===0,s:{vel:i===3?1:.8}}));
  const t={idx,dir,rosa,players};
  for(const {p,x,z} of formazioneScatto(t,-dir*HL,KICK_Z).posizioni)Object.assign(p,{x,z});
  return t;
});
// Anche una scaletta con una curiosità registrata esporta solo i dati della
// gara alla grafica: spegnere la voce non modifica le sovrimpressioni.
const { creaScalettaPregara } = await import('../src/telecronaca/pregara.js');
const { disegnaCartelloPregara } = await import('../src/pregara-cartelli.js');
const datiGara={teams:squadre.map((t,i)=>({...t,codice:['ITA','HUN'][i]})),al:'2026-07-01',valutazioni:[90,78]};
const {selezionaSchede}=await import('../src/telecronaca/storico.js');
const archivio=name=>JSON.parse(readFileSync(new URL('../src/telecronaca/dati/'+name+'.json',import.meta.url),'utf8'));
const idParigi='storico_ita_hun_parigi';
const selezione=selezionaSchede({...datiGara,nazionali:['ITA','HUN'],
  schedeStoriche:{schede:archivio('schede-storiche').schede.filter(s=>s.id===idParigi)},
  audioStorico:{clips:archivio('audio-storico').clips.filter(s=>s.id===idParigi)}});
const storia=selezione.storiche.find(s=>s.id===idParigi);
const pianoConVoce=creaScalettaPregara(datiGara,{storiche:[{...storia,clip:selezione.clips.find(c=>c.id===idParigi)}]});
assert.ok(pianoConVoce.cues.some(c=>c.fatto?.tipo==='archivio'&&c.parti[0].id===idParigi));
assert.deepEqual(pianoConVoce.cartelli,creaScalettaPregara(datiGara).cartelli);
for(const {fatto} of pianoConVoce.cartelli) {
  assert.ok(['giocatore','risultato','classifica','forma','marcatori'].includes(fatto.tipo));
  assert.ok(!Object.hasOwn(fatto,'testo'));
}
const box={dataset:{},replaceChildren(...figli){this.figli=figli;}};
globalThis.document={getElementById:()=>box};
for(const tipo of ['archivio','trasferimento','indiscrezione','pronostico','reparti']){
  const fatto={tipo,testo:storia.text}, stato={grafica:null,dati:datiGara,piano:{cartelli:[{fatto,da:6,entro:11}]}};
  disegnaCartelloPregara(stato,momentoPregara(8));
  assert.ok(box.hidden);
  assert.deepEqual(box.figli,[]);
}
delete globalThis.document;
const originali=JSON.stringify(squadre);
const cast=squadre.map(preparaFiguranti),tutti=cast.flat();
const capitani=cast.map(gruppo=>gruppo.find(p=>p.capitano));
assert.deepEqual(capitani.map(p=>[p.scheda.nomeIntero,p.scheda.num]),[['Luca Terrosu',3],['Luca Terrosu',3]]);
assert.equal(tutti.length,26);
let tempo=0,palloni=0,aBraccia=0,inRete=0,quadriRegistrati=0;
const ultimoScambio=[],pallaRegistrata={posto:new Vector3(),giro:new Quaternion()};

for(const {fase,durata} of FASI_PREGARA){
  for(let f=0;f<=120;f++){
    const u=f/120,t=tempo+u*durata;
    for(const p of tutti){posizionaPregara(p,fase,u,t);assert.ok([p.x,p.z,p.fx,p.fz].every(Number.isFinite));}
    if(fase!=='acqua')assert.ok(tutti.every(p=>p.riprese===null),'I tiri registrati non restano addosso agli atleti dopo il riscaldamento');
    if(['ingresso','secco','presentazione'].includes(fase)){
      for(const squadra of cast)for(const [i,p] of squadra.entries()){
        assert.ok(p.z>13.85,'Piedi nel corridoio libero oltre le tavolette');
        if(i)assert.ok(Math.hypot(p.x-squadra[i-1].x,p.z-squadra[i-1].z)>.80,'Il compagno attraversa la fila');
      }
    }
    if(fase==='tuffo'&&f===60)for(const squadra of cast){
      const alternaGesti=squadra.some((_,i)=>{
        const vicini=squadra.slice(i,i+4).filter(p=>p.tuffo!==null);
        return vicini.some(p=>p.tuffo<=.34)&&vicini.some(p=>p.tuffo>=.68&&p.tuffo<=.83)&&vicini.some(p=>p.tuffo>=.98);
      });
      assert.ok(alternaGesti,'A metà inquadratura quattro vicini mostrano carico, ingresso e nuoto');
    }
    if(fase==='acqua'){
      const sec=u*durata;
      const scambi=preparaScambi(cast,sec);
      // v2.82: dallo stacco della camera sui tiri (TIRI_PREGARA.taglio) l'arco dei tiratori lascia il posto ai due tiri registrati
      // dalla partita: alza e tira con gol, poi passaggio e tiro al volo parato. Fino allo stacco vale la coreografia di prima.
      const registrati=sec>=TIRI_PREGARA.taglio;
      if(registrati&&!quadriRegistrati)ultimoScambio.length=0;
      if(registrati)quadriRegistrati++;
      for(const [i,lancio] of scambi.entries()){
        if(lancio.ripresa)continue;
        const prima=ultimoScambio[i];
        if(prima&&prima.numero!==lancio.numero){
          assert.equal(lancio.da,prima.aChi,'Chi ha ricevuto è davvero il prossimo a far partire il pallone');
          assert.equal(prima.volo,1); assert.equal(lancio.volo,0);
        }
        ultimoScambio[i]=lancio;
      }
      assert.equal(scambi.length,registrati?6:4,'Ogni metà ospita il pallone del palleggio e il pallone dei tiri (due per i tiri registrati)');
      assert.equal(scambi.filter(r=>r.ripresa).length,registrati?4:0);
      for(const squadra of cast){
        const {arco,passaggi,portiere}=squadra.eserciziAcqua;
        assert.ok(arco.length>=3&&passaggi.length>=2);
        assert.ok(passaggi.every(p=>!p.isGK&&p.gesto==='passaggio'));
        assert.ok(arco.every(p=>!p.isGK&&p.gesto==='tiro'));
        // sul tiro al volo parato il portiere registrato segue la respinta fuori dallo specchio
        assert.ok(portiere.isGK&&Math.abs(portiere.z)<(registrati?2.6:1.50));
        const scattisti=squadra.filter(p=>p.gesto==='scatto');
        assert.ok(scattisti.length>=2);
        for(const p of scattisti){
          assert.equal(p.vx,0); assert.equal(p.fx,0); assert.equal(Math.abs(p.fz),1);
          assert.ok(scambi.every(r=>r.da!==p&&r.aChi!==p),'Gli scatti si nuotano a mani libere');
          assert.ok(Math.abs(p.z)<10&&Math.sign(p.x)===-p.team.dir);
          if(f===0)assert.ok(-p.fz*p.z>9,'Partenza presso il lato lungo');
          if(f===120)assert.ok(p.fz*p.z>9,'Arrivo presso il lato lungo opposto');
        }
        // Un arco di raggio costante, dalle due ali ai giocatori centrali avanzati.
        const porta=-HL*squadra[0].team.dir;
        const raggi=arco.map(p=>Math.hypot(p.x-porta,p.z));
        if(!registrati){
          assert.ok(Math.max(...raggi)-Math.min(...raggi)<.33);
          assert.ok(arco[0].z<-3.9&&arco.at(-1).z>3.9);
        }else{
          // chi tira, chi passa, chi tira al volo e il portiere seguono la registrazione, nella metà della propria porta
          const {tiri}=squadra.eserciziAcqua;
          for(const p of [tiri.alza,tiri.passa,tiri.volo,tiri.portiere]){
            assert.ok(p.riprese?.length>=1&&p.riprese.every(r=>['alza','volo'].includes(r.nome)&&r.peso>=0&&r.peso<=1));
            assert.ok(Math.sign(p.x)===Math.sign(porta)&&Math.abs(p.z)<6);
          }
          assert.ok(arco.includes(tiri.alza)&&arco.includes(tiri.passa)&&arco.includes(tiri.volo)&&new Set([tiri.alza,tiri.passa,tiri.volo]).size===3);
          assert.ok(Math.abs(tiri.portiere.x-porta)<1.6,'Il portiere resta davanti alla sua porta');
        }
        for(const [i,p] of squadra.entries())for(const vicino of squadra.slice(i+1))
          assert.ok(Math.hypot(p.x-vicino.x,p.z-vicino.z)>1,'Nessuna intersezione fra le tre stazioni');
        assert.ok(scambi.some(r=>passaggi.includes(r.da)&&passaggi.includes(r.aChi)));
        const condotto=scambi.find(r=>r.inPorta&&r.da.team===portiere.team);
        if(condotto){assert.ok(arco.includes(condotto.da));assert.equal(condotto.aChi,condotto.gol?null:portiere);}
      }
      for(const r of scambi){
        if(r.ripresa){
          const {nome,t,verso,attori}=r.ripresa;
          pallaRipresa(nome,t,verso,pallaRegistrata);
          assert.ok(attori.length>=2&&attori.every(p=>p.riprese));
          const oltre=Math.abs(pallaRegistrata.posto.x)>HL;
          if(nome==='volo')assert.ok(!(oltre&&Math.abs(pallaRegistrata.posto.z)<1.5&&pallaRegistrata.posto.y<.9),'Il tiro al volo è parato: mai in porta');
          if(pallaRegistrata.tiene>=0)aBraccia++;else if(oltre&&nome==='alza')inRete++;else palloni++;
          continue;
        }
        if(r.gol){
          assert.equal(r.aChi,null);assert.equal(r.da.tiene,r.gol.eta<=0);
          if(r.gol.eta<=0)aBraccia++;else if(r.gol.eta<=.28)palloni++;else inRete++;
          continue;
        }
        assert.notEqual(r.da,r.aChi);assert.equal(r.da.team,r.aChi.team);
        if(r.volo>0&&r.volo<1){palloni++;assert.equal(r.aChi.tiene,false);assert.equal(r.da.tiene,false);}
        else{aBraccia++;assert.ok(r.da.tiene||r.aChi.tiene);}
      }
    }
    if(fase==='cerchio'&&u<.78)for(const [idx,squadra] of cast.entries()){
      const gruppo=squadra.filter(p=>p.titolare);
      const cap=gruppo.find(p=>p.capitano);
      // Nel giro serrato si guarda all'interno, anche quando il capitano è accanto.
      // Nel giro aperto la squadra segue la voce dal centro decentrato.
      const baricentro=gruppo.reduce((s,p)=>({x:s.x+p.x/gruppo.length,z:s.z+p.z/gruppo.length}),{x:0,z:0});
      const fuoco=idx===0?baricentro:cap;
      for(const p of gruppo){
        if(p===fuoco)continue;
        const dx=fuoco.x-p.x,dz=fuoco.z-p.z,dist=Math.hypot(dx,dz);
        assert.ok((p.fx*dx+p.fz*dz)/dist>.97);
        assert.ok(Math.abs(p.x)<HL && Math.abs(p.z)<10);
      }
    }
    if(fase==='linea'&&u===1)for(const p of tutti){
      assert.equal(p.visibile,!!p.titolare);
      if(p.titolare)assert.deepEqual([p.x,p.z],[p.titolare.x,p.titolare.z]);
    }
  }
  tempo+=durata;
}
assert.equal(tempo,66);
assert.ok(!FASI_PREGARA.some(f=>f.fase==='uscita'));
const raggiSquadra=[[],[]];
for(const squadra of squadre)for(const numero of [7,13]){
  const gruppo=preparaFiguranti({...squadra,rosa:squadra.rosa.slice(0,numero)}).filter(p=>p.titolare);
  const forma=(fase,u,t)=>gruppo.map(p=>{
    posizionaPregara(p,fase,u,t);
    return {x:p.x,z:p.z,fx:p.fx,fz:p.fz};
  });
  const a=forma('cerchio',0,44), b=forma('cerchio',.55,48.95);
  const c=gruppo.findIndex(p=>p.capitano);
  const giro=squadra.idx===0?b:b.filter((_,i)=>i!==c);
  const x=giro.reduce((n,p)=>n+p.x,0)/giro.length,z=giro.reduce((n,p)=>n+p.z,0)/giro.length;
  const raggi=giro.map(p=>Math.hypot(p.x-x,p.z-z));
  const angoli=giro.map(p=>Math.atan2(p.z-z,p.x-x)).sort((a,b)=>a-b);
  const intervalli=angoli.map((v,i)=>(angoli[(i+1)%angoli.length]-v+Math.PI*2)%(Math.PI*2));
  assert.ok(Math.max(...raggi)-Math.min(...raggi)>.16 && Math.max(...intervalli)-Math.min(...intervalli)>.03);
  const raggio=raggi.reduce((tot,r)=>tot+r,0)/raggi.length;
  raggiSquadra[squadra.idx].push(raggio);
  const postoCapitano=Math.hypot(b[c].x-x,b[c].z-z)/raggio;
  if(squadra.idx===0){
    assert.ok(postoCapitano>.82&&postoCapitano<1.17,'Il capitano occupa un posto nella circonferenza');
    const sguardi=gruppo.map(p=>p.sguardoCerchio);
    assert.ok(Math.min(...sguardi)<-.18 && Math.max(...sguardi)>.18,'I compagni girano la testa verso il capitano da entrambi i lati');
  }else assert.ok(postoCapitano>.07&&postoCapitano<.25,'Il capitano guida da una posizione interna decentrata');
  const spostamenti=b.map((p,i)=>Math.hypot(p.x-a[i].x,p.z-a[i].z));
  assert.ok(spostamenti.some(v=>v>.45)&&spostamenti.filter(v=>v<.10).length>=4);
  for(const [i,p] of b.entries())for(const vicino of b.slice(i+1))assert.ok(Math.hypot(p.x-vicino.x,p.z-vicino.z)>.53);
  // La nuotata aggiorna phase sul modello a ogni render. L'assetto del gruppo
  // deve dipendere dal posto del giocatore anche dopo un fotogramma disegnato.
  gruppo.forEach((p,i)=>{p.phase=48*7+i;});
  assert.deepEqual(forma('cerchio',.55,48.95),b);
  const ultimo=forma('cerchio',1,53);
  assert.deepEqual(forma('linea',0,53),ultimo);
  const partenze=gruppo.map(()=>null),metri=gruppo.map(()=>0);
  let primaPos;
  for(let f=0;f<=540;f++){
    const sec=8+f/60, fCerchio=sec<9;
    const pos=forma(fCerchio?'cerchio':'linea',fCerchio?sec/9:(sec-9)/8,44+sec);
    for(const [i,p] of pos.entries()){
      if(partenze[i]===null&&Math.hypot(gruppo[i].vx,gruppo[i].vz)>.14)partenze[i]=sec;
      const atleta=gruppo[i],vel=Math.hypot(atleta.vx,atleta.vz);
      if(vel>.78){
        assert.ok(atleta.oriz>.7,'Chi avanza deve distendersi per la bracciata, anche il portiere');
        assert.ok((p.fx*atleta.vx+p.fz*atleta.vz)/vel>.97,'Il petto segue la direzione dello spostamento');
      }
      if(primaPos){
        const delta=Math.hypot(p.x-primaPos[i].x,p.z-primaPos[i].z);
        assert.ok(delta<.045,'Uno spostamento di un fotogramma supera la velocità di nuoto');
        metri[i]+=delta;
      }
      if(!gruppo[i].visibile)continue;
      for(let j=i+1;j<pos.length;j++)if(gruppo[j].visibile)
        assert.ok(Math.hypot(p.x-pos[j].x,p.z-pos[j].z)>.58,'Due giocatori si attraversano durante l’apertura del gruppo');
    }
    primaPos=pos;
  }
  assert.ok(metri.every(d=>d>.20),'Tutti i titolari completano la nuotata senza sparire');
  assert.ok(partenze.every(Number.isFinite));
  assert.ok(Math.max(...partenze)-Math.min(...partenze)>.55,'I compagni iniziano a muoversi in momenti diversi');
}
// Se il capitano ufficiale non parte nel sette base, la voce nel cerchio è di
// un compagno in acqua. La calotta del capitano resta quella della sua scheda.
const casa=squadre[0], rosaConCapitanoInPanca=casa.rosa.map((g,i)=>({...g,capitano:i===9}));
const castAlternativo=preparaFiguranti({...casa,rosa:rosaConCapitanoInPanca,
  players:casa.players.map((p,i)=>({...p,scheda:rosaConCapitanoInPanca[i]}))});
for(const p of castAlternativo)posizionaPregara(p,'cerchio',.45,53);
assert.ok(castAlternativo[9].capitano && !castAlternativo[9].visibile);
assert.equal(castAlternativo.filter(p=>p.visibile&&p.gesto==='capitano').length,1);
for(const [i,r] of raggiSquadra[0].entries())assert.ok(raggiSquadra[1][i]>r*1.27,'Il gruppo aperto occupa più acqua anche a parità di convocati');
for(const dir of [1,-1]){
  const camera=new PerspectiveCamera(45,16/9,.1,100),verso=new Vector3();
  for(const [u,segno] of [[.23,1],[.72,-1]]){
    inquadraPregara(camera,'cerchio',u,false,undefined,dir);
    camera.getWorldDirection(verso);
    const xSulPelo=camera.position.x-verso.x*camera.position.y/verso.y;
    assert.ok(xSulPelo*dir*segno>7,'Ciascuna squadra ha la propria inquadratura del rito');
  }
}
// v2.82: il secondo piano mostra i due tiri registrati dalla partita. La regia tiene nel quadro chi tira, chi passa, chi tira
// al volo e il portiere in ogni momento dei due gesti, anche sul tablet 4:3 (prima: il passaggio dalla sponda e il gol all'incrocio).
const { eventiRipresa }=await import('../src/grafica/pregara-tiri.js');
{
  const alza=eventiRipresa('alza'),volo=eventiRipresa('volo'),T=TIRI_PREGARA;
  // secondi dallo stacco: la ripresa dell'alza e tira comincia dal comando, vista prima all'indietro e poi in avanti
  const istanti=[['comando',alza.comando*2],['tiro',alza.comando+alza.tiro+.03],['gol',alza.comando+alza.gol+.05],
    ['passaggio',T.volo+volo.passaggio+.03],['presa',T.volo+volo.presa+.07],['tiroAlVolo',T.volo+volo.tiro+.03],['parata',T.volo+volo.parata+.1]];
  assert.ok(istanti.every(([,s],i)=>s>0&&s<11-T.taglio&&(!i||s>istanti[i-1][1])),'I due tiri stanno nel secondo piano, uno dopo l\'altro');
  for(const formato of [4/3,16/10,19.5/9])for(const dir of [1,-1]){
    const specchio=preparaFiguranti({...squadre[0],dir});
    const camera=new PerspectiveCamera(45,formato,.1,100),{tiri}=specchio.eserciziAcqua,porta=-HL*dir;
    for(const [momento,s] of istanti){
      const t=T.taglio+s;
      for(const p of specchio)posizionaPregara(p,'acqua',t/11,19+t);
      const [pallaAlza,pallaVolo]=preparaScambi([specchio],t).filter(r=>r.ripresa).map(r=>{
        const palla={posto:new Vector3(),giro:new Quaternion()};pallaRipresa(r.ripresa.nome,r.ripresa.t,r.ripresa.verso,palla);return palla;
      });
      const inPorta=p=>Math.abs(p.posto.x)>HL&&Math.sign(p.posto.x)===Math.sign(porta)&&Math.abs(p.posto.z)<GW&&p.posto.y<GH;
      if(momento==='comando')assert.equal(pallaAlza.tiene,0,'Chi alza e tira ha il pallone');
      if(momento==='tiro')assert.ok(pallaAlza.tiene<0&&!inPorta(pallaAlza));
      if(momento==='gol')assert.ok(inPorta(pallaAlza),'L\'alza e tira finisce in porta');
      if(momento==='passaggio')assert.ok(pallaVolo.tiene<0&&inPorta(pallaAlza),'Il passaggio parte con il primo pallone ancora in rete');
      if(momento==='presa')assert.equal(pallaVolo.tiene,1,'Il pallone è in mano a chi tira al volo');
      if(momento==='tiroAlVolo')assert.ok(pallaVolo.tiene<0);
      if(momento==='parata')assert.ok(!inPorta(pallaVolo)&&Math.hypot(pallaVolo.posto.x-tiri.portiere.x,pallaVolo.posto.z-tiri.portiere.z)<2.2,'Il tiro al volo è del portiere');
      inquadraPregara(camera,'acqua',t/11,false,undefined,dir);
      for(const p of [tiri.alza,tiri.passa,tiri.volo,tiri.portiere]){
        const schermo=new Vector3(p.x,.65,p.z).project(camera);
        assert.ok(Math.abs(schermo.x)<.90&&Math.abs(schermo.y)<.86&&schermo.z<1,'Chi tira, chi passa e il portiere rimangono in quadro ('+momento+')');
      }
      for(const z of [-GW,GW]){
        const palo=new Vector3(porta,GH,z).project(camera);
        assert.ok(Math.abs(palo.x)<.95&&Math.abs(palo.y)<.95&&palo.z<1,'La porta è tutta nel quadro');
      }
    }
  }
}
const { GOL_PREGARA:gol, traiettoriaGolPregara }=await import('../src/grafica/pregara-esercizi.js');
const { raggioVistaPalla:raggio }=await import('../src/grafica/dimensioni-palla.js');
for(const verso of [-1,1]){
  const stacco=new Vector3(verso*(HL-4.5),1.25,2.1),punto=new Vector3();
  const campiona=t=>traiettoriaGolPregara(punto,stacco,verso,t,.074);
  assert.ok(campiona(0).distanceTo(stacco)<1e-8);
  function distanzeTelaio(t){
    campiona(t);
    const x=Math.max(0,Math.abs(verso*punto.x-HL)-.04);
    // Fino al fondo del profilato, il punto più vicino è sulla faccia
    // interna o sul suo spigolo anteriore a 4 cm dalla linea di porta.
    return [Math.hypot(x,GW-Math.abs(punto.z)),Math.hypot(x,GH-punto.y)];
  }
  for(const distanza of distanzeTelaio(gol.contatto))assert.ok(Math.abs(distanza-raggio)<1e-8,'Sfera tangente ai due spigoli interni');
  for(let f=-70;f<=70;f++)
    for(const distanza of distanzeTelaio(gol.contatto+f/2000))assert.ok(distanza>=raggio-1e-8,'Il pallone interseca il telaio');
  const ingresso=campiona(gol.contatto-.005).clone(),urto=campiona(gol.contatto).clone(),uscita=campiona(gol.contatto+.005).clone();
  assert.ok(ingresso.z>urto.z&&uscita.z>urto.z&&uscita.y<urto.y,'Il legno devia la sfera verso dentro e in basso');
  campiona(gol.linea);
  assert.ok(Math.abs(punto.x-verso*HL)<1e-7);
  let prima=punto.clone();
  for(let f=1;f<=120;f++){
    campiona(gol.linea+f/60);
    assert.ok(verso*punto.x>HL&&verso*punto.x<HL+.8&&Math.abs(punto.z)<GW-raggio,'Il pallone resta nella rete');
    assert.ok(punto.distanceTo(prima)<.14,'Il pallone cambia posizione di colpo');
    prima.copy(punto);
  }
  assert.ok(Math.abs(punto.y-.074)<1e-8);
}
// 121 campioni del riscaldamento in acqua: 4 palloni fino allo stacco sui tiri, 6 dopo (v2.82)
assert.ok(quadriRegistrati>60&&quadriRegistrati<70);
assert.equal(palloni+aBraccia+inRete,4*(121-quadriRegistrati)+6*quadriRegistrati);
assert.ok(palloni>100&&aBraccia>240);
assert.ok(inRete>2*30,'Dopo l\'alza e tira il pallone resta in rete per entrambe le squadre');
assert.equal(JSON.stringify(squadre),originali,'La coreografia deve lasciare intatti gli oggetti dei convocati');
// Il totale di apertura stabilisce il luogo. Gli estremi della traversa,
// l'acqua a metà campo e le sedute opposte restano leggibili anche su tablet.
for(const formato of [4/3,19.5/9]){
  const camera=new PerspectiveCamera(45,formato,.1,300);
  const dentro=(x,y,z,margine)=>{
    const punto=new Vector3(x,y,z).project(camera);
    return Math.max(Math.abs(punto.x),Math.abs(punto.y))<margine && punto.z>-1 && punto.z<1;
  };
  for(const mare of [false,true])for(const u of [0,.5,1]){
    inquadraPregara(camera,'tribuna',u,mare);
    const porta=mare?HL:-HL;
    assert.ok([-1.5,1.5].every(z=>dentro(porta,.8,z,.94)) && dentro(0,0,0,.94) && dentro(0,3,-19,.94),
      'La piscina, una porta intera e la tribuna opposta devono entrare nella stessa apertura');
    assert.ok(camera.position.y<6 && camera.position.z<15,'La lente resta sotto il tetto e davanti ai gradoni');
  }
  for(const dir of [1,-1]){
    const gruppo=preparaFiguranti({...casa,dir});
    let ultimo;
    const rilasci=[];
    for(let i=0;i<5*60;i++){
      const sec=i/60;
      for(const p of gruppo)posizionaPregara(p,'acqua',sec/11,sec+19);
      const passaggio=preparaScambi([gruppo],sec)[0];
      if(passaggio.volo>0 && ultimo?.volo===0){
        rilasci.push(sec);
        const {da,aChi,durataVolo}=passaggio;
        const velocita=Math.hypot(da.x-aChi.x,da.z-aChi.z)/durataVolo;
        assert.ok(velocita>10&&velocita<14,'Il servizio al compagno è teso sulla distanza effettiva');
        assert.equal(da.act?.done,true,'Il pallone lascia la mano alla fine della frustata');
      }
      if(passaggio.volo===1&&ultimo?.volo<1){
        assert.ok(passaggio.aChi.tiene&&passaggio.aChi.riceve>.95,'La mano è offerta al momento della presa');
      }
      ultimo=passaggio;
    }
    assert.ok(rilasci.length>=6,'La prima inquadratura comprende almeno sei passaggi visibili');
    const intervalli=rilasci.slice(1).map((t,i)=>t-rilasci[i]);
    assert.ok(Math.max(...intervalli)-Math.min(...intervalli)>.07,'La cadenza segue i tempi di appoggio individuali');
    for(const t of [.2,2.4,4.9]){
      inquadraPregara(camera,'acqua',t/11,false,undefined,dir);
      for(const p of gruppo.eserciziAcqua.passaggi){
        posizionaPregara(p,'acqua',t/11,19+t);
        assert.ok(dentro(p.x,.82,p.z,.86),'Sono visibili tutte le ricezioni del gruppo di palleggio');
      }
      for(const p of [...gruppo.eserciziAcqua.arco,gruppo.eserciziAcqua.portiere]){
        posizionaPregara(p,'acqua',t/11,19+t);
        assert.ok(!dentro(p.x,.73,p.z,.86),'La ripresa del palleggio distingue il gruppo dal semicerchio al tiro');
      }
    }
    for(const t of [6.6,7.94,8.22,8.64]){
      inquadraPregara(camera,'acqua',t/11,false,undefined,dir);
      assert.ok([-1.5,1.5].every(z=>dentro(-dir*HL,.8,z,.94)) && dentro(-dir*(HL+.55),.45,-1.36,.94),
        'La traversa e la profondità della rete devono restare visibili durante il tiro');
    }
  }
  for(const fase of ['cerchio','linea']){
    const durata=fase==='cerchio'?9:8;
    // Da 4,32 s della linea il renderer raccorda alla regia realmente scelta per la partita.
    for(let frame=0;frame<=(fase==='cerchio'?9:4.32)*30;frame++){
      const t=frame/30,u=t/durata;
      inquadraPregara(camera,fase,u);
      const sette=cast[fase==='cerchio'&&u<.45?1:0].filter(p=>p.titolare);
      for(const p of sette){
        posizionaPregara(p,fase,u,t);
        assert.ok(dentro(p.x,.57,p.z,.94),'La ripresa del cerchio e della sua apertura tiene in campo tutte le calotte');
      }
    }
  }
}
const normali=postiTridimensionali(),pieni=postiTridimensionali(true);
assert.equal(normali.length,130);assert.ok(pieni.length>490);
const dueTribune=postiSuDueTribune(pieni);
assert.equal(new Set(dueTribune.map(p=>[p.x,p.y,p.z,p.ry].join())).size,pieni.length);
// Anche con le due tribune piene (Scandone e Monumentale), il corridoio
// di ripresa deve lasciare la prima fila, comprese le ginocchia, dietro la lente.
const primaFilaSud=Math.min(...dueTribune.filter(p=>p.z>0).map(p=>p.z));
for(const {fase,durata} of FASI_PREGARA.filter(f=>['ingresso','presentazione','cinque'].includes(f.fase))){
  const camera=new PerspectiveCamera(45,16/9,.1,100),verso=new Vector3();
  for(let f=0;f<=durata*60;f++){
    inquadraPregara(camera,fase,f/(durata*60));
    assert.ok(camera.position.z<primaFilaSud-1 && camera.getWorldDirection(verso).z<0,
      `La camera attraversa la prima fila durante ${fase} a ${f/60} s`);
  }
}
for(let tipo=0;tipo<4;tipo++)assert.ok(pieni.filter(p=>p.tipo===tipo).length<=160);
// Le misure usano i sette secondi visibili, compresi i compagni in attesa
// e quelli che riprendono il passo davanti alla coppia seguente.
const idxSaluti=FASI_PREGARA.findIndex(f=>f.fase==='cinque');
const inizio=FASI_PREGARA.slice(0,idxSaluti).reduce((t,f)=>t+f.durata,0);
const durata=FASI_PREGARA[idxSaluti].durata;
assert.equal(durata,DURATA_SALUTI);
const cammini=new Set([campionaCammino(0,0).tipo,campionaCammino(1,0).tipo]);
assert.equal(momentoPregara(inizio-1/120).fase,'presentazione');
assert.equal(momentoPregara(inizio+durata-1/120).fase,'cinque');
assert.equal(momentoPregara(inizio+durata).fase,FASI_PREGARA[idxSaluti+1].fase);

function posaSulBordo(gruppi,t){
  for(const p of gruppi.flat()){
    posizionaPregara(p,'cinque',t/durata,inizio+t);
    assert.ok(p.visibile&&p.secco&&p.z>=12.5);
    assert.ok(cammini.has(p.registrazione.tipo)||INCONTRI_REGISTRATI[p.registrazione.tipo]);
  }
}
function palmi(gruppi,indice,t){
  posaSulBordo(gruppi,t);
  const pos=gruppi.map(s=>{
    const p=s[indice],r=p.registrazione,[x,y,z]=r.mano;
    return [p.x+x,p.quota+r.y+r.a.dy+y,p.z+z];
  });
  return {distanza:Math.hypot(...pos[0].map((x,i)=>x-pos[1][i])),altezza:(pos[0][1]+pos[1][1])/2};
}

const passi=new Map(),partenze=new Map(),tocchi=new Map();
let massimoPasso=0,distanzaMinCompagni=Infinity,distanzaMinAvversari=Infinity;
const frequenza=60;
for(let frame=0;frame<=durata*frequenza;frame++){
  const t=frame/frequenza;
  posaSulBordo(cast,t);
  for(const [i,p] of tutti.entries()){
    if(frame===0)partenze.set(p,p.x);
    if(frame===durata*frequenza)assert.ok(p.team.dir*(p.x-partenze.get(p))>6,'Anche chi ha salutato prosegue verso la sponda');
    const ultima=passi.get(p);
    if(ultima)massimoPasso=Math.max(massimoPasso,Math.hypot(p.x-ultima.x,p.z-ultima.z));
    passi.set(p,{x:p.x,z:p.z});
    for(const vicino of tutti.slice(i+1)){
      const d=Math.hypot(p.x-vicino.x,p.z-vicino.z);
      if(p.team===vicino.team)distanzaMinCompagni=Math.min(distanzaMinCompagni,d);
      else distanzaMinAvversari=Math.min(distanzaMinAvversari,d);
    }
    const s=p.registrazione,meta=INCONTRI_REGISTRATI[s.tipo];
    if(p.team.idx!==0||!meta||Math.abs(s.tempo-meta.contatto)>.5/frequenza)continue;
    const istante=t+meta.contatto-s.tempo;
    const ripresa=quadroSaluto(istante/durata);
    if(p.i===2||p.i===3)assert.equal(ripresa.tipo,s.tipo,'Il primo piano segue la coppia al tocco');
    if(p.i>=4)assert.equal(ripresa.tipo,'fila','I saluti proseguono anche in campo largo');
    tocchi.set(p.i,{indice:p.i,tipo:s.tipo,istante});
  }
}
assert.deepEqual([...tocchi.keys()],[1,2,3,4,5]);
assert.ok(massimoPasso<.065);
assert.ok(distanzaMinCompagni>1 && distanzaMinAvversari>.5,'Le due file mantengono lo spazio per le spalle');
const prove=[];
for(const {indice,tipo,istante} of tocchi.values()){
  const prima=palmi(cast,indice,istante-.20),tocco=palmi(cast,indice,istante),dopo=palmi(cast,indice,istante+.20);
  assert.ok(tocco.distanza<.015);
  assert.ok(prima.distanza>.12&&dopo.distanza>.12);
  prove.push({saluto:tipo,postoInRosa:indice+1,secondoDelContatto:inizio+istante,
    altezzaMetri:+(tocco.altezza-.31).toFixed(3),distanzaAppoggiCm:+(tocco.distanza*100).toFixed(2)});
}
assert.ok(prove[1].altezzaMetri-prove[2].altezzaMetri>.55);
const incontroAlto=tocchi.get(2).istante;
posaSulBordo(cast,incontroAlto-.51);
const ricevente=cast[0][2],precedente=cast[0][1],s=ricevente.registrazione;
assert.ok(s.braccioPronto.tempo>s.tempo+.15,'Chi attende ha già alzato il palmo');
assert.ok(s.sguardo.peso>.8&&cast[1][2].registrazione.sguardo.peso>.8);
assert.ok(precedente.x>ricevente.x+1,'Il compagno davanti continua a passare');
// In una convocazione asimmetrica le riserve ancora lontane mantengono la fila.
const asimmetrico=[cast[0].slice(0,7),cast[1]];
for(let t=0;t<=durata;t+=.1){posaSulBordo(asimmetrico,t);
  for(const p of asimmetrico[1].slice(7))assert.ok(cammini.has(p.registrazione.tipo));
}
for(const p of tutti){
  posizionaPregara(p,'rientro',0,inizio+durata);
  assert.equal(p.registrazione,null,'I saluti terminano prima del tuffo');
}
const rapporto=process.argv.find(arg=>arg.startsWith('--rapporto='))?.slice(11);
if(rapporto)writeFileSync(rapporto,JSON.stringify({
  metodo:'Due file campionate a 60 Hz per tutto il saluto. I contatti e le distanze si riferiscono ai bersagli delle mani nella cattura adattata alla scena. Per le superfici dei palmi sul modello renderizzato si vedano le verifiche articolari.',
  scena:'cinque',inizioSecondi:inizio,durataSecondi:durata,frequenzaHz:frequenza,campioniDiScena:durata*frequenza+1,
  massimoPassoOrizzontaleCmPerFotogramma:+(100*massimoPasso).toFixed(2),
  distanzaMinimaCompagniMetri:+distanzaMinCompagni.toFixed(3),distanzaMinimaAvversariMetri:+distanzaMinAvversari.toFixed(3),
  formatiRose:[[13,13],[7,13]],incontri:prove
},null,2)+'\n');
console.log(`Pregara: ${FASI_PREGARA.length} scene, alto e basso registrati, ${palloni} voli e ${aBraccia} prese nei frame del riscaldamento, ${pieni.length} posti di tribuna.`);
