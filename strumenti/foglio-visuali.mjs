// Dopo npm run build: node strumenti/foglio-visuali.mjs --uscita=/tmp/visuali [--dist=dist].
// --solo-hud --modi=porta verifica il pannello al fotogramma 1100. --film-timeout --modi=regia registra il movimento con ffmpeg.
// --confronta=misure-precedenti.json confronta la scala del portatore al frame 1100 nella stessa posa e con la camera precedente.
// Partita ITA–USA ripetuta dallo stesso seme. Dopo il gol e il replay, casi predisposti con due cambi e time-out in superiorità.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (nome, fallback) => process.argv.find(s => s.startsWith('--' + nome + '='))?.slice(nome.length + 3) || fallback;
const uscita = path.resolve(arg('uscita', '/tmp/visuali'));
const modi = arg('modi', 'tv,arena,porta,regia').split(',');
const dist = arg('dist', 'dist');
const soloHUD = process.argv.includes('--solo-hud') || process.argv.includes('--film-timeout');
const filmTimeout = process.argv.includes('--film-timeout');
const soloTimeout = process.argv.includes('--solo-timeout');
const confronto = arg('confronta',null);
const misurePrecedenti = confronto && JSON.parse(await readFile(confronto));
const posaPrecedente = misurePrecedenti?.confrontoFrontale?.posaPrecedente ?? misurePrecedenti?.viste.porta.camera.find(p=>p[0]===1100);
const riserva = JSON.parse(await readFile(path.join(root, 'src/grafica/modelli/riserva-indici.json'))).triangoli;
const server = await preview({ root, logLevel:'warn', build:{ outDir:dist }, preview:{ port:4692, host:'127.0.0.1' } });

const viewport = { width:844, height:390 };
const risultati = { viewportCSS:viewport, partita:'Italia–USA, CPU, seme 33, tempi da 120 s', viste:{} };
const arrotonda = n => +n.toFixed(5);
const sommario = campioni => ({
  campioni:campioni.length, chiamate:Math.max(...campioni.map(c => c.chiamate)), triangoli:Math.max(...campioni.map(c => c.triangoli))
});
function verificaMetaCampo({attacco,difesa}) {
  for (const m of [attacco,difesa]) {
    const bersagli=[m.palla,m.portiere,m.boa,...m.ali,...m.porta];
    assert(bersagli.every(p=>p.inQuadro && !p.sottoHUD.length),JSON.stringify(m));
    assert(!m.portiereLontano.inQuadro && m.opposta.every(p=>!p.inQuadro),JSON.stringify(m));
    assert(m.direzione[0]>0 && Math.abs(m.direzione[2])<.01);
  }
}
function verificaFrontaleRegia({ripresaTimeOut,schierataTimeOut}) {
  for (const m of [ripresaTimeOut,schierataTimeOut]) {
    const bersagli=[m.palla,m.portiere,m.boa,...m.ali,...m.porta];
    assert(bersagli.every(p=>p.inQuadro && !p.sottoHUD.length),JSON.stringify(m));
    assert(m.opposta.every(p=>!p.inQuadro),JSON.stringify(m));
  }
  assert(ripresaTimeOut.portiereLontano.inQuadro, 'Il portiere con il pallone a metà campo deve essere visibile');
}
await mkdir(uscita,{ recursive:true });
try {
  for (const modo of modi) {
    const browser = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
    const pg = await browser.newPage({ viewport, hasTouch:true, isMobile:true, deviceScaleFactor:2 });
    const errori = [];
    pg.on('pageerror', e => errori.push(e.message));
    pg.on('console', m => { if (m.type() === 'error' && /THREE|shader|WebGL/i.test(m.text())) errori.push(m.text()); });
    await pg.addInitScript(() => {
      let a = 33;
      window.__rnd = () => {
        a = a + 0x6D2B79F5 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
      performance.now = () => 0;
      window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    });
    try {
      await pg.goto(server.resolvedUrls.local[0]);
      await pg.waitForFunction(() => window.__pallanuoto?.modelloPronto && window.__raf, null, { polling:100, timeout:60000 });
      const cdp = await pg.context().newCDPSession(pg);
      await pg.exposeFunction('salvaVisualeHUD', async (tipo='hud') => {
        const { data } = await cdp.send('Page.captureScreenshot',{ format:'webp', quality:87, fromSurface:true });
        await writeFile(path.join(uscita,modo+'-'+tipo+'.webp'), Buffer.from(data,'base64'));
      });
      const esito = await pg.evaluate(async ({ modo, riserva, soloHUD, filmTimeout, soloTimeout, posaPrecedente }) => {
        const H = window.__pallanuoto, R = H.renderer, g = H.game, b = H.ball;
        const Rrender = R.render.bind(R);
        let disegna = false, frame = 0;
        R.render = (s,c) => { if (disegna) Rrender(s,c); };
        H.scegliSquadre('ITA','USA');
        g.autoplay = true;
        H.teams.forEach(t => { t.human = false; });
        H.imposta('len','120');
        if (document.getElementById('selVisuale')) {
          const menu = document.getElementById('selVisuale');
          menu.value = modo;
          menu.dispatchEvent(new Event('change'));
          if (menu.value !== modo) throw Error('Opzione non disponibile: ' + modo);
        } else if (modo !== 'tv') throw Error('Selettore visuale assente');
        document.getElementById('goBtn').click();
        H.replay.forzaRegistrazione = true;
        const pose = [], foto = [], campioni = [], impronte = [], eventi = [], film = [], metaCampo = {};
        const fasi = new Map([
          [280,'scatto'], [1100,'schierata'], [1798,'prima-del-recupero'], [2010,'ripartenza'],
          [3485,'prima-espulsione'], [3545,'superiorita'], [3845,'tiro'], [3862,'rimbalzo-sul-palo'],
          [3949,'recupero-rimbalzo'], [4845,'gol'], [4919,'esultanza'], [5050,'replay-tv'], [5300,'replay-porta']
        ]);
        const proietta = (x,y,z) => H.camera.position.clone().set(x,y,z).project(H.camera);
        const entro = v => Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && Math.abs(v.z) < 1;
        H.cronaca.ascoltatori.push((tipo,txt) => {
          if (['espulsione','legno','gol','fallo'].includes(tipo)) eventi.push([frame,tipo,txt]);
        });
        // Tutti i passi della simulazione e del movimento camera passano; misuriamo WebGL ai fotogrammi elencati.
        function avanza(misura) {
          disegna = misura;
          H.senzaDisegno = !misura;
          window.__raf(++frame * 1000 / 60);
        }
        function rileva(fase) {
          const { calls, triangles } = R.info.render;
          const replay = H.replay.osservaReplay();
          const corpo = p => [p.x,.18,p.z];
          const arbitro = H.ambiente().arbitro;
          const pali = [-12.5,12.5].flatMap(x => [-1.5,1.5].flatMap(z => [0,.9].map(y => proietta(x,y,z))));
          const corpi = H.allPlayers.filter(p => p.mesh.corpo).length;
          const inQuadro = H.allPlayers.filter(p => entro(proietta(...corpo(p)))).length;
          const arbitroInQuadro = [0,1.8].every(y => entro(proietta(arbitro.x,arbitro.y+y,arbitro.z)));
          const pallaInQuadro = entro(H.ball3d.position.clone().project(H.camera));
          const raggio = H.ball3d.geometry.parameters.radius * H.ball3d.scale.x;
          const destra = H.camera.position.clone().setFromMatrixColumn(H.camera.matrixWorld,0).multiplyScalar(raggio);
          const bordi = [-1,1].map(segno => H.ball3d.position.clone().addScaledVector(destra,segno).project(H.camera).x);
          const diametroPallaCSS = +((bordi[1]-bordi[0])*innerWidth/2).toFixed(2);
          return {
            frame, fase, chiamate:calls, triangoli:triangles, corpi, spettatori:H.ambiente().folla.visibili,
            // Il replay ha già ripristinato la camera della diretta dopo il draw.
            ...(!replay ? { inQuadro,pallaInQuadro,entrambeLePorte:pali.every(entro),diametroPallaCSS,arbitroInQuadro } : {}),
            replay:replay && (H.replay.diagnostica().faseCamera || (replay.esultanza ? 'esultanza' : replay.fase))
          };
        }
        // Rettangoli CSS effettivi. La quota e la posizione delle due ali vengono dalla formazione in acqua.
        function quadroMeta() {
          const att=g.possTeam, dif=H.teams[1-att.idx], cam=H.camera;
          const ostacoli=Array.from(document.querySelectorAll('#joy,.tb,#hud,#fight,#tac .chip,#player,#tCambi,#chiamateAttacco button'))
            .filter(el=>el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))
            .map(el=>[el.id||el.dataset.b||el.textContent.trim(),el.getBoundingClientRect()]);
          function punto(x,y,z) {
            const v=proietta(x,y,z), sx=(1+v.x)*innerWidth/2, sy=(1-v.y)*innerHeight/2;
            return { xy:[+sx.toFixed(1),+sy.toFixed(1)], inQuadro:entro(v),
              sottoHUD:ostacoli.filter(([,r])=>sx>=r.left && sx<=r.right && sy>=r.top && sy<=r.bottom).map(([nome])=>nome) };
          }
          function giocatore(p) { return punto(p.x,.35,p.z); }
          function pali(x) { return [-1.5,1.5].flatMap(z=>[0,.9].map(y=>punto(x,y,z))); }
          const chip=ostacoli.filter(([nome])=>!['joy','hud','fight','player','tCambi','shoot','pass','lob','sw','sprint'].includes(nome))
            .map(([nome,r])=>({nome,rect:[r.left,r.top,r.right,r.bottom].map(n=>+n.toFixed(1))}));
          const portatore=b.holder, squadra=att.short;
          const q = {frame,squadra,chip,palla:punto(...H.ball3d.position.toArray()),portatore:portatore&&giocatore(portatore),
            porta:pali(12.5*att.dir),opposta:pali(-12.5*att.dir),portiere:giocatore(dif.players[0]),
            portiereLontano:giocatore(att.players[0]), ali:[att.players[2],att.players[3]].map(giocatore),boa:giocatore(att.players[1]),
            direzione:cam.getWorldDirection(cam.position.clone()).toArray()};
          if (frame===1100 && portatore) {
            function scala(c) {
              const w=c.position.clone(), lim=[Infinity,Infinity,-Infinity,-Infinity];
              portatore.mesh.corpo.radice.traverse(o=>{
                if(!o.isSkinnedMesh || !o.visible) return;
                for(let i=0;i<o.geometry.attributes.position.count;i++){
                  o.getVertexPosition(i,w).applyMatrix4(o.matrixWorld);
                  if(w.y<0) continue;
                  w.project(c);
                  const x=(1+w.x)*innerWidth/2,y=(1-w.y)*innerHeight/2;
                  lim[0]=Math.min(lim[0],x);lim[1]=Math.min(lim[1],y);
                  lim[2]=Math.max(lim[2],x);lim[3]=Math.max(lim[3],y);
                }
              });
              const r=H.ball3d.geometry.parameters.radius*H.ball3d.scale.x, dx=w.setFromMatrixColumn(c.matrixWorld,0).multiplyScalar(r);
              const bordo=segno=>H.ball3d.position.clone().addScaledVector(dx,segno).project(c).x;
              return { diametroPallaCSS:+((bordo(1)-bordo(-1))*innerWidth/2).toFixed(2),
                sagomaEmersaCSS:[+(lim[2]-lim[0]).toFixed(2),+(lim[3]-lim[1]).toFixed(2)] };
            }
            q.scala = { num:portatore.num, ora:scala(cam) };
            if(posaPrecedente){
              const prima=cam.clone();prima.position.fromArray(posaPrecedente,1);prima.quaternion.fromArray(posaPrecedente,4);
              prima.fov=posaPrecedente[8];prima.updateProjectionMatrix();prima.updateMatrixWorld();
              q.scala.prima=scala(prima);
            }
          }
          return q;
        }
        while (frame < (soloHUD ? (modo==='porta' ? 2550 : 1100) : 5550)) {
          const n = frame+1, fase = fasi.get(n);
          const nelFilm = filmTimeout && modo==='regia' && n>=1064 && n%4===0;
          if (nelFilm && n===1064) R.setPixelRatio(1); // Video alla risoluzione CSS, separato dalle misure GPU a DPR del gioco.
          const difesa = n===2550 && modo==='porta';
          const misura = !soloTimeout && (difesa || nelFilm || (soloHUD ? n===1100 : !!fase || n % 120 === 0));
          avanza(misura);
          if (difesa) {
            metaCampo.difesa=quadroMeta();
            await window.salvaVisualeHUD('difesa');
            if (soloHUD) return metaCampo;
            continue; // Fotogramma aggiuntivo, separato dalle impronte accoppiate della v1.31.
          }
          if (nelFilm) film.push(R.domElement.toDataURL('image/jpeg',.84));
          if (misura) {
            campioni.push(rileva(fase || 'diretta'));
            // I checkpoint includono entrambe le squadre. Per TV si conserva anche l'impronta della camera attuale.
            impronte.push([frame,g.period,g.state,g.clock,g.shot,H.teams.map(t => t.score),
              b.state,b.x,b.y,b.z,H.allPlayers.map(p => [p.uid,p.x,p.z])]);
            pose.push([frame,...H.camera.position.toArray(),...H.camera.quaternion.toArray(),H.camera.fov]);
            if (fase && (modo === 'regia' || fase === 'schierata')) foto.push([fase,R.domElement.toDataURL('image/webp',.9)]);
            if (fase === 'schierata') {
              if (modo==='porta') metaCampo.attacco=quadroMeta();
              await window.salvaVisualeHUD();
              if (soloHUD && modo!=='porta') {
                const gk = H.teams[1-g.possTeam.idx].players[0], q = proietta(gk.x,.35,gk.z);
                const x = (1+q.x)*innerWidth/2, y = (1-q.y)*innerHeight/2;
                const r = document.getElementById('fight').getBoundingClientRect();
                const verifica = { x,y, indicatore:[r.left,r.top,r.right,r.bottom], alRiparoDallIndicatore:x<r.left || x>r.right || y<r.top || y>r.bottom };
                if (nelFilm) {
                  const t = b.holder.team, d = H.teams[1-t.idx].players.find(p=>!p.isGK && !p.excluded);
                  H.regole.exclude(d,b.holder);
                  if (!H.regole.timeout(t)) throw Error('Time-out non accordato nel filmato');
                  let uscita=0,ricezione=0;
                  for (let i=1; i<=360; i++) {
                    avanza(i%4===0);
                    if (!uscita && b.kind==='pass' && b.state==='flight' && b.shooter?.isGK) uscita=i;
                    if (uscita && !ricezione && b.holder?.team===t && !b.holder.isGK) ricezione=i;
                    if (i%4===0) film.push(R.domElement.toDataURL('image/jpeg',.84));
                    if (ricezione && i-ricezione>=30) break;
                  }
                  if (!ricezione) throw Error('Nel filmato manca la ricezione del rilancio del portiere');
                  return { ...verifica, film, passaggioDalCentro:uscita, ricezione };
                }
                return verifica;
              }
            }
          }
        }
        // Due panchine richiedono un cambio durante la stessa azione, con l'API ordinaria dei cambi volanti.
        for (const t of H.teams) {
          const p = t.players.find(p => !p.isGK && !p.excluded && b.holder !== p);
          const sostituto = t.rosa.find(g => !g.inAcqua && g.ruolo !== 0 && !g.fuori);
          H.panchina.chiediCambio(t,p,sostituto,true);
        }
        const stress = [];
        for (let i=0; i<180; i++) {
          const misura = i%12 === 0 && !soloTimeout;
          avanza(misura);
          if (!misura) continue;
          let riserve = 0;
          H.allPlayers[0].mesh.g.parent.traverse(o => {
            if (!o.isSkinnedMesh || o.geometry.index.count / 3 !== riserva) return;
            for (let a=o; a; a=a.parent) if (!a.visible) return;
            riserve++;
          });
          stress.push({ ...rileva('cambi'), riserve });
        }
        let timeOut = null;
        if (modo === 'regia') {
          // Caso controllato a parte: il portatore ottiene una superiorità e chiama time-out.
          for (let i=0; i<180 && (!b.holder || g.state !== 'play'); i++) avanza(false);
          const t = b.holder.team, d = H.teams[1-t.idx].players.find(p => !p.isGK && !p.uscendo && !p.excluded);
          H.regole.exclude(d,b.holder);
          if (!H.regole.timeout(t)) throw Error('Time-out non accordato dalla partita');
          const sequenza = [];
          for (let i=0; i<185; i++) {
            const misura = [0,30,75,150,180].includes(i);
            avanza(misura);
            if (!misura) continue;
            const direzione = H.camera.getWorldDirection(H.camera.position.clone()).toArray();
            sequenza.push({ ...rileva('timeout'), passo:i, asseX:+direzione[0].toFixed(3), asseZ:+direzione[2].toFixed(3) });
            if (i===180) {
              foto.push(['superiorita-dopo-timeout',R.domElement.toDataURL('image/webp',.9)]);
              metaCampo.ripresaTimeOut=quadroMeta();
              if (soloTimeout) await window.salvaVisualeHUD('timeout-ripresa');
            }
          }
          // Il primo appoggio del portiere parte realmente da centrovasca. Si lascia al carrello il
          // tempo di seguire il servizio nell'altra metà prima di predisporre il cambio di possesso.
          let passo=185;
          for (;passo<450;passo++) {
            const pronto=passo>230 && g.state==='play' && b.holder?.team===t && !b.holder.isGK && b.x*t.dir>3.5;
            if (pronto) break;
            avanza(false);
          }
          if (passo===450) throw Error('Nessuna ricezione offensiva dopo il time-out');
          avanza(true);
          metaCampo.schierataTimeOut=quadroMeta();
          if (soloTimeout) await window.salvaVisualeHUD('timeout-ricezione');
          sequenza.push({...rileva('prima-ricezione'),passo});
          foto.push(['superiorita-schierata',R.domElement.toDataURL('image/webp',.9)]);
          const altra = H.teams[1-t.idx], avversario = altra.players.find(p => !p.isGK && !p.excluded && !p.uscendo);
          H.regole.giveBall(avversario);
          avanza(true);
          const dopoRecupero = H.camera.getWorldDirection(H.camera.position.clone());
          sequenza.push({ ...rileva('possesso-avversario'), passo:passo+1, asseX:+dopoRecupero.x.toFixed(3), asseZ:+dopoRecupero.z.toFixed(3) });
          if (!H.regole.timeout(altra)) throw Error('Secondo time-out non concesso');
          for (let i=0; i<90; i++) avanza(i===89);
          const dopoFermo = H.camera.getWorldDirection(H.camera.position.clone());
          sequenza.push({ ...rileva('secondo-timeout'), passo:passo+91, asseX:+dopoFermo.x.toFixed(3), asseZ:+dopoFermo.z.toFixed(3) });
          timeOut = sequenza;
        }
        return { pose, campioni, stress, timeOut, metaCampo, impronte, eventi, foto, dpr:R.getPixelRatio() };
      },{ modo,riserva,soloHUD,filmTimeout,soloTimeout,posaPrecedente });
      await cdp.detach();
      if (soloTimeout) {
        assert(esito.timeOut?.length);
        await writeFile(path.join(uscita,modo+'-inquadratura-timeout.json'), JSON.stringify(esito.metaCampo,null,2)+'\n');
        verificaFrontaleRegia(esito.metaCampo);
        assert.deepEqual(errori,[]);
        continue;
      }
      if (soloHUD) {
        if (esito.film) {
          const jpeg = esito.film.map(s=>Buffer.from(s.split(',')[1],'base64'));
          const file = path.join(uscita,'regia-timeout.mp4');
          const video = spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','mjpeg','-framerate','15','-i','pipe:0','-vf','scale=844:390','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','20','-movflags','+faststart',file],{ input:Buffer.concat(jpeg), encoding:'utf8' });
          assert.equal(video.status,0,video.stderr || video.error?.message);
          esito.fotogrammiFilm=jpeg.length;
          delete esito.film;
        }
        console.log('HUD', modo, esito);
        await writeFile(path.join(uscita,modo+'-posizione-hud.json'),JSON.stringify(esito,null,2)+'\n');
        if (modo==='porta') verificaMetaCampo(esito);
        continue;
      }
      const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
      for (const [fase, base64] of esito.foto) await writeFile(path.join(uscita,modo+'-'+fase+'.webp'),Buffer.from(base64.split(',')[1],'base64'));
      const doppi = esito.stress.filter(c => c.riserve === 2);
      const immagini = esito.campioni.filter(c => c.fase !== 'diretta');
      const report = {
        dpr:esito.dpr, improntaPartita:hash(esito.impronte), improntaCamera:hash(esito.pose), eventi:esito.eventi,
        partita:sommario(esito.campioni.filter(c => !c.replay)), replay:sommario(esito.campioni.filter(c => c.replay)),
        dueCambi:sommario(doppi), metaCampo:esito.metaCampo, timeOutControllato:esito.timeOut, fotogrammi:immagini, camera:esito.pose.filter(p => immagini.some(c => c.frame === p[0])).map(p => p.map(arrotonda))
      };
      risultati.viste[modo] = report;
      await writeFile(path.join(uscita,'misure.json'),JSON.stringify(risultati,null,2)+'\n');
      console.log(modo, report.partita, report.replay, report.dueCambi, report.improntaPartita);
      assert.deepEqual(errori,[]);
      assert(doppi.length >= 5, 'Devono essere contemporaneamente in vasca le due riserve');
      assert(esito.eventi.some(([f,t]) => t === 'legno' && f === 3853), 'Sequenza non riprodotta: manca il palo');
      assert(esito.eventi.some(([f,t]) => t === 'gol' && f === 4839), 'Sequenza non riprodotta: manca il gol');
      if (esito.timeOut) {
        verificaFrontaleRegia(esito.metaCampo);
        const recupero = esito.timeOut.at(-2), fermo = esito.timeOut.at(-1);
        assert(Math.abs(recupero.asseX)>.6 && Math.abs(recupero.asseZ)<.02, 'Asse frontale fino al recupero: '+JSON.stringify(recupero));
        assert(Math.abs(fermo.asseZ)>.6 && Math.abs(fermo.asseX)<.02, 'Ritorno laterale al secondo time-out: '+JSON.stringify(fermo));
      }
      if (modo==='porta') verificaMetaCampo(esito.metaCampo);
      for (const c of [...esito.campioni,...esito.stress,...(esito.timeOut || [])]) {
        assert(c.chiamate > 0 && c.chiamate < 100 && c.triangoli < 150000 && c.corpi === 14, JSON.stringify(c));
        if (modo === 'arena' && !c.replay) {
          assert(c.entrambeLePorte && c.inQuadro === 14 && c.pallaInQuadro, JSON.stringify(c));
        }
        if (modo === 'porta' && !c.replay) assert(c.pallaInQuadro,JSON.stringify(c));
        if (modo === 'arena' && !c.replay) assert(c.arbitroInQuadro,JSON.stringify(c));
        if (modo === 'arena' && c.fase === 'schierata') assert(c.spettatori>0,JSON.stringify(c));
      }
    } catch (errore) { console.error(errore); throw errore; } finally { await browser.close(); }
  }
  if (!soloHUD && !soloTimeout) assert.equal(new Set(Object.values(risultati.viste).map(r => r.improntaPartita)).size,1,'Le visuali alterano la partita');
} finally {
  await new Promise(resolve => server.httpServer.close(resolve));
}
