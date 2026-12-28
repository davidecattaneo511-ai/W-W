/* =========================================================
   views-player.js — Scheda D&D 5e Autentica con Cornice Ritratto,
                     Azioni, Incantesimi, Zaino & Portafoglio
   ========================================================= */
(function () {
  'use strict';

  const {
    ABILITIES, SKILLS, STYLES, SCHOOLS, HOUSE_STYLE, CONDITIONS, SCHOOL_IT,
    CATALOG, ACTIONS, METAMAGIC, MANUAL_TALENTS, FREE_SPELLS, findPotion, itemImage, esc, fmt, clamp, derive, spellEligibility,
    cesuraThreshold, getManualFeatures, availableMetamagic, uid, walletKnuts, knutsToWallet, fmtMoney,
  } = window.WW;
  const { toast, openModal, closeModal, rollCheck, openDiceModal, spellDetailModal } = window.UI;
  const I = window.ICONS;

  const uiState = {
    spellMode: 'known',
    spellQ: '',
    spellLvl: 'all',
    spellSchool: 'all',
    actionTab: 'action',
    bagTab: 'bag',
    lastFrog: null,
  };

  function getChar(app) {
    return app.currentPlayer()?.char;
  }

  // ==========================================================
  // 1. SCHEDA PERSONAGGIO (STILE D&D 5e + CORNICE MINALIMA)
  // ==========================================================
  function renderSheet(root, app) {
    const c = getChar(app);
    if (!c) return;
    const d = derive(c);
    const hs = HOUSE_STYLE[c.house];
    const sch = SCHOOLS.find(s => s.id === c.school);
    const hpPct = d.lvl ? clamp(Math.round(((c.hp.cur || 0) / Math.max(1, c.hp.max || 1)) * 100), 0, 100) : 0;
    const manualFeats = getManualFeatures(c);
    const talents = c.talents || [];
    const metaInfo = availableMetamagic(c);
    const showLevelUp = !!(app.state.gm?.levelUpActive && !c.levelUpDone);
    const avgHpGain = Math.max(1, (d.st.hd / 2 + 1) + d.m.con);
    const isAsiLvl = /Aumento Caratteristica/i.test(d.row.feat || '');

    root.innerHTML = `
      ${showLevelUp ? `
        <section class="card house" id="levelUpCard" style="border-width:2px">
          <h2>Salita di Livello · Sbloccata dal Preside
            <button class="btn sm ghost act" id="lvlDoneBtn">Fatto</button>
          </h2>
          <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px">
            <div>
              <div class="small muted">Livello attuale (${esc(d.st.it)})</div>
              <b style="font-size:1.15rem">Livello ${d.lvl}</b>
            </div>
            <div class="row nowrap" style="gap:6px">
              <button class="btn sm ghost" id="lvlMinus">−1</button>
              <button class="btn sm house" id="lvlPlus">+1 Livello</button>
            </div>
          </div>
          <div class="small" style="padding:6px 8px;border-radius:4px;background:rgba(0,0,0,.06);margin-bottom:8px">
            <b>Nuovi parametri Lv.${d.lvl}:</b> Comp. +${d.pb} · Slot ${d.slots.map((s, i) => `${i + 1}°:${s}`).join(' ')} · ${d.row.cantrips} Trucchetti · ${d.row.known} Incantesimi${d.spMax ? ` · ${d.spMax} Punti Stregoneria` : ''}${d.row.feat ? `<br><b>Privilegi:</b> ${esc(d.row.feat)}` : ''}
          </div>
          <div class="row" style="justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap">
            <span class="small"><b>PF Max: ${c.hp.max}</b></span>
            <div class="row nowrap" style="gap:6px">
              <button class="btn sm ghost" id="lvlHpAvg">+ Media (+${avgHpGain})</button>
              <button class="btn sm ghost" id="lvlHpRoll">Tira 1d${d.st.hd}${fmt(d.m.con)}</button>
            </div>
          </div>
          <div class="small muted" style="margin-bottom:4px">
            Caratteristiche ${isAsiLvl ? '<span class="chip bonus-tag" style="font-size:.66rem;padding:1px 6px">Aumento Caratteristica disponibile!</span>' : ''}
          </div>
          <div class="grid3" style="gap:6px;margin-bottom:10px">
            ${ABILITIES.map(a => `
              <div class="stat" style="padding:5px 4px">
                <div class="l">${a.sh} (${fmt(d.m[a.id])})</div>
                <div class="row" style="justify-content:center;gap:4px;margin-top:2px">
                  <button class="btn sm ghost" data-lu-ab="${a.id}" data-lu-d="-1" style="padding:1px 6px">−</button>
                  <b>${c.abilities[a.id]}</b>
                  <button class="btn sm ghost" data-lu-ab="${a.id}" data-lu-d="1" style="padding:1px 6px">+</button>
                </div>
              </div>`).join('')}
          </div>
          <div class="grid2">
            <button class="btn sm house" id="lvlLearnSpellsBtn">Scegli Incantesimi</button>
            <button class="btn sm ghost" id="lvlOpenEditBtn">Modifica Completa</button>
          </div>
        </section>` : ''}

      <!-- INTESTAZIONE D&D + CORNICE RITRATTO -->
      <section class="card house">
        <div class="dnd-hero">
          <div class="portrait-wrap" id="portraitTrigger" title="Tocca per ingrandire">
            ${I.corner().replace('class="ornament"', 'class="ornament tl"')}
            ${I.corner().replace('class="ornament"', 'class="ornament tr"')}
            ${I.corner().replace('class="ornament"', 'class="ornament br"')}
            ${I.corner().replace('class="ornament"', 'class="ornament bl"')}
            <div class="portrait-box">
              ${(() => {
                const isGhost = !!c.cesuraActive && (c.hasCesura || /robert flint/i.test(c.name || ''));
                const pSrc = isGhost ? 'assets/portraits/anno_2_face/robert_ghost.webp?v=23' : c.portrait;
                return pSrc
                  ? `<img src="${esc(pSrc)}" alt="${esc(c.name)}">`
                  : `<div class="ph">${I.portrait()}<span>Ritratto</span></div>`;
              })()}
            </div>
            <div class="portrait-cap">${(() => {
              if (c.cesuraActive && (c.hasCesura || /robert flint/i.test(c.name || ''))) return 'Forma Spettrale · Cesura Attiva';
              if (c.house === 'House-elf' || c.style === 'houseelf') return `Elfo Domestico${c.age ? ` · ${c.age} anni` : ''}`;
              return `${hs ? esc(hs.it) : 'Mago / Strega'} · ${c.year || 1}° Anno`;
            })()}</div>
          </div>

          <div class="dnd-banner">
            <div>
              <div class="row nowrap" style="justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
                ${c.house ? `<span class="sheet-crest">${I.houseCrest(c.house)}</span>` : ''}
                <h1 class="dnd-name grow" style="margin:0">${esc(c.name || 'Nuovo Personaggio')}</h1>
                <button class="btn sm house" id="editCharBtn">${I.edit()} Modifica</button>
              </div>
              <div class="dnd-meta-grid">
                ${(c.house === 'House-elf' || c.style === 'houseelf') ? `
                  <div class="dnd-cell"><b>Stile &amp; Livello</b><span>${esc(d.st.it)} · Lv. ${d.lvl}</span></div>
                  <div class="dnd-cell"><b>Razza</b><span>Elfo Domestico (Piccola)</span></div>
                  <div class="dnd-cell"><b>Protetto</b><span>Robert Flint</span></div>
                  <div class="dnd-cell"><b>Magia</b><span>Senza bacchetta</span></div>
                ` : `
                  <div class="dnd-cell"><b>Stile &amp; Livello</b><span>${esc(d.st.it)} · Lv. ${d.lvl}</span></div>
                  <div class="dnd-cell"><b>Casata</b><span>${hs ? esc(hs.it) : 'Non assegnata'}</span></div>
                  <div class="dnd-cell"><b>Scuola di Magia</b><span>${sch ? esc(sch.it) : '—'}${c.spec ? ` (${esc(c.spec)})` : ''}</span></div>
                  <div class="dnd-cell"><b>Origine</b><span>${esc(c.background || '—')}</span></div>
                  <div class="dnd-cell"><b>Bacchetta</b><span>${c.wand?.wood || c.wand?.core ? esc([c.wand.wood, c.wand.core].filter(Boolean).join(' · ')) : '—'}</span></div>
                  <div class="dnd-cell ${c.petData ? 'click' : ''}" ${c.petData ? 'id="petMetaTrigger" title="Apri scheda famiglio"' : ''}><b>Patronus / Famiglio</b><span>${esc([c.patronus, c.petData?.name || c.pet].filter(Boolean).join(' · ') || '—')}</span></div>
                `}
              </div>
            </div>

            <div class="row small" style="justify-content:space-between;margin-top:8px;padding-top:6px;border-top:1px dashed rgba(90,60,20,.3)">
              <span>Percezione Passiva: <b>${d.passive}</b></span>
              <label class="row" style="gap:6px;cursor:pointer">
                <input type="checkbox" id="inspChk" ${c.inspiration ? 'checked' : ''}> Ispirazione
              </label>
            </div>
          </div>
        </div>
      </section>

      <!-- COMBATTIMENTO & STATISTICHE D&D -->
      <section class="card">
        <div class="dnd-combat-row" style="margin-bottom:8px">
          <div class="ac-shield"><div class="v">${d.ac}</div><div class="l">Classe Armatura</div></div>
          <div class="stat click" id="rollInit"><div class="v">${fmt(d.init)}</div><div class="l">Iniziativa</div></div>
          <div class="stat"><div class="v">${c.speed || 9} m</div><div class="l">Velocità</div></div>
        </div>
        <div class="dnd-combat-row">
          <div class="stat"><div class="v">+${d.pb}</div><div class="l">Competenza</div></div>
          <div class="stat"><div class="v">${d.dc}</div><div class="l">CD Incantesimi</div></div>
          <div class="stat click" id="rollSpellAtk"><div class="v">${fmt(d.atk)}</div><div class="l">Attacco Magico</div></div>
        </div>
      </section>

      <!-- BACCHETTA (ORIZZONTALE + SCHEDA OLLIVANDER) -->
      ${!(c.house === 'House-elf' || c.style === 'houseelf') && c.wand && (c.wand.wood || c.wand.core || c.wand.img) ? `
        <section class="card">
          <h2>Bacchetta <span class="small muted act">${esc(c.wand.maker || 'Ollivander')} · Tocca per dettagli</span></h2>
          <div class="wand-card" id="wandDetailBtn">
            ${c.wand.img ? `<div class="wand-strip"><img src="${esc(c.wand.img)}" alt="Bacchetta di ${esc(c.name)}"></div>` : ''}
            <div class="row small" style="justify-content:space-between">
              <b>${esc([c.wand.wood, c.wand.core].filter(Boolean).join(' · '))}</b>
              <span class="muted">${esc([c.wand.length, c.wand.flex].filter(Boolean).join(' · '))}</span>
            </div>
          </div>
        </section>` : ''}

      <!-- FAMIGLIO (ANIMALE DA COMPAGNIA) -->
      ${!(c.house === 'House-elf' || c.style === 'houseelf') && c.petData ? (() => {
        const withMe = c.petData.withOwner !== false;
        return `
        <section class="card">
          <h2>Famiglio
            <span class="act row" style="gap:6px;align-items:center">
              <button class="btn sm ${withMe ? 'house' : 'ghost'}" id="petWithToggleBtn" title="Cambia se il famiglio è con te o lasciato al sicuro">${withMe ? 'Con sé' : 'Al sicuro'}</button>
            </span>
          </h2>
          <div class="item pet-banner" id="petDetailBtn" style="cursor:pointer;border:0;padding:4px 0;${withMe ? '' : 'opacity:.65'}">
            <div class="pet-thumb"><img src="${esc(c.petData.img)}" alt="${esc(c.petData.name)}"></div>
            <div class="main">
              <b>${esc(c.petData.name)} <span class="chip ${withMe ? 'bonus-tag' : 'sch-tag'}" style="font-size:.62rem;padding:1px 6px">${withMe ? 'Presente' : 'Non con te'}</span></b>
              <div class="sub">${esc(c.petData.species)}</div>
              <div class="small muted">CA ${esc(c.petData.ac)} · PF ${esc(c.petData.hp)} · ${esc(c.petData.weight)} · Valore ${esc(c.petData.value)}</div>
            </div>
            <span class="btn sm ghost">Scheda</span>
          </div>
        </section>`;
      })() : ''}

      <!-- VESTIARIO & EQUIPAGGIAMENTO -->
      <section class="card">
        <h2>Vestiario &amp; Equipaggiamento
          <button class="btn sm ghost act" id="manageGearBtn">Gestisci</button>
        </h2>
        ${d.equipped.length ? d.equipped.map(it => {
          const imgSrc = it.img || (/^bacchetta$/i.test(it.name) && c.wand?.img ? c.wand.img : '') || (/mantell.*invernal/i.test(it.name) ? 'assets/gear/mantello_invernale_tassorosso.webp' : '');
          return `
            <div class="item">
              <div class="gear-thumb" data-view-it="${esc(it.id)}" style="cursor:pointer">
                ${imgSrc
                  ? `<img src="${esc(imgSrc)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-block'"><span style="display:none">${I.shield()}</span>`
                  : I.wand()}
              </div>
              <div class="main" data-view-it="${esc(it.id)}">
                <b>${esc(it.name)}</b>
                <div class="sub">${esc(it.note || it.cat || 'Equipaggiato')}</div>
              </div>
            </div>`;
        }).join('') : '<div class="small muted">Nessun oggetto equipaggiato.</div>'}
        ${d.equipMods.length ? `
          <div class="chips wrap" style="margin-top:8px;padding-top:8px;border-top:1px dashed rgba(90,60,20,.25)">
            ${d.equipMods.map(m => `<span class="chip ${m.kind === 'malus' ? 'malus-tag' : 'bonus-tag'}">${esc(m.label)}</span>`).join('')}
          </div>` : ''}
      </section>

      <!-- STATO CESURA ANIMA-CORPO (SOLO ROBERT FLINT) -->
      ${(c.hasCesura || /robert flint/i.test(c.name || '')) ? (() => {
        const thr = cesuraThreshold(d.lvl);
        const active = !!c.cesuraActive;
        return `
          <section class="card cesura-card ${active ? 'active' : ''}">
            <div class="cesura-top">
              <div>
                <div class="cesura-eyebrow">Cesura Anima-Corpo · Soglia ${thr}+ danni</div>
                <div class="cesura-status">${active ? 'CESURA ATTIVA · FORMA SPETTRALE' : 'Anima Unita al Corpo'}</div>
              </div>
              <button class="btn sm ${active ? 'cesura-btn-on' : 'ghost'}" id="cesuraToggleBtn">${active ? 'Ricongiungi' : 'Attiva Cesura'}</button>
            </div>
            <div class="cesura-meta small">
              ${active
                ? '<b>Corpo fisico:</b> Prono e inerte. · <b>Anima:</b> stesse statistiche e movimento, può <b>volare</b> e <b>attraversare oggetti</b>, ma è totalmente <b>incorporea</b> (niente magie né presa oggetti). Si ricongiunge col <b>Liuto di Beda il Bardo</b>.'
                : `Subendo almeno <b>${thr} danni</b> in un colpo, effettua un <b>TS su Costituzione</b> (CD 10 o metà danno, il più alto) per evitare la separazione.`
              }
            </div>
            <div class="row" style="margin-top:8px;gap:6px">
              <button class="btn sm ghost" id="cesuraSaveBtn">Tira TS Costituzione (${fmt(d.saves.con.val)})</button>
            </div>
          </section>`;
      })() : ''}

      <!-- METAMORFOMAGUS (SOLO GARMUN / DANTE ULIMPI) -->
      ${(c.isBoss || c.id === 'garmun') ? (() => {
        const isDante = c.metamorphForm === 'dante';
        return `
          <section class="card dark" style="border:1px solid rgba(212,175,55,.45)">
            <div class="row nowrap" style="justify-content:space-between;align-items:center;gap:8px">
              <div>
                <div class="small muted">Metamorfomagus · Auto-Foundry attivo</div>
                <b>${isDante ? 'Aspetto: Dante Ulimpi (Veste Rossa)' : 'Aspetto: Garmun (Incappucciato)'}</b>
              </div>
              <button class="btn sm house" id="garmunMorphBtn">${isDante ? 'Rivela Garmun' : 'Torna Dante'}</button>
            </div>
          </section>`;
      })() : ''}

      <!-- PUNTI FERITA & RIPOSO -->
      <section class="card">
        <h2>Punti Ferita
          <span class="act row" style="gap:4px">
            <button class="btn sm ghost" id="shortRestBtn">Riposo Breve</button>
            <button class="btn sm ghost" id="longRestBtn">Riposo Lungo</button>
          </span>
        </h2>
        <div class="row" style="justify-content:space-between;margin:8px 0">
          <div>
            <span class="hpbig">${c.hp.cur}</span><span class="muted"> / ${c.hp.max}</span>
            ${c.hp.temp ? `<span class="chip def-tag" style="margin-left:6px">+${c.hp.temp} temp</span>` : ''}
          </div>
          <div class="stepper">
            <button id="hpMinus" aria-label="Subisci danno">−</button>
            <input id="hpDelta" type="number" value="1" min="1" aria-label="Quantità PF">
            <button id="hpPlus" aria-label="Cura">+</button>
          </div>
        </div>
        <div class="hpbar"><div style="width:${hpPct}%"></div></div>
        <div class="row small" style="justify-content:space-between;margin-top:8px">
          <span>Dadi Vita: <b>${Math.max(0, d.lvl - (c.hdUsed || 0))}/${d.lvl}</b> (1d${d.st.hd}) <button class="btn sm ghost" id="useHdBtn" style="margin-left:4px">Usa</button></span>
          <button class="btn sm ghost" id="tempHpBtn">PF Temp</button>
        </div>
        ${c.hp.cur <= 0 ? `
          <div style="margin-top:10px;padding-top:8px;border-top:1px dashed rgba(90,60,20,.3)">
            <div class="small"><b>Tiri Salvezza contro Morte</b> (danni Oscuri sono letali; standard solo svenimento)</div>
            <div class="row" style="margin-top:6px;justify-content:space-between">
              <div class="row">Successi: ${[0, 1, 2].map(i => `<input type="checkbox" data-ds="${i}" ${c.death.s > i ? 'checked' : ''}>`).join('')}</div>
              <div class="row">Fallimenti: ${[0, 1, 2].map(i => `<input type="checkbox" data-df="${i}" ${c.death.f > i ? 'checked' : ''}>`).join('')}</div>
              <button class="btn sm" id="rollDeathBtn">Tira TS</button>
            </div>
          </div>` : ''}
      </section>

      <!-- CARATTERISTICHE D&D -->
      <section class="card">
        <h2>Caratteristiche <span class="small muted act">Tocca per tirare</span></h2>
        <div class="grid6">
          ${ABILITIES.map(a => `
            <div class="ability" data-ab="${a.id}">
              <div class="lab">${a.sh}</div>
              <div class="mod">${fmt(d.m[a.id])}</div>
              <div class="save ${d.saves[a.id].prof ? 'prof' : ''}">${d.saves[a.id].prof ? '● ' : ''}TS ${fmt(d.saves[a.id].val)}</div>
              <div class="score">${c.abilities[a.id]}</div>
            </div>`).join('')}
        </div>
      </section>

      <!-- ABILITÀ MAGICE (LEDGER D&D) -->
      <section class="card">
        <h2>Abilità Magiche <span class="small muted act">Pallino = comp. · Nome = tira</span></h2>
        <div class="skills-cols">
          ${SKILLS.map(s => {
            const sk = d.skills[s.id];
            const dotCls = sk.p === 2 ? 'p2' : sk.p === 1 ? 'p1' : '';
            const abSh = ABILITIES.find(a => a.id === s.ab).sh;
            const modBadge = s.id === 'stealth' && d.stealthMode
              ? `<span class="chip ${d.stealthMode === 'dis' ? 'malus-tag' : 'bonus-tag'}" style="font-size:.66rem;padding:1px 6px">${d.stealthMode === 'dis' ? 'Svantaggio' : 'Vantaggio'}</span>`
              : '';
            return `
              <div class="skill">
                <span class="dot ${dotCls}" data-sk-prof="${s.id}" title="Cicla competenza / maestria"></span>
                <span class="nm" data-sk-roll="${s.id}">${esc(s.it)} ${modBadge}</span>
                <span class="ab">${abSh}</span>
                <span class="bn" data-sk-roll="${s.id}">${fmt(sk.val)}</span>
              </div>`;
          }).join('')}
        </div>
      </section>

      <!-- CONDIZIONI & CORRUZIONE -->
      <section class="card">
        <h2>Condizioni &amp; Corruzione
          <button class="btn sm ghost act" id="condBtn">+ Condizioni</button>
        </h2>
        <div class="chips wrap" style="margin-bottom:8px">
          ${(c.conditions || []).length
            ? c.conditions.map(cn => `<button class="chip tag-cond" data-rm-cond="${esc(cn)}">${esc(cn)} ×</button>`).join('')
            : '<span class="small muted">Nessuna condizione attiva</span>'}
        </div>
        <div class="row small" style="justify-content:space-between;padding-top:6px;border-top:1px dashed rgba(90,60,20,.25)">
          <span>Corruzione Oscura: <b>${c.corruption || 0}</b> (${esc(d.corr.it)}${d.corr.dc ? ` · CD ${d.corr.dc}` : ''})</span>
          <span class="row" style="gap:4px">
            <button class="btn sm ghost" id="corrMinus">−</button>
            <button class="btn sm ghost" id="corrPlus">+</button>
          </span>
        </div>
      </section>

      <!-- STORICO ANNI 1–7 -->
      <section class="card">
        <h2>Storico · Anni ad Hogwarts <span class="small muted act">Tocca un anno</span></h2>
        <div class="storico-grid">
          ${[1, 2, 3, 4, 5, 6, 7].map(yr => {
            const bust = c.history?.[yr];
            const unlocked = !!bust;
            return `
              <div class="storico-item ${unlocked ? '' : 'locked'}" ${unlocked ? `data-hist-yr="${yr}"` : ''}>
                <div class="storico-circle">
                  ${unlocked
                    ? `<img class="bust" src="${esc(bust)}" alt="${esc(c.name)} Anno ${yr}">`
                    : I.lock()}
                </div>
                <span class="storico-lbl">Anno ${yr}</span>
              </div>`;
          }).join('')}
        </div>
      </section>

      <!-- STORIA E PERSONALITÀ -->
      <section class="card">
        <h2>Storia e Personalità</h2>
        <div class="grid3" style="margin-bottom:8px">
          <label class="f">Età<input id="bioAge" type="number" min="1" max="150" value="${esc(c.age ?? '')}" placeholder="12"></label>
          <label class="f">Altezza<input id="bioHeight" value="${esc(c.bio?.height || '')}" placeholder="es. 1,50 m"></label>
          <label class="f">Peso<input id="bioWeight" value="${esc(c.bio?.weight || '')}" placeholder="es. 45 kg"></label>
          <label class="f">Occhi<input id="bioEyes" value="${esc(c.bio?.eyes || '')}" placeholder="es. Marroni"></label>
          <label class="f">Carnagione<input id="bioSkin" value="${esc(c.bio?.skin || '')}" placeholder="es. Chiara"></label>
          <label class="f">Capelli<input id="bioHair" value="${esc(c.bio?.hair || '')}" placeholder="es. Neri"></label>
        </div>
        <label class="f">Aspetto fisico
          <textarea id="bioAppearance" placeholder="Segni particolari, corporatura, abbigliamento...">${esc(c.bio?.appearance || '')}</textarea>
        </label>
        <div class="grid2">
          <label class="f">Tratti della Personalità
            <textarea id="bioPersonality" placeholder="Come si comporta, abitudini...">${esc(c.bio?.personality || '')}</textarea>
          </label>
          <label class="f">Ideali
            <textarea id="bioIdeals" placeholder="Principi e convinzioni...">${esc(c.bio?.ideals || '')}</textarea>
          </label>
          <label class="f">Legami
            <textarea id="bioBonds" placeholder="Persone, luoghi o oggetti cari...">${esc(c.bio?.bonds || '')}</textarea>
          </label>
          <label class="f">Difetti
            <textarea id="bioFlaws" placeholder="Debolezze, paure, vizi...">${esc(c.bio?.flaws || '')}</textarea>
          </label>
        </div>
        <label class="f">Storia del Personaggio
          <textarea id="bioBackstory" placeholder="Origini, famiglia, passato prima di Hogwarts...">${esc(c.bio?.backstory || '')}</textarea>
        </label>
      </section>

      <!-- PRIVILEGI, TALENTI & NOTE -->
      <section class="card">
        <h2>Privilegi, Talenti &amp; Note</h2>
        <div class="small muted" style="margin-bottom:8px">
          <b>${esc(d.st.it)} Lv.${d.lvl}:</b> ${esc(d.st.acNote)} · Conosciuti: ${d.row.cantrips} trucchetti, ${d.row.known} incantesimi${d.spMax ? ` · ${d.spMax} Punti Stregoneria` : ''}.
        </div>

        <div class="divider">Privilegi dal Manuale</div>
        ${manualFeats.length ? manualFeats.map(f => `
          <div class="item">
            <div class="main">
              <b>${esc(f.title)} <span class="chip sch-tag" style="font-size:.64rem;padding:1px 6px">${esc(f.cat)}</span></b>
              <div class="small muted">${esc(f.desc)}</div>
            </div>
          </div>`).join('')
          : '<div class="small muted" style="margin-bottom:8px">Imposta Casata, Stile o Scuola per vedere i privilegi.</div>'}

        <div class="divider">Talenti
          <button class="btn sm ghost" id="addTalentBtn" style="float:right;margin-top:-4px">+ Talento</button>
        </div>
        ${talents.length ? talents.map((t, idx) => `
          <div class="item">
            <div class="main">
              <b>${esc(t.name)}${t.source ? ` <span class="chip sch-tag" style="font-size:.64rem;padding:1px 6px">${esc(t.source)}</span>` : ''}</b>
              <div class="small muted">${esc(t.desc)}</div>
            </div>
            <button class="btn sm ghost" data-rm-talent="${idx}" aria-label="Rimuovi talento">×</button>
          </div>`).join('')
          : '<div class="small muted" style="margin-bottom:8px">Nessun talento registrato.</div>'}
        ${c.feats ? `
          <label class="f" style="margin-top:8px">Altri Talenti / Note extra
            <textarea id="charFeats" placeholder="Eventuali note extra su privilegi...">${esc(c.feats || '')}</textarea>
          </label>` : ''}

        <div class="divider">Appunti di Campagna</div>
        <label class="f">Appunti di campagna
          <textarea id="charNotes" placeholder="Indizi, PNG, obiettivi della sessione...">${esc(c.notes || '')}</textarea>
        </label>
      </section>
    `;

    // Handlers
    root.querySelector('#portraitTrigger').onclick = () => {
      const isGhost = !!c.cesuraActive && (c.hasCesura || /robert flint/i.test(c.name || ''));
      const fullImg = isGhost
        ? 'assets/portraits/anno_2/robert_ghost.webp?v=23'
        : (c.portraitFull || (c.portrait ? c.portrait.replace('anno_2_face/', 'anno_2/') : ''));
      if (!fullImg) return;
      openModal({
        title: `${c.name || 'Personaggio'} · ${isGhost ? 'Forma Spettrale (Cesura)' : `Anno ${c.year || 2}`}`,
        body: `<div class="center"><img src="${esc(fullImg)}" alt="${esc(c.name)}" style="max-width:100%;max-height:68vh;border-radius:6px;border:2px solid var(--gold)"></div>`,
      });
    };
    root.querySelector('#manageGearBtn').onclick = () => openGearModal(c, app);
    const wdBtn = root.querySelector('#wandDetailBtn');
    if (wdBtn) wdBtn.onclick = () => openWandModal(c);
    const petBtn = root.querySelector('#petDetailBtn');
    if (petBtn) petBtn.onclick = () => openPetModal(c, app);
    const petTog = root.querySelector('#petWithToggleBtn');
    if (petTog && c.petData) petTog.onclick = (e) => {
      e.stopPropagation();
      c.petData.withOwner = c.petData.withOwner === false;
      app.save();
      toast(c.petData.withOwner ? `${c.petData.name} è ora con te.` : `${c.petData.name} lasciato al sicuro (dormitorio / gabbia).`);
    };
    const petMeta = root.querySelector('#petMetaTrigger');
    if (petMeta) petMeta.onclick = () => openPetModal(c, app);
    root.querySelectorAll('[data-view-it]').forEach(el => el.onclick = () => {
      const it = (c.inventory || []).find(x => x.id === el.dataset.viewIt);
      if (it) openItemDetailModal(it, c, app);
    });
    root.querySelector('#editCharBtn').onclick = () => openEditCharModal(c, app);
    root.querySelectorAll('[data-hist-yr]').forEach(el => el.onclick = () => {
      const yr = el.dataset.histYr;
      const raw = c.history?.[yr];
      const fullImg = yr === '2' && c.portraitFull ? c.portraitFull : (raw ? raw.replace('_bust/', '/') : '');
      if (!fullImg) return;
      openModal({
        title: `${c.name || 'Personaggio'} · Anno ${yr}`,
        body: `<div class="center"><img src="${esc(fullImg)}" alt="Anno ${yr}" style="max-width:100%;max-height:62vh;border-radius:6px;border:2px solid var(--gold)"></div>`,
      });
    });

    const cesTog = root.querySelector('#cesuraToggleBtn');
    if (cesTog) {
      cesTog.onclick = () => {
        c.cesuraActive = !c.cesuraActive;
        app.save();
        toast(c.cesuraActive ? 'Cesura attiva: anima separata in forma spettrale.' : 'Anima ricongiunta al corpo.');
      };
    }
    const cesSave = root.querySelector('#cesuraSaveBtn');
    if (cesSave) {
      cesSave.onclick = () => {
        const thr = cesuraThreshold(d.lvl);
        rollCheck(`TS Costituzione · Cesura (soglia ${thr}+ danni)`, d.saves.con.val, 'normal', app);
      };
    }

    const gmMorphBtn = root.querySelector('#garmunMorphBtn');
    if (gmMorphBtn) {
      gmMorphBtn.onclick = async () => {
        const nextForm = c.metamorphForm === 'dante' ? 'garmun' : 'dante';
        c.metamorphForm = nextForm;
        c.portrait = nextForm === 'dante' ? 'assets/portraits/dante_ulimpi.webp' : 'assets/portraits/garmun.webp';
        c.name = nextForm === 'dante' ? 'Dante Ulimpi' : 'Garmun';
        app.save();
        if (window.FoundryBridge?.isConnected?.()) {
          await window.FoundryBridge.sendMetamorphGarmun(nextForm);
        }
        toast(nextForm === 'garmun' ? 'Metamorfomagus: Garmun rivelato!' : 'Metamorfomagus: aspetto di Dante Ulimpi.');
      };
    }

    const deltaVal = () => Math.max(1, +root.querySelector('#hpDelta').value || 1);
    root.querySelector('#hpMinus').onclick = () => {
      const rawDmg = deltaVal();
      let dmg = rawDmg;
      if (c.hp.temp > 0) {
        const absorb = Math.min(c.hp.temp, dmg);
        c.hp.temp -= absorb;
        dmg -= absorb;
      }
      c.hp.cur = Math.max(0, (c.hp.cur || 0) - dmg);
      app.save();
      if ((c.hasCesura || /robert flint/i.test(c.name || '')) && !c.cesuraActive) {
        const thr = cesuraThreshold(d.lvl);
        if (rawDmg >= thr) {
          const dc = Math.max(10, Math.floor(rawDmg / 2));
          toast(`Soglia Cesura raggiunta (${rawDmg} danni): tira TS Costituzione CD ${dc}!`);
        }
      }
    };
    root.querySelector('#hpPlus').onclick = () => {
      c.hp.cur = Math.min(c.hp.max || 1, (c.hp.cur || 0) + deltaVal());
      if (c.hp.cur > 0) c.death = { s: 0, f: 0 };
      app.save();
    };
    root.querySelector('#tempHpBtn').onclick = () => {
      const v = prompt('Punti Ferita Temporanei:', c.hp.temp || 0);
      if (v === null) return;
      c.hp.temp = Math.max(0, +v || 0);
      app.save();
    };
    root.querySelector('#useHdBtn').onclick = () => {
      if ((c.hdUsed || 0) >= d.lvl) { toast('Nessun Dado Vita rimasto.'); return; }
      c.hdUsed = (c.hdUsed || 0) + 1;
      const roll = Math.floor(Math.random() * d.st.hd) + 1;
      const heal = Math.max(1, roll + d.m.con);
      c.hp.cur = Math.min(c.hp.max, c.hp.cur + heal);
      toast(`Dado Vita 1d${d.st.hd} (${roll}) ${fmt(d.m.con)} -> +${heal} PF`, 3200);
      app.save();
    };
    root.querySelector('#shortRestBtn').onclick = () => {
      if (d.lvl >= 20 && c.style === 'technique') c.spUsed = Math.max(0, (c.spUsed || 0) - 4);
      c.sigUsed = {};
      toast('Riposo Breve completato.');
      app.save();
    };
    root.querySelector('#longRestBtn').onclick = () => {
      if (!confirm('Eseguire un Riposo Lungo? Ripristina PF, slot incantesimo, punti stregoneria e metà Dadi Vita.')) return;
      c.hp.cur = c.hp.max;
      c.hp.temp = 0;
      c.slotsUsed = {};
      c.spUsed = 0;
      c.sigUsed = {};
      c.death = { s: 0, f: 0 };
      c.hdUsed = Math.max(0, (c.hdUsed || 0) - Math.max(1, Math.floor(d.lvl / 2)));
      toast('Riposo Lungo completato. Energia magica ripristinata.');
      app.save();
    };

    root.querySelectorAll('[data-ds]').forEach(el => el.onchange = () => {
      const i = +el.dataset.ds; c.death.s = el.checked ? i + 1 : i; app.save();
    });
    root.querySelectorAll('[data-df]').forEach(el => el.onchange = () => {
      const i = +el.dataset.df; c.death.f = el.checked ? i + 1 : i; app.save();
    });
    const rdb = root.querySelector('#rollDeathBtn');
    if (rdb) rdb.onclick = () => {
      const r = rollCheck({ label: 'TS contro Morte', bonus: 0 });
      if (r.picked === 20) { c.hp.cur = 1; c.death = { s: 0, f: 0 }; toast('20 naturale! Recuperi 1 PF.'); }
      else if (r.picked === 1) c.death.f = Math.min(3, c.death.f + 2);
      else if (r.picked >= 10) c.death.s = Math.min(3, c.death.s + 1);
      else c.death.f = Math.min(3, c.death.f + 1);
      app.save();
    };

    root.querySelector('#rollInit').onclick = () => rollCheck({ label: 'Iniziativa', bonus: d.init });
    root.querySelector('#rollSpellAtk').onclick = () => rollCheck({ label: 'Attacco con Incantesimo', bonus: d.atk });
    root.querySelector('#inspChk').onchange = (e) => { c.inspiration = e.target.checked; app.save(false); };

    root.querySelectorAll('[data-ab]').forEach(el => el.onclick = () => {
      const id = el.dataset.ab;
      const ab = ABILITIES.find(a => a.id === id);
      openModal({
        title: `${ab.it} (${c.abilities[id]})`,
        body: `
          <div class="grid2">
            <button class="btn house" id="abChk">Prova (${fmt(d.m[id])})</button>
            <button class="btn" id="abSave">TS (${fmt(d.saves[id].val)})</button>
          </div>
          <div class="spacer"></div>
          <button class="btn ghost block" id="abAdv">Tira con Vantaggio / Svantaggio</button>
        `,
        onMount: (m) => {
          m.querySelector('#abChk').onclick = () => { closeModal(); rollCheck({ label: `Prova di ${ab.it}`, bonus: d.m[id] }); };
          m.querySelector('#abSave').onclick = () => { closeModal(); rollCheck({ label: `TS di ${ab.it}`, bonus: d.saves[id].val }); };
          m.querySelector('#abAdv').onclick = () => { closeModal(); openDiceModal({ label: ab.it, bonus: d.m[id] }); };
        },
      });
    });

    root.querySelector('#condBtn').onclick = () => openConditionsModal(c, app);
    root.querySelectorAll('[data-rm-cond]').forEach(b => b.onclick = () => {
      c.conditions = (c.conditions || []).filter(x => x !== b.dataset.rmCond);
      app.save();
    });
    root.querySelector('#corrMinus').onclick = () => { c.corruption = Math.max(0, (c.corruption || 0) - 1); app.save(); };
    root.querySelector('#corrPlus').onclick = () => { c.corruption = (c.corruption || 0) + 1; app.save(); };

    root.querySelectorAll('[data-sk-prof]').forEach(el => el.onclick = (e) => {
      e.stopPropagation();
      const id = el.dataset.skProf;
      c.skills[id] = ((+c.skills[id] || 0) + 1) % 3;
      app.save();
    });
    root.querySelectorAll('[data-sk-roll]').forEach(el => el.onclick = () => {
      const id = el.dataset.skRoll;
      const sk = SKILLS.find(s => s.id === id);
      const mode = id === 'stealth' && d.stealthMode ? d.stealthMode : 'norm';
      rollCheck({ label: sk.it, bonus: d.skills[id].val, mode });
    });

    const bindBio = (sel, key) => {
      const el = root.querySelector(sel);
      if (el) el.onchange = (e) => {
        c.bio = c.bio || {};
        c.bio[key] = e.target.value;
        app.save(false);
      };
    };
    const ageEl = root.querySelector('#bioAge');
    if (ageEl) ageEl.onchange = (e) => { c.age = e.target.value === '' ? '' : +e.target.value; app.save(false); };
    bindBio('#bioHeight', 'height');
    bindBio('#bioWeight', 'weight');
    bindBio('#bioEyes', 'eyes');
    bindBio('#bioSkin', 'skin');
    bindBio('#bioHair', 'hair');
    bindBio('#bioAppearance', 'appearance');
    bindBio('#bioPersonality', 'personality');
    bindBio('#bioIdeals', 'ideals');
    bindBio('#bioBonds', 'bonds');
    bindBio('#bioFlaws', 'flaws');
    bindBio('#bioBackstory', 'backstory');

    const cfEl = root.querySelector('#charFeats');
    if (cfEl) cfEl.onchange = (e) => { c.feats = e.target.value; app.save(false); };
    root.querySelector('#charNotes').onchange = (e) => { c.notes = e.target.value; app.save(false); };
    root.querySelectorAll('[data-rm-talent]').forEach(b => b.onclick = () => {
      c.talents = (c.talents || []).filter((_, i) => i !== +b.dataset.rmTalent);
      app.save();
    });
    const atBtn = root.querySelector('#addTalentBtn');
    if (atBtn) atBtn.onclick = () => {
      openModal({
        title: 'Aggiungi Talento',
        body: `
          <div class="small muted" style="margin-bottom:6px">Dal Manuale W&amp;W:</div>
          <div style="max-height:210px;overflow:auto;margin-bottom:10px">
            ${MANUAL_TALENTS.map(([nm, src, desc], i) => `
              <div class="item">
                <div class="main"><b>${esc(nm)}</b><div class="small muted">${esc(desc)}</div></div>
                <button class="btn sm house" data-pick-tal="${i}">+</button>
              </div>`).join('')}
          </div>
          <div class="divider">Oppure Talento Personalizzato</div>
          <label class="f">Nome<input id="talNm" placeholder="es. Talento speciale"></label>
          <label class="f">Descrizione<textarea id="talDesc" placeholder="Effetto..."></textarea></label>
        `,
        foot: '<button class="btn house block" id="talAddCustom">Aggiungi Personalizzato</button>',
        onMount: (m) => {
          m.querySelectorAll('[data-pick-tal]').forEach(b => b.onclick = () => {
            const [nm, src, desc] = MANUAL_TALENTS[+b.dataset.pickTal];
            c.talents = c.talents || [];
            if (!c.talents.some(t => t.name === nm)) c.talents.push({ name: nm, source: src, desc });
            closeModal();
            toast(`Aggiunto talento ${nm}`);
            app.save();
          });
          m.querySelector('#talAddCustom').onclick = () => {
            const nm = m.querySelector('#talNm').value.trim();
            const desc = m.querySelector('#talDesc').value.trim();
            if (!nm) { toast('Inserisci il nome del talento.'); return; }
            c.talents = c.talents || [];
            c.talents.push({ name: nm, source: 'Campagna', desc });
            closeModal();
            app.save();
          };
        },
      });
    };

    if (showLevelUp) {
      root.querySelector('#lvlMinus').onclick = () => { c.level = clamp((+c.level || 1) - 1, 1, 20); app.save(); };
      root.querySelector('#lvlPlus').onclick = () => { c.level = clamp((+c.level || 1) + 1, 1, 20); app.save(); };
      root.querySelector('#lvlHpAvg').onclick = () => {
        c.hp.max = (+c.hp.max || 1) + avgHpGain;
        c.hp.cur = (+c.hp.cur || 0) + avgHpGain;
        toast(`+${avgHpGain} PF Max (nuovo massimo: ${c.hp.max})`);
        app.save();
      };
      root.querySelector('#lvlHpRoll').onclick = () => {
        const roll = Math.floor(Math.random() * d.st.hd) + 1;
        const gain = Math.max(1, roll + d.m.con);
        c.hp.max = (+c.hp.max || 1) + gain;
        c.hp.cur = (+c.hp.cur || 0) + gain;
        toast(`Dado Vita 1d${d.st.hd} (${roll}) ${fmt(d.m.con)} -> +${gain} PF Max (${c.hp.max})`, 3400);
        app.save();
      };
      root.querySelectorAll('[data-lu-ab]').forEach(b => b.onclick = () => {
        const id = b.dataset.luAb;
        const delta = +b.dataset.luD;
        c.abilities[id] = clamp((+c.abilities[id] || 10) + delta, 1, 30);
        app.save();
      });
      root.querySelector('#lvlLearnSpellsBtn').onclick = () => {
        uiState.spellMode = 'learn';
        const tab = document.querySelector('#tabbar [data-tab="spells"]');
        if (tab) tab.click();
      };
      root.querySelector('#lvlOpenEditBtn').onclick = () => openEditCharModal(c, app);
      root.querySelector('#lvlDoneBtn').onclick = () => {
        c.levelUpDone = true;
        toast('Salita di Livello completata!');
        app.save();
      };
    }
  }

  function openWandModal(c) {
    const w = c.wand || {};
    openModal({
      title: `Bacchetta di ${c.name || 'Mago'}`,
      body: `
        ${w.img ? `<div class="wand-strip" style="height:76px;margin-bottom:10px"><img src="${esc(w.img)}" alt="Bacchetta"></div>` : ''}
        <dl class="kv">
          <dt>Fabbricante</dt><dd>${esc(w.maker || 'Garrick Ollivander · Diagon Alley')}</dd>
          <dt>Legno</dt><dd>${esc(w.wood || '—')}</dd>
          <dt>Nucleo</dt><dd>${esc(w.core || '—')}</dd>
          <dt>Lunghezza</dt><dd>${esc(w.length || '—')}</dd>
          <dt>Flessibilità</dt><dd>${esc(w.flex || '—')}</dd>
        </dl>
        ${w.notes ? `<p>${esc(w.notes)}</p>` : ''}
      `,
    });
  }

  function openItemDetailModal(it, c, app) {
    const imgSrc = itemImage(it, c);
    const isDelum = it.isDeluminator || /deluminatore|spegnino/i.test(it.name);
    if (isDelum && !Array.isArray(it.flames)) {
      it.flames = [null, null, null];
    }

    const renderDelumSlots = () => {
      if (!isDelum) return '';
      const occ = it.flames.filter(Boolean).length;
      return `
        <div class="divider">Camere di Luce (${occ}/3 occupate)</div>
        ${it.flames.map((fl, idx) => fl ? `
          <div class="flame-slot">
            <span class="flame-orb ${fl.active ? 'lit' : 'full'}"></span>
            <div class="grow">
              <b>${esc(fl.name)} ${fl.active ? '(Rilasciata)' : '(Custodita)'}</b>
              <div class="small muted">${esc(fl.desc || '')}</div>
            </div>
            <button class="btn sm ${fl.active ? 'ghost' : 'house'}" data-fl-tog="${idx}">${fl.active ? 'Assorbi' : 'Rilascia'}</button>
            <button class="btn sm ghost" data-fl-del="${idx}" title="Libera slot">×</button>
          </div>` : `
          <div class="flame-slot empty">
            <span class="flame-orb"></span>
            <div class="grow small muted">Slot ${idx + 1} · Libero</div>
            <button class="btn sm ghost" data-fl-add="${idx}">+ Cattura Luce</button>
          </div>`).join('')}
      `;
    };

    const selfHasBag = (c.inventory || []).some(x => /valigia espandibile/i.test(x.name) && x.id !== it.id);
    const isBagSelf = /valigia espandibile/i.test(it.name || '');
    const isLute = /^liuto di beda/i.test(it.name || '');
    const isViolin = /^violino di beda/i.test(it.name || '');
    const qtyNum = +it.qty || 1;
    const wNum = +it.w || 0;
    const wTxt = wNum > 0
      ? (qtyNum > 1 ? `${wNum} lb cad. (tot. ${(wNum * qtyNum).toFixed(2).replace(/\.?0+$/, '')} lb)` : `${wNum} lb`)
      : 'Trascurabile';
    const stateTxt = it.equipped ? 'Equipaggiato' : (it.container ? `Nella ${it.container}` : 'Nello zaino');

    const fmtPot = (s) => esc(s || '').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
    const isPotCat = /pozion|essenza|elisir|antidoto|unguento|filtro|siero|balsamo|tonico/i.test(`${it.cat || ''} ${it.name || ''}`);
    const potRef = isPotCat ? findPotion(it.name) : null;

    const pdfHref = it.pdf || (/diario.*padhold|steven padhold/i.test(it.name || '') ? 'assets/docs/Diario_di_Steven_Padhold.pdf' : '');
    const isSpecialHero = isLute || isViolin || isDelum || !!pdfHref;
    const body = `
      ${imgSrc ? `<img class="pot-hero ${isSpecialHero ? 'centered' : ''}" src="${esc(imgSrc)}" alt="${esc(it.name)}">` : ''}
      ${pdfHref ? `
        <a class="btn house block sm" href="${esc(pdfHref)}" target="_blank" rel="noopener" style="margin:6px 0 10px;text-decoration:none;text-align:center">
          Sfoglia il Diario
        </a>` : ''}
      ${isLute && window.FoundryBridge?.isConnected?.() ? (it.equipped ? `
        <button class="btn house block sm" id="dtPlayLute" style="margin:6px 0 10px">
          Suona il Liuto al Tavolo (Ricongiungi Cesura)
        </button>` : `<div class="small muted center" style="margin:4px 0 10px">Equipaggia il Liuto per suonarlo sul tavolo.</div>`) : ''}
      ${isViolin && window.FoundryBridge?.isConnected?.() ? (it.equipped ? `
        <button class="btn house block sm" id="dtPlayViolin" style="margin:6px 0 10px">
          Suona il Violino al Tavolo (Ammalia · 9 m)
        </button>` : `<div class="small muted center" style="margin:4px 0 10px">Equipaggia il Violino per suonarlo sul tavolo.</div>`) : ''}
      ${isDelum && window.FoundryBridge?.isConnected?.() ? (it.equipped ? `
        <div class="divider">Usa Deluminatore sulla Mappa</div>
        <div class="grid2" style="margin:6px 0 6px">
          <button class="btn sm ghost" id="dtDelumAbsorb">Assorbi 1 Luce</button>
          <button class="btn sm house" id="dtDelumRelease">Rilascia Luce</button>
        </div>
        <button class="btn sm block" id="dtDelumAbsorbAll" style="margin:0 0 10px">Assorbi Tutte le Luci (Stanza / 18 m)</button>` : `<div class="small muted center" style="margin:4px 0 10px">Equipaggia il Deluminatore per usarlo sulla mappa.</div>`) : ''}
      <dl class="kv">
        <dt>Categoria</dt><dd>${esc(it.cat || 'Oggetto')}</dd>
        <dt>Quantità</dt><dd>${qtyNum}</dd>
        <dt>Peso</dt><dd>${esc(wTxt)}</dd>
        ${(potRef?.rarity || it.rarity) ? `<dt>Rarità</dt><dd>${esc(potRef?.rarity || it.rarity)}</dd>` : ''}
        ${potRef?.year ? `<dt>Anno</dt><dd>${esc(potRef.year)}</dd>` : ''}
        ${potRef?.price ? `<dt>Prezzo</dt><dd>${esc(potRef.price)} Galeoni</dd>` : (it.price ? `<dt>Valore</dt><dd>${esc(it.price)}</dd>` : '')}
        ${it.container ? `<dt>Contenitore</dt><dd>${esc(it.container)}</dd>` : ''}
        <dt>Stato</dt><dd>${esc(stateTxt)}</dd>
      </dl>
      ${it.note && !/^pozione$/i.test(it.note.trim()) ? `<p class="small" id="itemQuickNote"><b>Effetto rapido:</b> ${esc(it.note)}</p>` : ''}
      ${it.desc ? it.desc.split('\n\n').map(p => `<p>${esc(p)}</p>`).join('') : ''}
      ${potRef ? `
        <div class="divider">Scheda Pozione · ${esc(potRef.name)}</div>
        <p>${fmtPot(potRef.effects)}</p>
        ${potRef.flawed ? `<p class="small"><b>Difettosa:</b> ${fmtPot(potRef.flawed)}</p>` : ''}
        ${potRef.exceptional ? `<p class="small"><b>Eccezionale:</b> ${fmtPot(potRef.exceptional)}</p>` : ''}
        ${potRef.lore ? `<p class="small muted"><b>Storia:</b> ${fmtPot(potRef.lore)}</p>` : ''}
        ${potRef.ingredients && potRef.ingredients.length ? `<div class="chips wrap" style="margin:6px 0">${potRef.ingredients.map(i => `<span class="chip" style="font-size:.74rem">${esc(i)}</span>`).join('')}</div>` : ''}
        ${potRef.prep ? `<p class="small muted"><b>Preparazione:</b> ${fmtPot(potRef.prep)}</p>` : ''}
      ` : ''}
      ${selfHasBag && !isBagSelf ? `
        <button class="btn ghost block sm" id="dtQuickBag" style="margin:8px 0">
          ${it.container ? 'Estrai dalla Valigia Espandibile' : 'Riponi nella Valigia Espandibile'}
        </button>` : ''}
      <div id="delumBox">${renderDelumSlots()}</div>
    `;

    openModal({
      title: it.name,
      body,
      foot: `
        <button class="btn house grow" id="dtToggleEq">${it.equipped ? 'Togli' : 'Equipaggia'}</button>
        <button class="btn" id="dtTrade">Scambia / Dona</button>
        <button class="btn ghost" id="dtEditIt">Modifica</button>
      `,
      onMount: (m) => {
        const updateDelumUI = () => {
          const occ = it.flames.filter(Boolean).length;
          it.note = `Dono Prof.ssa McGranitt · ${occ}/3 fiamme occupate`;
          const qn = m.querySelector('#itemQuickNote');
          if (qn) qn.innerHTML = `<b>Effetto rapido:</b> ${esc(it.note)}`;
          m.querySelector('#delumBox').innerHTML = renderDelumSlots();
          bindDelum();
          app.save(true);
        };
        const bindDelum = () => {
          m.querySelectorAll('[data-fl-tog]').forEach(b => b.onclick = () => {
            const fl = it.flames[+b.dataset.flTog];
            if (fl) {
              fl.active = !fl.active;
              updateDelumUI();
              toast(fl.active ? `Rilasciata: ${fl.name}` : `Assorbita: ${fl.name}`);
              if (it.equipped && window.FoundryBridge?.isConnected?.()) {
                window.FoundryBridge.sendInstantDeluminator({
                  mode: fl.active ? 'release' : 'absorb',
                  flameName: fl.name,
                });
              }
            }
          });
          m.querySelectorAll('[data-fl-del]').forEach(b => b.onclick = () => {
            if (!confirm('Svuotare questa camera di luce?')) return;
            it.flames[+b.dataset.flDel] = null;
            updateDelumUI();
          });
          m.querySelectorAll('[data-fl-add]').forEach(b => b.onclick = () => {
            const idx = +b.dataset.flAdd;
            const nm = prompt('Nome della fiamma/luce catturata (es. Lanterna del Lago):');
            if (!nm || !nm.trim()) return;
            const ds = prompt('Effetto o descrizione (opzionale):', '') || '';
            it.flames[idx] = { name: nm.trim(), desc: ds.trim(), active: false };
            updateDelumUI();
          });
        };
        if (isDelum) bindDelum();

        const luteBtn = m.querySelector('#dtPlayLute');
        if (luteBtn) {
          luteBtn.onclick = () => {
            window.FoundryBridge?.sendAction?.({
              type: 'lute',
              category: 'Vessillo dell\'Anima',
              name: 'Liuto di Beda il Bardo',
              sub: 'Ricongiungimento dell\'Anima',
              note: 'Melodia del Liuto: ricongiunge la Cesura di Robert sul tavolo.',
            });
            closeModal();
          };
        }
        const violinBtn = m.querySelector('#dtPlayViolin');
        if (violinBtn) {
          violinBtn.onclick = () => {
            window.FoundryBridge?.sendAction?.({
              type: 'violin',
              category: 'Vessillo dell\'Anima',
              name: 'Violino di Beda il Bardo',
              sub: 'Melodia Ammaliante (TS SAG CD 13, 9 m)',
              range: '9 metri',
              save: 'SAG CD 13',
              note: 'Ammalia fino a 3 creature o persone entro 9 metri.',
            });
            closeModal();
          };
        }
        const delAbs = m.querySelector('#dtDelumAbsorb');
        if (delAbs) {
          delAbs.onclick = () => {
            window.FoundryBridge?.sendInstantDeluminator?.({ mode: 'absorb' });
            closeModal();
          };
        }
        const delAbsAll = m.querySelector('#dtDelumAbsorbAll');
        if (delAbsAll) {
          delAbsAll.onclick = () => {
            window.FoundryBridge?.sendInstantDeluminator?.({ mode: 'absorb_all' });
            closeModal();
          };
        }
        const delRel = m.querySelector('#dtDelumRelease');
        if (delRel) {
          delRel.onclick = () => {
            window.FoundryBridge?.sendInstantDeluminator?.({ mode: 'release' });
            closeModal();
          };
        }

        const quickBag = m.querySelector('#dtQuickBag');
        if (quickBag) {
          quickBag.onclick = () => {
            if ((+it.qty || 1) > 1) {
              closeModal();
              openTradeModal(it, c, app, { preselectSelf: true });
              return;
            }
            const nextCont = it.container ? '' : 'Valigia Espandibile';
            if (nextCont) {
              const curBagW = (c.inventory || []).reduce((t, x) => t + (x.container ? (+x.w || 0) * (+x.qty || 1) : 0), 0);
              if (curBagW + (+it.w || 0) > 500) {
                toast('La Valigia Espandibile supererebbe il limite di 500 lb!');
                return;
              }
              it.equipped = false;
            }
            it.container = nextCont;
            closeModal();
            app.save();
            toast(nextCont ? `${it.name} riposto nella Valigia Espandibile.` : `${it.name} estratto nello zaino.`);
          };
        }

        m.querySelector('#dtToggleEq').onclick = () => {
          it.equipped = !it.equipped;
          if (it.equipped) it.container = '';
          closeModal();
          app.save();
        };
        m.querySelector('#dtTrade').onclick = () => {
          closeModal();
          openTradeModal(it, c, app);
        };
        m.querySelector('#dtEditIt').onclick = () => {
          closeModal();
          openItemModal(it, c, app);
        };
      },
    });
  }

  function mergeOrPushItem(inv, itemCopy) {
    const canStack = !itemCopy.isDeluminator && !/valigia espandibile|bacchetta/i.test(itemCopy.name || '');
    if (canStack) {
      const existing = inv.find(x =>
        x.name === itemCopy.name &&
        (x.container || '') === (itemCopy.container || '') &&
        !x.equipped
      );
      if (existing) {
        existing.qty = (+existing.qty || 1) + (+itemCopy.qty || 1);
        return;
      }
    }
    inv.push(itemCopy);
  }

  function openTradeModal(it, c, app, opts = {}) {
    const others = (app.state.players || []).filter(p => p.char.id !== c.id);
    const isBagItem = /valigia espandibile/i.test(it.name || '');
    const selfHasBag = !isBagItem && (c.inventory || []).some(x => /valigia espandibile/i.test(x.name) && x.id !== it.id);
    const defaultWho = (opts.preselectSelf && selfHasBag) ? 'self' : (selfHasBag ? 'self' : (others[0]?.id || ''));

    const renderForm = (m) => {
      const targetId = m.querySelector('#trWho')?.value || defaultWho;
      const targetP = others.find(p => p.id === targetId);
      const targetHasBag = !isBagItem && targetP && (targetP.char.inventory || []).some(x => /valigia espandibile/i.test(x.name));
      const box = m.querySelector('#trDestWrap');
      if (!box) return;
      if (targetId === 'self' && selfHasBag) {
        const curInBag = !!it.container;
        box.innerHTML = `
          <label class="f">Dove riporlo
            <select id="trDest">
              <option value="" ${curInBag ? 'selected' : ''}>Zaino normale</option>
              <option value="Valigia Espandibile" ${!curInBag ? 'selected' : ''}>Valigia Espandibile</option>
            </select>
          </label>`;
      } else if (targetHasBag) {
        box.innerHTML = `
          <label class="f">Dove riporlo
            <select id="trDest">
              <option value="">Zaino normale</option>
              <option value="Valigia Espandibile" selected>Valigia Espandibile</option>
            </select>
          </label>`;
      } else {
        box.innerHTML = '<input type="hidden" id="trDest" value="">';
      }
    };

    openModal({
      title: `Scambia / Sposta: ${it.name}`,
      body: `
        <label class="f">Destinatario
          <select id="trWho">
            ${selfHasBag ? `<option value="self" ${defaultWho === 'self' ? 'selected' : ''}>${esc(c.name)} (sposta tra zaino e valigia)</option>` : ''}
            ${others.map(p => `<option value="${esc(p.id)}" ${defaultWho === p.id ? 'selected' : ''}>${esc(p.char.name || p.label)}</option>`).join('')}
          </select>
        </label>
        <div class="grid2">
          <label class="f">Quantità (disp. ${it.qty || 1})
            <input id="trQty" type="number" min="1" max="${it.qty || 1}" value="${it.qty || 1}">
          </label>
          <div id="trDestWrap"></div>
        </div>
        ${isBagItem ? '<p class="small muted" style="margin:4px 0 0">Trasferendo la Valigia Espandibile verranno trasferiti anche tutti gli oggetti contenuti al suo interno.</p>' : ''}
      `,
      foot: '<button class="btn house block" id="trSend">Conferma Trasferimento</button>',
      onMount: (m) => {
        renderForm(m);
        m.querySelector('#trWho').onchange = () => renderForm(m);
        m.querySelector('#trSend').onclick = () => {
          const who = m.querySelector('#trWho').value;
          const totalQty = +it.qty || 1;
          const qty = clamp(+m.querySelector('#trQty').value || 1, 1, totalQty);
          const container = m.querySelector('#trDest')?.value || '';
          const movedWeight = (+it.w || 0) * qty;

          if (who === 'self') {
            if ((it.container || '') === container) {
              toast(container ? `È già nella ${container}.` : 'È già nello zaino normale.');
              return;
            }
            if (container) {
              const curBagW = (c.inventory || []).reduce((t, x) => t + (x.container ? (+x.w || 0) * (+x.qty || 1) : 0), 0);
              if (curBagW + movedWeight > 500) {
                toast(`Capienza Valigia superata (${(curBagW + movedWeight).toFixed(1)} / 500 lb)!`);
                return;
              }
            }
            if (qty >= totalQty) {
              // Rimuovi l'originale e unisci se esiste già uno stack nella destinazione
              c.inventory = c.inventory.filter(x => x.id !== it.id);
              const moved = { ...it, id: it.id, qty: totalQty, equipped: container ? false : it.equipped, container };
              mergeOrPushItem(c.inventory, moved);
            } else {
              it.qty = totalQty - qty;
              const split = { ...it, id: uid(), qty, equipped: false, container };
              mergeOrPushItem(c.inventory, split);
            }
            closeModal();
            app.save();
            toast(container ? `${qty > 1 ? qty + '× ' : ''}${it.name} spostato in ${container}.` : `${qty > 1 ? qty + '× ' : ''}${it.name} estratto nello zaino.`);
            return;
          }

          const destP = others.find(p => p.id === who);
          if (!destP) return;
          destP.char.inventory = destP.char.inventory || [];
          if (container) {
            const destBagW = destP.char.inventory.reduce((t, x) => t + (x.container ? (+x.w || 0) * (+x.qty || 1) : 0), 0);
            if (destBagW + movedWeight > 500) {
              toast(`La Valigia di ${destP.char.name || destP.label} supererebbe i 500 lb!`);
              return;
            }
          }

          if (isBagItem) {
            // Sposta la valigia E tutto ciò che contiene
            const inside = (c.inventory || []).filter(x => x.container && /valigia espandibile/i.test(x.container));
            c.inventory = (c.inventory || []).filter(x => x.id !== it.id && !(x.container && /valigia espandibile/i.test(x.container)));
            destP.char.inventory.push({ ...it, id: uid(), equipped: false, container: '' });
            inside.forEach(x => destP.char.inventory.push({ ...x, id: uid(), equipped: false }));
          } else {
            const copy = { ...it, id: uid(), qty, equipped: false, container };
            mergeOrPushItem(destP.char.inventory, copy);
            if (totalQty <= qty) {
              c.inventory = c.inventory.filter(x => x.id !== it.id);
            } else {
              it.qty = totalQty - qty;
            }
          }
          destP.char.updated = Date.now();
          closeModal();
          app.save(true, true, true);
          toast(`${qty > 1 && !isBagItem ? qty + '× ' : ''}${it.name} consegnato a ${destP.char.name || destP.label}${container ? ` (${container})` : ''}.`);
        };
      },
    });
  }

  function openGearModal(c, app) {
    const items = c.inventory || [];
    openModal({
      title: 'Vestiario & Equipaggiamento',
      body: items.length ? items.map(it => `
        <label class="item" style="cursor:pointer">
          <input type="checkbox" data-gear-id="${esc(it.id)}" ${it.equipped ? 'checked' : ''}>
          <div class="main">
            <b>${esc(it.name)}</b>
            <div class="sub">${esc(it.cat || 'Oggetto')}${it.note ? ' · ' + esc(it.note) : ''}</div>
          </div>
        </label>`).join('') : '<div class="empty">Lo zaino è vuoto.</div>',
      foot: '<button class="btn house block" id="saveGearBtn">Applica Equipaggiamento</button>',
      onMount: (m) => {
        m.querySelector('#saveGearBtn').onclick = () => {
          const checked = new Set(Array.from(m.querySelectorAll('[data-gear-id]:checked')).map(x => x.dataset.gearId));
          items.forEach(it => {
            it.equipped = checked.has(it.id);
            if (it.equipped) it.container = '';
          });
          closeModal();
          app.save();
          toast('Equipaggiamento aggiornato.');
        };
      },
    });
  }

  function openConditionsModal(c, app) {
    const active = new Set(c.conditions || []);
    const body = CONDITIONS.map(([name, desc]) => `
      <label class="item" style="cursor:pointer">
        <input type="checkbox" data-cn="${esc(name)}" ${active.has(name) ? 'checked' : ''}>
        <div class="main"><b>${esc(name)}</b><div class="small muted">${esc(desc)}</div></div>
      </label>`).join('');
    openModal({
      title: 'Condizioni attive',
      body,
      foot: '<button class="btn house block" id="saveCond">Salva condizioni</button>',
      onMount: (m) => {
        m.querySelector('#saveCond').onclick = () => {
          c.conditions = Array.from(m.querySelectorAll('[data-cn]:checked')).map(x => x.dataset.cn);
          closeModal();
          app.save();
        };
      },
    });
  }

  function openPetModal(c, app) {
    const pet = c.petData;
    if (!pet) return;
    const abLabels = [['str', 'FOR'], ['dex', 'DES'], ['con', 'COS'], ['int', 'INT'], ['wis', 'SAG'], ['cha', 'CAR']];
    const statsHtml = abLabels.map(([k, it]) => {
      const v = pet.stats?.[k] ?? 10;
      const m = Math.floor((v - 10) / 2);
      return `<div class="stat"><div class="v">${v}</div><div class="l">${it} (${m >= 0 ? '+' : ''}${m})</div></div>`;
    }).join('');
    const withMe = pet.withOwner !== false;
    openModal({
      title: `Famiglio · ${pet.name}`,
      body: `
        <div class="center" style="margin-bottom:10px">
          <img src="${esc(pet.img)}" alt="${esc(pet.name)}" style="max-width:210px;max-height:210px;object-fit:contain;filter:drop-shadow(0 6px 12px rgba(0,0,0,.35));${withMe ? '' : 'opacity:.6'}">
          <div style="margin-top:6px">
            <button class="btn sm ${withMe ? 'house' : 'ghost'}" id="modalPetWithBtn">${withMe ? 'Stato: Con sé (tocca per cambiare)' : 'Stato: Lasciato al sicuro (tocca per portare con te)'}</button>
          </div>
        </div>
        <dl class="kv">
          <dt>Specie</dt><dd>${esc(pet.species)}</dd>
          <dt>Classificazione</dt><dd>${esc(pet.classification || 'X')}</dd>
          <dt>Taglia</dt><dd>${esc(pet.size || 'Minuscola')}</dd>
          <dt>Peso</dt><dd>${esc(pet.weight || '—')}</dd>
          <dt>Valore stimato</dt><dd>${esc(pet.value || '—')}</dd>
          <dt>CA / PF</dt><dd>CA ${esc(pet.ac)} · PF ${esc(pet.hp)}</dd>
          <dt>Velocità</dt><dd>${esc(pet.speed || '—')}</dd>
          <dt>Sensi</dt><dd>${esc(pet.senses || '—')}</dd>
        </dl>
        <div class="grid6" style="margin:10px 0">${statsHtml}</div>
        <p class="small">${esc(pet.desc || '')}</p>
        ${(pet.traits && pet.traits.length) ? `
          <div class="divider">Tratti &amp; Effetti Speciali</div>
          ${pet.traits.map(t => `<p class="small"><b>${esc(t.name)}.</b> ${esc(t.desc)}</p>`).join('')}
        ` : ''}
      `,
      foot: `
        <button class="btn ghost grow" id="renamePetBtn">Rinomina Famiglio</button>
        <button class="btn house grow" id="closePetBtn">Chiudi</button>
      `,
      onMount: (m) => {
        const mw = m.querySelector('#modalPetWithBtn');
        if (mw) mw.onclick = () => {
          pet.withOwner = pet.withOwner === false;
          app.save();
          openPetModal(c, app);
        };
        m.querySelector('#renamePetBtn').onclick = () => {
          const nm = prompt('Nuovo nome per il famiglio:', pet.name || '');
          if (!nm || !nm.trim()) return;
          pet.name = nm.trim();
          c.pet = pet.name;
          app.save();
          openPetModal(c, app);
          toast(`Famiglio rinominato in ${pet.name}!`);
        };
        m.querySelector('#closePetBtn').onclick = () => closeModal();
      },
    });
  }

  function openEditCharModal(c, app) {
    const isHouseElf = c.house === 'House-elf' || c.style === 'houseelf';
    const houses = Object.entries(HOUSE_STYLE);
    const bgs = (window.WW_REF?.backgrounds || []).map(b => b.name);
    const body = `
      <div class="grid2">
        <label class="f">Nome Personaggio<input id="eName" value="${esc(c.name)}"></label>
        <label class="f">Giocatore<input id="ePlayer" value="${esc(c.player)}"></label>
      </div>
      <div class="grid2">
        <label class="f">Casata
          <select id="eHouse">
            <option value="">— Nessuna —</option>
            ${houses.map(([k, v]) => `<option value="${esc(k)}" ${c.house === k ? 'selected' : ''}>${esc(v.it)}</option>`).join('')}
          </select>
        </label>
        <label class="f">Stile di Lancio
          <select id="eStyle">
            ${Object.values(STYLES).map(s => `<option value="${s.id}" ${c.style === s.id ? 'selected' : ''}>${esc(s.it)} (1d${s.hd})</option>`).join('')}
          </select>
        </label>
      </div>
      ${isHouseElf ? '' : `
      <div class="grid2">
        <label class="f">Scuola di Magia
          <select id="eSchool">
            <option value="">— Scegli —</option>
            ${SCHOOLS.map(s => `<option value="${s.id}" ${c.school === s.id ? 'selected' : ''}>${esc(s.it)}</option>`).join('')}
          </select>
        </label>
        <label class="f">Specializzazione<input id="eSpec" value="${esc(c.spec)}" placeholder="es. Duellante, Auror..."></label>
      </div>`}
      <div class="grid3">
        <label class="f">Livello<input id="eLvl" type="number" min="1" max="20" value="${c.level || 1}"></label>
        ${isHouseElf ? `<label class="f">Età<input id="eYear" type="number" min="1" max="300" value="${c.age || 169}"></label>` : `<label class="f">Anno Hogwarts<input id="eYear" type="number" min="1" max="7" value="${c.year || 1}"></label>`}
        <label class="f">PF Massimi<input id="eHpMax" type="number" min="1" value="${c.hp.max || 10}"></label>
      </div>
      <div class="grid3">
        <label class="f">Velocità (m)<input id="eSpd" type="number" step="0.5" value="${c.speed || 9}"></label>
        <label class="f">CA Override<input id="eAc" type="number" value="${esc(c.acOverride)}" placeholder="Auto"></label>
        ${isHouseElf ? '' : `
        <label class="f">Origine
          <select id="eBg">
            <option value="">— Nessuna —</option>
            ${bgs.map(b => `<option value="${esc(b)}" ${c.background === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}
          </select>
        </label>`}
      </div>
      <div class="divider">Caratteristiche</div>
      <div class="grid3">
        ${ABILITIES.map(a => `<label class="f">${a.it}<input type="number" min="1" max="30" id="e_${a.id}" value="${c.abilities[a.id]}"></label>`).join('')}
      </div>
      ${isHouseElf ? '' : `
      <div class="divider">Bacchetta &amp; Famiglio</div>
      <div class="grid2">
        <label class="f">Legno<input id="eWood" value="${esc(c.wand?.wood)}" placeholder="es. Agrifoglio"></label>
        <label class="f">Nucleo<input id="eCore" value="${esc(c.wand?.core)}" placeholder="es. Piuma di fenice"></label>
        <label class="f">Lunghezza<input id="eLen" value="${esc(c.wand?.length)}" placeholder="es. 11 pollici"></label>
        <label class="f">Flessibilità<input id="eFlex" value="${esc(c.wand?.flex)}" placeholder="es. Flessibile"></label>
        <label class="f">Patronus<input id="ePat" value="${esc(c.patronus)}" placeholder="es. Cervo"></label>
        <label class="f">Animale Magico<input id="ePet" value="${esc(c.petData?.name || c.pet)}" placeholder="es. Civetta"></label>
      </div>`}
    `;
    openModal({
      title: 'Modifica Scheda Personaggio',
      body,
      foot: '<button class="btn house block" id="saveEditChar">Salva Scheda</button>',
      onMount: (m) => {
        m.querySelector('#saveEditChar').onclick = () => {
          c.name = m.querySelector('#eName').value.trim();
          c.player = m.querySelector('#ePlayer').value.trim();
          c.house = m.querySelector('#eHouse').value;
          c.style = m.querySelector('#eStyle').value;
          if (!isHouseElf) {
            c.school = m.querySelector('#eSchool')?.value || '';
            c.spec = m.querySelector('#eSpec')?.value.trim() || '';
            c.year = clamp(+m.querySelector('#eYear')?.value || 1, 1, 7);
            c.background = m.querySelector('#eBg')?.value || '';
            c.wand = {
              ...(c.wand || {}),
              wood: m.querySelector('#eWood')?.value.trim() || '',
              core: m.querySelector('#eCore')?.value.trim() || '',
              length: m.querySelector('#eLen')?.value.trim() || '',
              flex: m.querySelector('#eFlex')?.value.trim() || '',
            };
            c.patronus = m.querySelector('#ePat')?.value.trim() || '';
            const petNm = m.querySelector('#ePet')?.value.trim() || '';
            c.pet = petNm;
            if (c.petData && petNm) c.petData.name = petNm;
          } else {
            c.age = clamp(+m.querySelector('#eYear')?.value || 169, 1, 300);
          }
          c.level = clamp(+m.querySelector('#eLvl').value || 1, 1, 20);
          const newMax = Math.max(1, +m.querySelector('#eHpMax').value || 10);
          if (c.hp.cur === c.hp.max) c.hp.cur = newMax;
          c.hp.max = newMax;
          c.hp.cur = Math.min(c.hp.cur, c.hp.max);
          c.speed = +m.querySelector('#eSpd').value || (isHouseElf ? 7.5 : 9);
          c.acOverride = m.querySelector('#eAc').value.trim();
          ABILITIES.forEach(a => c.abilities[a.id] = clamp(+m.querySelector('#e_' + a.id).value || 10, 1, 30));
          const p = app.currentPlayer();
          if (p && c.name) p.label = c.name;
          closeModal();
          app.save();
          toast('Scheda aggiornata.');
        };
      },
    });
  }

  // ==========================================================
  // 2. AZIONI POSSIBILI
  // ==========================================================
  function renderActions(root, app) {
    const c = getChar(app);
    if (!c) return;
    const d = derive(c);
    const knownSet = new Set(c.spells?.known || []);
    const allSpells = window.WW_SPELLS || [];
    const mySpells = allSpells.filter(s => knownSet.has(s.name));
    const spLeft = Math.max(0, d.spMax - (c.spUsed || 0));

    const matchTime = (sp, tab) => {
      const t = (sp.time || '').toLowerCase();
      if (tab === 'bonus') return t.includes('bonus');
      if (tab === 'reaction') return t.includes('reazion') || t.includes('reaction');
      if (tab === 'action') return (t.includes('azion') || t.includes('action')) && !t.includes('bonus');
      return false;
    };
    const tabSpells = mySpells.filter(sp => matchTime(sp, uiState.actionTab));
    const inv = c.inventory || [];
    const hasLute = inv.some(i => i.equipped && /^liuto di beda/i.test(i.name || ''));
    const hasViolin = inv.some(i => i.equipped && /^violino di beda/i.test(i.name || ''));
    const hasDelum = inv.some(i => i.equipped && (i.isDeluminator || /deluminatore|spegnino/i.test(i.name || '')));
    const showSpecialItems = window.FoundryBridge?.isConnected?.() && (hasLute || hasViolin || hasDelum);

    root.innerHTML = `
      <div class="seg">
        <button class="${uiState.actionTab === 'action' ? 'on' : ''}" data-at="action">Azione</button>
        <button class="${uiState.actionTab === 'bonus' ? 'on' : ''}" data-at="bonus">Bonus</button>
        <button class="${uiState.actionTab === 'reaction' ? 'on' : ''}" data-at="reaction">Reazione</button>
        <button class="${uiState.actionTab === 'free' ? 'on' : ''}" data-at="free">Movimento</button>
      </div>

      ${showSpecialItems ? `
        <section class="card house">
          <h2>Oggetti Speciali · Tavolo Live</h2>
          ${hasLute ? `
            <div class="item">
              <div class="main">
                <b>Liuto di Beda il Bardo</b>
                <div class="sub">Ricongiunge la Cesura di Robert (9 m · 1/riposo lungo)</div>
              </div>
              <button class="btn sm house" id="actPlayLute">Suona</button>
            </div>` : ''}
          ${hasViolin ? `
            <div class="item">
              <div class="main">
                <b>Violino di Beda il Bardo</b>
                <div class="sub">Ammalia fino a 3 creature entro 9 m (TS SAG CD 13)</div>
              </div>
              <button class="btn sm house" id="actPlayViolin">Suona</button>
            </div>` : ''}
          ${hasDelum ? `
            <div class="item">
              <div class="main">
                <b>Deluminatore (Spegnino)</b>
                <div class="sub">Assorbi o rilascia una fonte di luce sulla mappa</div>
              </div>
              <div class="row nowrap" style="gap:4px">
                <button class="btn sm ghost" id="actDelumAbs">1 Luce</button>
                <button class="btn sm" id="actDelumAbsAll">Tutte</button>
                <button class="btn sm house" id="actDelumRel">Rilascia</button>
              </div>
            </div>` : ''}
        </section>` : ''}

      ${d.spMax > 0 ? `
        <section class="card house">
          <div class="row" style="justify-content:space-between">
            <div>
              <b>Punti Stregoneria</b>
              <div class="small muted">Rimasti: <b>${spLeft} / ${d.spMax}</b></div>
            </div>
            <div class="row" style="gap:6px">
              <button class="btn sm ghost" id="spMinus">−1</button>
              <button class="btn sm ghost" id="spPlus">+1</button>
              <button class="btn sm" id="metaBtn">${(() => { const mi = availableMetamagic(c); return mi.maxChoices > 0 ? `Metamagia (${(c.metamagic || []).length}/${mi.maxChoices})` : 'Metamagia (Lv.3)'; })()}</button>
            </div>
          </div>
        </section>` : ''}

      ${tabSpells.length ? `
        <section class="card">
          <h2>I tuoi incantesimi (${uiState.actionTab === 'action' ? 'Azione' : uiState.actionTab === 'bonus' ? 'Azione Bonus' : 'Reazione'})</h2>
          ${tabSpells.map(sp => `
            <div class="item">
              <div class="lvlbadge">${sp.level === 0 ? 'T' : sp.level}</div>
              <div class="main" data-open-sp="${esc(sp.name)}">
                <b>${esc(sp.name)}</b>
                <div class="sub">${esc(sp.range)} · ${esc(sp.duration)}${sp.damage ? ' · ' + esc(sp.damage) : ''}</div>
              </div>
              <button class="btn sm ghost" data-cast-sp="${esc(sp.name)}">Lancia</button>
            </div>`).join('')}
        </section>` : ''}

      <section class="card">
        <h2>Azioni Disponibili</h2>
        ${(ACTIONS[uiState.actionTab] || []).map(([name, desc]) => `
          <div class="item">
            <div class="main">
              <b>${esc(name)}</b>
              <div class="small muted">${esc(desc)}</div>
            </div>
            ${window.FoundryBridge?.isConnected() ? `<button class="btn sm ghost" data-declare-act="${esc(name)}">Dichiara</button>` : ''}
          </div>`).join('')}
      </section>

      <section class="card dark">
        <h2>Smaterializzazione Rapida</h2>
        <p class="small muted" style="margin-top:0">Richiede bonus competenza +4 (Lv. 9+) e uno slot incantesimo (1°=3 m, 2°=15 m, 3°=60 m, 4°=300 m, 5°=1,5 km...).</p>
        <div class="row">
          <button class="btn sm" id="appRollNorm">Prova (${fmt(d.castMod)})</button>
          <button class="btn sm ghost" id="appRollAdv">Partenza calma (Vant.)</button>
        </div>
      </section>
    `;

    root.querySelectorAll('[data-at]').forEach(b => b.onclick = () => { uiState.actionTab = b.dataset.at; app.render(); });
    const actLute = root.querySelector('#actPlayLute');
    if (actLute) actLute.onclick = () => {
      window.FoundryBridge?.sendAction?.({
        type: 'lute',
        category: 'Vessillo dell\'Anima',
        name: 'Liuto di Beda il Bardo',
        sub: 'Ricongiungimento dell\'Anima',
        note: 'Melodia del Liuto: ricongiunge la Cesura di Robert sul tavolo.',
      });
    };
    const actViolin = root.querySelector('#actPlayViolin');
    if (actViolin) actViolin.onclick = () => {
      window.FoundryBridge?.sendAction?.({
        type: 'violin',
        category: 'Vessillo dell\'Anima',
        name: 'Violino di Beda il Bardo',
        sub: 'Melodia Ammaliante (TS SAG CD 13, 9 m)',
        range: '9 metri',
        save: 'SAG CD 13',
        note: 'Ammalia fino a 3 creature o persone entro 9 metri.',
      });
    };
    const actDA = root.querySelector('#actDelumAbs');
    if (actDA) actDA.onclick = () => {
      window.FoundryBridge?.sendInstantDeluminator?.({ mode: 'absorb' });
    };
    const actDR = root.querySelector('#actDelumRel');
    if (actDR) actDR.onclick = () => {
      window.FoundryBridge?.sendInstantDeluminator?.({ mode: 'release' });
    };
    const actDAA = root.querySelector('#actDelumAbsAll');
    if (actDAA) actDAA.onclick = () => {
      window.FoundryBridge?.sendInstantDeluminator?.({ mode: 'absorb_all' });
    };
    const spM = root.querySelector('#spMinus');
    if (spM) spM.onclick = () => { c.spUsed = Math.min(d.spMax, (c.spUsed || 0) + 1); app.save(); };
    const spP = root.querySelector('#spPlus');
    if (spP) spP.onclick = () => { c.spUsed = Math.max(0, (c.spUsed || 0) - 1); app.save(); };
    const mb = root.querySelector('#metaBtn');
    if (mb) mb.onclick = () => {
      const mi = availableMetamagic(c);
      if (mi.maxChoices === 0 && !mi.autoBonus.length) {
        toast(`La Metamagia si sblocca al 3° livello (${d.st.it}).`);
        return;
      }
      const chosen = new Set(c.metamagic || []);
      const renderMetaBody = (m) => {
        const curChosen = new Set(c.metamagic || []);
        const curMi = availableMetamagic(c);
        m.querySelector('.modal-body').innerHTML = `
          <div class="small muted" style="margin-bottom:8px">
            <b>${esc(d.st.it)} Lv.${d.lvl}:</b> puoi conoscere fino a <b>${curMi.maxChoices}</b> opzioni di Metamagia${curMi.autoBonus.length ? ` (+ ${curMi.autoBonus.length} gratuite di Stile)` : ''}.
          </div>
          ${curMi.active.length ? `
            <div class="divider">Le tue Metamagie attive</div>
            ${curMi.active.map(([n, desc]) => `
              <div class="item">
                <div class="main"><b>${esc(n)}</b><div class="small muted">${esc(desc)}</div></div>
              </div>`).join('')}
          ` : '<div class="small muted" style="margin-bottom:8px">Non hai ancora scelto nessuna Metamagia.</div>'}
          <div class="divider">Scegli le tue Metamagie (${curChosen.size}/${curMi.maxChoices})</div>
          ${curMi.selectable.map(([n, desc], idx) => {
            const on = curChosen.has(n);
            return `
              <label class="item" style="cursor:pointer">
                <input type="checkbox" data-meta-pick="${idx}" ${on ? 'checked' : ''} style="margin-right:8px">
                <div class="main"><b>${esc(n)}</b><div class="small muted">${esc(desc)}</div></div>
              </label>`;
          }).join('')}
        `;
        m.querySelectorAll('[data-meta-pick]').forEach(chk => chk.onchange = () => {
          const [nm] = mi.selectable[+chk.dataset.metaPick];
          c.metamagic = c.metamagic || [];
          if (chk.checked) {
            if (c.metamagic.length >= mi.maxChoices) {
              chk.checked = false;
              toast(`Puoi scegliere al massimo ${mi.maxChoices} Metamagie a questo livello.`);
              return;
            }
            if (!c.metamagic.includes(nm)) c.metamagic.push(nm);
          } else {
            c.metamagic = c.metamagic.filter(x => x !== nm);
          }
          app.save(false);
          renderMetaBody(m);
        });
      };
      openModal({
        title: 'Metamagia Disponibile',
        body: '',
        onMount: renderMetaBody,
        foot: '<button class="btn house block" id="metaDoneBtn">Chiudi</button>',
      });
      const md = document.querySelector('#metaDoneBtn');
      if (md) md.onclick = () => { closeModal(); app.render(); };
    };

    root.querySelectorAll('[data-open-sp]').forEach(el => el.onclick = () => {
      const sp = allSpells.find(s => s.name === el.dataset.openSp);
      if (sp) openSpellForChar(sp, c, app);
    });
    root.querySelectorAll('[data-cast-sp]').forEach(el => el.onclick = () => {
      const sp = allSpells.find(s => s.name === el.dataset.castSp);
      if (sp) castSpell(sp, c, app);
    });
    root.querySelectorAll('[data-declare-act]').forEach(el => el.onclick = () => {
      const actName = el.dataset.declareAct;
      const cat = uiState.actionTab;
      const catLabel = cat === 'action' ? 'Azione' : cat === 'bonus' ? 'Azione Bonus' : cat === 'reaction' ? 'Reazione' : 'Movimento';
      window.FoundryBridge?.sendAction({
        type: cat === 'free' && /movimento/i.test(actName) ? 'move' : 'action',
        category: catLabel,
        name: actName,
        time: catLabel,
      });
    });

    const handleApp = (mode) => {
      const r = rollCheck({ label: 'Smaterializzazione', bonus: d.castMod, mode });
      const outcome = r.total >= 15 ? 'Arrivo perfetto!' : r.total >= 11 ? 'Fuori bersaglio (d20%)' : r.total >= 7 ? 'Ti fermi in tempo (nessun effetto)' : r.total >= 5 ? 'Spaccamento minore + fuori bersaglio' : 'Spaccamento grave! (d100%)';
      toast(`Smaterializzazione (${r.total}): ${outcome}`, 4200);
    };
    root.querySelector('#appRollNorm').onclick = () => handleApp('norm');
    root.querySelector('#appRollAdv').onclick = () => handleApp('adv');
  }

  // ==========================================================
  // 3. INCANTESIMI & SLOT
  // ==========================================================
  function declareSpell(sp, spentSlot = false, charObj = null) {
    if (!window.FoundryBridge?.isConnected()) return;
    if (/^lumos\/nox$/i.test(sp.name || '')) {
      const ch = charObj || window.App?.currentPlayer?.()?.char;
      const known = !!(ch?.spells?.known || []).includes('Lumos/Nox');
      if (!known) {
        toast('Non conosci Lumos/Nox: non puoi usarlo sulla mappa!');
        return;
      }
      window.FoundryBridge.sendInstantLumos({ knowsLumos: true });
      return;
    }
    window.FoundryBridge.sendAction({
      type: 'spell',
      category: 'Incantesimo',
      name: sp.name,
      sub: sp.sub || '',
      level: sp.level,
      school: sp.school || '',
      time: sp.time || '',
      range: sp.range || '',
      damage: sp.damage || '',
      dmgType: sp.dmgType || '',
      save: sp.save || '',
      spentSlot,
    });
  }

  function castSpell(sp, c, app) {
    const d = derive(c);
    const isHouseElf = c.house === 'House-elf' || c.style === 'houseelf';
    const isInnateFree = isHouseElf && d.lvl >= 3 && sp.name === 'Ventus';
    if (sp.level === 0 || isInnateFree) {
      if (window.FoundryBridge?.isConnected()) {
        declareSpell(sp, false, c);
      } else {
        toast(isInnateFree ? `Lanciato ${sp.name} (Magia Innata · 0 slot spesi).` : `Lanciato trucchetto ${sp.name}.`);
      }
      return;
    }
    const max = d.slots[sp.level - 1] || 0;
    const used = +(c.slotsUsed?.[sp.level] || 0);
    if (max === 0) { toast(`Non hai ancora slot di ${sp.level}° livello.`); return; }
    if (used >= max) { toast(`Slot di ${sp.level}° livello esauriti.`); return; }
    c.slotsUsed = c.slotsUsed || {};
    c.slotsUsed[sp.level] = used + 1;
    const sent = window.FoundryBridge?.isConnected();
    toast(`Lanciato ${sp.name} (slot ${sp.level}°: ${max - used - 1}/${max} rimasti)${sent ? ' · inviato al tavolo' : ''}`);
    if (sent) {
      window.FoundryBridge.sendAction({
        type: 'spell',
        category: 'Incantesimo',
        name: sp.name,
        sub: sp.sub || '',
        level: sp.level,
        school: sp.school || '',
        time: sp.time || '',
        range: sp.range || '',
        damage: sp.damage || '',
        dmgType: sp.dmgType || '',
        save: sp.save || '',
        spentSlot: true,
      }, { silent: true });
    }
    app.save();
  }

  function openSpellForChar(sp, c, app) {
    const known = new Set(c.spells?.known || []);
    const isKnown = known.has(sp.name);
    const elig = spellEligibility(sp, c);
    spellDetailModal(sp, {
      char: c,
      isKnown,
      elig,
      onToggleKnown: () => {
        c.spells = c.spells || { known: [], fav: [] };
        if (isKnown) {
          c.spells.known = c.spells.known.filter(x => x !== sp.name);
          toast(`Rimosso ${sp.name}`);
        } else {
          if (!elig.ok) { toast(elig.reason); return; }
          c.spells.known.push(sp.name);
          toast(`Imparato ${sp.name}`);
        }
        app.save();
      },
      onCast: isKnown ? () => castSpell(sp, c, app) : (sp.level > 0 ? () => castSpell(sp, c, app) : null),
      onDeclare: (window.FoundryBridge?.isConnected() && (isKnown || !/^lumos\/nox$/i.test(sp.name || '')))
        ? () => declareSpell(sp, false, c)
        : null,
    });
  }

  function renderSpells(root, app) {
    const c = getChar(app);
    if (!c) return;
    const d = derive(c);
    const allSpells = window.WW_SPELLS || [];
    const known = new Set(c.spells?.known || []);
    const fav = new Set(c.spells?.fav || []);
    const sch = SCHOOLS.find(s => s.id === c.school);
    const learnableSet = new Set(allSpells.filter(sp => !known.has(sp.name) && spellEligibility(sp, c).ok).map(sp => sp.name));

    const q = uiState.spellQ.trim().toLowerCase();
    const list = allSpells.filter(sp => {
      if (uiState.spellMode === 'known' && !known.has(sp.name)) return false;
      if (uiState.spellMode === 'learn' && !learnableSet.has(sp.name)) return false;
      if (uiState.spellLvl !== 'all' && sp.level !== +uiState.spellLvl) return false;
      if (uiState.spellSchool !== 'all' && sp.school !== uiState.spellSchool) return false;
      if (q && !(sp.name.toLowerCase().includes(q) || (sp.sub || '').toLowerCase().includes(q) || (sp.tags || '').toLowerCase().includes(q))) return false;
      return true;
    }).sort((a, b) => (fav.has(b.name) - fav.has(a.name)) || (a.level - b.level) || a.name.localeCompare(b.name));

    const isHouseElf = c.house === 'House-elf' || c.style === 'houseelf';
    const elfInnate = isHouseElf ? new Set(['Accio', 'Politio', ...(d.lvl >= 3 ? ['Ventus'] : [])]) : new Set();
    const freeSet = new Set(FREE_SPELLS || []);
    const knownCantrips = allSpells.filter(s => s.level === 0 && known.has(s.name) && !freeSet.has(s.name) && !elfInnate.has(s.name) && (isHouseElf || !/Scuola di Magia\s*-/i.test(s.tags || ''))).length;
    const knownLeveled = allSpells.filter(s => s.level > 0 && known.has(s.name) && !elfInnate.has(s.name) && (isHouseElf || !/Scuola di Magia\s*-/i.test(s.tags || ''))).length;

    root.innerHTML = `
      <section class="card house">
        <h2>Slot Incantesimo
          <span class="small muted act">CD ${d.dc} · Att. ${fmt(d.atk)}</span>
        </h2>
        ${d.slots.map((max, idx) => {
          const lv = idx + 1;
          const used = +(c.slotsUsed?.[lv] || 0);
          return `
            <div class="slotrow">
              <div class="lv">${lv}° liv.</div>
              <div class="pips">
                ${Array.from({ length: max }, (_, i) => `<button class="pip slot-img-pip ${i < (max - used) ? '' : 'used'}" data-slot-lv="${lv}" data-slot-i="${i}" aria-label="Slot ${lv}"><img src="assets/miscellaneous/slot.webp" alt=""></button>`).join('')}
              </div>
              <span class="small muted" style="margin-left:auto">${max - used}/${max}</span>
            </div>`;
        }).join('')}
        <div class="small muted" style="margin-top:6px">
          Conosciuti: <b>${knownCantrips}/${d.row.cantrips}</b> trucchetti · <b>${knownLeveled}/${d.row.known}</b> incantesimi
        </div>
      </section>

      <div class="seg">
        <button class="${uiState.spellMode === 'known' ? 'on' : ''}" data-sm="known">I miei (${known.size})</button>
        <button class="${uiState.spellMode === 'learn' ? 'on' : ''}" data-sm="learn">Imparabili (${learnableSet.size})</button>
        <button class="${uiState.spellMode === 'all' ? 'on' : ''}" data-sm="all">Grimorio (${allSpells.length})</button>
      </div>

      ${uiState.spellMode === 'learn' ? `
        <section class="card" style="padding:10px 12px">
          <div class="small">
            <b>Idonei per te</b> (${esc(d.st.it)} Lv.${d.lvl}${sch ? ' · ' + esc(sch.it) : ''}): fino al <b>${d.slots.length}° livello</b>.<br>
            <span class="muted">Spazi disponibili: <b>${Math.max(0, d.row.cantrips - knownCantrips)}</b> trucchetti · <b>${Math.max(0, d.row.known - knownLeveled)}</b> incantesimi.</span>
          </div>
        </section>` : ''}

      <div class="searchbar">
        <input id="spSearch" type="search" placeholder="Cerca incantesimo (es. Expelliarmus, Protego, Oscuro)..." value="${esc(uiState.spellQ)}">
        <div class="chips dark" style="margin-top:6px">
          <button class="chip ${uiState.spellLvl === 'all' ? 'on' : ''}" data-sl="all">Tutti</button>
          <button class="chip ${uiState.spellLvl === '0' ? 'on' : ''}" data-sl="0">T</button>
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(l => `<button class="chip ${uiState.spellLvl === String(l) ? 'on' : ''}" data-sl="${l}">${l}°</button>`).join('')}
        </div>
        <div class="chips dark" style="margin-top:4px">
          <button class="chip ${uiState.spellSchool === 'all' ? 'on' : ''}" data-ss="all">Tutte le scuole</button>
          ${Object.entries(SCHOOL_IT).map(([k, it]) => `<button class="chip ${uiState.spellSchool === k ? 'on' : ''}" data-ss="${k}">${esc(it)}</button>`).join('')}
        </div>
      </div>

      <section class="card">
        ${list.length ? list.map(sp => {
          const isFav = fav.has(sp.name);
          const isFree = freeSet.has(sp.name);
          const isInnate = elfInnate.has(sp.name) && !isFree;
          const tagNote = /Dark|Oscur|Senza Perdono/i.test(sp.tags || '') ? ' · Oscuro' : /Defens|Difens/i.test(sp.tags || '') ? ' · Difensivo' : '';
          const rollNote = /tiro per colpire/i.test(sp.save || '')
            ? ` · Colpire ${fmt(d.atk)}`
            : /^(FOR|DES|COS|INT|SAG|CAR)$/i.test(String(sp.save || '').trim())
              ? ` · TS ${sp.save} CD ${d.dc}`
              : '';
          return `
            <div class="item">
              <div class="lvlbadge">${sp.level === 0 ? 'T' : sp.level}</div>
              <div class="main" data-sp-open="${esc(sp.name)}">
                <b>${esc(sp.name)}${isFree ? ' <span class="chip sch-tag" style="font-size:.66rem;padding:1px 6px">Gratuito</span>' : isInnate ? ' <span class="chip sch-tag" style="font-size:.66rem;padding:1px 6px">Innato · 0 slot</span>' : ''}</b>
                <div class="sub">${esc(SCHOOL_IT[sp.school] || sp.school)} · ${esc(sp.time)}${tagNote}${rollNote}${sp.damage ? ' · ' + esc(sp.damage) : ''}</div>
              </div>
              ${uiState.spellMode === 'learn'
                ? `<button class="btn sm house" data-sp-learn="${esc(sp.name)}">+ Impara</button>`
                : `<button class="star ${isFav ? 'on' : ''}" data-sp-fav="${esc(sp.name)}" aria-label="Preferito">${I.star('ico', isFav)}</button>`}
            </div>`;
        }).join('')
          : `<div class="empty">${uiState.spellMode === 'known' ? 'Non hai ancora aggiunto incantesimi.<br>Passa a "Imparabili" per sceglierli.' : uiState.spellMode === 'learn' ? 'Nessun altro incantesimo apprendibile al tuo livello, scuola e stile attuali.' : 'Nessun incantesimo trovato.'}</div>`}
      </section>
    `;

    root.querySelectorAll('[data-slot-lv]').forEach(pip => pip.onclick = () => {
      const lv = +pip.dataset.slotLv;
      const max = d.slots[lv - 1] || 0;
      const used = +(c.slotsUsed?.[lv] || 0);
      const isAvail = !pip.classList.contains('used');
      c.slotsUsed = c.slotsUsed || {};
      c.slotsUsed[lv] = isAvail ? Math.min(max, used + 1) : Math.max(0, used - 1);
      app.save();
    });

    root.querySelectorAll('[data-sm]').forEach(b => b.onclick = () => { uiState.spellMode = b.dataset.sm; app.render(); });
    root.querySelectorAll('[data-sl]').forEach(b => b.onclick = () => { uiState.spellLvl = b.dataset.sl; app.render(); });
    root.querySelectorAll('[data-ss]').forEach(b => b.onclick = () => { uiState.spellSchool = b.dataset.ss; app.render(); });

    const inp = root.querySelector('#spSearch');
    inp.oninput = () => {
      uiState.spellQ = inp.value;
      const pos = inp.selectionStart;
      app.render();
      const inp2 = document.querySelector('#spSearch');
      if (inp2) { inp2.focus(); inp2.setSelectionRange(pos, pos); }
    };

    root.querySelectorAll('[data-sp-open]').forEach(el => el.onclick = () => {
      const sp = allSpells.find(s => s.name === el.dataset.spOpen);
      if (sp) openSpellForChar(sp, c, app);
    });
    root.querySelectorAll('[data-sp-learn]').forEach(b => b.onclick = () => {
      const sp = allSpells.find(s => s.name === b.dataset.spLearn);
      if (!sp) return;
      const elig = spellEligibility(sp, c);
      if (!elig.ok) { toast(elig.reason); return; }
      c.spells = c.spells || { known: [], fav: [] };
      if (!c.spells.known.includes(sp.name)) c.spells.known.push(sp.name);
      toast(`Imparato ${sp.name}!`);
      app.save();
    });
    root.querySelectorAll('[data-sp-fav]').forEach(b => b.onclick = () => {
      const name = b.dataset.spFav;
      const sp = allSpells.find(s => s.name === name);
      c.spells = c.spells || { known: [], fav: [] };
      if (c.spells.fav.includes(name)) c.spells.fav = c.spells.fav.filter(x => x !== name);
      else {
        if (!c.spells.known.includes(name) && sp) {
          const elig = spellEligibility(sp, c);
          if (!elig.ok) { toast(elig.reason); return; }
          c.spells.known.push(name);
        }
        c.spells.fav.push(name);
      }
      app.save();
    });
  }

  // ==========================================================
  // 4. ZAINO & PORTAFOGLIO
  // ==========================================================
  function renderBag(root, app) {
    const c = getChar(app);
    if (!c) return;
    const d = derive(c);
    c.wallet = c.wallet || { g: 0, s: 0, k: 0, r: 0 };
    const totalKnuts = walletKnuts(c.wallet);
    const equiv = knutsToWallet(totalKnuts, false);

    root.innerHTML = `
      <div class="seg">
        <button class="${uiState.bagTab === 'bag' ? 'on' : ''}" data-bt="bag">Zaino (${(c.inventory || []).length})</button>
        <button class="${uiState.bagTab === 'wallet' ? 'on' : ''}" data-bt="wallet">Portafoglio</button>
        <button class="${uiState.bagTab === 'tools' ? 'on' : ''}" data-bt="tools">Strumenti</button>
      </div>

      ${uiState.bagTab === 'bag' ? `
        <section class="card house">
          <div class="row" style="justify-content:space-between">
            <div>
              <b>Peso trasportato${d.encumbered ? ' <span class="chip malus-tag" style="font-size:.66rem;padding:1px 6px">Sovraccarico</span>' : ''}</b>
              <div class="small muted">${d.weight.toFixed(1)} / ${d.carry.toFixed(0)} lb (${(d.weight * 0.4536).toFixed(1)} / ${(d.carry * 0.4536).toFixed(1)} kg)${d.hasBag ? ` · Nella Valigia: ${d.bagWeight.toFixed(1)} / 500 lb` : ''}</div>
              ${d.encumbered ? '<div class="small" style="color:var(--bad);margin-top:3px">Carico eccessivo per la tua età/Forza: velocità ridotta e svantaggio alle prove fisiche.</div>' : ''}
            </div>
            <div class="row" style="gap:6px">
              <button class="btn sm ghost" id="catItemBtn">Catalogo</button>
              <button class="btn sm house" id="addItemBtn">+ Oggetto</button>
            </div>
          </div>
        </section>

        <section class="card">
          <h2>Oggetti nello Zaino</h2>
          ${(c.inventory || []).length ? c.inventory.map(it => {
            const thumb = itemImage(it, c);
            const isPot = /pozion|essenza|elisir|antidoto|unguento|filtro|siero|balsamo|tonico/i.test(`${it.cat || ''} ${it.name || ''}`);
            const pot = isPot ? findPotion(it.name) : null;
            const potShort = pot?.effects ? pot.effects.replace(/\*/g, '').slice(0, 95) + (pot.effects.length > 95 ? '...' : '') : '';
            const noteTxt = (it.note && !/^pozione$/i.test(it.note.trim())) ? it.note : '';
            return `
            <div class="item">
              ${thumb ? `<div class="gear-thumb" data-view-bag="${esc(it.id)}" style="cursor:pointer"><img src="${esc(thumb)}" alt=""></div>` : ''}
              <div class="main" data-view-bag="${esc(it.id)}">
                <b>${it.equipped ? '[Equipaggiato] ' : ''}${esc(it.name)} ${it.qty > 1 ? `×${it.qty}` : ''}${it.container ? ` <span class="chip sch-tag" style="font-size:.64rem;padding:1px 6px">${esc(it.container)}</span>` : ''}</b>
                <div class="sub">${esc(it.cat || 'Oggetto')}${it.w ? ` · ${(+it.qty || 1) > 1 ? `${it.w} lb ×${it.qty} (${((+it.w || 0) * (+it.qty || 1)).toFixed(1).replace(/\.0$/, '')} lb)` : `${it.w} lb`}` : ''}${noteTxt ? ` · ${esc(noteTxt)}` : ''}</div>
                ${potShort ? `<div class="small muted" style="margin-top:2px;font-size:.76rem;line-height:1.3">${esc(potShort)}</div>` : ''}
              </div>
              <div class="row nowrap" style="gap:4px">
                <button class="btn sm ghost" data-it-dec="${it.id}">−</button>
                <button class="btn sm ghost" data-it-inc="${it.id}">+</button>
              </div>
            </div>`;
          }).join('')
            : `<div class="empty">Lo zaino è vuoto.<br>Aggiungi oggetti o il Pacchetto Studente dal Catalogo.</div>`}
        </section>
      ` : uiState.bagTab === 'wallet' ? `
        <section class="card house">
          <div class="row" style="justify-content:space-between">
            <div>
              <b>Totale Gringott</b>
              <div class="small muted">Equivalente: ${fmtMoney(equiv)}</div>
            </div>
            <button class="btn sm house" id="txBtn">± Transazione</button>
          </div>
        </section>

        <section class="card">
          <h2>Monete del Mondo Magico</h2>
          <div class="small muted" style="margin-bottom:10px">1 Galeone = 17 Falci = 493 Zellini · 1 Rubino = 20 Galeoni</div>
          ${[
            ['r', 'assets/money/rubino_gringott.webp', 'Rubini Gringott', '20 Galeoni'],
            ['g', 'assets/money/galeone.webp', 'Galeoni (Oro)', '17 Falci'],
            ['s', 'assets/money/falce.webp', 'Falci (Argento)', '29 Zellini'],
            ['k', 'assets/money/zellino.webp', 'Zellini (Bronzo)', 'Valuta base'],
          ].map(([key, img, nm, sub]) => `
            <div class="coin">
              <div class="coin-img"><img src="${img}" alt="${nm}"></div>
              <div class="grow">
                <div class="amt">${c.wallet[key] || 0}</div>
                <div class="nm">${nm} · ${sub}</div>
              </div>
              <div class="row nowrap" style="gap:4px">
                <button class="btn sm ghost" data-c-dec="${key}">−</button>
                <button class="btn sm" data-c-inc="${key}">+</button>
              </div>
            </div>`).join('')}
          <button class="btn ghost block sm" id="normCoinsBtn" style="margin-top:6px">Converti resto (Falci -> Galeoni)</button>
        </section>

        ${(c.walletLog || []).length ? `
          <section class="card">
            <h2>Registro Movimenti</h2>
            ${c.walletLog.slice(0, 15).map(l => `
              <div class="item">
                <div class="main">
                  <b>${esc(l.desc || 'Movimento')}</b>
                  <div class="sub">${esc(l.at)}</div>
                </div>
                <b style="color:${l.sign === '+' ? 'var(--ok)' : 'var(--bad)'}">${l.sign}${esc(l.amt)}</b>
              </div>`).join('')}
          </section>` : ''}
      ` : (() => {
        const allFrogs = window.WW_FROGS || [];
        const ownedNums = c.frogCards || [];
        const counts = {};
        ownedNums.forEach(n => { counts[n] = (counts[n] || 0) + 1; });
        const uniqueCards = Object.keys(counts).map(n => allFrogs.find(f => f.num === +n)).filter(Boolean).sort((a, b) => a.num - b.num);
        const rarityCls = (r) => 'rarity-' + String(r || 'Comune').toLowerCase().replace(/\s+/g, '-');
        const drawn = uiState.lastFrog;
        return `
          <section class="card house">
            <h2>Estrazione Cioccorane</h2>
            <p class="small muted" style="margin-top:0">Probabilità: Comune 55% · Non Comune 30% · Rara 11% · Leggendaria 4%.</p>
            <button class="btn house block" id="drawFrogBtn">Scarta una Cioccorana (Estrai Figurina)</button>
            ${drawn ? `
              <div class="frog-card-draw">
                <img src="${esc(drawn.img)}" alt="${esc(drawn.name)}">
                <div><span class="chip ${rarityCls(drawn.rarity)}">${esc(drawn.rarity)}</span></div>
                <h3 style="margin:6px 0 2px">#${drawn.num} · ${esc(drawn.name)}</h3>
                <p class="small" style="margin:4px 0 10px">${esc(drawn.bio)}</p>
                <button class="btn sm" id="addFrogBtn">+ Aggiungi all'Album nello Zaino</button>
              </div>` : ''}
          </section>

          <section class="card">
            <h2>Album delle Cioccorane (${uniqueCards.length} / ${allFrogs.length} · tot. ${ownedNums.length})</h2>
            ${uniqueCards.length ? uniqueCards.map(fc => `
              <div class="item">
                <div class="gear-thumb" data-frog-open="${fc.num}" style="cursor:pointer"><img src="${esc(fc.img)}" alt=""></div>
                <div class="main" data-frog-open="${fc.num}">
                  <b>#${fc.num} · ${esc(fc.name)}${counts[fc.num] > 1 ? ` ×${counts[fc.num]}` : ''}</b>
                  <div class="sub"><span class="chip ${rarityCls(fc.rarity)}" style="font-size:.64rem;padding:1px 6px">${esc(fc.rarity)}</span> ${esc(fc.bio)}</div>
                </div>
              </div>`).join('')
              : '<div class="empty">Nessuna figurina ancora raccolta.</div>'}
          </section>
        `;
      })()}
    `;

    root.querySelectorAll('[data-bt]').forEach(b => b.onclick = () => { uiState.bagTab = b.dataset.bt; app.render(); });

    if (uiState.bagTab === 'bag') {
      root.querySelector('#addItemBtn').onclick = () => openItemModal(null, c, app);
      root.querySelector('#catItemBtn').onclick = () => openCatalogModal(c, app);
      root.querySelectorAll('[data-view-bag]').forEach(el => el.onclick = () => {
        const it = c.inventory.find(x => x.id === el.dataset.viewBag);
        if (it) openItemDetailModal(it, c, app);
      });
      root.querySelectorAll('[data-it-inc]').forEach(b => b.onclick = () => {
        const it = c.inventory.find(x => x.id === b.dataset.itInc);
        if (it) { it.qty = (+it.qty || 1) + 1; app.save(); }
      });
      root.querySelectorAll('[data-it-dec]').forEach(b => b.onclick = () => {
        const it = c.inventory.find(x => x.id === b.dataset.itDec);
        if (!it) return;
        if ((+it.qty || 1) <= 1) {
          if (confirm(`Rimuovere "${it.name}" dallo zaino?`)) c.inventory = c.inventory.filter(x => x.id !== it.id);
        } else it.qty--;
        app.save();
      });
    } else if (uiState.bagTab === 'wallet') {
      root.querySelectorAll('[data-c-inc]').forEach(b => b.onclick = () => {
        c.wallet[b.dataset.cInc] = (c.wallet[b.dataset.cInc] || 0) + 1; app.save();
      });
      root.querySelectorAll('[data-c-dec]').forEach(b => b.onclick = () => {
        c.wallet[b.dataset.cDec] = Math.max(0, (c.wallet[b.dataset.cDec] || 0) - 1); app.save();
      });
      root.querySelector('#normCoinsBtn').onclick = () => {
        const rubies = c.wallet.r || 0;
        const rest = walletKnuts({ g: c.wallet.g, s: c.wallet.s, k: c.wallet.k, r: 0 });
        const conv = knutsToWallet(rest, false);
        c.wallet = { ...conv, r: rubies };
        toast('Monete convertite.');
        app.save();
      };
      root.querySelector('#txBtn').onclick = () => openTxModal(c, app);
    } else if (uiState.bagTab === 'tools') {
      const allFrogs = window.WW_FROGS || [];
      root.querySelector('#drawFrogBtn').onclick = () => {
        const r = Math.random();
        const targetRarity = r < 0.55 ? 'Comune' : r < 0.85 ? 'Non Comune' : r < 0.96 ? 'Rara' : 'Leggendaria';
        const pool = allFrogs.filter(f => f.rarity === targetRarity);
        const pick = (pool.length ? pool : allFrogs)[Math.floor(Math.random() * (pool.length || allFrogs.length))];
        uiState.lastFrog = pick;
        app.render();
      };
      const addBtn = root.querySelector('#addFrogBtn');
      if (addBtn && uiState.lastFrog) addBtn.onclick = () => {
        const fc = uiState.lastFrog;
        c.frogCards = c.frogCards || [];
        c.frogCards.push(fc.num);
        // Aggiorna o crea la voce riepilogativa nello zaino
        c.inventory = c.inventory || [];
        let entry = c.inventory.find(x => /carte dei maghi|cioccoran/i.test(x.name));
        if (!entry) {
          entry = { id: uid(), name: 'Carte dei Maghi (Cioccorane)', cat: 'Collezione', qty: 0, w: 0, equipped: false, note: '' };
          c.inventory.push(entry);
        }
        entry.qty = c.frogCards.length;
        entry.note = 'Numeri: ' + [...new Set(c.frogCards)].sort((a, b) => a - b).join(', ');
        toast(`Aggiunta figurina #${fc.num} ${fc.name}!`);
        uiState.lastFrog = null;
        app.save();
      };
      root.querySelectorAll('[data-frog-open]').forEach(el => el.onclick = () => {
        const fc = allFrogs.find(f => f.num === +el.dataset.frogOpen);
        if (!fc) return;
        openModal({
          title: `#${fc.num} · ${fc.name}`,
          body: `
            <div class="center">
              <img src="${esc(fc.img)}" alt="${esc(fc.name)}" style="width:140px;height:140px;object-fit:contain;margin-bottom:8px">
              <div><span class="chip">${esc(fc.tier)} · ${esc(fc.rarity)}</span></div>
            </div>
            <p style="margin-top:10px">${esc(fc.bio)}</p>
          `,
        });
      });
    }
  }

  function openItemModal(it, c, app) {
    const isNew = !it;
    const v = it || { name: '', cat: 'Equipaggiamento', qty: 1, w: 0, note: '', equipped: false };
    openModal({
      title: isNew ? 'Nuovo Oggetto' : 'Modifica Oggetto',
      body: `
        <label class="f">Nome<input id="itName" value="${esc(v.name)}" placeholder="es. Pozione Polisucco"></label>
        <div class="grid3">
          <label class="f">Categoria<input id="itCat" value="${esc(v.cat)}"></label>
          <label class="f">Quantità<input id="itQty" type="number" min="1" value="${v.qty || 1}"></label>
          <label class="f">Peso (lb)<input id="itW" type="number" step="0.1" min="0" value="${v.w || 0}"></label>
        </div>
        <label class="f">Note / Effetto<textarea id="itNote" placeholder="Effetti, cariche, CA...">${esc(v.note)}</textarea></label>
        <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" id="itEq" ${v.equipped ? 'checked' : ''}> Equipaggiato / Indossato</label>
      `,
      foot: `
        <button class="btn house grow" id="saveIt">Salva</button>
        ${!isNew ? '<button class="btn danger" id="delIt">Elimina</button>' : ''}
      `,
      onMount: (m) => {
        m.querySelector('#saveIt').onclick = () => {
          const name = m.querySelector('#itName').value.trim();
          if (!name) { toast('Inserisci un nome.'); return; }
          const obj = {
            id: v.id || uid(), name,
            cat: m.querySelector('#itCat').value.trim() || 'Oggetto',
            qty: Math.max(1, +m.querySelector('#itQty').value || 1),
            w: Math.max(0, +m.querySelector('#itW').value || 0),
            note: m.querySelector('#itNote').value.trim(),
            equipped: m.querySelector('#itEq').checked,
          };
          c.inventory = c.inventory || [];
          if (isNew) c.inventory.push(obj);
          else Object.assign(it, obj);
          closeModal();
          app.save();
        };
        const del = m.querySelector('#delIt');
        if (del) del.onclick = () => {
          c.inventory = c.inventory.filter(x => x.id !== it.id);
          closeModal();
          app.save();
        };
      },
    });
  }

  function openCatalogModal(c, app) {
    const allPotions = (window.WW_REF?.potions || []);
    const hasBag = (c.inventory || []).some(x => /valigia espandibile/i.test(x.name || ''));
    let filterTab = 'all';
    let query = '';
    const addedCounts = {};

    const renderList = (m) => {
      const q = query.trim().toLowerCase();
      const equipHits = (filterTab === 'potions') ? [] : CATALOG.filter(it =>
        !q || it.name.toLowerCase().includes(q) || (it.cat || '').toLowerCase().includes(q) || (it.note || '').toLowerCase().includes(q)
      );
      const potHits = (filterTab === 'equip') ? [] : allPotions.filter(p =>
        !q || p.name.toLowerCase().includes(q) || (p.rarity || '').toLowerCase().includes(q) ||
        (p.effects || '').toLowerCase().includes(q) || (p.ingredients || []).some(i => i.toLowerCase().includes(q))
      );

      const box = m.querySelector('#catList');
      if (!box) return;
      if (!equipHits.length && !potHits.length) {
        box.innerHTML = '<div class="empty">Nessun oggetto o pozione trovato.</div>';
        return;
      }

      let html = '';
      if (equipHits.length) {
        html += `<div class="divider">Equipaggiamento &amp; Mantelli (${equipHits.length})</div>`;
        html += equipHits.map(it => {
          const origIdx = CATALOG.indexOf(it);
          const cnt = addedCounts[`c:${it.name}`] || 0;
          return `
            <div class="item">
              ${it.img ? `<div class="gear-thumb"><img src="${esc(it.img)}" loading="lazy" alt=""></div>` : ''}
              <div class="main">
                <b>${esc(it.name)}</b>
                <div class="sub">${esc(it.cat)}${it.price ? ` · <b>${esc(it.price)}</b>` : ''}${it.w ? ` · ${it.w} lb` : ''}${it.note ? ' · ' + esc(it.note) : ''}</div>
              </div>
              <button class="btn sm ${cnt ? 'house' : 'ghost'}" data-cat-add="${origIdx}">${cnt ? `+ (${cnt})` : '+'}</button>
            </div>`;
        }).join('');
      }
      if (potHits.length) {
        html += `<div class="divider">Pozioni (${potHits.length})</div>`;
        html += potHits.map(p => {
          const origIdx = allPotions.indexOf(p);
          const img = p.img || itemImage({ name: p.name, cat: 'Pozione' }, c);
          const cnt = addedCounts[`p:${p.name}`] || 0;
          return `
            <div class="item">
              ${img ? `<div class="gear-thumb"><img src="${esc(img)}" loading="lazy" alt=""></div>` : ''}
              <div class="main">
                <b>${esc(p.name)}</b>
                <div class="sub">${esc(p.rarity || 'Pozione')}${p.price ? ` · <b>${p.price} g</b>` : ''}${p.w ? ` · ${p.w} lb` : ''}${p.year ? ' · ' + esc(p.year) : ''}</div>
              </div>
              <button class="btn sm ${cnt ? 'house' : 'ghost'}" data-pot-add="${origIdx}">${cnt ? `+ (${cnt})` : '+'}</button>
            </div>`;
        }).join('');
      }
      box.innerHTML = html;

      const destContainer = () => (hasBag && m.querySelector('#catInBag')?.checked) ? 'Valigia Espandibile' : '';

      box.querySelectorAll('[data-cat-add]').forEach(b => b.onclick = () => {
        const cur = app.currentPlayer()?.char || c;
        const it = CATALOG[+b.dataset.catAdd];
        if (!it) return;
        const container = destContainer();
        const qty = it.qty || 1;
        cur.inventory = cur.inventory || [];
        if (container) {
          const curBagW = cur.inventory.reduce((t, x) => t + (x.container ? (+x.w || 0) * (+x.qty || 1) : 0), 0);
          if (curBagW + (+it.w || 0) * qty > 500) {
            toast('La Valigia Espandibile supererebbe il limite di 500 lb!');
            return;
          }
        }
        mergeOrPushItem(cur.inventory, { id: uid(), qty, equipped: false, note: '', container, ...it });
        addedCounts[`c:${it.name}`] = (addedCounts[`c:${it.name}`] || 0) + qty;
        app.save(true);
        toast(`Aggiunto: ${it.name}${container ? ' (in Valigia)' : ''}`);
        renderList(m);
      });

      box.querySelectorAll('[data-pot-add]').forEach(b => b.onclick = () => {
        const cur = app.currentPlayer()?.char || c;
        const p = allPotions[+b.dataset.potAdd];
        if (!p) return;
        const container = destContainer();
        cur.inventory = cur.inventory || [];
        const pw = +p.w || 0.5;
        if (container) {
          const curBagW = cur.inventory.reduce((t, x) => t + (x.container ? (+x.w || 0) * (+x.qty || 1) : 0), 0);
          if (curBagW + pw > 500) {
            toast('La Valigia Espandibile supererebbe il limite di 500 lb!');
            return;
          }
        }
        mergeOrPushItem(cur.inventory, {
          id: uid(), name: p.name, cat: 'Pozione', qty: 1, w: pw,
          equipped: false, container, note: '',
        });
        addedCounts[`p:${p.name}`] = (addedCounts[`p:${p.name}`] || 0) + 1;
        app.save(true);
        toast(`Aggiunta pozione: ${p.name}${container ? ' (in Valigia)' : ''}`);
        renderList(m);
      });
    };

    openModal({
      title: 'Catalogo Diagon Alley',
      body: `
        <button class="btn house block sm" id="addStdPack" style="margin-bottom:8px">Aggiungi Pacchetto Studente Standard (+15 Falci)</button>
        <input id="catSearch" type="search" placeholder="Cerca oggetto, pozione o ingrediente..." style="margin-bottom:8px">
        <div class="seg" style="margin-bottom:8px">
          <button class="on" data-cf="all">Tutti (${CATALOG.length + allPotions.length})</button>
          <button data-cf="equip">Oggetti (${CATALOG.length})</button>
          <button data-cf="potions">Pozioni (${allPotions.length})</button>
        </div>
        ${hasBag ? `
          <label class="row small" style="gap:8px;cursor:pointer;margin-bottom:8px">
            <input type="checkbox" id="catInBag" checked>
            Inserisci direttamente nella Valigia Espandibile
          </label>` : ''}
        <div id="catList"></div>
      `,
      foot: '<button class="btn ghost block" id="catCloseBtn">Chiudi</button>',
      onMount: (m) => {
        renderList(m);
        const inp = m.querySelector('#catSearch');
        inp.oninput = () => { query = inp.value; renderList(m); };
        setTimeout(() => inp.focus(), 60);

        m.querySelectorAll('[data-cf]').forEach(b => b.onclick = () => {
          filterTab = b.dataset.cf;
          m.querySelectorAll('[data-cf]').forEach(x => x.classList.toggle('on', x === b));
          renderList(m);
        });

        m.querySelector('#addStdPack').onclick = () => {
          const cur = app.currentPlayer()?.char || c;
          cur.inventory = cur.inventory || [];
          const pack = CATALOG.find(x => /pacchetto studente/i.test(x.name)) || {
            name: 'Pacchetto Studente Standard', cat: 'Equipaggiamento', w: 13.4,
            img: 'assets/gear/pacchetto_studente_standard.webp',
            note: '13,4 lb · Borsa, 3 abiti, cappello, 2 pergamene, 3 piume, 2 inchiostri',
          };
          const container = (hasBag && m.querySelector('#catInBag')?.checked) ? 'Valigia Espandibile' : '';
          mergeOrPushItem(cur.inventory, { id: uid(), qty: 1, equipped: false, container, ...pack });
          cur.wallet = cur.wallet || { g: 0, s: 0, k: 0, r: 0 };
          cur.wallet.s = (cur.wallet.s || 0) + 15;
          app.save(true);
          toast('Pacchetto Studente Standard e +15 Falci aggiunti!');
          closeModal();
        };

        m.querySelector('#catCloseBtn').onclick = () => closeModal();
      },
    });
  }

  function openTxModal(c, app) {
    openModal({
      title: 'Nuova Transazione',
      body: `
        <label class="f">Descrizione<input id="txDesc" placeholder="es. Burrobirra ai Tre Manici di Scopa"></label>
        <div class="grid3">
          <label class="f">Galeoni<input id="txG" type="number" min="0" value="0"></label>
          <label class="f">Falci<input id="txS" type="number" min="0" value="0"></label>
          <label class="f">Zellini<input id="txK" type="number" min="0" value="0"></label>
        </div>
      `,
      foot: `
        <button class="btn house grow" id="txAdd">+ Ricevi</button>
        <button class="btn danger grow" id="txSub">− Spendi</button>
      `,
      onMount: (m) => {
        const apply = (sign) => {
          const g = Math.max(0, +m.querySelector('#txG').value || 0);
          const s = Math.max(0, +m.querySelector('#txS').value || 0);
          const k = Math.max(0, +m.querySelector('#txK').value || 0);
          const delta = walletKnuts({ g, s, k, r: 0 });
          if (!delta) { toast('Inserisci un importo.'); return; }
          const rubies = c.wallet.r || 0;
          const cur = walletKnuts({ g: c.wallet.g, s: c.wallet.s, k: c.wallet.k, r: 0 });
          if (sign === '-' && cur < delta) { toast('Fondi insufficienti.'); return; }
          const next = sign === '+' ? cur + delta : cur - delta;
          c.wallet = { ...knutsToWallet(next, false), r: rubies };
          c.walletLog = c.walletLog || [];
          c.walletLog.unshift({
            desc: m.querySelector('#txDesc').value.trim() || (sign === '+' ? 'Entrata' : 'Spesa'),
            sign, amt: fmtMoney({ g, s, k }),
            at: new Date().toLocaleDateString('it-IT') + ' ' + new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
          });
          closeModal();
          app.save();
          toast(sign === '+' ? 'Monete ricevute.' : 'Pagamento effettuato.');
        };
        m.querySelector('#txAdd').onclick = () => apply('+');
        m.querySelector('#txSub').onclick = () => apply('-');
      },
    });
  }

  window.ViewsPlayer = { renderSheet, renderActions, renderSpells, renderBag };
})();
