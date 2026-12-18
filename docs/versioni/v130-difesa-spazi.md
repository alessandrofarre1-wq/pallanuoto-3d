# v1.30 — difesa sulla diagonale, raddoppio di uno solo, spazi da chi ha la palla

- **Richiesta** (Ale, 18/12): «i raddoppi non funzionano bene»; i difensori non devono inseguire in scia chi riceve in posizione 1 ma «tagliare rispetto alla diagonale immaginaria tra l'attaccante e la porta»; «soluzione definitiva alle ammucchiate», blocchi non insieme; «i 3 metri vanno bene». Numerata v1.30 perché la v1.29 è la PR delle finte di Codex (unita in questo ramo).
- **Marcatura**: su chi ha la palla e nuota il marcatore se ne accorge dopo 0,3 s, lo legge 0,4 s avanti e, se va verso la porta, va nel punto della diagonale dove arriva prima, mai dietro in scia (`MARCATURA`). Fermo o senza palla si marca come prima, così le entrate restano possibili.
- **Raddoppio** (F, B del controller): raddoppia uno solo, chi marca l'uomo meno pericoloso entro 6,5 m (mai chi marca il portatore o il centroboa), tra palla e porta a tenaglia; finisce quando la palla cambia mano (`RADDOPPIO`). Prima il compagno più vicino nuotava sulla palla per 3,5 s.
- **Spazi**: in parità chi non fa lo schema resta a 3 m da chi ha la palla (`SPAZI`), non quando ce l'ha il centroboa o un compagno pressato; niente taglio con blocco mentre il centro ruota.
- **Numeri**: misure in corso (8 partite con la sonda, 16 di taratura, v1.29 di main → v1.30).
- **Verifiche**: prova nuova `npm run difesa-spazi` (job numeri); in locale lint e 28 prove legate (difesa, attacco e parità, entrate, schemi, boa, cambi, comandi, sezione 3) tutte PASS; nella telecronaca i 30 s della prova cambiano con la difesa nuova (richiami del caso 1107 → 1353), voce accesa e spenta restano identiche. CI: in corso.
- **Non fatto**: limite di due difensori vicino alla palla (nei mucchi restano soprattutto i marcatori degli attaccanti vicini).
