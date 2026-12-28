/* =========================================================
   app.js — Profili (6 giocatori + Preside), Password obbligatorie,
            Navigazione mobile, Backup/Export/Import JSON
   ========================================================= */
(function () {
  'use strict';

  const { esc, HOUSE_STYLE, HOUSE_COLORS, Store, defaultState, STYLES } = window.WW;
  const { toast, openModal, closeModal, openDiceModal, downloadJSON } = window.UI;
  const I = window.ICONS;

  const PLAYER_TABS = [
    { id: 'sheet', ic: I.sheet(), label: 'Scheda' },
    { id: 'actions', ic: I.actions(), label: 'Azioni' },
    { id: 'spells', ic: I.spells(), label: 'Magie' },
    { id: 'bag', ic: I.bag(), label: 'Zaino' },
    { id: 'rules', ic: I.rules(), label: 'Manuale' },
  ];

  const GM_TABS = [
    { id: 'party', ic: I.party(), label: 'Party' },
    { id: 'combat', ic: I.combat(), label: 'Duello' },
    { id: 'bestiary', ic: I.bestiary(), label: 'Mostri' },
    { id: 'gmnotes', ic: I.notes(), label: 'Note' },
    { id: 'rules', ic: I.rules(), label: 'Manuale' },
  ];

  const App = {
    state: Store.load() || defaultState(),
    tab: 'sheet',

    init() {
      if (!this.state.players || this.state.players.length < 6) {
        const def = defaultState();
        this.state.players = this.state.players || [];
        while (this.state.players.length < 6) this.state.players.push(def.players[this.state.players.length]);
      }
      if (!this.state.gm) this.state.gm = defaultState().gm;
      this.ensurePartyMigrations();

      const fab = document.getElementById('diceFab');
      fab.innerHTML = I.dice();
      fab.onclick = () => openDiceModal();
      this.checkImportHash();
      this.render();
      if (window.FoundryBridge?.isConnected?.()) {
        window.FoundryBridge.startTokensSync();
      }
      if (this.hasCloudConfig() && this.state.cloud?.autoSync !== false) {
        this.cloudPull(true);
      }
    },

    ensurePartyMigrations() {
      const def = defaultState();
      const free = window.WW.FREE_SPELLS || [];
      this.state.gm = this.state.gm || defaultState().gm;
      if (!this.state.gm.garmun || !this.state.gm.garmun.char) {
        this.state.gm.garmun = window.WW.newGarmunPlayer();
      } else {
        const gc = this.state.gm.garmun.char;
        gc.isBoss = true;
        gc.autoApproveFoundry = true;
        gc.spells = gc.spells || { known: [], fav: [] };
        if (!gc.spells.known.includes('Revelio')) gc.spells.known.push('Revelio');
        if (!gc.spells.known.includes('Oppugno Patronum')) gc.spells.known.push('Oppugno Patronum');
      }
      this.state.players.forEach(p => {
        const dpl = def.players.find(x => x.id === p.id);
        const c = p.char;
        c.spells = c.spells || { known: [], fav: [] };
        free.forEach(sp => { if (!c.spells.known.includes(sp)) c.spells.known.push(sp); });
        // Assicura Pacchetto Studente Standard nello zaino
        c.inventory = c.inventory || [];
        const hasPack = c.inventory.some(i => /pacchetto studente/i.test(i.name));
        if (!hasPack && dpl) {
          const defPack = dpl.char.inventory.find(i => /pacchetto studente/i.test(i.name));
          if (defPack) {
            c.inventory = c.inventory.filter(i => i.name !== 'Zaino scolastico');
            c.inventory.push({ ...defPack });
          }
        } else {
          c.inventory.forEach(i => {
            if (/pacchetto studente/i.test(i.name)) {
              i.img = 'assets/gear/pacchetto_studente_standard.webp';
              i.w = 13.4;
            }
          });
        }
        // Assicura Talenti strutturati se mancanti
        if (!Array.isArray(c.talents) && dpl?.char?.talents) {
          c.talents = dpl.char.talents.map(t => ({ ...t }));
        }
        // Assicura Metamagia di default se non ancora inizializzata
        if (!Array.isArray(c.metamagic) && dpl?.char?.metamagic) {
          c.metamagic = [...dpl.char.metamagic];
        }
        // Assicura Cesura Anima-Corpo su Robert Flint (p2)
        if (p.id === 'p2' || /robert flint/i.test(c.name || '')) {
          c.hasCesura = true;
          if (typeof c.cesuraActive !== 'boolean') c.cesuraActive = false;
        }
        // Sincronizza inversione Liuto <-> Violino su qualsiasi inventario (anche da Cloud)
        c.inventory.forEach(i => {
          if (/^liuto di beda/i.test(i.name || '')) {
            i.note = 'Ricongiunge anime ai corpi o le imprigiona (1/riposo lungo)';
            i.desc = 'Antico liuto probabilmente appartenuto a Beda il Bardo; si sospetta sia un "Vessillo dell\'Anima". Con 1 azione (1 volta per riposo lungo), scegli uno spirito o un\'anima separata dal corpo entro 9 metri:\n• Ricongiungimento: se consenziente o indebolita, l\'anima viene guidata di nuovo nel proprio corpo (ricongiunge la Cesura di Robert, stabilizza a 0 PF o termina possessioni/separazioni).\n• Prigionia: un\'entità spirituale ostile deve superare un TS su Carisma (CD 13 o tua CD Incantesimi) o restare sigillata nella cassa armonica per 1 ora.';
          } else if (/^violino di beda/i.test(i.name || '')) {
            i.note = 'Ammalia persone e creature (TS SAG CD 13, 1/riposo lungo)';
            i.desc = 'Antico violino probabilmente appartenuto a Beda il Bardo; si sospetta sia un "Vessillo dell\'Anima". Con 1 azione puoi suonare una melodia incantata udibile entro 9 metri: fino a 3 creature o esseri a tua scelta devono superare un Tiro Salvezza su Saggezza (CD 13 o tua CD Incantesimi se superiore) o restare Affascinati per 1 minuto (ripetono il TS se subiscono danni o se attaccati dai tuoi alleati). Ricarica: riposo lungo.';
          } else if (/^salinzucca/i.test(i.name || '')) {
            i.desc = 'Zucca di vetro donata da Brodie Peapag che racchiude un Hinkypunk dotato di coscienza. Versando una presa di sale marino al suo interno, l\'Hinkypunk si ridesta e può interagire, parlare e fare luce con la sua lanterna solo per una manciata di minuti prima di tornare a dormire.';
          }
        });
        // Assicura Profezia di Fortloch nello zaino di Cyrus (p5)
        if (p.id === 'p5') {
          const existingProph = c.inventory.find(i => /profezia (del wulver|di fortloch)/i.test(i.name || ''));
          if (existingProph) {
            existingProph.name = 'Profezia di Fortloch';
            existingProph.img = 'assets/gear/profezia_fortloch.webp';
            if (!existingProph.w) existingProph.w = 0.1;
          } else {
            const defProph = dpl?.char?.inventory?.find(i => /profezia di fortloch/i.test(i.name || ''));
            if (defProph) c.inventory.push({ ...defProph });
          }
        }
        // Assicura i nuovi oggetti/libri ufficiali anche su zaini già salvati in locale/Cloud
        const ensureItem = (rx) => {
          const defIt = dpl?.char?.inventory?.find(i => rx.test(i.name || ''));
          if (!defIt) return;
          const hit = c.inventory.find(i => rx.test(i.name || ''));
          if (!hit) {
            c.inventory.push({ ...defIt });
          } else {
            if (defIt.img) hit.img = defIt.img;
            if (defIt.pdf && !hit.pdf) hit.pdf = defIt.pdf;
          }
        };
        if (p.id === 'p1') ensureItem(/spezie indiane/i);
        if (p.id === 'p4') ensureItem(/fiabe di beda/i);
        if (p.id === 'p6') {
          ensureItem(/de wulver magnificentia/i);
          ensureItem(/diario.*padhold|steven padhold/i);
        }
        // Forza cache-bust (?v=2) sulle immagini scontornate trasparenti anche su salvataggi precedenti
        const refreshedImgs = [
          [/spezie indiane/i, 'assets/gear/spezie_indiane.webp?v=2'],
          [/chiav.*biblioteca/i, 'assets/gear/chiavi_biblioteca.webp'],
          [/cioccoran|carte dei maghi|figurin/i, 'assets/gear/figurine_cioccorane.webp?v=2'],
          [/squam.*basilisc/i, 'assets/gear/squama_basilisco.webp'],
          [/oracolo lunare/i, 'assets/gear/oracolo_lunare.webp?v=2'],
          [/whisky incendiario|firewhisky/i, 'assets/gear/whisky_incendiario.webp'],
          [/fiabe di beda/i, 'assets/gear/fiabe_beda_bardo.webp?v=2'],
          [/de wulver magnificentia/i, 'assets/gear/de_wulver_magnificentia.webp?v=2'],
          [/diario.*padhold|steven padhold/i, 'assets/gear/diario_steven_padhold.webp?v=2'],
        ];
        c.inventory.forEach(i => {
          for (const [rx, imgPath] of refreshedImgs) {
            if (rx.test(i.name || '')) { i.img = imgPath; break; }
          }
        });
        // Aggiorna pesi realistici per gli oggetti noti
        const weightMap = [
          [/^bacchetta$/i, 0.2],
          [/carte dei maghi|cioccoran/i, 0.05],
          [/deluminatore/i, 0.3],
          [/^liuto di beda/i, 2],
          [/^violino di beda/i, 1.5],
          [/^strofilampada/i, 1.5],
          [/^salinzucca/i, 4],
          [/folletto della cornovaglia/i, 1.5],
          [/anello misterioso/i, 0.05],
          [/profezia di fortloch/i, 0.1],
          [/^piuma$/i, 0.05],
        ];
        c.inventory.forEach(i => {
          if (i.img && /^assets\/potions\/.*\.(png|svg)$/i.test(i.img)) {
            delete i.img; // lascia risolvere dinamicamente al nuovo .webp tramite potionImage()
          }
          for (const [rx, w] of weightMap) {
            if (rx.test(i.name || '')) { i.w = w; break; }
          }
        });
        // Assicura Famigli di default (e pulizia Elfo Domestico per Ennón)
        const defPets = window.WW.DEFAULT_PETS || {};
        if (p.id === 'p3' || c.house === 'House-elf') {
          c.wand = null;
          c.school = '';
          c.spec = '';
          c.pet = '';
          c.petData = null;
        } else if (defPets[p.id] && !c.petData) {
          c.petData = JSON.parse(JSON.stringify(defPets[p.id]));
          if (!c.pet) c.pet = c.petData.name;
        }
        // Migra eventuali vecchi path assets/.../*.png -> .webp da salvataggi/Cloud
        const toWebp = (u) => (typeof u === 'string' && /^assets\//.test(u)) ? u.replace(/\.png(\?|$)/i, '.webp$1') : u;
        if (c.portrait) c.portrait = toWebp(c.portrait);
        if (c.portraitFull) c.portraitFull = toWebp(c.portraitFull);
        if (c.history) Object.keys(c.history).forEach(k => { c.history[k] = toWebp(c.history[k]); });
        if (c.wand?.img) c.wand.img = toWebp(c.wand.img);
        if (c.petData?.img) c.petData.img = toWebp(c.petData.img);
        (c.inventory || []).forEach(i => { if (i.img) i.img = toWebp(i.img); });
      });
    },

    hasCloudConfig() {
      const c = this.state.cloud || {};
      return !!((c.driveUrl && c.token) || (c.binId && c.apiKey));
    },

    checkImportHash() {
      const h = window.location.hash || '';
      if (h.startsWith('#foundry=')) {
        try {
          const b64 = decodeURIComponent(h.slice(9));
          const json = decodeURIComponent(escape(atob(b64)));
          const cfg = JSON.parse(json);
          if (cfg && cfg.dbUrl && cfg.room && window.FoundryBridge) {
            window.FoundryBridge.setConfig(cfg);
            toast('Tavolo Foundry collegato! Ora puoi dichiarare le azioni.');
          }
          history.replaceState(null, '', window.location.pathname + window.location.search);
        } catch (e) { console.error(e); }
        return;
      }
      if (h.startsWith('#cloud=')) {
        try {
          const b64 = decodeURIComponent(h.slice(7));
          const json = decodeURIComponent(escape(atob(b64)));
          const cfg = JSON.parse(json);
          if (cfg && (cfg.driveUrl || cfg.binId || cfg.foundry)) {
            this.state.cloud = { ...(this.state.cloud || {}), ...cfg, autoSync: true };
            if (cfg.foundry?.dbUrl && cfg.foundry?.room && window.FoundryBridge) {
              window.FoundryBridge.setConfig(cfg.foundry);
            }
            Store.save(this.state);
            toast(cfg.foundry ? 'Cloud e Tavolo Foundry collegati!' : 'Cloud collegato! Sincronizzazione automatica attiva.');
          }
          history.replaceState(null, '', window.location.pathname + window.location.search);
        } catch (e) { console.error(e); }
        return;
      }
      if (!h.startsWith('#import=')) return;
      try {
        const b64 = decodeURIComponent(h.slice(8));
        const json = decodeURIComponent(escape(atob(b64)));
        const data = JSON.parse(json);
        if (data && data.pid && data.char) {
          const target = this.state.players.find(p => p.id === data.pid);
          if (target && confirm(`Importare la scheda aggiornata di "${data.char.name || target.label}"?`)) {
            target.char = { ...target.char, ...data.char };
            if (data.char.name) target.label = data.char.name;
            this.save(false);
            toast(`Scheda di ${target.label} aggiornata!`);
          }
        }
        history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (e) { console.error(e); }
    },

    _syncTimer: null,
    _syncRev: 0,
    _fullSyncPending: false,
    _inFlightPush: false,

    save(rerender = true, syncCloud = true, fullSync = false) {
      this._syncRev++;
      if (fullSync) this._fullSyncPending = true;
      const p = this.currentPlayer();
      if (p && p.char) p.char.updated = Date.now();
      Store.save(this.state);
      if (rerender) this.render();
      if (p && p.char && !window.FoundryBridge?._applyingRemote && window.FoundryBridge?.isConnected?.()) {
        window.FoundryBridge.scheduleTokenPush(p);
      }
      if (syncCloud && this.hasCloudConfig() && this.state.cloud?.autoSync !== false) {
        this.scheduleCloudSync();
      }
    },

    scheduleCloudSync() {
      clearTimeout(this._syncTimer);
      this._syncTimer = setTimeout(() => {
        this.cloudPush(true);
      }, 1200);
    },

    _mergeRemoteState(remoteState, myRev) {
      if (!remoteState?.players) return false;
      // Se l'utente ha fatto nuove modifiche mentre la richiesta era in volo, non sovrascrivere!
      if (myRev != null && this._syncRev !== myRev) return false;
      const localPlayers = this.state.players || [];
      const mergedPlayers = remoteState.players.map(rpl => {
        const lpl = localPlayers.find(x => x.id === rpl.id);
        if (lpl?.char && rpl?.char && (lpl.char.updated || 0) >= (rpl.char.updated || 0)) {
          return lpl;
        }
        return rpl;
      });
      this.state = { ...remoteState, players: mergedPlayers, cloud: this.state.cloud, current: this.state.current };
      this.ensurePartyMigrations();
      Store.save(this.state);
      return true;
    },

    async cloudPush(silent = false, force = false) {
      const cfg = this.state.cloud || {};
      if (!this.hasCloudConfig()) {
        if (!silent) toast('Configura prima Google Drive o JSONBin.');
        return;
      }
      if (this._inFlightPush && silent) {
        this.scheduleCloudSync();
        return;
      }
      this._inFlightPush = true;
      const myRev = this._syncRev;
      const needFull = force || this._fullSyncPending || this.state.current === 'gm';
      try {
        if (cfg.driveUrl && cfg.token) {
          const p = this.currentPlayer();
          const isPlayerOnly = !needFull && p && this.state.current !== 'gm';
          const payload = isPlayerOnly
            ? { token: cfg.token, mode: 'player', pid: p.id, char: p.char }
            : { token: cfg.token, mode: 'full', force: !!force, state: { ...this.state, current: null, cloud: undefined } };
          const res = await fetch(cfg.driveUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (!data.ok) {
            if (!silent) toast('Errore Drive: ' + (data.error || res.status));
            return;
          }
          if (this._syncRev === myRev) {
            this._fullSyncPending = false;
            this._mergeRemoteState(data.state, myRev);
          } else if (silent) {
            // Ci sono state nuove modifiche durante l'invio: ripianifica un push aggiornato
            this.scheduleCloudSync();
          }
          if (!silent) toast('Salvato su Google Drive (con backup storico).');
          return;
        }
        if (cfg.binId && cfg.apiKey) {
          const res = await fetch(`https://api.jsonbin.io/v3/b/${cfg.binId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'X-Master-Key': cfg.apiKey },
            body: JSON.stringify({ ...this.state, current: null }),
          });
          if (this._syncRev === myRev) this._fullSyncPending = false;
          if (!silent) toast(res.ok ? 'Campagna salvata su JSONBin.' : 'Errore Cloud: ' + res.status);
        }
      } catch (e) {
        console.error(e);
        if (!silent) toast('Errore di rete durante il salvataggio Cloud.');
      } finally {
        this._inFlightPush = false;
      }
    },

    async cloudPull(silent = false) {
      const cfg = this.state.cloud || {};
      if (!this.hasCloudConfig()) {
        if (!silent) toast('Configura prima Google Drive o JSONBin.');
        return;
      }
      const myRev = this._syncRev;
      try {
        if (cfg.driveUrl && cfg.token) {
          const sep = cfg.driveUrl.includes('?') ? '&' : '?';
          const res = await fetch(`${cfg.driveUrl}${sep}token=${encodeURIComponent(cfg.token)}`);
          const data = await res.json();
          if (!data.ok) {
            if (!silent) toast('Errore Drive: ' + (data.error || res.status));
            return;
          }
          if (data.state?.players) {
            const applied = this._mergeRemoteState(data.state, myRev);
            if (applied) this.render();
            if (!silent) toast(applied ? 'Schede aggiornate da Google Drive.' : 'Modifiche locali più recenti mantenute.');
          } else if (!silent) {
            toast('Nessun salvataggio ancora presente su Drive. Premi "Invia ora" dal Preside.');
          }
          return;
        }
        if (cfg.binId && cfg.apiKey) {
          const res = await fetch(`https://api.jsonbin.io/v3/b/${cfg.binId}/latest`, {
            headers: { 'X-Master-Key': cfg.apiKey },
          });
          if (!res.ok) { if (!silent) toast('Errore Cloud: ' + res.status); return; }
          const data = await res.json();
          if (data.record?.players) {
            this.state = { ...data.record, cloud: this.state.cloud, current: this.state.current };
            Store.save(this.state);
            this.render();
            if (!silent) toast('Campagna aggiornata da JSONBin.');
          }
        }
      } catch (e) {
        console.error(e);
        if (!silent) toast('Errore di rete durante la lettura Cloud.');
      }
    },

    currentPlayer() {
      if (!this.state.current || this.state.current === 'gm') return null;
      if (this.state.current === 'garmun') return this.state.gm?.garmun || null;
      return this.state.players.find(p => p.id === this.state.current) || null;
    },

    currentName() {
      if (this.state.current === 'gm') return 'Preside';
      const p = this.currentPlayer();
      return p ? (p.char.name || p.label) : '';
    },

    openProfile(id, skipPin = false) {
      const target = id === 'gm'
        ? this.state.gm
        : (id === 'garmun' ? this.state.gm?.garmun : this.state.players.find(p => p.id === id));
      if (!target) return;
      if (!skipPin && target.pin) {
        openModal({
          title: 'Parola d\'Ordine Richiesta',
          body: `<label class="f">Inserisci la password per accedere
            <input id="pinIn" type="password" autocomplete="current-password" placeholder="Password" autofocus>
          </label>`,
          foot: '<button class="btn house block" id="pinGo">Entra</button>',
          onMount: (m) => {
            const inp = m.querySelector('#pinIn');
            setTimeout(() => inp.focus(), 50);
            const go = () => {
              if (inp.value.trim() === target.pin) {
                closeModal();
                this._enterProfile(id);
              } else {
                toast('Parola d\'ordine errata.');
                inp.select();
              }
            };
            m.querySelector('#pinGo').onclick = go;
            inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
          },
        });
        return;
      }
      this._enterProfile(id);
    },

    _enterProfile(id) {
      this.state.current = id;
      this.tab = id === 'gm' ? 'party' : 'sheet';
      this.save();
      if (id && id !== 'gm') {
        window.FoundryBridge?.ensurePlayerPublished?.(this.currentPlayer());
      }
    },

    logout() {
      this.state.current = null;
      this.save();
    },

    applyTheme() {
      const cls = ['h-gryffindor', 'h-slytherin', 'h-ravenclaw', 'h-hufflepuff', 'h-elf', 'h-beauxbatons', 'h-durmstrang', 'h-ilvermorny', 'h-gm'];
      document.body.classList.remove(...cls, 'no-tabs', 'cesura-mode');
      if (!this.state.current) {
        document.body.classList.add('no-tabs');
        return;
      }
      if (this.state.current === 'gm') {
        document.body.classList.add('h-gm');
        return;
      }
      const p = this.currentPlayer();
      const hs = p && HOUSE_STYLE[p.char.house];
      document.body.classList.add(hs ? hs.cls : (p?.color || 'h-gryffindor'));
      if (p?.char?.cesuraActive && (p.char.hasCesura || /robert flint/i.test(p.char.name || ''))) {
        document.body.classList.add('cesura-mode');
      }
    },

    render() {
      this.applyTheme();
      window.FoundryBridge?.refreshTurnBanner?.();
      const top = document.getElementById('topbar');
      const view = document.getElementById('view');
      const bar = document.getElementById('tabbar');

      if (!this.state.current) {
        if (this.hallView === 'summaries') {
          top.innerHTML = `
            <div class="crest">${I.rules()}</div>
            <div class="title">
              <b>Riassunti della Campagna</b>
              <span>Cronache · Anno I &amp; Anno II</span>
            </div>
            <button class="iconbtn" id="backHallBtn" title="Torna alla Sala Grande">${I.users()}</button>
          `;
          top.querySelector('#backHallBtn').onclick = () => { this.hallView = null; this.render(); };
          bar.innerHTML = '';
          window.ViewsRef.renderSummaries(view, this);
          return;
        }
        top.innerHTML = `
          <div class="crest">${I.wand()}</div>
          <div class="title">
            <b>Wands &amp; Wizards</b>
            <span>Grimorio del Party · Quinta Edizione</span>
          </div>
          <button class="iconbtn" id="settingsBtn" title="Backup e Impostazioni">${I.settings()}</button>
        `;
        top.querySelector('#settingsBtn').onclick = () => this.openSettingsModal();
        bar.innerHTML = '';
        this.renderHall(view);
        return;
      }

      const isGM = this.state.current === 'gm';
      const p = this.currentPlayer();
      const hs = p && HOUSE_STYLE[p.char.house];
      const crest = isGM ? I.gm() : (hs ? esc(hs.abbr) : I.wand());
      const title = isGM ? 'Area Preside (GM)' : (p.char.name || p.label);
      const sub = isGM
        ? (this.state.gm.session || 'Gestione della Campagna')
        : `${hs ? hs.it + ' · ' : ''}${(STYLES[p.char.style] || STYLES.willpower).it} Lv.${p.char.level || 1}`;

      const foundryOn = !!window.FoundryBridge?.isConnected();
      const isBossSheet = this.state.current === 'garmun';
      top.innerHTML = `
        <div class="crest">${crest}</div>
        <div class="title">
          <b>${esc(title)}</b>
          <span>${esc(sub)}${foundryOn ? ' <span class="foundry-dot" title="Collegato al tavolo Foundry">● Tavolo Live</span>' : ''}</span>
        </div>
        <button class="iconbtn" id="profilePinBtn" title="Password e Backup">${I.lock()}</button>
        <button class="iconbtn" id="switchBtn" title="${isBossSheet ? 'Torna all\'Area Preside' : 'Cambia profilo'}">${isBossSheet ? I.gm() : I.users()}</button>
      `;
      top.querySelector('#switchBtn').onclick = () => isBossSheet ? this._enterProfile('gm') : this.logout();
      top.querySelector('#profilePinBtn').onclick = () => this.openSettingsModal();

      const tabs = isGM ? GM_TABS : PLAYER_TABS;
      bar.innerHTML = tabs.map(t => `
        <button class="${this.tab === t.id ? 'active' : ''}" data-tab="${t.id}">
          <span class="ic">${t.ic}</span>
          <span>${t.label}</span>
        </button>`).join('');
      bar.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
        this.tab = b.dataset.tab;
        window.scrollTo({ top: 0, behavior: 'instant' });
        this.render();
      });

      if (this.tab === 'rules') window.ViewsRef.renderRules(view, this);
      else if (isGM) {
        if (this.tab === 'party') window.ViewsGM.renderParty(view, this);
        else if (this.tab === 'combat') window.ViewsGM.renderCombat(view, this);
        else if (this.tab === 'bestiary') window.ViewsGM.renderBestiary(view, this);
        else if (this.tab === 'gmnotes') window.ViewsGM.renderGmNotes(view, this);
      } else {
        if (this.tab === 'sheet') window.ViewsPlayer.renderSheet(view, this);
        else if (this.tab === 'actions') window.ViewsPlayer.renderActions(view, this);
        else if (this.tab === 'spells') window.ViewsPlayer.renderSpells(view, this);
        else if (this.tab === 'bag') window.ViewsPlayer.renderBag(view, this);
      }
    },

    renderHall(root) {
      const players = this.state.players || [];
      root.innerHTML = `
        <div class="hall-title">
          <h1>Sala Grande</h1>
          <p>Seleziona la tua area personale o accedi come Preside</p>
        </div>

        <div class="profiles">
          <div class="pcard gm" data-open="gm">
            <div class="av">${I.gm()}</div>
            <div>
              <b>Area Preside (GM)</b>
              <span>Panoramica party, duello, bestiario, incontri e diario</span>
            </div>
            ${this.state.gm.pin ? `<span class="lock">${I.lock()}</span>` : ''}
          </div>

          <div class="pcard gm chron-hall-card" id="openSummariesHall">
            <div class="av">${I.rules()}</div>
            <div>
              <b>Riassunti della Campagna</b>
              <span>Cronache complete in formato racconto · Anno I e Anno II</span>
            </div>
          </div>

          ${players.map(p => {
            const c = p.char;
            const hs = HOUSE_STYLE[c.house];
            const bg = HOUSE_COLORS[hs ? hs.cls : p.color] || HOUSE_COLORS[''];
            const isGhost = !!c.cesuraActive && (c.hasCesura || /robert flint/i.test(c.name || ''));
            const portraitSrc = isGhost ? 'assets/portraits/anno_2_face/robert_ghost.webp?v=23' : c.portrait;
            const av = portraitSrc
              ? `<img src="${esc(portraitSrc)}" alt="${esc(c.name || p.label)}">`
              : (hs ? `<span style="font-family:var(--font-deco);font-weight:700">${esc(hs.abbr)}</span>` : I.wand());
            return `
              <div class="pcard ${isGhost ? 'ghost-card' : ''}" style="--pc:${bg}" data-open="${p.id}">
                ${c.house ? `<span class="crest-badge">${I.houseCrest(c.house)}</span>` : ''}
                ${p.pin ? `<span class="lock">${I.lock()}</span>` : ''}
                <div class="av">${av}</div>
                <b>${esc(c.name || p.label)}</b>
                <span>${hs ? esc(hs.it) : 'Studente'}</span>
                <span class="small muted">Lv.${c.level || 1} · PF ${c.hp.cur}/${c.hp.max}</span>
              </div>`;
          }).join('')}
        </div>

        <div class="spacer"></div>
        <section class="card dark">
          <div class="small muted center">
            Ogni area è protetta da parola d'ordine. I dati vengono salvati localmente; usa l'icona ingranaggio in alto per esportare o importare il backup JSON.
          </div>
        </section>
      `;

      root.querySelectorAll('[data-open]').forEach(el => el.onclick = () => this.openProfile(el.dataset.open));
      const sumCard = root.querySelector('#openSummariesHall');
      if (sumCard) sumCard.onclick = () => { this.hallView = 'summaries'; window.scrollTo({ top: 0, behavior: 'instant' }); this.render(); };
    },

    openSettingsModal() {
      const cur = this.state.current;
      const target = cur === 'gm' ? this.state.gm : this.currentPlayer();
      const cloud = this.state.cloud || { binId: '', apiKey: '' };
      const fCfg = window.FoundryBridge?.getConfig?.() || { dbUrl: '', room: '' };
      openModal({
        title: 'Sicurezza, Condivisione & Cloud',
        body: `
          ${target ? `
            <label class="f">Password per questa area (lascia vuoto per disattivare)
              <input id="setPin" type="text" value="${esc(target.pin || '')}" placeholder="Password">
            </label>
            <button class="btn house block sm" id="savePinBtn" style="margin-bottom:14px">Salva Password</button>
          ` : ''}
          <div class="divider">Condivisione Rapida</div>
          <p class="small muted">Copia un link diretto con la tua scheda per inviarlo al Preside su WhatsApp/Drive, oppure esporta un file JSON.</p>
          <div class="grid2" style="margin-bottom:10px">
            ${cur && cur !== 'gm' ? '<button class="btn sm house" id="copyLinkBtn">Copia Link Scheda</button>' : ''}
            ${cur && cur !== 'gm' ? '<button class="btn sm" id="expCharBtn">Esporta Scheda</button>' : ''}
            <button class="btn sm" id="expAllBtn">Esporta Tutto</button>
          </div>
          <label class="f">Importa Backup JSON (campagna o singola scheda)
            <input id="impFile" type="file" accept=".json,application/json">
          </label>
          <div class="divider">Sincronizzazione Automatica · Google Drive</div>
          <p class="small muted">Collega il tuo Google Drive tramite <code>drive_cloud_script.gs</code>: ogni modifica fatta dai giocatori (incantesimi, livello, zaino) si salva da sola sul tuo Drive, mantenendo le ultime 30 versioni di backup.</p>
          <label class="f">URL Web App Google Apps Script
            <input id="cDriveUrl" value="${esc(cloud.driveUrl || '')}" placeholder="https://script.google.com/macros/s/.../exec">
          </label>
          <div class="grid2">
            <label class="f">Token Segreto<input id="cToken" type="password" value="${esc(cloud.token || '')}" placeholder="Token dello script"></label>
            <label class="row" style="gap:6px;align-self:end;padding-bottom:8px;cursor:pointer">
              <input id="cAuto" type="checkbox" ${cloud.autoSync !== false ? 'checked' : ''}> Auto-sync attivo
            </label>
          </div>
          <div class="grid2" style="margin-bottom:8px">
            <button class="btn sm house" id="cloudPushBtn">Invia ora</button>
            <button class="btn sm" id="cloudPullBtn">Scarica ora</button>
          </div>
          <button class="btn sm ghost block" id="copyCloudLinkBtn" style="margin-bottom:10px">Copia Link Invito Cloud (per i giocatori)</button>

          <details style="margin-top:6px">
            <summary class="small muted" style="cursor:pointer">Alternativa: JSONBin.io</summary>
            <div class="grid2" style="margin-top:8px">
              <label class="f">Bin ID<input id="cBin" value="${esc(cloud.binId || '')}" placeholder="es. 65f..."></label>
              <label class="f">API Key<input id="cKey" type="password" value="${esc(cloud.apiKey || '')}" placeholder="$2a$10$..."></label>
            </div>
          </details>

          <div class="divider">Tavolo Live · Foundry VTT</div>
          <p class="small muted">Collega un <b>Firebase Realtime Database</b> gratuito per inviare incantesimi e azioni in tempo reale alla Console GM di Foundry (vedi <code>FOUNDRY_SETUP.md</code>).</p>
          <label class="f">URL Firebase Realtime DB
            <input id="fDbUrl" value="${esc(fCfg.dbUrl || '')}" placeholder="https://tuo-progetto-default-rtdb.europe-west1.firebasedatabase.app">
          </label>
          <label class="f">Codice Stanza / Tavolo (uguale a Foundry)
            <input id="fRoom" value="${esc(fCfg.room || '')}" placeholder="es. hogwarts-anno2-x9k2">
          </label>
          <div class="grid2" style="margin-bottom:8px">
            <button class="btn sm house" id="fTestBtn">Salva &amp; Testa</button>
            <button class="btn sm ghost" id="fCopyLinkBtn">Copia Link Tavolo</button>
          </div>
        `,
        onMount: (m) => {
          const sp = m.querySelector('#savePinBtn');
          if (sp) sp.onclick = () => {
            target.pin = m.querySelector('#setPin').value.trim();
            this.save(false);
            toast(target.pin ? 'Password aggiornata.' : 'Password rimossa.');
            closeModal();
          };
          const cl = m.querySelector('#copyLinkBtn');
          if (cl) cl.onclick = async () => {
            const p = this.currentPlayer();
            const payload = { pid: p.id, char: p.char };
            const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
            const url = `${window.location.origin}${window.location.pathname}#import=${encodeURIComponent(b64)}`;
            try {
              await navigator.clipboard.writeText(url);
              toast('Link scheda copiato! Invialo su WhatsApp.');
            } catch {
              prompt('Copia questo link:', url);
            }
          };
          const ec = m.querySelector('#expCharBtn');
          if (ec) ec.onclick = () => {
            const p = this.currentPlayer();
            downloadJSON(`WW_${(p.char.name || p.label).replace(/\s+/g, '_')}.json`, { type: 'ww-char', char: p.char });
            toast('Scheda esportata.');
          };
          m.querySelector('#expAllBtn').onclick = () => {
            downloadJSON(`WW_Campagna_${new Date().toISOString().slice(0, 10)}.json`, this.state);
            toast('Backup completo esportato.');
          };
          const saveCloudCfg = () => {
            const fCur = window.FoundryBridge?.getConfig?.() || {};
            this.state.cloud = {
              mode: 'drive',
              driveUrl: m.querySelector('#cDriveUrl').value.trim(),
              token: m.querySelector('#cToken').value.trim(),
              autoSync: m.querySelector('#cAuto').checked,
              binId: m.querySelector('#cBin').value.trim(),
              apiKey: m.querySelector('#cKey').value.trim(),
              ...(fCur.dbUrl && fCur.room ? { foundry: fCur } : {}),
            };
            Store.save(this.state);
            return this.state.cloud;
          };
          m.querySelector('#cloudPushBtn').onclick = async () => {
            saveCloudCfg();
            await this.cloudPush(false, this.state.current === 'gm');
          };
          m.querySelector('#cloudPullBtn').onclick = async () => {
            saveCloudCfg();
            await this.cloudPull(false);
            closeModal();
          };
          m.querySelector('#copyCloudLinkBtn').onclick = async () => {
            const fSaved = window.FoundryBridge?.setConfig({
              dbUrl: m.querySelector('#fDbUrl').value,
              room: m.querySelector('#fRoom').value,
            });
            const cfg = saveCloudCfg();
            if (!cfg.driveUrl && !cfg.binId) { toast('Inserisci prima URL e Token di Drive.'); return; }
            const shareCfg = cfg.driveUrl
              ? { mode: 'drive', driveUrl: cfg.driveUrl, token: cfg.token, autoSync: true }
              : { mode: 'jsonbin', binId: cfg.binId, apiKey: cfg.apiKey, autoSync: true };
            if (fSaved?.dbUrl && fSaved?.room) shareCfg.foundry = fSaved;
            const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(shareCfg))));
            const url = `${window.location.origin}${window.location.pathname}#cloud=${encodeURIComponent(b64)}`;
            try {
              await navigator.clipboard.writeText(url);
              toast(shareCfg.foundry ? 'Link Invito (Cloud + Foundry) copiato!' : 'Link Invito Cloud copiato! Invialo ai giocatori.');
            } catch {
              prompt('Copia questo link invito:', url);
            }
          };
          m.querySelector('#fTestBtn').onclick = async () => {
            const saved = window.FoundryBridge?.setConfig({
              dbUrl: m.querySelector('#fDbUrl').value,
              room: m.querySelector('#fRoom').value,
            });
            if (!saved?.dbUrl && !saved?.room) {
              toast('Collegamento Foundry rimosso.');
              this.render();
              return;
            }
            const res = await window.FoundryBridge.testConnection();
            if (res.ok) {
              toast('Connessione a Firebase riuscita! Tavolo Live attivo.');
              this.render();
            } else {
              toast('Errore: ' + res.error, 4000);
            }
          };
          m.querySelector('#fCopyLinkBtn').onclick = async () => {
            const saved = window.FoundryBridge?.setConfig({
              dbUrl: m.querySelector('#fDbUrl').value,
              room: m.querySelector('#fRoom').value,
            });
            if (!saved?.dbUrl || !saved?.room) {
              toast('Inserisci prima URL Firebase e Codice Stanza.');
              return;
            }
            const url = window.FoundryBridge.buildInviteUrl();
            try {
              await navigator.clipboard.writeText(url);
              toast('Link Tavolo Foundry copiato! Invialo su WhatsApp.');
            } catch {
              prompt('Copia questo link tavolo:', url);
            }
          };
          m.querySelector('#impFile').onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              try {
                const data = JSON.parse(reader.result);
                if (data.type === 'ww-char' && data.char && this.currentPlayer()) {
                  this.currentPlayer().char = data.char;
                  if (data.char.name) this.currentPlayer().label = data.char.name;
                  toast('Scheda importata.');
                } else if (data.players && data.gm) {
                  this.state = data;
                  toast('Campagna importata.');
                } else {
                  toast('Formato file non riconosciuto.');
                  return;
                }
                closeModal();
                this.save();
              } catch (err) {
                toast('Errore lettura file JSON.');
              }
            };
            reader.readAsText(file);
          };
        },
      });
    },
  };

  window.App = App;
  document.addEventListener('DOMContentLoaded', () => App.init());
})();
