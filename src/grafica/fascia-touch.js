import { Vector3 } from 'three';
import { GW, HL } from '../costanti.js';

const VUOTO=[];
const polso=new Vector3();

// Rettangoli in pixel CSS della diretta. Si rileggono soltanto quando il layout
// cambia: niente misure del DOM nel ciclo della camera.
export function misuraComandiDiretta(){
  const elementi=[...document.querySelectorAll('#joy, #chiamateAttacco, #fight, #tCambi, #emergenzaBoa, #touch .tb:not(.ang)')];
  const testata=[...document.querySelectorAll('#hud, #player, #tac')], scelte=document.getElementById('chiamateAttacco'), cambi=document.getElementById('tCambi');
  const fascia={larghezza:0,altezza:0,rettangoli:[],testata:[]};
  const aggiorna=()=>{
    fascia.larghezza=innerWidth;fascia.altezza=innerHeight;
    const riga=scelte?.getBoundingClientRect();
    fascia.rigaSchemi=riga?.width?riga:null;
    fascia.testata=testata.map(e=>e.getBoundingClientRect()).filter(r=>r.width>0&&r.top>=0&&r.bottom<innerHeight*.32);
    // v1.59: dove comincia la riga degli schemi anche quando è nascosta. La TV ferma la conosce in anticipo e non si sposta quando compare.
    // v2.04: gli schemi sono nella riga in basso e CAMBI in quella sopra; la TV tiene libera la più alta delle due, come prima.
    const tablet=document.body.classList.contains('touch-tablet');
    const sotto=Math.max(...[scelte,cambi].map(e=>e?parseFloat(getComputedStyle(e).bottom):NaN).filter(Number.isFinite));
    fascia.fondoTV=innerHeight-(Number.isFinite(sotto)?sotto:60)-(tablet?52:44);
    fascia.altoTV=tablet?Math.max(42,...fascia.testata.map(r=>r.bottom+4)):42;
    fascia.rettangoli=elementi.map(e=>e.getBoundingClientRect()).filter(r=>r.width>0&&r.top>innerHeight*.28);
  };
  const misure=new ResizeObserver(aggiorna);
  for(const e of [...elementi,...testata])misure.observe(e);
  // La leva flottante cambia posizione al primo tocco e al rilascio pur
  // mantenendo le stesse dimensioni; il trascinamento muove solo il pomello.
  const leva=document.getElementById('joy');
  if(leva)new MutationObserver(()=>{
    if(document.body.classList.contains('touch-tablet'))aggiorna();
  }).observe(leva,{attributes:true,attributeFilter:['style']});
  addEventListener('resize',aggiorna);
  aggiorna();
  return fascia;
}

// Sul pelo dell'acqua il corpo occupa anche lo spazio sotto il punto di presa.
// Si lascia un margine in pixel attorno alla sagoma dei comandi; il raccordo
// laterale evita che un dito un po' più a destra faccia oscillare la camera.
function fondoLibero(fascia,x,rigaPrecedente){
  const h=fascia.altezza, bordo=h*.90;
  let fondo=bordo;
  const n=fascia.rettangoli.length;
  for(let i=0;i<n+Number(!!rigaPrecedente);i++){
    const r=i===n?rigaPrecedente:fascia.rettangoli[i];
    const esterno=Math.max(0,r.left-x,x-r.right);
    const u=Math.max(0,Math.min(1,(esterno-14)/38));
    fondo=Math.min(fondo,r.top-10+(bordo-r.top+10)*u*u*(3-2*u));
  }
  return 1-2*fondo/h;
}

// Trasla la camera lungo la verticale dello schermo. Arretra soltanto se così
// si perderebbe in alto una calotta o la traversa. Gli assi della levetta e
// l'orizzonte sono quelli della ripresa originale, anche durante il raccordo TV.
export function liberaFasciaTouch(camera,game,ball,fascia,stato,dt,pesoLaterale=1){
  camera.updateMatrix();
  const e=camera.matrix.elements,pos=camera.position,tan=Math.tan(camera.fov*Math.PI/360);
  const W=fascia.larghezza, H=fascia.altezza, squadra=game.rimessaLaterale?.squadra||game.possTeam;
  if(!W||!H||!squadra)return;
  // Durante un passaggio gli schemi diventano intoccabili e possono tornare
  // nello stesso posto alla ricezione. Il carrello conserva lo spazio appena
  // visto per seguire il ricevente senza avvicinarsi ai pulsanti fra i due tocchi.
  const volo=ball.state==='flight'&&ball.kind==='pass';
  if(fascia.rigaSchemi){
    stato.riga=fascia.rigaSchemi;stato.possesso=game.possT;stato.larghezza=W;stato.altezza=H;stato.attesa=.45;
  }else if(game.possT!==stato.possesso||W!==stato.larghezza||H!==stato.altezza)stato.riga=null;
  else if(!volo&&stato.riga){
    stato.attesa-=dt;if(stato.attesa<=0)stato.riga=null;
  }
  const rigaPrecedente=fascia.rigaSchemi?null:stato.riga;
  const bassi=stato.punti??(stato.punti=[]), alti=stato.alti??(stato.alti=[]);
  let quanti=0, sopra=0;
  function misura(x,y,z,limiteAlto){
    const dx=x-pos.x,dy=y-pos.y,dz=z-pos.z;
    const d=-(dx*e[8]+dy*e[9]+dz*e[10]);
    if(d<=.5)return;
    const verticale=dx*e[4]+dy*e[5]+dz*e[6];
    const lista=limiteAlto?alti:bassi,indice=limiteAlto?sopra++:quanti++;
    const p=lista[indice]??(lista[indice]={});
    p.d=d;p.verticale=verticale;p.laterale=dx*e[0]+dy*e[1]+dz*e[2];
    p.limite=limiteAlto?1:-1;
  }
  function giocatore(p,inAzione){
    misura(p.x,1.30,p.z,true);misura(p.x,inAzione?-.55:0,p.z,false);
    // Sull'ala bassa il braccio si allunga verso lo spettatore. Alla presa
    // il polso può essere più vicino ai tasti della verticale del busto.
    if(inAzione||p.z>5){
      const mano=p.mesh?.corpo?.ossa?.[p.mano==='S'?'manoS':'manoD'];
      if(mano){
        polso.setFromMatrixPosition(mano.matrixWorld);
        misura(polso.x,polso.y-.16,polso.z+.16,false);
      }
    }
  }
  misura(ball.x,ball.y,ball.z,false);misura(ball.x,ball.y,ball.z,true);
  if(game.rimessaLaterale?.tipo==='controfallo'){
    const {punto}=game.rimessaLaterale;
    misura(punto.x,1.30,punto.z,true);misura(punto.x,-.4,punto.z,false);
  }
  if(game.rimessaLaterale?.battitore)giocatore(game.rimessaLaterale.battitore,true);
  if(ball.holder)giocatore(ball.holder,true);
  if(ball.kind==='pass'&&ball.state==='flight'&&ball.target)giocatore(ball.target,true);
  const dir=squadra.dir,gx=HL*dir;
  if(!game.rimessaLaterale&&ball.x*dir>1){
    for(const p of squadra.players){
      if(!p.isGK&&!p.excluded&&!p.uscendo&&p!==ball.holder&&p!==ball.target&&p.x*dir>=0)giocatore(p,false);
    }
    misura(gx,1.15,-GW,true);misura(gx,1.15,GW,true);
  }
  let arretra=0,abbassa=0;
  // Con la prospettiva, arretrare cambia anche l'ascissa del giocatore.
  // La seconda lettura considera i tasti che troverà nella nuova proiezione.
  for(let i=0;i<2;i++){
    for(let n=0;n<sopra;n++){
      const p=alti[n],x=W*.5*(1+p.laterale/((p.d+arretra)*tan*camera.aspect));
      let margine=H*.055;
      for(const r of fascia.testata??VUOTO){
        const esterno=Math.max(0,r.left-x,x-r.right);
        const u=Math.max(0,Math.min(1,(esterno-10)/28));
        margine=Math.max(margine,(r.bottom+6)*(1-u*u*(3-2*u)));
      }
      p.limite=Math.min(p.limite,1-2*margine/H);
    }
    for(let n=0;n<quanti;n++){
      const p=bassi[n];
      const x=W*.5*(1+p.laterale/((p.d+arretra)*tan*camera.aspect));
      p.limite=Math.max(p.limite,fondoLibero(fascia,x,rigaPrecedente));
      const bisogno=p.limite*p.d*tan-p.verticale;
      for(let j=0;j<sopra;j++){
        const a=alti[j],fasciaLibera=a.limite-p.limite;
        // Due pannelli sovrapposti lasciano una fascia impossibile da ottenere
        // arretrando. In quel caso si sposta verso il basso il portatore.
        if(fasciaLibera>.10){
          const spazio=a.limite*a.d*tan-a.verticale;
          arretra=Math.max(arretra,(bisogno-spazio)/(fasciaLibera*tan));
        }
      }
    }
  }
  for(let n=0;n<quanti;n++){
    const p=bassi[n];
    abbassa=Math.max(abbassa,p.limite*(p.d+arretra)*tan-p.verticale);
  }
  // Un nuovo destinatario è già inquadrato in volo; al cambio di possesso
  // si rilasciano gli spazi tenuti per gli appoggi della precedente squadra.
  const k=1-Math.exp(-7*dt);
  stato.arretra+=Math.max(-12*dt,Math.min(12*dt,(arretra-stato.arretra)*k));
  stato.abbassa+=Math.max(-8*dt,Math.min(8*dt,(abbassa-stato.abbassa)*k));
  const indietro=stato.arretra*pesoLaterale, giu=stato.abbassa*pesoLaterale;
  pos.x+=indietro*e[8]-giu*e[4];
  pos.y+=indietro*e[9]-giu*e[5];
  pos.z+=indietro*e[10]-giu*e[6];
}
