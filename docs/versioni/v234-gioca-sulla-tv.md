# v2.34 · Gioca sulla TV

Apri **Gioca sulla TV** nel browser del televisore e inquadra il QR. Puoi anche inserire il codice di otto caratteri. Sul telefono si usano touch o gamepad, oppure si collega un gamepad direttamente a una TV compatibile.
Con WebGL2 la vasca viene disegnata sulla TV. In assenza di WebGL2 il telefono trasmette vasca, tabellone e audio di gioco via WebRTC. La risoluzione in questo caso dipende dal telefono.
L’abbinamento usa PeerJS. Due browser hanno scambiato quattro assi e 17 tasti e lo stato del menu tramite il servizio pubblico. Le reti che bloccano WebRTC possono impedire il collegamento.
Le prove in Chromium collegano due dispositivi simulati, attraversano il menu e controllano un tiro. Su un ricevitore con WebGL2 disattivato, i test controllano fotogrammi, tabellone, fischio e una battuta registrata dopo il gol del 3–2. Comando: `npm run tv`.
Resta il collaudo con televisori, iPhone e gamepad fisici.
