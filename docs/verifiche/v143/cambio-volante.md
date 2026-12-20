# Il cambio volante a metà campo

## Percorso

Prima della v1.43 la riserva compariva dentro il campo, a 35 cm dal limite di gioco. Si spostava in verticale e il cambio assegnava nuove coordinate al titolare. Ora la stessa calotta parte dal bordo di fronte alla propria panchina, si tuffa e nuota nella striscia d'acqua fra la parete e la corda. A metà campo aspetta il compagno. Entrambi portano un solo palmo allo stesso punto. Dopo il contatto la riserva apre di lato lungo la corsia e attraversa la corda accanto al compagno, mentre chi ha lasciato il campo torna verso la panchina.

| Riferimento | Posizione in metri rispetto al centro della vasca |
| --- | --- |
| Bordo del tuffo | x = ±9,60, z = −12,65 |
| Corda sul lato panchine | z = −10,20 |
| Nuotata fuori campo | z = −11,20, tra la corda e la parete a −12,50 |
| Arrivo del titolare | x = ±0,90, z = −10,58 |
| Attesa della riserva | x = ±1,15, z = −11,20 |
| Punto di incontro nominale delle mani | x = ±1,025, z = −10,89, 55 cm sopra l'acqua |
| Rientro del sostituto | x = ±1,75, z = −9,55 |

I segni si invertono quando le squadre cambiano porta. Nel cambio simultaneo i due incontri si svolgono a circa 2,05 m l'uno dall'altro. Le coordinate precise dei palmi seguono i due corpi al momento del gesto. Se uno dei compagni è ancora lontano, l'altro aspetta. Posizione, direzione e posa seguono ciascun atleta quando il gioco trasferisce il suo posto in formazione. Il battitore di una rimessa e chi ha ancora la palla possono completare l'azione.

## Verifiche

La prova `tests/percorso-cambio-v143.mjs` ha seguito due cambi simultanei per entrambe le direzioni di attacco. In quattro percorsi reali il passo massimo in un aggiornamento a 60 Hz è stato di 4,8 cm. In due casi il titolare ha aspettato la riserva per 4,97 s; negli altri due la riserva ha aspettato il titolare per 1,02 e 1,28 s. Mentre la riserva nuotava attraverso la corda, la distanza minima fra i centri dei due corpi è stata di 73,9–74,9 cm. In queste scene il gioco e il controllo del portiere sono proseguiti durante il cambio.

Nel filmato a velocità di partita Cassia (#2) esce e Cannella (#4) entra. Al sesto secondo si incontrano con sei aggiornamenti consecutivi di contatto, a 55 cm sopra l'acqua. La misura di superficie dei due palmi resta sotto 1 mm e il prodotto scalare delle due normali è −0,995. Cannella apre il varco con 75,3 cm di separazione minima da Cassia e ha 92,7 cm di spazio tra i due centri al primo fotogramma oltre la corda. Ferrero conserva palla e controllo per la ripresa. Su 157 fotogrammi della camera documentale il massimo registrato è di 33 chiamate e 116.200 triangoli.

La prova WebGL del tuffo ha misurato i piedi entro 2,8 cm dal bordo nella preparazione e le mani avanti alla testa di 43 cm durante il lancio. Le mani attraversano l'acqua al 63% del gesto, la testa al 67%. La prova storica dalla schermata di panchina (`sezione5`) ha completato il cambio in 13,8 s.

Nella regia di partita sul profilo iPhone 852 × 393, con 14 corpi completi e due riserve attive, 19 fotogrammi WebGL hanno raggiunto al massimo 64 chiamate di disegno e 140.280 triangoli. La distanza misurata fra i due cinque simultanei è 2,105 m. La distanza minima tra atleti appartenenti alle due coppie è 1,796 m.

[Filmato del cambio volante](cambio-volante.mp4)
