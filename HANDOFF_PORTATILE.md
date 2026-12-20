# Wands & Wizards · Contesto Completo & Handoff per Portatile (Foundry VTT + TV + LEGO)

> **Nota per Antigravity sul portatile:** leggi questo file per avere tutto il contesto della progettazione già fatta sul PC fisso. Tutti i file del grimorio (`v37`) e del modulo Foundry (`foundry-module/ww-foundry-bridge/`) sono già presenti in questa repository.

---

## 1. Setup fisico del tavolo e obiettivo

* **Host Foundry VTT:** portatile principale collegato via **HDMI** a una vecchia TV posizionata in **orizzontale** (usata come mappa di battaglia digitale).
* **Miniature:** minifigure **LEGO** fisiche appoggiate sulla TV. I token digitali (idealmente semplici anelli luminosi colorati) vengono spostati manualmente dal GM sotto le minifigure LEGO.
  * *(Opzione futura discussa, non ancora acquistata: cornice **IR Touch** USB da appoggiare sulla TV + `TouchVTT`/`Material Plane` per spostare i token trascinando i LEGO; il modulo attuale è già compatibile senza modifiche.)*
* **Dispositivi dei giocatori:** i 6 giocatori consultano il **grimorio mobile online** (hostato su **GitHub Pages**, HTML/CSS/JS puro, senza build step) dai propri **telefoni** e dichiarano movimento, azioni o incantesimi.
* **Ruolo del GM (regia):** il GM riceve le dichiarazioni in tempo reale in una **Console GM** dentro Foundry VTT (agganciato a **`dnd5e` + modulo `wands`**), seleziona chi lancia / targhetta il nemico (o clicca la mappa per le aree) e preme **Esegui** → sulla TV partono **animazione + suono sincronizzati** e in chat compare il riepilogo.

### Party (6 personaggi nel grimorio)
1. `p1` — **Vikram Chandalik** (Hufflepuff)
2. `p2` — **Robert Flint** (Hufflepuff)
3. `p3` — **Ennón** (House-elf)
4. `p4` — **Livia Albano** (Ravenclaw)
5. `p5` — **Cyrus Gryllus Acheta** (Slytherin)
6. `p6` — **Alexander Stowok** (Slytherin)

*(Il modulo Foundry riconosce automaticamente i token sulla mappa confrontando nome completo o primo nome senza accenti, es. `Vikram`, `Ennon`, `Livia`.)*

---

## 2. Architettura scelta (Ponte Realtime)

```text
[Telefono Giocatore]         [Firebase RTDB]           [Portatile GM - Foundry]            [TV HDMI]
Grimorio GitHub Pages ──►  REST PUT (HTTPS)     ──►  EventSource SSE (istantaneo)  ──►  Client "TV" (F11)
Clicca "Lancia" o          /ww_table/<room>/queue    - Console GM flottante             - Animazione Sequencer
"Dichiara"                                           - Bip locale + Ping su token       - Suono incantesimo
                                                     - GM clicca "Esegui" / "Mancato"   - Chat / Screen shake
```

* **Perché Firebase Realtime Database (REST + SSE):**
  * **Zero SDK esterni** (né nel grimorio né nel modulo Foundry).
  * Funziona da **GitHub Pages (HTTPS)** senza errori *mixed content* (che invece bloccherebbero chiamate `ws://` verso un IP locale `192.168.x.x`).
  * Funziona sia in Wi-Fi che in 4G, senza configurare router/porte.
  * Completamente indipendente dal backup schede su Google Drive (`drive_cloud_script.gs`), ma il link invito Cloud (`#cloud=...`) include automaticamente anche la configurazione del tavolo Foundry.
* **Perché un Modulo Foundry (e non un System custom):**
  * Scrivere un System da zero comporta manutenzione pesante a ogni aggiornamento di Foundry.
  * Un **Modulo** compatibile con **Foundry v11, v12 e v13** (senza vincoli rigidi sulla versione di `dnd5e`) resta agganciato al mondo `wands-and-wizard` esistente (sul PC fisso era Foundry `11.315`, `dnd5e 2.4.1`, modulo `wands 0.10.0`).

---

## 3. File già creati e modificati in questa repository (`v37`)

### Lato Grimorio Mobile
* **`js/foundry-bridge.js`** *(nuovo)* — espone `window.FoundryBridge`: configurazione (`dbUrl`, `room`) in `localStorage` (`ww_foundry_bridge_v1`), `sendAction()` via Firebase REST `PUT`, `testConnection()`, `buildInviteUrl()`.
* **`js/app.js`** *(modificato)*:
  * Gestione hash **`#foundry=<base64>`** e supporto a `cfg.foundry` dentro **`#cloud=<base64>`** (un solo link WhatsApp per collegare sia Drive che Foundry).
  * Nuova sezione **Tavolo Live · Foundry VTT** nel modale Impostazioni (*Salva & Testa*, *Copia Link Tavolo*).
  * Indicatore verde **`● Tavolo Live`** nella topbar quando connesso.
* **`js/views-player.js`** & **`js/ui.js`** *(modificati)*:
  * `castSpell()` invia automaticamente l'incantesimo alla Console GM (inclusi i trucchetti).
  * Nella scheda dettaglio incantesimo (`spellDetailModal`) c'è sia **Lancia** (scala slot + invia) sia **Dichiara al tavolo** (invia senza scalare slot).
  * Nella tab **Azioni** (Azione, Bonus, Reazione, Movimento) compare il bottone **Dichiara** accanto a ogni azione quando il tavolo è collegato.
* **`index.html`** & **`css/style.css`** *(modificati)* — caricato `js/foundry-bridge.js?v=37`, cache-busting aggiornato a `v37`, aggiunto stile `.foundry-dot`.

### Lato Modulo Foundry VTT
Cartella pronta da copiare: **`foundry-module/ww-foundry-bridge/`**
* **`module.json`** — ID `ww-foundry-bridge`, compatibilità `minimum: "11"`, `verified: "13"`, moduli consigliati (`sequencer`, `JB2A_DnD5e`, `monks-common-display`, `LockView`).
* **`scripts/main.js`** — modulo ES self-contained (compatibile v11/v12/v13, sia `controls` Array che Object):
  * Listener **Firebase SSE** (`EventSource`) con riconnessione automatica.
  * **Console GM flottante e trascinabile** (3 tab: **Coda**, **Rapido** per PNG/voce + *Ferma FX Persistenti*, **Stato** con diagnostica `Sequencer`/`JB2A`, *Ricarica FX* e *Precarica Animazioni & Suoni*).
  * Pulsanti per ogni card ricevuta: **`Ping`**, **`Esegui`**, **`Mancato`**, **`Solo Chat`**, **`✕` (Scarta)**.
  * **Mirino nativo su canvas PIXI** per incantesimi `aoe` / `cone` o quando non ci sono bersagli selezionati (nessuna dipendenza da `Portal`/`Warp Gate`).
  * Fallback automatico: se `Sequencer` o `JB2A` non sono ancora installati, fa comunque ping, chat card e audio senza errori.
* **`styles/console.css`** — tema scuro/oro coerente con il grimorio.
* **`data/spells-fx.json`** — **30 incantesimi iconici** mappati sui nomi esatti di `data/spells.js` (`Expelliarmus`, `Stupeficium`, `Protego`, `Protego Maxima`, `Protego Totalum`, `Lumos/Nox`, `Lumos Maxima`, `Incendio`, `Incendio Glacia`, `Bombarda`, `Confringo`, `Reducto`, `Aguamenti`, `Accio`, `Depulso`, `Diffindo`, `Sectumsempra`, `Wingardium Leviosa`, `Petrificus Totalus`, `Incarceramus`, `Impedimenta`, `Finite Incantatem`, `Epismendo`, `Expecto Patronum`, `Avada Kedavra`, `Crucio`, `Rictusempra`, `Flipendo`, `Alohomora`, `Arresto Momentum`) + **fallback per tutte e 5 le scuole** (`Charm`, `Curse`, `Transfiguration`, `Healing`, `Divination`) + animazioni base per `move`/`action`.
* **`sounds/README.txt`** — elenco dei nomi file `.ogg`/`.mp3` opzionali da inserire in `sounds/` (i file mancanti vengono ignorati silenziosamente).

### Guida utente
* **`FOUNDRY_SETUP.md`** — guida passo-passo per creare il progetto Firebase, impostare le regole di sicurezza, installare i moduli e configurare la TV HDMI.

---

## 4. Checklist operativa da fare sul portatile

1. **Scaricare/aggiornare la repo** sul portatile (`git clone` o `git pull`) e verificare che sul repo remoto sia stato fatto `git push` della `v37`.
2. **Copiare il modulo in Foundry** (PowerShell):
   ```powershell
   Copy-Item -Recurse -Force ".\foundry-module\ww-foundry-bridge" "$env:LOCALAPPDATA\FoundryVTT\Data\modules\ww-foundry-bridge"
   ```
   *(Verificare prima il `dataPath` reale in `%LOCALAPPDATA%\FoundryVTT\Config\options.json` se Foundry è installato in un percorso diverso.)*
3. **Installare i moduli gratuiti in Foundry:**
   * `Sequencer` *(necessario per animazioni/suoni sincronizzati)*
   * `JB2A - Jules and Ben's Animated Assets - Free Content` (`JB2A_DnD5e`)
   * `Monk's Common Display` *(pulisce la TV dalla UI)*
   * `Lock View` *(blocca zoom/griglia per le basette LEGO)*
4. **Creare Firebase Realtime Database** (regione `europe-west1`) e incollare le regole di sicurezza da `FOUNDRY_SETUP.md` con un codice stanza segreto (es. `hogwarts-anno2-x9k2m7`).
5. **Collegare Foundry e Grimorio:**
   * In Foundry → *Impostazioni Modulo → Wands & Wizards · Console Regia Tavolo*: inserire URL Firebase + Codice Stanza → verificare pallino verde `● Connesso`.
   * Nel Grimorio online → *Ingranaggio → Tavolo Live · Foundry VTT*: inserire gli stessi URL + Codice Stanza → *Salva & Testa* → *Copia Link Tavolo* (o *Copia Link Invito Cloud*) e inviarlo ai giocatori.
6. **Impostare la TV HDMI:**
   * Browser 1 (portatile): GM.
   * Browser 2 (finestra Incognito trascinata sulla TV): utente `TV` su `http://localhost:30000` in `F11`.
   * Fare **1 click sulla TV** a inizio sessione per sbloccare l'autoplay audio del browser; **mutare una delle due finestre** per evitare l'eco.
   * Sulla TV impostare `Max FPS = 30` e disattivare `Soft Shadows` se il portatile scalda.
   * Cliccare **Precarica Animazioni & Suoni** nella tab *Stato* della Console GM prima del combattimento.
7. **Opzionale — Aggiungere suoni custom:** inserire i file `.ogg`/`.mp3` (almeno i 4 fallback `default_charm.ogg`, `default_curse.ogg`, `default_transfiguration.ogg`, `healing.ogg`) dentro `ww-foundry-bridge/sounds/`.

---

## 5. Limiti e accorgimenti noti

* **Autoplay audio bloccato dai browser:** serve sempre 1 click nella finestra della TV a inizio sessione.
* **Eco audio con TV in HDMI:** due finestre Foundry aperte sullo stesso PC riproducono l'audio due volte → mutare il tab GM o il tab TV dal browser/mixer Windows.
* **Prestazioni 2 schermi:** animazioni `.webm` + luci dinamiche su 2 istanze Foundry possono pesare su portatili datati → 30 FPS e niente *Soft Shadows* sulla TV.
* **Backup in sessione:** se un giocatore ha il telefono scarico o preferisce parlare a voce, il GM può lanciare qualsiasi incantesimo dalla tab **Rapido** della Console GM.
* **Stato verifica codice:** i JSON (`module.json`, `spells-fx.json`) sono stati validati e tutti i 30 incantesimi corrispondono esattamente a `data/spells.js`. Resta da fare il test live end-to-end sul portatile con Firebase + Foundry aperti.

---

## 6. Messaggio pronto per Antigravity sul portatile

Quando apri Antigravity sul portatile dentro questa cartella, puoi incollare semplicemente:

> Leggi `HANDOFF_PORTATILE.md` e `FOUNDRY_SETUP.md`: controlla la mia installazione locale di Foundry su questo portatile, copia il modulo `ww-foundry-bridge` nella cartella `Data/modules`, e guidami passo-passo a collegare Firebase, testare un incantesimo dal telefono alla TV e aggiungere i primi suoni.
