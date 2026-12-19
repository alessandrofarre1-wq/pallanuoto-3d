import { GW, HL } from '../costanti.js';

// Rettangoli in pixel CSS della diretta. Si rileggono soltanto quando il layout
// cambia: niente misure del DOM nel ciclo della camera.
export function misuraComandiDiretta(){
  const elementi=[...document.querySelectorAll('#joy, #chiamateAttacco, #fight, #tCambi, #emergenzaBoa, #touch .tb:not(.ang)')];
  const fascia={larghezza:0,altezza:0,rettangoli:[]};
  const aggiorna=()=>{
    fascia.larghezza=innerWidth;fascia.altezza=innerHeight;
    fascia.rettangoli=elementi.map(e=>e.getBoundingClientRect()).filter(r=>r.width>0&&r.top>innerHeight*.28);
  };
  const misure=new ResizeObserver(aggiorna);
  for(const e of elementi)misure.observe(e);
  addEventListener('resize',aggiorna);
  aggiorna();
  return fascia;
}

// Sul pelo dell'acqua il corpo occupa anche lo spazio sotto il punto di presa.
// Si lascia un margine in pixel attorno alla sagoma dei comandi; il raccordo
// laterale evita che un dito un po' più a destra faccia oscillare la camera.
function fondoLibero(fascia,x){
  const h=fascia.altezza, bordo=h*.755;
  let fondo=bordo;
  for(const r of fascia.rettangoli){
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
  const W=fascia.larghezza, H=fascia.altezza, squadra=game.possTeam;
  if(!W||!H||!squadra)return;
  const alto=1-2*Math.min(58,H*.17)/H;
  let spazioAlto=Infinity;
  const bassi=stato.punti??(stato.punti=[]);
  let quanti=0;
  function misura(x,y,z,limiteAlto){
    const dx=x-pos.x,dy=y-pos.y,dz=z-pos.z;
    const d=-(dx*e[8]+dy*e[9]+dz*e[10]);
    if(d<=.5)return;
    const verticale=dx*e[4]+dy*e[5]+dz*e[6];
    if(limiteAlto){spazioAlto=Math.min(spazioAlto,alto*tan*d-verticale);return;}
    const laterale=dx*e[0]+dy*e[1]+dz*e[2];
    const p=bassi[quanti]??(bassi[quanti]={});
    p.d=d;p.verticale=verticale;p.laterale=laterale;p.limite=-1;
    quanti++;
  }
  function giocatore(p){
    misura(p.x,1.30,p.z,true);misura(p.x,-.55,p.z,false);
  }
  misura(ball.x,ball.y,ball.z,false);misura(ball.x,ball.y,ball.z,true);
  if(ball.holder)giocatore(ball.holder);
  if(ball.kind==='pass'&&ball.state==='flight'&&ball.target)giocatore(ball.target);
  const dir=squadra.dir,gx=HL*dir;
  if(ball.x*dir>1){
    for(const p of squadra.players){
      if(!p.isGK&&!p.excluded&&!p.uscendo&&p!==ball.holder&&p.x*dir>=0)giocatore(p);
    }
    misura(gx,1.15,-GW,true);misura(gx,1.15,GW,true);
  }
  let arretra=0,abbassa=0;
  // Con la prospettiva, arretrare cambia anche l'ascissa del giocatore.
  // La seconda lettura considera i tasti che troverà nella nuova proiezione.
  for(let i=0;i<2;i++){
    for(let n=0;n<quanti;n++){
      const p=bassi[n];
      const x=W*.5*(1+p.laterale/((p.d+arretra)*tan*camera.aspect));
      p.limite=Math.max(p.limite,fondoLibero(fascia,x));
      const bisogno=p.limite*p.d*tan-p.verticale;
      arretra=Math.max(arretra,(bisogno-spazioAlto)/((alto-p.limite)*tan));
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
