# Collegamento Grimorio ↔ Foundry VTT (Tavolo TV + LEGO)

Questa guida spiega in **5 minuti** come collegare il grimorio online (GitHub Pages) a Foundry VTT sul tuo portatile collegato in HDMI alla TV, usando un **Firebase Realtime Database gratuito** come ponte istantaneo (zero server da gestire, funziona anche in 4G).

---

## 1. Crea il database gratuito Firebase (3 minuti, una sola volta)

1. Vai su [console.firebase.google.com](https://console.firebase.google.com/) e clicca **Crea un progetto** (es. `ww-tavolo`). Puoi disattivare Google Analytics.
2. Nel menu a sinistra: **Crea (Build) → Realtime Database → Crea database**.
3. Scegli la regione **Europe (europe-west1)** e inizia in **Modalità test** (poi la sistemiamo subito sotto).
4. **Copia l'URL** in alto nel database, sarà simile a:
   ```text
   https://ww-tavolo-default-rtdb.europe-west1.firebasedatabase.app
   ```
5. Vai nella scheda **Regole (Rules)** del Realtime Database, sostituisci tutto con questo (scegli un **codice stanza lungo e segreto**, es. `hogwarts-anno2-x9k2m7`) e clicca **Pubblica**:
   ```json
   {
     "rules": {
       ".read": false,
       ".write": false,
       "ww_table": {
         "hogwarts-anno2-x9k2m7": {
           ".read": true,
           ".write": true
         }
       }
     }
   }
   ```
   *(In questo modo nessuno può leggere o scrivere il resto del database senza conoscere il tuo codice stanza.)*

---

## 2. Installa il modulo su Foundry VTT (portatile del tavolo)

1. Copia l'intera cartella **`foundry-module/ww-foundry-bridge`** dentro la cartella moduli di Foundry:
   ```text
   %LOCALAPPDATA%\FoundryVTT\Data\modules\ww-foundry-bridge
   ```
   *(Per aprirla velocemente su Windows: premi `Win + R`, incolla `%LOCALAPPDATA%\FoundryVTT\Data\modules` e premi Invio.)*
2. Riavvia Foundry VTT.
3. Prima di entrare nel mondo, dalla scheda **Add-on Modules → Install Module**, installa questi moduli gratuiti:
   * **Sequencer** *(obbligatorio per animazioni e suoni sincronizzati)*
   * **JB2A - Jules and Ben's Animated Assets - Free Content** *(libreria gratuita di raggi, fiamme, scudi, esplosioni)*
   * **Monk's Common Display** *(consigliato: nasconde la UI sulla TV)*
   * **Lock View** *(consigliato: blocca lo zoom della mappa alla misura reale delle basette LEGO)*
4. Entra nel tuo mondo **Wands & Wizards**, vai in **Impostazioni → Gestisci Moduli** e attiva:
   * `Wands & Wizards · Console Regia Tavolo`
   * `Sequencer`
   * `JB2A (Free)`
   * *(opzionali)* `Monk's Common Display` e `Lock View`
5. Vai in **Impostazioni → Configura Impostazioni → Wands & Wizards · Console Regia Tavolo** e inserisci:
   * **URL Firebase Realtime Database** *(quello copiato al passo 1)*
   * **Codice Stanza / Tavolo** *(es. `hogwarts-anno2-x9k2m7`)*
   * Clicca **Salva**. Nella finestrella flottante **W&W Regia Tavolo** il pallino diventerà **verde (`● Connesso`)**!

*(Se la Console GM è chiusa, la riapri con l'icona del **cappello da mago** nella barra sinistra dei Token oppure con la pillola `W&W Regia` in basso a destra.)*

---

## 3. Collega i telefoni dei giocatori (1 solo link!)

1. Dopo aver fatto `git push` del grimorio su GitHub Pages, apri il sito del grimorio sul tuo telefono o PC.
2. Clicca l'**ingranaggio (Impostazioni)** in alto a destra e scorri fino a **Tavolo Live · Foundry VTT**.
3. Inserisci gli stessi **URL Firebase** e **Codice Stanza**, poi clicca **Salva & Testa**.
4. Clicca **Copia Link Tavolo** e mandalo sul gruppo WhatsApp del party.
   * *(Nota: se usi anche la sincronizzazione su Google Drive, il pulsante **Copia Link Invito Cloud** ora include in automatico anche i dati del tavolo Foundry — un solo link per tutto!)*
5. Quando i giocatori aprono il link, in alto vedranno **`● Tavolo Live`**:
   * nella scheda **Azioni** comparirà il pulsante **Dichiara** accanto a ogni azione (es. *Movimento*, *Scatto*, *Schivata*…);
   * cliccando **Lancia** su un incantesimo (o **Dichiara al tavolo** dentro la scheda dell'incantesimo), l'azione arriverà istantaneamente nella tua **Console GM**!

---

## 4. Impostare la TV orizzontale (HDMI dal portatile)

1. Crea in Foundry un utente giocatore chiamato **`TV`** (senza password o con password semplice).
2. Sul portatile tieni **Foundry aperto come GM** (Chrome/Edge o app Foundry).
3. Apri una **seconda finestra** del browser in modalità **Incognito** (o un altro profilo), trascinala sulla **TV**, collegati a `http://localhost:30000`, entra come **`TV`** e premi **`F11`** (schermo intero).
4. **Audio senza eco:**
   * Fai **1 click** dentro la finestra sulla TV a inizio sessione (sblocca l'audio del browser).
   * Clicca con il tasto destro sulla scheda del browser GM (o dal Mixer Volume di Windows) e **metti in muto una delle due finestre** per non sentire l'eco.
5. **Prestazioni (se il portatile scalda):**
   * Nella finestra della TV → Impostazioni Foundry → Core: imposta **Maximum Frame Rate = 30** e disattiva **Soft Shadows**.
6. **Precaricamento:** all'inizio della sessione, nella Console GM vai nella tab **Stato** e premi **Precarica Animazioni & Suoni** per evitare ritardi al primo lancio.

---

## 5. Aggiungere suoni e animazioni personalizzate

* **Suoni:** metti i tuoi file `.ogg` (o `.mp3`) in:
  ```text
  %LOCALAPPDATA%\FoundryVTT\Data\modules\ww-foundry-bridge\sounds\
  ```
  I nomi dei file attesi (inclusi i 4 fallback `default_charm.ogg`, `default_curse.ogg`, `default_transfiguration.ogg`, `healing.ogg`) sono elencati in `sounds/README.txt`. Se un file manca, il modulo lo ignora senza errori.
* **Animazioni custom (`.webm`):** mettile in `ww-foundry-bridge/assets/` e in `data/spells-fx.json` aggiungi `"customFile": "modules/ww-foundry-bridge/assets/tuo_effetto.webm"` all'incantesimo desiderato.
* Dopo ogni modifica a `spells-fx.json`, premi **Ricarica FX** nella tab **Stato** della Console GM (senza nemmeno riavviare Foundry!).
