# Wands & Wizards · Grimorio del Party — Handoff di Progetto

> Documento di passaggio di consegne per continuare il lavoro su un altro dispositivo / nuova chat di Antigravity dopo aver clonato/scaricato il repository `W&W`.
> **Versione attuale**: `index.html` `?v=36` · `localStorage` `KEY = 'ww.v28'` (`ww.cloud.cfg` separato e persistente).

---

## 1. Obiettivo, Stile e Vincoli Inderogabili

- **Cos'è**: Web app statica mobile-first (ospitata su **GitHub Pages**, pushata manualmente dall'utente tramite **GitHub Desktop**) per una campagna di **Wands & Wizards** (adattamento Harry Potter di D&D 5e) con **6 giocatori + Area Preside (GM)**.
- **Lingua**: **100% italiano** con **traduzioni ufficiali** di *Harry Potter* (Salani / Pottermore / Potterpedia) e *D&D 5e* (es. *Politio* per *Scourgify*, *Epismendo* per *Episkey*, *Stupeficium* per *Stupefy*, *Deluminatore / Spegnino*, *Essenza di Purvincolo*, *Pozione Tartagliante*, *Weedosoros*, *Pasta Tolipan*, *Distillato di Amanita*, *Pozione Esplosiva*, *Pozione Obliviante*, *Tunnel del Warlock* — mai "dello Stregone").
- **Estetica**: stile **Wizarding World / MinaLima** (pergamena, cornici dorate, font `Cinzel` / `Cinzel Decorative` / `EB Garamond`, layout autentico da scheda D&D ma ottimizzato per smartphone `390×844`).
- **Regola tassativa**: **ZERO EMOJI** in tutta la UI, nei testi e nei dati.
- **Asset leggeri**: tutte le immagini del progetto in `assets/` sono in formato **`.webp`** (totale `3,94 MB`, `0` PNG/JPG rimasti). Se si aggiungono nuove immagini PNG/JPG, convertirle sempre in `.webp` ridimensionate e spostare gli originali fuori dal repository (sul PC fisso sono salvati in `D:\Download\W&W_Assets_Originali`, `D:\Download\W&W_Potions_Originali`, `D:\Download\W&W_Pets_Originali`).
- **Immagini ritratti**: i giocatori non possono cambiare la propria immagine; cliccandoci si apre a schermo intero (`anno_2/*.webp`). Nella sezione *Storico (Anni 1–7)* i cerchi mostrano i busti croppati (`anno_1_bust/`, `anno_2_bust/`) e cliccandoci aprono l'immagine intera.

---

## 2. Architettura dei File

| File | Ruolo |
|---|---|
| `index.html` | Entry point HTML + cache-busting `?v=36` su CSS e JS |
| `css/style.css` | Tema MinaLima/Casate, modali, cronache, tema spettrale globale `body.cesura-mode`, icone valute/slot/famigli |
| `js/core.js` | Costanti W&W, regole derivate (`derive`), portata realistica per anno, `STYLES` (incluso `houseelf`), `CATALOG`, `DEFAULT_PETS`, `ROSTER`, `defaultState()`, `findPotion()`, `itemImage()`, `spellEligibility()`, `cesuraThreshold()`, `Store` |
| `js/app.js` | Router profili + password, Sala Grande + card *Riassunti*, `ensurePartyMigrations()`, Sync Cloud Google Drive (`cloudPush`/`cloudPull` con `_syncRev`, `_inFlightPush`, `_fullSyncPending` e merge per timestamp `updated`) |
| `js/views-player.js` | Scheda personaggio D&D, Cesura di Robert, Famiglio + modale + toggle *Con sé*, Azioni, Magie (slot con `slot.webp`, tab `Imparabili`), Zaino (valigia, trasferimenti, Catalogo Diagon Alley con ricerca/filtri), Portafoglio (Rubini in alto), Strumenti (Estrazione & Album Cioccorane) |
| `js/views-ref.js` | Sezione *Manuale*: Manuale regole, **Riassunti**, Incantesimi, Pozioni (69 con storia/ingredienti/preparazione + ricerca per ingrediente), Casate, Origini |
| `js/views-gm.js` | Area Preside: Panoramica Party + ricerca equipaggiamento di tutti + toggle *Salita di Livello*, Duello/Iniziativa, Bestiario dual-versione (`W&W` + `Grimoire Games`), Incontri Casuali, Note GM |
| `js/ui.js`, `js/icons.js` | Modali, toast, tiro dadi, icone SVG e stemmi delle casate (`assets/crests/*.webp`) |
| `data/spells.js` | Grimorio incantesimi completo in italiano |
| `data/rules.js` | Manuale completo tradotto in italiano |
| `data/reference.js` | Casate, Origini, **69 Pozioni** (A–Z, tutte con `.webp` dedicato, prezzi potteriani ribilanciati, `lore`, `ingredients`, `prep`), Ingredienti |
| `data/gm.js` | **132 mostri W&W** + tabelle incontri casuali |
| `data/monsters-gg.js` | **39 mostri** da *Wizarding Book of Monsters (Grimoire Games)* tradotti in italiano ufficiale e adattati a W&W (metri, abilità W&W, nota Corruzione Oscura) |
| `data/frogs.js` | 101 figurine delle Cioccorane con rarità (`Comune 55% · Non Comune 30% · Rara 11% · Leggendaria 4%`) |
| `data/summaries.js` | Cronache complete in terza persona: **Anno I** (9 capitoli, 28 Settembre 2024 – Primavera 2025) e **Anno II** (13 capitoli, 8–20 Ottobre 2025, inclusa la festa del 14 Ottobre) |
| `drive_cloud_script.gs` | Google Apps Script per la sincronizzazione automatica su Google Drive (`Wands & Wizards 5e - Cloud/ww_party_state.json` + 30 backup in `Storico_Versioni` + `LockService`) |

---

## 3. Roster, Password e Stato delle Schede

| ID | Personaggio | Password | Casata / Razza | Stile & Scuola | Liv. | Famiglio | Stato Scheda |
|---|---|---|---|---|---|---|---|
| `gm` | **Area Preside (GM)** | `ruiu69` | Preside | — | — | — | Completo |
| `p1` | **Vikram Chandalik** | `Vikram` | Tassorosso | Intelletto · Guarigione (Guaritori) | 3 | Cobra dagli Occhiali | Aggiornato da scheda cartacea Lv.3 (PF 22, Carte #51/#88/#90, Essenza di Purvincolo ×4, Pozione Fungiface ×3) |
| `p2` | **Robert Flint** | `Robert` | Tassorosso | Tecnica · Incantesimi (Duellanti) | 3 | Gufo di Palude | Aggiornato da PDF Lv.3 (PF 20, Deluminatore 1/3 fiamme, **Cesura Anima-Corpo** attiva/disattiva con tema spettrale + `robert_ghost.webp`) |
| `p3` | **Ennón** (*SimoPizzi*) | `Ennon` | Elfo Domestico | Magia Elfica (`houseelf`) | 3 | *Nessuno* | Aggiornato da scheda cartacea + doc Drive *Elfo Domestico* (PF 28, FOR 6, Vel. 7,5 m, slot 2/1, Ventus innato, Braccio dell'Elfo Viaggiatore, Valigia Espandibile, Carta #35 Bowman Wright, monete 3G 10F 58Z). Campi Casata/Scuola/Bacchetta/Famiglio nascosti. |
| `p4` | **Livia Albano** | `Livia` | Corvonero | Intelletto · Magizoologia | 3 | Bob (Tarantola Smaragdina) | Aggiornata da foto Lv.3 (17 incantesimi, manca 1 trucchetto; PF stimati 21 da confermare con pag.1 cartacea; Anello Misterioso + Sale rosa) |
| `p5` | **Cyrus Gryllus Acheta** | `Cyrus` | Serpeverde | *Da aggiornare* | 1 | Geco Leopardino | **Ancora da ricevere scheda cartacea Lv.3** (ha già Bacchetta, Mantello Serpeverde, Pacchetto Studente, **Profezia di Fortloch** con `profezia_fortloch.webp`) |
| `p6` | **Alexander Stowok** | `Alexander` | Serpeverde | Intelletto · Divinazione (Veggenti) | 3 | Fiammagranchio (Cucciolo) | Aggiornato da PDF Lv.3 (PF 21, Astuzia del Goblin, dito mancante nei riassunti) |

> **Incantesimo gratuito per tutti**: `Politio` (*Scourgify*) è garantito a tutti i 6 personaggi via `FREE_SPELLS` e `ensurePartyMigrations()`.

---

## 4. Meccaniche Custom & Regole Implementate

1. **Cesura Anima-Corpo (Robert Flint)**:
   - Soglia danno per singolo colpo: **Lv. 1–4** = `8+` · **Lv. 5–8** = `12+` · **Lv. 9–12** = `16+` · **Lv. 13+** = `20+`.
   - TS su Costituzione (CD 10 o metà danno, il più alto). Se fallisce: corpo **Prono** e inerte; anima separata con stesse statistiche/movimento, **volo** e **attraversamento oggetti**, ma totalmente **incorporea** (no magie, no presa oggetti). Si ricongiunge con il **Liuto di Beda il Bardo** (o Riposo Lungo).
   - Attivando il toggle in scheda: tutta l'UI passa a `body.cesura-mode` (blu-notte/argento) e il ritratto cambia in `robert_ghost.webp` (scheda, zoom e Sala Grande).
2. **Vessilli dell'Anima & Oggetti di Campagna** (nella Valigia Espandibile di Ennón):
   - **Liuto di Beda il Bardo** (`2 lb`): ricongiunge anime ai corpi (inclusa la Cesura di Robert) o imprigiona spiriti ostili.
   - **Violino di Beda il Bardo** (`1,5 lb`): ammalia fino a 3 creature/persone entro 9 m (TS SAG CD 13, 1/riposo lungo).
   - **Valigia Espandibile** (`15 lb` fissi, capienza `500 lb`): trasferimenti parziali/totali tra giocatori e da Ennón a sé stesso con pulsante 1-tap, stacking automatico e spostamento del contenuto se si cede la valigia. Per *Braccio dell'Elfo Viaggiatore*, i 15 lb della valigia non pesano sul carico personale di Ennón.
   - **Deluminatore (Spegnino)** (Robert, `0,3 lb`): 3 camere di luce interattive (1 occupata dalla *Fiamma dell'Architetto*).
   - **Salinzucca** (`4 lb`): Hinkypunk cosciente donato da Brodie Peapag; parla *solo per una manciata di minuti* con sale marino (il salgemma/sale rosa esplode!).
   - **Strofilampada ×10** (`1,5 lb` cad.), **Folletto della Cornovaglia Impagliato** (`1,5 lb`), **Oracolo Lunare** (`1 lb`), **Squama di Basilisco ×9**, **Trota Bruna (8 kg)**, **Whisky Incendiario**, **Pozione di Guarigione (2d4+2)**, **Chiavi Biblioteca Segreta**, **Boccette casa Beorn**, **Peli d'orso**.
   - **Profezia di Fortloch** (Cyrus, `0,1 lb`, `assets/gear/profezia_fortloch.webp`): *"Sulla via dei fuochi fatui l'antico incanto sarà rivelato, e quando il figlio del lupo darà morte allora sorgerà una luna nuova per il mondo."*
   - **Anello Misterioso** (Livia, `0,05 lb`, Tunnel del Warlock).
3. **Portata realistica per età**:
   - Anno 1–2 (11–12 anni): `FOR × 6 lb` · Anno 3–4: `FOR × 8 lb` · Anno 5–6: `FOR × 10 lb` · Anno 7: `FOR × 12 lb`. Mostra libbre + kg e badge rosso **Sovraccarico**.
4. **Economia Potteriana ribilanciata**:
   - Pozioni: Comune `2–10 g`, Non Comune `4–35 g`, Rara `15–75 g`, Molto Rara `45–120 g`, Leggendaria `140–350 g`.
   - Catalogo Diagon Alley: Bacchetta `7 g`, Burrobirra `2 f`, Cioccorana `2 f`, Sale marino `2 f`, Mantello invernale `5 g`, Calderone `10 g`, Scopa base `30 g`, ecc.
   - Portafoglio ordinato per valore: **Rubini Gringott (`20 g`) → Galeoni (`17 f`) → Falci (`29 z`) → Zellini**.
5. **Bestiario Dual-Versione (Preside)**:
   - **171 creature totali** (`132 W&W` + `39 Grimoire Games`), filtro `Tutti · W&W · Grimoire G.` e switch rapido dentro la scheda tra le due versioni quando un mostro esiste in entrambe.
6. **Avanzamento PF Ennón (Opzione A scelta dal DM)**:
   - `28 PF` base (`8d6`) fino al Lv.3; dal **Lv.4 in poi** `+1d6 + mod. COS` (media `+4 PF`) per livello.

---

## 5. Nomi Canonici PNG (verificati dal DM)

Usare sempre questi nomi esatti nei Riassunti e nelle note:
- `Nyau Nyau` (direttore Gringott), `Beorn Hagrid` (cugino di Hagrid), `Barnaby Seal` (sindaco di Fortloch), `Alasdair Linecaster`, `Angus Amberflask` (oste del Lock Inn / Wulver), `William MacCormick`, `Kenneth McFog` (Libreria delle Nebbie), `Kenzie Kettle-Cackle`, `Agnes Trinket`, `Brodie Peapag`, `Dante Ulimpi`, `Cedric Thornbrush`, `Elara Moonforn`, `Maribel Tuck`, `Dorian Hintwick`, `Rowan Ashwell`, `Justin Thomas`, `Steven Padhold`, `Marcus Solomon`, `Johnny Zucca`, `Chester McKing` (Lo Scacchista), `John Gray`, `Bobby`, `Tavor McFinn`, `Nonome` (pesce parlante), `Artemis Kimber`, `Prof. Porcoguancia`, `Prof. Ranklord`, `Neville Paciocc`, `Newt Scamander`, `Minerva McGranitt`, `Pomona Sprite`, `Irma Pince`, `Madama Chips`.

---

## 6. Cose ancora aperte / Prossimi Passi

1. **Scheda di Cyrus Gryllus Acheta (`p5`)**: ancora al Lv.1 di default — da aggiornare appena l'utente manda la sua scheda cartacea Lv.3.
2. **Pagina 1 di Livia Albano (`p4`)**: mancano PF esatti (stimati `21`), Origine, monete e altezza/peso; inoltre può ancora scegliere **1 trucchetto** (Intelletto Lv.3 = 7 trucchetti + *Politio*).
3. **Oggetti citati nei riassunti non ancora messi negli zaini** (a discrezione del DM):
   - Alexander: *Diario di Steven Padhold*, libro *"De Wulver Magnificentia"*.
   - Robert: *Set di scacchi di Chester McKing*, quaderno appunti politici.
   - Livia: edizione misteriosa delle *Fiabe di Beda il Bardo*, `6 Zellini`.
   - Vikram: sacchettino misterioso di Kenzie, pezzo di scacchiera di Agnes Trinket, pergamena oliata di Beorn, boccetta misteriosa, curry.
   - Condivisi/Party: `7 Galeoni` + Burrobirre del *Lock Inn*, 2 spille dorate a forma di mento, lampada per messaggi segreti, ritaglio di giornale del 7/9/1946 su Tavor McFinn, mazzo di chiavi del *Lock Inn*.
4. **Dettaglio minore**: in `assets/frogs/` manca `card_87.webp` (Thaddeus Thurkell — mancava già tra i 100 file estratti).
5. **Cloud Sync**: dopo un aggiornamento importante di `core.js` (nuove schede/oggetti), ricordare al DM di fare **Area Preside → Ingranaggio → Invia ora (Forza)** se vuole sovrascrivere subito il JSON su Drive con i nuovi default, oppure lasciare che `ensurePartyMigrations()` + timestamp `updated` aggiornino automaticamente i giocatori al primo accesso.
