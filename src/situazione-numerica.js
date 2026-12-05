// Solo i corpi della formazione in acqua: la rosa e le comparse dei cambi
// non appartengono a team.players. Chi sta uscendo conta fino allo scambio.
// Nessuna dipendenza dal DOM, dallo stato della partita o dal caso.
export const giocatoriEffettivi = t => t.players.filter(p=>!p.isGK&&!p.excluded);
export const effettivi = t => t.players.reduce((n,p)=>n+(!p.isGK&&!p.excluded?1:0),0);

export function situazioneNumerica(t,avversaria){
  const propri=effettivi(t),avversari=effettivi(avversaria),scarto=propri-avversari;
  return {propri,avversari,scarto,paritaPiena:propri===6&&avversari===6,
    paritaRidotta:scarto===0&&propri<6};
}

// Un'esclusione per parte può lasciare un difensore vivo sull'espulso e un
// attaccante vivo scoperto. Si riparano solo questi buchi, senza azzerare le
// consegne già avvenute; il rientro conserva tutti gli accoppiamenti vivi.
// Restituisce la mappa originale se non serve cambiare niente.
export function riparaAccoppiamenti(t,avversaria,uomini,controllato=null){
  if(!uomini.some(a=>a?.excluded))return uomini;
  const difensori=giocatoriEffettivi(t),attaccanti=giocatoriEffettivi(avversaria);
  const coperti=new Set(difensori.map(d=>uomini[d.i]).filter(a=>a&&!a.excluded));
  // La consegna del controllato resta riservata anche nell'istante prima
  // dell'autoswitch per un'esclusione: non duplicarla su un compagno.
  const riservato=t.players.includes(controllato)?uomini[controllato.i]:null;
  const scoperti=new Set(attaccanti.filter(a=>!coperti.has(a)&&a!==riservato));
  let mappa=uomini;
  for(const d of difensori){
    if(d===controllato||!uomini[d.i]?.excluded||!scoperti.size)continue;
    let scelto=null,distanza=Infinity;
    for(const a of scoperti){
      const metri=Math.hypot(d.x-a.x,d.z-a.z);
      if(metri<distanza){scelto=a;distanza=metri;}
    }
    if(!scelto)continue;
    if(mappa===uomini)mappa=[...uomini];
    // Scambiare anche la consegna dell'espulso conserva la corrispondenza
    // uno a uno al rientro, senza toccare altri difensori vivi.
    const espulso=t.players.find(p=>p!==controllato&&p.excluded&&!p.isGK&&mappa[p.i]===scelto);
    if(espulso)mappa[espulso.i]=uomini[d.i];
    mappa[d.i]=scelto;scoperti.delete(scelto);
  }
  return mappa;
}
