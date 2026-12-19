// La tribuna e la regia osservano la stessa ricezione nella zona centrale.
// Il motore conserva soltanto l'ultima presa effettiva del destinatario.
export const inZonaCentrale=(p,porta)=>!!p&&Number.isFinite(porta)
  &&Math.abs(porta-p.x)<=4.2&&Math.abs(p.z)<=2.5;
let presa=null;
export function osservaPresa(ricezione,porta,tempo){
  const p=ricezione?.p;
  presa=p&&!p.isGK&&!p.freeThrow&&inZonaCentrale(p,porta)
    ?{p,scheda:p.scheda,tempo,porta}:null;
}
export function creaAttesaTribuna(cambia){
  let attuale=null,vista=null,prossima=-Infinity,tempoPrima=-Infinity;
  return function aggiorna(game,ball){
    if(game.time<tempoPrima||game.state==='menu')prossima=-Infinity;
    tempoPrima=game.time;
    const viva=game.state==='play'&&!game.penalty&&!game.rigoriFinali&&ball.state==='held'
      &&presa&&ball.holder===presa.p&&presa.p.scheda===presa.scheda&&!presa.p.freeThrow
      &&game.time>=presa.tempo&&game.time-presa.tempo<=1.2&&inZonaCentrale(presa.p,presa.porta);
    if(attuale&&(!viva||attuale!==presa)){attuale=null;cambia(null);}
    if(presa===vista)return;
    vista=presa;
    if(viva&&game.time>=prossima){
      attuale=presa;prossima=game.time+4;cambia(presa.p);
    }
  };
}
