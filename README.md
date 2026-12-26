# EasyBudget — il budget facile

Il giorno di paga vedi **tre numeri veri**: quanto **metti da parte**, quanto
hai per gli **svaghi** e le **spese primarie già coperte**. Un solo
**Bonifico fatto**, poi spendi tranquillo: il piano regge fino al prossimo
stipendio, senza registrare le spese.

Esempio: stipendio 2.000 €, spese primarie 1.023 € → metti da parte 586 €
(Risparmio 234 € · Emergenza 352 €, il 29% dello stipendio), svaghi 391 €,
spese primarie 1.023 € già coperte. Nessun totale che mescola primarie e svaghi.

**Gratuito, senza login**: i dati restano solo sul tuo dispositivo.

## Aprire in VS Code

1. Apri questa cartella in VS Code.
2. Tasto destro su `index.html` → **Open with Live Server** (estensione Live Server).
   In alternativa apri `index.html` direttamente nel browser: niente build, niente installazione.

## Aggiornare

Da VS Code fai **Pull** (Source Control → Pull) per ricevere l'ultima versione,
poi ricarica la pagina (Live Server si ricarica da solo).
In fondo a ogni schermata trovi il marker discreto
«EasyBudget · versione VS Code 26 dicembre» per verificare che la copia sia aggiornata.

## Come funziona il ciclo

- **Ogni ciclo**, il giorno di paga del mese dopo, un popup chiede
  **«Quanto hai ricevuto questo mese?»**: il nuovo stipendio sovrascrive il
  vecchio, il piano ricalcola sul mese vero e il mese scorso viene salvato
  nello **storico dei mesi** (Dashboard → Fine mese), con stipendio, spese
  primarie, messo da parte, svaghi, bonus ed esito. Se rimandi il popup, la
  conferma resta in Dashboard. Dopo la conferma appare **«Perfetto 🎉»**,
  come a fine primo accesso.
- **Bonus e tredicesima** restano **fuori dal calcolo mensile**: non cambiano
  percentuali né numeri del mese. Puoi destinarli all'obiettivo principale.
- **Imprevisto** (**Nella vita succede**): si riduce prima il metti da parte,
  non gli svaghi. Esempio: imprevisto 400 € → metti da parte 186 € invece di
  586 €, svaghi invariati a 391 €, obiettivo che slitta di circa uno stipendio.
  Piano adattato, nessuna bocciatura.
- **Serie gentile**: i mesi di fila restano anche se un mese metti meno o salti.
- **Fine mese**: riepilogo del ciclo, serie e storico dei mesi con totale
  messo da parte.

## Sezioni

- **Primo accesso** (6 step) — Chi sei? · Quanto entra? · Quando l'hai ricevuto? ·
  Spese fisse · Per cosa metti da parte? · Quanto risparmiare?
- **Dashboard** — giorno di paga e prossimo stipendio, tre numeri veri
  (Metti da parte / Svaghi / Spese primarie già coperte), un solo **Bonifico fatto**
  con «Questo mese meno» e «Salta questo mese» sulla stessa riga,
  obiettivo principale in riga sottile, **Nella vita succede**, fine ciclo in una riga.
- **Stipendio** — 1 · Lo stipendio (donut compatto centrato, campi centrati:
  importo e giorno di paga) e 2 · Le quattro sezioni: Risparmio, Conto emergenza,
  Svaghi (percentuali del resto dopo le spese fisse, slider 1%, conto di
  destinazione) e Beni primari (spese fisse modificabili).
- **Obiettivi** — totale, righe sottili ordinate per scadenza, dettagli
  modificabili, obiettivo principale che riceve il bonifico, nuovo obiettivo con preset.
- **Impostazioni** — **Pratico** (profilo, ultimo stipendio, scorciatoie,
  lingua Italiano/English, tema Chiaro/Scuro/Sistema, formato numeri,
  promemoria solo il giorno di paga), **Tecnico e dati** (backup
  export/import JSON, rifai il primo accesso, cancella tutto, segnalazione
  problema preparata sul dispositivo, versione 0.9.0 prototipo) e **Legale**
  (privacy, termini, cookie/memoria locale, dati/export/cancellazione,
  avviso finanziario, titolare/contatti da definire prima di una
  pubblicazione pubblica o a pagamento). Solo **euro**: niente scelta di
  valuta, niente tedesco.

## Dati

Niente login, niente registrazione, niente tracciamento: i numeri restano
**solo tuoi**, salvati nel `localStorage` del browser (chiave `easybudget-state`,
tema in `tema`). Se cancelli i dati del sito riparti da zero: per sicurezza
esporta il backup JSON dalle Impostazioni e reimportalo quando serve.

## File

- `index.html` — pagina, font Manrope/Sora, tema applicato prima del primo paint.
- `style.css` — colori chiaro/scuro/sistema, spazi minimal compatti e
  simmetrici, logo a tre archi simmetrici con estremi smussati ed € al
  centro, apertura di 5 secondi saltabile, donut con gli stessi estremi
  smussati, campi puliti senza rettangoli verdi, telefono senza
  trascinamento laterale e senza tastiera/calendario automatici.
- `app.js` — la versione eseguibile (vanilla JS), quella caricata da `index.html`.
- `app.ts` — la sorgente TypeScript equivalente e tipizzata della stessa logica
  (stato `BudgetState`, calcoli, onboarding, sezioni, obiettivi, lingua, tema).
  Se modifichi uno dei due file, riporta la modifica anche nell'altro,
  oppure ricompila con `tsc app.ts --target es2020 --lib dom,es2020`.
