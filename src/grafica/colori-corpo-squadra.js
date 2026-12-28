export function coloriCorpoSquadra(squadra, portiere) {
  const calotta = squadra.calottina;
  return {
    costume:squadra.costume, profiloCostume:squadra.profiloCostume,
    calottaSquadra:calotta.cal, calottina:portiere ? 0xd62828 : calotta.cal,
    paraorecchie:portiere ? 0xf2f2ee : calotta.cal,
    testo:portiere ? '#fff' : calotta.testo,
  };
}
