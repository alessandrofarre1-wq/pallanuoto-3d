// Scelte della Carriera condivise dal modulo di creazione, dall'anteprima e dal salvataggio.
import { BARBE, CAPELLI, OCCHI, PELLI, PELURIA, TATUAGGI, ZONE_TATUAGGIO, profiloVisivo, tatuaggiAtleta } from './aspetto.js';

export const OPZIONI_ATLETA=Object.freeze({
  pelle:PELLI, occhi:OCCHI, capelli:Object.keys(CAPELLI), sopracciglia:Object.keys(CAPELLI),
  taglio:['corto','medio_mosso','lungo_mosso'], barba:BARBE, peluria:PELURIA,
  tatuaggio:TATUAGGI, posizioneTatuaggio:ZONE_TATUAGGIO,
});
export const LIMITI_ATLETA=Object.freeze({ altezza:[160,220], peso:[60,145], eta:[16,45], definizione:[-100,100] });

export function interoAtleta(valore,[min,max],predefinito) {
  if(valore==null || String(valore).trim()==='' || !Number.isFinite(Number(valore))) return predefinito;
  return Math.max(min,Math.min(max,Math.round(Number(valore))));
}

// Per una vecchia carriera prendiamo dall'aspetto già in partita i colori e le proporzioni mancanti.
// Le tre lunghezze corrispondono alle ciocche effettivamente visibili sotto la calottina.
export function caratteristicheAtleta(scheda,recuperaMorfologia=false) {
  const aspetto=scheda.aspetto||{}, p=profiloVisivo(scheda,scheda.nazione);
  const altezza=interoAtleta(scheda.altezza,LIMITI_ATLETA.altezza,Math.round(p.heightScale*192));
  const indiceMassa={ snello:24.6, atletico:26.8, robusto:29.2 }[p.bodyBuild];
  const base={
    pelle:PELLI[p.skinTone], occhi:p.eyeColor, capelli:p.hairColor, sopracciglia:p.hairColor,
    taglio:p.hairStyle.startsWith('lungo')?'lungo_mosso':p.hairStyle.startsWith('medio')?'medio_mosso':'corto',
    barba:p.beardStyle, peluria:p.bodyHair, tatuaggi:p.tatuaggi, tatuaggio:p.tatuaggio, posizioneTatuaggio:p.posizioneTatuaggio,
  };
  for(const [chiave,opzioni] of Object.entries(OPZIONI_ATLETA)){
    if(opzioni.includes(aspetto[chiave])) base[chiave]=aspetto[chiave];
  }
  const peso=interoAtleta(scheda.peso,LIMITI_ATLETA.peso,Math.round(indiceMassa*(altezza/100)**2));
  // La carriera precedente non memorizzava le misure: conserva esattamente il punto di partenza del suo modello.
  const origine=aspetto.morfologiaOrigine??(recuperaMorfologia?{
    altezza,peso,spalle:p.forma[3],vita:p.fisico[0],volume:p.fisico[1],definizione:p.fisico[2],
  }:null);
  return { ...base, altezza, peso, ...(origine?{morfologiaOrigine:{...origine}}:{}),
    definizione:interoAtleta(aspetto.definizione,LIMITI_ATLETA.definizione,Math.round(100*p.fisico[2])) };
}

// Salviamo solo i campi dell'atleta che l'editor può cambiare durante una stagione.
// Calendario, età, statistiche e dati di progressione restano nello stato della Carriera.
export function campiModificabili(b,base) {
  const aspetto={ fonte:'editor carriera' };
  const origine=b.morfologiaOrigine??base.morfologiaOrigine;
  if(origine) aspetto.morfologiaOrigine={...origine};
  for(const [chiave,opzioni] of Object.entries(OPZIONI_ATLETA)){
    aspetto[chiave]=opzioni.includes(b[chiave])?b[chiave]:base[chiave];
  }
  aspetto.tatuaggi=tatuaggiAtleta({ tatuaggi:b.tatuaggi??base.tatuaggi, posizioneTatuaggio:aspetto.posizioneTatuaggio, tatuaggio:b.tatuaggio });
  aspetto.tatuaggio=aspetto.tatuaggi[aspetto.posizioneTatuaggio]??'nessuno';
  aspetto.definizione=interoAtleta(b.definizione,LIMITI_ATLETA.definizione,base.definizione);
  return {
    nome:String(b.nome??base.nome).trim().slice(0,18)||'Nuovo',
    cognome:String(b.cognome??base.cognome).trim().slice(0,18)||'Atleta',
    mano:b.mano==='S'||b.mano==='D'?b.mano:base.mano,
    num:interoAtleta(b.numero,[1,15],base.numero),
    altezza:interoAtleta(b.altezza,LIMITI_ATLETA.altezza,base.altezza),
    peso:interoAtleta(b.peso,LIMITI_ATLETA.peso,base.peso), aspetto,
  };
}
