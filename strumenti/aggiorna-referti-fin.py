"""Aggiorna i precedenti A1 dalle pagine ufficiali FIN. Richiede Python 3 e lxml."""
import argparse
import concurrent.futures
import json
import os
import re
import sys
import stat
import tempfile
import unicodedata
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

from lxml import html

RADICE = Path(__file__).resolve().parents[1]
ARCHIVIO = RADICE / "src/telecronaca/dati/precedenti-documentati.json"
FIN = "https://www.federnuoto.it"
INDIRIZZO = FIN + "/home/pallanuoto/campionato-a1-maschile/2026-2027-pn-m/regular-season-pn-m-2026-2027.html"
SQUADRE = {"ortigia":"ORT", "brescia":"BRE", "prorecco":"PRO", "quinto":"QUI", "olympicroma":"OLR",
           "telimar":"TEL", "savona":"SAV", "deakker":"DEA", "chiavari":"CHI", "lazio":"LAZ",
           "posillipo":"POS", "trieste":"TRI", "canottierinapoli":"CNA", "romavisnova":"RVN"}
MESI = ("january gennaio", "february febbraio", "march marzo", "april aprile", "may maggio", "june giugno",
        "july luglio", "august agosto", "september settembre", "october ottobre", "november novembre", "december dicembre")


def normalizza(nome):
    nome = nome.casefold().translate(str.maketrans({"đ":"d", "ø":"o", "ł":"l"}))
    return " ".join(re.findall("[a-z0-9]+", "".join(c for c in unicodedata.normalize("NFD", nome)
                                                     if unicodedata.category(c) != "Mn")))


def testo(elem):
    return " ".join(elem.text_content().split())


def valori(elem, classe):
    return [testo(el) for el in elem.xpath('.//*[@class=$classe]', classe=classe)]


def richiedi(url, dati=None):
    corpo = urllib.parse.urlencode(dati).encode() if dati is not None else None
    richiesta = urllib.request.Request(url, data=corpo, headers={
        "User-Agent":"Mozilla/5.0", "X-Requested-With":"XMLHttpRequest", "Accept-Language":"it,en;q=0.8"})
    with urllib.request.urlopen(richiesta, timeout=25) as risposta:
        return risposta.read()


def portale(vista, parametri):
    url = FIN + "/index.php?option=com_solrconnect&currentpage=1&view=" + vista + "&format=json"
    dati = json.loads(richiedi(url, parametri))
    if dati.get("status") != "OK":
        raise ValueError("Il portale FIN non ha restituito la vista " + vista)
    contenuto = dati["items"][0]["content"] if vista == "campionato" else dati["content"]
    return html.fromstring(contenuto)


def azione(elem):
    return dict(zip(elem.get("data-value").split(";"), elem.get("data-id").split(";"), strict=True))


def identita_rose():
    club = json.loads((RADICE / "src/dati/club.json").read_text())["club"]
    nazionali = json.loads((RADICE / "src/dati/rose-db.json").read_text())["tutti"]
    per_id = {p["id"]:p for squadra in nazionali.values() for p in squadra}
    return {t["codice"]:[per_id[p["db"]] if "db" in p else dict(p, id=f"club-{t['codice']}-{i}")
                          for i,p in enumerate(t["giocatori"], 1)] for t in club}


def codice_squadra(nome):
    chiave = normalizza(nome).replace(" ", "")
    return next((codice for parte,codice in SQUADRE.items() if parte in chiave), None)


def marcatore(squadra, nome, gol, rose):
    # La FIN usa iniziale e cognome. Se manca una corrispondenza univoca
    # nella rosa dello stesso club conserviamo esattamente il nome del referto.
    iniziale, _, cognome = normalizza(nome).partition(" ")
    compatibili = []
    for p in rose[squadra]:
        intero = normalizza(p.get("nomeIntero", ""))
        completo = normalizza(p.get("nomeCompleto", ""))
        if p.get("senzaNome") or len(iniziale) != 1 or not cognome or not intero.startswith(iniziale):
            continue
        if cognome == normalizza(p.get("nome", "")) or intero.endswith(" "+cognome) or completo.startswith(cognome+" "):
            compatibili.append(p)
    risultato = {"squadra":squadra, "nome":nome, "gol":gol}
    if len(compatibili) == 1:
        risultato.update(id=compatibili[0]["id"], nome=compatibili[0]["nomeIntero"])
    return risultato


def data_referto(testo_data):
    giorno, mese, anno = testo_data.lower().split()[-3:]
    indice = next(i for i,nomi in enumerate(MESI, 1) if mese in nomi.split())
    return date(int(anno), indice, int(giorno)).isoformat()


def fase(url, esistenti, rose, al):
    m = re.fullmatch(re.escape(FIN) + r"/home/pallanuoto/campionato-a1-maschile/(20\d\d)-(20\d\d)-pn-m/[\w./-]+\.html", url)
    if not m or int(m[2]) != int(m[1])+1:
        raise ValueError("Serve la pagina FIN di una fase della Serie A1 maschile con la stagione nell’indirizzo.")
    stagione = m[1] + "–" + m[2][-2:]
    pagina = html.fromstring(richiedi(url))
    pannelli = pagina.xpath('//*[@data-section="pallanuoto" and contains(@class,"sb_matches_rank")]')
    if len(pannelli) != 1:
        raise ValueError("Calendario FIN non riconosciuto.")
    pannello = pannelli[0]
    base = {n.get("name"):n.get("value") for n in pannello.xpath('.//input[@data-filter="solr"]')}
    turni = [base | azione(n) for n in pannello.xpath('.//*[@data-view="campionato" and @data-id]')]
    if not turni:
        raise ValueError("Il calendario FIN non contiene giornate leggibili.")

    def giornata(turno):
        doc = portale("campionato",turno)
        candidati = []
        for row in doc.xpath('//*[@data-gara-id and @data-status="disputata"]'):
            identificativo = "fin-" + row.get("data-gara-id")
            if identificativo in esistenti:
                continue
            nomi = valori(row,"team_name collegamento")
            squadre = [codice_squadra(n) for n in nomi]
            if len(squadre) != 2:
                raise ValueError("Squadre illeggibili nel calendario per " + identificativo)
            if None in squadre:
                print("Fuori dalle rose del gioco:", *nomi, file=sys.stderr)
                continue
            collegamento = row.xpath('.//*[@data-view="tabellino"]')[0]
            fonte = url + "#/" + collegamento.get("data-alias")
            finale = [int(testo(el)) for el in row.xpath('.//*[@data-view="tabellino"]')]
            candidati.append((identificativo, squadre, finale, fonte, turno | azione(collegamento)))
        return candidati

    def tabellino(voce):
        ident, squadre, finale, fonte, parametri = voce
        doc = portale("tabellino",parametri)
        if str(doc.get("data-id")) != ident[4:] or doc.get("data-status") != "disputata":
            raise ValueError("Identità o stato del tabellino discordante per " + ident)
        tab_squadre = [codice_squadra(n) for n in valori(doc,"team_name")]
        if tab_squadre != squadre:
            raise ValueError("Squadre del tabellino discordanti per " + ident)
        giorno = data_referto(valori(doc,"match_date")[0])
        if not (m[1]+"-07-01" <= giorno <= m[2]+"-08-31"):
            raise ValueError("Data del referto fuori stagione per " + ident)
        if giorno > al:
            return None
        periodi = [valori(x,"res") for x in doc.xpath('.//*[@class="part"]')]
        if len(periodi) != 4 or any(len(p)!=2 or not all(n.isdigit() for n in p) for p in periodi):
            raise ValueError("Servono quattro parziali completi per " + ident)
        reti = [sum(int(p[j]) for p in periodi) for j in (0,1)]
        if finale != [int(n) for n in valori(doc,"result")]:
            raise ValueError("Calendario e tabellino hanno punteggi discordanti per " + ident)
        gara = dict(id=ident, data=giorno, stagione=stagione, competizione="a1", casa=squadre[0],
                    ospite=squadre[1], golCasa=reti[0], golOspite=reti[1], fonti=[fonte])
        if finale != reti:
            rigori = [a-b for a,b in zip(finale,reti)]
            note = normalizza(testo(doc))
            if (reti[0]!=reti[1] or min(rigori)<0 or rigori[0]==rigori[1] or
                    not re.search(r"\b(dtr|d t r|ai rigori|dopo i rigori|tiri di rigore|serie (?:dei )?rigori|sequenza (?:dei )?rigori)\b", note)):
                raise ValueError("Esito dei rigori da verificare per " + ident)
            gara.update(rigoriCasa=rigori[0], rigoriOspite=rigori[1])
        marcatori = []
        for j,colonna in enumerate(doc.xpath('.//*[@class="player_col"]')):
            giocatori = []
            for p in colonna.xpath('.//*[@class="player"]'):
                gol = valori(p,"goal")
                if gol and int(gol[0])>0:
                    giocatori.append(marcatore(squadre[j], valori(p,"name")[0], int(gol[0]), rose))
            if sum(p["gol"] for p in giocatori) == reti[j]:
                marcatori.extend(giocatori)
            elif giocatori:
                print("Elenco marcatori incompleto, conservato il risultato:", ident, squadre[j], file=sys.stderr)
        if marcatori:
            gara["marcatori"] = marcatori
        return gara

    with concurrent.futures.ThreadPoolExecutor(4) as rete:
        partite = {r[0]:r for gruppo in rete.map(giornata, turni) for r in gruppo}
        return [r for r in rete.map(tabellino, partite.values()) if r]


def esegui():
    arg = argparse.ArgumentParser(description=__doc__)
    modi = arg.add_mutually_exclusive_group()
    modi.add_argument("--check", action="store_true", help="elenca le aggiunte disponibili (predefinito)")
    modi.add_argument("--scrivi", action="store_true", help="aggiungi i nuovi referti all'archivio")
    arg.add_argument("--pagina", action="append", help="pagina FIN regular season o playoff, ripetibile")
    arg.add_argument("--archivio", type=Path, default=ARCHIVIO, help="archivio da controllare o aggiornare")
    arg.add_argument("--al", type=date.fromisoformat, default=date.today(), help="ultima data ammessa (AAAA-MM-GG)")
    op = arg.parse_args()
    originali = op.archivio.read_bytes()
    archivio = json.loads(originali)
    esistenti = {r["id"] for r in archivio}
    nuovi = []
    rose = identita_rose()
    for pagina in op.pagina or [INDIRIZZO]:
        aggiunte = fase(pagina,esistenti,rose,op.al.isoformat())
        nuovi.extend(aggiunte)
        esistenti.update(r["id"] for r in aggiunte)
    print(f"{len(nuovi)} nuovi referti FIN.")
    for g in nuovi:
        esito = f" ({g['rigoriCasa']}–{g['rigoriOspite']} ai rigori)" if "rigoriCasa" in g else ""
        print(f"{g['id']}  {g['data']}  {g['casa']} {g['golCasa']}–{g['golOspite']} {g['ospite']}{esito}")
    if op.scrivi and nuovi:
        # Scrivi solo dopo il completamento di tutte le richieste. Se il file
        # è stato modificato nel frattempo conserva il lavoro concorrente.
        lock = op.archivio.with_suffix(".lock")
        with lock.open("x"):
            try:
                if op.archivio.read_bytes() != originali:
                    raise RuntimeError("Archivio modificato durante la lettura, ripetere il comando.")
                temporaneo = None
                try:
                    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=op.archivio.parent, delete=False) as out:
                        temporaneo = Path(out.name)
                        righe = [json.dumps(g,ensure_ascii=False,separators=(",",":")) for g in sorted(archivio+nuovi,key=lambda r:r["id"])]
                        out.write("[\n  "+",\n  ".join(righe)+"\n]\n")
                    os.chmod(temporaneo, stat.S_IMODE(op.archivio.stat().st_mode))
                    os.replace(temporaneo,op.archivio)
                finally:
                    if temporaneo:
                        temporaneo.unlink(missing_ok=True)
            finally:
                lock.unlink()


if __name__ == "__main__":
    try:
        esegui()
    except Exception as errore:
        sys.exit(f"Aggiornamento interrotto. {errore}")
