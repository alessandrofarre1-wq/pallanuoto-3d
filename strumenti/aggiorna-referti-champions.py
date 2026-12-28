"""Aggiorna i dati individuali della Champions dai referti ufficiali Microplus."""
import argparse
import concurrent.futures
import json
import os
import re
import runpy
import stat
import tempfile
import urllib.request
from collections import defaultdict
from functools import cache
from datetime import date, datetime
from pathlib import Path

FIN = runpy.run_path(str(Path(__file__).with_name("aggiorna-referti-fin.py")))
ARCHIVIO = FIN["ARCHIVIO"]
normalizza = FIN["normalizza"]
CODICI = {"REC": "PRO", "JHN": "JAD", "JSP": "SPL", "NBG": "NOV", "PAO": "PAN"}


def giorno(testo):
    g, m, anno = testo.split("/")
    return datetime.strptime(f"{g}/{m}/{anno}", "%d/%m/%y" if len(anno) == 2 else "%d/%m/%Y").date().isoformat()


def richiedi(url, cache):
    if cache and cache.is_file():
        return json.loads(cache.read_bytes())
    richiesta = urllib.request.Request(url, headers={"User-Agent": "pallanuoto-3d/1.0"})
    with urllib.request.urlopen(richiesta, timeout=30) as risposta:
        dati = json.load(risposta)
    if cache:
        cache.write_text(json.dumps(dati, ensure_ascii=False))
    return dati


def frazione(valore):
    if valore == "":
        return 0, 0
    a, b = map(int, valore.split("/"))
    if not 0 <= a <= b:
        raise ValueError(f"Frazione statistica non valida: {valore}")
    return a, b


@cache
def atleti_per_nascita():
    # Gli ID internazionali rimangono validi dopo un trasferimento. Gli ID
    # posizionali club-* invece si possono risolvere solo nella propria rosa.
    nazionali = json.loads((FIN["RADICE"] / "src/dati/rose-db.json").read_bytes())["tutti"]
    atleti = {p["id"]: p for rosa in nazionali.values() for p in rosa}
    registro = defaultdict(list)
    for p in atleti.values():
        if p.get("nascita") and not p.get("senzaNome"):
            registro[p["nascita"]].append(p)
    return registro


def persona(codice, riga, rosa):
    nome, cognome = riga["n"].strip(), riga["c"].strip()
    if not nome or not cognome:
        raise ValueError("Il referto contiene un marcatore senza nome.")
    nome_atleta = f"{nome} {cognome.title()}"
    firma = normalizza(nome_atleta)
    nascita = giorno(riga["na"]) if riga.get("na") else None

    def compatibile(p):
        if p.get("senzaNome") or not p.get("nomeIntero"):
            return False
        if nascita and p.get("nascita") and p["nascita"] != nascita:
            return False
        intero = normalizza(p["nomeIntero"])
        # Un secondo cognome o nome omesso nella rosa è ammissibile a parità
        # di data di nascita. Il solo cognome, anche se unico, non basta.
        esteso = (nascita and nascita == p.get("nascita") and
                  intero.split()[0] in normalizza(nome).split() and
                  set(normalizza(p["nome"]).split()) <= set(normalizza(cognome).split()) and
                  set(intero.split()) <= set(firma.split()))
        return firma == intero or esteso

    possibili = [p for p in rosa if compatibile(p)]
    if not possibili and nascita:
        possibili = [p for p in atleti_per_nascita()[nascita] if compatibile(p)]
    if len(possibili) == 1:
        return {"squadra": codice, "nome": possibili[0]["nomeIntero"], "id": possibili[0]["id"]}
    return {"squadra": codice, "nome": nome_atleta}


def dati_individuali(gara, tab, rose):
    # Il vecchio calendario usava il primo dei due giorni del turno. Il
    # referto specifico riporta il giorno effettivo anche per il secondo.
    scarto = date.fromisoformat(giorno(tab["dd"])) - date.fromisoformat(gara["data"])
    if scarto.days not in (0, 1):
        raise ValueError("Data del tabellino esterna alla giornata di gara.")
    if len(tab["q"]) != 4 or any(str(q["st"]) != "2" for q in tab["q"]):
        raise ValueError("Parziali incompleti.")
    marcatori, portieri = [], []
    for i, lato, altro in [(1, "Casa", "Ospite"), (2, "Ospite", "Casa")]:
        s, r = f"s{i}", f"r{i}"
        codice = gara[lato.lower()]
        if CODICI.get(tab[s], tab[s]) != codice:
            raise ValueError("Squadra discordante: " + tab[s])
        gol = gara["gol" + lato]
        rigori = int((tab.get("p") or {}).get(r, 0))
        if (sum(int(q[r]) for q in tab["q"]) != gol or rigori != gara.get("rigori" + lato, 0)
                or int(tab[r]) != gol + rigori):
            raise ValueError("Punteggio o sequenza dei rigori discordante.")
        # TOTAL (gol/tiri) oppure GOAL_ nel referto ridotto. La colonna PSO_
        # e i contatori s_m dei referti sintetici includono la serie di rigori.
        estesa = "TOTAL" in tab["s_en"]
        indice = tab["s_en"].index("TOTAL" if estesa else "GOAL_")
        segnati = []
        for p in tab[s + "_s"]:
            valore = p["s"][indice]
            reti = frazione(valore)[0] if estesa else int(valore or 0)
            if reti:
                segnati.append(persona(codice, p, rose[codice]) | {"gol": reti})
        totale = sum(p["gol"] for p in segnati)
        if totale != gol and not (totale < gol and tab.get("totaliUfficiali", {}).get(s) == gol):
            raise ValueError("La somma delle reti individuali non coincide con i quattro parziali.")
        marcatori.extend(segnati)
        indice_gk = tab["s_gk_en"].index("TOTAL")
        parate = [(p, *frazione(p["s"][indice_gk])) for p in tab[s + "_gk"]]
        # Alcuni tabellini pubblicano una ripartizione dei tiri in porta
        # incompleta o incompatibile con i gol subiti. Si omette quel lato.
        if sum(tiri - respinti for _, respinti, tiri in parate) == gara["gol" + altro]:
            portieri.extend(persona(codice, p, rose[codice]) | {"parate": respinti, "tiriInPorta": tiri}
                            for p, respinti, tiri in parate if respinti > 0)
    return marcatori, portieri


def leggi_portale(gara, rose, cache):
    fonte = json.loads((cache / (gara["id"] + "-portale.json")).read_bytes())
    ora, statistiche = fonte["incontro"], fonte["stat"]
    esito, = fonte["esito"]["Results"]
    squadre = [ora["OraTeamCodeA"], ora["OraTeamCodeB"]]
    if (ora["OraCatCode"] != "ASM" or str(ora["OraGaraCode"]) != "1" or
            int(ora["OraOfficial"]) != 1 or giorno(ora["OraMatchDate"]) != gara["data"] or
            [esito["ResTeamCodeA"], esito["ResTeamCodeB"]] != squadre):
        raise ValueError("Identità del calendario o risultato discordante.")
    percorso = "/".join(str(ora[k]) for k in ("OraCatCode", "OraGaraCode", "OraTurCode", "OraGruCode",
                                               "OraTeamCodeA", "OraTeamCodeB", "OraCodPub"))
    url = "https://championsleague.europeanaquatics.org/men/results/#/match-details/matchstats/" + percorso
    if url != fonte["url"]:
        raise ValueError("Fonte della partita discordante.")
    periodi = {r["PerNumber"]: r for r in esito["Periods"]}
    def punteggi(periodo):
        return {"r1": periodo["PerResA"], "r2": periodo["PerResB"], "st": periodo["PerStatus"]}
    rigori = periodi.get(5, {})
    tab = {"dd": ora["OraMatchDate"], "q": [punteggi(periodi[i]) for i in range(1, 5)],
           "s_en": ["GOAL_" if statistiche["Basic"] else "TOTAL"], "s_gk_en": ["TOTAL"], "totaliUfficiali": {}}
    if rigori.get("PerResA") is not None:
        tab["p"] = punteggi(rigori)
    for i, (lato, squadra) in enumerate(zip("AB", squadre), 1):
        if ora["OraRes" + lato] != esito["ResTeam" + lato]:
            raise ValueError("Punteggio del calendario discordante.")
        tab[f"s{i}"] = squadra
        tab[f"r{i}"] = esito["ResTeam" + lato]
        rosa = {p["ForPlaNumber"]: p for p in fonte["rosa"]["Startlist"] if p["ForTeamCode"] == squadra}
        for chiave, suffisso in [("FullStatistics", "_s"), ("Goalkeepers", "_gk")]:
            righe = []
            for p in statistiche[chiave]:
                if p["StaTeamCode"] != squadra:
                    continue
                if p.get("StaPlaCode") == "TOT":
                    # Il totale di squadra può includere una rete priva di autore.
                    totale = p["StaTot"]
                    tab["totaliUfficiali"][f"s{i}"] = int(totale or 0) if statistiche["Basic"] else frazione(totale)[0]
                    continue
                convocato = rosa[p["StaPlaNumber"]]
                if (convocato["ForPlaName"] != p["StaPlaName"] or convocato["ForPlaSurname"] != p["StaPlaSurname"]
                        or p.get("StaPlaCode", convocato["ForPlaCode"]) != convocato["ForPlaCode"]):
                    raise ValueError("La distinta e la statistica attribuiscono il numero ad atleti diversi.")
                righe.append({"n": p["StaPlaName"], "c": p["StaPlaSurname"], "na": convocato.get("ForPlaBirth"),
                              "s": [p["StaTot"]]})
            tab[f"s{i}" + suffisso] = righe
    marcatori, portieri = dati_individuali(gara, tab, rose)
    nuovo = dict(gara, fonti=list(dict.fromkeys([*gara["fonti"], url])), marcatori=marcatori)
    if portieri:
        nuovo["portieri"] = portieri
    else:
        nuovo.pop("portieri", None)
    return nuovo


def aggiorna(gara, rose, cache):
    fonte = next((f for f in gara["fonti"] if re.fullmatch(
        r"https://len\.microplustimingservices\.com/lenchampionsleague\d+/export/PNChampionsLeague/\w+/RESMATCH\w+\.JSON", f)), None)
    if not fonte:
        return gara
    directory, suffisso = fonte.rsplit("/RESMATCH", 1)
    def copia(sigla):
        return cache / (gara["id"] + "-" + sigla + ".json") if cache else None
    manifesto = richiedi(directory + "/Contatori" + suffisso.replace(".JSON", ".json"), copia("C"))
    voci = [r for r in manifesto["contatori"] if r["cod"] == "STA"]
    if len(voci) != 1:
        raise ValueError("Riferimento alle statistiche assente o ambiguo.")
    percorso = voci[0]["nomefile"]
    base, cartella = directory.split("/export/", 1)
    if not re.fullmatch(re.escape("export/" + cartella) + r"/STA_\w+\.JSON", percorso):
        raise ValueError("Il tabellino punta a un'altra partita.")
    url = base + "/" + percorso
    tab = richiedi(url, copia("STA"))
    if tab["jsonfilename"] != percorso or tab["Category"]["Cod"] != "ASM":
        raise ValueError("Identità del tabellino non verificata.")
    marcatori, portieri = dati_individuali(gara, tab, rose)
    nuovo = dict(gara, data=giorno(tab["dd"]), fonti=list(dict.fromkeys([*gara["fonti"], url])), marcatori=marcatori)
    if portieri:
        nuovo["portieri"] = portieri
    else:
        nuovo.pop("portieri", None)
    return nuovo


def esegui():
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument("--archivio", type=Path, default=ARCHIVIO)
    arg.add_argument("--portale", type=Path, help="directory preparata con scarica-tabellini-champions.mjs per il 2026–27")
    arg.add_argument("--scrivi", action="store_true", help="aggiorna il JSON, dopo aver validato tutti i referti")
    arg.add_argument("--cache", type=Path, help="directory opzionale di copie locali per replicare una verifica")
    op = arg.parse_args()
    if op.cache:
        op.cache.mkdir(parents=True, exist_ok=True)
    rose = FIN["identita_rose"]()
    originale = op.archivio.read_bytes()
    gare = json.loads(originale)
    def controlla(g):
        if g["competizione"] != "champions":
            return g
        try:
            if op.portale and g["stagione"] == "2026–27":
                return leggi_portale(g, rose, op.portale)
            return aggiorna(g, rose, op.cache)
        except Exception as errore:
            raise ValueError(f"{g['id']}: {errore}") from errore
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        aggiornate = list(pool.map(controlla, gare))
    modifiche = sum(a != b for a, b in zip(gare, aggiornate))
    print(f"{modifiche} partite Champions da aggiornare.")
    if op.scrivi and modifiche:
        blocco = op.archivio.with_suffix(".lock")
        blocco.touch(exist_ok=False)
        try:
            if op.archivio.read_bytes() != originale:
                raise RuntimeError("Archivio modificato durante la lettura, ripetere il comando.")
            righe = [json.dumps(g, ensure_ascii=False, separators=(",", ":")) for g in aggiornate]
            with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=op.archivio.parent, delete=False) as out:
                temp = Path(out.name)
                try:
                    out.write("[\n  " + ",\n  ".join(righe) + "\n]\n")
                    out.flush()
                    os.chmod(temp, stat.S_IMODE(op.archivio.stat().st_mode))
                    os.replace(temp, op.archivio)
                finally:
                    temp.unlink(missing_ok=True)
        finally:
            blocco.unlink()


if __name__ == "__main__":
    esegui()
