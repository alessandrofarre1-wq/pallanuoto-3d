// Pose del viso sul rig v12. Le chiavi sono in secondi della clip scheletrica, anche nel replay.
// La bocca che chiama, il sopracciglio che ascolta e lo sbattere delle palpebre hanno tempi diversi.
const pose = {
  neutra: {},
  raccoglie: {sopracciglia_aggrottate:.22, occhi_stretti:.14, labbra_strette:.35, mento_su:.13},
  inspira: {sopracciglia_su:.27, sopracciglia_su_interno:.18, bocca_aperta:.19},
  ascolta: {sopracciglia_su:.52, sopracciglia_su_interno:.18, occhi_spalancati:.16, labbra_strette:.15},
  attento: {sopracciglia_su:.25, sopracciglia_aggrottate:.18, occhi_stretti:.32, labbra_strette:.25},
  commosso: {sopracciglia_su_interno:.44, guance_su:.17, mento_su:.30, labbra_strette:.30},
  accenna: {sorriso_d:.30, sorriso_s:.23, guance_su:.28, occhi_stretti:.23, bocca_aperta:.045},
  prepara: {sopracciglia_aggrottate:.41, sopracciglia_giu:.20, occhi_stretti:.32, labbra_strette:.36},
  serra: {labbra_strette:.78, mento_su:.31, sopracciglia_aggrottate:.64, sopracciglia_giu:.34, occhi_stretti:.27},
  sfogo: {bocca_aperta:.59, bocca_larga:.16, labbro_su:.23, sopracciglia_aggrottate:.46, sopracciglia_giu:.16, occhi_stretti:.38, guance_su:.17},
  sollievo: {sorriso_d:.56, sorriso_s:.44, guance_su:.46, occhi_stretti:.23, sopracciglia_su_interno:.18, bocca_aperta:.12},
  espira: {bocca_aperta:.36, sopracciglia_aggrottate:.23, occhi_stretti:.36, guance_su:.09},
  chiama: {bocca_aperta:.46, bocca_larga:.13, sopracciglia_su:.30, guance_su:.07},
  esulta: {bocca_aperta:.50, bocca_larga:.21, sorriso_s:.17, sorriso_d:.22, sopracciglia_su:.42, guance_su:.26},
};
const ascolto = [[0,'neutra'],[.46,'inspira'],[.97,'ascolta'],[1.48,'attento'],[1.76,'ascolta'],[2.12,'accenna'],[2.48,'neutra']];
const cuore = [[0,'neutra'],[.45,'inspira'],[.90,'commosso'],[1.16,'accenna'],[1.47,'commosso'],[1.88,'accenna'],[2.44,'neutra']];
const richiamo = [[0,'neutra'],[.48,'raccoglie'],[.92,'inspira'],[1.38,'chiama'],[1.73,'espira'],[2.03,'accenna'],[2.45,'neutra']];
const acqua = [[0,'neutra'],[.47,'inspira'],[.76,'prepara'],[.93,'espira'],[1.17,'prepara'],[1.38,'espira'],[1.74,'raccoglie'],[2.07,'accenna'],[2.43,'neutra']];
const pugno = [[0,'neutra'],[.50,'prepara'],[1.08,'esulta'],[1.41,'espira'],[1.78,'accenna'],[2.43,'neutra']];
const saluto = [[0,'neutra'],[.55,'inspira'],[.97,'accenna'],[1.29,'chiama'],[1.71,'accenna'],[2.36,'neutra']];
const portiere = [[0,'neutra'],[.58,'inspira'],[1.02,'chiama'],[1.47,'esulta'],[1.90,'espira'],[2.43,'neutra']];
// Nel pugno alto il polso supera la spalla a ~0,83 s e culmina a 1 s.
// Nel pugno raccolto le mani restano davanti al torace: il fiato esce più tardi.
const sfoghi={
  celebrate_water_throw:{chiavi:[[0,'neutra'],[.60,'serra'],[1.04,'sfogo'],[1.44,'espira'],[1.90,'sollievo'],[2.53,'neutra']],battiti:[1.32]},
  celebrate_fist_pump_overhead:{chiavi:[[0,'neutra'],[.61,'serra'],[.99,'sfogo'],[1.34,'espira'],[1.75,'sollievo'],[2.05,'accenna'],[2.43,'neutra']],battiti:[1.53]},
  celebrate_charge_up_fist_pump:{chiavi:[[0,'neutra'],[.70,'serra'],[1.10,'sfogo'],[1.42,'espira'],[1.85,'sollievo'],[2.11,'accenna'],[2.43,'neutra']],battiti:[1.63]},
};
// La prima levata invita; nella seconda, più larga, il giocatore chiama
// davvero gli spalti e poi torna a sorridere mentre riabbassa il braccio.
const curva=[[0,'neutra'],[.47,'ascolta'],[.68,'inspira'],[.95,'accenna'],[1.24,'inspira'],[1.72,'chiama'],[2.00,'sollievo'],[2.43,'neutra']];
const gesti = {
  celebrate_water_throw:{chiavi:[[0,'neutra'],[.54,'inspira'],[.81,'raccoglie'],[1.12,'esulta'],[1.68,'sollievo'],[2.53,'neutra']],battiti:[1.32]},
  celebrate_lift_crowd:{chiavi:curva,battiti:[1.14]},
  celebrate:{chiavi:saluto, battiti:[1.83]},
  celebrate_point_assist:{chiavi:saluto, battiti:[1.74]},
  celebrate_fist_pump_overhead:{chiavi:pugno, battiti:[.76]},
  celebrate_double_fist_pump:{chiavi:pugno, battiti:[1.46]},
  celebrate_bolt_to_di_world:{chiavi:saluto, battiti:[.66]},
  celebrate_charge_up_fist_pump:{chiavi:pugno, battiti:[.72]},
  celebrate_listen_crowd:{chiavi:ascolto, battiti:[.68]},
  celebrate_heart_taps:{chiavi:cuore, battiti:[1.39]},
  celebrate_call_team:{chiavi:richiamo, battiti:[.67]},
  celebrate_water_slap:{chiavi:acqua, battiti:[.92,1.37]},
  goalie_save_arms_wide:{chiavi:portiere, battiti:[1.85]},
  goalie_save_fist_roar:{chiavi:pugno, battiti:[.68]},
};

export function preparaMimica(indici) {
  return Object.fromEntries(Object.entries(pose).map(([nome,forme])=>[nome,
    Object.entries(forme).filter(([f])=>f in indici).map(([f,peso])=>[indici[f],peso])]));
}
const dolce = t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};

// La quota dell'onda cambia l'istante del colpo. Si prepara il respiro sulla discesa;
// all'impatto si segue la palma che ha incontrato davvero l'acqua, anche sul mancino.
function faseSchiaffo(es,t) {
  if(t<=.47 || t>=1.74) return t;
  const forte=es.manoS?1:0;
  const primo=es.colpiAcqua?.[forte]?.tempo ?? .90;
  const secondo=es.colpiAcqua?.[1-forte]?.tempo ?? primo+.45;
  // Il filtro dei morph impiega circa un fotogramma a raggiungere l'accento.
  const a=.95,b=1.40;
  if(t<primo) return .47+(t-.47)*(a-.47)/(primo-.47);
  if(t<secondo) return a+(t-primo)*(b-a)/(secondo-primo);
  return b+(t-secondo)*(1.74-b)/(1.74-secondo);
}

export function mimicaEsultanza(V, nome, es) {
  const gesto=(es.emozioneGol==='liberatoria'&&sfoghi[nome])||gesti[nome];
  if (!gesto) return false;
  const {peso}=es, tempo=gesto.chiavi===acqua?faseSchiaffo(es,es.tempo):es.tempo;
  const {chiavi,battiti}=gesto;
  let i=1;
  while (i<chiavi.length-1 && tempo>chiavi[i][0]) i++;
  const [inizio,da]=chiavi[i-1],[fine,a]=chiavi[i];
  const k=dolce((tempo-inizio)/(fine-inizio));
  V.voluti.fill(0);
  for (const [j,w] of V.mimica[da]) V.voluti[j]=(1-k)*w*peso;
  for (const [j,w] of V.mimica[a]) V.voluti[j]+=k*w*peso;
  for (const t of battiti) {
    // Palpebre: chiusura più rapida della riapertura, breve protezione dagli spruzzi.
    const delta=tempo-t;
    if (delta<=-.074 || delta>=.13) continue;
    const battito=(delta<0?dolce(1+delta/.074):1-dolce(delta/.13))*.75*peso;
    for (const forma of ['occhio_chiuso_d','occhio_chiuso_s']) {
      const j=V.indici[forma];
      if (j!==undefined) V.voluti[j]=battito;
    }
  }
  return true;
}
