// I saluti si svolgono a coppie. La distanza firmata distingue un compagno
// che si sta avvicinando da uno che è appena passato davanti alla spalla.
const limita = v => Math.max(0, Math.min(1, v));
const sfuma = v => { const u = limita(v); return u*u*(3-2*u); };

export function passoDelSaluto(p, progresso, xFila) {
  const direzione = p.team.dir;
  const percorso = 1.60 + (p.n-1)*.90;
  const normale = xFila + direzione*percorso*progresso;
  const aiCapi = sfuma(progresso/.12)*sfuma((1-progresso)/.12);
  const vicino = Math.exp(-normale*normale/8);
  const ritmo = Math.sin(progresso*2*Math.PI + p.uid*.77);
  // Rallenta per il saluto e riallunga il passo dopo aver superato il compagno.
  // Il primo e l'ultimo appoggio combaciano con la fase precedente e successiva.
  p.x = normale - aiCapi*vicino*.58*Math.tanh(normale/1.26)
    + .065*ritmo*Math.sin(Math.PI*progresso)**2;
  p.distanzaPassi = (p.x-xFila)*direzione;
  p.passata = .93 - .19*vicino + .055*ritmo;
  p.gesto = 'cammina';
  p.fx = direzione;
  p.fz = 0;
}

function guardaEAlza(p, altro, punto) {
  const davanti = (altro.x-p.x)*p.team.dir;
  const distanzaLato = Math.abs(altro.z-p.z);
  const anticipo = 2.40+.21*Math.sin(p.uid);
  const guarda = sfuma((anticipo-davanti)/.88)*sfuma((davanti+4.40)/4.05);
  const angolo = Math.atan2(distanzaLato, davanti);
  const carica = sfuma((1.38-davanti)/.95)*sfuma((davanti+.88)/.70);
  const peso = sfuma((.58-davanti)/.51)*sfuma((davanti+.44)/.37);
  // Dopo il contatto si accompagna il passaggio con le spalle senza forzare
  // il collo oltre la sua escursione. Il bacino resta rivolto lungo la corsia.
  p.incontro = {
    guarda, carica, davanti,
    testa: -guarda*Math.min(angolo, 1.95),
    spalle: -guarda*Math.min(.44*angolo,.67),
    cenno: sfuma((.72-davanti)/.50)*sfuma((davanti+.25)/.53),
  };
  p.pesoCinque = peso;
  p.cinque = { mano:1, altro, punto };
  // Il controllore delle falangi della partita apre soltanto la destra.
  if(carica>.18)p.cinqueCambio = { mano:1, u:.50 };
}

export function sincronizzaCinque([casa, ospiti]) {
  const coppie = Math.min(casa.length,ospiti.length);
  for(let i=0;i<coppie;i++){
    const a=casa[i], b=ospiti[i];
    const punto = { x:(a.x+b.x)/2, y:1.75+.065*Math.sin(i*2.39), z:(a.z+b.z)/2 };
    guardaEAlza(a,b,punto);
    guardaEAlza(b,a,punto);
  }
  // Una formazione può presentare più riserve dell'altra. Chi chiude la
  // fila riconosce l'ultimo avversario senza tendere un palmo senza risposta.
  for(const [propri,altri] of [[casa,ospiti],[ospiti,casa]]){
    const ultimo=altri.at(-1);
    if(!ultimo)continue;
    for(let i=coppie;i<propri.length;i++){
      const p=propri[i];
      guardaEAlza(p,ultimo,null);
      p.cinque=null;p.cinqueCambio=null;p.pesoCinque=0;p.incontro.carica=0;
    }
  }
}
