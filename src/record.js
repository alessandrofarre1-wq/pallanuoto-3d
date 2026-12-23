// RECORD PERSONALI (v1.69, Ale: «record personali: serie di vittorie, gol in una partita, miglior marcatore, rivincita contro chi ti ha
// battuto»). Solo conti sulle partite finite, giocate da Ale: niente partite simulate, nessun numero casuale, nessun effetto sulla gara.
// Il salvataggio (localStorage) e il disegno stanno in record-vista.js.
export const RECORD={ versione:1, marcatori:60, rivincite:12, serie:3, novita:2 };
export const recordVuoti=()=>({ versione:RECORD.versione, gare:0, vinte:0, pari:0, perse:0, serie:0, serieMigliore:0, gol:null, parate:null, scarto:null, marcatori:{}, rivincite:[] });
/** Un salvataggio rovinato o di un'altra versione non blocca il gioco: si riparte da zero. */
export function recordValidi(v){
  if(!v||v.versione!==RECORD.versione||!v.marcatori||typeof v.marcatori!=='object'||!Array.isArray(v.rivincite)) return recordVuoti();
  if(!['gare','vinte','pari','perse','serie','serieMigliore'].every(k=>Number.isInteger(v[k])&&v[k]>=0)) return recordVuoti();
  return { ...recordVuoti(), ...v };
}
/** Chi ha segnato di più in tutte le partite: gol, poi chi ci ha messo meno partite. */
export const classificaMarcatori=(r,quanti=5)=>Object.entries(r.marcatori).map(([id,m])=>({id,...m})).filter(m=>m.gol).sort((a,b)=>b.gol-a.gol||a.gare-b.gare||a.nome.localeCompare(b.nome,'it')).slice(0,quanti);

/**
 * Aggiunge una partita finita. g: { mia, avversaria (codici), fatti, subiti, esito (1, 0, -1; con i rigori chi li vince), rigori, tempo
 * (secondi di un tempo), quando, atleti:[{id,nome,ruolo,gol,parate}] }. Restituisce i record nuovi e le cose da dire nella schermata
 * finale, dalla più importante. La prima partita riempie i record senza annunciarli: non c'è ancora niente da battere.
 */
export function aggiungiPartita(vecchi,g){
  const r=structuredClone(vecchi), novita=[], prima=r.gare===0;
  const gara={ mia:g.mia, avversaria:g.avversaria, fatti:g.fatti, subiti:g.subiti, quando:g.quando, tempo:g.tempo };
  r.gare++; r[g.esito>0?'vinte':g.esito<0?'perse':'pari']++;
  // la rivincita: la squadra che ti ha battuto resta segnata finché non la batti
  const i=r.rivincite.findIndex(x=>x.avversaria===g.avversaria), aperta=i<0?null:r.rivincite[i];
  if(g.esito&&aperta) r.rivincite.splice(i,1);
  if(g.esito>0&&aperta) novita.push({ tipo:'rivincita', avversaria:g.avversaria, fatti:aperta.fatti, subiti:aperta.subiti, rigori:aperta.rigori, volte:aperta.volte });
  if(g.esito<0){ r.rivincite.unshift({ ...gara, rigori:!!g.rigori, volte:(aperta?.volte||0)+1 }); r.rivincite.length=Math.min(r.rivincite.length,RECORD.rivincite); }
  // gol e parate di un atleta in una partita
  const primo=k=>g.atleti.reduce((a,b)=>(b[k]||0)>(a?.[k]||0)?b:a,null);
  for(const k of ['gol','parate']){
    const a=primo(k); if(!a||a[k]<=(r[k]?.quanti||0)) continue;
    if(!prima&&r[k]) novita.push({ tipo:k, quanti:a[k], nome:a.nome, prima:r[k].quanti });
    r[k]={ quanti:a[k], nome:a.nome, ...gara };
  }
  // vittorie di fila: da tre in su si dicono, e si dice quando sono il record
  r.serie=g.esito>0?r.serie+1:0;
  const record=r.serie>r.serieMigliore; if(record) r.serieMigliore=r.serie;
  if(r.serie>=RECORD.serie) novita.push({ tipo:'serie', quanti:r.serie, record });
  const scarto=g.fatti-g.subiti;
  if(g.esito>0&&scarto>(r.scarto?.quanti||0)){
    if(!prima&&r.scarto) novita.push({ tipo:'scarto', quanti:scarto, prima:r.scarto.quanti });
    r.scarto={ quanti:scarto, ...gara };
  }
  // marcatori di tutte le partite; un sorpasso in testa si annuncia
  const capo=classificaMarcatori(r,1)[0];
  for(const a of g.atleti){
    const m=r.marcatori[a.id]||={ nome:a.nome, gol:0, gare:0 }; m.nome=a.nome; m.squadra=g.mia; m.gol+=a.gol||0; m.gare++;
  }
  const testa=classificaMarcatori(r,1)[0];
  if(capo&&testa&&testa.id!==capo.id&&testa.gol>r.marcatori[capo.id].gol) novita.push({ tipo:'marcatore', nome:testa.nome, quanti:testa.gol });
  // nel telefono restano i primi 60: chi non segna esce per primo
  r.marcatori=Object.fromEntries(Object.entries(r.marcatori).sort((a,b)=>b[1].gol-a[1].gol||b[1].gare-a[1].gare).slice(0,RECORD.marcatori));
  return { record:r, novita };
}
