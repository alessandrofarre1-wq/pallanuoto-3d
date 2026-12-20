// Sonda offline. Usa solo la pelle deformata dei giocatori in scena.
export function preparaContattiSchiena(boa, palla) {
  const C = boa.mesh.corpo;
  let mesh;
  C.radice.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
  if (!mesh) throw Error('Manca la pelle animata del tiratore');
  const geo = mesh.geometry, indici = geo.index, V = palla.position.constructor;
  const pesi = geo.attributes.skinWeight, ossa = geo.attributes.skinIndex;
  const lato = boa.mano === 'S' ? 'l' : 'r';
  const nomi = mesh.skeleton.bones.map(b => b.name);
  const regione = [], facce = [], campioni = { braccio: [], avambraccio: [], mano: [] };
  const centroBraccio = C.ossa['brac' + boa.mano], gomito = C.ossa['avam' + boa.mano];
  for (let i = 0; i < pesi.count; i++) {
    let k = 0;
    for (let j = 1; j < 4; j++) if (pesi.getComponent(i, j) > pesi.getComponent(i, k)) k = j;
    const nome = nomi[ossa.getComponent(i, k)];
    regione[i] = nome === 'head' || nome.startsWith('neck_') ? 'capo' : /^(spine_|pelvis|clavicle_)/.test(nome) ? 'tronco' : null;
    if (!nome.endsWith('_' + lato)) continue;
    if (nome === 'upperarm_' + lato) campioni.braccio.push(i);
    else if (nome === 'lowerarm_' + lato) campioni.avambraccio.push(i);
    else if (/^(hand|thumb|index|middle|ring|pinky)_/.test(nome)) campioni.mano.push(i);
  }
  const usati = new Set(Object.values(campioni).flat());
  const punti = Array.from({length: pesi.count}, () => new V());
  for (let j = 0; j < indici.count; j += 3) {
    const ids = [indici.getX(j), indici.getX(j + 1), indici.getX(j + 2)];
    if (!ids.every(i => regione[i])) continue;
    for (const i of ids) usati.add(i);
    facce.push({ capo: ids.filter(i => regione[i] === 'capo').length >= 2, a: punti[ids[0]], b: punti[ids[1]], c: punti[ids[2]], ab: new V(), ac: new V(), n: new V() });
  }
  if (!facce.length || Object.values(campioni).some(a => !a.length)) throw Error('Superfici anatomiche assenti');
  const ap = new V(), asse = new V(), spalla = new V(), centro = new V(), vicino = new V(), d = new V();
  const distSeg = (p, a, b) => {
    d.subVectors(b, a);
    const t = Math.max(0, Math.min(1, ap.subVectors(p, a).dot(d) / (d.lengthSq() || 1)));
    return vicino.copy(a).addScaledVector(d, t).distanceToSquared(p);
  };
  // Distanza euclidea del punto dal triangolo, considerando anche tutti e tre i bordi.
  const distanza2 = (p, f) => {
    ap.subVectors(p, f.a);
    const h = ap.dot(f.n), b = ap.dot(f.ab), c = ap.dot(f.ac);
    const u = (f.cc * b - f.bc * c) * f.inv, v = (f.bb * c - f.bc * b) * f.inv;
    if (u >= 0 && v >= 0 && u + v <= 1) return h * h;
    return Math.min(distSeg(p, f.a, f.b), distSeg(p, f.b, f.c), distSeg(p, f.c, f.a));
  };
  // Un punto è interno se, lungo X, incontra i due lati del tronco, con entrambe
  // le normali rivolte in uscita. Le aperture agli attacchi delle braccia restano aperte.
  const fasce = new Map(), striscia = y => Math.floor(y / .05);
  const interno = p => {
    let neg = -Infinity, pos = Infinity, esceNeg = false, escePos = false;
    for (const f of fasce.get(striscia(p.y)) || []) {
      if (p.y < f.minY || p.y > f.maxY || p.z < f.minZ || p.z > f.maxZ || Math.abs(f.detYZ) < 1e-10) continue;
      const y = p.y - f.a.y, z = p.z - f.a.z;
      const u = (y * f.ac.z - z * f.ac.y) / f.detYZ, v = (z * f.ab.y - y * f.ab.z) / f.detYZ;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const t = f.a.x + u * f.ab.x + v * f.ac.x - p.x;
      if (t <= 0 && t > neg) { neg = t; esceNeg = f.n.x < 0; }
      if (t >= 0 && t < pos) { pos = t; escePos = f.n.x > 0; }
    }
    return esceNeg && escePos;
  };
  let vicinoAlCapo = false;
  const distanza = p => {
    let min = Infinity;
    for (const f of facce) {
      const dy = Math.max(f.minY - p.y, 0, p.y - f.maxY), dz = Math.max(f.minZ - p.z, 0, p.z - f.maxZ);
      if (dy*dy + dz*dz >= min || !f.inv) continue;
      const d2 = distanza2(p, f);
      if (d2 < min) { min = d2; vicinoAlCapo = f.capo; }
    }
    return Math.sqrt(min);
  };
  return () => {
    C.radice.parent.updateWorldMatrix(true, false);
    C.radice.updateMatrixWorld(true);
    mesh.skeleton.update();
    for (const i of usati) mesh.localToWorld(mesh.getVertexPosition(i, punti[i]));
    centroBraccio.getWorldPosition(spalla);
    gomito.getWorldPosition(asse).sub(spalla);
    fasce.clear();
    for (const f of facce) {
      const {a,b,c,ab,ac,n} = f;
      ab.subVectors(b,a); ac.subVectors(c,a); n.crossVectors(ab,ac); f.detYZ = n.x;
      f.inv = n.lengthSq() > 1e-16 ? 1/n.lengthSq() : 0; n.normalize();
      f.bb = ab.lengthSq(); f.cc = ac.lengthSq(); f.bc = ab.dot(ac);
      f.minY = Math.min(a.y,b.y,c.y); f.maxY = Math.max(a.y,b.y,c.y);
      f.minZ = Math.min(a.z,b.z,c.z); f.maxZ = Math.max(a.z,b.z,c.z);
      for (let k = striscia(f.minY); k <= striscia(f.maxY); k++) {
        if (!fasce.has(k)) fasce.set(k, []);
        fasce.get(k).push(f);
      }
    }
    const mm = n => Math.round(n * 1000);
    const risultato = {};
    for (const [nome, ids] of Object.entries(campioni)) {
      let profondita = 0, capo = 0;
      for (const i of ids) {
        const p = punti[i];
        // La parte prossimale del deltoide è naturalmente attaccata al petto.
        if (nome === 'braccio' && ap.subVectors(p,spalla).dot(asse) < .45 * asse.lengthSq()) continue;
        if (interno(p)) {
          const penetrazione = distanza(p);
          if (vicinoAlCapo) capo = Math.max(capo, penetrazione);
          else profondita = Math.max(profondita, penetrazione);
        }
      }
      risultato[nome] = mm(profondita);
      risultato[nome + 'Capo'] = mm(capo);
    }
    palla.getWorldPosition(centro);
    const segno = interno(centro) ? -1 : 1;
    const profondita = mm(Math.max(0, palla.geometry.parameters.radius - segno * distanza(centro)));
    risultato.palla = vicinoAlCapo ? 0 : profondita;
    risultato.pallaCapo = vicinoAlCapo ? profondita : 0;
    return risultato;
  };
}
