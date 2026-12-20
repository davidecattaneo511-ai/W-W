/* =========================================================
   views-gm.js — Area Preside (Game Master): Party, Duello,
                 Bestiario, Incontri Casuali, Note Campagna
   ========================================================= */
(function () {
  'use strict';

  const { esc, derive, HOUSE_STYLE, uid, itemImage } = window.WW;
  const { toast, openModal, closeModal } = window.UI;

  const gmUi = {
    partyQ: '',
    monQ: '',
    monSrc: 'all',
    encArea: '',
    lastEnc: '',
  };

  function renderParty(root, app) {
    const players = app.state.players || [];
    const q = gmUi.partyQ.trim().toLowerCase();

    // Raccolta di tutti gli oggetti, bacchette e figurine posseduti dal party
    const allGear = [];
    players.forEach(p => {
      const c = p.char;
      const owner = c.name || p.label;
      if (c.wand && (c.wand.wood || c.wand.core)) {
        allGear.push({
          owner, pid: p.id, name: `Bacchetta (${c.wand.wood || ''})`,
          cat: 'Bacchetta', qty: 1, img: c.wand.img || '',
          note: `${c.wand.wood || ''} · ${c.wand.core || ''} · ${c.wand.length || ''} · ${c.wand.flex || ''}`,
          desc: c.wand.notes || '', container: 'Equipaggiata',
        });
      }
      (c.inventory || []).forEach(it => {
        allGear.push({
          owner, pid: p.id, name: it.name, cat: it.cat || 'Oggetto', qty: it.qty || 1,
          img: itemImage(it, c), note: it.note || '', desc: it.desc || '',
          container: it.container || (it.equipped ? 'Equipaggiato' : 'Zaino'),
        });
      });
    });
    const gearHits = q ? allGear.filter(g =>
      g.name.toLowerCase().includes(q) || g.owner.toLowerCase().includes(q) ||
      g.cat.toLowerCase().includes(q) || g.note.toLowerCase().includes(q) ||
      g.desc.toLowerCase().includes(q) || g.container.toLowerCase().includes(q)
    ) : [];

    const lvlActive = !!app.state.gm?.levelUpActive;
    const lvlDoneCount = players.filter(p => p.char?.levelUpDone).length;

    root.innerHTML = `
      <section class="card dark">
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
          <h2 style="margin:0">Panoramica del Party (${players.length})</h2>
          <button class="btn sm ${lvlActive ? 'ghost' : 'house'}" id="gmLevelUpBtn">
            ${lvlActive ? 'Chiudi Salita Livello' : 'Salita di Livello'}
          </button>
        </div>
        ${lvlActive ? `
          <div class="small" style="margin:0 0 8px;padding:6px 8px;border:1px solid var(--gold);border-radius:4px;background:rgba(212,175,55,.1)">
            <b>Salita di Livello ATTIVA</b> su tutte le schede · Completati: <b>${lvlDoneCount}/${players.length}</b>
          </div>` : ''}
        <p class="small muted" style="margin:0 0 8px">Controlla PF, CA, CD Magie o cerca qualsiasi oggetto/equipaggiamento posseduto dai giocatori.</p>
        <input id="gmGearSearch" type="search" placeholder="Cerca oggetto, bacchetta, pozione, giocatore..." value="${esc(gmUi.partyQ)}">
      </section>

      ${q ? `
        <section class="card">
          <h2>Oggetti del Party (${gearHits.length})</h2>
          ${gearHits.length ? gearHits.map((g, i) => `
            <div class="item">
              ${g.img ? `<div class="gear-thumb"><img src="${esc(g.img)}" alt=""></div>` : ''}
              <div class="main" data-gm-gear="${i}">
                <b>${esc(g.name)}${g.qty > 1 ? ` ×${g.qty}` : ''}</b>
                <div class="sub">${esc(g.owner)} · ${esc(g.container)}${g.note ? ' · ' + esc(g.note) : ''}</div>
              </div>
            </div>`).join('') : '<div class="empty">Nessun oggetto trovato.</div>'}
        </section>` : ''}

      ${players.map(p => {
        const c = p.char;
        const d = derive(c);
        const hs = HOUSE_STYLE[c.house];
        const hpPct = Math.round(((c.hp.cur || 0) / Math.max(1, c.hp.max || 1)) * 100);
        return `
          <section class="card">
            <div class="row nowrap" style="justify-content:space-between;align-items:flex-start">
              <div class="grow">
                <h3 style="margin:0">${esc(c.name || p.label)}</h3>
                <div class="small muted">${esc(d.st.it)} Lv.${d.lvl} ${hs ? '· ' + esc(hs.it) : ''}</div>
              </div>
              <button class="btn sm ghost" data-gm-open="${p.id}">Apri</button>
            </div>
            <div class="grid3" style="margin:8px 0 6px">
              <div class="stat"><div class="v">${c.hp.cur}/${c.hp.max}</div><div class="l">PF</div></div>
              <div class="stat"><div class="v">${d.ac}</div><div class="l">CA</div></div>
              <div class="stat"><div class="v">${d.dc} / ${d.passive}</div><div class="l">CD / Perc.</div></div>
            </div>
            <div class="hpbar"><div style="width:${Math.max(0, Math.min(100, hpPct))}%"></div></div>
            ${(c.conditions || []).length ? `<div class="chips wrap" style="margin-top:6px">${c.conditions.map(x => `<span class="chip tag-cond">${esc(x)}</span>`).join('')}</div>` : ''}
          </section>`;
      }).join('')}
    `;

    const gLvlBtn = root.querySelector('#gmLevelUpBtn');
    if (gLvlBtn) gLvlBtn.onclick = () => {
      app.state.gm = app.state.gm || {};
      const next = !app.state.gm.levelUpActive;
      app.state.gm.levelUpActive = next;
      if (next) {
        (app.state.players || []).forEach(p => { if (p.char) p.char.levelUpDone = false; });
        toast('Salita di Livello attivata su tutte le schede del party!');
      } else {
        toast('Salita di Livello disattivata.');
      }
      app.save();
    };

    const gInp = root.querySelector('#gmGearSearch');
    gInp.oninput = () => {
      gmUi.partyQ = gInp.value;
      const pos = gInp.selectionStart;
      app.render();
      const inp2 = document.querySelector('#gmGearSearch');
      if (inp2) { inp2.focus(); inp2.setSelectionRange(pos, pos); }
    };
    root.querySelectorAll('[data-gm-gear]').forEach(el => el.onclick = () => {
      const g = gearHits[+el.dataset.gmGear];
      if (!g) return;
      openModal({
        title: g.name,
        body: `
          ${g.img ? `<img class="pot-hero" src="${esc(g.img)}" alt="${esc(g.name)}">` : ''}
          <dl class="kv">
            <dt>Proprietario</dt><dd>${esc(g.owner)}</dd>
            <dt>Categoria</dt><dd>${esc(g.cat)}</dd>
            <dt>Quantità</dt><dd>${g.qty}</dd>
            <dt>Posizione</dt><dd>${esc(g.container)}</dd>
          </dl>
          ${g.note ? `<p class="small"><b>Effetto:</b> ${esc(g.note)}</p>` : ''}
          ${g.desc ? g.desc.split('\n\n').map(p => `<p>${esc(p)}</p>`).join('') : ''}
        `,
      });
    });

    root.querySelectorAll('[data-gm-open]').forEach(b => b.onclick = () => {
      app.openProfile(b.dataset.gmOpen, true);
    });
  }

  function renderCombat(root, app) {
    const gm = app.state.gm;
    gm.init = gm.init || [];
    gm.round = gm.round || 1;
    gm.turn = gm.turn || 0;

    root.innerHTML = `
      <section class="card dark">
        <div class="row" style="justify-content:space-between">
          <div>
            <h2 style="margin:0;border:none">Round ${gm.round}</h2>
            <div class="small muted">${gm.init.length} combattenti in ordine</div>
          </div>
          <div class="row" style="gap:6px">
            <button class="btn sm" id="nextTurnBtn">Prossimo</button>
            <button class="btn sm ghost" id="sortInitBtn">Ordina</button>
          </div>
        </div>
      </section>

      <div class="row" style="margin-bottom:10px">
        <button class="btn sm house grow" id="addPartyInit">+ Aggiungi Party</button>
        <button class="btn sm grow" id="addFoeInit">+ Nemico / PNG</button>
        <button class="btn sm danger" id="clearInit">Reset</button>
      </div>

      <section class="card">
        ${gm.init.length ? gm.init.map((row, idx) => `
          <div class="item init-row ${idx === gm.turn ? 'active' : ''}" style="padding:10px 8px">
            <div class="lvlbadge">${row.init}</div>
            <div class="main">
              <b>${idx === gm.turn ? '[Turno] ' : ''}${esc(row.name)}</b>
              <div class="sub">CA ${row.ac || '—'} · PF ${row.hp}/${row.hpMax}${row.note ? ' · ' + esc(row.note) : ''}</div>
            </div>
            <div class="row nowrap" style="gap:4px">
              <button class="btn sm ghost" data-ihp-m="${row.id}">−1</button>
              <button class="btn sm ghost" data-ihp-p="${row.id}">+1</button>
              <button class="btn sm ghost" data-idel="${row.id}">×</button>
            </div>
          </div>`).join('')
          : '<div class="empty">Nessun combattente.<br>Aggiungi il Party o un nemico dal Bestiario.</div>'}
      </section>
    `;

    root.querySelector('#nextTurnBtn').onclick = () => {
      if (!gm.init.length) return;
      gm.turn = (gm.turn + 1) % gm.init.length;
      if (gm.turn === 0) gm.round++;
      app.save();
    };
    root.querySelector('#sortInitBtn').onclick = () => {
      gm.init.sort((a, b) => (b.init || 0) - (a.init || 0));
      gm.turn = 0;
      app.save();
    };
    root.querySelector('#clearInit').onclick = () => {
      if (!confirm('Azzerare il tracker di iniziativa?')) return;
      gm.init = []; gm.round = 1; gm.turn = 0; app.save();
    };
    root.querySelector('#addPartyInit').onclick = () => {
      const existing = new Set(gm.init.map(x => x.pid).filter(Boolean));
      (app.state.players || []).forEach(p => {
        if (existing.has(p.id)) return;
        const c = p.char;
        const d = derive(c);
        const r = Math.floor(Math.random() * 20) + 1 + d.init;
        gm.init.push({ id: uid(), pid: p.id, name: c.name || p.label, init: r, ac: d.ac, hp: c.hp.cur, hpMax: c.hp.max, note: '' });
      });
      gm.init.sort((a, b) => b.init - a.init);
      toast('Party aggiunto e iniziativa tirata.');
      app.save();
    };
    root.querySelector('#addFoeInit').onclick = () => {
      openModal({
        title: 'Aggiungi Combattente',
        body: `
          <label class="f">Nome<input id="fName" placeholder="es. Mangiamorte / Gnomo da giardino"></label>
          <div class="grid3">
            <label class="f">Iniziativa<input id="fInit" type="number" value="${Math.floor(Math.random() * 20) + 1}"></label>
            <label class="f">CA<input id="fAc" type="number" value="12"></label>
            <label class="f">PF<input id="fHp" type="number" value="15"></label>
          </div>
          <label class="f">Note<input id="fNote" placeholder="es. Concentrazione, veleno..."></label>
        `,
        foot: '<button class="btn house block" id="fSave">Aggiungi</button>',
        onMount: (m) => {
          m.querySelector('#fSave').onclick = () => {
            const name = m.querySelector('#fName').value.trim();
            if (!name) return;
            const hp = Math.max(1, +m.querySelector('#fHp').value || 10);
            gm.init.push({
              id: uid(), name, init: +m.querySelector('#fInit').value || 10,
              ac: +m.querySelector('#fAc').value || 10, hp, hpMax: hp,
              note: m.querySelector('#fNote').value.trim(),
            });
            gm.init.sort((a, b) => b.init - a.init);
            closeModal();
            app.save();
          };
        },
      });
    };
    root.querySelectorAll('[data-ihp-m]').forEach(b => b.onclick = () => {
      const r = gm.init.find(x => x.id === b.dataset.ihpM);
      if (r) { r.hp = Math.max(0, r.hp - 1); app.save(); }
    });
    root.querySelectorAll('[data-ihp-p]').forEach(b => b.onclick = () => {
      const r = gm.init.find(x => x.id === b.dataset.ihpP);
      if (r) { r.hp = Math.min(r.hpMax, r.hp + 1); app.save(); }
    });
    root.querySelectorAll('[data-idel]').forEach(b => b.onclick = () => {
      gm.init = gm.init.filter(x => x.id !== b.dataset.idel);
      if (gm.turn >= gm.init.length) gm.turn = 0;
      app.save();
    });
  }

  const MONSTER_IMG_ALIASES = [
    ['fiammagranchio', 'assets/pets/fiammagranchio.webp'],
    ['granchio di fuoco', 'assets/pets/fiammagranchio.webp'],
    ['fire crab', 'assets/pets/fiammagranchio.webp'],
    ['tarantola', 'assets/pets/tarantola.webp'],
    ['acromantula', 'assets/pets/tarantola.webp'],
    ['cobra', 'assets/pets/cobra_dagli_occhiali.webp'],
    ['serpente', 'assets/pets/cobra_dagli_occhiali.webp'],
    ['runespoor', 'assets/pets/cobra_dagli_occhiali.webp'],
    ['gufo', 'assets/pets/gufo_di_palude.webp'],
    ['civetta', 'assets/pets/gufo_di_palude.webp'],
    ['barbagianni', 'assets/pets/gufo_di_palude.webp'],
    ['geco', 'assets/pets/geco_leopardino.webp'],
  ];

  function monsterImage(m) {
    if (!m) return '';
    if (m.img) return m.img;
    const n = String(`${m.Name || ''} ${m.OriginalName || ''}`)
      .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (const [kw, path] of MONSTER_IMG_ALIASES) {
      if (n.includes(kw)) return path;
    }
    const fandomUrl = window.WW_MONSTER_IMAGES?.[m.Name];
    if (fandomUrl) return fandomUrl;
    const slug = String(m.Name || '')
      .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    return slug ? `assets/monsters/${slug}.webp` : '';
  }

  function allMonstersList() {
    const ww = (window.WW_GM?.monsters || []).map(m => ({ ...m, Source: m.Source || 'W&W' }));
    const gg = (window.WW_MONSTERS_GG || []).map(m => ({ ...m, Source: m.Source || 'Grimoire Games' }));
    return [...ww, ...gg];
  }

  function findAltVersions(target, all) {
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const key = norm(target.Group || target.Name.replace(/\b(adulto|giovane|cucciolo|antico|anziana|2 0|nuovo|maschio|femmina|\d+° anno)\b/gi, ''));
    if (key.length < 4) return [];
    const tokens = key.split(' ').filter(t => t.length >= 4 && !['della', 'dello', 'degli', 'delle', 'di'].includes(t));
    if (!tokens.length) return [];
    return all.filter(m => {
      if (m.Name === target.Name && m.Source === target.Source) return false;
      const mn = norm(m.Name + ' ' + (m.Group || ''));
      return tokens.every(tk => mn.includes(tk));
    });
  }

  function renderBestiary(root, app) {
    const gmData = window.WW_GM || { monsters: [], encounters: {} };
    const allMonsters = allMonstersList();
    const wwCount = allMonsters.filter(m => m.Source === 'W&W').length;
    const ggCount = allMonsters.filter(m => m.Source === 'Grimoire Games').length;
    const encounters = gmData.encounters || {};
    const areas = Object.keys(encounters);
    if (!gmUi.encArea && areas.length) gmUi.encArea = areas[0];

    const q = gmUi.monQ.trim().toLowerCase();
    const list = allMonsters
      .filter(m => gmUi.monSrc === 'all' || m.Source === gmUi.monSrc)
      .filter(m => !q || String(m.Name || '').toLowerCase().includes(q) || String(m.OriginalName || '').toLowerCase().includes(q) || String(m.Challenge || '').toLowerCase().includes(q) || String(m.Type || '').toLowerCase().includes(q))
      .sort((a, b) => String(a.Name || '').localeCompare(String(b.Name || ''), 'it'));

    const foundryOn = !!window.FoundryBridge?.isConnected?.();
    root.innerHTML = `
      <section class="card dark">
        <h2>Incontro Casuale</h2>
        <div class="row">
          <select id="encSel" class="grow" style="margin:0">
            ${areas.map(a => `<option value="${esc(a)}" ${a === gmUi.encArea ? 'selected' : ''}>${esc(a)}</option>`).join('')}
          </select>
          <button class="btn sm" id="encRollBtn">Genera</button>
        </div>
        ${gmUi.lastEnc ? `<div style="margin-top:8px;padding:8px 10px;border-radius:4px;background:rgba(201,162,75,.15);border:1px solid rgba(201,162,75,.4)">${esc(gmUi.lastEnc)}</div>` : ''}
      </section>

      <div class="seg" style="margin-bottom:8px">
        <button class="${gmUi.monSrc === 'all' ? 'on' : ''}" data-msrc="all">Tutti (${allMonsters.length})</button>
        <button class="${gmUi.monSrc === 'W&W' ? 'on' : ''}" data-msrc="W&W">W&amp;W (${wwCount})</button>
        <button class="${gmUi.monSrc === 'Grimoire Games' ? 'on' : ''}" data-msrc="Grimoire Games">Grimoire G. (${ggCount})</button>
      </div>

      <div class="searchbar">
        <input id="monSearch" type="search" placeholder="Cerca creatura magica (es. Basilisco, Snaso, Auror)..." value="${esc(gmUi.monQ)}">
      </div>

      <section class="card">
        <h2>Libro Mostro dei Mostri (${list.length})</h2>
        ${list.slice(0, 250).map((m, i) => {
          const thumb = monsterImage(m);
          return `
          <div class="item">
            ${thumb
              ? `<img src="${esc(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="width:38px;height:38px;border-radius:50%;object-fit:cover;object-position:center 22%;border:2px solid #c9a24b;flex-shrink:0;background:#1a130c" onerror="this.style.display='none'">`
              : `<div class="lvlbadge" style="font-size:.72rem">${esc(m.Challenge ?? '—')}</div>`}
            <div class="main" data-mon-i="${i}">
              <b>${esc(m.Name)} <span class="chip ${m.Source === 'Grimoire Games' ? 'bonus-tag' : 'sch-tag'}" style="font-size:.6rem;padding:1px 5px">${m.Source === 'Grimoire Games' ? 'Grimoire G.' : 'W&amp;W'}</span></b>
              <div class="sub">GS ${esc(m.Challenge ?? '—')} · ${esc(m.Size || '')}${m.Type ? ' · ' + esc(m.Type) : ''} · CA ${esc(m.AC ?? '—')} · PF ${esc(m.HP ?? '—')}</div>
            </div>
            <div class="row" style="gap:4px">
              ${foundryOn ? `<button class="btn sm" data-mon-spawn="${i}" title="Evoca subito sulla mappa Foundry con token e statistiche">+ Mappa</button>` : ''}
              <button class="btn sm ghost" data-mon-add="${i}" title="Aggiungi a Iniziativa">+ Duello</button>
            </div>
          </div>`;
        }).join('') || '<div class="empty">Nessuna creatura trovata.</div>'}
      </section>
    `;

    root.querySelectorAll('[data-msrc]').forEach(b => b.onclick = () => { gmUi.monSrc = b.dataset.msrc; app.render(); });
    root.querySelector('#encSel').onchange = (e) => { gmUi.encArea = e.target.value; };
    root.querySelector('#encRollBtn').onclick = () => {
      const arr = encounters[gmUi.encArea] || [];
      if (!arr.length) { toast('Nessun incontro per questa zona'); return; }
      gmUi.lastEnc = arr[Math.floor(Math.random() * arr.length)];
      app.render();
    };

    const inp = root.querySelector('#monSearch');
    inp.oninput = () => {
      gmUi.monQ = inp.value;
      const pos = inp.selectionStart;
      app.render();
      const inp2 = document.querySelector('#monSearch');
      if (inp2) { inp2.focus(); inp2.setSelectionRange(pos, pos); }
    };

    root.querySelectorAll('[data-mon-i]').forEach(el => el.onclick = () => openMonsterModal(list[+el.dataset.monI], allMonsters));
    root.querySelectorAll('[data-mon-spawn]').forEach(b => b.onclick = () => {
      const m = list[+b.dataset.monSpawn];
      if (!m) return;
      const img = monsterImage(m);
      window.FoundryBridge?.spawnMonster?.(img ? { ...m, img } : m, 1);
    });
    root.querySelectorAll('[data-mon-add]').forEach(b => b.onclick = () => {
      const m = list[+b.dataset.monAdd];
      const hp = parseInt(String(m.HP || '10'), 10) || 10;
      const ac = parseInt(String(m.AC || '12'), 10) || 12;
      app.state.gm.init = app.state.gm.init || [];
      app.state.gm.init.push({
        id: uid(), name: `${m.Name} (${m.Source === 'Grimoire Games' ? 'GG' : 'W&W'})`, init: Math.floor(Math.random() * 20) + 1,
        ac, hp, hpMax: hp, note: `GS ${m.Challenge ?? '—'}`,
      });
      app.state.gm.init.sort((a, b) => b.init - a.init);
      toast(`${m.Name} aggiunto all'iniziativa.`);
      app.save(false);
    });
  }

  function openMonsterModal(m, allMonsters) {
    const all = allMonsters || allMonstersList();
    const alts = findAltVersions(m, all);
    const hasOtherSource = alts.some(a => a.Source !== m.Source);

    const legacyTraits = [];
    for (let i = 1; i <= 6; i++) {
      if (m['Trait ' + i]) legacyTraits.push(`<p class="small"><b>${esc(m['Trait ' + i])}:</b> ${esc(m['T' + i + ' Desc'] || '')}</p>`);
    }
    const renderRichSec = (title, arr) => (arr && arr.length) ? `
      <div class="divider">${title}</div>
      ${arr.map(e => `<p class="small"><b>${esc(e.name)}.</b> ${esc(e.desc)}</p>`).join('')}
    ` : '';

    const abLabels = [['STR', 'FOR'], ['DEX', 'DES'], ['CON', 'COS'], ['INT', 'INT'], ['WIS', 'SAG'], ['CHA', 'CAR']];
    const stats = abLabels.map(([k, it]) => {
      const v = m[k];
      const modTxt = (v != null && !isNaN(+v)) ? ` (${Math.floor((+v - 10) / 2) >= 0 ? '+' : ''}${Math.floor((+v - 10) / 2)})` : '';
      return `<div class="stat"><div class="v">${esc(v ?? '—')}</div><div class="l">${it}${modTxt}</div></div>`;
    }).join('');

    const monImg = monsterImage(m);
    const foundryOn = !!window.FoundryBridge?.isConnected?.();

    openModal({
      title: m.Name,
      body: `
        ${monImg ? `
          <div style="display:flex;justify-content:center;margin:2px 0 10px">
            <img src="${esc(monImg)}" alt="${esc(m.Name)}" referrerpolicy="no-referrer" style="width:120px;height:120px;border-radius:50%;object-fit:cover;object-position:center 22%;border:3px solid #d4af37;box-shadow:0 4px 14px rgba(0,0,0,.45)" onerror="this.parentElement.style.display='none'">
          </div>` : ''}
        <div class="row wrap" style="gap:6px;margin-bottom:8px;align-items:center">
          <span class="chip ${m.Source === 'Grimoire Games' ? 'bonus-tag' : 'sch-tag'}">${m.Source === 'Grimoire Games' ? 'Grimoire Games · Adattato W&amp;W' : 'Wands &amp; Wizards'}</span>
          <span class="small muted">${esc(m.Size || '')}${m.Type ? ' · ' + esc(m.Type) : ''} · GS ${esc(m.Challenge ?? '—')}</span>
        </div>
        ${hasOtherSource ? `
          <div style="margin-bottom:10px;padding:7px 9px;border-radius:4px;background:rgba(201,162,75,.12);border:1px dashed rgba(140,100,30,.4)">
            <div class="small" style="font-weight:600;margin-bottom:4px">Altre versioni disponibili (${alts.length}):</div>
            <div class="chips wrap" style="gap:4px">
              ${alts.slice(0, 6).map((a, idx) => `<button class="btn sm ghost" data-alt-mon="${idx}">${esc(a.Name)} · ${a.Source === 'Grimoire Games' ? 'GG' : 'W&amp;W'} (GS ${esc(a.Challenge)})</button>`).join('')}
            </div>
          </div>` : ''}
        <dl class="kv">
          <dt>CA</dt><dd>${esc(m.AC ?? '—')} ${esc(m['Natural Armor'] || '')}</dd>
          <dt>PF</dt><dd>${esc(m.HP ?? '—')}</dd>
          <dt>Velocità</dt><dd>${esc(m.Speed || '—')}</dd>
          ${m.Skills ? `<dt>Abilità</dt><dd>${esc(m.Skills)}</dd>` : ''}
          ${m.Vulnerabilities ? `<dt>Vulnerabilità</dt><dd>${esc(m.Vulnerabilities)}</dd>` : ''}
          ${m.Resistances ? `<dt>Resistenze</dt><dd>${esc(m.Resistances)}</dd>` : ''}
          ${m.Immunities ? `<dt>Immunità</dt><dd>${esc(m.Immunities)}</dd>` : ''}
          ${m.Senses ? `<dt>Sensi</dt><dd>${esc(m.Senses)}</dd>` : ''}
          ${m.Languages ? `<dt>Lingue</dt><dd>${esc(m.Languages)}</dd>` : ''}
        </dl>
        <div class="grid6" style="margin-bottom:10px">${stats}</div>
        ${legacyTraits.join('')}
        ${renderRichSec('Tratti', m.Traits)}
        ${m['Action 1'] ? `
          <div class="divider">Azione</div>
          <p class="small"><b>${esc(m['Action 1'])}</b> (${esc(m['A1 Type'] || '')}) · Attacco: ${esc(m['A1 Attack'] || '—')} · Portata: ${esc(m['A1 Reach'] || '—')} · Danno: <b>${esc(m.Damage || '—')}</b> ${esc(m['Additional Dmg'] || '')}</p>
          ${m['Attack Effects'] ? `<p class="small muted">${esc(m['Attack Effects'])}</p>` : ''}
        ` : ''}
        ${renderRichSec('Azioni', m.Actions)}
        ${renderRichSec('Azioni Bonus', m.BonusActions)}
        ${renderRichSec('Reazioni', m.Reactions)}
        ${renderRichSec('Azioni Leggendarie', m.LegendaryActions)}
        ${m.Source === 'Grimoire Games' ? `<p class="small muted" style="margin-top:10px;border-top:1px dashed rgba(120,90,40,.25);padding-top:6px"><i>Fonte: Wizarding Book of Monsters (Grimoire Games) — misure convertite in metri e regole adattate a Wands &amp; Wizards.${['Dissennatore', 'Signore Oscuro', 'Mago Oscuro'].includes(m.Group) ? ' Nota W&amp;W: attacchi necrotici/oscuri e maledizioni possono infliggere Corruzione Oscura.' : ''}</i></p>` : ''}
      `,
      footer: foundryOn ? `
        <button class="btn" id="monSpawn1">Evoca in Foundry (x1)</button>
        <button class="btn ghost" id="monSpawn3">x3</button>
      ` : '',
      onMount: (modEl) => {
        modEl.querySelectorAll('[data-alt-mon]').forEach(b => b.onclick = () => {
          openMonsterModal(alts[+b.dataset.altMon], all);
        });
        const sp1 = modEl.querySelector('#monSpawn1');
        if (sp1) sp1.onclick = () => window.FoundryBridge?.spawnMonster?.(monImg ? { ...m, img: monImg } : m, 1);
        const sp3 = modEl.querySelector('#monSpawn3');
        if (sp3) sp3.onclick = () => window.FoundryBridge?.spawnMonster?.(monImg ? { ...m, img: monImg } : m, 3);
      },
    });
  }

  function renderGmNotes(root, app) {
    const gm = app.state.gm;
    root.innerHTML = `
      <section class="card">
        <h2>Diario della Campagna (Area Privata Preside)</h2>
        <label class="f">Titolo / Sessione attuale
          <input id="gmSess" value="${esc(gm.session || '')}" placeholder="es. Sessione 1 · I Gnomi delle Serre">
        </label>
        <label class="f">Appunti segreti, trama, PNG, tesori
          <textarea id="gmNotes" style="min-height:260px" placeholder="Scrivi qui gli appunti della campagna visibili solo nell'area Preside...">${esc(gm.notes || '')}</textarea>
        </label>
      </section>
    `;
    root.querySelector('#gmSess').onchange = (e) => { gm.session = e.target.value; app.save(false); };
    root.querySelector('#gmNotes').onchange = (e) => { gm.notes = e.target.value; app.save(false); };
  }

  window.ViewsGM = { renderParty, renderCombat, renderBestiary, renderGmNotes };
})();
