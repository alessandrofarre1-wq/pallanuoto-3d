// ================= FINALE PUNTO A PUNTO (v1.68) =================
// Ale: «nell'ultimo minuto, se il risultato è in bilico, pubblico più forte, telecronaca più tesa e tabellone che lo sottolinea».
// Qui c'è solo la regola che dice QUANDO e il ritmo della tribuna: chi disegna, suona o commenta la legge da qui.
// Solo osservazione: niente caso del gioco, nessun effetto sulla partita.
export const FINALE_TESO=Object.freeze({
  secondi:60,      // ultimo minuto del quarto tempo
  scarto:1,        // pareggio o una rete di differenza
  ultimi:10,       // da qui il tabellone segna anche i decimi e la tribuna non si ferma più
});
export function finaleTeso(g,squadre){
  return g.period===4 && g.clock<=FINALE_TESO.secondi && !g.rigoriFinali && g.state!=='menu' && g.state!=='over'
    && Math.abs(squadre[0].score-squadre[1].score)<=FINALE_TESO.scarto;
}
// Un gol nell'ultimo minuto che riapre, pareggia, sorpassa o chiude una partita in bilico (t ha appena segnato, punteggio già aggiornato).
export function golDaFinale(g,t,avversaria){
  const dopo=t.score-avversaria.score;
  return g.period===4 && g.clock<=FINALE_TESO.secondi && Math.min(Math.abs(dopo),Math.abs(dopo-1))<=FINALE_TESO.scarto;
}
// La tribuna si alza a ondate: all'ingresso nell'ultimo minuto, a ogni nuovo attacco e comunque ogni «passo» secondi; negli ultimi
// dieci una dietro l'altra. La forza cresce con il cronometro. onda(forza, squadra che attacca, ultimi secondi)
export const TIFO_FINALE=Object.freeze({ passo:8, passoUltimi:3, pausa:3, forza:[.35,.85] });
export function creaTifoFinale(onda){
  let acceso=false,attacco=null,ultima=0;
  function osserva(g,squadre){
    if(!finaleTeso(g,squadre)){ acceso=false; return; }
    if(g.state!=='play')return;
    const ultimi=g.clock<=FINALE_TESO.ultimi, trascorsi=ultima-g.clock;
    const nuovo=!!g.possTeam&&g.possTeam!==attacco&&trascorsi>=TIFO_FINALE.pausa;
    if(acceso&&!nuovo&&trascorsi<(ultimi?TIFO_FINALE.passoUltimi:TIFO_FINALE.passo))return;
    acceso=true; attacco=g.possTeam||attacco; ultima=g.clock;
    const [da,a]=TIFO_FINALE.forza;
    onda(da+(a-da)*(1-Math.max(0,g.clock)/FINALE_TESO.secondi),attacco,ultimi);
  }
  return { osserva, acceso:()=>acceso };
}
