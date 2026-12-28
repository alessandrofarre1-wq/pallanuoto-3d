import { HL } from '../misure-campo.js';

// Vernice sulla geometria che si calpesta. Lo stesso filtro in spazio schermo
// vale per la pietra della piscina e per il legno del pontile sul mare.
export const shaderSegniCampo=`
// Porzione del pixel coperta dalla striscia di vernice larga 32 cm.
float coperturaSegno(float distanza, float pixel) {
  float da=max(-0.16,distanza-0.5*pixel);
  float a=min(0.16,distanza+0.5*pixel);
  return clamp((a-da)/pixel,0.0,1.0);
}
vec3 dipingiSegniCampo(vec3 superficie,float grana,float ascissa,float pixelSegno){
  float centro=abs(ascissa), dallaPorta=${HL.toFixed(2)}-centro;
  float bianco=max(coperturaSegno(centro,pixelSegno),coperturaSegno(dallaPorta,pixelSegno));
  float rosso=max(coperturaSegno(dallaPorta-2.0,pixelSegno),coperturaSegno(dallaPorta-5.0,pixelSegno));
  float giallo=coperturaSegno(dallaPorta-6.0,pixelSegno);
  vec3 pigmento=bianco*vec3(0.99)+rosso*vec3(0.80,0.014,0.023)+giallo*vec3(1.0,0.66,0.012);
  return superficie*(1.0-bianco-rosso-giallo)+pigmento*mix(0.78,1.0,grana);
}`;
