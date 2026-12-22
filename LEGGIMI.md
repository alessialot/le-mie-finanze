# Le mie finanze
## Pubblicare gratis (una volta)
1. Estrai lo zip. Su github.com crea un repository pubblico e carica i file (non la cartella).
2. Settings > Pages > Deploy from a branch > main > Save. Apri l'indirizzo https mostrato.
Il codice è pubblico, i tuoi dati no: restano nel browser.
Prova sul computer: `python -m http.server` nella cartella, poi http://localhost:8000
## Installare sul telefono
iPhone (Safari): Condividi > Aggiungi alla schermata Home. Android (Chrome): menu > Installa app.
La prima apertura richiede Internet; poi funziona offline.
## Uso
- In Dati imposta i saldi iniziali.
- Buoni: Entrata > BUONI PASTO, quantità e valore. Per usarli: Spesa con pagamento "Buoni pasto". Pagamento misto: due movimenti.
- Accantonamento: tipo "Accantonamento". Per spendere il fondo: Spesa con lo stesso obiettivo.
- Trasferimenti: non cambiano saldi né grafici.
- Budget: tocca l'importo; l'annuale è il mensile per 12.
- Ricorrenza è un'etichetta: i movimenti vanno inseriti ogni volta.
- Excel: prima riga con Data, Descrizione, Importo, Tipo (facoltativo). Senza Tipo, i negativi sono spese.
## Backup
Dati > Backup JSON, almeno una volta al mese; conservalo fuori dal dispositivo. Non c'è sincronizzazione: per passare a un altro dispositivo, ripristina lì il backup (sostituisce tutto).
## Aggiornamenti
Se modifichi i file, cambia `finanze-1` in `finanze-2` in sw.js, poi chiudi e riapri l'app.
