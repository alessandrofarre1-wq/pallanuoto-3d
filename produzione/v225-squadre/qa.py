"""Misure indipendenti sugli MP3 finali: segnale, mono, durata utile e picchi."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import subprocess
import sys
import numpy as np
from scipy.signal import resample_poly

repo = Path(sys.argv[1])
manifest = json.loads((repo/'src/telecronaca/dati/squadre-in-diretta.json').read_text())
def controlla(c):
    p = repo/'public'/c['url']
    raw = subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(p),'-f','f32le','-ac','1','-ar','24000','-'])
    x = np.frombuffer(raw, dtype='<f4')
    assert len(x)>6000 and np.isfinite(x).all(), c['id']
    quadro = x[:len(x)//240*240].reshape(-1,240)
    energia = np.sqrt((quadro*quadro).mean(axis=1))
    attive = np.flatnonzero(energia>max(float(energia.max())*.015,.003))
    assert len(attive)>20, c['id']
    peak_db = float(20*np.log10(max(.0000001,np.max(np.abs(resample_poly(x,4,1))))))
    assert peak_db<0 and not (abs(x)>=.999).any(), (c['id'],peak_db)
    return dict(id=c['id'],dbTP=round(peak_db,2),voce_ms=int(len(attive)*10),
        pausa_interna_ms=int(max(np.diff(attive)-1,default=0)*10))
with ThreadPoolExecutor(4) as pool:
    misure = list(pool.map(controlla, manifest['clips']))
res = {'numero':len(misure),'picco_massimo_dbtp':max(r['dbTP'] for r in misure),
       'pausa_interna_massima_ms':max(r['pausa_interna_ms'] for r in misure),
       'voce_minima_ms':min(r['voce_ms'] for r in misure),
       'pause_sopra_800ms':[r for r in misure if r['pausa_interna_ms']>800]}
print(json.dumps(res, ensure_ascii=False))
