// Abitudini fisse di un atleta, dal suo id e senza caso (v0.88; in un file a parte dalla v2.10: lo legge anche il disegno delle finte, che le prove dei
// numeri caricano senza browser, e finte.js porta con sé stato e costanti del gioco).
// hash: da una scritta a un numero fra 0 e 1, sempre lo stesso; chiave: come si riconosce l'atleta
export const hash=str=>{ let h=2166136261; for(let i=0;i<str.length;i++){ h^=str.charCodeAt(i); h=Math.imul(h,16777619); } return ((h>>>0)%100000)/100000; };
export const chiave=g=>g.id!=null?'id|'+g.id:String(g.nome||'')+'|'+(g.num||'');
// vera «quota» volte su cento tra i giocatori, sempre la stessa per lo stesso giocatore (per esempio la mano sopra o sotto la palla nel rigore)
export const abitudine=(g,tag,quota)=>!!g&&hash(chiave(g)+'|'+tag)<quota;
