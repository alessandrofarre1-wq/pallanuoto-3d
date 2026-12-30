// Valore dei giocatori e mercato della carriera (v2.68): la curva di base viene dalle cifre vere trovate online, ogni voce la sposta dalla
// parte giusta, i valori dei giocatori di A1 seguono la valutazione e l'età; d'estate il proprio club e le offerte degli altri club di A1 con
// posto, anni, stipendio e cartellino; contratti, rinnovi, trasferimenti e carriere salvate prima. Logica pura.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode();
const V=await import('../src/valore.js'), M=await import('../src/mercato.js'), C=await import('../src/carriera.js');
const { tutti }=await import('../src/dati/rose.js');
const A1=C.CLUB_CARRIERA;

// ---------- la curva di base e le cifre vere ----------
const P=V.CIFRE_VERE.map(c=>[c.ovr-75,Math.log(c.euro)]), n=P.length; assert.ok(n>=10&&V.CIFRE_VERE.every(c=>c.fonte&&c.chi),'una decina di cifre, tutte con la fonte');
const mx=P.reduce((s,p)=>s+p[0],0)/n, my=P.reduce((s,p)=>s+p[1],0)/n, k=P.reduce((s,p)=>s+(p[0]-mx)*(p[1]-my),0)/P.reduce((s,p)=>s+(p[0]-mx)**2,0), a75=Math.exp(my-k*mx);
assert.ok(Math.abs(k/V.VALORE.base.passo-1)<.02&&Math.abs(a75/V.VALORE.base.a75-1)<.02,`minimi quadrati: ${a75.toFixed(0)} euro a 75, passo ${k.toFixed(4)}`);
const scarti=V.CIFRE_VERE.map(c=>c.euro/V.valoreBase(c.ovr)); assert.ok(scarti.every(s=>s>.4&&s<2.1),`ogni cifra a non più di 2,5 volte dalla curva: ${scarti.map(s=>s.toFixed(2)).join(' ')}`);

// ---------- ogni voce muove il valore dalla parte giusta ----------
const base={ ovr:75, ruolo:4, eta:27, mano:'D' }, v=x=>V.valoreGiocatore({ ...base, ...x });
const stagione={ voto:7, giocate:30, convocabili:30, produzione:36 };
assert.ok(v({ ovr:80 })>v({})&&v({ eta:20 })>v({})&&v({})>v({ eta:32 })&&v({ eta:32 })>v({ eta:37 }),'valutazione ed età');
assert.ok(V.fattoreEta(34,0)>V.fattoreEta(34,4),'il portiere dura di più');
assert.ok(v({ ...stagione, voto:7.5 })>v(stagione)&&v(stagione)>v({ ...stagione, voto:6 }),'voti');
assert.ok(v({ voto:8, giocate:30, convocabili:30 })>v({ voto:8, giocate:3, convocabili:3 }),'poche gare contano meno');
assert.ok(v({ ...stagione, produzione:60 })>v({ ...stagione, produzione:5 }),'gol'); assert.ok(v(stagione)>v({ ...stagione, giocate:8, produzione:9.6 }),'presenze');
assert.ok(v({ nazionale:true, medaglie:1 })>v({ nazionale:true })&&v({ nazionale:true })>v({}),'nazionale e medaglie'); assert.ok(v({ titoli:2 })>v({}));
assert.ok(v({ mano:'S' })>v({})&&v({ ruolo:0, mano:'S' })===v({ ruolo:0 }),'mancino, ma non il portiere');
assert.ok(v({ contratto:4 })>v({})&&v({})>v({ contratto:0 }),'anni di contratto'); assert.ok(v({ settimaneFermo:8 })<v({})&&v({ settimaneFermo:60 })>=.78*v({}),'infortuni');
const { base:b, voci }=V.vociValore({ ...base, eta:21, ...stagione, mano:'S', nazionale:true, contratto:1 });
assert.equal(V.euroTondi(voci.reduce((x,y)=>x*y.per,b)),v({ eta:21, ...stagione, mano:'S', nazionale:true, contratto:1 }),'le voci mostrate danno il valore'); assert.equal(new Set(voci.map(x=>x.id)).size,voci.length);
const valori=A1.flatMap(q=>tutti(q).map(g=>[g.ovr,V.valoreInRosa(g)])), medio=(x,y)=>{ const L=valori.filter(([o])=>o>=x&&o<y); return L.reduce((s,q)=>s+q[1],0)/L.length; };
assert.ok(medio(78,99)>medio(70,78)*1.5&&medio(70,78)>medio(0,65)*2,'gli altri seguono il livello'); assert.ok(valori.every(([,x])=>x>=5000&&x<=250000));

// ---------- budget e stipendi ----------
const budget=Object.fromEntries(A1.map(q=>[q,M.budgetClub(q,A1)])); assert.ok(Math.abs(budget.PRO-2e6)<1&&Math.min(...Object.values(budget))>149999&&budget.PRO>budget.BRE&&budget.BRE>budget.QUI);
const st=(o,q,p='titolare')=>M.stipendio(o,p,q,A1); assert.ok(st(75,'PRO')>=70000&&st(75,'PRO')<=130000,'fascia media a Recco, vero circa 100.000'); assert.ok(st(60,'LAZ')>=5000&&st(60,'LAZ')<=9000,'in fondo, vero circa 6.500');
assert.ok(st(62,'PRO','panchina')>=15000&&st(62,'PRO','panchina')<=25000,'giovani a Recco, vero circa 20.000'); assert.ok(A1.every(q=>st(90,q)<=budget[q]*.125));

// ---------- offerte dell'estate ----------
const chi={ id:'x', ruolo:4, eta:24, ovr:73, valore:50000, anniRimasti:0, club:'TRI' }, E=(x={},s='s')=>M.offerteEstate({ ...chi, ...x },A1,s);
const libero=E(); assert.ok(libero.resta.rinnovo&&libero.offerte.length===M.MERCATO.offerte); assert.ok(libero.offerte.every(o=>o.club!=='TRI'&&A1.includes(o.club)&&o.cartellino===0&&o.anni===2&&o.presenza!=='fuori'));
assert.deepEqual(E(),libero,'ricaricare non cambia le offerte'); assert.ok(new Set(['a','b','c','d','e'].map(x=>E({},x).offerte.map(o=>o.club).join())).size>1,'carriere diverse, offerte diverse');
const legato=E({ anniRimasti:1 }); assert.ok(legato.resta.contratto); assert.ok(legato.offerte.every(o=>o.cartellino===50000&&budget[o.club]*.25>=50000),'solo chi può pagare il valore');
assert.equal(E({ anniRimasti:1, valore:5e6 }).offerte.length,0,'troppo caro per tutti: si resta');
for(let i=0;i<60;i++){ const o=E({ ovr:62+i%20 },'z'+i); if(A1.some(q=>q!=='TRI'&&M.offerteEstate({ ...chi, ovr:62+i%20 },[q,'TRI'],'z').offerte.some(y=>y.presenza==='titolare'))) assert.ok(o.offerte.some(y=>y.presenza==='titolare'),'una squadra in cui si gioca c’è sempre, se esiste'); }
const finito=E({ ovr:45, eta:35, club:'PRO' }); assert.equal(finito.resta,null,'il club non rinnova'); assert.equal(finito.offerte.length,1); assert.equal(finito.offerte[0].anni,1);
assert.deepEqual([20,28,34].map(eta=>E({ eta }).offerte[0].anni),[3,2,1]);

// ---------- in carriera ----------
const atleta={ nome:'Mario', cognome:'Rossi', ruolo:4, mano:'D', numero:7, nazionale:'ITA', club:'LAZ', eta:18 }, c=C.creaCarriera(atleta,5);
assert.equal(c.contratto.fino,2028); assert.equal(C.anniContratto(c),2); assert.equal(C.offerteMercato(c),null,'niente mercato a stagione in corso'); const v0=C.valoreAtleta(c); assert.ok(v0>=8000&&v0<=25000,`esordiente ${v0}`);
const finisci=(q,gol)=>{ let m; while((m=C.prossimaPartita(q))) if(C.inGara(C.statoGara(q,m))) C.registraGara(q,{ tipo:m.tipo, id:m.partita.id },{ golCasa:10, golOspite:8, prestazione:{ gol, tiri:gol+1, minuti:20 } }); else C.simulaGara(q); };
const scarso=C.creaCarriera(atleta,5); finisci(c,3); finisci(scarso,0); assert.ok(C.valoreAtleta(c)>C.valoreAtleta(scarso)*1.1,'chi gioca bene vale di più'); assert.equal(c.storico[0].valore,C.valoreAtleta(c));
assert.equal(C.anniContratto(c),1); const O=C.offerteMercato(c), o=O.offerte[0]; assert.ok(O.resta.contratto&&o.cartellino===C.valoreAtleta(c)); assert.throws(()=>C.firma(c,'FTC'),/Offerta/);
const L=C.listaPreziosi(c); assert.equal(L.filter(r=>r.tu).length,1); assert.ok(L.length>=5&&L[0].valore>=L[1].valore);
const copia=structuredClone(c), pagato=o.cartellino; C.firma(copia,'LAZ'); assert.equal(copia.contratto.fino,2028,'chi resta tiene il suo contratto'); assert.equal(copia.trasferimenti.length,0);
C.firma(c,o.club); assert.equal(c.club,o.club); assert.deepEqual(c.contratto,{ stipendio:o.stipendio, fino:2027+o.anni }); assert.deepEqual(c.trasferimenti,[{ anno:2027, da:'LAZ', a:o.club, cartellino:pagato }]);
assert.ok(C.datiValore(c).voto>6.5,'a inizio stagione valgono ancora i voti di quella passata');
finisci(copia,1); assert.equal(C.anniContratto(copia),0); const R=C.offerteMercato(copia); assert.ok(R.offerte.every(x=>x.cartellino===0),'a contratto finito non si paga nulla');
if(R.resta){ C.firma(copia,copia.club); assert.equal(copia.contratto.fino,2028+R.resta.anni,'rinnovo'); }
const vecchia=C.creaCarriera(atleta,5); delete vecchia.contratto; delete vecchia.trasferimenti; C.completaCarriera(vecchia); assert.equal(vecchia.contratto.fino,2027,'chi aveva già una carriera è in scadenza d’estate'); assert.ok(C.valoreAtleta(vecchia)>0);
assert.equal(JSON.stringify(JSON.parse(JSON.stringify(c))),JSON.stringify(c));
console.log(`PASS mercato: ${n} cifre vere, ${Math.round(a75/1000)}.000 euro a 75 e +${(100*(Math.exp(k)-1)).toFixed(0)}% a punto; esordiente ${v0} euro, il più caro di A1 ${L[0].nome} ${L[0].valore}; dopo una stagione ${pagato} euro e ${O.offerte.length} offerte, firma con ${o.club}`);
