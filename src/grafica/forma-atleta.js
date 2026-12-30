// Il modello HD è in metri. Sul viso vivo p include la mimica ed è misurato
// prima dello scheletro; panchina e accappatoio usano la superficie di riposo.
export const formaAtletaGLSL = `
  vec3 scartoFormaAtleta(vec3 p, vec3 riposo, vec4 forma) {
    float x = p.x + .004;
    float lato = abs(x);
    vec3 scarto = vec3(0.);
    if (p.y > 1.459 && p.y < 1.659 && p.z > .021 && lato < .120) {
      // Il bordo anteriore del paraorecchie termina a z=.021. Le forme
      // sfumano prima della sua sede e prima della calotta sopra la fronte.
      float fronte = smoothstep(.021,.093,p.z) * (1.-smoothstep(.085,.120,lato));
      float fianco = 2.*smoothstep(-.048,.048,x)-1.;
      float mascella = forma.x * ((p.z-.021)/.070) * smoothstep(1.459,1.496,p.y) * (1.-smoothstep(1.565,1.626,p.y));
      float mento = 1.-smoothstep(.020,.058,lato);
      scarto += mascella * vec3(.015*fianco, -.004*mento, .004*mento);

      float guancia = forma.y * fronte * smoothstep(.030,.066,lato)
                    * smoothstep(1.568,1.603,p.y) * (1.-smoothstep(1.609,1.634,p.y));
      scarto += guancia * vec3(.014*fianco, .003, .010);

      float naso = forma.z * (1.-smoothstep(.029,.059,lato)) * max(0.,(p.z-.067)/.060)*smoothstep(.049,.088,p.z)
                 * smoothstep(1.520,1.577,p.y) * (1.-smoothstep(1.602,1.659,p.y));
      scarto += naso * vec3(0., 0., .015);
    }
    if (p.y > .97 && p.y < 1.503 && lato < .63) {
      // La larghezza si raccorda alla parte alta del braccio. Avambracci,
      // polsi e punti di presa sul pallone conservano le coordinate del rig.
      float torace = smoothstep(.97,1.21,p.y) * (1.-smoothstep(1.275,1.405,p.y));
      float deltoide = smoothstep(.095,.225,lato) * (1.-smoothstep(.33,.63,lato))
                     * smoothstep(1.20,1.38,p.y) * (1.-smoothstep(1.442,1.502,p.y));
      float collo = (1.-smoothstep(.080,.135,lato)) * smoothstep(1.38,1.437,p.y)
                  * (1.-smoothstep(1.465,1.503,p.y))*(1.-smoothstep(-.040,.0,p.z));
      float costole = 1.-smoothstep(.135,.28,lato);
      scarto.x += forma.w * (x/max(lato,.095)) * (.030*deltoide + .012*torace*costole + .007*collo);
      scarto.z += forma.w * torace * costole * .015 * clamp((p.z+.013)/.095,-.6,1.);
    }
    // Il riferimento all'atlante rimane fermo quando si serrano gli occhi.
    return scarto * (1.-smoothstep(1.618,1.635,riposo.y));
  }
  // Sezione intorno al femore del GLB; il ginocchio e il piede mantengono
  // la cinematica. Sulla falda dell'accappatoio conta il contorno esterno.
  vec3 scartoCosciaAtleta(vec3 p,vec3 fisico,bool veste) {
    if(p.y<=.53 || p.y>=.87) return vec3(0.);
    float x=p.x+.004,lato=abs(x);
    float peso=smoothstep(.53,.65,p.y)*(1.-smoothstep(.755,.87,p.y));
    float asseX=.139-.057*smoothstep(.53,.885,p.y);
    float asseZ=-.020+.007*smoothstep(.53,.84,p.y);
    vec3 sezione=vec3((x-sign(x)*asseX)*smoothstep(.004,.045,lato)*.165,0.,(p.z-asseZ)*.180);
    if(veste)sezione=vec3(x*.072,0.,(p.z-asseZ)*.145);
    return sezione*(.72*fisico.y+.28*fisico.x)*peso*(.36+.64*smoothstep(.016,.107,lato));
  }
  // Forma del tronco nella T-pose HD. La scala sul bacino e sulle costole
  // agisce anche dietro: un atleta compatto riempie il costume sui fianchi.
  vec3 scartoFisicoAtleta(vec3 p, vec3 fisico) {
    if(p.y<=.78 || p.y>=1.492 || abs(p.x)>.62) return vec3(0.);
    float x=p.x+.004, lato=abs(x), z=p.z+.018;
    float tronco=1.-smoothstep(.145,.345,lato);
    float anche=smoothstep(.78,.855,p.y)*(1.-smoothstep(.935,1.035,p.y));
    float vita=smoothstep(.896,1.023,p.y)*(1.-smoothstep(1.075,1.356,p.y));
    float coste=smoothstep(1.065,1.246,p.y)*(1.-smoothstep(1.372,1.455,p.y));
    vec3 scarto=fisico.x*tronco*vec3(x*(.115*anche+.238*vita+.088*coste),0.,
                                    z*(.090*anche+.206*vita+.082*coste));

    float trapezio=1.326+.050*smoothstep(-.125,.025,p.z);
    float petto=smoothstep(1.096,1.241,p.y)*(1.-smoothstep(trapezio,1.454,p.y));
    float centroPetto=1.-smoothstep(.085,.160,lato);
    scarto.x+=fisico.y*tronco*x*(.087+.022*centroPetto)*petto;
    scarto.z+=fisico.y*tronco*z*(.099+.069*smoothstep(-.125,.025,p.z)+.037*centroPetto)*(petto+.20*coste);
    // Il deltoide e il braccio aumentano di diametro intorno al proprio
    // asse. Il gomito sfuma verso l'avambraccio e il palmo rimane nel bind.
    float braccio=smoothstep(.125,.234,lato)*(1.-smoothstep(.40,.52,lato))
                 *smoothstep(1.245,1.32,p.y)*(1.-smoothstep(1.462,1.492,p.y));
    float spalla=1.-smoothstep(.26,.55,lato);
    float asseY=1.382+.015*spalla;
    scarto.y+=fisico.y*braccio*(p.y-asseY)*.245;
    scarto.z+=fisico.y*braccio*(p.z+.059)*.225;
    scarto.x+=fisico.y*braccio*spalla*sign(x)*.006;

    float davanti=smoothstep(.018,.083,p.z);
    float pettorale=petto*smoothstep(.008,.066,lato)*(1.-smoothstep(.107,.181,lato));
    float addome=smoothstep(1.004,1.065,p.y)*(1.-smoothstep(1.175,1.246,p.y))
                *smoothstep(.004,.033,lato)*(1.-smoothstep(.066,.121,lato));
    scarto.z+=fisico.z*davanti*(.0095*pettorale+.0058*addome);
    // Sotto il mento il platysma segue il viso quando si serra la bocca.
    // La gola non deve ricevere anche la deformazione di vita e torace.
    float gola=(1.-smoothstep(.030,.120,lato))*smoothstep(1.370,1.407,p.y)*smoothstep(.005,.040,p.z);
    scarto*=1.-gola;
    return scarto;
  }
  vec3 scartoFormaAtleta(vec3 riposo, vec4 forma) {
    return scartoFormaAtleta(riposo, riposo, forma);
  }
`;

// v2.63 (Ale: «la testa mi sembra troppo grande rispetto al corpo … le spalle di un giocatore sono più larghe»): nel modello la testa con la calotta era il 17%
// della statura, in un uomo vero circa il 13. testa: quanto resta della misura del modello; spalle: metri in più per parte; indietro: metri di cui la testa
// arretra, così la nuca resta in linea con la schiena. Si cambiano le ossa una volta sola, prima delle copie: calotta, numero e replay
// seguono da soli; le riserve in panchina, senza ossa, prendono le stesse misure in divise-panchina.js.
// v2.70 (Ale: «la testa troppo piccola?»): da .80 a .85, il 15% della statura con la calotta.
export const PROPORZIONI=Object.freeze({ testa:.85, spalle:.03, indietro:.01 });
// v2.71: i 3 cm sono quelli del giocatore medio; chi è asciutto ne ha meno, chi è massiccio un po' di più (forma: la larghezza delle spalle del profilo, da valoriDisegno).
export const SPALLE_ATLETA=Object.freeze({ asciutto:.019, massiccio:.014 });
const metriSpalle=w=>PROPORZIONI.spalle+w*(w<0?SPALLE_ATLETA.asciutto:SPALLE_ATLETA.massiccio);
export const metriSpalleGLSL=`float metriSpalle(float w){ return ${PROPORZIONI.spalle.toFixed(4)}+w*(w<0.?${SPALLE_ATLETA.asciutto.toFixed(4)}:${SPALLE_ATLETA.massiccio.toFixed(4)}); }`;
// v2.70 (Ale, sull'anteprima della Carriera: «non sembra che abbia le braccia troppo grosse e la testa troppo piccola?»): nel modello, riportato a 1,80 m,
// il braccio aveva 43-46 cm di circonferenza e l'avambraccio 39 (in un pallanuotista circa 36 e 30), il polso 13 (circa 17). Qui la superficie si stringe
// attorno all'asse del braccio, una volta sola sulla geometria caricata; spalla, mano e punti di presa restano fermi.
// v2.71 (dalle foto di giocatori veri mandate da Ale): la spalla è meno gonfia e scende verso il braccio, e le gambe hanno la stessa cura.
// profilo braccio: [distanza dal centro del corpo, quanto resta dello spessore, asse y, asse z] nella posa di riposo.
export const BRACCIO_ATLETA=Object.freeze([[.17,1,1.372,-.059],[.24,.88,1.382,-.061],[.29,.80,1.381,-.061],[.35,.80,1.378,-.057],[.42,.80,1.380,-.060],[.49,.755,1.383,-.062],[.54,.77,1.376,-.064],[.60,.90,1.372,-.063],[.66,1.09,1.380,-.050],[.71,1.14,1.386,-.042],[.75,1,1.392,-.039]]);
// v2.71: nel modello, a 1,80 m, il polpaccio aveva 48 cm di circonferenza e la coscia 62 (in un pallanuotista circa 38 e 57). Piede, ginocchio e anca restano al loro posto.
// profilo gamba: [altezza, quanto resta dello spessore, asse x (gamba sinistra; la destra è allo specchio), asse z].
export const GAMBA_ATLETA=Object.freeze([[.09,1,.152,-.031],[.17,.91,.150,-.062],[.24,.86,.149,-.065],[.30,.82,.144,-.065],[.36,.79,.139,-.069],[.40,.79,.139,-.067],[.45,.86,.134,-.055],[.50,.95,.125,-.028],[.56,.93,.114,-.011],[.63,.91,.108,-.009],[.70,.90,.108,-.012],[.78,.90,.102,.000],[.86,1,.096,-.012]]);
const daProfilo=(B,x,k)=>{ if(x<=B[0][0]||x>=B.at(-1)[0]) return k===1?1:0; let i=1; while(B[i][0]<x) i++; const a=B[i-1],b=B[i],t=(x-a[0])/(b[0]-a[0]),u=k===1?t*t*(3-2*t):t; return a[k]+(b[k]-a[k])*u; };
/** Lo stesso profilo per le riserve in panchina, che non hanno ossa: quanto resta dello spessore a quella distanza dal centro. */
const profiloGLSL=(nome,B)=>`
  float ${nome}(float x){
    float f=1.;
${B.slice(1).map((b,i)=>{ const a=B[i]; return `    f+=${(b[1]-a[1]).toFixed(3)}*smoothstep(${a[0].toFixed(3)},${b[0].toFixed(3)},x);`; }).join('\n')}
    return f;
  }`;
export const spessoreArtiGLSL=profiloGLSL('spessoreBraccio',BRACCIO_ATLETA)+profiloGLSL('spessoreGamba',GAMBA_ATLETA);
export function assottigliaBraccia(geometria){
  const P=geometria.getAttribute('position');
  for(let i=0;i<P.count;i++){
    const x=Math.abs(P.getX(i)+.0002),y=P.getY(i); if(y<1.2||y>1.55) continue;
    const f=daProfilo(BRACCIO_ATLETA,x,1); if(f===1) continue;
    const ay=daProfilo(BRACCIO_ATLETA,x,2),az=daProfilo(BRACCIO_ATLETA,x,3); P.setY(i,ay+f*(y-ay)); P.setZ(i,az+f*(P.getZ(i)-az));
  }
  P.needsUpdate=true; return geometria;
}
export function assottigliaGambe(geometria){
  const P=geometria.getAttribute('position');
  for(let i=0;i<P.count;i++){
    const y=P.getY(i),x=P.getX(i)+.0002,lato=Math.abs(x),f=daProfilo(GAMBA_ATLETA,y,1); if(f===1||lato>.3) continue;
    // Al cavallo le due gambe si toccano: lì il punto in mezzo non si sposta di lato, se no la pelle si aprirebbe.
    const t=Math.min(1,lato/.03),ax=Math.sign(x)*daProfilo(GAMBA_ATLETA,y,2),az=daProfilo(GAMBA_ATLETA,y,3);
    P.setX(i,P.getX(i)+(f-1)*(x-ax)*(y>.70?t*t*(3-2*t):1)); P.setZ(i,az+f*(P.getZ(i)-az));
  }
  P.needsUpdate=true; return geometria;
}
// L'accappatoio ha già la sua imbottitura: con la veste addosso le spalle tornano strette, se no sembrano un armadio.
export function spalleSottoVeste(C,vestito){
  for(const o of [C.ossa.bracD,C.ossa.bracS]){ const u=o.userData;if(!u.sottoVeste)continue;u.nuda??=o.position.toArray();u.vestito=vestito;o.position.fromArray(vestito?u.sottoVeste:u.nuda); }
}
/** La spalla di ognuno alla sua larghezza (v2.71). La misura del modello, uguale per tutti, resta in larga. */
export function spalleDelGiocatore(C,w){
  const quota=metriSpalle(w)/PROPORZIONI.spalle;
  for(const o of [C.ossa.bracD,C.ossa.bracS]){ const u=o.userData;if(!u.sottoVeste)continue;u.larga??=o.position.toArray();
    u.nuda=u.sottoVeste.map((v,i)=>v+(u.larga[i]-v)*quota);if(!u.vestito)o.position.fromArray(u.nuda); }
}
