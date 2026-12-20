/* =========================================================
   ww-foundry-bridge · scripts/main.js
   Ponte realtime (Firebase RTDB SSE) + Console GM flottante
   + Motore FX (Sequencer / JB2A 142/142 / Audio custom)
   + Smart Tokens bidirezionali (PF, Stati, Cesura)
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

const PARTY_ROSTER = [
  {
    id: 'p1', name: 'Vikram Chandalik', short: 'Vikram', house: 'Hufflepuff', color: '#eab308',
    level: 3, hpMax: 22, speedFt: 30,
    abilities: { str: 8, dex: 14, con: 14, int: 16, wis: 14, cha: 9 },
    img: `modules/${MODULE_ID}/assets/tokens/vikram.webp`,
  },
  {
    id: 'p2', name: 'Robert Flint', short: 'Robert', house: 'Hufflepuff', color: '#eab308', hasCesura: true,
    level: 3, hpMax: 20, speedFt: 30,
    abilities: { str: 8, dex: 16, con: 14, int: 10, wis: 16, cha: 10 },
    img: `modules/${MODULE_ID}/assets/tokens/robert.webp`,
    ghostImg: `modules/${MODULE_ID}/assets/tokens/robert_ghost.webp`,
  },
  {
    id: 'p3', name: 'Ennón', short: 'Ennon', house: 'House-elf', color: '#a88963',
    level: 3, hpMax: 28, speedFt: 25,
    abilities: { str: 6, dex: 14, con: 10, int: 13, wis: 12, cha: 14 },
    img: `modules/${MODULE_ID}/assets/tokens/ennon.webp`,
  },
  {
    id: 'p4', name: 'Livia Albano', short: 'Livia', house: 'Ravenclaw', color: '#3b82f6',
    level: 3, hpMax: 21, speedFt: 30,
    abilities: { str: 8, dex: 12, con: 13, int: 16, wis: 14, cha: 12 },
    img: `modules/${MODULE_ID}/assets/tokens/livia.webp`,
  },
  {
    id: 'p5', name: 'Cyrus Gryllus Acheta', short: 'Cyrus', house: 'Slytherin', color: '#22c55e',
    level: 1, hpMax: 10, speedFt: 30,
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    img: `modules/${MODULE_ID}/assets/tokens/cyrus.webp`,
  },
  {
    id: 'p6', name: 'Alexander Stowok', short: 'Alexander', house: 'Slytherin', color: '#22c55e',
    level: 3, hpMax: 21, speedFt: 30,
    abilities: { str: 11, dex: 13, con: 12, int: 16, wis: 11, cha: 13 },
    img: `modules/${MODULE_ID}/assets/tokens/alexander.webp`,
  },
];

const WW_CONDITIONS = [
  'Accecato', 'Affascinato', 'Assordato', 'Spaventato', 'Afferrato',
  'Incapacitato', 'Invisibile', 'Paralizzato', 'Pietrificato', 'Avvelenato',
  'Prono', 'Trattenuto', 'Stordito', 'Privo di sensi', 'Esausto',
  'Dedizione', 'Concentrazione',
];

const STATUS_TO_WW = {
  blinded: 'Accecato', blind: 'Accecato',
  charmed: 'Affascinato',
  deafened: 'Assordato', deaf: 'Assordato',
  frightened: 'Spaventato', fear: 'Spaventato',
  grappled: 'Afferrato',
  incapacitated: 'Incapacitato',
  invisible: 'Invisibile',
  paralyzed: 'Paralizzato', paralysis: 'Paralizzato',
  petrified: 'Pietrificato',
  poisoned: 'Avvelenato', poison: 'Avvelenato',
  prone: 'Prono',
  restrained: 'Trattenuto', restrain: 'Trattenuto',
  stunned: 'Stordito', stun: 'Stordito',
  unconscious: 'Privo di sensi', sleep: 'Privo di sensi',
  exhaustion: 'Esausto',
  concentrating: 'Concentrazione', concentration: 'Concentrazione',
  dedication: 'Dedizione',
};

const WW_TO_STATUS = {
  'Accecato': ['blinded', 'blind'],
  'Affascinato': ['charmed'],
  'Assordato': ['deafened', 'deaf'],
  'Spaventato': ['frightened', 'fear'],
  'Afferrato': ['grappled'],
  'Incapacitato': ['incapacitated'],
  'Invisibile': ['invisible'],
  'Paralizzato': ['paralyzed', 'paralysis'],
  'Pietrificato': ['petrified'],
  'Avvelenato': ['poisoned', 'poison'],
  'Prono': ['prone'],
  'Trattenuto': ['restrained', 'restrain'],
  'Stordito': ['stunned', 'stun'],
  'Privo di sensi': ['unconscious', 'sleep'],
  'Esausto': ['exhaustion'],
  'Concentrazione': ['concentrating', 'concentration'],
  'Dedizione': ['dedication'],
};

const WW_CONDITION_ICONS = {
  'Accecato': 'icons/svg/blind.svg',
  'Affascinato': 'icons/svg/daze.svg',
  'Assordato': 'icons/svg/deaf.svg',
  'Spaventato': 'icons/svg/terror.svg',
  'Afferrato': 'icons/svg/net.svg',
  'Incapacitato': 'icons/svg/paralysis.svg',
  'Invisibile': 'icons/svg/invisible.svg',
  'Paralizzato': 'icons/svg/paralysis.svg',
  'Pietrificato': 'icons/svg/statue.svg',
  'Avvelenato': 'icons/svg/poison.svg',
  'Prono': 'icons/svg/falling.svg',
  'Trattenuto': 'icons/svg/net.svg',
  'Stordito': 'icons/svg/daze.svg',
  'Privo di sensi': 'icons/svg/unconscious.svg',
  'Esausto': 'icons/svg/downgrade.svg',
  'Concentrazione': 'icons/svg/aura.svg',
  'Dedizione': 'icons/svg/sun.svg',
};

const state = {
  queue: new Map(), // id -> action
  tokens: new Map(), // pid -> tokenState
  fxMap: null,
  status: 'idle', // idle | warn | ok | err
  statusText: 'Non configurato',
  tab: 'queue', // queue | party | quick | diag
  minimized: false,
  visible: true,
  eventSource: null,
  tokensSource: null,
  reconnectTimer: null,
  tokensReconnectTimer: null,
  initialLoaded: false,
  quickName: '',
  quickSchool: 'Charm',
  quickMode: 'auto',
  soundExistsCache: new Map(),
  // Smart Tokens anti-loop & debounce
  applyingRemote: new Set(),
  lastRemoteApplyAt: new Map(),
  lastTokenAppliedTs: new Map(),
  lastPushedHash: new Map(),
  pushTimers: new Map(),
  actorPrevHp: new Map(),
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

function cesuraThreshold(level = 3) {
  const lvl = Number(level) || 3;
  if (lvl >= 13) return 20;
  if (lvl >= 9) return 16;
  if (lvl >= 5) return 12;
  return 8;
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
// Smart Tokens — Matching Actor/Token <-> Party ID (p1..p6)
// =========================================================
function getPlayerIdForName(name) {
  const q = norm(name);
  if (!q) return null;
  for (const p of PARTY_ROSTER) {
    if (q === norm(p.name) || q === norm(p.short)) return p.id;
  }
  const first = q.split(/\s+/)[0];
  for (const p of PARTY_ROSTER) {
    if (first === norm(p.short) || q.includes(norm(p.short))) return p.id;
  }
  return null;
}

function getPlayerIdForActor(actor) {
  if (!actor) return null;
  const flagged = actor.getFlag?.(MODULE_ID, 'playerId');
  if (flagged && PARTY_ROSTER.some(p => p.id === flagged)) return flagged;
  return getPlayerIdForName(actor.name);
}

function findTokenForPlayer(pid) {
  const tokens = canvas?.tokens?.placeables || [];
  if (!tokens.length) return null;
  const byFlag = tokens.find(t => t.actor?.getFlag?.(MODULE_ID, 'playerId') === pid);
  if (byFlag) return byFlag;
  const roster = PARTY_ROSTER.find(p => p.id === pid);
  if (!roster) return null;
  return findTokenByCharacter(roster.name) || findTokenByCharacter(roster.short);
}

function findActorForPlayer(pid) {
  const tok = findTokenForPlayer(pid);
  if (tok?.actor) return tok.actor;
  const actors = Array.from(game.actors || []);
  const byFlag = actors.find(a => a.getFlag?.(MODULE_ID, 'playerId') === pid);
  if (byFlag) return byFlag;
  const roster = PARTY_ROSTER.find(p => p.id === pid);
  if (!roster) return null;
  const qFull = norm(roster.name);
  const qShort = norm(roster.short);
  return actors.find(a => norm(a.name) === qFull)
    || actors.find(a => norm(a.name).startsWith(qShort))
    || actors.find(a => norm(a.name).includes(qShort))
    || null;
}

async function linkSelectedTokenToPlayer(pid) {
  const tok = canvas?.tokens?.controlled?.[0];
  if (!tok?.actor) {
    ui.notifications?.warn('Seleziona prima un token sulla mappa da collegare.');
    return;
  }
  const roster = PARTY_ROSTER.find(p => p.id === pid);
  // Rimuovi eventuale vecchio collegamento su altri attori
  for (const a of game.actors || []) {
    if (a.id !== tok.actor.id && a.getFlag?.(MODULE_ID, 'playerId') === pid) {
      await a.unsetFlag(MODULE_ID, 'playerId');
    }
  }
  await tok.actor.setFlag(MODULE_ID, 'playerId', pid);
  ui.notifications?.info(`Token "${tok.name}" collegato a ${roster?.name || pid}.`);
  schedulePushFromActor(tok.actor, 50);
  renderConsoleBody();
}

// =========================================================
// Smart Tokens — Lettura / Scrittura PF, Condizioni & Cesura
// =========================================================
function readActorHp(actor) {
  const hp = actor?.system?.attributes?.hp;
  if (!hp) return null;
  return {
    cur: Math.max(0, Number(hp.value) || 0),
    max: Math.max(1, Number(hp.max) || 1),
    temp: Math.max(0, Number(hp.temp) || 0),
  };
}

function readActorConditions(actor) {
  if (!actor) return [];
  const out = new Set();
  if (actor.statuses && typeof actor.statuses[Symbol.iterator] === 'function') {
    for (const st of actor.statuses) {
      const mapped = STATUS_TO_WW[String(st).toLowerCase()];
      if (mapped) out.add(mapped);
    }
  }
  for (const eff of actor.effects || []) {
    if (eff.disabled) continue;
    const customName = eff.getFlag?.(MODULE_ID, 'condName');
    if (customName && WW_CONDITIONS.includes(customName)) {
      out.add(customName);
      continue;
    }
    if (eff.statuses && typeof eff.statuses[Symbol.iterator] === 'function') {
      for (const st of eff.statuses) {
        const mapped = STATUS_TO_WW[String(st).toLowerCase()];
        if (mapped) out.add(mapped);
      }
    }
    const coreId = eff.flags?.core?.statusId;
    if (coreId) {
      const mapped = STATUS_TO_WW[String(coreId).toLowerCase()];
      if (mapped) out.add(mapped);
    }
    const nm = norm(eff.name || eff.label || '');
    for (const c of WW_CONDITIONS) {
      if (nm === norm(c)) out.add(c);
    }
  }
  return Array.from(out).sort((a, b) => a.localeCompare(b, 'it'));
}

function buildTokenPayloadFromActor(pid, actor, overrides = {}) {
  const roster = PARTY_ROSTER.find(p => p.id === pid);
  const existing = state.tokens.get(pid) || {};
  const hp = overrides.hp || readActorHp(actor) || existing.hp || { cur: 20, max: 20, temp: 0 };
  const conditions = Array.isArray(overrides.conditions)
    ? overrides.conditions
    : (actor ? readActorConditions(actor) : (existing.conditions || []));
  const inspiration = typeof overrides.inspiration === 'boolean'
    ? overrides.inspiration
    : (typeof actor?.system?.attributes?.inspiration === 'boolean'
        ? actor.system.attributes.inspiration
        : !!existing.inspiration);
  const cesuraActive = roster?.hasCesura
    ? (typeof overrides.cesuraActive === 'boolean'
        ? overrides.cesuraActive
        : (typeof actor?.getFlag?.(MODULE_ID, 'cesuraActive') === 'boolean'
            ? actor.getFlag(MODULE_ID, 'cesuraActive')
            : !!existing.cesuraActive))
    : false;
  return {
    playerId: pid,
    name: roster?.name || actor?.name || pid,
    hp: {
      cur: Math.max(0, Number(hp.cur) || 0),
      max: Math.max(1, Number(hp.max) || 1),
      temp: Math.max(0, Number(hp.temp) || 0),
    },
    conditions: Array.from(new Set(conditions)).sort((a, b) => a.localeCompare(b, 'it')),
    inspiration,
    cesuraActive,
    updatedAt: Date.now(),
    source: 'foundry',
  };
}

function tokenFingerprint(payload) {
  if (!payload) return '';
  const hp = payload.hp || {};
  const conds = Array.isArray(payload.conditions) ? [...payload.conditions].sort().join(',') : '';
  return `${hp.cur}|${hp.max}|${hp.temp}|${conds}|${payload.cesuraActive ? 1 : 0}|${payload.inspiration ? 1 : 0}`;
}

async function pushTokenStateToFirebase(pid, payload, { force = false } = {}) {
  const { dbUrl, room } = getDbConfig();
  if (!dbUrl || !room) return false;
  const fp = tokenFingerprint(payload);
  if (!force && state.lastPushedHash.get(pid) === fp) return false;

  state.tokens.set(pid, payload);
  state.lastPushedHash.set(pid, fp);
  if (state.tab === 'party') renderConsoleBody();

  try {
    const url = `${dbUrl}/ww_table/${encodeURIComponent(room)}/tokens/${encodeURIComponent(pid)}.json`;
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore push token ${pid}:`, e);
    return false;
  }
}

function schedulePushFromActor(actor, delayMs = 240) {
  if (!game.user?.isGM || getSetting('smartTokensSync') === false) return;
  const pid = getPlayerIdForActor(actor);
  if (!pid) return;
  if (state.applyingRemote.has(pid)) return;
  const lastRemote = state.lastRemoteApplyAt.get(pid) || 0;
  if (Date.now() - lastRemote < 700) return;

  clearTimeout(state.pushTimers.get(pid));
  state.pushTimers.set(pid, setTimeout(async () => {
    const freshActor = findActorForPlayer(pid) || actor;
    const payload = buildTokenPayloadFromActor(pid, freshActor);
    await pushTokenStateToFirebase(pid, payload);
  }, delayMs));
}

function resolveStatusConfig(condName) {
  const candidates = WW_TO_STATUS[condName] || [];
  const list = CONFIG.statusEffects || [];
  for (const id of candidates) {
    const found = list.find(e => e.id === id);
    if (found) return found;
  }
  const fallbackId = candidates[0] || norm(condName).replace(/\s+/g, '_');
  return {
    id: fallbackId,
    name: condName,
    label: condName,
    icon: WW_CONDITION_ICONS[condName] || 'icons/svg/aura.svg',
  };
}

async function setActorCondition(actor, condName, wantActive) {
  if (!actor) return;
  const candidates = WW_TO_STATUS[condName] || [];
  const statusCfg = resolveStatusConfig(condName);
  const existingEffects = Array.from(actor.effects || []).filter(eff => {
    if (eff.getFlag?.(MODULE_ID, 'condName') === condName) return true;
    const coreId = eff.flags?.core?.statusId;
    if (coreId && (coreId === statusCfg.id || candidates.includes(coreId))) return true;
    if (eff.statuses && typeof eff.statuses[Symbol.iterator] === 'function') {
      for (const st of eff.statuses) {
        if (st === statusCfg.id || candidates.includes(st)) return true;
      }
    }
    return norm(eff.name || eff.label || '') === norm(condName);
  });

  if (wantActive) {
    if (existingEffects.some(e => !e.disabled)) return;
    if (typeof actor.toggleStatusEffect === 'function' && (CONFIG.statusEffects || []).some(e => e.id === statusCfg.id)) {
      try {
        await actor.toggleStatusEffect(statusCfg.id, { active: true });
        return;
      } catch (e) {
        console.warn(`[${MODULE_ID}] toggleStatusEffect fallback per ${condName}:`, e);
      }
    }
    await actor.createEmbeddedDocuments('ActiveEffect', [{
      name: condName,
      label: condName,
      icon: statusCfg.icon || WW_CONDITION_ICONS[condName] || 'icons/svg/aura.svg',
      statuses: [statusCfg.id],
      flags: {
        core: { statusId: statusCfg.id },
        [MODULE_ID]: { condName },
      },
    }]);
  } else {
    if (!existingEffects.length) return;
    const toDelete = existingEffects.map(e => e.id).filter(Boolean);
    if (toDelete.length) {
      try {
        await actor.deleteEmbeddedDocuments('ActiveEffect', toDelete);
      } catch (e) {
        console.warn(`[${MODULE_ID}] deleteEmbeddedDocuments fallback per ${condName}:`, e);
      }
    }
    if (typeof actor.toggleStatusEffect === 'function' && (CONFIG.statusEffects || []).some(e => e.id === statusCfg.id)) {
      const stillActive = Array.from(actor.effects || []).some(e => toDelete.includes(e.id));
      if (stillActive) {
        try {
          await actor.toggleStatusEffect(statusCfg.id, { active: false });
        } catch {}
      }
    }
  }
}

async function applyCesuraVisual(pid, active) {
  if (pid !== 'p2') return;
  const robert = PARTY_ROSTER.find(p => p.id === 'p2');
  const targetImg = active ? robert?.ghostImg : robert?.img;
  const tok = findTokenForPlayer('p2');
  if (tok?.document && targetImg) {
    try {
      await tok.document.update({ 'texture.src': targetImg });
    } catch (e) {
      console.warn(`[${MODULE_ID}] Errore cambio ritratto Cesura:`, e);
    }
  }
  if (!hasSequencer()) return;
  try {
    await globalThis.Sequencer.EffectManager.endEffects({ name: 'ww_cesura_robert' });
    if (active) {
      const file = pickFirstValidFile(['jb2a.token_border.circle.spinning.blue.001', 'jb2a.markers.light.loop.blue']);
      if (tok && file) {
        new globalThis.Sequence()
          .effect()
          .file(file)
          .attachTo(tok)
          .scaleToObject(1.55)
          .tint('#7dd3fc')
          .opacity(0.8)
          .persist(true)
          .name('ww_cesura_robert')
          .origin(EFFECT_ORIGIN)
          .play();
      }
    }
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore FX Cesura:`, e);
  }
}

async function applyTokenStateToActor(pid, data) {
  if (!data || typeof data !== 'object') return false;
  const actor = findActorForPlayer(pid);
  if (!actor) return false;

  state.applyingRemote.add(pid);
  state.lastRemoteApplyAt.set(pid, Date.now());
  try {
    const updateData = {};
    const curHp = readActorHp(actor);
    if (data.hp && curHp) {
      const nCur = Math.max(0, Number(data.hp.cur));
      const nMax = Math.max(1, Number(data.hp.max));
      const nTemp = Math.max(0, Number(data.hp.temp) || 0);
      if (!Number.isNaN(nCur) && nCur !== curHp.cur) updateData['system.attributes.hp.value'] = nCur;
      if (!Number.isNaN(nMax) && nMax !== curHp.max) updateData['system.attributes.hp.max'] = nMax;
      if (!Number.isNaN(nTemp) && nTemp !== curHp.temp) updateData['system.attributes.hp.temp'] = nTemp;
    }
    if (typeof data.inspiration === 'boolean' && actor.system?.attributes && 'inspiration' in actor.system.attributes) {
      if (actor.system.attributes.inspiration !== data.inspiration) {
        updateData['system.attributes.inspiration'] = data.inspiration;
      }
    }
    if (Object.keys(updateData).length) {
      await actor.update(updateData);
      if (data.hp && !Number.isNaN(Number(data.hp.cur))) {
        state.actorPrevHp.set(actor.id, Number(data.hp.cur));
      }
    }

    const incomingConditions = Array.isArray(data.conditions)
      ? data.conditions
      : (data.conditions == null ? [] : null);
    if (incomingConditions !== null) {
      const targetSet = new Set(incomingConditions);
      const currentSet = new Set(readActorConditions(actor));
      for (const c of targetSet) {
        if (!currentSet.has(c)) await setActorCondition(actor, c, true);
      }
      for (const c of currentSet) {
        if (!targetSet.has(c)) await setActorCondition(actor, c, false);
      }
    }

    if (pid === 'p2' && typeof data.cesuraActive === 'boolean') {
      const prev = !!actor.getFlag?.(MODULE_ID, 'cesuraActive');
      if (prev !== data.cesuraActive) {
        await actor.setFlag(MODULE_ID, 'cesuraActive', data.cesuraActive);
        await applyCesuraVisual('p2', data.cesuraActive);
      }
    }

    state.lastPushedHash.set(pid, tokenFingerprint(data));
    return true;
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore applicazione stato remoto su ${pid}:`, e);
    return false;
  } finally {
    state.lastRemoteApplyAt.set(pid, Date.now());
    setTimeout(() => state.applyingRemote.delete(pid), 450);
  }
}

async function gmModifyPartyHp(pid, delta) {
  const actor = findActorForPlayer(pid);
  const current = state.tokens.get(pid) || buildTokenPayloadFromActor(pid, actor);
  let cur = Number(current.hp?.cur) || 0;
  const max = Math.max(1, Number(current.hp?.max) || 1);
  let temp = Math.max(0, Number(current.hp?.temp) || 0);

  if (delta < 0) {
    let dmg = Math.abs(delta);
    if (pid === 'p2') {
      const lvl = Number(actor?.system?.details?.level) || 3;
      const thr = cesuraThreshold(lvl);
      if (dmg >= thr) {
        const dc = Math.max(10, Math.floor(dmg / 2));
        ui.notifications?.warn(`Cesura di Robert! Subiti ${dmg} danni (soglia ${thr}+): TS su Costituzione CD ${dc}!`);
      }
    }
    if (temp > 0) {
      const absorbed = Math.min(temp, dmg);
      temp -= absorbed;
      dmg -= absorbed;
    }
    cur = Math.max(0, cur - dmg);
  } else {
    cur = Math.min(max, cur + delta);
  }

  const nextPayload = buildTokenPayloadFromActor(pid, actor, { hp: { cur, max, temp } });
  if (actor) {
    state.applyingRemote.add(pid);
    state.lastRemoteApplyAt.set(pid, Date.now());
    try {
      await actor.update({
        'system.attributes.hp.value': cur,
        'system.attributes.hp.max': max,
        'system.attributes.hp.temp': temp,
      });
      state.actorPrevHp.set(actor.id, cur);
    } finally {
      state.lastRemoteApplyAt.set(pid, Date.now());
      setTimeout(() => state.applyingRemote.delete(pid), 450);
    }
  }
  await pushTokenStateToFirebase(pid, nextPayload, { force: true });
}

async function gmSetPartyTempHp(pid, tempVal) {
  const actor = findActorForPlayer(pid);
  const current = state.tokens.get(pid) || buildTokenPayloadFromActor(pid, actor);
  const cur = Number(current.hp?.cur) || 0;
  const max = Math.max(1, Number(current.hp?.max) || 1);
  const temp = Math.max(0, Number(tempVal) || 0);

  const nextPayload = buildTokenPayloadFromActor(pid, actor, { hp: { cur, max, temp } });
  if (actor) {
    state.applyingRemote.add(pid);
    state.lastRemoteApplyAt.set(pid, Date.now());
    try {
      await actor.update({ 'system.attributes.hp.temp': temp });
    } finally {
      state.lastRemoteApplyAt.set(pid, Date.now());
      setTimeout(() => state.applyingRemote.delete(pid), 450);
    }
  }
  await pushTokenStateToFirebase(pid, nextPayload, { force: true });
}

function openTempHpDialog(pid) {
  const roster = PARTY_ROSTER.find(p => p.id === pid);
  const actor = findActorForPlayer(pid);
  const curTemp = (actor && readActorHp(actor)?.temp) ?? state.tokens.get(pid)?.hp?.temp ?? 0;

  if (typeof globalThis.Dialog !== 'function') {
    const fallback = Math.max(0, curTemp + 5);
    gmSetPartyTempHp(pid, fallback);
    return;
  }

  new globalThis.Dialog({
    title: `PF Temporanei · ${roster?.name || pid}`,
    content: `
      <form style="display:flex;flex-direction:column;gap:8px;padding:4px 0">
        <label style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <span>Nuovo valore PF temp:</span>
          <input type="number" name="tempHp" min="0" step="1" value="${esc(curTemp)}" style="width:90px;text-align:center">
        </label>
        <div style="display:flex;gap:6px">
          <button type="button" data-quick-temp="5">+5</button>
          <button type="button" data-quick-temp="10">+10</button>
          <button type="button" data-quick-temp="0">Azzera (0)</button>
        </div>
      </form>
    `,
    buttons: {
      save: {
        icon: '<i class="fas fa-check"></i>',
        label: 'Salva',
        callback: (html) => {
          const inp = html[0]?.querySelector?.('input[name="tempHp"]') || html.find?.('input[name="tempHp"]')[0];
          const val = Math.max(0, parseInt(inp?.value, 10) || 0);
          gmSetPartyTempHp(pid, val);
        },
      },
      cancel: {
        icon: '<i class="fas fa-times"></i>',
        label: 'Annulla',
      },
    },
    default: 'save',
    render: (html) => {
      const root = html[0] || html;
      const inp = root.querySelector?.('input[name="tempHp"]');
      if (inp) {
        setTimeout(() => { inp.focus(); inp.select?.(); }, 30);
      }
      root.querySelectorAll?.('[data-quick-temp]').forEach(btn => {
        btn.onclick = () => {
          if (!inp) return;
          const q = Number(btn.dataset.quickTemp);
          inp.value = q === 0 ? '0' : String((parseInt(inp.value, 10) || 0) + q);
        };
      });
    },
  }).render(true);
}

async function gmTogglePartyCondition(pid, condName, wantActive) {
  const actor = findActorForPlayer(pid);
  const current = state.tokens.get(pid) || buildTokenPayloadFromActor(pid, actor);
  const condSet = new Set(current.conditions || []);
  if (wantActive) condSet.add(condName);
  else condSet.delete(condName);
  const nextConds = Array.from(condSet).sort((a, b) => a.localeCompare(b, 'it'));

  if (actor) {
    state.applyingRemote.add(pid);
    state.lastRemoteApplyAt.set(pid, Date.now());
    try {
      await setActorCondition(actor, condName, wantActive);
    } finally {
      state.lastRemoteApplyAt.set(pid, Date.now());
      setTimeout(() => state.applyingRemote.delete(pid), 450);
    }
  }
  const nextPayload = buildTokenPayloadFromActor(pid, actor, { conditions: nextConds });
  await pushTokenStateToFirebase(pid, nextPayload, { force: true });
}

async function gmToggleCesura(pid) {
  if (pid !== 'p2') return;
  const actor = findActorForPlayer(pid);
  const current = state.tokens.get(pid) || buildTokenPayloadFromActor(pid, actor);
  const nextActive = !current.cesuraActive;
  if (actor) {
    state.applyingRemote.add(pid);
    state.lastRemoteApplyAt.set(pid, Date.now());
    try {
      await actor.setFlag(MODULE_ID, 'cesuraActive', nextActive);
    } finally {
      state.lastRemoteApplyAt.set(pid, Date.now());
      setTimeout(() => state.applyingRemote.delete(pid), 450);
    }
  }
  await applyCesuraVisual('p2', nextActive);
  const nextPayload = buildTokenPayloadFromActor(pid, actor, { cesuraActive: nextActive });
  await pushTokenStateToFirebase(pid, nextPayload, { force: true });
  ui.notifications?.info(nextActive ? 'Cesura di Robert ATTIVATA (sincronizzata sul telefono).' : 'Cesura di Robert ricongiunta.');
}

async function syncAllFromFoundry() {
  let count = 0;
  for (const p of PARTY_ROSTER) {
    const actor = findActorForPlayer(p.id);
    if (!actor) continue;
    const payload = buildTokenPayloadFromActor(p.id, actor);
    await pushTokenStateToFirebase(p.id, payload, { force: true });
    count++;
  }
  ui.notifications?.info(count ? `Sincronizzati ${count} personaggi da Foundry ai telefoni.` : 'Nessun attore del party trovato in Foundry.');
  renderConsoleBody();
}

async function applyAllFromFirebase() {
  let count = 0;
  for (const p of PARTY_ROSTER) {
    const data = state.tokens.get(p.id);
    if (!data) continue;
    const ok = await applyTokenStateToActor(p.id, data);
    if (ok) count++;
  }
  ui.notifications?.info(count ? `Applicati PF e stati dalle schede a ${count} attori Foundry.` : 'Nessuno stato in Firebase o nessun attore collegato.');
  renderConsoleBody();
}

async function rebuildPartyActorsAndTokens({ deleteOld = true, placeOnScene = true, resetFirebase = true } = {}) {
  for (const p of PARTY_ROSTER) {
    state.applyingRemote.add(p.id);
    state.lastRemoteApplyAt.set(p.id, Date.now());
  }
  try {
    // 1. Elimina vecchi token/attori del party (lascia intatti PNG e mostri!)
    if (deleteOld) {
      if (canvas?.scene) {
        const oldTokIds = (canvas.scene.tokens || [])
          .filter(td => {
            const pid = td.actor?.getFlag?.(MODULE_ID, 'playerId') || getPlayerIdForName(td.name) || getPlayerIdForName(td.actor?.name);
            return !!pid;
          })
          .map(td => td.id);
        if (oldTokIds.length) {
          await canvas.scene.deleteEmbeddedDocuments('Token', oldTokIds);
        }
      }
      const oldActorIds = Array.from(game.actors || [])
        .filter(a => !!getPlayerIdForActor(a))
        .map(a => a.id);
      if (oldActorIds.length) {
        await Actor.deleteDocuments(oldActorIds);
      }
    }

    // 2. Trova o crea la cartella "Party W&W" negli Attori
    let folder = Array.from(game.folders || []).find(f => f.type === 'Actor' && f.name === 'Party W&W');
    if (!folder) {
      folder = await Folder.create({ name: 'Party W&W', type: 'Actor', color: '#8a6c2f' });
    }

    // 3. Crea i 6 nuovi Attori puliti e collegati (actorLink: true)
    const displayAlways = globalThis.CONST?.TOKEN_DISPLAY_MODES?.ALWAYS ?? 50;
    const actorDocs = PARTY_ROSTER.map(p => ({
      name: p.name,
      type: 'character',
      img: p.img,
      folder: folder?.id || null,
      flags: {
        [MODULE_ID]: {
          playerId: p.id,
          cesuraActive: false,
        },
      },
      system: {
        attributes: {
          hp: { value: p.hpMax, max: p.hpMax, temp: 0 },
          movement: { walk: p.speedFt || 30, units: 'ft' },
          inspiration: false,
        },
        abilities: {
          str: { value: p.abilities.str },
          dex: { value: p.abilities.dex },
          con: { value: p.abilities.con },
          int: { value: p.abilities.int },
          wis: { value: p.abilities.wis },
          cha: { value: p.abilities.cha },
        },
        details: {
          level: p.level,
        },
      },
      prototypeToken: {
        name: p.short,
        actorLink: true,
        disposition: 1,
        displayName: displayAlways,
        displayBars: displayAlways,
        bar1: { attribute: 'attributes.hp' },
        sight: { enabled: true },
        texture: { src: p.img },
        width: 1,
        height: 1,
      },
    }));

    const createdActors = await Actor.createDocuments(actorDocs);
    for (const a of createdActors) {
      const hp = readActorHp(a);
      if (hp) state.actorPrevHp.set(a.id, hp.cur);
    }

    // 4. Posiziona i 6 token sulla scena attuale
    if (placeOnScene && canvas?.scene && createdActors.length) {
      const grid = canvas.grid?.size || canvas.scene.grid?.size || 100;
      const pivot = canvas.stage?.pivot;
      const rect = canvas.dimensions?.sceneRect;
      const cx = (pivot && Number.isFinite(pivot.x)) ? pivot.x : (rect ? rect.x + rect.width / 2 : grid * 5);
      const cy = (pivot && Number.isFinite(pivot.y)) ? pivot.y : (rect ? rect.y + rect.height / 2 : grid * 5);
      const startX = Math.max(0, Math.round((cx - (createdActors.length * grid) / 2) / grid) * grid);
      const startY = Math.max(0, Math.round(cy / grid) * grid);

      const tokenPayloads = [];
      for (let i = 0; i < createdActors.length; i++) {
        const a = createdActors[i];
        const td = await a.getTokenDocument({ x: startX + i * grid, y: startY });
        tokenPayloads.push(td.toObject());
      }
      await canvas.scene.createEmbeddedDocuments('Token', tokenPayloads);
    }

    // 5. Reimposta PF e stati puliti su Firebase (aggiorna subito i telefoni, inclusa Livia 21/21!)
    if (resetFirebase) {
      for (const p of PARTY_ROSTER) {
        const payload = {
          playerId: p.id,
          name: p.name,
          hp: { cur: p.hpMax, max: p.hpMax, temp: 0 },
          conditions: [],
          inspiration: false,
          cesuraActive: false,
          updatedAt: Date.now(),
          source: 'foundry',
        };
        await pushTokenStateToFirebase(p.id, payload, { force: true });
      }
    }

    ui.notifications?.info('Party W&W rigenerato! 6 Attori + Token Smart pronti e sincronizzati.');
  } catch (e) {
    console.error(`[${MODULE_ID}] Errore rigenerazione Party:`, e);
    ui.notifications?.error('Errore durante la rigenerazione del Party (controlla F12).');
  } finally {
    for (const p of PARTY_ROSTER) {
      state.lastRemoteApplyAt.set(p.id, Date.now());
      setTimeout(() => state.applyingRemote.delete(p.id), 600);
    }
    renderConsoleBody();
  }
}

function openRebuildPartyDialog() {
  if (typeof globalThis.Dialog !== 'function') {
    rebuildPartyActorsAndTokens();
    return;
  }
  const summaryRows = PARTY_ROSTER.map(p => `<li><b>${esc(p.name)}</b> · Lv.${p.level} · PF ${p.hpMax}/${p.hpMax}</li>`).join('');
  new globalThis.Dialog({
    title: 'Rigenera Schede & Token Smart del Party',
    content: `
      <form style="display:flex;flex-direction:column;gap:8px;font-size:12px">
        <p style="margin:0">Crea 6 nuovi Attori puliti nella cartella <b>Party W&amp;W</b> (con ritratti, <code>actorLink</code> attivo e barre PF sempre visibili):</p>
        <ul style="margin:2px 0 4px 18px;padding:0;line-height:1.45">${summaryRows}</ul>
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
          <input type="checkbox" name="deleteOld" checked> Elimina vecchi attori/token del party (PNG e mostri restano intatti)
        </label>
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
          <input type="checkbox" name="placeOnScene" checked> Posiziona subito i 6 token al centro della scena attuale
        </label>
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
          <input type="checkbox" name="resetFirebase" checked> Reimposta PF e stati puliti su Firebase e telefoni
        </label>
      </form>
    `,
    buttons: {
      go: {
        icon: '<i class="fas fa-magic"></i>',
        label: 'Rigenera Party',
        callback: (html) => {
          const root = html[0] || html;
          const deleteOld = !!root.querySelector?.('input[name="deleteOld"]')?.checked;
          const placeOnScene = !!root.querySelector?.('input[name="placeOnScene"]')?.checked;
          const resetFirebase = !!root.querySelector?.('input[name="resetFirebase"]')?.checked;
          rebuildPartyActorsAndTokens({ deleteOld, placeOnScene, resetFirebase });
        },
      },
      cancel: {
        icon: '<i class="fas fa-times"></i>',
        label: 'Annulla',
      },
    },
    default: 'go',
  }).render(true);
}

// =========================================================
// Token helpers & Mirino sulla mappa
// =========================================================
function findTokenByCharacter(characterName) {
  const tokens = canvas?.tokens?.placeables || [];
  if (!characterName || !tokens.length) return null;
  const q = norm(characterName);
  const first = q.split(/\s+/)[0];

  const pid = getPlayerIdForName(characterName);
  if (pid) {
    const byFlag = tokens.find(t => t.actor?.getFlag?.(MODULE_ID, 'playerId') === pid);
    if (byFlag) return byFlag;
  }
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

  const animFile = pickFirstValidFile(fx.customFile || fx.files || fx.file);
  const impactFile = pickFirstValidFile(fx.impactFiles || fx.impact);

  if (!hasSequencer() || !animFile) {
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
// Firebase RTDB SSE Listeners (Queue + Smart Tokens)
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
  clearTimeout(state.tokensReconnectTimer);
  state.tokensReconnectTimer = null;
  if (state.tokensSource) {
    try { state.tokensSource.close(); } catch {}
    state.tokensSource = null;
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

async function handleIncomingTokenData(pid, data, { isInitial = false } = {}) {
  if (!pid || !PARTY_ROSTER.some(p => p.id === pid)) return;
  if (!data || typeof data !== 'object') return;
  state.tokens.set(pid, data);

  const ts = Number(data.updatedAt) || 0;
  const prevTs = state.lastTokenAppliedTs.get(pid) || 0;
  if (ts > prevTs) state.lastTokenAppliedTs.set(pid, ts);

  // Applica automaticamente al token Foundry quando arriva dal telefono (source === 'grimorio')
  if (!isInitial && data.source !== 'foundry' && getSetting('smartTokensSync') !== false && ts >= prevTs) {
    await applyTokenStateToActor(pid, data);
  }
  if (state.tab === 'party') renderConsoleBody();
}

function connectTokensBridge(dbUrl, room) {
  clearTimeout(state.tokensReconnectTimer);
  state.tokensReconnectTimer = null;
  if (state.tokensSource) {
    try { state.tokensSource.close(); } catch {}
    state.tokensSource = null;
  }
  const url = `${dbUrl}/ww_table/${encodeURIComponent(room)}/tokens.json`;
  try {
    const es = new EventSource(url);
    state.tokensSource = es;

    es.addEventListener('put', async (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        const path = msg.path || '/';
        const data = msg.data;
        const parts = path.replace(/^\/+/, '').split('/').filter(Boolean);
        if (parts.length === 0) {
          if (data && typeof data === 'object') {
            for (const [pid, val] of Object.entries(data)) {
              await handleIncomingTokenData(pid, val, { isInitial: true });
            }
          }
          if (state.tab === 'party') renderConsoleBody();
        } else if (parts.length === 1) {
          const pid = parts[0];
          if (data && typeof data === 'object') {
            await handleIncomingTokenData(pid, data, { isInitial: false });
          }
        } else {
          const pid = parts[0];
          const base = { ...(state.tokens.get(pid) || {}) };
          let cur = base;
          for (let i = 1; i < parts.length - 1; i++) {
            const k = parts[i];
            cur[k] = (cur[k] && typeof cur[k] === 'object') ? { ...cur[k] } : {};
            cur = cur[k];
          }
          const leaf = parts[parts.length - 1];
          if (data === null) delete cur[leaf];
          else cur[leaf] = data;
          await handleIncomingTokenData(pid, base, { isInitial: false });
        }
      } catch (e) {
        console.warn(`[${MODULE_ID}] Errore parsing SSE tokens put:`, e);
      }
    });

    es.addEventListener('patch', async (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        const path = msg.path || '/';
        const data = msg.data;
        const parts = path.replace(/^\/+/, '').split('/').filter(Boolean);
        if (parts.length === 0 && data && typeof data === 'object') {
          for (const [pid, val] of Object.entries(data)) {
            if (val && typeof val === 'object') {
              await handleIncomingTokenData(pid, val, { isInitial: false });
            }
          }
        } else if (parts.length >= 1 && data && typeof data === 'object') {
          const pid = parts[0];
          const base = { ...(state.tokens.get(pid) || {}) };
          let target = base;
          for (let i = 1; i < parts.length; i++) {
            const k = parts[i];
            target[k] = (target[k] && typeof target[k] === 'object') ? { ...target[k] } : {};
            target = target[k];
          }
          for (const [k, v] of Object.entries(data)) {
            if (v === null) delete target[k];
            else target[k] = v;
          }
          await handleIncomingTokenData(pid, base, { isInitial: false });
        }
      } catch (e) {
        console.warn(`[${MODULE_ID}] Errore parsing SSE tokens patch:`, e);
      }
    });

    es.addEventListener('error', () => {
      try { es.close(); } catch {}
      state.tokensSource = null;
      state.tokensReconnectTimer = setTimeout(() => {
        const cfg = getDbConfig();
        if (cfg.dbUrl && cfg.room) connectTokensBridge(cfg.dbUrl, cfg.room);
      }, 5000);
    });
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore EventSource tokens:`, e);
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

    connectTokensBridge(dbUrl, room);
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

function renderPartyTab(body) {
  const { dbUrl, room } = getDbConfig();
  if (!dbUrl || !room) {
    body.innerHTML = `
      <div class="ww-empty">
        <b>Collega prima Firebase</b> nelle Impostazioni per attivare i Token Smart sincronizzati con i telefoni.
      </div>`;
    return;
  }

  body.innerHTML = `
    <div class="ww-btn-row" style="margin-top:0">
      <button class="ww-btn primary" style="flex:1" id="ww-p-push-all" title="Invia PF e stati di tutti i token Foundry ai telefoni">Invia da Foundry</button>
      <button class="ww-btn" style="flex:1" id="ww-p-pull-all" title="Applica PF e stati dai telefoni ai token Foundry">Applica da Schede</button>
    </div>
    <button class="ww-btn block" id="ww-p-rebuild" title="Elimina i vecchi attori/token del party e crea i 6 nuovi Token Smart puliti con ritratti e PF corretti">Rigenera Token Party (Pulizia + Crea 6 PG)</button>
    ${PARTY_ROSTER.map(p => {
      const actor = findActorForPlayer(p.id);
      const tok = findTokenForPlayer(p.id);
      const live = state.tokens.get(p.id) || buildTokenPayloadFromActor(p.id, actor);
      const hp = (actor && readActorHp(actor)) || live.hp || { cur: 0, max: 1, temp: 0 };
      const conds = actor ? readActorConditions(actor) : (live.conditions || []);
      const cesuraOn = !!(p.hasCesura && (actor?.getFlag?.(MODULE_ID, 'cesuraActive') ?? live.cesuraActive));
      const pct = Math.max(0, Math.min(100, Math.round((hp.cur / Math.max(1, hp.max)) * 100)));
      const availConds = WW_CONDITIONS.filter(c => !conds.includes(c));
      return `
        <div class="ww-token-card ${cesuraOn ? 'cesura-on' : ''}" data-pid="${p.id}" style="border-left-color:${cesuraOn ? '#7dd3fc' : p.color}">
          <div class="ww-token-top">
            <span class="ww-who">${esc(p.name)}</span>
            <span class="ww-link-pill ${actor ? 'linked' : 'unlinked'}">${tok ? 'Su mappa' : actor ? 'Attore OK' : 'Solo Cloud'}</span>
          </div>
          <div class="ww-hp-row">
            <span class="ww-hp-val">PF ${hp.cur}/${hp.max}${hp.temp ? `<small>+${hp.temp}t</small>` : ''}</span>
            <div class="ww-hp-btns">
              <button class="ww-btn danger" data-hp="-5">-5</button>
              <button class="ww-btn danger" data-hp="-1">-1</button>
              <button class="ww-btn" data-hp="1">+1</button>
              <button class="ww-btn" data-hp="5">+5</button>
              <button class="ww-btn" data-temp="1" title="Imposta PF temporanei">T</button>
            </div>
          </div>
          <div class="ww-hp-bar"><div style="width:${pct}%"></div></div>
          <div class="ww-cond-wrap">
            ${conds.map(c => `<button class="ww-cond-chip" data-rm-cond="${esc(c)}" title="Rimuovi condizione">${esc(c)} ✕</button>`).join('')}
            ${availConds.length ? `
              <select class="ww-cond-select" data-add-cond="1">
                <option value="">+ Stato...</option>
                ${availConds.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
              </select>` : ''}
          </div>
          <div class="ww-btn-row">
            ${tok ? `<button class="ww-btn" data-p-act="ping">Ping</button>` : ''}
            <button class="ww-btn" data-p-act="link" title="Collega il token attualmente selezionato sulla mappa a ${esc(p.short)}">Collega Token</button>
            ${p.hasCesura ? `<button class="ww-btn ${cesuraOn ? 'cesura-active' : ''}" data-p-act="cesura">Cesura: ${cesuraOn ? 'ATTIVA' : 'Off'}</button>` : ''}
          </div>
        </div>`;
    }).join('')}
    <div class="ww-meta" style="opacity:.8">
      Qualsiasi modifica a PF o stati fatta direttamente sulla barra del token Foundry si aggiorna in tempo reale sul telefono del giocatore (e viceversa).
    </div>
  `;

  body.querySelector('#ww-p-push-all').onclick = () => syncAllFromFoundry();
  body.querySelector('#ww-p-pull-all').onclick = () => applyAllFromFirebase();
  body.querySelector('#ww-p-rebuild').onclick = () => openRebuildPartyDialog();

  body.querySelectorAll('.ww-token-card').forEach(card => {
    const pid = card.dataset.pid;
    card.querySelectorAll('[data-hp]').forEach(btn => {
      btn.onclick = () => gmModifyPartyHp(pid, Number(btn.dataset.hp));
    });
    const tBtn = card.querySelector('[data-temp]');
    if (tBtn) {
      tBtn.onclick = () => openTempHpDialog(pid);
    }
    card.querySelectorAll('[data-rm-cond]').forEach(chip => {
      chip.onclick = () => gmTogglePartyCondition(pid, chip.dataset.rmCond, false);
    });
    const addSel = card.querySelector('[data-add-cond]');
    if (addSel) {
      addSel.onchange = () => {
        const val = addSel.value;
        if (!val) return;
        addSel.value = '';
        gmTogglePartyCondition(pid, val, true);
      };
    }
    card.querySelectorAll('[data-p-act]').forEach(btn => {
      btn.onclick = () => {
        const act = btn.dataset.pAct;
        if (act === 'ping') {
          const tok = findTokenForPlayer(pid);
          if (tok) pingToken(tok, { select: true });
        } else if (act === 'link') {
          linkSelectedTokenToPlayer(pid);
        } else if (act === 'cesura') {
          gmToggleCesura(pid);
        }
      };
    });
  });
}

function renderConsoleBody() {
  updateStatusUI();
  if (!consoleEl) return;

  consoleEl.querySelectorAll('.ww-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === state.tab);
  });

  const body = consoleEl.querySelector('.ww-body');
  if (!body) return;

  if (state.tab === 'party') {
    renderPartyTab(body);
    return;
  }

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
  const linkedCount = PARTY_ROSTER.filter(p => !!findActorForPlayer(p.id)).length;
  const syncOn = getSetting('smartTokensSync') !== false;
  body.innerHTML = `
    <div class="ww-diag-row">
      <span>Firebase Realtime</span>
      <b>${state.status === 'ok' ? '● Connesso' : esc(state.statusText)}</b>
    </div>
    <div class="ww-diag-row">
      <span>Token Smart Sync</span>
      <b style="color:${syncOn ? '#4ade80' : '#fbbf24'}">${syncOn ? `Attivo (${linkedCount}/6 PG)` : 'Disattivo'}</b>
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
      <b>${count} / 142</b>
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
      <button class="ww-tab" data-tab="party">Party</button>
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
// Hooks Foundry (Init, Ready, Smart Tokens Live Hooks)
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

  game.settings.register(MODULE_ID, 'smartTokensSync', {
    name: 'Token Smart (Sync PF, Stati & Cesura)',
    hint: 'Sincronizza automaticamente Punti Ferita, Condizioni e Cesura tra i token Foundry e le schede sui telefoni via Firebase.',
    scope: 'world',
    config: true,
    type: Boolean,
    default: true,
    onChange: () => { if (game.user?.isGM) renderConsoleBody(); },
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

// Hook Smart Tokens: aggiorna Firebase quando il GM modifica PF o Ispirazione su un token/attore Foundry
Hooks.on('updateActor', (actor, changes) => {
  if (!game.user?.isGM || getSetting('smartTokensSync') === false) return;
  const pid = getPlayerIdForActor(actor);
  if (!pid) return;

  const hpChanged = !!(changes?.system?.attributes?.hp);
  const inspChanged = changes?.system?.attributes && ('inspiration' in changes.system.attributes);
  if (!hpChanged && !inspChanged) return;

  // Controllo soglia Cesura di Robert Flint su singolo colpo
  if (pid === 'p2' && hpChanged && !state.applyingRemote.has('p2')) {
    const newCur = Number(actor.system?.attributes?.hp?.value);
    const prevCur = state.actorPrevHp.get(actor.id);
    if (typeof prevCur === 'number' && !Number.isNaN(newCur) && newCur < prevCur) {
      const dmg = prevCur - newCur;
      const lvl = Number(actor.system?.details?.level) || 3;
      const thr = cesuraThreshold(lvl);
      if (dmg >= thr) {
        const dc = Math.max(10, Math.floor(dmg / 2));
        ui.notifications?.warn(`Cesura di Robert! Subiti ${dmg} danni (soglia ${thr}+): TS su Costituzione CD ${dc}!`);
      }
    }
    if (!Number.isNaN(newCur)) state.actorPrevHp.set(actor.id, newCur);
  } else if (hpChanged) {
    const newCur = Number(actor.system?.attributes?.hp?.value);
    if (!Number.isNaN(newCur)) state.actorPrevHp.set(actor.id, newCur);
  }

  schedulePushFromActor(actor);
});

// Hook Smart Tokens: aggiorna Firebase quando il GM attiva/disattiva stati sul token HUD
const onEffectMutated = (effect) => {
  if (!game.user?.isGM || getSetting('smartTokensSync') === false) return;
  const parent = effect?.parent;
  if (!parent || parent.documentName !== 'Actor') return;
  schedulePushFromActor(parent);
};
Hooks.on('createActiveEffect', onEffectMutated);
Hooks.on('deleteActiveEffect', onEffectMutated);
Hooks.on('updateActiveEffect', onEffectMutated);

// Rinfresca stato collegamento token quando si cambia scena
Hooks.on('canvasReady', () => {
  if (!game.user?.isGM) return;
  for (const p of PARTY_ROSTER) {
    const a = findActorForPlayer(p.id);
    const hp = a && readActorHp(a);
    if (a && hp) state.actorPrevHp.set(a.id, hp.cur);
  }
  if (state.tab === 'party' || state.tab === 'diag') renderConsoleBody();
});

Hooks.once('ready', async () => {
  if (!game.user?.isGM) return;
  await loadFxMap();
  for (const p of PARTY_ROSTER) {
    const a = findActorForPlayer(p.id);
    const hp = a && readActorHp(a);
    if (a && hp) state.actorPrevHp.set(a.id, hp.cur);
  }
  mountConsole();
  connectBridge();
});
