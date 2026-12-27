// World Aquatics, Singapore 2025, torneo maschile, tabella 3.2.1.2 a pagina 30.
// Il rapporto indica un marcatore per nazionale. Conserviamo il suo ID di rosa,
// così un omonimo o un giocatore dello stesso club non eredita i suoi gol.
const fonte = 'https://resources.fina.org/fina/document/2026/01/29/d065bb42-328a-4922-874e-291f9f8fea36/2025_Singapore_WP_Report_F.pdf#page=30';
const singapore = {
  AUS: ['p_1552b172e2208c00', 15], // Nathan Power
  BRA: ['p_510a90870b97d7bc', 15], // Lucas Andrade
  CAN: ['p_754a73a594f06f51', 26], // Reuel D'Souza
  CHN: ['p_74a8f73a786a73af', 13], // Zhongxian Chen
  CRO: ['p_316bd1eb58725a39', 16], // Luka Bukić
  ESP: ['p_cc9d61fbf3373b0d', 21], // Álvaro Granados
  GRE: ['p_c53c8a0d35291453', 14], // Stylianos Argyropoulos
  HUN: ['p_332d9585a71119cd', 14], // Krisztián Manhercz
  ITA: ['p_620512f49b9060b1', 10], // Lorenzo Bruni
  JPN: ['p_febd7f7aa1012e26', 23], // Yusuke Inaba
  MNE: ['p_c9a31516fbd4af9c', 15], // Filip Gardašević
  ROU: ['p_21028072bd67e55d', 17], // Vlad-Luca Georgescu
  RSA: ['p_bbe037327e34bfb0', 5],  // Brett Sneddon
  SGP: ['p_fb6bd435a0fc410d', 8],  // Wen Zhe Goh
  SRB: ['p_faddb620ba708f7f', 23], // Dušan Mandić
  USA: ['p_19e37b0951327d97', 15], // Ryder Dodd
};

export function marcatoriPregara(teams, al) {
  if (al < '2026-01-29') return; // Data di pubblicazione del rapporto.
  const righe = [];
  for (const t of teams) {
    const codice = t.codice || t.short;
    if (!Object.hasOwn(singapore, codice) || !Array.isArray(t.rosa)) return;
    const [id, gol] = singapore[codice];
    const convocato = t.rosa.find(g => g?.id === id && !g.senzaNome && g.nomeIntero);
    if (!convocato) return;
    righe.push({ codice, nome: convocato.nomeIntero, gol });
  }
  return { torneo: 'Mondiali di Singapore 2025', righe, fonte };
}
