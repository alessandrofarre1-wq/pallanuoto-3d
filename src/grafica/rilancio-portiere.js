// RILANCIO DEL PORTIERE, DISEGNO (v2.17, dal video del portiere di Ale fra 32,3 e 33,5 s). Nel video chi rilancia lungo esce dall'acqua fino al costume,
// porta la palla indietro a braccio quasi teso con l'altra mano avanti sul pelo dell'acqua, lancia nel punto più alto e ridiscende piano. Nel gioco il
// portiere passava restando basso, con la palla sopra la testa. Qui si decide soltanto quanto e quando: il corpo sale in pose.js (alzaRilancio), il braccio
// arretra con lo stesso gesto del tiro fino al costume (gestoRilancio in tiro-plask-vista.js). Il passaggio, i suoi tempi e p.ballW non cambiano: i tempi
// del gioco sono più stretti di quelli del video (0,24 s dalla palla alta al lancio, nel video circa 0,45), quindi la discesa continua a gesto finito.
// da/pieno: metri del passaggio fra cui la salita passa da niente a tutta (il passaggio corto resta basso); su: quanto sale il corpo (unità del corpo,
// ×1,10 = metri: 0,17 = 19 cm); quota: metri in più concessi al bacino (da 22 a 10 cm sotto il pelo dell'acqua); tiene/scende: secondi in alto dopo il
// lancio e secondi per tornare giù; dritto: quanto può essere disteso il corpo alla partenza; molla: secondi in cui il braccio torna se il gesto si interrompe;
// gesto: braccio che lancia indietro (rad), spalla che arretra, gomito che si distende, braccio libero in avanti (rad) e quanto si distende.
export const RILANCIO_PORTIERE=Object.freeze({ da:6, pieno:10, su:0.17, quota:0.12, tiene:0.04, scende:0.6, dritto:0.25, molla:0.15,
  gesto:Object.freeze({ braccio:0.22, busto:0.14, gomito:0.5, libero:0.8, teso:0.5 }) });
const tra=v=>Math.max(0,Math.min(1,v)), dolce=v=>{ v=tra(v); return v*v*(3-2*v); };
// Quanto è alto adesso il portiere che rilancia (0-1). Lo stato sta in p.rilancioVista: la quota si decide alla partenza del passaggio e non cambia; se il
// gesto finisce o viene interrotto si scende da dove si è, senza salti.
// Lo stato tiene un tempo della gara (giu): a una gara nuova lo cancella azzera-gara.js (RICORDI), come chiede tests/gara-nuova-v176.mjs.
export function rilancioPortiere(p,ora,oriz=0){
  const R=RILANCIO_PORTIERE, a=p.act; let s=p.rilancioVista;
  if(p.isGK&&a&&a.kind==='pass'&&a.aim&&a.rilancio===undefined){
    a.rilancio=!a.rovesciato&&!p.excluded&&oriz<R.dritto?dolce((Math.hypot(a.aim[0]-p.x,a.aim[1]-p.z)-R.da)/(R.pieno-R.da)):0;
    if(a.rilancio>0) s=p.rilancioVista={atto:a,quota:a.rilancio,v:s?.v||0,parte:s?.v||0,giu:null,da:0,braccio:0,libero:0,schizzo:false,dx:a.aim[0]-p.x,dz:a.aim[1]-p.z};
  }
  if(!s) return 0;
  if(a&&a===s.atto&&s.giu===null){
    const lancio=a.wind+a.frusta;
    s.v=s.parte+(s.quota-s.parte)*dolce(a.t/lancio);
    if(a.t>=lancio+R.tiene){ s.giu=ora; s.da=s.v; }
  }else{
    if(s.giu===null||ora<s.giu){ s.giu=ora; s.da=s.v; }
    const u=(ora-s.giu)/R.scende;
    if(u>=1){ p.rilancioVista=null; return 0; }
    s.v=s.da*(1-dolce(u));
  }
  return s.v;
}
// Quanto il braccio è indietro con la palla (0-1): arretra nella carica e torna sulla posa del passaggio prima del lancio; a gesto interrotto torna da solo
export function braccioRilancio(p,dt){
  const s=p.rilancioVista; if(!s) return 0;
  const a=s.atto;
  if(p.act===a&&s.giu===null){
    const giu=a.wind+a.frusta*0.9, su=Math.min(giu-0.04,Math.max(0.08,a.wind*0.8));
    s.braccio=s.quota*dolce(a.t/su)*(1-dolce((a.t-su)/(giu-su)));
  }else s.braccio=Math.max(0,s.braccio-dt/RILANCIO_PORTIERE.molla);
  return s.braccio;
}
// Quanto il braccio libero è avanti sul pelo dell'acqua (0-1): sale con il corpo e torna giù nell'accompagnamento, prima che il portiere si rimetta in attesa
export function liberoRilancio(p,dt){
  const s=p.rilancioVista; if(!s) return 0;
  const a=s.atto;
  if(p.act===a){ const lancio=a.wind+a.frusta; s.libero=s.v*(1-dolce((a.t-lancio)/Math.max(0.05,0.8*(a.recupero||0.3)))); }
  else s.libero=Math.max(0,s.libero-dt/RILANCIO_PORTIERE.molla);
  return s.libero;
}
