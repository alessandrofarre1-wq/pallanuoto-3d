// PROVA DEI TASTI DEL CONTROLLER (v1.11, primo passo del punto I: Ale: «Vorrei che il gioco fosse compatibile anche per controller tipo
// Backbone Gamepad BB-02 (o affini) quindi bisogna studiare meglio i controlli»). Nelle Opzioni una schermata mostra in diretta cosa
// arriva al gioco da ogni controller collegato: tasti (con il valore dei grilletti), levette e gli ultimi tasti premuti, con il nome
// del tasto nella mappatura standard e il comando del gioco che oggi usa quel tasto (input.js). Serve a sapere quali tasti del Backbone
// si possono usare davvero: alcuni (il tasto Backbone, la cattura dello schermo) li tiene il sistema e qui non compaiono.
// Mentre la schermata è aperta il controller non comanda il gioco (sospendiPad: Start non riprende la partita in pausa).
// Si aggiorna con un intervallo e non con requestAnimationFrame: le prove nel browser sostituiscono requestAnimationFrame.
import { sospendiPad } from './input.js';

// mappatura standard del W3C (https://w3c.github.io/gamepad/#remapping) e comandi di input.js
export const TASTI_STANDARD=Object.freeze([
  ['A','Passa'], ['B','Taglio · girata · raddoppio'], ['X','Tiro'], ['Y','Palombella'], ['LB','Cambia'], ['RB','Sprint'],
  ['LT','Time-out'], ['RT','Sprint'], ['View · Opzioni','Cambio consigliato'], ['Menu · Start','Pausa'], ['L3 (levetta sinistra premuta)','—'],
  ['R3 (levetta destra premuta)','—'], ['Croce su','Schema A · emergenza sulla boa'], ['Croce giù','Schema C'], ['Croce sinistra','Schema P · blocco'],
  ['Croce destra','Schema B'], ['Home · tasto del controller','—']
]);
export const LEVETTE_STANDARD=Object.freeze([['Levetta sinistra ↔','Nuoto'], ['Levetta sinistra ↕','Nuoto'], ['Levetta destra ↔','—'], ['Levetta destra ↕','—']]);

const $=id=>document.getElementById(id);
let timer=null, ultimi=[], prima=new Map();
const fmt=v=>(Math.round(v*100)/100).toFixed(2).replace('.',',');
const nomeTasto=(gp,i)=>gp.mapping==='standard'&&TASTI_STANDARD[i]?TASTI_STANDARD[i]:[`Tasto ${i}`,'—'];
const nomeLevetta=(gp,i)=>gp.mapping==='standard'&&LEVETTE_STANDARD[i]?LEVETTE_STANDARD[i]:[`Asse ${i}`,'—'];
const leggiPad=()=>{ try{ return [...(navigator.getGamepads?navigator.getGamepads():[])].filter(Boolean); }catch(e){ return []; } };

function disegna(){
  const box=$('provaPadStato'); if(!box) return;
  const pads=leggiPad();
  // ultimi tasti premuti: un tasto entra nell'elenco quando passa da rilasciato a premuto (o un asse supera metà corsa)
  for(const gp of pads){
    const vecchio=prima.get(gp.index)||{b:[],a:[]}, nuovo={b:gp.buttons.map(b=>!!b?.pressed),a:gp.axes.map(v=>Math.abs(v)>0.5?Math.sign(v):0)};
    nuovo.b.forEach((p,i)=>{ if(p&&!vecchio.b[i]){ const [n,c]=nomeTasto(gp,i); ultimi.unshift(`#${i} ${n}${c!=='—'?' → '+c:''} · valore ${fmt(gp.buttons[i].value)}`); } });
    nuovo.a.forEach((s,i)=>{ if(s&&s!==vecchio.a[i]){ const [n]=nomeLevetta(gp,i); ultimi.unshift(`asse ${i} ${n} ${s>0?'+':'−'}1`); } });
    prima.set(gp.index,nuovo);
  }
  ultimi=ultimi.slice(0,8);
  if(!pads.length){
    box.innerHTML='<p class="pp-vuoto">Nessun controller. Collegalo (Bluetooth o cavo) e premi un tasto qualsiasi: il browser lo mostra solo dopo il primo tasto.</p>';
    return;
  }
  box.innerHTML=pads.map((gp,k)=>{
    const tasti=gp.buttons.map((b,i)=>{ const [n,c]=nomeTasto(gp,i), v=b?.value||0;
      return `<div class="pp-tasto${b?.pressed?' on':''}" data-i="${i}"><b>${i}</b><span>${n}</span><small>${c}${v>0.005&&v<0.995?' · '+fmt(v):''}</small><i style="width:${Math.round(v*100)}%"></i></div>`; }).join('');
    const assi=gp.axes.map((v,i)=>{ const [n,c]=nomeLevetta(gp,i);
      return `<div class="pp-asse" data-i="${i}"><span>${i} · ${n}${c!=='—'?' ('+c+')':''}</span><div class="pp-barra"><i style="left:${Math.round((v+1)*50)}%"></i></div><b>${fmt(v)}</b></div>`; }).join('');
    return `<div class="pp-pad"><h3>${k===0?'Controller usato dal gioco':'Altro controller (il gioco usa il primo)'}</h3>
      <p class="pp-nome">${gp.id.replace(/[<>&]/g,'')}</p>
      <p class="pp-info">Mappatura ${gp.mapping==='standard'?'standard: nomi dei tasti affidabili':'non standard: i nomi dei tasti possono non corrispondere'} · ${gp.buttons.length} tasti · ${gp.axes.length} assi</p>
      <div class="pp-tasti">${tasti}</div><div class="pp-assi">${assi}</div></div>`;
  }).join('')+`<div class="pp-ultimi"><h3>Ultimi tasti premuti</h3>${ultimi.length?'<ol>'+ultimi.map(u=>`<li>${u}</li>`).join('')+'</ol>':'<p>Premi un tasto alla volta.</p>'}</div>`;
}
let aperta=false;
export function apriProvaTasti(){
  aperta=true; sospendiPad(true); ultimi=[]; prima=new Map(); disegna();
  if(!timer) timer=setInterval(disegna,60);
}
// il menu la chiude a ogni cambio di schermata, anche all'avvio (menu.js vai('home')), quando input.js può non essere ancora pronto
// (import circolari nel server dei sorgenti): si tocca il controller solo se la schermata era davvero aperta
export function chiudiProvaTasti(){
  if(timer){ clearInterval(timer); timer=null; }
  if(aperta){ aperta=false; sospendiPad(false); }
}
// per le prove: un disegno subito, senza aspettare l'intervallo
export const ridisegnaProvaTasti=disegna;
