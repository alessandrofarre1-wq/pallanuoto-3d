// Funzione autonoma, condivisa dal test in Chromium e dalla cattura dei cambi.
export function misuraGestiCambio(uscente,riserva){
  function articolazioni(p){
    const c=p?.mesh?.corpo;
    if(!c?.prese?.D||!c?.prese?.S)return null;
    const pos=o=>o.getWorldPosition(o.position.clone());
    const xyz=v=>[v.x,v.y,v.z];
    const mano=l=>{
      const osso=c.prese[l],q=osso.getWorldQuaternion(osso.quaternion.clone());
      const normale=c.normaliPrese[l].clone().applyQuaternion(q).normalize();
      return {p:xyz(pos(osso)),n:xyz(normale)};
    };
    return {D:mano('D'),S:mano('S'),testa:xyz(pos(c.ossa.testa)),
      piedeD:xyz(pos(c.ossa.piedeD)),piedeS:xyz(pos(c.ossa.piedeS)),puntaD:xyz(pos(c.ossa.puntaD)),puntaS:xyz(pos(c.ossa.puntaS))};
  }
  const corpo=articolazioni(riserva),a=uscente?.cinqueCambio,b=riserva?.cinqueCambio;
  let cinque=null;
  if(a&&b&&corpo){
    const la=articolazioni(uscente)?.[a.mano>0?'D':'S'],lb=corpo[b.mano>0?'D':'S'];
    if(la)cinque={u:a.u,reciproci:a.altro===riserva&&b.altro===uscente,
      distanza:Math.hypot(...la.p.map((x,i)=>x-lb.p[i])),
      prodottoNormali:la.n.reduce((s,x,i)=>s+x*lb.n[i],0),palmoA:la.p,palmoB:lb.p};
  }
  return {corpo,uTuffo:riserva?.tuffoCambio??null,cinque};
}
