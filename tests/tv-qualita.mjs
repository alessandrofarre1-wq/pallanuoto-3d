import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {setImmediate as completa} from 'node:timers/promises';
import {regolaInvioVideo} from '../src/tv/qualita-diretta.js';

mock.timers.enable({apis:['setInterval']});
function dispositivo() {
  const pc = new EventTarget();
  Object.assign(pc, {signalingState:'have-local-offer', remoteDescription:null});
  const applicati = [], applicatiAudio = [];
  let letture = 0;
  let ultimo = {id:'v', ssrc:7, kind:'video', type:'outbound-rtp', transportId:'t', packetsSent:0,
    framesEncoded:0, totalPacketSendDelay:0, totalEncodeTime:0, retransmittedPacketsSent:0};
  const rete = {type:'candidate-pair', currentRoundTripTime:.019};
  const report = () => new Map([['v',ultimo], ['t',{selectedCandidatePairId:'rete'}], ['rete',rete]]);
  const sender = {
    track:{kind:'video', getSettings:() => ({width:1920,height:1080})},
    getParameters:() => ({transactionId:String(++letture), encodings:[{active:true}]}),
    setParameters:async p => applicati.push(p.encodings[0]),
    getStats:async () => report()
  };
  pc.getSenders = () => [{track:{kind:'audio'},setParameters:p => applicatiAudio.push(p)}, sender];
  pc.getStats = async track => { assert.equal(track,sender.track); return report(); };
  const controllo = regolaInvioVideo(pc);
  function avanza(opzioni={}) {
    const {ritrasmissioni = 0, coda = .008, cpu = .009, rtt = .019, limite = 'none', perdita = 0} = opzioni;
    rete.currentRoundTripTime = rtt;
    ultimo = {...ultimo, qualityLimitationReason:limite, packetsSent:ultimo.packetsSent + 200,
      framesEncoded:ultimo.framesEncoded + 45, totalPacketSendDelay:ultimo.totalPacketSendDelay + 200*coda,
      totalEncodeTime:ultimo.totalEncodeTime + 45*cpu, retransmittedPacketsSent:ultimo.retransmittedPacketsSent + ritrasmissioni};
    if (perdita) {
      sender.getStats = async () => new Map([...report(), ['remoto',{type:'remote-inbound-rtp', localId:'v',fractionLost:perdita}]]);
    }
  }
  async function rispondi() {
    pc.remoteDescription = {type:'answer'};
    pc.signalingState = 'stable';
    pc.dispatchEvent(new Event('signalingstatechange'));
    await completa();
  }
  async function misura(opzioni) { avanza(opzioni); mock.timers.tick(1500); await completa(); }
  return {pc, sender, controllo, applicati, applicatiAudio, misura, rispondi, avanza};
}
try {
  const d = dispositivo();
  await d.misura(); assert.equal(d.applicati.length,0);
  await d.rispondi();
  function profilo(pixel, bitrate, fps) {
    assert.deepEqual(d.applicati.at(-1), {active:true,maxBitrate:bitrate,maxFramerate:fps,scaleResolutionDownBy:1080/pixel});
  }
  profilo(720,3800000,30);
  await d.misura();
  await d.misura({ritrasmissioni:9});
  profilo(720,3800000,30); // Un singolo intervallo moderato può essere transitorio.
  await d.misura({coda:.06});
  profilo(540,2200000,30);
  for (let i=0;i<7;i++) await d.misura();
  profilo(540,2200000,30);
  await d.misura();
  profilo(720,3800000,30);
  for (let i=0;i<8;i++) await d.misura();
  profilo(1080,6500000,30);
  await d.misura({cpu:.06});
  profilo(720,3800000,30);
  await d.misura({rtt:.3}); await d.misura({rtt:.3});
  profilo(720,3800000,30); // Assestamento prima di ridurre una seconda volta.
  await d.misura({rtt:.3});
  profilo(540,2200000,30);
  for (let i=0;i<3;i++) await d.misura({perdita:.12});
  profilo(360,600000,30);
  assert.deepEqual(d.applicatiAudio, []);
  d.controllo.chiudi();

  const webkit = dispositivo();
  webkit.sender.getStats = async () => { throw new DOMException('non disponibile', 'NotSupportedError'); };
  webkit.sender.setParameters = async p => {
    if ('scaleResolutionDownBy' in p.encodings[0]) throw new DOMException('scala', 'NotSupportedError');
    webkit.applicati.push(p.encodings[0]);
  };
  await webkit.rispondi();
  assert.deepEqual(webkit.applicati,[{active:true,maxBitrate:3800000}]);
  await webkit.misura(); await webkit.misura({cpu:.05});
  assert.deepEqual(webkit.applicati.at(-1), {active:true,maxBitrate:2200000});
  webkit.controllo.chiudi();

  const lento = dispositivo();
  await lento.rispondi();
  let fine, letture = 0;
  lento.sender.getStats = () => { letture++; return new Promise(resolve => {fine=resolve;}); };
  await lento.misura(); await lento.misura();
  assert.equal(letture,1,'una sola lettura getStats può essere in corso');
  lento.controllo.chiudi();
  fine(new Map()); await completa();
  await lento.misura();
  assert.equal(letture,1); assert.equal(lento.applicati.length,1);

  const decoder = dispositivo();
  await decoder.rispondi(); await decoder.misura();
  decoder.controllo.segnalaRicezione(2);
  // Nessun nuovo frame in un menu fermo; il rapporto non deve abbassare il profilo.
  mock.timers.tick(1500); await completa();
  await decoder.misura(); assert.equal(decoder.applicati.length,1);
  decoder.controllo.segnalaRicezione(1); await decoder.misura();
  decoder.controllo.segnalaRicezione(99); await decoder.misura();
  assert.equal(decoder.applicati.length,1, 'un valore non valido o stantio non conta come secondo campione');
  decoder.controllo.segnalaRicezione(1); await decoder.misura();
  decoder.controllo.segnalaRicezione(1); await decoder.misura();
  assert.equal(decoder.applicati.at(-1).maxBitrate,2200000);
  decoder.controllo.chiudi();

  const piccolo = dispositivo();
  piccolo.sender.track.getSettings = () => ({width:1280,height:720});
  await piccolo.rispondi();
  for (let i=0;i<10;i++) await piccolo.misura({limite:'bandwidth'});
  assert.equal(piccolo.applicati.length,0,'entro 720p e con rete sana resta la negoziazione nativa');
  await piccolo.misura({rtt:.38}); assert.equal(piccolo.applicati.at(-1).maxBitrate,2200000);
  for (let i=0;i<8;i++) await piccolo.misura();
  assert.deepEqual(piccolo.applicati.at(-1),{active:true},'al recupero ripristina i parametri nativi');
  piccolo.controllo.chiudi();

  const privo = dispositivo();
  delete privo.sender.setParameters;
  await privo.rispondi(); await privo.misura();
  assert.deepEqual(privo.applicati,[]);
  privo.controllo.chiudi();
  regolaInvioVideo(null).chiudi();
  console.log('Adattamento RTP verificato: 360p–1080p, attesa di invio, perdite, RTT, tempo di codifica, recupero, compatibilità e chiusura.');
} finally { mock.timers.reset(); }
