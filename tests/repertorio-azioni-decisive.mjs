// Percorsi controllati negli stessi segnali del gioco: scelte editoriali
// possibili in un’azione. La frequenza e il tempo di volo dei tiri vengono
// invece misurati dalle partite registrate, non stimati da questa prova.
import assert from 'node:assert/strict';
import { createCommentaryAdapter } from '../src/telecronaca/adapter.js';
import { snapshotMatch, snapshotPlayer, snapshotShot } from '../src/telecronaca/contesto.js';
import { emettiSegnale } from '../src/telecronaca/segnali.js';

export function esercitaAzioniDecisive(rose, visita) {
  const posizioni = [[11,.7], [8,6.6], [3,0], [3,-7.2]];
  const gesti = ['polso','beduina','sciarpa','rovesciata','schizzo','palombella','shot'];
  for (const [x,z] of posizioni) for (const uomoInPiu of [false,true]) {
    const teams = rose.map((t,idx) => ({idx,codice:t.codice,dir:idx?-1:1,score:0,players:[]}));
    for (const team of teams) team.players = rose[team.idx].rosa.slice(0,7).map((scheda,i) => ({
      scheda,team,uid:team.idx*20+i,isGK:scheda.ruolo===0,name:scheda.nome,mano:scheda.mano,
      x:team.dir*(i-7),z:i-3,fx:team.dir,fz:0,num:i+1,pf:0,stamina:1,excluded:false,
    }));
    const [att,dif]=teams, portiere=dif.players.find(p=>p.isGK);
    const boa=att.players.find(p=>p.scheda.ruolo===1), esterno=att.players.find(p=>p.scheda.ruolo>1);
    const difensore=dif.players.find(p=>!p.isGK), compagno=dif.players.at(-1);
    const gioco={state:'play',period:1,clock:180,shot:26,time:0,possTeam:att};
    const palla={state:'held',holder:esterno,kind:null,revisioneTiro:0};
    const stat={squadre:teams.map(()=>({superiorita:0,superioritaGol:0}))};
    let segnala;
    const errori=[];
    const osservatore=createCommentaryAdapter({now:()=>gioco.time*1000,
      readState:()=>snapshotMatch({game:gioco,ball:palla,teams,stat,halfLength:12.5,halfWidth:10,periodLength:180,generation:1}),
      subscribeAnnouncements:f=>{segnala=f;return()=>{};},onDebug:e=>errori.push(e),onEvent:visita});
    try {
      function fischia(tipo,titolo,p,extra={},dettaglio='') {
        segnala(tipo,null,{titolo,p,squadra:p.team,extra,dettaglio});
      }
      Object.assign(esterno,{x,z,freeThrow:true});
      fischia('fallo','Fallo',difensore,{battitoreUid:esterno.uid});
      for (const breve of ['spinta','blocco irregolare','dentro i 2 metri','addosso al difensore','braccio fermo']) {
        if (breve==='dentro i 2 metri' && x<10.5) continue;
        fischia('fallo','Fallo in attacco',esterno,{breve});
      }
      for (let espulsione=1;espulsione<=3;espulsione++) {
        gioco.time+=12;gioco.clock-=12;
        const escluso=espulsione===3?compagno:difensore;
        escluso.pf++;escluso.excluded=true;
        stat.squadre[0].superiorita++;
        fischia('espulsione','Espulsione',escluso,{origine:x>10.5?'centro':'altro',aiDueMetri:x>10.5 && Math.abs(z)<=2.5});
        if (espulsione===3) {
          difensore.excluded=true;difensore.pf++;
          stat.squadre[0].superiorita++;
          fischia('espulsione','Espulsione',difensore,{origine:'altro'});
        }
        gioco.time+=18;gioco.clock-=18;
        escluso.excluded=false;
        fischia('info','Rientro',escluso,{},'fine espulsione');
      }
      // Altro possesso: dopo il terzo personale entra la prima riserva.
      const riserva=rose[1].rosa.slice(7).find(p=>p.ruolo>0);
      if (riserva) Object.assign(difensore,{scheda:riserva,name:riserva.nome,mano:riserva.mano,pf:0});
      difensore.excluded=uomoInPiu;
      for (const gesto of gesti) {
        const diSpalle=['beduina','sciarpa','rovesciata'].includes(gesto);
        if ((diSpalle || gesto==='schizzo') && x<10.5) continue;
        const p=diSpalle?boa:esterno;
        Object.assign(p,{x,z,freeThrow:false});
        for (const esito of ['presa','respinta','rete']) {
          gioco.time+=2;gioco.clock-=2;gioco.possTeam=att;gioco.state='play';
          const distanza=Math.hypot(12.5-x,z);
          Object.assign(palla,{state:'flight',kind:'shot',holder:null,shooter:p,daTiro:true,inRete:false,toccoDifesa:null,
            toccoPortiere:false,skipped:false,lob:gesto==='palombella',tipoTiro:uomoInPiu?'superiorita':'perimetro',
            revisioneTiro:palla.revisioneTiro+1,tiroReplay:{uid:p.uid,squadra:att.codice,numero:p.num,nome:p.name,tipo:gesto==='palombella'?'shot':gesto,distanza,rigore:false}});
          emettiSegnale('shot_released',{shooter:snapshotPlayer(p),shot:snapshotShot(palla)});
          if (esito==='rete') {
            palla.state='dead';palla.inRete=true;att.score++;p.scheda={...p.scheda,gol:(p.scheda.gol||0)+1};
            gioco.state='goal';
            fischia('gol','Gol',p);
          } else {
            palla.state=esito==='presa'?'held':'free';palla.holder=esito==='presa'?portiere:null;palla.toccoPortiere=true;
            fischia('parata','Parata!',portiere,{esitoConfermato:true},esito);
          }
        }
      }
      assert.deepEqual(errori,[]);
    } finally { osservatore.dispose(); }
  }
}
