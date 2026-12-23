// ================= AZZERAMENTO DI ATLETI, SQUADRE E PALLA =================
// Lo stesso ordine all'inizio di ogni partita (menu.js, newMatch) e prima di ogni tentativo del training center (sfide.js). Fino alla
// v1.70 era scritto dentro newMatch.
import { resetTap } from './controllo.js';
import { resetDisposizioneTattica } from './entrate.js';
import { applicaSchema, caricaSchema } from './schemi.js';
import { allPlayers, ball, fight, teams } from './stato.js';

export function azzeraGara(){
  // I corpi vengono riutilizzati: i timer assoluti della gara precedente non devono
  // sopravvivere al ritorno del cronometro a zero (pressione, finte, esclusioni, IA).
  for(const p of allPlayers) Object.assign(p,{portiereManuale:false,tuffoArcade:null,stamina:1,excluded:false,pf:0,cut:null,girata:null,act:null,charging:false,chargeT:0,exclUntil:0,stunUntil:0,tackleCD:0,fakeUntil:0,freeThrow:false,qte:null,
    pressatoUntil:0,turnedUntil:0,fakedUntil:0,biteUntil:0,qteDopo:0,fintaFino:0,sfondaT:0,lunge:0,aggrT:0,cinqueUntil:0,cutT:0,ricevutoT:0,arrivoPozzetto:0,contactT:0,decideT:0,reazioneT:0,
    pressatoDa:null,scaricoDopoFinta:false,ricevutoDopoFinta:false,voloTocco:-9,rientro:null,appoggio:null,daChi:null,ricevutoPassaggio:false,ricevutoCambio:false,alVolo:false,voloPronto:false,shootNext:false,fakeUsed:false,fakeCount:0,fintaPronto:0,tiriDiSchiena:0,perno:false,uscendo:false,alPozzetto:false,puoRientrare:false,valutatoPozzetto:false,colpi:[],sprinting:false,scambiatoFino:0});
  for(const t of teams){
    Object.assign(t,{atkPlay:0,defPlay:2,difesaBase:null,rotazioneChiamate:null,schemiVisti:null,cross:false,timeouts:2,vuoleTimeout:false,timeoutFinale:false,parzialeSubito:0,espulsioniT:[],setteAnnunciato:false,fugaFino:0,doubleP:null,doubleUntil:0,nextDrive:0,alaConPalla:null,postiT:-1,posti:null,rallT:-1,rall:null,schema:null,postiAssegnati:null,simulazioni:0,difesaMeno:null,minuti:null,contro:null,apre:null,scambi:0,blocchi:0});
    resetDisposizioneTattica(t);
  }
  // Strategia scelta prima della gara: i posti restano relativi alla porta anche al cambio campo.
  applicaSchema(teams[0],caricaSchema());
  Object.assign(ball,{kind:null,target:null,shooter:null,afterShot:false,flightT:0,saveChecked:false,holdTime:0,shotPower:0,lob:false,raccordoVista:null,raccordoPresa:null,inRete:false,daTiro:false,inUscita:false,rigore:false,cambioLato:false,toccoDifesa:null,ignora:null,skip:false,skipped:false,schizzi:0,lastTeam:null,wx:0,wy:0,wz:0}); ball.intercept.clear();
  Object.assign(fight,{active:false,v:0,boa:null,def:null,holdT:0,decT:0,foamT:0,stato:null,apertura:0,ricevibile:false});
  resetTap();
}
