// I totali seguono la scheda della persona, mai il corpo 3D riutilizzato nei cambi.
export const EVENTO_PRESTAZIONE='player_performance';
const positivi=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function refertoInAcqua(p){
  const g=p.scheda;
  if(!g?.inAcqua||g.fuori||p.excluded||p.uscendo)return null;
  const tab=g.tab||{},gol=positivi(g.gol);
  return {gol,parate:p.isGK?positivi(tab.parate):0,recuperi:positivi(tab.recuperi),muri:positivi(tab.muri),
    assist:positivi(tab.assist),perfetto:gol===g.tiriP?gol:0};
}
const finestra=c=>c?.phase==='live'&&c.state==='play'&&!c.tightFinish&&!c.shootout&&!c.replay
  &&(c.quietAnalysisAllowed||c.quietKeeperOutlet||c.historyWindow==='quiet');
export function prestazioneAttuale(event,c,soloFatto=false){
  if(!soloFatto&&!finestra(c))return false;
  const p=c.teams?.flatMap(t=>t.players).find(p=>p.identity===event.protagonista);
  return p?.referto?.[event.campo]===event.numero;
}
export function frasiPrestazioni(clips){
  return clips.map(c=>({id:c.id,speaker:c.speaker,text:c.text,event:EVENTO_PRESTAZIONE,intensity:'medium',mode:'guarded',
    family:'prestazione:'+c.campo,requiredFacts:[c.campo+':'+c.numero],cooldownMs:18000,
    curazione:{matchEligible:true,editorialTier:'preferred',editorialValue:8,editorialKind:'observed_fact',
      editorialReason:'dato-individuale-dal-referto',semanticGroup:'prestazione:'+c.campo}}));
}
export function creaPrestazioni(clips,rosa){
  const nomi=new Map(),misure=new Map(),perId=new Map(clips.map(c=>[c.id,c])),incisi=new Map(),caricamenti=new Set();
  for(const p of rosa)if(p.kind==='player_name'&&p.event==='pass'&&!p.delivery&&p.subject?.id)nomi.set(p.subject.id,p);
  for(const c of clips)if(c.event===EVENTO_PRESTAZIONE){
    const fatto=c.campo+':'+c.numero;
    misure.set(fatto,{campo:c.campo,numero:c.numero,fatto});
    if(!incisi.has(fatto))incisi.set(fatto,[]);
    incisi.get(fatto).push(c);
  }
  const sentite=new Set(),persone=new Map();
  let partita,prossimo=0,numeroProposta=0,ultimoGiocato=-Infinity;
  function proponi(c,ora){
    if(c?.matchId!==partita){
      partita=c?.matchId;sentite.clear();persone.clear();prossimo=0;numeroProposta=0;ultimoGiocato=-Infinity;
    }
    if(!finestra(c)||!c.matchId||ora<prossimo||c.playedSeconds<6||c.playedSeconds-ultimoGiocato<13)return null;
    const opportunita=[];
    for(const t of c.teams)for(const p of t.players){
      const nome=nomi.get(p.identity);
      if(!nome||!p.referto||ora-(persone.get(p.identity)??-Infinity)<35000)continue;
      for(const m of misure.values()){
        const chiave=p.identity+'|'+m.fatto;
        if(p.referto[m.campo]!==m.numero||sentite.has(chiave))continue;
        // A parità di merito preferiamo chi ha il pallone o chi non è ancora stato raccontato.
        const peso=(persone.has(p.identity)?0:5)+(c.ball?.holder?.identity===p.identity?3:0)+
          (m.campo==='perfetto'?1:0)+Math.min(5,m.numero)*.1;
        opportunita.push({...m,chiave,nome:nome.id,protagonista:p.identity,peso});
      }
    }
    prossimo=ora+2200;
    const o=opportunita.sort((a,b)=>b.peso-a.peso)[0];
    if(!o)return null;
    return {id:c.matchId+':prestazione:'+ ++numeroProposta,type:EVENTO_PRESTAZIONE,context:c,priority:25,ttl:2200,time:ora,
      protagonista:o.protagonista,nome:o.nome,campo:o.campo,numero:o.numero,chiave:o.chiave,facts:[o.fatto]};
  }
  function prepara(e,audio){
    const nome=perId.get(nomi.get(e.protagonista)?.clipId);
    for(const clip of [nome,...(incisi.get(e.facts[0])||[])]){
      if(!clip||caricamenti.has(clip.id)||audio.canPlay(clip)===true)continue;
      caricamenti.add(clip.id);
      // I due pezzi possono arrivare subito anche al primo avvio, mentre il
      // resto della rosa sta ancora entrando nella cache offline.
      void audio.preparaClip(clip).catch(()=>false).finally(()=>caricamenti.delete(clip.id));
    }
  }
  function ascoltata(e,ora){
    if(e.context.matchId!==partita)return;
    sentite.add(e.chiave);
    if(e.campo==='perfetto')sentite.add(e.protagonista+'|gol:'+e.numero);
    persone.set(e.protagonista,ora);prossimo=ora+14500;ultimoGiocato=e.context.playedSeconds;
  }
  return {proponi,prepara,ascoltata};
}
