import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Sezione verticale al centro del lato superiore nei pixel del vero viewport.
// Si interpola la larghezza a metà fra il picco di tinta e i due fondi
// adiacenti (acqua e interno chiaro), su tre colonne; la misura è la mediana.
async function misuraBordo(pg, r) {
  const x = Math.round(r.centro[0]), y = Math.round(r.centro[1]);
  const png = await pg.screenshot({clip:{x:x-1, y:y-23, width:3, height:23}});
  return pg.evaluate(async ([base64, tinta]) => {
    const imm = await createImageBitmap(new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], {type:'image/png'}));
    const canvas = new OffscreenCanvas(3,23), ctx = canvas.getContext('2d');
    ctx.drawImage(imm,0,0); imm.close();
    const pix = ctx.getImageData(0,0,3,23).data, larghezze = [];
    for (let col = 0; col < 3; col++) {
      const tono = [];
      for (let j = 0; j < 23; j++) {
        const i = (j*3+col)*4, [a,b,c] = pix.subarray(i,i+3);
        tono.push(tinta==='#ef4444' ? a-(b+c)/2 : tinta==='#4ade80' ? b-(a+c)/2 : (a+b)/2-c);
      }
      // La base del triangolo sta nella metà alta dei 23 pixel campionati.
      const picco = Math.max(...tono.slice(3,13)), k = tono.indexOf(picco,3);
      let i=k, j=k;
      const fuori = (picco+Math.min(...tono.slice(0,k)))/2;
      const dentro = (picco+Math.min(...tono.slice(k+1,k+7)))/2;
      while(i>0 && tono[i-1]>fuori) i--;
      while(j<22 && tono[j+1]>dentro) j++;
      const sinistra = i-(tono[i]-fuori)/(tono[i]-tono[i-1]);
      const destra = j+(tono[j]-dentro)/(tono[j]-tono[j+1]);
      larghezze.push(destra-sinistra);
    }
    return larghezze.sort((a,b)=>a-b)[1];
  }, [png.toString('base64'),r.colore]);
}

export async function provaFrecciaStamina(pg, foto) {
  const prima = await pg.evaluate(() => {
    const H = window.__pallanuoto;
    H.scegliSquadre('CRO', 'SRB'); document.getElementById('goBtn').click();
    window.__salta(420);
    H.regole.giveBall(H.teams[1].players[4]); window.__salta(2);
    return H.ctrl.uid;
  });
  const touch = await pg.context().newCDPSession(pg);
  // v1.70: poco prima c'era un controller, che toglie i tasti dell'azione; un tocco sull'acqua li rimette
  await touch.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[{x:520,y:200}] });
  await touch.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
  const pulsante = await pg.locator('.tb[data-b="sw"]').boundingBox();
  await touch.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[{x:pulsante.x+pulsante.width/2,y:pulsante.y+pulsante.height/2}] });
  await pg.evaluate(() => window.__salta(1));
  await touch.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
  await touch.detach();
  const selezionato = await pg.evaluate(() => window.__pallanuoto.ctrl.uid);
  assert.notEqual(selezionato, prima, 'CAMBIA via touch cambia davvero il giocatore');

  const misure = [];
  if (foto) await mkdir(foto, { recursive:true });
  for (const [percentuale, colore] of [[85,'#4ade80'],[40,'#facc15'],[12,'#ef4444']]) {
    const r = await pg.evaluate(([percentuale,colore]) => {
      const H = window.__pallanuoto, p = H.ctrl;
      p.stamina = percentuale/100; window.__salta(5);
      const sprite = p.mesh.g.parent.getObjectByName('freccia-selezionato');
      const map = sprite.material.map, c = map.image;
      const dati = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      const tinta = parseInt(colore.slice(1),16);
      let bordo=0, avorio=0, scuro=0;
      for(let i=0;i<dati.length;i+=4){
        if(dati[i+3]===0) continue;
        const pixel=dati[i]*65536+dati[i+1]*256+dati[i+2];
        if(pixel===tinta&&dati[i+3]===255) bordo++;
        if(pixel===0xf6f1e4&&dati[i+3]===255) avorio++;
        if(Math.max(dati[i],dati[i+1],dati[i+2])<100) scuro++;
      }
      window.__salta(1, H.renderer.render.bind(H.renderer));
      const ancora=p.mesh.spr.getWorldPosition(sprite.position.clone());
      const punto=sprite.position.clone().project(H.camera);
      const barra=document.querySelector('#stam').firstChild;
      const cuffie=H.allPlayers.filter(q=>{
        const C=q.mesh.corpo;
        return C?.num===q.num && C.ossa.testa.children.some(n=>n.visible&&n.isMesh&&n.material.map===C.texNum);
      }).length;
      return {id:p.uid,num:p.num,nome:p.name,percentuale,barra:barra.style.backgroundColor,percento:document.querySelector('#stamPerc').textContent,
        hud:document.querySelector('#stamNumero').textContent+' '+document.querySelector('#stamCognome').textContent,
        sprite:sprite.visible&&sprite.isSprite,colore,avorio,bordo,scuro,mappa:map.uuid,
        dimensione:[c.width,c.height],ancorata:sprite.position.distanceTo(ancora)<.05,
        cuffie,dischi:H.allPlayers.filter(q=>q.mesh.spr.isSprite).length,
        centro:[(punto.x+1)*innerWidth/2,(1-punto.y)*innerHeight/2],calls:H.renderer.info.render.calls,tri:H.renderer.info.render.triangles};
    }, [percentuale,colore]);
    assert.equal(r.id,selezionato); assert.equal(r.percento,percentuale+'%');
    const rgb=colore.match(/\w\w/g).map(hex=>parseInt(hex,16));
    assert.equal(r.barra,'rgb('+rgb.join(', ')+')'); assert.equal(r.hud,'#'+r.num+' '+r.nome);
    assert.ok(r.sprite&&r.ancorata&&r.bordo>0&&r.avorio>0&&r.scuro>0,'corpo scelto, freccia avorio, bordo della stamina e filetto scuro');
    assert.deepEqual(r.dimensione,[64,64]); assert.equal(r.cuffie,14); assert.equal(r.dischi,0);
    // v1.94: il bordo è spesso poco più di un pixel, quindi la misura cambia da 1,0 a 1,9 secondo dove cade la freccia fra un pixel e l'altro.
    // Si sposta la freccia di un ottavo di pixel per volta e si tiene la media; i limiti sono quelli di prima.
    const fasi=[];
    for(let k=0;k<8;k++){
      await pg.evaluate(k=>{const H=window.__pallanuoto,scena=H.ctrl.mesh.g.parent,s=scena.getObjectByName('freccia-selezionato');s.center.y=.08+k/8/13.6;H.renderer.render(scena,H.camera);},k);
      fasi.push(await misuraBordo(pg,r));
    }
    await pg.evaluate(()=>{const H=window.__pallanuoto,scena=H.ctrl.mesh.g.parent;scena.getObjectByName('freccia-selezionato').center.y=.08;H.renderer.render(scena,H.camera);});
    r.spessorePx = fasi.reduce((a,b)=>a+b,0)/fasi.length;
    assert.ok(r.spessorePx >= .75 && r.spessorePx <= 1.5, 'bordino visibile e sottile sullo schermo: '+r.spessorePx+' px');
    assert.ok(r.calls<100&&r.tri<150000); misure.push(r);
    if(foto) await pg.screenshot({path:path.join(foto,percentuale+'.png')});
  }
  assert.equal(new Set(misure.map(r=>r.mappa)).size,3);
  const pause = await pg.evaluate(()=>{
    const H=window.__pallanuoto, t=H.teams[0], p=t.players[4];
    const sprite=p.mesh.g.parent.getObjectByName('freccia-selezionato');
    H.replay.forzaRegistrazione=true;H.regole.giveBall(p);window.__salta(55);
    H.prova.doShoot(p,.9,false,0);window.__salta(3);H.regole.goalScored(t);
    let replay=null,rigore=null,miraRigore=null;
    for(let i=0;i<240&&replay===null;i++)window.__salta(1,()=>{
      if(H.replay.statoReplay()?.fase==='replay')replay=sprite.visible;
    });
    H.replay.interrompiReplay();H.game.state='play';H.game.after=null;H.regole.setupPenalty(t,p);
    window.__salta(2,scene=>{
      if(H.arcade.stato()?.fase!=='mira')return;
      rigore=sprite.visible;
      const mira=scene.getObjectByName('mira-sulla-porta');
      miraRigore=!!mira?.visible;
    });
    return {replay,rigore,miraRigore};
  });
  assert.equal(pause.replay,false,'nel disegno del replay la freccia scompare');
  assert.equal(pause.rigore,false,'nella mira del rigore arcade la freccia scompare');
  assert.equal(pause.miraRigore,false,'v1.80: nel rigore niente punto sulla porta, l’angolo lo dà il gesto');
  if(foto) await writeFile(path.join(foto,'misure.json'),JSON.stringify({misure,pause},null,2));
  console.log('✓ CAMBIA touch seleziona #'+misure[0].num+' '+misure[0].nome+', tre fasce stamina su sprite e HUD, 14 numeri sulle cuffie, freccia assente in replay/rigore.');
}
