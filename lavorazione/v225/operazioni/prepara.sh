set -euo pipefail
stage=$(realpath "$1")
assets=$(realpath "$2")
srcdir="$stage/lavorazione/v225"
rsync -a "$srcdir/base/" ./
rsync -a "$assets/public/audio/telecronaca/" public/audio/telecronaca/
python3 "$srcdir/operazioni/nomi.py"
python3 "$srcdir/operazioni/squadre.py" .
python3 "$srcdir/operazioni/primi-nomi.py" .
python3 "$srcdir/operazioni/aggancia-punteggio-diretta.py" .
node "$srcdir/operazioni/materializza.mjs" . "$assets" "$stage"
install -m 644 "$assets/cataloghi/squadre-in-diretta.json" src/telecronaca/dati/squadre-in-diretta.json
node strumenti/compila-punteggi-di-gara.mjs "$assets/cataloghi/punteggi-di-gara.json" public src/telecronaca/dati/punteggi-di-gara.json
mkdir -p docs/verifiche/v225
node strumenti/conta-mp3-telecronaca.mjs --minimo=0 --rapporto=docs/verifiche/v225/inventario.json
