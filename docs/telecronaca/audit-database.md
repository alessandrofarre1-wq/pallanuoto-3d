# Audit testuale della telecronaca v0.15

Originale: `dati-sorgente/telecronaca/waterpolo7_telecronaca_v015.json`, SHA-256 `bdf4519542bde9bbb6a0d415e74db9323c7855a238e2d27728a66fcf3f7944f3`, 223458 byte. **Originale conservato integralmente.** Base del codice: main `3cb4bee` (v1.00).

Riproduzione senza rete, browser, audio o dipendenze nuove: `node strumenti/audit-telecronaca.mjs --out docs/telecronaca`. Il comando rigenera questi tre rapporti; hash inatteso o schema incompleto interrompono il lavoro. Nessuna modifica a src o mapping.

Aggiornamento v1.35. Il motore osserva ora il gol sotto il braccio e il rilascio fuori ritmo. Le due righe di questo audit descrivono il commit v1.00. [Fatti di gioco e copertura delle registrazioni](../regole/telecronaca.md#gesti-di-tiro-e-racconto-del-gol).

## Risultato e limiti

798 frasi, 174 eventi e 15 fonti. 0 problemi di placeholder; 73 frasi **allow**, 666 **guarded**, 59 **disabled**. 0 gruppi di duplicati esatti (0 frasi), 1 gruppi dopo normalizzazione (2 frasi) e 84 coppie candidate quasi semantiche.

Controlli deterministici su tutte le 798 frasi e lettura semantica assistita dell’intero testo; 163 ID hanno osservazioni specifiche esplicite. **Nessuna revisione umana indipendente e nessuna verifica audio.** Le 15 origini in sottotitoli non verificano voce, emozione, pause, pronuncia o durata; includono highlight ed estratti. 438 frasi non hanno source_index e 193 hanno solo timestamp indicativo. Nessuna fonte è trattata come istruzione eseguibile.

L’analisi linguistica non ha individuato frasi palesemente sgrammaticate; segnala 34 frasi per giudizi editoriali, metafore o lunghezza. Non è una certificazione di correttezza o naturalezza. I quasi duplicati sono candidati lessicali riproducibili, non equivalenze accertate.

## Criteri di selezione

- **allow**: frase neutra scelta esplicitamente, dopo evento canonico confermato e variabili risolte. Per parate e muri attendere esito finale senza gol. È eleggibile editorialmente per MVP; non è già collegata al gioco.
- **guarded**: usare solo quando tutti i requiredFacts sono verificati nella stessa sequenza; richiedono un adattatore e, talvolta, un raccoglitore di storia/statistiche. Un fatto sconosciuto equivale a guardia non soddisfatta.
- **disabled**: funzione/dato assente o trigger incompatibile. Non creare il fatto da un esito generico. Rivedere dopo nuova implementazione o nella copia curata.

I contratti per ID sono in `eligibilita-v015.json → perId`; `audit-database.json → perEntry` contiene testo, placeholder dichiarati/usati, qualità, fatti richiesti, riferimenti, duplicati e stime per ciascuna delle 798 frasi. Le guardie qui dichiarate non sono codice eseguito.

L’ontologia è chiusa: 427 nomi di fatto enumerati in `factOntology.names`; fatti assenti, sconosciuti o scaduti valgono **false**. Un flag lessicale non prova mai il relativo fatto storico o tattico. I `bindings` per ID associano ogni placeholder a un campo dello snapshot canonico: per esempio `save_466/save_700 → player: shooter`, mentre `save_656/save_738 → player: actor` (portiere). Per rigore assegnato actor è l’attaccante che subisce il fallo; per gol è il marcatore; substitution_062 usa esplicitamente incoming=nuovo entrato. Il ruolo per ID è esplicito nel JSON, non è dedotto dal solo nome player.

## Rischi principali

- feint_008 e feint_258 raccontano anche lo scarico: selezionarle solo dopo il passaggio completato; 258 richiede due finte e allargamento. pass_633 comprende ricezione e restituzione.
- double_exclusion_040/280/281 descrivono due esclusi nella stessa squadra; 110–112 uno per squadra. Conteggiare i giocatori di movimento effettivi, escludendo i portieri.
- post_027/crossbar_028 e altre negazioni di gol devono attendere esito finale: palo o respinta possono precedere rete. Per post_inside_goal serve contatto-rete della stessa azione.
- shot_cross richiede posizione di partenza e bersaglio opposto; gesti, blocchi, schiacciate, doppie deviazioni, sotto-braccio e visuale coperta richiedono prove specifiche. Non derivarli da un gol o da una parata.
- Temporanea è falsa sull’uscita definitiva al terzo personale; un’espulsione non prova da sola un uomo in più. Il terzo personale non è un rosso. Il richiamo per simulazione, invece, è implementato.
- Pareggio dei regolamentari non è necessariamente fine gara; i tornei hanno rigori finali. Ultimo possesso non deriva dalla sola scarsità di tempo. Dopo autobattuta non basta essere fuori 6 m per tirare direttamente.
- Challenge, rossi, carriere/ex, storia dei titoli/medaglie, finali andata-ritorno e correzioni arbitrali del tempo non hanno i fatti necessari attuali. Il replay attuale riguarda i gol, non il palo del possibile pareggio.
- Il contatore di superiorità del motore cresce sulle espulsioni: non è automaticamente il denominatore di opportunità complete o strisce senza gol. `player` può indicare il portiere in alcune parate e il tiratore in altre: ruolo da risolvere per frase.
- “Dischetto” in penalty_goal_136 e shootout_win_180 è una metafora calcistica da rivedere nella sola copia curata. power_play_failed_430 descrive una superiorità ancora attiva: disabilitata per mismatch di trigger.

## Durata stimata e crescita a 2.300 varianti

Lunghezza caratteri min/mediana/p90/max: 15/51/73/101. Stima durata mediana 4 s e p90 5.78 s a 4,5 nuclei vocalici/s, con valori sostitutivi fissi documentati nel JSON. Il conteggio di gruppi vocalici sottostima alcuni iati: non è sillabazione fonetica. Intervallo 4,5–6 nuclei/s, senza pause o emozioni; nomi reali e audio possono variare. Nessuna clip è stata generata o verificata.

Primo incremento suggerito: **circa 200 nuove frasi curate** per famiglie supportate (passaggi, rilascio del tiro, parate definitive, gol e sanzioni), con stessa guardia verificabile. Nessuna nuova variante è generata da questo audit. Poi 2.300 varianti curate sono fattibili come successivo progetto editoriale: misurare famiglie realmente frequenti, ripetizioni e spazio di silenzio nel gioco; destinare **30–50 varianti alle molto frequenti**, non a tutti i 174 nomi evento. Esempio aritmetico: 20 famiglie ×40 =800, 40×20 =800, 60×10 =600, 20×5 =100: totale 2.300 su 140 famiglie soltanto se supportate. Non è una promessa di 140 famiglie già attive. Ogni variante deve avere costruzione/ritmo/punto di osservazione utile, stesso contratto di verità, controllo duplicati e revisione umana con lettura ad alta voce. Non sono state generate varianti cosmetiche. Le fonti discontinue non misurano la frequenza della telecronaca live.

## Famiglie e disponibilità dei fatti

direct = fatto osservabile presso un punto esistente; derived = va derivato e conservato in uno snapshot/raccoglitore; unsupported = fatto necessario non esposto o funzione assente. Non sono 174 integrazioni già implementate.

| Evento | Frasi | Allow | Guarded | Disabled | Fatti |
| --- | ---: | ---: | ---: | ---: | --- |
| perimeter_rotation | 26 | 0 | 26 | 0 | derived |
| pass | 25 | 11 | 14 | 0 | derived |
| save | 23 | 8 | 15 | 0 | direct |
| goal | 21 | 8 | 13 | 0 | direct |
| power_play_failed | 18 | 0 | 17 | 1 | derived |
| power_play | 17 | 0 | 17 | 0 | derived |
| center_denied | 16 | 0 | 16 | 0 | derived |
| comeback | 16 | 0 | 16 | 0 | derived |
| shot | 16 | 5 | 11 | 0 | derived |
| lead_management | 15 | 0 | 15 | 0 | derived |
| center_entry | 14 | 0 | 14 | 0 | derived |
| equalizer | 14 | 0 | 14 | 0 | derived |
| last_possession | 14 | 0 | 14 | 0 | derived |
| counterattack | 13 | 0 | 13 | 0 | derived |
| exclusion | 13 | 1 | 12 | 0 | direct |
| penalty_goal | 10 | 5 | 5 | 0 | derived |
| pressing | 10 | 0 | 10 | 0 | derived |
| shot_blocked | 10 | 0 | 10 | 0 | direct |
| penalty_awarded | 9 | 6 | 3 | 0 | direct |
| steal | 9 | 0 | 9 | 0 | direct |
| defensive_rotation | 8 | 0 | 8 | 0 | derived |
| feint | 7 | 0 | 7 | 0 | derived |
| goal_skip | 7 | 0 | 7 | 0 | derived |
| match_end_draw | 7 | 0 | 7 | 0 | derived |
| tournament_win | 7 | 0 | 7 | 0 | derived |
| cross_pass | 6 | 0 | 6 | 0 | derived |
| double_exclusion | 6 | 0 | 6 | 0 | derived |
| goal_tap_in | 6 | 0 | 6 | 0 | derived |
| match_end | 6 | 3 | 3 | 0 | direct |
| power_play_post_movement | 6 | 0 | 6 | 0 | derived |
| shot_timing_disruption | 6 | 0 | 0 | 6 | unsupported |
| turnover | 6 | 0 | 6 | 0 | direct |
| zone_defense | 6 | 0 | 6 | 0 | derived |
| close_finish | 5 | 0 | 5 | 0 | derived |
| defense_switch_zone_m | 5 | 0 | 5 | 0 | derived |
| double_center | 5 | 0 | 5 | 0 | derived |
| double_marking | 5 | 0 | 5 | 0 | derived |
| goal_beduina | 5 | 0 | 5 | 0 | derived |
| pass_error | 5 | 0 | 5 | 0 | derived |
| post | 5 | 0 | 5 | 0 | direct |
| power_play_drive_position_one | 5 | 0 | 5 | 0 | derived |
| power_play_efficiency | 5 | 0 | 5 | 0 | derived |
| power_play_reset | 5 | 0 | 5 | 0 | derived |
| shootout_goal | 5 | 4 | 1 | 0 | direct |
| shootout_start | 5 | 2 | 3 | 0 | direct |
| shot_beduina | 5 | 0 | 5 | 0 | derived |
| sprint_won | 5 | 0 | 5 | 0 | derived |
| third_personal_foul | 5 | 0 | 5 | 0 | derived |
| defense_switch_pressing | 4 | 0 | 4 | 0 | derived |
| dual_left_handers | 4 | 0 | 4 | 0 | derived |
| final_defeat_respect | 4 | 0 | 4 | 0 | derived |
| final_prematch | 4 | 0 | 4 | 0 | derived |
| first_leg_goal_margin | 4 | 0 | 0 | 4 | unsupported |
| goal_close_range | 4 | 0 | 4 | 0 | derived |
| goal_milestone_four | 4 | 0 | 4 | 0 | derived |
| goal_under_arm | 4 | 0 | 0 | 4 | unsupported |
| goalkeeper_outlet | 4 | 0 | 4 | 0 | derived |
| lead_extended | 4 | 0 | 4 | 0 | derived |
| multiple_feints | 4 | 0 | 4 | 0 | derived |
| pass_up_shot | 4 | 0 | 4 | 0 | derived |
| period_end | 4 | 3 | 1 | 0 | direct |
| power_play_formation_3_3 | 4 | 0 | 4 | 0 | derived |
| power_play_goal | 4 | 0 | 4 | 0 | derived |
| roster_depleted | 4 | 0 | 4 | 0 | derived |
| second_personal_foul | 4 | 0 | 4 | 0 | derived |
| shootout_match_point | 4 | 0 | 4 | 0 | derived |
| shootout_save | 4 | 0 | 4 | 0 | derived |
| shootout_survival | 4 | 0 | 4 | 0 | derived |
| shootout_turn | 4 | 3 | 1 | 0 | direct |
| shootout_win | 4 | 2 | 2 | 0 | direct |
| shot_clock_low | 4 | 0 | 4 | 0 | derived |
| shot_under_pressure | 4 | 0 | 4 | 0 | derived |
| shot_wide | 4 | 0 | 4 | 0 | derived |
| timeout | 4 | 3 | 1 | 0 | direct |
| waiting_for_setup | 4 | 0 | 4 | 0 | derived |
| aggregate_score_context | 3 | 0 | 0 | 3 | unsupported |
| center_pass_late | 3 | 0 | 3 | 0 | derived |
| center_physical_duel | 3 | 0 | 3 | 0 | derived |
| center_position | 3 | 0 | 3 | 0 | derived |
| center_pushed_out | 3 | 0 | 3 | 0 | derived |
| counterattack_two_vs_two | 3 | 0 | 3 | 0 | derived |
| crossbar | 3 | 0 | 3 | 0 | direct |
| crowd_celebration | 3 | 0 | 3 | 0 | derived |
| deficit_reduced | 3 | 0 | 3 | 0 | derived |
| double_power_play | 3 | 0 | 3 | 0 | derived |
| equalizer_chance | 3 | 0 | 3 | 0 | derived |
| five_vs_five | 3 | 0 | 3 | 0 | derived |
| five_vs_four | 3 | 0 | 3 | 0 | derived |
| goal_rebound | 3 | 0 | 3 | 0 | derived |
| goal_screened_release | 3 | 0 | 0 | 3 | unsupported |
| goal_sharp_angle | 3 | 0 | 3 | 0 | derived |
| goalkeeper_exceptional_performance | 3 | 0 | 3 | 0 | derived |
| lead_change | 3 | 0 | 3 | 0 | derived |
| low_shooting_efficiency | 3 | 0 | 3 | 0 | derived |
| off_ball_leg_drive | 3 | 0 | 3 | 0 | derived |
| offensive_foul | 3 | 3 | 0 | 0 | direct |
| offensive_struggles | 3 | 0 | 3 | 0 | derived |
| perfect_shooting | 3 | 0 | 3 | 0 | derived |
| post_inside_goal | 3 | 0 | 3 | 0 | derived |
| replay_missed_equalizer_post | 3 | 0 | 0 | 3 | unsupported |
| save_onto_post | 3 | 0 | 3 | 0 | derived |
| save_two_hands | 3 | 0 | 0 | 3 | unsupported |
| scoring_run | 3 | 0 | 3 | 0 | derived |
| shot_after_ordinary_foul | 3 | 0 | 3 | 0 | derived |
| shot_lob | 3 | 0 | 3 | 0 | derived |
| shot_skip | 3 | 0 | 3 | 0 | derived |
| substitution | 3 | 1 | 2 | 0 | direct |
| team_salutes_fans | 3 | 0 | 0 | 3 | unsupported |
| timeout_stop_run | 3 | 0 | 3 | 0 | derived |
| title_after_drought | 3 | 0 | 0 | 3 | unsupported |
| winning_chance | 3 | 0 | 3 | 0 | derived |
| ball_control_recovered | 2 | 0 | 2 | 0 | derived |
| bronze_medal_win | 2 | 0 | 2 | 0 | derived |
| center_turn_penalty | 2 | 0 | 2 | 0 | derived |
| challenge_clock_restore | 2 | 0 | 0 | 2 | unsupported |
| challenge_goal_overturned_penalty | 2 | 0 | 0 | 2 | unsupported |
| challenge_requested | 2 | 0 | 0 | 2 | unsupported |
| challenge_review | 2 | 0 | 0 | 2 | unsupported |
| contested_ball | 2 | 0 | 0 | 2 | unsupported |
| counterattack_one_vs_zero | 2 | 0 | 2 | 0 | derived |
| counterattack_penalty | 2 | 0 | 2 | 0 | derived |
| counterattack_trailer | 2 | 0 | 2 | 0 | derived |
| counterattack_two_vs_one | 2 | 0 | 2 | 0 | derived |
| diagonal_drive_denied | 2 | 0 | 2 | 0 | derived |
| double_red_card | 2 | 0 | 0 | 2 | unsupported |
| dribble_under_pressure | 2 | 0 | 2 | 0 | derived |
| first_goal_delayed | 2 | 0 | 2 | 0 | derived |
| first_power_play_converted | 2 | 0 | 2 | 0 | derived |
| former_team_goal | 2 | 0 | 0 | 2 | unsupported |
| fourth_place_finish | 2 | 0 | 2 | 0 | derived |
| goal_back_to_goal | 2 | 0 | 2 | 0 | derived |
| goal_cross_cage | 2 | 0 | 2 | 0 | derived |
| goal_deflected | 2 | 0 | 2 | 0 | derived |
| goal_milestone_five | 2 | 0 | 2 | 0 | derived |
| goal_milestone_three | 2 | 0 | 2 | 0 | derived |
| goal_through_block | 2 | 0 | 2 | 0 | derived |
| goal_through_multiple_defenders | 2 | 0 | 2 | 0 | derived |
| goalkeeper_hold_final | 2 | 0 | 2 | 0 | derived |
| goalkeeper_stays_high | 2 | 0 | 0 | 2 | unsupported |
| halftime | 2 | 0 | 2 | 0 | derived |
| historical_medal | 2 | 0 | 0 | 2 | unsupported |
| late_equalizer | 2 | 0 | 2 | 0 | derived |
| maximum_lead | 2 | 0 | 2 | 0 | derived |
| multiple_players_foul_risk | 2 | 0 | 2 | 0 | derived |
| penalty_perfect_record | 2 | 0 | 2 | 0 | derived |
| period_first_goal_late | 2 | 0 | 2 | 0 | derived |
| power_play_failure_streak | 2 | 0 | 2 | 0 | derived |
| power_play_rotation_4_2_to_3_3 | 2 | 0 | 2 | 0 | derived |
| red_card_player | 2 | 0 | 0 | 2 | unsupported |
| referee_clock_correction | 2 | 0 | 0 | 2 | unsupported |
| save_positional | 2 | 0 | 0 | 2 | unsupported |
| save_sequence | 2 | 0 | 2 | 0 | derived |
| save_streak | 2 | 0 | 2 | 0 | derived |
| semifinal_defeat | 2 | 0 | 2 | 0 | derived |
| shot_cross | 2 | 0 | 2 | 0 | derived |
| shot_double_deflection | 2 | 0 | 2 | 0 | derived |
| simulation_warning | 2 | 2 | 0 | 0 | direct |
| sprint_tied | 2 | 0 | 0 | 2 | unsupported |
| standings_top_win | 2 | 0 | 2 | 0 | derived |
| substitution_temporary_attacking_shortage | 2 | 0 | 2 | 0 | derived |
| tap_in_missed_reception | 2 | 0 | 2 | 0 | derived |
| tournament_advancement | 2 | 0 | 2 | 0 | derived |
| exclusion_off_ball | 1 | 0 | 1 | 0 | derived |
| first_even_strength_goal_conceded | 1 | 0 | 1 | 0 | derived |
| goal_assisted | 1 | 0 | 1 | 0 | derived |
| goal_long_range | 1 | 0 | 1 | 0 | derived |
| goal_top_corner | 1 | 0 | 1 | 0 | derived |
| match_start | 1 | 0 | 1 | 0 | derived |
| penalty_saved | 1 | 0 | 1 | 0 | derived |
| period_start | 1 | 1 | 0 | 0 | direct |
| replay | 1 | 1 | 0 | 0 | direct |
| shot_clock_expired | 1 | 1 | 0 | 0 | direct |
| shot_first_time | 1 | 0 | 1 | 0 | derived |
| substitution_after_possession | 1 | 0 | 1 | 0 | derived |

## Indice per tutte le 798 frasi

Il JSON è il dettaglio normativo di questo audit (placeholder, requiredFacts, riferimenti e duplicati); la tabella consente di controllare la copertura di ogni ID. Sillabe e secondi usano i valori sostitutivi fissi.

| ID | Selezione | Caratteri | Nuclei stimati | Secondi stimati | Osservazioni specifiche |
| --- | --- | ---: | ---: | ---: | --- |
| match_start_001 | guarded | 62 | 22 | 3.67–4.89 | La frase comprende la conquista del primo possesso. |
| sprint_won_002 | guarded | 62 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| pass_003 | allow | 26 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| pass_004 | guarded | 30 | 11 | 1.83–2.44 | Torna/restituisce richiede un precedente possesso del destinatario. |
| perimeter_rotation_005 | guarded | 50 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_006 | guarded | 72 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| cross_pass_007 | guarded | 47 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| feint_008 | guarded | 49 | 18 | 3–4 | La frase annuncia anche lo scarico: attivare soltanto dopo il passaggio completato, mai alla sola finta. |
| center_entry_009 | guarded | 44 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| center_position_010 | guarded | 62 | 22 | 3.67–4.89 | valutazione_editoriale_non_provata_dal_solo_evento |
| center_denied_011 | guarded | 70 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| pressing_012 | guarded | 70 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| zone_defense_013 | guarded | 45 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| steal_014 | guarded | 54 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| steal_015 | guarded | 44 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| turnover_016 | guarded | 44 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| offensive_foul_017 | allow | 41 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_018 | guarded | 47 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_019 | guarded | 48 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_020 | guarded | 31 | 12 | 2–2.67 | La frase afferma una sollevata, non il solo rilascio. |
| shot_first_time_021 | guarded | 58 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| shot_cross_022 | guarded | 32 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| shot_under_pressure_023 | guarded | 51 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_blocked_024 | guarded | 36 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| save_025 | guarded | 56 | 16 | 2.67–3.56 | Chiude lo specchio/spazio è un dettaglio di posizione. |
| save_026 | guarded | 30 | 10 | 1.67–2.22 | Respinta e presa sono esiti distinti. |
| post_027 | guarded | 31 | 10 | 1.67–2.22 | Non dire fuori/porta salvata prima di escludere palo-rete o traversa-rete. |
| crossbar_028 | guarded | 33 | 11 | 1.83–2.44 | Non dire fuori/porta salvata prima di escludere palo-rete o traversa-rete. |
| shot_wide_029 | guarded | 44 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| goal_030 | allow | 36 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| goal_031 | guarded | 51 | 18 | 3–4 | Il testo attribuisce il gol a un varco trovato. |
| goal_032 | guarded | 44 | 15 | 2.5–3.33 | Cambia ancora presuppone che ci sia già stata almeno una rete. |
| goal_tap_in_033 | guarded | 47 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| goal_tap_in_034 | guarded | 52 | 19 | 3.17–4.22 | Non ogni tap-in nasce dal movimento sul secondo palo.; valutazione_editoriale_non_provata_dal_solo_evento |
| goal_assisted_035 | guarded | 79 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| exclusion_036 | guarded | 35 | 13 | 2.17–2.89 | Temporanea è falsa sul terzo fallo personale. |
| exclusion_off_ball_037 | guarded | 49 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_038 | guarded | 39 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_039 | guarded | 49 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| double_exclusion_040 | guarded | 63 | 23 | 3.83–5.11 | Due espulsioni della stessa squadra, non una per parte. |
| power_play_goal_041 | guarded | 86 | 32 | 5.33–7.11 | Un gol in superiorità non prova buona circolazione. |
| power_play_failed_042 | guarded | 46 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_awarded_043 | allow | 40 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_goal_044 | allow | 38 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_saved_045 | guarded | 35 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| shot_clock_low_046 | guarded | 46 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| shot_clock_expired_047 | allow | 44 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| period_end_048 | allow | 40 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| period_start_049 | allow | 54 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| halftime_050 | guarded | 87 | 31 | 5.17–6.89 | Forma futura: collocare nel momento corretto. |
| lead_extended_051 | guarded | 65 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| comeback_052 | guarded | 45 | 16 | 2.67–3.56 | Accorcia ancora richiede più riduzioni. |
| comeback_053 | guarded | 66 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_054 | guarded | 50 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_chance_055 | guarded | 47 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| lead_change_056 | guarded | 21 | 8 | 1.33–1.78 | Contratto evento e presupposti contestuali nel JSON. |
| scoring_run_057 | guarded | 57 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| close_finish_058 | guarded | 44 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| close_finish_059 | guarded | 64 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| match_end_060 | allow | 51 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| match_end_draw_061 | guarded | 51 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| substitution_062 | allow | 34 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| timeout_063 | allow | 28 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| replay_064 | allow | 40 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| shot_beduina_065 | guarded | 23 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| shot_beduina_066 | guarded | 44 | 15 | 2.5–3.33 | Si gira non è una conseguenza automatica del nome beduina. |
| shot_beduina_067 | guarded | 66 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| goal_beduina_068 | guarded | 31 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| goal_beduina_069 | guarded | 58 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| goal_beduina_070 | guarded | 64 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_two_vs_two_071 | guarded | 41 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_two_vs_two_072 | guarded | 43 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_two_vs_two_073 | guarded | 57 | 19 | 3.17–4.22 | valutazione_editoriale_non_provata_dal_solo_evento |
| double_marking_074 | guarded | 33 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| double_marking_075 | guarded | 34 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| double_marking_076 | guarded | 55 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| defensive_rotation_077 | guarded | 33 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| defensive_rotation_078 | guarded | 25 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| defensive_rotation_079 | guarded | 72 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| save_two_hands_080 | disabled | 37 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| save_two_hands_081 | disabled | 33 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| save_two_hands_082 | disabled | 60 | 21 | 3.5–4.67 | valutazione_editoriale_non_provata_dal_solo_evento |
| shot_lob_083 | guarded | 31 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| shot_lob_084 | guarded | 29 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| shot_lob_085 | guarded | 64 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| shot_skip_086 | guarded | 35 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_skip_087 | guarded | 47 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| shot_skip_088 | guarded | 76 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| goal_skip_089 | guarded | 38 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| goal_skip_090 | guarded | 55 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| goal_skip_091 | guarded | 59 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| post_inside_goal_092 | guarded | 19 | 7 | 1.17–1.56 | Contratto evento e presupposti contestuali nel JSON. |
| post_inside_goal_093 | guarded | 29 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| post_inside_goal_094 | guarded | 62 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| double_center_095 | guarded | 42 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| double_center_096 | guarded | 39 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| double_center_097 | guarded | 78 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| center_pushed_out_098 | guarded | 43 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| center_pushed_out_099 | guarded | 55 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| center_pushed_out_100 | guarded | 59 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| shot_blocked_101 | guarded | 43 | 15 | 2.5–3.33 | Il testo nomina mano/braccio: non basta un generico muro. |
| shot_blocked_102 | guarded | 27 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_blocked_103 | guarded | 52 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| timeout_104 | allow | 23 | 8 | 1.33–1.78 | Contratto evento e presupposti contestuali nel JSON. |
| timeout_105 | allow | 52 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| timeout_106 | guarded | 56 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| timeout_stop_run_107 | guarded | 48 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| timeout_stop_run_108 | guarded | 49 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| timeout_stop_run_109 | guarded | 50 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| double_exclusion_110 | guarded | 32 | 11 | 1.83–2.44 | Una espulsione per squadra; non attivare per due uomini in più. |
| double_exclusion_111 | guarded | 51 | 17 | 2.83–3.78 | Una espulsione per squadra; non attivare per due uomini in più. |
| double_exclusion_112 | guarded | 61 | 23 | 3.83–5.11 | Una espulsione per squadra; non attivare per due uomini in più. |
| five_vs_five_113 | guarded | 30 | 9 | 1.5–2 | Cinque contro cinque sono i giocatori di movimento effettivi. |
| five_vs_five_114 | guarded | 40 | 14 | 2.33–3.11 | Cinque contro cinque sono i giocatori di movimento effettivi. |
| five_vs_five_115 | guarded | 54 | 19 | 3.17–4.22 | Cinque contro cinque sono i giocatori di movimento effettivi. |
| lead_management_116 | guarded | 35 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_117 | guarded | 52 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_118 | guarded | 57 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| comeback_119 | guarded | 29 | 11 | 1.83–2.44 | Accorcia ancora richiede più riduzioni. |
| comeback_120 | guarded | 39 | 15 | 2.5–3.33 | A ridosso richiede margine ridotto. |
| comeback_121 | guarded | 57 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| tournament_win_122 | guarded | 27 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| tournament_win_123 | guarded | 31 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| tournament_win_124 | guarded | 60 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_post_movement_125 | guarded | 33 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_post_movement_126 | guarded | 42 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_post_movement_127 | guarded | 64 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_128 | guarded | 33 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_129 | guarded | 50 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_130 | guarded | 57 | 20 | 3.33–4.44 | Nessuna rete non prova la qualità delle occasioni create. |
| penalty_awarded_131 | allow | 32 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_awarded_132 | allow | 26 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_awarded_133 | guarded | 55 | 21 | 3.5–4.67 | Una violazione che assegna rigore non è sempre un contatto. |
| penalty_goal_134 | allow | 36 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_goal_135 | allow | 18 | 7 | 1.17–1.56 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_goal_136 | guarded | 55 | 18 | 3–4 | Dischetto è gergo calcistico discutibile in piscina; rivedere nella sola copia curata.; metafora_calcistica_dischetto |
| pass_137 | allow | 25 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| pass_138 | allow | 18 | 7 | 1.17–1.56 | Contratto evento e presupposti contestuali nel JSON. |
| turnover_139 | guarded | 40 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| turnover_140 | guarded | 24 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| turnover_141 | guarded | 63 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| exclusion_142 | guarded | 48 | 18 | 3–4 | Temporanea è falsa sul terzo fallo personale. |
| exclusion_143 | guarded | 33 | 12 | 2–2.67 | L’espulsione non prova automaticamente un uomo in più se ci sono altre uscite. |
| shot_under_pressure_144 | guarded | 34 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| shot_under_pressure_145 | guarded | 48 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| shot_under_pressure_146 | guarded | 66 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_147 | guarded | 39 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_148 | guarded | 35 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| sprint_won_149 | guarded | 43 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| sprint_won_150 | guarded | 40 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_start_151 | allow | 56 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_start_152 | allow | 37 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_start_153 | guarded | 54 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_start_154 | guarded | 53 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_start_155 | guarded | 49 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_turn_156 | allow | 17 | 7 | 1.17–1.56 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_turn_157 | allow | 40 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_turn_158 | allow | 43 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_turn_159 | guarded | 68 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_goal_160 | allow | 21 | 7 | 1.17–1.56 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_goal_161 | allow | 31 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_goal_162 | allow | 16 | 6 | 1–1.33 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_goal_163 | allow | 28 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_goal_164 | guarded | 55 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_save_165 | guarded | 22 | 7 | 1.17–1.56 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_save_166 | guarded | 40 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_save_167 | guarded | 32 | 11 | 1.83–2.44 | Respinta e presa sono esiti distinti. |
| shootout_save_168 | guarded | 57 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_match_point_169 | guarded | 28 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_match_point_170 | guarded | 41 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_match_point_171 | guarded | 36 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_match_point_172 | guarded | 64 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_survival_173 | guarded | 32 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_survival_174 | guarded | 23 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_survival_175 | guarded | 20 | 8 | 1.33–1.78 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_survival_176 | guarded | 43 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_win_177 | allow | 33 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_win_178 | allow | 46 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| shootout_win_179 | guarded | 40 | 14 | 2.33–3.11 | valutazione_editoriale_non_provata_dal_solo_evento |
| shootout_win_180 | guarded | 73 | 26 | 4.33–5.78 | Dischetto è gergo calcistico discutibile in piscina; rivedere nella sola copia curata.; metafora_calcistica_dischetto |
| defense_switch_zone_m_181 | guarded | 25 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| defense_switch_zone_m_182 | guarded | 30 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| defense_switch_zone_m_183 | guarded | 70 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| defense_switch_zone_m_184 | guarded | 51 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| defense_switch_pressing_185 | guarded | 24 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| defense_switch_pressing_186 | guarded | 42 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| defense_switch_pressing_187 | guarded | 74 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| center_pass_late_188 | guarded | 34 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| center_pass_late_189 | guarded | 42 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| center_pass_late_190 | guarded | 83 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| last_possession_191 | guarded | 27 | 10 | 1.67–2.22 | Ultimo è una certezza forte: validare lo scenario, non soltanto una soglia di secondi. |
| last_possession_192 | guarded | 51 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| last_possession_193 | guarded | 33 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| last_possession_194 | guarded | 63 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| comeback_195 | guarded | 56 | 20 | 3.33–4.44 | Una partita compromessa/lunga rincorsa richiede storia significativa.; valutazione_editoriale_non_provata_dal_solo_evento |
| comeback_196 | guarded | 33 | 11 | 1.83–2.44 | Svantaggio cancellato/recuperato non vale per una semplice rete che accorcia. |
| comeback_197 | guarded | 61 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_198 | guarded | 33 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_199 | guarded | 36 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_200 | guarded | 57 | 21 | 3.5–4.67 | Nessuna rete non prova la qualità delle occasioni create. |
| goal_rebound_201 | guarded | 30 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| goal_rebound_202 | guarded | 31 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| goal_rebound_203 | guarded | 67 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_204 | guarded | 33 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_205 | guarded | 27 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_206 | guarded | 67 | 24 | 4–5.33 | Non è una frase valida per ogni pareggio del primo quarto. |
| close_finish_207 | guarded | 46 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| close_finish_208 | guarded | 20 | 8 | 1.33–1.78 | Contratto evento e presupposti contestuali nel JSON. |
| close_finish_209 | guarded | 58 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| goal_210 | guarded | 34 | 13 | 2.17–2.89 | Distanza non deducibile dall’esito tiro/gol. |
| goal_deflected_211 | guarded | 51 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| goal_deflected_212 | guarded | 60 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| save_streak_213 | guarded | 61 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| save_streak_214 | guarded | 53 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_goal_215 | guarded | 61 | 22 | 3.67–4.89 | Occorre lo scarico effettivo sul lato libero. |
| power_play_failed_216 | guarded | 60 | 22 | 3.67–4.89 | Il plurale richiede più opportunità concluse. |
| counterattack_one_vs_zero_217 | guarded | 36 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_one_vs_zero_218 | guarded | 49 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| goal_close_range_219 | guarded | 36 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| goal_close_range_220 | guarded | 66 | 25 | 4.17–5.56 | La frase attribuisce merito a un passaggio.; valutazione_editoriale_non_provata_dal_solo_evento |
| challenge_requested_221 | disabled | 46 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| challenge_requested_222 | disabled | 50 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| challenge_review_223 | disabled | 44 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| challenge_review_224 | disabled | 58 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| challenge_goal_overturned_penalty_225 | disabled | 55 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| challenge_goal_overturned_penalty_226 | disabled | 78 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| challenge_clock_restore_227 | disabled | 57 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| challenge_clock_restore_228 | disabled | 53 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_awarded_229 | allow | 44 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| center_turn_penalty_230 | guarded | 79 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| center_turn_penalty_231 | guarded | 42 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_goal_232 | guarded | 45 | 17 | 2.83–3.78 | L’angolo libero va osservato. |
| penalty_goal_233 | guarded | 38 | 13 | 2.17–2.89 | Sotto la traversa non deriva dal solo rigore segnato. |
| goal_under_arm_234 | disabled | 47 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| goal_under_arm_235 | disabled | 58 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| goal_236 | guarded | 42 | 14 | 2.33–3.11 | Incrocio non provato da un gol generico. |
| lead_extended_237 | guarded | 50 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| defensive_rotation_238 | guarded | 82 | 29 | 4.83–6.44 | Non attivare su una rotazione riuscita. |
| goal_tap_in_239 | guarded | 60 | 22 | 3.67–4.89 | Il pallone resta lì richiede una palla libera precedente. |
| goal_tap_in_240 | guarded | 51 | 18 | 3–4 | Pochi centimetri richiede distanza realmente minima. |
| equalizer_241 | guarded | 49 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| third_personal_foul_242 | guarded | 60 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| third_personal_foul_243 | guarded | 50 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_efficiency_244 | guarded | 76 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_efficiency_245 | guarded | 66 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| goal_sharp_angle_246 | guarded | 52 | 20 | 3.33–4.44 | valutazione_editoriale_non_provata_dal_solo_evento |
| goal_sharp_angle_247 | guarded | 79 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_248 | guarded | 59 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_249 | guarded | 59 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| last_possession_250 | guarded | 40 | 14 | 2.33–3.11 | Amministrare senza affrettare è coerente solo con punteggio e tempo utili. |
| goal_milestone_four_251 | guarded | 35 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| goal_milestone_four_252 | guarded | 54 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| tournament_advancement_253 | guarded | 44 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| tournament_advancement_254 | guarded | 51 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| shot_clock_low_255 | guarded | 53 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| substitution_256 | guarded | 31 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| center_position_257 | guarded | 70 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| feint_258 | guarded | 65 | 23 | 3.83–5.11 | La frase annuncia anche lo scarico: attivare soltanto dopo il passaggio completato, mai alla sola finta.; Sono affermate due finte e successivo allargamento. |
| multiple_feints_259 | guarded | 56 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| multiple_feints_260 | guarded | 74 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| diagonal_drive_denied_261 | guarded | 63 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| diagonal_drive_denied_262 | guarded | 53 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| ball_control_recovered_263 | guarded | 73 | 27 | 4.5–6 | valutazione_editoriale_non_provata_dal_solo_evento |
| ball_control_recovered_264 | guarded | 57 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| goal_tap_in_265 | guarded | 57 | 21 | 3.5–4.67 | La sequenza traversa-ribattuta-gol va verificata integralmente. |
| goal_tap_in_266 | guarded | 51 | 18 | 3–4 | Non basta un gol ravvicinato generico. |
| shot_cross_267 | guarded | 62 | 23 | 3.83–5.11 | Oltre all’incrocio viene affermata una conclusione improvvisa. |
| goal_under_arm_268 | disabled | 46 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| goal_under_arm_269 | disabled | 53 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| goal_milestone_three_270 | guarded | 34 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| goal_milestone_three_271 | guarded | 55 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_trailer_272 | guarded | 67 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_trailer_273 | guarded | 77 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| goal_through_multiple_defenders_274 | guarded | 53 | 19 | 3.17–4.22 | Fra tre avversari richiede conteggio esatto. |
| goal_through_multiple_defenders_275 | guarded | 75 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| goal_through_block_276 | guarded | 55 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| goal_through_block_277 | guarded | 74 | 28 | 4.67–6.22 | La potenza come causa del gol non è provata dal punteggio. |
| power_play_formation_3_3_278 | guarded | 83 | 29 | 4.83–6.44 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_formation_3_3_279 | guarded | 84 | 30 | 5–6.67 | Contratto evento e presupposti contestuali nel JSON. |
| double_exclusion_280 | guarded | 62 | 22 | 3.67–4.89 | Due espulsioni della stessa squadra, non una per parte. |
| double_exclusion_281 | guarded | 72 | 26 | 4.33–5.78 | Due espulsioni della stessa squadra, non una per parte. |
| double_power_play_282 | guarded | 40 | 13 | 2.17–2.89 | Sei contro quattro esclude i portieri e richiede entrambi i conteggi esatti. |
| double_power_play_283 | guarded | 88 | 29 | 4.83–6.44 | Contratto evento e presupposti contestuali nel JSON. |
| goal_screened_release_284 | disabled | 68 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| goal_screened_release_285 | disabled | 89 | 31 | 5.17–6.89 | Contratto evento e presupposti contestuali nel JSON. |
| goal_screened_release_286 | disabled | 67 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| save_sequence_287 | guarded | 66 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| save_sequence_288 | guarded | 64 | 26 | 4.33–5.78 | valutazione_editoriale_non_provata_dal_solo_evento |
| post_289 | guarded | 47 | 16 | 2.67–3.56 | Montante interno e ritorno in campo vanno osservati. |
| penalty_awarded_290 | guarded | 54 | 18 | 3–4 | La frase attribuisce il rigore al lavoro del centroboa. |
| lead_extended_291 | guarded | 42 | 15 | 2.5–3.33 | Nuovamente/ancora richiede un precedente allungo. |
| match_end_292 | guarded | 76 | 25 | 4.17–5.56 | La vittoria deve avvenire con lo scarto massimo raggiunto. |
| first_even_strength_goal_conceded_293 | guarded | 57 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_294 | guarded | 52 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| goal_close_range_295 | guarded | 50 | 19 | 3.17–4.22 | La frase descrive il gesto prima della rete. |
| sprint_tied_296 | disabled | 65 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| sprint_tied_297 | disabled | 70 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| contested_ball_298 | disabled | 58 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| contested_ball_299 | disabled | 46 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| substitution_after_possession_300 | guarded | 53 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_after_ordinary_foul_301 | guarded | 46 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| shot_after_ordinary_foul_302 | guarded | 55 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| shot_after_ordinary_foul_303 | guarded | 95 | 36 | 6–8 | Contratto evento e presupposti contestuali nel JSON. |
| steal_304 | guarded | 46 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_305 | guarded | 57 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_penalty_306 | guarded | 72 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_penalty_307 | guarded | 71 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_perfect_record_308 | guarded | 61 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_perfect_record_309 | guarded | 48 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| perfect_shooting_310 | guarded | 77 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| perfect_shooting_311 | guarded | 79 | 29 | 4.83–6.44 | valutazione_editoriale_non_provata_dal_solo_evento |
| perfect_shooting_312 | guarded | 65 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| goal_milestone_four_313 | guarded | 73 | 27 | 4.5–6 | valutazione_editoriale_non_provata_dal_solo_evento |
| goal_milestone_four_314 | guarded | 43 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| third_personal_foul_315 | guarded | 60 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| third_personal_foul_316 | guarded | 72 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| maximum_lead_317 | guarded | 66 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| maximum_lead_318 | guarded | 59 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| scoring_run_319 | guarded | 72 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| scoring_run_320 | guarded | 57 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| goal_back_to_goal_321 | guarded | 59 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| goal_back_to_goal_322 | guarded | 79 | 30 | 5–6.67 | Contratto evento e presupposti contestuali nel JSON. |
| pass_up_shot_323 | guarded | 54 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| pass_up_shot_324 | guarded | 60 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_325 | guarded | 56 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| goal_skip_326 | guarded | 55 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| goal_skip_327 | guarded | 57 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| goal_close_range_328 | guarded | 65 | 23 | 3.83–5.11 | Un gol vicino non prova che fosse completamente libero. |
| goal_cross_cage_329 | guarded | 49 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| goal_cross_cage_330 | guarded | 50 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| dribble_under_pressure_331 | guarded | 60 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| dribble_under_pressure_332 | guarded | 74 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| deficit_reduced_333 | guarded | 54 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| deficit_reduced_334 | guarded | 56 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| semifinal_defeat_335 | guarded | 44 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| semifinal_defeat_336 | guarded | 93 | 31 | 5.17–6.89 | Contratto evento e presupposti contestuali nel JSON. |
| match_end_337 | allow | 69 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| goal_338 | guarded | 73 | 23 | 3.83–5.11 | Tiro secco e risposta impedita sono dettagli ulteriori. |
| goal_top_corner_339 | guarded | 71 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| goal_long_range_340 | guarded | 44 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_341 | guarded | 58 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| lead_extended_342 | guarded | 57 | 19 | 3.17–4.22 | Nuovamente/ancora richiede un precedente allungo. |
| center_position_343 | guarded | 87 | 29 | 4.83–6.44 | Contratto evento e presupposti contestuali nel JSON. |
| shot_timing_disruption_344 | disabled | 75 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_timing_disruption_345 | disabled | 55 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_timing_disruption_346 | disabled | 57 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_timing_disruption_347 | disabled | 68 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| shot_timing_disruption_348 | disabled | 98 | 35 | 5.83–7.78 | Contratto evento e presupposti contestuali nel JSON. |
| shot_timing_disruption_349 | disabled | 82 | 30 | 5–6.67 | Contratto evento e presupposti contestuali nel JSON. |
| dual_left_handers_350 | guarded | 44 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| dual_left_handers_351 | guarded | 56 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| dual_left_handers_352 | guarded | 91 | 31 | 5.17–6.89 | Contratto evento e presupposti contestuali nel JSON. |
| dual_left_handers_353 | guarded | 57 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_reset_354 | guarded | 54 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_reset_355 | guarded | 58 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_reset_356 | guarded | 55 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_reset_357 | guarded | 77 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_reset_358 | guarded | 65 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_drive_position_one_359 | guarded | 37 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_drive_position_one_360 | guarded | 57 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_drive_position_one_361 | guarded | 43 | 16 | 2.67–3.56 | Secondo movimento richiede il primo. |
| power_play_drive_position_one_362 | guarded | 65 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_drive_position_one_363 | guarded | 71 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_364 | guarded | 58 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_365 | guarded | 39 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_366 | guarded | 65 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_post_movement_367 | guarded | 70 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_post_movement_368 | guarded | 39 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_post_movement_369 | guarded | 79 | 30 | 5–6.67 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_370 | guarded | 47 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_371 | guarded | 36 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_372 | guarded | 73 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| comeback_373 | guarded | 50 | 18 | 3–4 | Svantaggio cancellato/recuperato non vale per una semplice rete che accorcia.; Il testo specifica l’ultimo periodo. |
| comeback_374 | guarded | 52 | 18 | 3–4 | Svantaggio cancellato/recuperato non vale per una semplice rete che accorcia.; valutazione_editoriale_non_provata_dal_solo_evento |
| comeback_375 | guarded | 72 | 26 | 4.33–5.78 | valutazione_editoriale_non_provata_dal_solo_evento |
| equalizer_chance_376 | guarded | 51 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_chance_377 | guarded | 63 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| winning_chance_378 | guarded | 31 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| winning_chance_379 | guarded | 51 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| winning_chance_380 | guarded | 87 | 31 | 5.17–6.89 | valutazione_editoriale_non_provata_dal_solo_evento |
| match_end_draw_381 | guarded | 50 | 19 | 3.17–4.22 | valutazione_editoriale_non_provata_dal_solo_evento |
| match_end_draw_382 | guarded | 45 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| match_end_draw_383 | guarded | 58 | 20 | 3.33–4.44 | Il pareggio viene attribuito a una rimonta. |
| goal_384 | guarded | 27 | 11 | 1.83–2.44 | Giudizio di qualità da riservare a una conclusione attribuibile. |
| goal_385 | guarded | 34 | 12 | 2–2.67 | Giudizio di qualità da riservare a una conclusione attribuibile.; valutazione_editoriale_non_provata_dal_solo_evento |
| goal_386 | guarded | 87 | 31 | 5.17–6.89 | Giudizio di qualità da riservare a una conclusione attribuibile.; valutazione_editoriale_non_provata_dal_solo_evento |
| power_play_formation_3_3_387 | guarded | 49 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_formation_3_3_388 | guarded | 64 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_389 | guarded | 75 | 27 | 4.5–6 | Non basta chiudere una linea di passaggio. |
| center_denied_390 | guarded | 78 | 26 | 4.33–5.78 | La frase comprende intervento e passaggio al portiere. |
| center_physical_duel_391 | guarded | 71 | 24 | 4–5.33 | Differenza di forza non provata dalla sola vicinanza. |
| center_physical_duel_392 | guarded | 84 | 31 | 5.17–6.89 | Contratto evento e presupposti contestuali nel JSON. |
| center_physical_duel_393 | guarded | 49 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_goal_394 | guarded | 53 | 19 | 3.17–4.22 | valutazione_editoriale_non_provata_dal_solo_evento |
| power_play_goal_395 | guarded | 57 | 19 | 3.17–4.22 | Subito e spazio lasciato dall’espulsione richiedono riscontri. |
| first_power_play_converted_396 | guarded | 66 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| first_power_play_converted_397 | guarded | 62 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| goal_beduina_398 | guarded | 62 | 21 | 3.5–4.67 | Il testo afferma ricezione ai due metri nella stessa sequenza. |
| goal_beduina_399 | guarded | 59 | 20 | 3.33–4.44 | valutazione_editoriale_non_provata_dal_solo_evento |
| off_ball_leg_drive_400 | guarded | 73 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| off_ball_leg_drive_401 | guarded | 75 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| off_ball_leg_drive_402 | guarded | 66 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| goal_skip_403 | guarded | 87 | 30 | 5–6.67 | Contratto evento e presupposti contestuali nel JSON. |
| goal_skip_404 | guarded | 76 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| first_goal_delayed_405 | guarded | 72 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| first_goal_delayed_406 | guarded | 75 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| five_vs_four_407 | guarded | 72 | 25 | 4.17–5.56 | Cinque contro quattro sono i giocatori di movimento effettivi. |
| five_vs_four_408 | guarded | 41 | 13 | 2.17–2.89 | Cinque contro quattro sono i giocatori di movimento effettivi. |
| five_vs_four_409 | guarded | 73 | 26 | 4.33–5.78 | Cinque contro quattro sono i giocatori di movimento effettivi. |
| offensive_struggles_410 | guarded | 64 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| offensive_struggles_411 | guarded | 70 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| offensive_struggles_412 | guarded | 67 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_efficiency_413 | guarded | 95 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_efficiency_414 | guarded | 73 | 26 | 4.33–5.78 | Il confronto richiede entrambe le squadre e un campione significativo. |
| power_play_efficiency_415 | guarded | 101 | 26 | 4.33–5.78 | Decisamente positivo richiede una soglia esplicita, non il semplice rapporto. |
| period_first_goal_late_416 | guarded | 80 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| period_first_goal_late_417 | guarded | 76 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| exclusion_418 | guarded | 76 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| save_419 | guarded | 72 | 26 | 4.33–5.78 | Sono affermate conclusione ravvicinata e buona manovra.; valutazione_editoriale_non_provata_dal_solo_evento |
| save_420 | guarded | 62 | 22 | 3.67–4.89 | Ancora/in partita richiede storia e punteggio coerenti.; valutazione_editoriale_non_provata_dal_solo_evento |
| goalkeeper_exceptional_performance_421 | guarded | 78 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| goalkeeper_exceptional_performance_422 | guarded | 86 | 30 | 5–6.67 | Contratto evento e presupposti contestuali nel JSON. |
| goalkeeper_exceptional_performance_423 | guarded | 70 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| low_shooting_efficiency_424 | guarded | 78 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| low_shooting_efficiency_425 | guarded | 81 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| low_shooting_efficiency_426 | guarded | 77 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| shot_blocked_427 | guarded | 47 | 16 | 2.67–3.56 | Ancora richiede un precedente muro pertinente. |
| shot_blocked_428 | guarded | 70 | 25 | 4.17–5.56 | Il testo nomina mano/braccio: non basta un generico muro. |
| power_play_failed_429 | guarded | 77 | 28 | 4.67–6.22 | Errore e recupero semplice non derivano dal solo mancato gol. |
| power_play_failed_430 | disabled | 72 | 26 | 4.33–5.78 | È una difficoltà durante la superiorità, non il riepilogo di una sequenza conclusa. |
| pass_error_431 | guarded | 60 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| pass_error_432 | guarded | 68 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| historical_medal_433 | disabled | 92 | 31 | 5.17–6.89 | Contratto evento e presupposti contestuali nel JSON. |
| historical_medal_434 | disabled | 59 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| bronze_medal_win_435 | guarded | 47 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| bronze_medal_win_436 | guarded | 61 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| fourth_place_finish_437 | guarded | 46 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| fourth_place_finish_438 | guarded | 73 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_439 | guarded | 100 | 34 | 5.67–7.56 | Contratto evento e presupposti contestuali nel JSON. |
| deficit_reduced_440 | guarded | 48 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| pass_441 | allow | 42 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| pass_442 | allow | 45 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| pass_443 | guarded | 34 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| pass_444 | guarded | 45 | 17 | 2.83–3.78 | Torna/restituisce richiede un precedente possesso del destinatario. |
| perimeter_rotation_445 | guarded | 56 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_446 | guarded | 57 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_447 | guarded | 51 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_448 | guarded | 58 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| cross_pass_449 | guarded | 40 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| cross_pass_450 | guarded | 57 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| cross_pass_451 | guarded | 34 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| feint_452 | guarded | 53 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| feint_453 | guarded | 55 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| feint_454 | guarded | 42 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_455 | guarded | 38 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_456 | guarded | 51 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_457 | guarded | 54 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_458 | guarded | 50 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_459 | guarded | 40 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_460 | guarded | 49 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| shot_461 | allow | 31 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| shot_462 | guarded | 36 | 13 | 2.17–2.89 | La frase afferma una sollevata, non il solo rilascio. |
| shot_463 | allow | 26 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_464 | guarded | 35 | 12 | 2–2.67 | Distanza non deducibile dall’esito tiro/gol. |
| save_465 | guarded | 30 | 10 | 1.67–2.22 | Una parata generica non certifica la mano. |
| save_466 | allow | 52 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| save_467 | allow | 35 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| save_468 | guarded | 33 | 10 | 1.67–2.22 | Respinta e presa sono esiti distinti. |
| goal_469 | guarded | 40 | 14 | 2.33–3.11 | Il testo attribuisce il gol a un varco trovato. |
| goal_470 | allow | 44 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| goal_471 | allow | 27 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| goal_472 | allow | 27 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| steal_473 | guarded | 57 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| steal_474 | guarded | 53 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| steal_475 | guarded | 38 | 16 | 2.67–3.56 | valutazione_editoriale_non_provata_dal_solo_evento |
| counterattack_476 | guarded | 42 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_477 | guarded | 46 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_478 | guarded | 46 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| exclusion_479 | guarded | 56 | 21 | 3.5–4.67 | Temporanea è falsa sul terzo fallo personale. |
| exclusion_480 | guarded | 40 | 15 | 2.5–3.33 | L’espulsione non prova automaticamente un uomo in più se ci sono altre uscite. |
| exclusion_481 | guarded | 52 | 20 | 3.33–4.44 | Temporanea è falsa sul terzo fallo personale. |
| power_play_482 | guarded | 33 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_483 | guarded | 38 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_484 | guarded | 61 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_485 | guarded | 44 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_486 | guarded | 44 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_487 | guarded | 44 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_488 | guarded | 53 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_489 | guarded | 60 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_490 | guarded | 41 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_rotation_4_2_to_3_3_491 | guarded | 60 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_rotation_4_2_to_3_3_492 | guarded | 58 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_two_vs_one_493 | guarded | 40 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_two_vs_one_494 | guarded | 60 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| goalkeeper_outlet_495 | guarded | 43 | 14 | 2.33–3.11 | Trova il compagno/parte la ripartenza richiede ricezione, non solo il lancio. |
| goalkeeper_outlet_496 | guarded | 48 | 17 | 2.83–3.78 | Trova il compagno/parte la ripartenza richiede ricezione, non solo il lancio. |
| save_onto_post_497 | guarded | 42 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| save_onto_post_498 | guarded | 44 | 15 | 2.5–3.33 | valutazione_editoriale_non_provata_dal_solo_evento |
| save_positional_499 | disabled | 54 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| save_positional_500 | disabled | 57 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| goalkeeper_stays_high_501 | disabled | 54 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| goalkeeper_stays_high_502 | disabled | 60 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| tap_in_missed_reception_503 | guarded | 62 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| tap_in_missed_reception_504 | guarded | 61 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| goal_milestone_five_505 | guarded | 34 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| goal_milestone_five_506 | guarded | 45 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failure_streak_507 | guarded | 72 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failure_streak_508 | guarded | 66 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| goalkeeper_hold_final_509 | guarded | 80 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| goalkeeper_hold_final_510 | guarded | 59 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| pass_511 | allow | 31 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| pass_512 | allow | 35 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| pass_513 | guarded | 41 | 15 | 2.5–3.33 | Rapido richiede un tempo misurato. |
| pass_514 | guarded | 23 | 8 | 1.33–1.78 | Torna/restituisce richiede un precedente possesso del destinatario. |
| perimeter_rotation_515 | guarded | 40 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_516 | guarded | 41 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_517 | guarded | 31 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_518 | guarded | 32 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_519 | guarded | 41 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_520 | guarded | 29 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_521 | guarded | 48 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_522 | guarded | 37 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_523 | guarded | 31 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_524 | guarded | 41 | 16 | 2.67–3.56 | Non adatta a ogni tiro rapido o al volo. |
| shot_525 | guarded | 26 | 9 | 1.5–2 | Non attribuire una presa di mira al solo rilascio. |
| shot_526 | guarded | 27 | 9 | 1.5–2 | La frase afferma una sollevata, non il solo rilascio. |
| shot_wide_527 | guarded | 34 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_wide_528 | guarded | 25 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| shot_wide_529 | guarded | 26 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| save_530 | allow | 22 | 8 | 1.33–1.78 | Contratto evento e presupposti contestuali nel JSON. |
| save_531 | guarded | 27 | 10 | 1.67–2.22 | valutazione_editoriale_non_provata_dal_solo_evento |
| save_532 | guarded | 33 | 12 | 2–2.67 | Respinta e presa sono esiti distinti. |
| save_533 | guarded | 41 | 14 | 2.33–3.11 | Chiude lo specchio/spazio è un dettaglio di posizione. |
| post_534 | guarded | 21 | 7 | 1.17–1.56 | Contratto evento e presupposti contestuali nel JSON. |
| post_535 | guarded | 29 | 10 | 1.67–2.22 | Non dire fuori/porta salvata prima di escludere palo-rete o traversa-rete. |
| goal_536 | guarded | 29 | 10 | 1.67–2.22 | Il testo attribuisce il gol a un varco trovato. |
| goal_537 | guarded | 36 | 12 | 2–2.67 | Giudizio di qualità da riservare a una conclusione attribuibile. |
| goal_538 | allow | 15 | 6 | 1–1.33 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_539 | guarded | 50 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_540 | guarded | 23 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| lead_change_541 | guarded | 29 | 9 | 1.5–2 | Cambia la squadra al comando non è la prima rete da 0-0. |
| lead_change_542 | guarded | 29 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_543 | guarded | 26 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_544 | guarded | 40 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_545 | guarded | 40 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_546 | guarded | 49 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_547 | guarded | 37 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| exclusion_548 | allow | 40 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| exclusion_549 | guarded | 41 | 16 | 2.67–3.56 | Temporanea è falsa sul terzo fallo personale. |
| penalty_goal_550 | guarded | 25 | 8 | 1.33–1.78 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_goal_551 | allow | 29 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_552 | guarded | 22 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_553 | guarded | 37 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_554 | guarded | 51 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| offensive_foul_555 | allow | 37 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| offensive_foul_556 | allow | 37 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| defense_switch_pressing_557 | guarded | 40 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| defense_switch_zone_m_558 | guarded | 50 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| double_power_play_559 | guarded | 53 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| goal_sharp_angle_560 | guarded | 46 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| third_personal_foul_561 | guarded | 54 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| period_end_562 | allow | 25 | 8 | 1.33–1.78 | Contratto evento e presupposti contestuali nel JSON. |
| halftime_563 | guarded | 27 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_564 | guarded | 44 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_565 | guarded | 58 | 20 | 3.33–4.44 | valutazione_editoriale_non_provata_dal_solo_evento |
| match_end_566 | allow | 32 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| red_card_player_567 | disabled | 30 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| red_card_player_568 | disabled | 50 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| simulation_warning_569 | allow | 48 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| simulation_warning_570 | allow | 59 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| double_red_card_571 | disabled | 50 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| double_red_card_572 | disabled | 38 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| standings_top_win_573 | guarded | 45 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| standings_top_win_574 | guarded | 43 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| roster_depleted_575 | guarded | 54 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| roster_depleted_576 | guarded | 66 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| former_team_goal_577 | disabled | 40 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| former_team_goal_578 | disabled | 48 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| pass_579 | guarded | 32 | 12 | 2–2.67 | Il passaggio deve avere destinazione esterna/perimetrale. |
| pass_580 | guarded | 40 | 15 | 2.5–3.33 | Torna/restituisce richiede un precedente possesso del destinatario. |
| pass_581 | guarded | 45 | 17 | 2.83–3.78 | Ancora richiede un precedente pertinente. |
| perimeter_rotation_582 | guarded | 59 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_583 | guarded | 32 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_584 | guarded | 48 | 18 | 3–4 | Tutti gli esterni richiede partecipazione osservata di ciascuno. |
| power_play_585 | guarded | 59 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_586 | guarded | 40 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_587 | guarded | 60 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_588 | guarded | 59 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_589 | guarded | 52 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_failed_590 | guarded | 49 | 17 | 2.83–3.78 | Un’altra richiede un precedente. |
| pass_error_591 | guarded | 51 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| pass_error_592 | guarded | 46 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| pass_error_593 | guarded | 67 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| steal_594 | guarded | 53 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| steal_595 | guarded | 56 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| steal_596 | guarded | 38 | 15 | 2.5–3.33 | valutazione_editoriale_non_provata_dal_solo_evento |
| center_entry_597 | guarded | 48 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_598 | guarded | 45 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| shot_599 | guarded | 35 | 13 | 2.17–2.89 | Non attribuire una presa di mira al solo rilascio. |
| shot_600 | allow | 33 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| shot_601 | guarded | 40 | 13 | 2.17–2.89 | La frase attribuisce spazio libero al tiratore. |
| save_602 | allow | 39 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| save_603 | guarded | 51 | 19 | 3.17–4.22 | Respinta e presa sono esiti distinti.; Ancora/in partita richiede storia e punteggio coerenti. |
| save_604 | guarded | 51 | 18 | 3–4 | valutazione_editoriale_non_provata_dal_solo_evento |
| goal_605 | guarded | 42 | 15 | 2.5–3.33 | Il testo attribuisce il gol a un varco trovato. |
| goal_606 | guarded | 33 | 13 | 2.17–2.89 | Preziosa/pesantissima richiede contesto nel punteggio. |
| goal_607 | allow | 54 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| comeback_608 | guarded | 50 | 17 | 2.83–3.78 | Buona parte richiede confronto quantitativo con il deficit precedente. |
| comeback_609 | guarded | 45 | 16 | 2.67–3.56 | Una partita compromessa/lunga rincorsa richiede storia significativa. |
| comeback_610 | guarded | 54 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_611 | guarded | 48 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_612 | guarded | 56 | 21 | 3.5–4.67 | Rincorsa richiede contesto precedente. |
| equalizer_613 | guarded | 33 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| last_possession_614 | guarded | 47 | 16 | 2.67–3.56 | Ultimo è una certezza forte: validare lo scenario, non soltanto una soglia di secondi. |
| last_possession_615 | guarded | 49 | 19 | 3.17–4.22 | La frase descrive una specifica situazione difensiva. |
| last_possession_616 | guarded | 44 | 17 | 2.83–3.78 | Ultimo è una certezza forte: validare lo scenario, non soltanto una soglia di secondi. |
| match_end_draw_617 | guarded | 66 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| match_end_draw_618 | guarded | 44 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| match_end_draw_619 | guarded | 50 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| roster_depleted_620 | guarded | 70 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| roster_depleted_621 | guarded | 58 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| defensive_rotation_622 | guarded | 54 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| defensive_rotation_623 | guarded | 60 | 20 | 3.33–4.44 | Occorre il varco sul lato opposto. |
| second_personal_foul_624 | guarded | 64 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| second_personal_foul_625 | guarded | 41 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| waiting_for_setup_626 | guarded | 62 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| waiting_for_setup_627 | guarded | 63 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| shot_double_deflection_628 | guarded | 41 | 14 | 2.33–3.11 | La doppia deviazione non implica rallentamento misurato. |
| shot_double_deflection_629 | guarded | 73 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| late_equalizer_630 | guarded | 54 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| late_equalizer_631 | guarded | 57 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| pass_632 | guarded | 32 | 12 | 2–2.67 | Il passaggio deve avere destinazione esterna/perimetrale. |
| pass_633 | guarded | 46 | 17 | 2.83–3.78 | La frase comprende ricezione e passaggio di ritorno, due eventi completati. |
| pass_634 | guarded | 39 | 15 | 2.5–3.33 | Ancora richiede un precedente pertinente. |
| pass_635 | guarded | 40 | 15 | 2.5–3.33 | Il passaggio deve avere destinazione esterna/perimetrale. |
| perimeter_rotation_636 | guarded | 45 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_637 | guarded | 55 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_638 | guarded | 35 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_639 | guarded | 68 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_640 | guarded | 52 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| pressing_641 | guarded | 72 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| pressing_642 | guarded | 52 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| pressing_643 | guarded | 83 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| zone_defense_644 | guarded | 58 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| zone_defense_645 | guarded | 69 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| feint_646 | guarded | 46 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| feint_647 | guarded | 54 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| multiple_feints_648 | guarded | 52 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| multiple_feints_649 | guarded | 71 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_650 | guarded | 49 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_651 | guarded | 58 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_652 | guarded | 50 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| goalkeeper_outlet_653 | guarded | 52 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| goalkeeper_outlet_654 | guarded | 53 | 17 | 2.83–3.78 | Lancio lungo richiede distanza misurata. |
| save_655 | guarded | 51 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| save_656 | allow | 27 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| save_657 | allow | 61 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| shot_blocked_658 | guarded | 50 | 15 | 2.5–3.33 | Il testo nomina mano/braccio: non basta un generico muro. |
| shot_blocked_659 | guarded | 50 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| shot_660 | guarded | 49 | 17 | 2.83–3.78 | La frase attribuisce spazio libero al tiratore. |
| shot_661 | allow | 32 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| shot_662 | guarded | 39 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| shot_clock_low_663 | guarded | 51 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| shot_clock_low_664 | guarded | 53 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| waiting_for_setup_665 | guarded | 56 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| waiting_for_setup_666 | guarded | 59 | 21 | 3.5–4.67 | La frase afferma attesa di un taglio e servizio successivo. |
| lead_management_667 | guarded | 60 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_668 | guarded | 68 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| exclusion_669 | guarded | 54 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| exclusion_670 | guarded | 61 | 22 | 3.67–4.89 | Temporanea è falsa sul terzo fallo personale. |
| power_play_671 | guarded | 56 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_672 | guarded | 53 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_673 | guarded | 78 | 30 | 5–6.67 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_674 | guarded | 55 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| defensive_rotation_675 | guarded | 66 | 23 | 3.83–5.11 | Cambio specifico da pressione esterna a copertura del centro. |
| defensive_rotation_676 | guarded | 57 | 20 | 3.33–4.44 | Sono affermati contemporaneamente aiuti e cambio lato. |
| pass_up_shot_677 | guarded | 58 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| pass_up_shot_678 | guarded | 57 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| last_possession_679 | guarded | 52 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| last_possession_680 | guarded | 52 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| pressing_681 | guarded | 40 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| pressing_682 | guarded | 48 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| pressing_683 | guarded | 46 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| double_marking_684 | guarded | 48 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| double_marking_685 | guarded | 52 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| pass_686 | guarded | 56 | 19 | 3.17–4.22 | Cambia il destinatario richiede confronto con il passaggio precedente. |
| pass_687 | guarded | 42 | 14 | 2.33–3.11 | Il passaggio deve avere destinazione esterna/perimetrale. |
| perimeter_rotation_688 | guarded | 54 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_689 | guarded | 43 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_690 | guarded | 42 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_691 | guarded | 41 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| center_entry_692 | guarded | 42 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_693 | guarded | 28 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_694 | guarded | 55 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| equalizer_695 | guarded | 30 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| counterattack_696 | guarded | 48 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| turnover_697 | guarded | 43 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| turnover_698 | guarded | 48 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| save_699 | guarded | 44 | 15 | 2.5–3.33 | La frase afferma una deviazione. |
| save_700 | guarded | 36 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| crossbar_701 | guarded | 42 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| crossbar_702 | guarded | 34 | 12 | 2–2.67 | Non dire fuori/porta salvata prima di escludere palo-rete o traversa-rete. |
| shot_beduina_703 | guarded | 31 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| shot_beduina_704 | guarded | 57 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_705 | guarded | 61 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| lead_management_706 | guarded | 44 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| last_possession_707 | guarded | 59 | 21 | 3.5–4.67 | Amministrare senza affrettare è coerente solo con punteggio e tempo utili. |
| last_possession_708 | guarded | 41 | 16 | 2.67–3.56 | Amministrare senza affrettare è coerente solo con punteggio e tempo utili. |
| penalty_awarded_709 | allow | 38 | 15 | 2.5–3.33 | Una violazione che assegna rigore non è sempre un contatto. |
| comeback_710 | guarded | 58 | 20 | 3.33–4.44 | Svantaggio cancellato/recuperato non vale per una semplice rete che accorcia. |
| comeback_711 | guarded | 54 | 20 | 3.33–4.44 | Una partita compromessa/lunga rincorsa richiede storia significativa.; valutazione_editoriale_non_provata_dal_solo_evento |
| period_end_712 | allow | 35 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| period_end_713 | guarded | 38 | 13 | 2.17–2.89 | La pausa non è il risultato finale. |
| sprint_won_714 | guarded | 51 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| sprint_won_715 | guarded | 34 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| pressing_716 | guarded | 77 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| pressing_717 | guarded | 78 | 30 | 5–6.67 | Contratto evento e presupposti contestuali nel JSON. |
| pressing_718 | guarded | 77 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| zone_defense_719 | guarded | 66 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| zone_defense_720 | guarded | 74 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| zone_defense_721 | guarded | 78 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_722 | guarded | 72 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| center_denied_723 | guarded | 77 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_724 | guarded | 67 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_725 | guarded | 50 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| perimeter_rotation_726 | guarded | 61 | 22 | 3.67–4.89 | Ancora nessuna conclusione richiede storia del possesso. |
| perimeter_rotation_727 | guarded | 62 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| pass_728 | allow | 45 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| pass_729 | allow | 43 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| pass_730 | allow | 29 | 10 | 1.67–2.22 | Contratto evento e presupposti contestuali nel JSON. |
| pass_731 | allow | 31 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| cross_pass_732 | guarded | 65 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| cross_pass_733 | guarded | 46 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| shot_blocked_734 | guarded | 60 | 20 | 3.33–4.44 | Il testo nomina mano/braccio: non basta un generico muro.; Neutralizzata richiede esito finale senza rete. |
| shot_blocked_735 | guarded | 56 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| save_onto_post_736 | guarded | 54 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| post_737 | guarded | 39 | 14 | 2.33–3.11 | Non dire fuori/porta salvata prima di escludere palo-rete o traversa-rete.; Torna fuori richiede la traiettoria successiva al contatto. |
| save_738 | allow | 29 | 11 | 1.83–2.44 | Contratto evento e presupposti contestuali nel JSON. |
| save_739 | guarded | 57 | 18 | 3–4 | Chiude lo specchio/spazio è un dettaglio di posizione. |
| save_740 | allow | 52 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| exclusion_741 | guarded | 76 | 26 | 4.33–5.78 | L’espulsione non prova automaticamente un uomo in più se ci sono altre uscite. |
| exclusion_742 | guarded | 49 | 19 | 3.17–4.22 | L’espulsione non prova automaticamente un uomo in più se ci sono altre uscite. |
| second_personal_foul_743 | guarded | 72 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| second_personal_foul_744 | guarded | 68 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| double_center_745 | guarded | 73 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| double_center_746 | guarded | 64 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_747 | guarded | 59 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| power_play_748 | guarded | 64 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_awarded_749 | allow | 55 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_awarded_750 | guarded | 52 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| penalty_goal_751 | guarded | 55 | 19 | 3.17–4.22 | Preziosa/pesantissima richiede contesto nel punteggio. |
| penalty_goal_752 | allow | 44 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| last_possession_753 | guarded | 70 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| last_possession_754 | guarded | 59 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| substitution_755 | guarded | 42 | 14 | 2.33–3.11 | Contratto evento e presupposti contestuali nel JSON. |
| first_leg_goal_margin_756 | disabled | 75 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| first_leg_goal_margin_757 | disabled | 68 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| first_leg_goal_margin_758 | disabled | 76 | 30 | 5–6.67 | Contratto evento e presupposti contestuali nel JSON. |
| first_leg_goal_margin_759 | disabled | 70 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| aggregate_score_context_760 | disabled | 61 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| aggregate_score_context_761 | disabled | 69 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| aggregate_score_context_762 | disabled | 58 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| multiple_players_foul_risk_763 | guarded | 79 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| multiple_players_foul_risk_764 | guarded | 76 | 28 | 4.67–6.22 | Contratto evento e presupposti contestuali nel JSON. |
| substitution_temporary_attacking_shortage_765 | guarded | 75 | 25 | 4.17–5.56 | Contratto evento e presupposti contestuali nel JSON. |
| substitution_temporary_attacking_shortage_766 | guarded | 64 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| referee_clock_correction_767 | disabled | 63 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| referee_clock_correction_768 | disabled | 71 | 26 | 4.33–5.78 | Contratto evento e presupposti contestuali nel JSON. |
| goal_769 | allow | 23 | 9 | 1.5–2 | Contratto evento e presupposti contestuali nel JSON. |
| goal_770 | allow | 47 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| shot_771 | guarded | 39 | 14 | 2.33–3.11 | La frase afferma una sollevata, non il solo rilascio. |
| shot_772 | allow | 39 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| final_prematch_773 | guarded | 64 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| final_prematch_774 | guarded | 71 | 22 | 3.67–4.89 | Contratto evento e presupposti contestuali nel JSON. |
| final_prematch_775 | guarded | 72 | 24 | 4–5.33 | Attribuisce un’attesa condivisa da entrambe le squadre. |
| final_prematch_776 | guarded | 73 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| tournament_win_777 | guarded | 40 | 16 | 2.67–3.56 | Contratto evento e presupposti contestuali nel JSON. |
| tournament_win_778 | guarded | 38 | 13 | 2.17–2.89 | Contratto evento e presupposti contestuali nel JSON. |
| tournament_win_779 | guarded | 57 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| tournament_win_780 | guarded | 53 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| title_after_drought_781 | disabled | 68 | 21 | 3.5–4.67 | Contratto evento e presupposti contestuali nel JSON. |
| title_after_drought_782 | disabled | 65 | 18 | 3–4 | Contratto evento e presupposti contestuali nel JSON. |
| title_after_drought_783 | disabled | 65 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| final_defeat_respect_784 | guarded | 81 | 29 | 4.83–6.44 | Contratto evento e presupposti contestuali nel JSON. |
| final_defeat_respect_785 | guarded | 62 | 23 | 3.83–5.11 | valutazione_editoriale_non_provata_dal_solo_evento |
| final_defeat_respect_786 | guarded | 59 | 20 | 3.33–4.44 | valutazione_editoriale_non_provata_dal_solo_evento |
| final_defeat_respect_787 | guarded | 80 | 28 | 4.67–6.22 | Non tutte le competizioni assegnano una medaglia al secondo posto. |
| crowd_celebration_788 | guarded | 38 | 12 | 2–2.67 | Contratto evento e presupposti contestuali nel JSON. |
| crowd_celebration_789 | guarded | 43 | 15 | 2.5–3.33 | Contratto evento e presupposti contestuali nel JSON. |
| crowd_celebration_790 | guarded | 60 | 22 | 3.67–4.89 | La festa dei tifosi al gol non prova da sola un’interazione dei giocatori con il pubblico. |
| team_salutes_fans_791 | disabled | 58 | 19 | 3.17–4.22 | Contratto evento e presupposti contestuali nel JSON. |
| team_salutes_fans_792 | disabled | 56 | 20 | 3.33–4.44 | Contratto evento e presupposti contestuali nel JSON. |
| team_salutes_fans_793 | disabled | 49 | 17 | 2.83–3.78 | Contratto evento e presupposti contestuali nel JSON. |
| replay_missed_equalizer_post_794 | disabled | 68 | 23 | 3.83–5.11 | Contratto evento e presupposti contestuali nel JSON. |
| replay_missed_equalizer_post_795 | disabled | 77 | 24 | 4–5.33 | Contratto evento e presupposti contestuali nel JSON. |
| replay_missed_equalizer_post_796 | disabled | 72 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
| match_end_797 | guarded | 59 | 21 | 3.5–4.67 | Emozioni opposte sulle panchine presuppone vincitore e perdente.; valutazione_editoriale_non_provata_dal_solo_evento |
| match_end_798 | guarded | 78 | 27 | 4.5–6 | Contratto evento e presupposti contestuali nel JSON. |
