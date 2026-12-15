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

      const fab = document.getElementById('diceFab');
      fab.innerHTML = I.dice();
      fab.onclick = () => openDiceModal();
      this.render();
    },

    save(rerender = true) {
      Store.save(this.state);
      if (rerender) this.render();
    },

    currentPlayer() {
      if (!this.state.current || this.state.current === 'gm') return null;
      return this.state.players.find(p => p.id === this.state.current) || null;
    },

    currentName() {
      if (this.state.current === 'gm') return 'Preside';
      const p = this.currentPlayer();
      return p ? (p.char.name || p.label) : '';
    },

    openProfile(id, skipPin = false) {
      const target = id === 'gm' ? this.state.gm : this.state.players.find(p => p.id === id);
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
    },

    logout() {
      this.state.current = null;
      this.save();
    },

    applyTheme() {
      const cls = ['h-gryffindor', 'h-slytherin', 'h-ravenclaw', 'h-hufflepuff', 'h-elf', 'h-beauxbatons', 'h-durmstrang', 'h-ilvermorny', 'h-gm'];
      document.body.classList.remove(...cls, 'no-tabs');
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
    },

    render() {
      this.applyTheme();
      const top = document.getElementById('topbar');
      const view = document.getElementById('view');
      const bar = document.getElementById('tabbar');

      if (!this.state.current) {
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

      top.innerHTML = `
        <div class="crest">${crest}</div>
        <div class="title">
          <b>${esc(title)}</b>
          <span>${esc(sub)}</span>
        </div>
        <button class="iconbtn" id="profilePinBtn" title="Password e Backup">${I.lock()}</button>
        <button class="iconbtn" id="switchBtn" title="Cambia profilo">${I.users()}</button>
      `;
      top.querySelector('#switchBtn').onclick = () => this.logout();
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

          ${players.map(p => {
            const c = p.char;
            const hs = HOUSE_STYLE[c.house];
            const bg = HOUSE_COLORS[hs ? hs.cls : p.color] || HOUSE_COLORS[''];
            const av = c.portrait
              ? `<img src="${esc(c.portrait)}" alt="${esc(c.name || p.label)}">`
              : (hs ? `<span style="font-family:var(--font-deco);font-weight:700">${esc(hs.abbr)}</span>` : I.wand());
            return `
              <div class="pcard" style="--pc:${bg}" data-open="${p.id}">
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
    },

    openSettingsModal() {
      const cur = this.state.current;
      const target = cur === 'gm' ? this.state.gm : this.currentPlayer();
      openModal({
        title: 'Sicurezza & Backup',
        body: `
          ${target ? `
            <label class="f">Password per questa area (lascia vuoto per disattivare)
              <input id="setPin" type="text" value="${esc(target.pin || '')}" placeholder="Password">
            </label>
            <button class="btn house block sm" id="savePinBtn" style="margin-bottom:14px">Salva Password</button>
          ` : ''}
          <div class="divider">Backup &amp; Condivisione</div>
          <p class="small muted">Esporta un file JSON per condividere una scheda con il Preside o salvare l'intera campagna.</p>
          <div class="grid2" style="margin-bottom:10px">
            ${cur && cur !== 'gm' ? '<button class="btn sm" id="expCharBtn">Esporta Scheda</button>' : ''}
            <button class="btn sm" id="expAllBtn">Esporta Tutto</button>
          </div>
          <label class="f">Importa Backup JSON (campagna o singola scheda)
            <input id="impFile" type="file" accept=".json,application/json">
          </label>
        `,
        onMount: (m) => {
          const sp = m.querySelector('#savePinBtn');
          if (sp) sp.onclick = () => {
            target.pin = m.querySelector('#setPin').value.trim();
            this.save(false);
            toast(target.pin ? 'Password aggiornata.' : 'Password rimossa.');
            closeModal();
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
