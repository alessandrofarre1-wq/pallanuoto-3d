// Sagome dei pannelli ridisegnate dalle schede elencate nei Crediti. Coordinate distese 120 × 80.
// Il colore di fondo e il numero della calotta vengono sempre dal lato assegnato alla squadra.
const rett = (x,y,w,h,c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const fondo = c => rett(0,0,120,80,c);
const forma = (d,c) => `<path d="${d}" fill="${c}"/>`;
const scritta = (s,x,y,px,c) => `<text x="${x}" y="${y}" fill="${c}" font-family="Arial, sans-serif" font-weight="bold" font-size="${px}" text-anchor="middle">${s}</text>`;
const sfuma = (id,colori) => `<defs><linearGradient id="${id}">${colori.map(([p,c])=>`<stop offset="${p}%" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
const stella = (x,y,r,c) => {
  const punti=Array.from({length:10},(_,i)=>{
    const a=i*Math.PI/5-Math.PI/2, d=i%2?r*.45:r;
    return `${(x+d*Math.cos(a)).toFixed(2)},${(y+d*Math.sin(a)).toFixed(2)}`;
  }).join(' ');
  return `<polygon points="${punti}" fill="${c}"/>`;
};
const scacchi = (x,y,w,h,lato,a,b) => {
  let s=rett(x,y,w,h,a);
  for(let r=0;r*lato<h;r++)for(let c=r%2;c*lato<w;c+=2)
    s+=rett(x+c*lato,y+r*lato,Math.min(lato,w-c*lato),Math.min(lato,h-r*lato),b);
  return s;
};
// I due filetti seguono le cuciture longitudinali del pannello centrale.
const filetti = (c,larghezza=5) => rett(17,0,larghezza,80,c)+rett(103-larghezza,0,larghezza,80,c);
const blu='#11274c', notte='#101f3e', bianco='#f5f4ed', oro='#f6ba14', rosso='#d42037';
const bluFrancia=sfuma('fr',[[0,'#153665'],[24,'#1d4382'],[62,'#142d61'],[100,'#102451']])+fondo('url(#fr)');
const tricoloreFrancia=rett(40,12,13,11,'#172a49')+rett(53,12,13,11,bianco)+rett(66,12,13,11,rosso);
const righeFrancia=filetti('#283757',2.4)+rett(21,0,2.4,80,rosso)+rett(96.6,0,2.4,80,rosso)+tricoloreFrancia;
const coloreSpagna=sfuma('es',[[0,'#10294a'],[40,'#102442'],[52,'#341d48'],[67,'#b51e46'],[77,'#ee4425'],[88,'#f9b812'],[100,'#ffcb13']]);
const calottaSpagna=filetti('#c82235',5)+rett(22,0,2,80,oro)+rett(96,0,2,80,oro)
  +rett(43,13,34,13,rosso)+rett(43,16.3,34,6.4,oro);
const scacchiCroazia=scacchi(0,0,120,80,19.5,bianco,'#d12132');
const scacchiCuffia=scacchi(24,0,72,80,12,bianco,'#d12132');
const stelleRecco=fondo('#f7f6f1')+stella(20,35,17,'#16274b')+stella(72,10,27,'#63c4e7')
  +stella(64,77,16,'#192e50')+stella(17,80,13,'#68c4e9')+rett(91,0,2.4,80,'#163452')+rett(98,0,3.8,80,'#73cee8');
const stelleCuffia=stella(33,16,12,blu)+stella(81,50,13,blu)+stella(43,70,10,'#77c8e8');
const righeRecco=rett(28,0,9,80,bianco)+rett(43,0,15,80,'#72c9e8')+rett(65,0,4,80,bianco)+rett(74,0,13,80,'#73c8e6');
const slipReccoScuro=fondo('#25314d')+rett(90,0,3,80,bianco)+rett(97,0,6,80,'#83d0e9')+rett(108,0,2,80,bianco)+rett(114,0,6,80,'#66c4e7');
const fondoBrescia=fondo('#162b39')+forma('M0 10L32 35 13 54 62 25 36 62 107 0 78 0 50 16 59 0 15 0Z','#7ba316')
  +forma('M1 43L20 9 10 39 36 24 0 66ZM35 78L79 33 67 56 119 12 120 37 86 55 60 79Z','#b0d521')
  +forma('M0 8Q18 62 71 80L56 80Q16 68 0 31Z','#f5f5ee')
  +forma('M1 0Q15 35 53 73L40 68Q13 43 2 17ZM42 0L48 0Q27 37 22 80L17 80Q21 39 42 0Z','#1d568f')
  +forma('M0 25Q19 68 55 80L46 80Q16 65 0 35Z','#688bad');
const righeGreche=fondo(bianco)+rett(0,0,7,80,'#d71932')+rett(36,0,33,80,'#d71932')+rett(96,0,24,80,'#d71932');
const fasciaGreca=rett(38,0,44,80,'#d72233')+rett(46,0,6,80,bianco)+rett(61,0,6,80,bianco)+rett(75,0,6,80,bianco);
const gialloblu=fondo('#102449')+rett(104,0,16,80,'#ecad18');
const canada=sfuma('ca',[[0,'#df243a'],[25,'#b0142c'],[68,'#bd182e'],[100,'#d7293c']])+fondo('url(#ca)')
  +forma('M3 63L31 28 20 60 56 20 33 63 58 47 35 80 7 80Z','#a41a31');
const foglia=forma('M25 42l3-9 4 5 7-5-3 10 5-2-2 4 6-1-3 5 1 1-10 6 1 4-6-2-5 2 1-5-9-5 1-2-3-4 6 1-2-4 4 2-3-9 6 5z',bianco);
const mladost=fondo('#203c91')+Array.from({length:5},(_,i)=>
  `<path d="M-8 ${14+i*11}Q14 ${8+i*12} 31 ${22+i*12}T73 ${24+i*12}" stroke="#34509d" opacity=".8" fill="none" stroke-width="2"/>`).join('');
const split=fondo('#183559')+forma('M0 9L63 37 8 24 48 52 3 35Z',bianco)+forma('M0 14L10 23 0 34Z',rosso);
const serbia=fondo('#17558a')+forma('M11 80Q17 33 65 0H70Q23 34 15 80Z','#c72a40')+forma('M17 80Q24 35 69 0H73Q29 36 20 80Z',bianco);

// Una voce ha davanti e dietro, ed eventualmente la coppia di calotte chiara/scura.
// Le formazioni storiche hanno codici propri e conservano la loro stampa.
export const STAMPE_DIVISE={
  ITA:{fronte:fondo('#152540')+rett(80,0,6,80,'#178557')+rett(86,0,6,80,bianco)+rett(92,0,6,80,'#c63040'),
    retro:fondo('#152540')+'<g transform="rotate(32 95 39)">'+scritta('ITALIA',95,39,12,bianco)+'</g>',
    calotte:[rett(43,0,11,65,'#177e4e')+rett(54,0,11,65,bianco)+rett(65,0,11,65,'#be2937')+scritta('ITA',60,77,14,notte),null]},
  TRI:{fronte:fondo('#162743')+forma('M0 50Q26 60 81 15Q30 56 0 59Z','#3c5a92')+forma('M0 47Q26 54 62 29Q24 55 0 51Z','#dee5eb'),
    retro:fondo('#162743')},
  ESP:{fronte:coloreSpagna+fondo('url(#es)')+scritta('ESP',92,33,10,bianco),retro:coloreSpagna+'<g transform="translate(120) scale(-1 1)">'+fondo('url(#es)')+'</g>'+scritta('ESP',80,35,14,bianco),calotte:[calottaSpagna,calottaSpagna]},
  FRA:{fronte:bluFrancia+scritta('FRA',92,33,12,bianco),retro:bluFrancia+scritta('FRANCE',69,36,13,bianco),calotte:[righeFrancia,righeFrancia]},
  CRO:{fronte:scacchiCroazia,retro:scacchiCroazia+scritta('CROATIA',60,37,16,'#182c69'),calotte:[scacchiCuffia,scacchiCuffia]},
  CAN:{fronte:canada+scritta('Canada',89,34,11,bianco),retro:canada+foglia},
  SRB:{fronte:serbia,retro:serbia+scritta('SRBIJA',73,41,14,bianco)},
  PRO:{fronte:stelleRecco,retro:stelleRecco,scura:[slipReccoScuro,slipReccoScuro+scritta('PRO RECCO',52,33,14,bianco)],calotte:[stelleCuffia,righeRecco]},
  BRE:{fronte:fondoBrescia,retro:fondoBrescia+scritta('BRESCIA',60,40,17,bianco)},
  BAR:{fronte:gialloblu+rett(0,0,7,80,oro)+scritta('CNAB',85,31,9,bianco),retro:gialloblu+scritta('CNAB',53,43,22,bianco),calotte:[filetti(oro),filetti(oro)]},
  OLY:{fronte:righeGreche,retro:righeGreche+scritta('OLYMPIACOS',60,39,12,'#a91e33'),calotte:[fasciaGreca,fasciaGreca]},
  MAR:{fronte:gialloblu+scritta('CNM',89,34,11,oro),retro:gialloblu+scritta('CNM',53,43,29,oro),calotte:[null,filetti('#dfaa28',3)]},
  MLA:{fronte:mladost,retro:mladost,calotte:[filetti('#52bdcd',3),filetti('#52bdcd',3)]},
  SPL:{fronte:split+scritta('JADRAN',89,31,9,bianco),retro:split+scritta('JADRAN',76,36,12,bianco)},
};
export const svgTessuto = disegno => `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80">${disegno}</svg>`;

// Lo stesso taglio di tessuto arriva su titolari, figuranti, riserve e anteprima.
export function applicaDivisa(profilo,calottaSquadra,portiere,slip,pannello){
  const scura=calottaSquadra===0x10284f;
  slip.fromArray(scura?profilo.slipScuro:profilo.slipChiaro);
  if(portiere)pannello.set(-1,-1);
  else pannello.fromArray(scura?profilo.pannelloScuro:profilo.pannelloChiaro);
}
export const tessutoCalottaSquadra=`
  vec3 pannelloCalotta(vec3 base, sampler2D atlante, vec2 origine, vec2 misura, vec3 p) {
    // Solo la striscia di tessuto che dalla fronte passa sopra la nuca; numeri e gusci restano liberi.
    if(origine.x<0. || abs(p.x+.004)>.075)return base;
    float giro=atan(p.z+.05,max(p.y-1.622,.0001));
    vec2 uv=clamp(vec2(.5+(p.x+.004)/.15,.5-.37*giro),0.,1.);
    vec4 stampa=texture2D(atlante,origine+uv*misura);
    return mix(base,stampa.rgb,stampa.a);
  }`;
