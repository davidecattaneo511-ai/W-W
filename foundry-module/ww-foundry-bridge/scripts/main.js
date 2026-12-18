/* =========================================================
   ww-foundry-bridge · scripts/main.js
   Ponte realtime (Firebase RTDB SSE) + Console GM flottante
   + Motore FX (Sequencer / JB2A / Audio custom)
   Compatibile con Foundry VTT v11, v12 e v13.
   ========================================================= */

const MODULE_ID = 'ww-foundry-bridge';
const POS_STORAGE_KEY = 'ww_gm_console_pos_v1';
const EFFECT_ORIGIN = 'ww-foundry-bridge';

const SCHOOL_IT = {
  Charm: 'Incantesimi',
  Curse: 'Maledizioni',
  Transfiguration: 'Trasfigurazione',
  Healing: 'Guarigione',
  Divination: 'Divinazione',
};

const state = {
  queue: new Map(), // id -> action
  fxMap: null,
  status: 'idle', // idle | connecting | ok | err
  statusText: 'Non configurato',
  tab: 'queue', // queue | quick | diag
  minimized: false,
  visible: true,
  eventSource: null,
  reconnectTimer: null,
  initialLoaded: false,
  quickName: '',
  quickSchool: 'Charm',
  quickMode: 'auto',
  soundExistsCache: new Map(),
};

let consoleEl = null;
let reopenPillEl = null;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function norm(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getSetting(key) {
  try {
    return game.settings.get(MODULE_ID, key);
  } catch {
    return undefined;
  }
}

function getDbConfig() {
  const dbUrl = String(getSetting('dbUrl') || '').trim().replace(/\/+$/, '');
  const room = String(getSetting('room') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return { dbUrl, room };
}

function hasSequencer() {
  return typeof globalThis.Sequence === 'function' && !!globalThis.Sequencer;
}

function hasJB2A() {
  const free = game.modules.get('JB2A_DnD5e')?.active;
  const patreon = game.modules.get('jb2a_patreon')?.active;
  return !!(free || patreon);
}

function getAudioHelper() {
  return globalThis.foundry?.audio?.AudioHelper ?? globalThis.AudioHelper;
}

function fmtTime(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

// Piccolo bip sintetico locale (solo GM) via Web Audio API, senza file esterni
function playGmChime() {
  if (!getSetting('gmNotifySound')) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
    setTimeout(() => ctx.close().catch(() => {}), 300);
  } catch {
    // Ignora se autoplay non ancora sbloccato
  }
}

async function loadFxMap() {
  if (state.fxMap) return state.fxMap;
  try {
    const res = await fetch(`modules/${MODULE_ID}/data/spells-fx.json?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.fxMap = await res.json();
  } catch (e) {
    console.warn(`[${MODULE_ID}] Impossibile caricare spells-fx.json:`, e);
    state.fxMap = { spells: {}, defaults: {}, action: {} };
  }
  return state.fxMap;
}

function resolveFxEntry(name, school, actionType = 'spell') {
  const map = state.fxMap || { spells: {}, defaults: {}, action: {} };
  if (actionType !== 'spell') {
    const actFx = map.action?.[norm(name)] || map.action?.[actionType] || map.action?._default || {};
    return { type: 'self', ...actFx };
  }
  const spells = map.spells || {};
  if (spells[name]) return { ...spells[name] };
  const target = norm(name);
  for (const [k, v] of Object.entries(spells)) {
    if (norm(k) === target) return { ...v };
  }
  const def = map.defaults?.[school] || map.defaults?._default || {
    type: 'projectile',
    files: ['jb2a.magic_missile.purple'],
    tint: '#d4af37',
  };
  return { ...def };
}

function pickFirstValidFile(candidates) {
  if (!candidates) return null;
  const list = Array.isArray(candidates) ? candidates : [candidates];
  for (const f of list) {
    if (!f) continue;
    if (/^(modules|worlds|systems|icons|sounds|https?:)/i.test(f)) return f;
    if (hasSequencer() && globalThis.Sequencer.Database?.entryExists?.(f)) {
      return f;
    }
  }
  return null;
}

async function checkFileExists(path) {
  if (!path) return false;
  if (state.soundExistsCache.has(path)) return state.soundExistsCache.get(path);
  try {
    const res = await fetch(path, { method: 'HEAD' });
    const ok = res.ok;
    state.soundExistsCache.set(path, ok);
    return ok;
  } catch {
    state.soundExistsCache.set(path, false);
    return false;
  }
}

// =========================================================
// Token helpers & Mirino sulla mappa
// =========================================================
function findTokenByCharacter(characterName) {
  const tokens = canvas?.tokens?.placeables || [];
  if (!characterName || !tokens.length) return null;
  const q = norm(characterName);
  const first = q.split(/\s+/)[0];

  let found = tokens.find(t => norm(t.name) === q || norm(t.actor?.name) === q);
  if (found) return found;
  found = tokens.find(t => norm(t.name).startsWith(first) || norm(t.actor?.name).startsWith(first));
  if (found) return found;
  found = tokens.find(t => norm(t.name).includes(first) || norm(t.actor?.name).includes(first));
  return found || null;
}

function pingToken(token, { select = false } = {}) {
  if (!token || !canvas?.ready) return;
  try {
    canvas.ping(token.center, {
      color: game.user?.color || '#ffd97d',
      duration: 2400,
      size: 160,
    });
    if (select) {
      token.control({ releaseOthers: true });
    }
  } catch (e) {
    console.warn(`[${MODULE_ID}] Ping fallito:`, e);
  }
}

function getCasterToken(characterName) {
  const controlled = canvas?.tokens?.controlled || [];
  if (controlled.length > 0) return controlled[0];
  if (characterName) {
    const byName = findTokenByCharacter(characterName);
    if (byName) return byName;
  }
  return null;
}

function getTargetTokens() {
  return Array.from(game.user?.targets || []);
}

function pickCanvasPoint(label = 'Clicca sulla mappa per scegliere il bersaglio (ESC per annullare)') {
  return new Promise((resolve) => {
    if (!canvas?.ready || !canvas.stage) {
      resolve(null);
      return;
    }
    const oldBanner = document.getElementById('ww-pick-banner');
    if (oldBanner) oldBanner.remove();
    const banner = document.createElement('div');
    banner.id = 'ww-pick-banner';
    banner.textContent = label;
    document.body.appendChild(banner);

    const prevCursor = document.body.style.cursor;
    document.body.style.cursor = 'crosshair';

    const cleanup = () => {
      banner.remove();
      document.body.style.cursor = prevCursor;
      canvas.stage.off('pointerdown', onDown);
      window.removeEventListener('keydown', onKey, true);
    };

    const onDown = (event) => {
      const btn = event.data?.button ?? event.button ?? 0;
      if (btn !== 0) return;
      const pos = typeof event.getLocalPosition === 'function'
        ? event.getLocalPosition(canvas.stage)
        : event.data?.getLocalPosition?.(canvas.stage);
      cleanup();
      resolve(pos ? { x: pos.x, y: pos.y } : null);
    };

    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        cleanup();
        resolve(null);
      }
    };

    // Piccolissimo ritardo per non catturare il click del pulsante Console
    setTimeout(() => {
      canvas.stage.on('pointerdown', onDown);
      window.addEventListener('keydown', onKey, true);
    }, 60);
  });
}

// =========================================================
// Esecuzione FX & Chat Card
// =========================================================
async function playActionFX(action, { missed = false, forceMode = 'auto' } = {}) {
  await loadFxMap();
  const fx = resolveFxEntry(action.name, action.school, action.type);
  const mode = forceMode !== 'auto' ? forceMode : (fx.type || 'projectile');
  const volume = Number(getSetting('soundVolume') ?? 0.8);

  const caster = getCasterToken(action.character);
  const targets = getTargetTokens();

  // Risolvi suono (solo se il file esiste davvero o è un entry Sequencer)
  let soundPath = null;
  if (fx.sound) {
    if (hasSequencer() && globalThis.Sequencer.Database?.entryExists?.(fx.sound)) {
      soundPath = fx.sound;
    } else if (await checkFileExists(fx.sound)) {
      soundPath = fx.sound;
    }
  }
  if (!soundPath && action.type === 'spell') {
    const fallbackSound = state.fxMap?.defaults?.[action.school]?.sound || state.fxMap?.defaults?._default?.sound;
    if (fallbackSound && await checkFileExists(fallbackSound)) {
      soundPath = fallbackSound;
    }
  }

  // Risolvi file animazione
  const animFile = pickFirstValidFile(fx.customFile || fx.files || fx.file);
  const impactFile = pickFirstValidFile(fx.impactFiles || fx.impact);

  if (!hasSequencer() || !animFile) {
    // Fallback leggero senza Sequencer/JB2A
    if (caster) pingToken(caster);
    for (const t of targets) pingToken(t);
    if (soundPath && volume > 0) {
      const AH = getAudioHelper();
      AH?.play?.({ src: soundPath, volume, autoplay: true, loop: false }, true);
    }
    if (!hasSequencer() && action.type === 'spell') {
      ui.notifications?.info('W&W: installa i moduli Sequencer e JB2A (Free) per vedere le animazioni sulla TV.');
    }
    return true;
  }

  let point = null;
  let originPoint = null;

  if (mode === 'aoe') {
    point = targets[0]?.center || await pickCanvasPoint(`${action.name}: clicca il centro dell'area (ESC annulla)`);
    if (!point) return false;
  } else if (mode === 'cone' || mode === 'projectile' || mode === 'ray') {
    if (caster) {
      originPoint = caster;
    } else {
      originPoint = await pickCanvasPoint(`${action.name}: clicca il punto di PARTENZA (ESC annulla)`);
      if (!originPoint) return false;
    }
    if (mode === 'cone' && targets.length === 0) {
      point = await pickCanvasPoint(`${action.name}: clicca la DIREZIONE del cono (ESC annulla)`);
      if (!point) return false;
    } else if ((mode === 'projectile' || mode === 'ray') && targets.length === 0) {
      point = await pickCanvasPoint(`${action.name}: clicca il BERSAGLIO (ESC annulla)`);
      if (!point) return false;
    }
  } else if (mode === 'target') {
    if (targets.length === 0) {
      point = await pickCanvasPoint(`${action.name}: clicca sul BERSAGLIO (ESC annulla)`);
      if (!point) return false;
    }
  } else if (mode === 'self') {
    if (!caster) {
      point = await pickCanvasPoint(`${action.name}: clicca sul token dell'incantatore (ESC annulla)`);
      if (!point) return false;
    }
  }

  try {
    const seq = new globalThis.Sequence();

    if (soundPath && volume > 0) {
      seq.sound()
        .file(soundPath)
        .volume(volume)
        .fadeOutAudio(fx.soundFadeOut || 0);
    }

    const applyCommon = (eff) => {
      eff.origin(EFFECT_ORIGIN);
      if (fx.tint) eff.tint(fx.tint);
      if (typeof fx.scale === 'number') eff.scale(fx.scale);
      if (typeof fx.opacity === 'number') eff.opacity(fx.opacity);
      if (fx.persist) {
        eff.persist(true).fadeIn(250).fadeOut(400);
        if (fx.name || action.name) eff.name(`ww_${norm(action.name)}`);
      }
      return eff;
    };

    if (mode === 'projectile' || mode === 'ray') {
      const destList = targets.length ? targets : [point];
      for (const dest of destList) {
        const eff = applyCommon(seq.effect().file(animFile).atLocation(originPoint).stretchTo(dest));
        if (missed && typeof eff.missed === 'function') eff.missed(true);
        if (fx.duration) eff.duration(fx.duration);
        if (impactFile && !missed) {
          const imp = seq.effect().file(impactFile).atLocation(dest).origin(EFFECT_ORIGIN).delay(fx.impactDelay ?? 180);
          if (fx.tint) imp.tint(fx.tint);
          if (fx.impactScale) imp.scale(fx.impactScale);
        }
      }
    } else if (mode === 'cone') {
      const dest = targets[0] || point;
      const eff = applyCommon(seq.effect().file(animFile).atLocation(originPoint).rotateTowards(dest));
      if (fx.scaleToObject) eff.scaleToObject(fx.scaleToObject);
    } else if (mode === 'aoe') {
      const eff = applyCommon(seq.effect().file(animFile).atLocation(point));
      if (fx.scale) eff.scale(fx.scale);
      if (fx.fadeOut) eff.fadeOut(fx.fadeOut);
    } else if (mode === 'target') {
      const destList = targets.length ? targets : [point];
      for (const dest of destList) {
        const eff = applyCommon(seq.effect().file(animFile).atLocation(dest));
        if (fx.scaleToObject && dest.document) eff.scaleToObject(fx.scaleToObject);
        if (fx.attach && dest.document) eff.attachTo(dest);
      }
    } else {
      // self
      const loc = caster || point;
      const eff = applyCommon(seq.effect().file(animFile).atLocation(loc));
      if (fx.scaleToObject && loc.document) eff.scaleToObject(fx.scaleToObject);
      if (fx.attach && loc.document) eff.attachTo(loc);
    }

    if (fx.shake && !missed) {
      seq.canvasPan().shake({ duration: fx.shake.duration || 260, strength: fx.shake.strength || 10, frequency: 18 });
    }

    await seq.play();
    return true;
  } catch (e) {
    console.error(`[${MODULE_ID}] Errore Sequencer:`, e);
    ui.notifications?.warn(`Errore FX per ${action.name}: controlla la console F12.`);
    return true;
  }
}

async function postChatCard(action, { missed = false } = {}) {
  if (!getSetting('postChat')) return;
  const caster = getCasterToken(action.character);
  const alias = action.character || caster?.name || 'Tavolo';
  const lvlTxt = action.type === 'spell'
    ? (action.level === 0 ? 'Trucchetto' : (action.level ? `${action.level}° liv.` : ''))
    : (action.category || '');
  const schTxt = action.school ? (SCHOOL_IT[action.school] || action.school) : '';
  const bits = [lvlTxt, schTxt, action.range, action.damage ? `Danno: ${action.damage} ${action.dmgType || ''}`.trim() : '', action.save ? `TS/Tiro: ${action.save}` : ''].filter(Boolean);

  const content = `
    <div class="ww-chat-card">
      <div class="ww-cc-title">${esc(action.name)}${missed ? ' <span style="color:#b91c1c">(Mancato)</span>' : ''}</div>
      ${action.sub ? `<div class="ww-cc-meta"><i>${esc(action.sub)}</i></div>` : ''}
      ${bits.length ? `<div class="ww-cc-meta">${esc(bits.join(' · '))}</div>` : ''}
      ${action.spentSlot ? `<div class="ww-cc-meta">Slot speso sul grimorio mobile.</div>` : ''}
      ${action.note ? `<div class="ww-cc-meta">${esc(action.note)}</div>` : ''}
    </div>
  `;

  try {
    await ChatMessage.create({
      speaker: { alias, token: caster?.id },
      content,
    });
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore invio chat:`, e);
  }
}

// =========================================================
// Firebase RTDB SSE Listener
// =========================================================
function setStatus(status, text) {
  state.status = status;
  state.statusText = text;
  updateStatusUI();
}

function disconnectBridge() {
  clearTimeout(state.reconnectTimer);
  state.reconnectTimer = null;
  if (state.eventSource) {
    try { state.eventSource.close(); } catch {}
    state.eventSource = null;
  }
}

function handleNewIncoming(id, item) {
  if (!item || typeof item !== 'object') return;
  const isFresh = state.initialLoaded && !state.queue.has(id);
  state.queue.set(id, { id, ...item });
  if (isFresh) {
    playGmChime();
    if (getSetting('pingOnReceive') && item.character) {
      const tok = findTokenByCharacter(item.character);
      if (tok) pingToken(tok);
    }
    if (!state.visible) {
      updateStatusUI();
    }
  }
}

function connectBridge() {
  disconnectBridge();
  const { dbUrl, room } = getDbConfig();
  if (!dbUrl || !room) {
    state.queue.clear();
    setStatus('idle', 'Non configurato');
    renderConsoleBody();
    return;
  }
  if (!/^https:\/\//i.test(dbUrl)) {
    setStatus('err', 'URL non valido (serve https://)');
    return;
  }

  state.initialLoaded = false;
  setStatus('warn', 'Connessione...');
  const url = `${dbUrl}/ww_table/${encodeURIComponent(room)}/queue.json`;

  try {
    const es = new EventSource(url);
    state.eventSource = es;

    es.addEventListener('open', () => {
      setStatus('ok', `Stanza: ${room}`);
    });

    es.addEventListener('put', (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        const path = msg.path || '/';
        const data = msg.data;
        if (path === '/') {
          state.queue.clear();
          if (data && typeof data === 'object') {
            for (const [k, v] of Object.entries(data)) {
              if (v) state.queue.set(k, { id: k, ...v });
            }
          }
          state.initialLoaded = true;
        } else {
          const id = path.replace(/^\/+/, '').split('/')[0];
          if (data === null) {
            state.queue.delete(id);
          } else {
            handleNewIncoming(id, data);
          }
        }
        setStatus('ok', `Stanza: ${room}`);
        renderConsoleBody();
      } catch (e) {
        console.warn(`[${MODULE_ID}] Errore parsing SSE put:`, e);
      }
    });

    es.addEventListener('patch', (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        const data = msg.data;
        if (data && typeof data === 'object') {
          for (const [k, v] of Object.entries(data)) {
            if (v === null) state.queue.delete(k);
            else handleNewIncoming(k, v);
          }
        }
        renderConsoleBody();
      } catch (e) {
        console.warn(`[${MODULE_ID}] Errore parsing SSE patch:`, e);
      }
    });

    es.addEventListener('error', () => {
      setStatus('err', 'Riconnessione...');
      disconnectBridge();
      state.reconnectTimer = setTimeout(connectBridge, 4000);
    });
  } catch (e) {
    console.error(`[${MODULE_ID}] Errore EventSource:`, e);
    setStatus('err', 'Errore connessione');
  }
}

async function deleteQueueItem(id) {
  state.queue.delete(id);
  renderConsoleBody();
  const { dbUrl, room } = getDbConfig();
  if (!dbUrl || !room) return;
  try {
    await fetch(`${dbUrl}/ww_table/${encodeURIComponent(room)}/queue/${encodeURIComponent(id)}.json`, {
      method: 'DELETE',
    });
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore DELETE Firebase:`, e);
  }
}

async function clearQueue() {
  state.queue.clear();
  renderConsoleBody();
  const { dbUrl, room } = getDbConfig();
  if (!dbUrl || !room) return;
  try {
    await fetch(`${dbUrl}/ww_table/${encodeURIComponent(room)}/queue.json`, {
      method: 'DELETE',
    });
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore pulizia coda:`, e);
  }
}

// =========================================================
// UI Console GM Flottante
// =========================================================
function updateStatusUI() {
  if (consoleEl) {
    const dot = consoleEl.querySelector('.ww-status-dot');
    if (dot) {
      dot.className = `ww-status-dot ${state.status === 'ok' ? 'ok' : state.status === 'warn' ? 'warn' : state.status === 'err' ? 'err' : ''}`;
      dot.title = state.statusText;
    }
    const badge = consoleEl.querySelector('#ww-q-badge');
    if (badge) {
      const n = state.queue.size;
      badge.textContent = String(n);
      badge.style.display = n > 0 ? 'inline-block' : 'none';
    }
  }
  if (reopenPillEl) {
    const n = state.queue.size;
    reopenPillEl.innerHTML = `<span class="ww-status-dot ${state.status === 'ok' ? 'ok' : state.status === 'warn' ? 'warn' : state.status === 'err' ? 'err' : ''}"></span> W&amp;W Regia${n > 0 ? ` <span class="ww-badge">${n}</span>` : ''}`;
    reopenPillEl.classList.toggle('ww-hidden', state.visible);
  }
}

function setConsoleVisible(vis) {
  state.visible = !!vis;
  if (consoleEl) consoleEl.classList.toggle('ww-hidden', !state.visible);
  updateStatusUI();
}

function toggleConsole() {
  setConsoleVisible(!state.visible);
}

function renderConsoleBody() {
  updateStatusUI();
  if (!consoleEl) return;

  consoleEl.querySelectorAll('.ww-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === state.tab);
  });

  const body = consoleEl.querySelector('.ww-body');
  if (!body) return;

  if (state.tab === 'queue') {
    const { dbUrl, room } = getDbConfig();
    if (!dbUrl || !room) {
      body.innerHTML = `
        <div class="ww-empty">
          <b>Tavolo non ancora collegato.</b><br>
          Inserisci l'URL del tuo Firebase Realtime Database e il Codice Stanza nelle impostazioni del modulo.<br><br>
          <button class="ww-btn primary" id="ww-open-settings">Apri Impostazioni Modulo</button>
        </div>`;
      body.querySelector('#ww-open-settings').onclick = openModuleSettings;
      return;
    }

    const items = Array.from(state.queue.values()).sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    if (!items.length) {
      body.innerHTML = `
        <div class="ww-empty">
          In attesa di azioni dai telefoni…<br>
          <span style="opacity:.75">${esc(state.statusText)}</span>
        </div>`;
      return;
    }

    body.innerHTML = `
      ${items.map(it => {
        const typeCls = it.type === 'move' ? 'type-move' : it.type === 'spell' ? 'type-spell' : 'type-action';
        const lvl = it.type === 'spell' ? (it.level === 0 ? 'Trucchetto' : it.level ? `${it.level}° liv.` : '') : (it.category || 'Azione');
        const sch = it.school ? (SCHOOL_IT[it.school] || it.school) : '';
        const meta = [lvl, sch, it.range, it.damage ? `${it.damage} ${it.dmgType || ''}`.trim() : '', it.spentSlot ? 'Slot speso' : ''].filter(Boolean).join(' · ');
        return `
          <div class="ww-card ${typeCls}" data-id="${esc(it.id)}">
            <div class="ww-card-top">
              <span class="ww-who">${esc(it.character || 'Giocatore')}</span>
              <span class="ww-time">${esc(fmtTime(it.timestamp))}</span>
            </div>
            <div class="ww-spell-name">${esc(it.name)}</div>
            ${meta ? `<div class="ww-meta">${esc(meta)}</div>` : ''}
            <div class="ww-btn-row">
              <button class="ww-btn" data-act="ping" title="Evidenzia e seleziona token">Ping</button>
              <button class="ww-btn primary" data-act="run">Esegui</button>
              ${it.type === 'spell' ? `<button class="ww-btn" data-act="miss">Mancato</button>` : ''}
              <button class="ww-btn" data-act="chat">Solo Chat</button>
              <button class="ww-btn danger" data-act="drop" title="Scarta senza eseguire">✕</button>
            </div>
          </div>`;
      }).join('')}
      ${items.length > 1 ? `<button class="ww-btn danger block" id="ww-clear-q">Svuota coda (${items.length})</button>` : ''}
    `;

    body.querySelectorAll('.ww-card [data-act]').forEach(btn => {
      btn.onclick = async () => {
        const card = btn.closest('.ww-card');
        const id = card?.dataset.id;
        const it = state.queue.get(id);
        if (!it) return;
        const act = btn.dataset.act;
        if (act === 'ping') {
          const tok = findTokenByCharacter(it.character);
          if (tok) pingToken(tok, { select: true });
          else ui.notifications?.warn(`Token per "${it.character}" non trovato in questa scena.`);
        } else if (act === 'run' || act === 'miss') {
          const ok = await playActionFX(it, { missed: act === 'miss' });
          if (ok) {
            await postChatCard(it, { missed: act === 'miss' });
            await deleteQueueItem(id);
          }
        } else if (act === 'chat') {
          await postChatCard(it);
          await deleteQueueItem(id);
        } else if (act === 'drop') {
          await deleteQueueItem(id);
        }
      };
    });

    const clr = body.querySelector('#ww-clear-q');
    if (clr) clr.onclick = () => clearQueue();
    return;
  }

  if (state.tab === 'quick') {
    const mappedNames = Object.keys(state.fxMap?.spells || {}).sort((a, b) => a.localeCompare(b));
    body.innerHTML = `
      <label class="ww-field">Incantesimo (PNG o lancio a voce)
        <input id="ww-q-name" list="ww-spell-datalist" placeholder="es. Expelliarmus, Stupeficium, Incendio..." value="${esc(state.quickName)}">
        <datalist id="ww-spell-datalist">
          ${mappedNames.map(n => `<option value="${esc(n)}"></option>`).join('')}
        </datalist>
      </label>
      <div class="ww-grid2">
        <label class="ww-field">Scuola (se non mappato)
          <select id="ww-q-school">
            ${Object.entries(SCHOOL_IT).map(([k, v]) => `<option value="${k}" ${state.quickSchool === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}
          </select>
        </label>
        <label class="ww-field">Modalità FX
          <select id="ww-q-mode">
            <option value="auto" ${state.quickMode === 'auto' ? 'selected' : ''}>Automatica</option>
            <option value="projectile" ${state.quickMode === 'projectile' ? 'selected' : ''}>Raggio (A → B)</option>
            <option value="target" ${state.quickMode === 'target' ? 'selected' : ''}>Sul bersaglio</option>
            <option value="self" ${state.quickMode === 'self' ? 'selected' : ''}>Su sé stessi</option>
            <option value="aoe" ${state.quickMode === 'aoe' ? 'selected' : ''}>Area (clicca mappa)</option>
            <option value="cone" ${state.quickMode === 'cone' ? 'selected' : ''}>Cono</option>
          </select>
        </label>
      </div>
      <div class="ww-btn-row" style="margin-top:6px">
        <button class="ww-btn primary" style="flex:1" id="ww-q-run">Esegui</button>
        <button class="ww-btn" id="ww-q-miss">Mancato</button>
      </div>
      <button class="ww-btn danger block" id="ww-q-stop" style="margin-top:4px">Ferma FX Persistenti (Lumos / Scudi)</button>
      <div class="ww-meta" style="margin-top:4px;opacity:.8">
        Suggerimento: seleziona chi lancia e premi <b>T</b> sul bersaglio. Se non selezioni bersagli, potrai cliccare direttamente sulla mappa.
      </div>
    `;
    const inp = body.querySelector('#ww-q-name');
    const sch = body.querySelector('#ww-q-school');
    const mod = body.querySelector('#ww-q-mode');
    inp.oninput = () => { state.quickName = inp.value; };
    sch.onchange = () => { state.quickSchool = sch.value; };
    mod.onchange = () => { state.quickMode = mod.value; };

    const doQuick = async (missed) => {
      const name = (inp.value || '').trim();
      if (!name) { ui.notifications?.warn('Inserisci il nome di un incantesimo.'); return; }
      const caster = canvas?.tokens?.controlled?.[0];
      const action = {
        type: 'spell',
        name,
        school: sch.value,
        character: caster?.name || 'Preside',
      };
      const ok = await playActionFX(action, { missed, forceMode: mod.value });
      if (ok) await postChatCard(action, { missed });
    };
    body.querySelector('#ww-q-run').onclick = () => doQuick(false);
    body.querySelector('#ww-q-miss').onclick = () => doQuick(true);
    body.querySelector('#ww-q-stop').onclick = async () => {
      if (hasSequencer()) {
        await globalThis.Sequencer.EffectManager.endEffects({ origin: EFFECT_ORIGIN });
        ui.notifications?.info('Effetti persistenti W&W rimossi.');
      }
    };
    return;
  }

  // Tab diagnostica / stato
  const seqOk = hasSequencer();
  const jbOk = hasJB2A();
  const count = Object.keys(state.fxMap?.spells || {}).length;
  body.innerHTML = `
    <div class="ww-diag-row">
      <span>Firebase Realtime</span>
      <b>${state.status === 'ok' ? '● Connesso' : esc(state.statusText)}</b>
    </div>
    <div class="ww-diag-row">
      <span>Modulo Sequencer</span>
      <b style="color:${seqOk ? '#4ade80' : '#fbbf24'}">${seqOk ? 'Attivo' : 'Mancante'}</b>
    </div>
    <div class="ww-diag-row">
      <span>Libreria JB2A</span>
      <b style="color:${jbOk ? '#4ade80' : '#fbbf24'}">${jbOk ? 'Attiva' : 'Mancante'}</b>
    </div>
    <div class="ww-diag-row">
      <span>Incantesimi mappati</span>
      <b>${count}</b>
    </div>
    <div class="ww-btn-row" style="margin-top:6px">
      <button class="ww-btn primary" style="flex:1" id="ww-d-settings">Impostazioni</button>
      <button class="ww-btn" id="ww-d-reload-fx">Ricarica FX</button>
    </div>
    <button class="ww-btn block" id="ww-d-preload">Precarica Animazioni &amp; Suoni</button>
    <div class="ww-meta" style="margin-top:4px;opacity:.8">
      Per evitare ritardi al primo lancio sulla TV, premi <b>Precarica</b> all'inizio della sessione.
    </div>
  `;
  body.querySelector('#ww-d-settings').onclick = openModuleSettings;
  body.querySelector('#ww-d-reload-fx').onclick = async () => {
    state.fxMap = null;
    state.soundExistsCache.clear();
    await loadFxMap();
    ui.notifications?.info('spells-fx.json ricaricato!');
    renderConsoleBody();
  };
  body.querySelector('#ww-d-preload').onclick = async () => {
    if (!hasSequencer()) {
      ui.notifications?.warn('Sequencer non attivo.');
      return;
    }
    await loadFxMap();
    const files = new Set();
    const add = (entry) => {
      if (!entry) return;
      const f = pickFirstValidFile(entry.customFile || entry.files || entry.file);
      if (f) files.add(f);
      const imp = pickFirstValidFile(entry.impactFiles || entry.impact);
      if (imp) files.add(imp);
    };
    Object.values(state.fxMap.spells || {}).forEach(add);
    Object.values(state.fxMap.defaults || {}).forEach(add);
    const list = Array.from(files);
    if (list.length && globalThis.Sequencer.Preloader?.preloadForClients) {
      ui.notifications?.info(`Precaricamento di ${list.length} animazioni in corso...`);
      await globalThis.Sequencer.Preloader.preloadForClients(list);
      ui.notifications?.info('Animazioni precaricate sulla TV!');
    }
  };
}

function openModuleSettings() {
  try {
    const app = new SettingsConfig();
    app.render(true);
    setTimeout(() => {
      try { app.activateTab?.('modules'); } catch {}
    }, 150);
  } catch (e) {
    console.warn(e);
  }
}

function makeDraggable(panel, handle) {
  let dragging = false;
  let startX = 0, startY = 0, startLeft = 0, startTop = 0;

  try {
    const saved = JSON.parse(localStorage.getItem(POS_STORAGE_KEY) || 'null');
    if (saved && typeof saved.left === 'number' && typeof saved.top === 'number') {
      panel.style.right = 'auto';
      panel.style.left = Math.max(0, Math.min(window.innerWidth - 120, saved.left)) + 'px';
      panel.style.top = Math.max(0, Math.min(window.innerHeight - 60, saved.top)) + 'px';
    }
  } catch {}

  handle.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    dragging = true;
    const rect = panel.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    startLeft = rect.left;
    startTop = rect.top;
    panel.style.right = 'auto';
    panel.style.left = startLeft + 'px';
    panel.style.top = startTop + 'px';
    handle.setPointerCapture?.(e.pointerId);
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const nx = Math.max(0, Math.min(window.innerWidth - 100, startLeft + (e.clientX - startX)));
    const ny = Math.max(0, Math.min(window.innerHeight - 40, startTop + (e.clientY - startY)));
    panel.style.left = nx + 'px';
    panel.style.top = ny + 'px';
  });

  window.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    const rect = panel.getBoundingClientRect();
    try {
      localStorage.setItem(POS_STORAGE_KEY, JSON.stringify({ left: rect.left, top: rect.top }));
    } catch {}
  });
}

function mountConsole() {
  if (consoleEl) return;
  consoleEl = document.createElement('section');
  consoleEl.id = 'ww-gm-console';
  consoleEl.innerHTML = `
    <header class="ww-head">
      <div class="ww-head-title">
        <span class="ww-status-dot"></span>
        <span>W&amp;W Regia Tavolo</span>
      </div>
      <div class="ww-head-actions">
        <button class="ww-icon-btn" id="ww-btn-reconnect" title="Riconnetti Firebase">↻</button>
        <button class="ww-icon-btn" id="ww-btn-min" title="Riduci / Espandi">−</button>
        <button class="ww-icon-btn" id="ww-btn-close" title="Nascondi">✕</button>
      </div>
    </header>
    <nav class="ww-tabs">
      <button class="ww-tab active" data-tab="queue">Coda <span class="ww-badge" id="ww-q-badge" style="display:none">0</span></button>
      <button class="ww-tab" data-tab="quick">Rapido</button>
      <button class="ww-tab" data-tab="diag">Stato</button>
    </nav>
    <div class="ww-body"></div>
  `;
  document.body.appendChild(consoleEl);

  reopenPillEl = document.createElement('button');
  reopenPillEl.id = 'ww-reopen-pill';
  reopenPillEl.className = 'ww-hidden';
  reopenPillEl.onclick = () => setConsoleVisible(true);
  document.body.appendChild(reopenPillEl);

  makeDraggable(consoleEl, consoleEl.querySelector('.ww-head'));

  consoleEl.querySelectorAll('.ww-tab').forEach(b => {
    b.onclick = () => {
      state.tab = b.dataset.tab;
      renderConsoleBody();
    };
  });
  consoleEl.querySelector('#ww-btn-reconnect').onclick = () => connectBridge();
  consoleEl.querySelector('#ww-btn-min').onclick = () => {
    state.minimized = !state.minimized;
    consoleEl.classList.toggle('ww-minimized', state.minimized);
  };
  consoleEl.querySelector('#ww-btn-close').onclick = () => setConsoleVisible(false);

  setConsoleVisible(getSetting('autoOpen') !== false);
  renderConsoleBody();
}

// =========================================================
// Hooks Foundry
// =========================================================
Hooks.once('init', () => {
  game.settings.register(MODULE_ID, 'dbUrl', {
    name: 'URL Firebase Realtime Database',
    hint: 'Es. https://tuo-progetto-default-rtdb.europe-west1.firebasedatabase.app',
    scope: 'world',
    config: true,
    type: String,
    default: '',
    onChange: () => { if (game.user?.isGM) connectBridge(); },
  });

  game.settings.register(MODULE_ID, 'room', {
    name: 'Codice Stanza / Tavolo',
    hint: 'Deve essere identico a quello inserito nel grimorio mobile (es. hogwarts-anno2-x9k2).',
    scope: 'world',
    config: true,
    type: String,
    default: 'hogwarts-tavolo',
    onChange: () => { if (game.user?.isGM) connectBridge(); },
  });

  game.settings.register(MODULE_ID, 'autoOpen', {
    name: 'Apri Console GM all\'avvio',
    hint: 'Mostra automaticamente il pannello flottante quando entra il GM.',
    scope: 'client',
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, 'postChat', {
    name: 'Pubblica chat card all\'esecuzione',
    hint: 'Quando premi Esegui, invia in chat il riepilogo dell\'incantesimo o azione.',
    scope: 'world',
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, 'pingOnReceive', {
    name: 'Ping automatico sul token',
    hint: 'Quando arriva un\'azione dal telefono, evidenzia subito il token del personaggio sulla mappa.',
    scope: 'client',
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, 'gmNotifySound', {
    name: 'Segnale acustico solo GM',
    hint: 'Riproduce un piccolo bip sul portatile del GM quando un giocatore dichiara un\'azione.',
    scope: 'client',
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, 'soundVolume', {
    name: 'Volume suoni incantesimi',
    hint: 'Volume degli effetti audio riprodotti sulla TV (0 = muto, 1 = massimo).',
    scope: 'client',
    config: true,
    type: Number,
    range: { min: 0, max: 1, step: 0.05 },
    default: 0.8,
  });
});

// Supporta sia v11/v12 (Array) sia v13 (Record/Object)
Hooks.on('getSceneControlButtons', (controls) => {
  if (!game.user?.isGM) return;
  const tool = {
    name: 'ww-gm-console-toggle',
    title: 'W&W Console Regia Tavolo',
    icon: 'fas fa-hat-wizard',
    button: true,
    visible: true,
    onClick: () => toggleConsole(),
    onChange: () => toggleConsole(),
  };
  if (Array.isArray(controls)) {
    const tokenCtrl = controls.find(c => c.name === 'token' || c.name === 'tokens');
    if (tokenCtrl && Array.isArray(tokenCtrl.tools)) tokenCtrl.tools.push(tool);
  } else if (controls && typeof controls === 'object') {
    const tokenCtrl = controls.tokens || controls.token;
    if (tokenCtrl && tokenCtrl.tools && typeof tokenCtrl.tools === 'object') {
      tokenCtrl.tools[tool.name] = tool;
    }
  }
});

Hooks.once('ready', async () => {
  if (!game.user?.isGM) return;
  await loadFxMap();
  mountConsole();
  connectBridge();
});
