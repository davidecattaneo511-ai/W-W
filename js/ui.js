/* =========================================================
   ui.js — modali, toast, tira-dadi magico, helper DOM
   ========================================================= */
(function () {
  'use strict';

  const { esc, fmt } = window.WW;
  const { close: icoClose, dice: icoDice } = window.ICONS;
  let toastTimer = null;

  function toast(msg, ms = 2400) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
  }

  function openModal({ title, body, foot = '', onMount }) {
    const m = document.getElementById('modal');
    m.innerHTML = `
      <div class="modal-box" role="document">
        <div class="modal-head">
          <h2>${esc(title)}</h2>
          <button class="iconbtn" data-close aria-label="Chiudi">${icoClose()}</button>
        </div>
        <div class="modal-body">${body}</div>
        ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
      </div>`;
    m.classList.remove('hidden');
    m.onclick = (e) => {
      if (e.target === m || e.target.closest('[data-close]')) closeModal();
    };
    if (onMount) onMount(m);
    return m;
  }

  function closeModal() {
    const m = document.getElementById('modal');
    if (m) {
      m.classList.add('hidden');
      m.innerHTML = '';
    }
  }

  function rollDie(sides) {
    return Math.floor(Math.random() * sides) + 1;
  }

  function rollCheck({ label = 'Tiro d20', bonus = 0, mode = 'norm' }) {
    const r1 = rollDie(20);
    const r2 = mode === 'norm' ? null : rollDie(20);
    const picked = mode === 'adv' ? Math.max(r1, r2) : mode === 'dis' ? Math.min(r1, r2) : r1;
    const total = picked + bonus;
    const crit = picked === 20;
    const fail = picked === 1;
    const detail = r2 != null
      ? `[${r1}, ${r2}] -> ${picked}${bonus ? ' ' + fmt(bonus) : ''}`
      : `d20 (${picked})${bonus ? ' ' + fmt(bonus) : ''}`;
    pushRollLog({ label, total, detail, crit, fail });
    toast(`${label}: ${total} (${detail})${crit ? ' — CRITICO!' : fail ? ' — FALLIMENTO!' : ''}`, 3600);
    return { picked, total, detail, crit, fail };
  }

  function rollFormula(expr, label = 'Tiro') {
    const clean = String(expr || '').trim().toLowerCase().replace(/\s+/g, '');
    const m = /^(\d*)d(\d+)([+-]\d+)?$/.exec(clean);
    if (!m) return null;
    const count = Math.min(30, Math.max(1, +(m[1] || 1)));
    const sides = Math.min(1000, Math.max(2, +m[2]));
    const modVal = +(m[3] || 0);
    const rolls = Array.from({ length: count }, () => rollDie(sides));
    const sum = rolls.reduce((a, b) => a + b, 0) + modVal;
    const crit = count === 1 && sides === 20 && rolls[0] === 20;
    const fail = count === 1 && sides === 20 && rolls[0] === 1;
    const detail = `${count}d${sides} [${rolls.join(', ')}]${modVal ? ' ' + fmt(modVal) : ''}`;
    pushRollLog({ label: label || clean, total: sum, detail, crit, fail });
    return { total: sum, detail, crit, fail };
  }

  function pushRollLog(entry) {
    if (!window.App || !window.App.state) return;
    const st = window.App.state;
    st.rollLog = st.rollLog || [];
    const who = window.App.currentName ? window.App.currentName() : '';
    st.rollLog.unshift({ ...entry, who, at: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) });
    if (st.rollLog.length > 30) st.rollLog.length = 30;
    window.App.save(false);
    if (window.FoundryBridge?.isConnected?.()) {
      window.FoundryBridge.sendRoll({ ...entry, who });
    }
  }

  function openDiceModal(preset) {
    let mode = 'norm';
    let bonus = preset && typeof preset.bonus === 'number' ? preset.bonus : 0;
    let label = preset && preset.label ? preset.label : 'Tiro rapido';
    let last = null;

    const renderBody = (m) => {
      const log = (window.App?.state?.rollLog || []).slice(0, 10);
      m.querySelector('.modal-body').innerHTML = `
        <div class="row" style="margin-bottom:8px">
          <div class="grow">
            <label class="f" style="margin:0">Modificatore
              <input id="dMod" type="number" value="${bonus}" style="width:100%">
            </label>
          </div>
          <div>
            <label class="f" style="margin:0">Modalità d20
              <div class="chips" style="margin-top:4px">
                <button type="button" class="chip ${mode === 'dis' ? 'on' : ''}" data-mode="dis">Svant.</button>
                <button type="button" class="chip ${mode === 'norm' ? 'on' : ''}" data-mode="norm">Norm.</button>
                <button type="button" class="chip ${mode === 'adv' ? 'on' : ''}" data-mode="adv">Vant.</button>
              </div>
            </label>
          </div>
        </div>
        <div class="dicegrid">
          ${[4, 6, 8, 10, 12, 20, 100].map(d => `<button type="button" data-die="${d}">d${d}</button>`).join('')}
          <button type="button" data-die="custom">Formula</button>
        </div>
        <div class="rollres" id="rollRes">
          ${last
            ? `<div class="small muted">${esc(last.label)}</div>
               <div class="big ${last.crit ? 'crit' : last.fail ? 'fail' : ''}">${last.total}</div>
               <div class="small">${esc(last.detail)}${last.crit ? ' · Critico!' : last.fail ? ' · Fallimento critico!' : ''}</div>`
            : `<div class="muted" style="padding-top:22px">Tocca un dado per lanciare</div>`}
        </div>
        <div class="row" style="margin-top:10px">
          <input id="dExpr" placeholder="Formula es. 3d6+2 oppure 2d8" class="grow" style="margin:0">
          <button type="button" class="btn sm" id="dExprGo">Tira</button>
        </div>
        ${log.length ? `
          <div class="divider">Cronologia</div>
          <div class="rollhist">
            ${log.map(r => `<div><b>${r.total}</b> · ${esc(r.label)} <span class="muted">(${esc(r.detail)}${r.who ? ' · ' + esc(r.who) : ''} · ${esc(r.at)})</span></div>`).join('')}
          </div>` : ''}
      `;
      m.querySelector('#dMod').oninput = (e) => { bonus = +e.target.value || 0; };
      m.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; renderBody(m); });
      m.querySelectorAll('[data-die]').forEach(b => b.onclick = () => {
        const d = b.dataset.die;
        if (d === 'custom') { m.querySelector('#dExpr').focus(); return; }
        const sides = +d;
        if (sides === 20) {
          last = { label, ...rollCheck({ label, bonus, mode }) };
        } else {
          const r = rollDie(sides);
          const tot = r + bonus;
          const detail = `d${sides} (${r})${bonus ? ' ' + fmt(bonus) : ''}`;
          pushRollLog({ label: `d${sides}`, total: tot, detail });
          last = { label: `d${sides}`, total: tot, detail };
        }
        renderBody(m);
      });
      m.querySelector('#dExprGo').onclick = () => {
        const expr = m.querySelector('#dExpr').value;
        const res = rollFormula(expr, expr);
        if (!res) { toast('Formula non valida (es. 2d6+3)'); return; }
        last = { label: expr, ...res };
        renderBody(m);
      };
    };

    openModal({
      title: preset?.label ? `Tiro: ${preset.label}` : 'Dadi Magici',
      body: '',
      onMount: renderBody,
    });
  }

  function spellDetailModal(sp, opts = {}) {
    const { SCHOOL_IT, ABILITIES, derive, fmt } = window.WW;
    const caster = opts.char || window.App?.currentPlayer?.()?.char || null;
    const d = caster ? derive(caster) : null;
    const abShort = d ? (ABILITIES.find(a => a.id === d.st?.ab)?.short || 'CAR') : '';
    const descText = (sp.desc || []).join(' ');
    const isAttack = /tiro per colpire|attacco con incantesimo|attacco magico/i.test(`${sp.save || ''} ${descText}`);
    const isSave = /^(FOR|DES|COS|INT|SAG|CAR)$/i.test(String(sp.save || '').trim());

    const lvlTxt = sp.level === 0 ? 'Trucchetto' : `${sp.level}° livello`;
    const tags = [];
    if (sp.tags) {
      sp.tags.split(',').map(s => s.trim()).filter(Boolean).forEach(t => {
        const cls = /Dark|Oscur|Senza Perdono|Unforgivable/i.test(t) ? 'dark-tag' : /Defens|Difens/i.test(t) ? 'def-tag' : 'sch-tag';
        tags.push(`<span class="chip ${cls}">${esc(t)}</span>`);
      });
    }
    if (sp.ritual) tags.push('<span class="chip sch-tag">Rituale</span>');
    if (sp.conc) tags.push(`<span class="chip">${esc(sp.conc)}</span>`);

    const modRow = d ? (
      isAttack
        ? `<dt>Tiro per colpire</dt><dd><b>1d20 ${fmt(d.atk)}</b> <span class="muted">(${abShort} ${fmt(d.castMod)} + Comp. ${fmt(d.pb)})</span></dd>`
        : isSave
          ? `<dt>Tiro Salvezza</dt><dd><b>${esc(sp.save)} · CD ${d.dc}</b> <span class="muted">(${abShort} ${fmt(d.castMod)})</span>${sp.onSave ? ' · ' + esc(sp.onSave) : ''}</dd>`
          : `<dt>Lancio (${abShort})</dt><dd><b>Att. ${fmt(d.atk)}</b> · <b>CD ${d.dc}</b> <span class="muted">(Mod. ${abShort} ${fmt(d.castMod)})</span></dd>`
    ) : (sp.save ? `<dt>Tiro / TS</dt><dd>${esc(sp.save)}${sp.onSave ? ' · ' + esc(sp.onSave) : ''}</dd>` : '');

    const body = `
      <div class="muted small" style="margin-bottom:6px">${esc(sp.sub || '')} · <b>${lvlTxt}</b> · ${esc(SCHOOL_IT[sp.school] || sp.school)}</div>
      ${tags.length ? `<div class="chips wrap" style="margin-bottom:10px">${tags.join('')}</div>` : ''}
      <dl class="kv">
        <dt>Tempo</dt><dd>${esc(sp.time || '—')}</dd>
        <dt>Gittata</dt><dd>${esc(sp.range || '—')}</dd>
        <dt>Durata</dt><dd>${esc(sp.duration || '—')}</dd>
        ${sp.targets ? `<dt>Bersagli</dt><dd>${esc(sp.targets)}</dd>` : ''}
        ${modRow}
        ${!isSave && !isAttack && sp.save ? `<dt>Effetto / TS</dt><dd>${esc(sp.save)}${sp.onSave ? ' · ' + esc(sp.onSave) : ''}</dd>` : ''}
        ${sp.damage ? `<dt>Danno</dt><dd><b>${esc(sp.damage)}</b> ${esc(sp.dmgType || '')}</dd>` : ''}
        ${sp.condition ? `<dt>Condizione</dt><dd>${esc(sp.condition)}</dd>` : ''}
      </dl>
      ${(sp.desc || []).map(p => `<p>${esc(p)}</p>`).join('')}
      ${!opts.isKnown && opts.elig && !opts.elig.ok ? `<p class="small" style="color:var(--bad);margin-top:8px"><b>Non apprendibile:</b> ${esc(opts.elig.reason)}</p>` : ''}
      ${opts.elig?.isSchoolSpell ? `<p class="small" style="color:var(--ok);margin-top:8px"><b>Incantesimo della tua Scuola di Magia</b> (non occupa limiti conosciuti).</p>` : ''}
    `;

    const footBtns = [];
    if (opts.onToggleKnown) {
      const blocked = !opts.isKnown && opts.elig && !opts.elig.ok;
      footBtns.push(`<button class="btn ${opts.isKnown ? 'ghost' : blocked ? 'ghost' : 'house'}" id="spKnownBtn" ${blocked ? 'disabled' : ''}>${opts.isKnown ? 'Nei tuoi incantesimi' : blocked ? 'Non apprendibile' : '+ Impara incantesimo'}</button>`);
    }
    if (opts.onCast) {
      const isElfInnate = caster && (caster.house === 'House-elf' || caster.style === 'houseelf') && (d?.lvl || 1) >= 3 && sp.name === 'Ventus';
      const castLabel = isElfInnate ? 'Lancia (Innato · 0 slot)' : (sp.level > 0 ? `Lancia (slot ${sp.level}°)` : 'Lancia (Trucchetto)');
      footBtns.push(`<button class="btn" id="spCastBtn">${castLabel}</button>`);
    }
    if (opts.onDeclare) {
      footBtns.push(`<button class="btn house" id="spDeclareBtn">Dichiara al tavolo</button>`);
    }
    const rangeMatch = String(sp.range || '').match(/(\d+(?:[.,]\d+)?)\s*metr/i);
    const rangeMeters = rangeMatch ? parseFloat(rangeMatch[1].replace(',', '.')) : 0;
    if (rangeMeters > 0 && window.FoundryBridge?.isConnected?.()) {
      footBtns.push(`<button class="btn ghost" id="spRangeBtn">Gittata (${rangeMeters} m)</button>`);
    }
    if (d && (isAttack || sp.damage)) {
      footBtns.push(`<button class="btn ghost" id="spRollAtk">${icoDice()} Colpire (${fmt(d.atk)})</button>`);
    }
    if (sp.damage && /\d+d\d+/i.test(sp.damage)) {
      const m = /\d+d\d+/i.exec(sp.damage);
      const addMod = d && /mod/i.test(sp.damage);
      const dmgLabel = addMod ? `${m[0]}${fmt(d.castMod)}` : m[0];
      footBtns.push(`<button class="btn ghost" id="spRollDmg">${icoDice()} Danni ${esc(dmgLabel)}</button>`);
    }

    openModal({
      title: sp.name,
      body,
      foot: footBtns.join(''),
      onMount: (m) => {
        const kb = m.querySelector('#spKnownBtn');
        if (kb && opts.onToggleKnown) kb.onclick = () => { opts.onToggleKnown(); closeModal(); };
        const cb = m.querySelector('#spCastBtn');
        if (cb && opts.onCast) cb.onclick = () => { opts.onCast(); closeModal(); };
        const db = m.querySelector('#spDeclareBtn');
        if (db && opts.onDeclare) db.onclick = () => { opts.onDeclare(); closeModal(); };
        const rg = m.querySelector('#spRangeBtn');
        if (rg && rangeMeters > 0) {
          rg.onclick = () => {
            window.FoundryBridge?.sendRangePing?.({
              name: sp.name,
              meters: rangeMeters,
              shape: /cono/i.test(sp.range || '') ? 'cone' : 'circle',
            });
          };
        }
        const ab = m.querySelector('#spRollAtk');
        if (ab && d) ab.onclick = () => {
          const res = rollCheck({ label: `${sp.name} · Colpire`, bonus: d.atk, mode: 'norm' });
          const crit = res.crit ? ' · CRITICO!' : res.fumble ? ' · FALLIMENTO CRITICO!' : '';
          toast(`${sp.name} · Colpire: ${res.total} (d20: ${res.pick} ${fmt(d.atk)})${crit}`, 3800);
        };
        const rb = m.querySelector('#spRollDmg');
        if (rb) rb.onclick = () => {
          const base = /\d+d\d+/i.exec(sp.damage)[0];
          const addMod = d && /mod/i.test(sp.damage);
          const expr = addMod ? `${base}${fmt(d.castMod)}` : base;
          const res = rollFormula(expr, `${sp.name} · Danni`);
          if (res) toast(`${sp.name}: ${res.total} danni (${res.detail})`, 3500);
        };
      },
    });
  }

  function downloadJSON(filename, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  window.UI = { toast, openModal, closeModal, rollCheck, rollFormula, openDiceModal, spellDetailModal, downloadJSON };
})();
