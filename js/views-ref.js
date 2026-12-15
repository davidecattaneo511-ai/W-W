/* =========================================================
   views-ref.js — Manuale completo in italiano, Pozioni, Casate, Origini
   ========================================================= */
(function () {
  'use strict';

  const { esc, potionImage, SCHOOL_IT } = window.WW;
  const { openModal, spellDetailModal } = window.UI;

  const refState = {
    tab: 'rules',
    chapterId: 'intro',
    q: '',
  };

  function fmtRich(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  }

  function highlight(text, q) {
    const safe = esc(text);
    if (!q) return safe;
    const rx = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    return safe.replace(rx, '<mark>$1</mark>');
  }

  function renderRules(root, app) {
    const chapters = (window.WW_RULES || []).filter(c => c.id !== 'compendio');
    const ref = window.WW_REF || { houses: [], backgrounds: [], potions: [], ingredients: [] };
    const q = refState.q.trim().toLowerCase();

    root.innerHTML = `
      <div class="seg">
        <button class="${refState.tab === 'rules' ? 'on' : ''}" data-rt="rules">Manuale</button>
        <button class="${refState.tab === 'spells' ? 'on' : ''}" data-rt="spells">Incantesimi</button>
        <button class="${refState.tab === 'potions' ? 'on' : ''}" data-rt="potions">Pozioni</button>
        <button class="${refState.tab === 'houses' ? 'on' : ''}" data-rt="houses">Casate</button>
        <button class="${refState.tab === 'bg' ? 'on' : ''}" data-rt="bg">Origini</button>
      </div>

      <div class="searchbar">
        <input id="refSearch" type="search" placeholder="Cerca nelle regole, pozioni, casate..." value="${esc(refState.q)}">
      </div>
      <div id="refBody"></div>
    `;

    const body = root.querySelector('#refBody');

    if (refState.tab === 'rules') {
      if (q.length >= 2) {
        const hits = [];
        chapters.forEach(ch => {
          ch.blocks.forEach(b => {
            const txt = b.h || b.p || (b.t ? b.t.join(' ') : '');
            if (txt.toLowerCase().includes(q)) hits.push({ ch: ch.title, txt, isH: !!b.h });
          });
        });
        body.innerHTML = `
          <section class="card rules">
            <h2>Risultati per "${esc(refState.q)}" (${hits.length})</h2>
            ${hits.slice(0, 60).map(h => `
              <div class="item">
                <div class="main">
                  <div class="small muted">${esc(h.ch)}</div>
                  <div>${h.isH ? `<b>${highlight(h.txt, refState.q)}</b>` : highlight(h.txt.slice(0, 320), refState.q)}</div>
                </div>
              </div>`).join('') || '<div class="empty">Nessun risultato trovato.</div>'}
          </section>`;
      } else {
        const cur = chapters.find(c => c.id === refState.chapterId) || chapters[0];
        body.innerHTML = `
          <div class="chips dark" style="margin-bottom:10px">
            ${chapters.map(c => `<button class="chip ${cur && c.id === cur.id ? 'on' : ''}" data-ch="${esc(c.id)}">${esc(c.title)}</button>`).join('')}
          </div>
          ${cur ? `
            <section class="card rules">
              <h2>${esc(cur.title)}</h2>
              ${cur.blocks.map(b => {
                if (b.h) return `<h3 class="rh">${esc(b.h)}</h3>`;
                if (b.t) return `<div class="tbl">${b.t.map(x => `<span>${esc(x)}</span>`).join('')}</div>`;
                return `<p>${esc(b.p)}</p>`;
              }).join('')}
            </section>` : ''}
        `;
        body.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { refState.chapterId = b.dataset.ch; app.render(); });
      }
    } else if (refState.tab === 'spells') {
      const allSpells = window.WW_SPELLS || [];
      const list = allSpells.filter(sp => !q || sp.name.toLowerCase().includes(q) || (sp.sub || '').toLowerCase().includes(q) || (sp.tags || '').toLowerCase().includes(q));
      body.innerHTML = `
        <section class="card">
          <h2>Grimorio Incantesimi (${list.length})</h2>
          ${list.map((sp, idx) => `
            <div class="item">
              <div class="lvlbadge">${sp.level === 0 ? 'T' : sp.level}</div>
              <div class="main" data-ref-sp="${idx}">
                <b>${esc(sp.name)}</b>
                <div class="sub">${esc(SCHOOL_IT[sp.school] || sp.school)} · ${esc(sp.time)}${sp.damage ? ' · ' + esc(sp.damage) : ''}</div>
              </div>
            </div>`).join('') || '<div class="empty">Nessun incantesimo trovato.</div>'}
        </section>`;
      body.querySelectorAll('[data-ref-sp]').forEach(el => el.onclick = () => {
        spellDetailModal(list[+el.dataset.refSp]);
      });
    } else if (refState.tab === 'potions') {
      const list = ref.potions.filter(p => !q || p.name.toLowerCase().includes(q) || (p.effects || '').toLowerCase().includes(q) || (p.rarity || '').toLowerCase().includes(q));
      body.innerHTML = `
        <section class="card">
          <h2>Pozioni (${list.length})</h2>
          ${list.map((p, idx) => {
            const img = potionImage(p.name);
            return `
              <div class="item">
                <div class="pot-thumb"><img src="${img}" alt=""></div>
                <div class="main" data-pot-i="${idx}">
                  <b>${esc(p.name)}</b>
                  <div class="sub">${esc(p.rarity || '')}${p.year ? ` · ${esc(p.year)}` : ''}${p.price ? ` · ${p.price} g` : ''}</div>
                </div>
              </div>`;
          }).join('') || '<div class="empty">Nessuna pozione trovata.</div>'}
        </section>`;
      body.querySelectorAll('[data-pot-i]').forEach(el => el.onclick = () => {
        const p = list[+el.dataset.potI];
        const img = potionImage(p.name);
        openModal({
          title: p.name,
          body: `
            <img class="pot-hero" src="${img}" alt="${esc(p.name)}">
            <dl class="kv">
              <dt>Rarità</dt><dd>${esc(p.rarity || '—')}</dd>
              <dt>Tipo</dt><dd>${esc(p.type || 'Pozione')}</dd>
              ${p.year ? `<dt>Anno</dt><dd>${esc(p.year)}</dd>` : ''}
              ${p.price ? `<dt>Prezzo</dt><dd>${esc(p.price)} Galeoni</dd>` : ''}
            </dl>
            <p>${fmtRich(p.effects)}</p>
            ${p.flawed ? `<p class="small"><b>Difettosa:</b> ${fmtRich(p.flawed)}</p>` : ''}
            ${p.exceptional ? `<p class="small"><b>Eccezionale:</b> ${fmtRich(p.exceptional)}</p>` : ''}
          `,
        });
      });
    } else if (refState.tab === 'houses') {
      const list = ref.houses.filter(h => !q || h.name.toLowerCase().includes(q) || (h.school || '').toLowerCase().includes(q));
      body.innerHTML = list.map(h => `
        <section class="card">
          <h2>${esc(h.name)} <span class="small muted act">${esc(h.school || '')}</span></h2>
          <div class="small" style="margin-bottom:6px"><b>Caratteristiche:</b> ${esc(h.asi || '—')}</div>
          ${h.mech ? `<p class="small"><b>${esc(h.mech)}:</b> ${esc(h.mechDesc || '')}</p>` : ''}
          ${h.flav ? `<p class="small muted"><b>${esc(h.flav)}:</b> ${esc(h.flavDesc || '')}</p>` : ''}
        </section>`).join('') || '<div class="card empty">Nessuna casata trovata.</div>';
    } else if (refState.tab === 'bg') {
      const list = ref.backgrounds.filter(b => !q || b.name.toLowerCase().includes(q) || (b.skills || '').toLowerCase().includes(q));
      body.innerHTML = list.map(b => `
        <section class="card">
          <h2>${esc(b.name)}</h2>
          <div class="small"><b>Abilità:</b> ${esc(b.skills || '—')}${b.other ? ` · <b>Altro:</b> ${esc(b.other)}` : ''}</div>
          <p class="small">${esc(b.desc)}</p>
          ${b.feature ? `<p class="small"><b>${esc(b.feature)}:</b> ${esc(b.featureDesc)}</p>` : ''}
          ${b.woods ? `<div class="small muted">Legni tipici: ${esc(b.woods)} · Lunghezze: ${esc(b.lengths)}</div>` : ''}
        </section>`).join('') || '<div class="card empty">Nessuna origine trovata.</div>';
    }

    root.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { refState.tab = b.dataset.rt; app.render(); });
    const inp = root.querySelector('#refSearch');
    inp.oninput = () => {
      refState.q = inp.value;
      const pos = inp.selectionStart;
      app.render();
      const inp2 = document.querySelector('#refSearch');
      if (inp2) { inp2.focus(); inp2.setSelectionRange(pos, pos); }
    };
  }

  window.ViewsRef = { renderRules };
})();
