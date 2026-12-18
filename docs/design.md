# 3:40 — escape room horror punta e clicca

Aggiornato: 2026-12-18

## Intento

Un'escape room horror punta e clicca da condividere con amici tramite un link su WhatsApp.
Chi apre il link gioca subito nel browser oppure installa il gioco sulla schermata Home
(iPhone, Android, computer), con icona propria e funzionamento offline dopo la prima apertura.

Trama: il giocatore si risveglia rinchiuso nello scantinato di un serial killer. Un biglietto sulla porta:
«Torno tra un'ora. Non andare da nessuna parte.» Ha un'ora di tempo reale per scappare.

Il gioco deve fare paura per quello che NON si vede: il killer non si mostra mai chiaramente.
Ansia continua, suoni, buio, liquidi che gocciolano da sopra. Il titolo "3:40" è l'ora a cui
è fermo l'orologio nella stanza e il codice finale della porta.

## Obiettivi

- Una sola stanza a schermo intero, vista in prima persona, divisa in 4 pareti (Nord, Est, Sud, Ovest).
  Due frecce ruotano la vista in senso orario/antiorario, con giro completo.
- **Grafica realistica** basata su immagini fotorealistiche generate con un'AI dall'utente, su descrizioni
  preparate da Claude (vedi "Immagini"). Sopra le immagini il gioco aggiunge effetti animati:
  sfarfallio della luce, gocce che cadono, increspature della pozza, fascio della torcia.
- **Primi piani con cambio di inquadratura**: toccando un punto importante la telecamera "si avvicina"
  (animazione di zoom verso quel punto, poi passaggio all'immagine ravvicinata). Nel primo piano si interagisce
  con i dettagli. Un pulsante "Indietro" torna alla parete. Primi piani: porta e tastierino, grata, muro graffiato,
  sotto il tavolo, cassetto, lavandino/scarico, materasso, sotto la brandina, baule, bacheca, orologio, calendario, pozza.
- Testo a scorrimento iniziale che racconta la trama (saltabile), poi "Inizia", che avvia anche l'audio.
- Timer di 60 minuti di tempo reale.
- Interazioni: esaminare/raccogliere toccando la scena; selezionare un oggetto dell'inventario e usarlo su un punto;
  selezionare 2 o più oggetti e premere "Combina".
- Funziona con mouse e touch; orizzontale. Su telefono in verticale: invito a ruotare.

## Ansia continua (approvato dall'utente così com'è)

- Scaletta di eventi legata al tempo:
  - primi 30 minuti: solo rumori lontani (tubi che battono, un'auto che passa sopra);
  - verso i 40 minuti: passi al piano di sopra, che poi si fermano;
  - a 50 minuti: una porta che sbatte al piano di sopra.
- **Ultimi 5 minuti: il timer scompare.** Prima si guasta e sfarfalla, poi resta "--:--".
  Al suo posto un battito cardiaco che accelera fino allo scadere.
- **Jumpscare allo scadere**: rumore di serratura, la luce si spegne di colpo; nel buio, per una frazione di secondo,
  un'immagine appena intuibile (sagoma/occhi a un palmo dallo schermo) con un urlo distorto fortissimo;
  poi nero e la sua frase: «Te l'avevo detto di non andare da nessuna parte.» Pulsante "Ricomincia".

## Audio (approvato) — tutto generato dal codice (Web Audio), nessun file

- Sottofondo continuo: drone basso e tetro, gocciolio irregolare, sibilo/ronzio della lampadina sincronizzato con lo sfarfallio.
- Spaventi a intervalli casuali, con distanza minima tra uno e l'altro: tonfo pesante sopra la testa, metallo che cade,
  ali di uccelli che sbattono nel condotto, graffio sulla porta.
- "Silenzio assordante": tutto il sonoro si taglia di colpo, resta un fischio acuto tipo acufene con sotto
  una vibrazione bassissima; dopo qualche secondo il suono torna.
- L'audio parte al tocco su "Inizia" (obbligo dei telefoni). Schermata iniziale: «Gioca con le cuffie, volume alto»;
  su iPhone la modalità silenziosa può ammutolire il gioco.
- Pulsante per togliere l'audio sempre disponibile.

## Liquidi e pozza (approvato)

- Al centro del soffitto una macchia scura da cui cadono gocce di liquido marrone-rossastro in una pozza sporca sul pavimento,
  che si increspa a ogni goccia (animazioni del gioco sopra l'immagine, sincronizzate col suono della goccia).
- Mai spiegato cosa ci sia sopra. La pozza è un punto da esaminare, con frasi disturbanti.

## Regole che contano

- Nessuna morte tranne lo scadere dell'ora.
- Impossibile bloccarsi: un oggetto si consuma solo quando l'azione corretta riesce.
- Nessun salvataggio: chiudere o ricaricare fa ricominciare da capo.
- Nessun altro personaggio visibile. Il killer esiste solo come suoni, scritte, tracce e l'immagine del jumpscare, appena intuibile.

## Non-obiettivi

- Più stanze, dialoghi, finali multipli, classifiche, account, salvataggi, app store.

## Anti-obiettivi

- Il giocatore resta bloccato.
- Enigmi risolvibili solo tirando a indovinare.
- Mostrare chiaramente il killer, o gore esplicito al posto della tensione.
- Spaventi così frequenti da diventare prevedibili.
- Non si apre o non si installa su iPhone.

## Approcci considerati

Distribuzione: link installabile (PWA) su hosting gratuito — scelto; in più un file HTML unico di riserva.
Scartati: APK Android (avvisi, niente iPhone), solo file HTML (non si installa).

Grafica:
1. Stanza 3D costruita da Claude: coerente e tutta fattibile subito, ma aspetto "videogioco", non foto.
2. **Immagini AI generate dall'utente su descrizioni di Claude — scelto** per il massimo realismo senza dover allestire nulla.
   Rischio: coerenza tra immagini; mitigato generando tutto nella stessa chat partendo da un'immagine di riferimento.
3. Foto vere: scartato, l'utente non può allestire un set.

## Immagini

Elenco completo con descrizioni pronte da copiare: pagina "3:40 — immagini da generare" (`docs/immagini.html`).
Principi per ridurre il numero e tenere la coerenza:
- Le 4 pareti sono immagini fisse; i cambiamenti si vedono nei primi piani.
- Gli oggetti piccoli (moneta, molla, spago, torcia, chiave, foto, nastro, chiave inglese, calamita) sono immagini
  separate su fondo nero, che il gioco sovrappone ai primi piani "vuoti" e usa come icone dell'inventario.
- Testi e numeri (lancette dell'orologio alle 3:40, numeri del calendario, scritta sul muro) li disegna il gioco
  sopra le immagini, perché le AI sbagliano spesso scritte e numeri.
- Le immagini vengono ridotte e compresse dal builder (WebP/JPEG) per tenere il gioco leggero.

## La catena di enigmi (approvata nel prototipo)

1. Materasso → **filo di ferro**. Sotto la brandina → **moneta**.
2. Orologio fermo alle 3:40 + **moneta** sulla vite del retro → **batterie**.
3. Cassetto → **torcia scarica**. **Torcia scarica + batterie** → **torcia**.
4. Sotto il tavolo, con **torcia** → **mezza foto** + **nastro adesivo**.
5. Bacheca → **altra mezza foto**. **Mezza foto + mezza foto + nastro** → **foto** («La prossima. 17 ottobre.»).
   Calendario: il 17 cerchiato con 7146 → codice del baule.
6. Baule → **chiave inglese** + **calamita**.
7. Sedia sotto la grata; **chiave inglese** sulla grata → **spago**.
8. **Filo + calamita + spago** → **calamita da pesca**; sullo scarico del lavandino → **chiave della porta**.
9. **Chiave** sulla serratura della porta.
10. Muro con **torcia** → «L'ora in cui si sono fermati tutti». Tastierino: 0340 → fuga.

## Come è fatto

- HTML + CSS + JavaScript puro; contenuto del gioco in un file dati separato dal motore.
- Stato solo in memoria. PWA con manifest, icona e service worker. Script che genera il file unico di riserva.
- Hosting GitHub Pages (account GitHub dell'utente, al momento della pubblicazione).
- Test automatici sul motore e sulla percorribilità completa della catena di enigmi.

## Lasciato al builder

- Testi esatti, frasi d'esame, tempi precisi degli spaventi casuali (entro le regole sopra).
- Animazione di zoom, effetti di luce e gocce.
- Icona dell'app.
