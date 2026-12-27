import argparse, json, shutil, subprocess, sys
from collections import Counter
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('lavoro', type=Path)
args=p.parse_args()
out=Path('docs/verifiche/v225')
out.mkdir(parents=True,exist_ok=True)
packs=['gol-in-diretta','tiri-e-parate','falli-e-superiorita','punteggi-di-gara','esclusioni-con-nome','esiti-del-tiratore','portieri-in-diretta','squadre-in-diretta']
audio={}
for name in packs:
    entries=json.loads(Path('src/telecronaca/dati',name+'.json').read_text())
    for c in entries['clips']: audio[c['id']]=name
heard=set()
reports=[]
excerpt=None
for name in ['ita','pro']:
    registry=args.lavoro/(name+'.json')
    data=json.loads(registry.read_text())
    origin=data['audioFiles'][0]['startedAt']
    command=[sys.executable,'strumenti/confronto-telecronaca/riscontro-mix.py',str(registry),'--finestra','10']
    measured=[json.loads(line) for line in subprocess.check_output(command,text=True).splitlines() if line.strip()]
    verified=[]
    for r in measured:
        if not (r.get('completa') and r.get('correlazione',0)>=0.65 and r.get('voceStimataDbFS',-100)>-50):continue
        row=min((c for c in data['clips'] if c['clipId']==r['file']), key=lambda c: abs((c['startedAt']-origin)/1000-r['s']))
        e=row.get('sourceEvent') or {}
        if r['file'] in audio and e.get('type') and e['type']!='replay' and (e.get('context') or {}).get('phase')!='replay':
            heard.add(r['file'])
            verified.append(dict(id=r['file'],gruppo=audio[r['file']],testo=r['testo'],evento=e.get('type'),
                secondo=r['inizioNelMix'],correlazione=r['correlazione'],livelloDbFS=r['voceStimataDbFS']))
    summary=data['summary']
    reports.append(dict(incontro=name,secondiDiGioco=summary.get('gameSeconds'),punteggio=summary.get('score'),
        vociAvviate=len(data['clips']),vociComplete=summary['completed'],tagli=summary['cut'],nuoveNelMix=verified))
    if verified:
        for v in verified:
            start=max(0,v['secondo']-2)
            score=sum(1.5 if w['evento'] in ('goal','save','shot_wide','block','penalty_saved','equalizer','exclusion') else 1 for w in verified if start<=w['secondo']<=start+22)
            if excerpt is None or score>excerpt[0]:excerpt=(score,start,name)
if any(not r['nuoveNelMix'] for r in reports):
    raise RuntimeError('Verificare il caricamento: manca una nuova voce riconosciuta nel mix di almeno una partita')
if len(heard)<3 or not excerpt:
    raise RuntimeError('Il campione contiene meno di tre nuove voci distinte riconosciute')
_,start,name=excerpt
source=args.lavoro/(name+'-mix-1.webm')
filename='telecronaca-in-partita.mp3'
subprocess.run(['ffmpeg','-v','error','-y','-i',str(source),'-ss',str(start),'-t','24','-vn','-ar','44100','-ac','2','-b:a','112k',str(out/filename)],check=True)
shutil.copyfile(out/filename, Path('public/audio/telecronaca/diretta-in-partita.mp3'))
proof=dict(gare=reports,nuoveVociDistinteRiconosciute=len(heard),estratto=dict(incontro=name,inizioSecondi=start,file=filename),
    metodo='Mix WebAudio registrato in una partita CPU in Chromium. Il confronto usa i campioni decodificati di ciascun MP3 e misura la correlazione con voce, acqua e pubblico udibili insieme.')
(out/'mix-in-partita.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
games=[]
for name in ['ita','pro']:
    log=json.loads((args.lavoro/('gara-'+name+'.json')).read_text())
    per_lotto={pack:set() for pack in packs}
    for call in log['calls']:
        for ident in call['clip']:
            if ident in audio:per_lotto[audio[ident]].add(ident)
    games.append(dict(squadre=log['summary']['squadre'],risultato=log['summary']['punteggio'],chiamate=log['summary']['calls'],
        nomiPortieri=log['summary']['portieriNominati'],tabelloni=log['summary']['tabelloniLetti'],
        nuoveIncisioniDistintePerLotto={key:len(ids) for key,ids in per_lotto.items()}))
(out/'gare-intere.json').write_text(json.dumps(games,ensure_ascii=False,indent=2)+'\n')
inventory=json.loads((out/'inventario.json').read_text())
text=f"""# Telecronaca italiana in partita

La regia può riprodurre **{inventory['testiAutonomiFuoriReplay']:,} testi autonomi differenti** fuori dai replay. Sono inclusi i racconti su squadre e giocatori che il gioco può proporre durante una pausa dell’azione. Gli annunci di un solo nome, le code di frase e i file esclusivi dei replay hanno conteggi separati. [Inventario](inventario.json).

Sono state registrate due partite CPU in Chromium, Italia–Ungheria a cache fredda e Pro Recco–Brescia dopo il caricamento. Nel mix con acqua e pubblico il confronto con le onde sonore originali ha riconosciuto {len(heard)} nuovi file distinti riprodotti per intero. Per ogni riscontro in diretta trovi il secondo di inizio, l’evento e il livello della voce. [Riscontri nel mix](mix-in-partita.json) · [Ascolta un estratto reale]({filename}).

Il banco ha anche rigiocato tutti e quattro i tempi dei due incontri con le registrazioni in cache. Il prospetto conta per ciascun lotto gli interventi effettivamente avviati. [Cronaca delle due gare complete](gare-intere.json).\n\nI riferimenti italiani provengono dalle partite e dagli highlights forniti da Ale. Ogni registrazione aggiunta ha un file locale e una ricevuta di produzione. Le chiamate di squadra seguono le due rose, quelle con il nome del portiere distinguono la presa dalla respinta e le chiamate sul punteggio verificano chi ha segnato. I 65 originali rivisti sui fischi sono conservati in archivio insieme alle nuove letture attive. [Partite e riferimenti](../v222/fonti-telecronaca.md).
"""
(out/'README.md').write_text(text.replace(f"{inventory['testiAutonomiFuoriReplay']:,}",f"{inventory['testiAutonomiFuoriReplay']:,}".replace(',','.')))
print(json.dumps({r['incontro']:len(r['nuoveNelMix']) for r in reports}), 'file distinti verificati',len(heard))
