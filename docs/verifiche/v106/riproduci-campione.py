"""Adatta solo il raccoglitore del progetto: semi espliciti e checkpoint.

Esempio, dopo aver costruito una build immutabile:
PLAYWRIGHT_BROWSERS_PATH=/tmp/pallanuoto-browsers python \
  docs/verifiche/v106/riproduci-campione.py --partite=8 --tempo=480 \
  --paralleli=3 --dist=/percorso/build --seme-da=4 \
  --checkpoint=/percorso/casi.json --salva=/percorso/sintesi.json

Non riutilizzare un checkpoint dopo aver modificato il contenuto della build.
Il raccoglitore normale e il gioco non vengono modificati. La copia temporanea
riusa simulazione, regole, statistiche e aggregazione di tests/bilancio.mjs.
"""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[3]
source = (root / 'tests/bilancio.mjs').read_text()
source = source.replace("from 'playwright'", 'from ' + json.dumps(str((root / 'node_modules/playwright').resolve() / 'index.mjs')))
source = source.replace("from 'vite'", 'from ' + json.dumps(str((root / 'node_modules/vite').resolve() / 'dist/node/index.js')))
source = source.replace("const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');", 'const ROOT = ' + json.dumps(str(root)) + ';')
source = source.replace('const errori = [], partite = [];', """
const checkpoint=arg('checkpoint',''),seedStart=+arg('seme-da',4);
const saved=checkpoint&&fs.existsSync(checkpoint)?JSON.parse(fs.readFileSync(checkpoint,'utf8')):null;
if(saved&&(saved.seedStart!==seedStart||saved.teams!==SQ||saved.duration!==DURATA||saved.dist!==arg('dist','')))throw Error('Checkpoint di un altro campione');
const errori=saved?.errors||[],partite=saved?.games||[];
function salvaCheckpoint(){if(!checkpoint)return;const value={seedStart,teams:SQ,duration:DURATA,dist:arg('dist',''),errors:errori,games:partite};fs.writeFileSync(checkpoint+'.tmp',JSON.stringify(value));fs.renameSync(checkpoint+'.tmp',checkpoint);}
""")
source = source.replace('await gioca(n);', 'if(!partite[n-1])await gioca(n);')
source = source.replace('}, n * 7919);', '}, (n + seedStart - 1) * 7919);')
source = source.replace('partite[n - 1] = r;', 'partite[n - 1] = r; salvaCheckpoint();')
source = source.replace("const salva = arg('salva', '');", "sintesi.seedStart=seedStart; sintesi.seeds=Array.from({length:N},(_,i)=>(i+seedStart)*7919);\nconst salva = arg('salva', '');")
with tempfile.TemporaryDirectory(prefix='campione-v106-') as directory:
    script = Path(directory) / 'bilancio.mjs'
    script.write_text(source)
    result = subprocess.run(['node', str(script), *sys.argv[1:]], cwd=root, env=os.environ.copy())
sys.exit(result.returncode)
