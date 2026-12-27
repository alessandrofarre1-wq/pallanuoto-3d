import { SEMILARGHEZZA_VASCA } from './profilo-bordo.js';
// Coordinate in metri della vasca reale. I gruppi si preparano nella propria metà;
// il corridoio positivo è il bordo libero, di fronte alle panchine e alla tribuna.
import { HL } from '../costanti.js';
import { FASI_PREGARA } from '../pregara-tempi.js';
import { DURATA_RISCALDAMENTO, preparaEsercizi, stazioneAcqua } from './pregara-esercizi.js';
export { preparaScambi } from './pregara-esercizi.js';
import { posizioneBordo } from './pregara-bordo.js';
import { camminaSulBordo, passoDelSaluto } from './pregara-cinque.js';

import { preparaCerchio, raccogliESchiera } from './pregara-cerchio.js';
const bordo = SEMILARGHEZZA_VASCA;
const durataCerchio=FASI_PREGARA.find(f=>f.fase==='cerchio').durata;
const durataLinea=FASI_PREGARA.find(f=>f.fase==='linea').durata;
export const limita = v => Math.max(0, Math.min(1, v));
export const dolce = v => { const k = limita(v); return k * k * (3 - 2 * k); };
const mix = (a,b,u) => a+(b-a)*u;
const orienta = (p,dx,dz) => { const l=Math.hypot(dx,dz)||1; p.fx=dx/l; p.fz=dz/l; };
export function preparaFiguranti(t) {
  const titolari=t.players.filter(p=>p.scheda);
  const schede=[...titolari.map(p=>p.scheda),...(t.rosa||[]).filter(g=>!titolari.some(p=>p.scheda===g))];
  const capitano=schede.find(g=>g.capitano)||schede.reduce((a,b)=>a.ovr>=b.ovr?a:b,schede[0]);
  const atleti=schede.map((g,i)=>({scheda:g,titolare:titolari[i]||null,team:t,i,n:schede.length,
    capitano:g===capitano,uid:100+t.idx*32+i,isGK:g.ruolo===0,
    mano:g.mano||'D',st:{sht:.85},stamina:1,comparsa:true,phase:i*2.39+t.idx,fx:t.dir,fz:0,z:0,x:0}));
  preparaEsercizi(atleti);
  preparaCerchio(atleti,t.dir);
  return atleti;
}
function fila(p) { return -p.team.dir*(.8+p.i*.90); }
const postoPresentazione=(p)=>[fila(p),bordo+.67+p.team.idx*.89];
// Il posto più vicino alla camera lascia acqua e pedana libere ai due lati.
// Chi ha già finito attraversa il fondo dell'inquadratura verso la stazione successiva.
function scenaAlBordo(p, fase, u, lato) {
  if (p.i >= 3 && p.i % 3 === 0) {
    const ultimoNuotatore=3*Math.floor((p.n-1)/3);
    const passo=Math.min(.58,(HL-1.10-2.8)/ultimoNuotatore);
    p.x = lato*(2.8+p.i*passo);
    p.z = 8.6-.23*(p.i%5)-2.5*u;
    p.secco = false;
    p.oriz = .88;
    p.quota = .014*Math.sin(6*u+p.i);
    p.gesto = 'scatto';
    p.fx = 0;
    p.fz = -1;
    p.vz = -1.1;
    return;
  }
  const altriAlCiglio = p.n-1-Math.floor((p.n-1)/3);
  const posto = p.i-Number(p.i>0)-Math.floor(p.i/3);
  const x = p.i === 0 ? 2.10 : 4.85+posto*(HL-1.10-4.85)/Math.max(1,altriAlCiglio-1);
  posizioneBordo(p, fase, u, lato*x);
}
export function posizionaPregara(p,fase,u,t){
  const verso=p.team.dir,lato=-verso, onda=Math.sin(t*2.6+p.uid)*.025;
  const [xFila,zFila]=postoPresentazione(p);
  p.tiene=false;p.gesto='fermo';p.secco=true;p.registrazione=null;p.rotazioneIncontro=0;p.tuffo=null;p.act=null;p.oriz=0;
  p.faseNuotoCerchio=null;p.riceve=0;p.direzioneRicezione=0;
  p.x=xFila;p.z=zFila;p.quota=.31;p.visibile=true;p.vx=p.vz=0;p.fx=0;p.fz=-1;
  if(fase==='tribuna'){p.visibile=false;return;}
  if(fase==='ingresso'){
    camminaSulBordo(p,xFila,bordo+.85+.07*Math.sin(p.i),verso,(u-1)*5);
  }else if(fase==='secco'){
    p.z=bordo+.85;p.gesto=['spalle','ginocchia','torsione'][p.i%3];orienta(p,.18*verso,-1);
  }else if(fase==='tuffo'){
    scenaAlBordo(p,fase,u,lato);
  }else if(fase==='rientro'){
    if(!p.titolare){p.visibile=false;return;}
    const passo=Math.min(.90,(HL-1.10-.80)/Math.max(1,p.n-1));
    posizioneBordo(p,fase,u,verso*(.80+(p.n-1-p.i)*passo));
  }else if(fase==='acqua'){
    p.quota=onda;
    stazioneAcqua(p,u*DURATA_RISCALDAMENTO);
  }else if(fase==='presentazione'){
    const chiamata=2*u-p.team.idx,attesa=.12+((p.i*7+2)%13)*.045;
    p.gesto='saluto';p.saluto=dolce((chiamata-attesa)/.21)*(1-dolce((chiamata-attesa-.30)/.24));
    p.z=mix(bordo+.66,zFila,dolce(u/.2));orienta(p,.11*verso,1);
  }else if(fase==='cinque'){
    passoDelSaluto(p,u);
  }else if(fase==='cerchio'||fase==='linea'){
    raccogliESchiera(p,fase==='cerchio'?durataCerchio*u:durataCerchio+durataLinea*u,t);
  }
}
