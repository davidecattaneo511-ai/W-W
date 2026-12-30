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
    img: `modules/${MODULE_ID}/assets/tokens/vikram_framed.png`,
  },
  {
    id: 'p2', name: 'Robert Flint', short: 'Robert', house: 'Hufflepuff', color: '#eab308', hasCesura: true,
    level: 3, hpMax: 20, speedFt: 30,
    abilities: { str: 8, dex: 16, con: 14, int: 10, wis: 16, cha: 10 },
    img: `modules/${MODULE_ID}/assets/tokens/robert_framed.png`,
    ghostImg: `modules/${MODULE_ID}/assets/tokens/robert_ghost_framed.png`,
  },
  {
    id: 'p3', name: 'Ennón', short: 'Ennon', house: 'House-elf', color: '#a88963',
    level: 3, hpMax: 28, speedFt: 25,
    abilities: { str: 6, dex: 14, con: 10, int: 13, wis: 12, cha: 14 },
    img: `modules/${MODULE_ID}/assets/tokens/ennon_framed.png`,
  },
  {
    id: 'p4', name: 'Livia Albano', short: 'Livia', house: 'Ravenclaw', color: '#3b82f6',
    level: 3, hpMax: 21, speedFt: 30,
    abilities: { str: 8, dex: 12, con: 13, int: 16, wis: 14, cha: 12 },
    img: `modules/${MODULE_ID}/assets/tokens/livia_framed.png`,
  },
  {
    id: 'p5', name: 'Cyrus Gryllus Acheta', short: 'Cyrus', house: 'Slytherin', color: '#22c55e',
    level: 3, hpMax: 28, speedFt: 30,
    abilities: { str: 8, dex: 15, con: 14, int: 12, wis: 10, cha: 16 },
    img: `modules/${MODULE_ID}/assets/tokens/cyrus_framed.png`,
  },
  {
    id: 'p6', name: 'Alexander Stowok', short: 'Alexander', house: 'Slytherin', color: '#22c55e',
    level: 3, hpMax: 21, speedFt: 30,
    abilities: { str: 11, dex: 13, con: 12, int: 16, wis: 11, cha: 13 },
    img: `modules/${MODULE_ID}/assets/tokens/alexander_framed.png`,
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
  rollsSource: null,
  pingsSource: null,
  reconnectTimer: null,
  tokensReconnectTimer: null,
  rollsReconnectTimer: null,
  pingsReconnectTimer: null,
  initialLoaded: false,
  quickName: '',
  quickSchool: 'Charm',
  quickMode: 'auto',
  fogActive: false,
  fogLevel: 0,
  nessieFogActive: false,
  brazierFlamesOn: false,
  placedFxStack: [],
  absorbedLights: [],
  overlayDuration: 10,
  overlayTitle: '',
  overlayAudio: true,
  lastEditedLightId: null,
  soundExistsCache: new Map(),
  framedCache: new Map(),
  framingInProgress: new Set(),
  robertGhostFramed: null,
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

function isSoulToken(tok) {
  return !!tok?.document?.getFlag?.(MODULE_ID, 'isRobertSoul');
}

function findRobertSoulToken() {
  const tokens = canvas?.tokens?.placeables || [];
  return tokens.find(t => isSoulToken(t)) || null;
}

function findTokenForPlayer(pid) {
  const tokens = (canvas?.tokens?.placeables || []).filter(t => !isSoulToken(t));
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

function countIntactMenhirs(sc = canvas?.scene) {
  if (!sc) return 0;
  let up = 0;
  for (const mh of CRANNOG_MENHIRS) {
    if (Array.from(sc.walls || []).some(w => w.getFlag?.(MODULE_ID, 'menhirIndex') === mh.idx)) up++;
  }
  return up;
}

async function toggleMoonlight() {
  const sc = canvas?.scene;
  if (!sc) return;
  let moon = Array.from(sc.lights || []).find(l => l.getFlag?.(MODULE_ID, 'isMoonLight'));
  if (!moon) {
    const w = sc.width || canvas?.dimensions?.sceneWidth || 2000;
    const h = sc.height || canvas?.dimensions?.sceneHeight || 1125;
    const [created] = await sc.createEmbeddedDocuments('AmbientLight', [{
      x: Math.round(w * 0.88),
      y: Math.round(h * 0.08),
      hidden: false,
      walls: false,
      config: {
        dim: 130,
        bright: 55,
        color: '#bcd7ff',
        alpha: 0.34,
        angle: 360,
        attenuation: 0.65,
        luminosity: 0.45,
        animation: { type: 'pulse', speed: 2, intensity: 2 },
      },
      flags: { [MODULE_ID]: { isMoonLight: true } },
    }]);
    moon = created;
    ui.notifications?.info('Luce lunare lontana ACCESA (bagliore argenteo sulla scena).');
  } else {
    const nextHidden = !moon.hidden;
    await moon.update({ hidden: nextHidden });
    ui.notifications?.info(nextHidden ? 'Luce lunare SPENTA.' : 'Luce lunare lontana ACCESA.');
  }
  renderConsoleBody();
}

async function runWulverMenhirHeal() {
  const sc = canvas?.scene;
  if (!sc) return;
  const intact = countIntactMenhirs(sc);
  const healAmt = intact * 2;
  if (healAmt <= 0) {
    ui.notifications?.warn('Nessun Menhir intatto rimasto: il Wulver non può usare Linfa dei Menhir!');
    return;
  }
  const wulverTok = (canvas.tokens?.placeables || []).find(t => norm(`${t.name || ''} ${t.actor?.name || ''}`).includes('wulver'));
  if (wulverTok?.actor) {
    const hp = wulverTok.actor.system?.attributes?.hp || {};
    const cur = Number(hp.value) || 0;
    const max = Number(hp.max) || 82;
    const next = Math.min(max, cur + healAmt);
    await wulverTok.actor.update({ 'system.attributes.hp.value': next });
    if (hasSequencer()) {
      const f = pickFirstValidFile(['jb2a.cure_wounds.400px.blue', 'jb2a.detect_magic.circle.blue', 'jb2a.swirling_sparkles.01.blue']);
      if (f) {
        new globalThis.Sequence()
          .sound().file(`modules/${MODULE_ID}/sounds/default_healing.ogg`).volume(0.75)
          .effect().file(f).atLocation(wulverTok.center).scale(0.65).tint('#c084fc').origin(EFFECT_ORIGIN)
          .play();
      }
    }
    ui.notifications?.info(`Linfa dei Menhir (${intact}/8): Il Wulver recupera +${healAmt} PF (${cur} -> ${next}/${max}).`);
  } else {
    ui.notifications?.info(`Linfa dei Menhir (${intact}/8): +${healAmt} PF (token Wulver non trovato sulla scena).`);
  }
  await ChatMessage.create({
    speaker: { alias: 'Il Wulver' },
    content: `<div class="ww-chat-card"><div class="ww-cc-title">Linfa dei Menhir (+${healAmt} PF)</div><div class="ww-cc-meta">Il Wulver attinge all'energia lunare dei ${intact}/8 Menhir ancora intatti recuperando ${healAmt} Punti Ferita.</div></div>`,
  });
}

async function runWulverHinkypunkFlame() {
  const sc = canvas?.scene;
  if (!sc) return;
  const targets = getTargetTokens();
  const dest = targets[0]?.center || await pickCanvasPoint('Fiamma Hinkypunk (Wulver): clicca il BERSAGLIO (ESC annulla)');
  if (!dest) return;

  // Trova il braciere acceso piu vicino al bersaglio (o sulla scena)
  const litBraziers = Array.from(sc.lights || []).filter(l => !l.hidden && isBrazierLightDoc(l));
  if (!litBraziers.length) {
    ui.notifications?.warn('Nessun braciere acceso disponibile per la Fiamma degli Hinkypunk!');
    return;
  }
  litBraziers.sort((a, b) => Math.hypot(a.x - dest.x, a.y - dest.y) - Math.hypot(b.x - dest.x, b.y - dest.y));
  const brazier = litBraziers[0];

  // Spegne il braciere utilizzato (spegne anche la sua fiamma animata viola)
  await brazier.update({ hidden: true });

  if (hasSequencer()) {
    const bolt = pickFirstValidFile(['jb2a.fire_bolt.purple.30ft', 'jb2a.fire_bolt.orange.30ft', 'jb2a.eldritch_blast.purple']);
    const boom = pickFirstValidFile(['jb2a.explosion.01.orange', 'jb2a.impact.010.orange']);
    const seq = new globalThis.Sequence();
    seq.sound().file(`modules/${MODULE_ID}/sounds/incendio.ogg`).volume(0.75);
    if (bolt) {
      seq.effect()
        .file(bolt)
        .atLocation({ x: brazier.x, y: brazier.y })
        .stretchTo(dest)
        .tint('#c084fc')
        .origin(EFFECT_ORIGIN);
    }
    if (boom) {
      seq.effect()
        .file(boom)
        .atLocation(dest)
        .delay(220)
        .scale(0.55)
        .tint('#a855f7')
        .origin(EFFECT_ORIGIN);
    }
    seq.play();
  }

  await ChatMessage.create({
    speaker: { alias: 'Il Wulver' },
    content: '<div class="ww-chat-card"><div class="ww-cc-title">Fiamma degli Hinkypunk</div><div class="ww-cc-meta">Un braciere si spegne scagliando una fiammata viola: +6 a colpire o TS DES CD 14 · 9 (2d6 + 2) danni da fuoco/forza e spinto 1,5 m.</div></div>',
  });
  ui.notifications?.info('Fiamma degli Hinkypunk scagliata! Il braciere usato si è spento.');
}

async function summonOrangePatronusWolf() {
  const sc = canvas?.scene;
  if (!sc) return;
  const activeWolves = (canvas.tokens?.placeables || []).filter(t => norm(`${t.name || ''} ${t.actor?.name || ''}`).includes('lupo patronus'));
  if (activeWolves.length >= 2) {
    ui.notifications?.warn('Ci sono già 2 Lupi Patronus Arancioni attivi sulla mappa (limite massimo di Oppugno Patronum)!');
  }
  const pt = await pickCanvasPoint('Oppugno Patronum: clicca dove evocare il Lupo Patronus Arancione (ESC annulla)');
  if (!pt) return;

  const wolfImg = `modules/${MODULE_ID}/assets/tokens/lupo_patronus_framed.png`;
  let folder = Array.from(game.folders || []).find(f => f.type === 'Actor' && f.name === 'Bestiario W&W');
  if (!folder) {
    folder = await Folder.create({ name: 'Bestiario W&W', type: 'Actor', color: '#7f1d1d' });
  }
  let actor = Array.from(game.actors || []).find(a => a.type === 'npc' && norm(a.name).includes('lupo patronus'));
  const displayHover = globalThis.CONST?.TOKEN_DISPLAY_MODES?.HOVER ?? 30;
  if (!actor) {
    actor = await Actor.create({
      name: 'Lupo Patronus Arancione',
      type: 'npc',
      img: wolfImg,
      folder: folder?.id || null,
      system: {
        attributes: {
          hp: { value: 14, max: 14, temp: 0 },
          ac: { flat: 13, calc: 'flat' },
          movement: { walk: 40, units: 'ft' },
        },
        details: { cr: 1 },
      },
      prototypeToken: {
        name: 'Lupo Patronus',
        texture: { src: wolfImg },
        width: 1,
        height: 1,
        disposition: -1,
        displayName: displayHover,
        displayBars: displayHover,
        bar1: { attribute: 'attributes.hp' },
        actorLink: false,
      },
    });
  }
  const snapped = canvas.grid?.getSnappedPosition ? canvas.grid.getSnappedPosition(pt.x, pt.y) : { x: Math.round(pt.x), y: Math.round(pt.y) };
  const td = await actor.getTokenDocument({
    x: snapped.x,
    y: snapped.y,
    name: `Lupo Patronus #${activeWolves.length + 1}`,
    texture: { src: wolfImg },
    disposition: -1,
  });
  await sc.createEmbeddedDocuments('Token', [td.toObject()]);

  if (hasSequencer()) {
    const boom = pickFirstValidFile(['jb2a.explosion.01.orange', 'jb2a.impact.010.orange']);
    if (boom) {
      new globalThis.Sequence()
        .sound().file(`modules/${MODULE_ID}/sounds/default_curse.ogg`).volume(0.75)
        .effect().file(boom).atLocation(pt).scale(0.6).tint('#fb923c').origin(EFFECT_ORIGIN)
        .play();
    }
  }
  await ChatMessage.create({
    speaker: { alias: 'Garmun' },
    content: '<div class="ww-chat-card"><div class="ww-cc-title">Oppugno Patronum · Lupo Arancione</div><div class="ww-cc-meta">Evocato un Lupo Patronus di energia arancione (CA 13, 14 PF, 12 m · Morso +6, 1d8+3 forza + TS FOR CD 13 o Prono).</div></div>',
  });
  ui.notifications?.info('Lupo Patronus Arancione evocato sulla mappa!');
}

// =========================================================
// Feature 11: Acqua Viva (PIXI.DisplacementFilter nativo + maschera alpha)
// =========================================================
let activeWaterContainer = null;
let activeWaterTicker = null;

function removeCrannogWaterFx() {
  try {
    if (activeWaterTicker && canvas?.app?.ticker) {
      canvas.app.ticker.remove(activeWaterTicker);
    }
    if (activeWaterContainer) {
      if (activeWaterContainer.parent) activeWaterContainer.parent.removeChild(activeWaterContainer);
      activeWaterContainer.destroy({ children: true, texture: false, baseTexture: false });
    }
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore rimozione Acqua Viva:`, e);
  }
  activeWaterContainer = null;
  activeWaterTicker = null;
}

function getCrannogWaterMaskPath(sc = canvas?.scene) {
  const ck = sc?.getFlag?.(MODULE_ID, 'crannogKey');
  if (ck === 'crannog_1') return `${CRANNOG_MAPS_DIR}/water_mask_1.png`;
  if (ck === 'crannog_2') return `${CRANNOG_MAPS_DIR}/water_mask_2.png`;
  if (ck === 'crannog_3') return `${CRANNOG_MAPS_DIR}/water_mask_3.png`;
  return null;
}

async function applyCrannogWaterFxForScene(sc = canvas?.scene) {
  removeCrannogWaterFx();
  if (!sc || !canvas?.ready) return;
  const enabled = !!sc.getFlag?.(MODULE_ID, 'waterFxOn');
  if (!enabled) return;
  const maskPath = getCrannogWaterMaskPath(sc);
  const bgSrc = sc.background?.src;
  if (!maskPath || !bgSrc || !globalThis.PIXI?.DisplacementFilter) return;

  try {
    const PIXI = globalThis.PIXI;
    const scRect = canvas.dimensions?.sceneRect || { x: 0, y: 0, width: sc.width || 2000, height: sc.height || 1125 };
    const dispPath = `${CRANNOG_MAPS_DIR}/water_disp.png`;

    const [bgTex, maskTex, dispTex] = await Promise.all([
      loadTexture(bgSrc),
      loadTexture(maskPath),
      loadTexture(dispPath),
    ]);
    if (!bgTex || !maskTex || !dispTex) return;
    if (canvas?.scene?.id !== sc.id || !sc.getFlag?.(MODULE_ID, 'waterFxOn')) return;

    dispTex.baseTexture.wrapMode = PIXI.WRAP_MODES.REPEAT;

    const container = new PIXI.Container();
    container.name = 'ww-crannog-water-fx';
    container.eventMode = 'none';
    container.interactiveChildren = false;
    // Sopra il background (sortLayer 0) e SOTTO tutti i Tile (500) e Token (700)
    const tilesLayer = globalThis.PrimaryCanvasGroup?.SORT_LAYERS?.TILES ?? 500;
    container.sortLayer = tilesLayer - 10;
    container.elevation = 0;
    container.zIndex = 0;

    const waterSprite = new PIXI.Sprite(bgTex);
    waterSprite.x = scRect.x;
    waterSprite.y = scRect.y;
    waterSprite.width = scRect.width;
    waterSprite.height = scRect.height;

    const maskSprite = new PIXI.Sprite(maskTex);
    maskSprite.x = scRect.x;
    maskSprite.y = scRect.y;
    maskSprite.width = scRect.width;
    maskSprite.height = scRect.height;

    const dispSprite = new PIXI.Sprite(dispTex);
    dispSprite.x = scRect.x;
    dispSprite.y = scRect.y;
    dispSprite.scale.set(2.0, 2.0);
    dispSprite.renderable = false;

    const dispFilter = new PIXI.DisplacementFilter(dispSprite, 16);
    waterSprite.filters = [dispFilter];
    waterSprite.mask = maskSprite;

    container.addChild(waterSprite, maskSprite, dispSprite);

    // Scena 1 (Molo): anima le 2 barche ormeggiate facendole ondeggiare dolcemente sulle onde (lasciando intatte le corde)
    const animatedBoats = [];
    if (sc.getFlag?.(MODULE_ID, 'crannogKey') === 'crannog_1') {
      const boatSpecs = [
        { id: 'boat_1', x: 425, y: 638, w: 302, h: 113, ampY: 2.2, ampX: 1.0, ampRot: 0.014, spd: 1.4, phase: 0.0 },
        { id: 'boat_2', x: 568, y: 924, w: 406, h: 90, ampY: 2.4, ampX: 0.9, ampRot: 0.013, spd: 1.65, phase: 2.2 },
      ];
      const sxScale = scRect.width / 2000;
      const syScale = scRect.height / 1125;
      for (const bs of boatSpecs) {
        try {
          const [patchTex, hullTex] = await Promise.all([
            loadTexture(`${CRANNOG_MAPS_DIR}/${bs.id}_water.png`),
            loadTexture(`${CRANNOG_MAPS_DIR}/${bs.id}.png`),
          ]);
          if (patchTex && hullTex) {
            const bx = scRect.x + bs.x * sxScale;
            const by = scRect.y + bs.y * syScale;
            const bw = bs.w * sxScale;
            const bh = bs.h * syScale;

            const patchSp = new PIXI.Sprite(patchTex);
            patchSp.x = bx;
            patchSp.y = by;
            patchSp.width = bw;
            patchSp.height = bh;

            const hullSp = new PIXI.Sprite(hullTex);
            hullSp.anchor.set(0.5, 0.5);
            hullSp.x = bx + bw / 2;
            hullSp.y = by + bh / 2;
            hullSp.width = bw;
            hullSp.height = bh;

            container.addChild(patchSp, hullSp);
            animatedBoats.push({
              sp: hullSp,
              baseX: hullSp.x,
              baseY: hullSp.y,
              ampX: bs.ampX * sxScale,
              ampY: bs.ampY * syScale,
              ampRot: bs.ampRot,
              spd: bs.spd,
              phase: bs.phase,
            });
          }
        } catch {}
      }
    }

    canvas.primary.addChild(container);
    canvas.primary.sortChildren?.();
    activeWaterContainer = container;

    let elapsed = 0;
    const tick = (delta) => {
      if (!dispSprite || dispSprite.destroyed) return;
      dispSprite.x += 0.75 * delta;
      dispSprite.y += 0.35 * delta;
      if (animatedBoats.length) {
        elapsed += delta / 60;
        for (const b of animatedBoats) {
          if (!b.sp || b.sp.destroyed) continue;
          b.sp.y = b.baseY + Math.sin(elapsed * b.spd + b.phase) * b.ampY;
          b.sp.x = b.baseX + Math.cos(elapsed * (b.spd * 0.68) + b.phase + 0.7) * b.ampX;
          b.sp.rotation = Math.sin(elapsed * (b.spd * 0.82) + b.phase + 1.1) * b.ampRot;
        }
      }
    };
    activeWaterTicker = tick;
    canvas.app?.ticker?.add(tick);
    console.log(`[${MODULE_ID}] Acqua Viva attiva su ${sc.name}`, { scRect, tilesLayer });
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore attivazione Acqua Viva:`, e);
  }
}

async function toggleCrannogWaterFx() {
  const sc = canvas?.scene;
  if (!sc) return;
  const maskPath = getCrannogWaterMaskPath(sc);
  if (!maskPath) {
    ui.notifications?.warn('Apri una delle 3 scene del Crannog per attivare Acqua Viva.');
    return;
  }
  const next = !sc.getFlag?.(MODULE_ID, 'waterFxOn');
  await sc.setFlag(MODULE_ID, 'waterFxOn', next);
  applyCrannogWaterFxForScene(sc);
  ui.notifications?.info(next ? 'Acqua Viva ATTIVA (onde WebGL solo sull\'acqua, sincronizzata su TV)!' : 'Acqua Viva disattivata.');
  renderConsoleBody();
}

// =========================================================
// Feature 12: Galletto Segnavento (Traballio vento + Vortice Ventus)
// =========================================================
let activeVaneTicker = null;
const vaneRuntime = {
  idleAngle: 0.3,
  targetIdleAngle: 0.3,
  nextShiftAt: 0,
  elapsed: 0,
  lastSpinAt: 0,
  spinStartPerf: 0,
  spinStartAngle: 0,
  spinAngles: [],
};

function stopWeathervaneTicker() {
  if (activeVaneTicker && canvas?.app?.ticker) {
    try { canvas.app.ticker.remove(activeVaneTicker); } catch {}
  }
  activeVaneTicker = null;
}

function normAngleDiff(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function startWeathervaneTicker(sc = canvas?.scene) {
  stopWeathervaneTicker();
  if (!sc || !canvas?.ready) return;
  const hasVane = Array.from(sc.tiles || []).some(t => t.getFlag?.(MODULE_ID, 'isWeathervane'));
  if (!hasVane) return;

  vaneRuntime.nextShiftAt = performance.now() + 5500;
  const tick = (delta) => {
    const dt = delta / 60;
    vaneRuntime.elapsed += dt;
    const now = performance.now();
    const tiles = (canvas?.tiles?.placeables || []).filter(t => t.document?.getFlag?.(MODULE_ID, 'isWeathervane'));
    if (!tiles.length) return;

    let angle = vaneRuntime.idleAngle;
    const spinAngles = vaneRuntime.spinAngles;
    if (spinAngles.length > 0) {
      const se = (now - vaneRuntime.spinStartPerf) / 1000;
      const spinDur = 1.75;
      const holdPerTarget = 2.6;
      const totalDur = spinDur + spinAngles.length * holdPerTarget;
      if (se < spinDur) {
        // Vortice rapido (3.5 giri) con decelerazione morbida verso il 1o braciere
        const p = se / spinDur;
        const ease = 1 - Math.pow(1 - p, 3);
        const firstTarget = spinAngles[0];
        const totalSpin = Math.PI * 2 * 3 + normAngleDiff(vaneRuntime.spinStartAngle, firstTarget);
        angle = vaneRuntime.spinStartAngle + totalSpin * ease;
      } else if (se < totalDur) {
        const sub = se - spinDur;
        const idx = Math.min(spinAngles.length - 1, Math.floor(sub / holdPerTarget));
        const localT = sub - idx * holdPerTarget;
        const targetA = spinAngles[idx];
        if (idx === 0) {
          // Piccolo assestamento metallico sul 1o bersaglio
          const settle = Math.exp(-localT * 5.0) * Math.sin(localT * 18) * 0.08;
          angle = targetA + settle;
        } else {
          const prevA = spinAngles[idx - 1];
          const moveDur = 0.45;
          if (localT < moveDur) {
            const p = localT / moveDur;
            const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            angle = prevA + normAngleDiff(prevA, targetA) * ease;
          } else {
            const settle = Math.exp(-(localT - moveDur) * 5.0) * Math.sin((localT - moveDur) * 18) * 0.07;
            angle = targetA + settle;
          }
        }
      } else {
        // Fine sequenza: torna al traballio del vento
        vaneRuntime.idleAngle = spinAngles[spinAngles.length - 1];
        vaneRuntime.targetIdleAngle = vaneRuntime.idleAngle;
        vaneRuntime.spinAngles = [];
        vaneRuntime.nextShiftAt = now + 5000;
        angle = vaneRuntime.idleAngle;
      }
    } else {
      // Traballio continuo al vento + cambio direzione periodico
      if (now >= vaneRuntime.nextShiftAt) {
        vaneRuntime.targetIdleAngle = (Math.random() * Math.PI * 2) - Math.PI;
        vaneRuntime.nextShiftAt = now + 6500 + Math.random() * 5500;
      }
      vaneRuntime.idleAngle += normAngleDiff(vaneRuntime.idleAngle, vaneRuntime.targetIdleAngle) * Math.min(1, dt * 1.4);
      const gust = Math.sin(vaneRuntime.elapsed * 2.3) * 0.065 + Math.sin(vaneRuntime.elapsed * 5.1) * 0.028;
      angle = vaneRuntime.idleAngle + gust;
    }

    for (const tile of tiles) {
      if (tile.mesh) tile.mesh.rotation = angle;
    }
  };

  activeVaneTicker = tick;
  canvas.app?.ticker?.add(tick);
}

function consumeWeathervaneSpinFlag(sc = canvas?.scene) {
  const data = sc?.getFlag?.(MODULE_ID, 'vaneSpin');
  if (!data || !data.at || data.at === vaneRuntime.lastSpinAt) return;
  if (Date.now() - data.at > 15000) {
    vaneRuntime.lastSpinAt = data.at;
    return;
  }
  vaneRuntime.lastSpinAt = data.at;
  if (!Array.isArray(data.angles) || !data.angles.length) return;
  vaneRuntime.spinStartPerf = performance.now();
  vaneRuntime.spinStartAngle = vaneRuntime.idleAngle;
  vaneRuntime.spinAngles = data.angles;
  if (!activeVaneTicker) startWeathervaneTicker(sc);
}

async function placeWeathervaneOnMolo() {
  const sc = canvas?.scene;
  if (!sc) return;
  const pt = await pickCanvasPoint('Piazza Galletto Segnavento: clicca su uno dei 4 piloni della torretta (ESC annulla)');
  if (!pt) return;
  const size = 68;
  await sc.createEmbeddedDocuments('Tile', [{
    x: Math.round(pt.x - size / 2),
    y: Math.round(pt.y - size / 2),
    width: size,
    height: size,
    overhead: true,
    z: 120,
    texture: { src: `${CRANNOG_PROPS_DIR}/galletto_segnavento.png` },
    flags: { [MODULE_ID]: { isWeathervane: true } },
  }]);
  setTimeout(() => startWeathervaneTicker(sc), 200);
  ui.notifications?.info('Galletto Segnavento piazzato! Traballa al vento; con Ventus (o Vortice Galletto) indica i bracieri giusti.');
  renderConsoleBody();
}

async function triggerWeathervaneSpin(sc = canvas?.scene) {
  if (!sc || sc.getFlag?.(MODULE_ID, 'crannogKey') !== 'crannog_1') return;
  const vaneDoc = Array.from(sc.tiles || []).find(t => t.getFlag?.(MODULE_ID, 'isWeathervane'));
  if (!vaneDoc) {
    ui.notifications?.warn('Piazza prima il Galletto Segnavento sulla mappa (pulsante "Piazza Galletto").');
    return;
  }
  const raw = String(getSetting('moloPuzzleSolution') || '').trim();
  if (!raw) {
    ui.notifications?.warn('Salva prima una combinazione segreta dei bracieri ("Salva Sol.")!');
    return;
  }
  let solution;
  try { solution = JSON.parse(raw); } catch { return; }

  const vx = vaneDoc.x + vaneDoc.width / 2;
  const vy = vaneDoc.y + vaneDoc.height / 2;
  const moloLights = Array.from(sc.lights || []).filter(l => l.getFlag?.(MODULE_ID, 'wwLightGroup') === 'crannog_molo');
  const angles = [];
  for (const b of CRANNOG_MOLO_BRAZIERS) {
    if (!solution[b.key]) continue;
    const l = moloLights.find(x => x.getFlag?.(MODULE_ID, 'brazierKey') === b.key || Math.hypot(x.x - b.x, x.y - b.y) < 80);
    const bx = l ? l.x : b.x;
    const by = l ? l.y : b.y;
    angles.push(Math.atan2(by - vy, bx - vx));
  }
  if (!angles.length) {
    ui.notifications?.warn('La combinazione salvata non ha bracieri accesi da indicare!');
    return;
  }
  // Ordina gli angoli in senso orario per una scansione naturale
  angles.sort((a, b) => a - b);

  if (hasSequencer()) {
    const glint = pickFirstValidFile(['jb2a.swirling_sparkles.01.blue', 'jb2a.glint.yellow.many']);
    const seq = new globalThis.Sequence();
    seq.sound().file(`modules/${MODULE_ID}/sounds/default_charm.ogg`).volume(0.6);
    if (glint) {
      seq.effect().file(glint).atLocation({ x: vx, y: vy }).scale(0.35).opacity(0.6).tint('#fde047').duration(1600).origin(EFFECT_ORIGIN);
    }
    seq.play();
  }

  await sc.setFlag(MODULE_ID, 'vaneSpin', { at: Date.now(), angles });
  consumeWeathervaneSpinFlag(sc);
  ui.notifications?.info(`Il Galletto Segnavento vortica e punta i ${angles.length} bracieri della combinazione corretta!`);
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
  const bodyTok = findTokenForPlayer('p2');
  const existingSoul = findRobertSoulToken();

  if (hasSequencer()) {
    try {
      await globalThis.Sequencer.EffectManager.endEffects({ name: 'ww_cesura_robert' });
    } catch {}
  }

  if (active) {
    // 1. Corpo fisico: resta sul posto, bloccato (immobile), sotto all'Anima (sort: 0)
    if (bodyTok?.document) {
      try {
        const bodyFramed = robert?.img ? await frameImageToCircularToken(robert.img, { style: 'gold', slug: 'p2_robert' }) : null;
        await bodyTok.document.update({
          locked: true,
          alpha: 0.72,
          sort: 0,
          'texture.src': bodyFramed || robert?.img || bodyTok.document.texture?.src,
        });
      } catch (e) {
        console.warn(`[${MODULE_ID}] Errore blocco corpo Cesura:`, e);
      }
    }

    // 2. Effetto separazione sul corpo
    if (hasSequencer() && bodyTok) {
      const splitFile = pickFirstValidFile(['jb2a.misty_step.01.blue', 'jb2a.particles.outward.greenyellow.01']);
      if (splitFile) {
        new globalThis.Sequence()
          .effect()
          .file(splitFile)
          .atLocation(bodyTok)
          .scaleToObject(1.9)
          .tint('#7dd3fc')
          .origin(EFFECT_ORIGIN)
          .play();
      }
    }

    // 3. Crea il secondo token mobile "Anima di Robert" esattamente sopra il corpo (se non esiste già)
    let soulTok = existingSoul;
    if (!soulTok && bodyTok && canvas?.scene) {
      try {
        const displayAlways = globalThis.CONST?.TOKEN_DISPLAY_MODES?.ALWAYS ?? 50;
        const displayNone = globalThis.CONST?.TOKEN_DISPLAY_MODES?.NONE ?? 0;
        let ghostSrc = state.robertGhostFramed || robert?.ghostImg || robert?.img;
        if (!state.robertGhostFramed && robert?.ghostImg) {
          const gf = await frameImageToCircularToken(robert.ghostImg, { style: 'ghost', slug: 'p2_robert_ghost' });
          if (gf) {
            state.robertGhostFramed = gf;
            ghostSrc = gf;
          }
        }
        const soulData = {
          name: 'Anima di Robert',
          actorId: bodyTok.actor?.id || null,
          actorLink: false,
          x: bodyTok.document.x,
          y: bodyTok.document.y,
          elevation: bodyTok.document.elevation ?? 0,
          width: bodyTok.document.width || 1,
          height: bodyTok.document.height || 1,
          disposition: 1,
          displayName: displayAlways,
          displayBars: displayNone,
          locked: false,
          sort: 100,
          alpha: 0.92,
          sight: { enabled: true },
          texture: { src: ghostSrc },
          flags: {
            [MODULE_ID]: { isRobertSoul: true },
          },
        };
        const created = await canvas.scene.createEmbeddedDocuments('Token', [soulData]);
        soulTok = created?.[0]?.object || findRobertSoulToken();
      } catch (e) {
        console.warn(`[${MODULE_ID}] Errore creazione token Anima di Robert:`, e);
      }
    }

    // Seleziona subito l'Anima e portala in cima al corpo così è pronta da trascinare
    if (soulTok) {
      try {
        if (soulTok.document && soulTok.document.sort < 100) {
          await soulTok.document.update({ sort: 100 });
        }
        if (soulTok.mesh) soulTok.mesh.zIndex = 9999;
        soulTok.control({ releaseOthers: true });
      } catch {}
    }

    // 4. Aura spettrale persistente sul token dell'Anima
    if (hasSequencer() && soulTok) {
      const auraFile = pickFirstValidFile(['jb2a.token_border.circle.spinning.blue.001', 'jb2a.markers.light.loop.blue']);
      if (auraFile) {
        new globalThis.Sequence()
          .effect()
          .file(auraFile)
          .attachTo(soulTok)
          .scaleToObject(1.55)
          .tint('#7dd3fc')
          .opacity(0.85)
          .persist(true)
          .name('ww_cesura_robert')
          .origin(EFFECT_ORIGIN)
          .play();
      }
    }
  } else {
    // RICONGIUNGIMENTO: l'anima vola nella posizione del corpo con animazione e scompare
    if (existingSoul && bodyTok) {
      if (hasSequencer()) {
        try {
          const seq = new globalThis.Sequence();
          const strandFile = pickFirstValidFile(['jb2a.energy_strands.range.standard.purple.01', 'jb2a.guiding_bolt.01.blueyellow']);
          const inFile = pickFirstValidFile(['jb2a.particles.inward.greenyellow.01', 'jb2a.healing_generic.400px.yellow']);
          const burstFile = pickFirstValidFile(['jb2a.healing_generic.400px.yellow', 'jb2a.cure_wounds.400px.blue']);
          if (strandFile) {
            seq.effect().file(strandFile).atLocation(existingSoul).stretchTo(bodyTok).tint('#7dd3fc').origin(EFFECT_ORIGIN);
          }
          if (inFile) {
            seq.effect().file(inFile).atLocation(bodyTok).scaleToObject(1.8).tint('#7dd3fc').delay(150).origin(EFFECT_ORIGIN);
          }
          if (burstFile) {
            seq.effect().file(burstFile).atLocation(bodyTok).scaleToObject(2.0).tint('#ffd97d').delay(320).origin(EFFECT_ORIGIN);
          }
          seq.play();
        } catch (e) {
          console.warn(`[${MODULE_ID}] Errore FX ricongiungimento Cesura:`, e);
        }
      }
      // Scivola il token dell'anima nella posizione esatta del corpo e poi lo elimina
      try {
        await existingSoul.document.update({ x: bodyTok.document.x, y: bodyTok.document.y, alpha: 0.25 });
      } catch {}
      setTimeout(async () => {
        try {
          if (canvas?.scene?.tokens?.get(existingSoul.id)) {
            await canvas.scene.deleteEmbeddedDocuments('Token', [existingSoul.id]);
          }
        } catch {}
      }, 520);
    } else if (existingSoul && canvas?.scene) {
      try {
        await canvas.scene.deleteEmbeddedDocuments('Token', [existingSoul.id]);
      } catch {}
    }

    // Sblocca il corpo fisico e ripristina opacità e ritratto normale
    if (bodyTok?.document) {
      try {
        await bodyTok.document.update({
          locked: false,
          alpha: 1,
          'texture.src': robert?.img || bodyTok.document.texture?.src,
        });
      } catch (e) {
        console.warn(`[${MODULE_ID}] Errore sblocco corpo Cesura:`, e);
      }
    }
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

async function gmSetCesura(pid, nextActive) {
  if (pid !== 'p2') return;
  const actor = findActorForPlayer(pid);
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

async function gmToggleCesura(pid) {
  if (pid !== 'p2') return;
  const actor = findActorForPlayer(pid);
  const current = state.tokens.get(pid) || buildTokenPayloadFromActor(pid, actor);
  await gmSetCesura(pid, !current.cesuraActive);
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
            if (td.getFlag?.(MODULE_ID, 'isRobertSoul')) return true;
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

    // 5. Incornicia automaticamente tutti i 6 PG con la cornice tonda dorata
    await framePartyTokens({ force: true, silent: true });

    // 6. Reimposta PF e stati puliti su Firebase (aggiorna subito i telefoni, inclusa Livia 21/21!)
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
// Feature 1: Lumos/Nox (Luce Dinamica) & Deluminatore
// =========================================================
function isTokenLumosOn(tok) {
  if (!tok?.document) return false;
  if (tok.document.getFlag?.(MODULE_ID, 'lumosOn')) return true;
  return Number(tok.document.light?.bright) > 0;
}

async function toggleLumosOnToken(tok, forceState = null) {
  if (!tok?.document) {
    ui.notifications?.warn('Nessun token trovato sulla scena per Lumos/Nox.');
    return false;
  }
  const currentlyOn = isTokenLumosOn(tok);
  const turnOn = typeof forceState === 'boolean' ? forceState : !currentlyOn;
  const units = String(canvas?.scene?.grid?.units || 'ft');
  const isMeters = /\bm\b|metr/i.test(units);
  const bright = isMeters ? 4.5 : 15;
  const dim = isMeters ? 9 : 30;

  try {
    if (turnOn) {
      await tok.document.update({
        light: {
          bright,
          dim,
          angle: 360,
          color: '#eef6ff',
          alpha: 0.35,
          luminosity: 0.55,
          animation: { type: 'pulse', speed: 3, intensity: 2 },
        },
      });
      await tok.document.setFlag(MODULE_ID, 'lumosOn', true);
      if (hasSequencer()) {
        await globalThis.Sequencer.EffectManager.endEffects({ name: `ww_lumos_${tok.id}` });
        const orbFile = pickFirstValidFile(['jb2a.markers.light_orb.loop.blue', 'jb2a.markers.light.loop.blue']);
        if (orbFile) {
          new globalThis.Sequence()
            .effect()
            .file(orbFile)
            .attachTo(tok)
            .scaleToObject(1.45)
            .tint('#eef6ff')
            .opacity(0.65)
            .persist(true)
            .fadeIn(250)
            .fadeOut(350)
            .name(`ww_lumos_${tok.id}`)
            .origin(EFFECT_ORIGIN)
            .play();
        }
      }
      ui.notifications?.info(`Lumos acceso su ${tok.name} (4,5 m intensa / 9 m fioca).`);
    } else {
      await tok.document.update({
        light: {
          bright: 0,
          dim: 0,
          animation: { type: '', speed: 5, intensity: 5 },
        },
      });
      await tok.document.setFlag(MODULE_ID, 'lumosOn', false);
      if (hasSequencer()) {
        await globalThis.Sequencer.EffectManager.endEffects({ name: `ww_lumos_${tok.id}` });
        await globalThis.Sequencer.EffectManager.endEffects({ name: 'ww_lumos/nox' });
      }
      ui.notifications?.info(`Nox: luce spenta su ${tok.name}.`);
    }
    if (state.tab === 'party') renderConsoleBody();
    return turnOn;
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore Lumos/Nox:`, e);
    return false;
  }
}

async function extinguishAllLumos() {
  const tokens = canvas?.tokens?.placeables || [];
  let count = 0;
  for (const t of tokens) {
    if (isTokenLumosOn(t)) {
      await toggleLumosOnToken(t, false);
      count++;
    }
  }
  ui.notifications?.info(count ? `Nox: spente ${count} bacchette luminose.` : 'Nessuna luce Lumos attiva sulla scena.');
}

async function runDeluminatorAction(action) {
  // Usa SEMPRE il token di chi ha attivato il Deluminatore (es. Robert), MAI il token selezionato per caso su Foundry!
  const caster = (action.playerId && findTokenForPlayer(action.playerId))
    || (action.character && findTokenByCharacter(action.character))
    || findTokenForPlayer('p2')
    || getCasterToken(action.character);
  const isRelease = action.mode === 'release' || /rilasc/i.test(`${action.name} ${action.sub || ''} ${action.note || ''}`);
  const isAbsorbAll = action.mode === 'absorb_all' || /tutt/i.test(`${action.name} ${action.sub || ''}`);

  const lights = canvas?.lighting?.placeables || [];
  const gridPx = canvas?.grid?.size || 75;
  const maxOutdoorPx = 12 * gridPx; // ~18 metri all'aperto

  const isBlockedByWall = (fromPt, toPt) => {
    try {
      const backend = globalThis.CONFIG?.Canvas?.polygonBackends?.light;
      if (backend?.testCollision) {
        return !!backend.testCollision(fromPt, toPt, { type: 'light', mode: 'any' });
      }
    } catch {}
    return false;
  };

  // MODALITÀ "ASSORBI TUTTE LE LUCI" (solo stanza al chiuso / entro 18 m in vista all'aperto) + Luci Smart reali OFF
  if (isAbsorbAll && !isRelease) {
    const lit = lights.filter(l => {
      if (l.document.hidden) return false;
      if (!caster) return true;
      const dist = Math.hypot(l.x - caster.center.x, l.y - caster.center.y);
      if (dist > maxOutdoorPx) return false;
      return !isBlockedByWall(caster.center, { x: l.x, y: l.y });
    });

    if (hasSequencer() && caster) {
      const seq = new globalThis.Sequence();
      const streamFile = pickFirstValidFile(['jb2a.energy_strands.range.standard.purple.01', 'jb2a.guiding_bolt.01.blueyellow']);
      const orbFile = pickFirstValidFile(['jb2a.markers.light_orb.complete.blue', 'jb2a.glint.yellow.many']);
      lit.forEach((l, idx) => {
        if (streamFile) {
          seq.effect().file(streamFile).atLocation({ x: l.x, y: l.y }).stretchTo(caster).tint('#ffd97d').delay(idx * 70).origin(EFFECT_ORIGIN);
        }
      });
      if (orbFile) {
        seq.effect().file(orbFile).atLocation(caster).scaleToObject(1.7).tint('#ffd97d').delay(lit.length * 60 + 240).origin(EFFECT_ORIGIN);
      }
      seq.play();
      await new Promise(r => setTimeout(r, Math.min(1300, lit.length * 60 + 700)));
    }

    if (lit.length && canvas?.scene) {
      await canvas.scene.updateEmbeddedDocuments('AmbientLight', lit.map(l => ({ _id: l.id, hidden: true })));
      lit.forEach(l => {
        if (!state.absorbedLights.includes(l.id)) state.absorbedLights.push(l.id);
      });
      ui.notifications?.info(`Deluminatore: assorbite tutte le ${lit.length} luci della zona/stanza!`);
    } else if (canvas?.scene) {
      await canvas.scene.update({ darkness: 0.9 }, { animateDarkness: 900 });
      ui.notifications?.info('Deluminatore: la zona piomba nel buio.');
    }
    triggerSmartRoomLights(false);
    return true;
  }

  // RILASCIO MULTIPLO (se erano state assorbite più luci insieme) + Luci Smart reali ON
  if (isRelease && state.absorbedLights.length > 1 && canvas?.scene) {
    const toRestore = [];
    while (state.absorbedLights.length) {
      const id = state.absorbedLights.pop();
      const found = lights.find(l => l.id === id && l.document.hidden);
      if (found) toRestore.push(found);
    }
    if (toRestore.length) {
      if (hasSequencer() && caster) {
        const seq = new globalThis.Sequence();
        const streamFile = pickFirstValidFile(['jb2a.energy_strands.range.standard.purple.01', 'jb2a.guiding_bolt.01.blueyellow']);
        const orbFile = pickFirstValidFile(['jb2a.markers.light_orb.complete.blue', 'jb2a.glint.yellow.many']);
        if (orbFile) seq.effect().file(orbFile).atLocation(caster).scaleToObject(1.5).tint('#ffd97d').origin(EFFECT_ORIGIN);
        toRestore.forEach((l, idx) => {
          if (streamFile) {
            seq.effect().file(streamFile).atLocation(caster).stretchTo({ x: l.x, y: l.y }).tint('#ffd97d').delay(100 + idx * 60).origin(EFFECT_ORIGIN);
          }
        });
        seq.play();
        await new Promise(r => setTimeout(r, Math.min(1250, toRestore.length * 60 + 680)));
      }
      await canvas.scene.updateEmbeddedDocuments('AmbientLight', toRestore.map(l => ({ _id: l.id, hidden: false })));
      ui.notifications?.info(`Deluminatore: rilasciate ${toRestore.length} luci!`);
      triggerSmartRoomLights(true);
      return true;
    }
  }

  // Trova la singola luce ambientale da spegnere (Assorbi) o da riaccendere (Rilascia)
  let targetLight = null;
  if (lights.length) {
    if (!isRelease) {
      // ASSORBI: scegli la luce attualmente ACCESA (!hidden) più vicina a Robert (in linea di vista)
      const lit = lights.filter(l => !l.document.hidden && (!caster || !isBlockedByWall(caster.center, { x: l.x, y: l.y })));
      if (lit.length) {
        lit.sort((a, b) => {
          if (!caster) return 0;
          return Math.hypot(a.x - caster.center.x, a.y - caster.center.y) - Math.hypot(b.x - caster.center.x, b.y - caster.center.y);
        });
        targetLight = lit[0];
      }
    } else {
      while (state.absorbedLights.length && !targetLight) {
        const lastId = state.absorbedLights.pop();
        const found = lights.find(l => l.id === lastId && l.document.hidden);
        if (found) targetLight = found;
      }
      if (!targetLight) {
        const hiddenLights = lights.filter(l => l.document.hidden);
        if (hiddenLights.length) {
          hiddenLights.sort((a, b) => {
            if (!caster) return 0;
            return Math.hypot(a.x - caster.center.x, a.y - caster.center.y) - Math.hypot(b.x - caster.center.x, b.y - caster.center.y);
          });
          targetLight = hiddenLights[0];
        }
      }
    }
  }

  const lightPos = targetLight
    ? { x: targetLight.x, y: targetLight.y }
    : (caster ? { x: caster.center.x, y: caster.center.y - (canvas.grid?.size || 100) * 1.5 } : null);

  // Animazione cinematica della luce che vola tra lampada e Deluminatore
  if (hasSequencer() && caster) {
    const seq = new globalThis.Sequence();
    const streamFile = pickFirstValidFile(['jb2a.energy_strands.range.standard.purple.01', 'jb2a.guiding_bolt.01.blueyellow']);
    const orbFile = pickFirstValidFile(['jb2a.markers.light_orb.complete.blue', 'jb2a.glint.yellow.many']);
    const inFile = pickFirstValidFile(['jb2a.particles.inward.greenyellow.01', 'jb2a.glint.yellow.many']);
    const outFile = pickFirstValidFile(['jb2a.particles.outward.greenyellow.01', 'jb2a.glint.yellow.many']);

    if (!isRelease) {
      if (lightPos && inFile) {
        seq.effect().file(inFile).atLocation(lightPos).scale(0.85).tint('#ffd97d').origin(EFFECT_ORIGIN);
      }
      if (lightPos && streamFile) {
        seq.effect().file(streamFile).atLocation(lightPos).stretchTo(caster).tint('#ffd97d').delay(120).origin(EFFECT_ORIGIN);
      }
      if (orbFile) {
        seq.effect().file(orbFile).atLocation(caster).scaleToObject(1.45).tint('#ffd97d').delay(360).origin(EFFECT_ORIGIN);
      }
    } else {
      if (orbFile) {
        seq.effect().file(orbFile).atLocation(caster).scaleToObject(1.35).tint('#ffd97d').origin(EFFECT_ORIGIN);
      }
      if (lightPos && streamFile) {
        seq.effect().file(streamFile).atLocation(caster).stretchTo(lightPos).tint('#ffd97d').delay(120).origin(EFFECT_ORIGIN);
      }
      if (lightPos && outFile) {
        seq.effect().file(outFile).atLocation(lightPos).scale(1.0).tint('#ffd97d').delay(360).origin(EFFECT_ORIGIN);
      }
    }
    seq.play();
    await new Promise(r => setTimeout(r, 750));
  }

  if (targetLight?.document) {
    const nextHidden = !isRelease;
    await targetLight.document.update({ hidden: nextHidden });
    if (nextHidden && !state.absorbedLights.includes(targetLight.id)) {
      state.absorbedLights.push(targetLight.id);
    }
    if (isRelease) triggerSmartRoomLights(true);
    ui.notifications?.info(nextHidden ? 'Deluminatore: luce ambientale spenta e assorbita!' : 'Deluminatore: luce ambientale riaccesa!');
    return true;
  }

  if (canvas?.scene) {
    const nextDark = isRelease ? 0.0 : 0.85;
    await canvas.scene.update({ darkness: nextDark }, { animateDarkness: 900 });
    ui.notifications?.info(isRelease ? 'Deluminatore: luce rilasciata nella stanza.' : 'Deluminatore: la stanza piomba nel buio.');
  }
  return true;
}

// =========================================================
// Feature 6: Liuto di Beda il Bardo & Riposo Lungo Party
// =========================================================
async function runLuteAction(action) {
  const caster = getCasterToken(action.character);
  const bodyTok = findTokenForPlayer('p2');
  const soulTok = findRobertSoulToken();
  if (hasSequencer()) {
    const seq = new globalThis.Sequence();
    const musicFile = pickFirstValidFile(['jb2a.markers.music.greenorange', 'jb2a.bardic_inspiration.greenorange']);
    const beamFile = pickFirstValidFile(['jb2a.energy_beam.normal.blue.01', 'jb2a.guiding_bolt.01.blueyellow']);
    const healFile = pickFirstValidFile(['jb2a.healing_generic.400px.yellow', 'jb2a.cure_wounds.400px.blue']);
    if (caster && musicFile) {
      seq.effect().file(musicFile).atLocation(caster).scaleToObject(1.7).tint('#ffd97d').origin(EFFECT_ORIGIN);
    }
    if (caster && soulTok && beamFile) {
      seq.effect().file(beamFile).atLocation(caster).stretchTo(soulTok).tint('#ffd97d').delay(120).origin(EFFECT_ORIGIN);
    } else if (caster && bodyTok && beamFile) {
      seq.effect().file(beamFile).atLocation(caster).stretchTo(bodyTok).tint('#ffd97d').delay(120).origin(EFFECT_ORIGIN);
    }
    if (bodyTok && !soulTok && healFile) {
      seq.effect().file(healFile).atLocation(bodyTok).scaleToObject(2.0).tint('#ffd97d').delay(250).origin(EFFECT_ORIGIN);
    }
    await seq.play();
  }
  const robertActor = findActorForPlayer('p2');
  const isCesura = !!(robertActor?.getFlag?.(MODULE_ID, 'cesuraActive') ?? state.tokens.get('p2')?.cesuraActive);
  if (isCesura || soulTok) {
    await gmSetCesura('p2', false);
  } else {
    ui.notifications?.info('Melodia del Liuto di Beda il Bardo eseguita.');
  }
  return true;
}

async function runViolinAction(action) {
  const caster = getCasterToken(action.character);
  if (hasSequencer() && caster) {
    const seq = new globalThis.Sequence();
    const musicFile = pickFirstValidFile(['jb2a.markers.music.greenorange', 'jb2a.bardic_inspiration.greenorange']);
    const waveFile = pickFirstValidFile(['jb2a.soundwave.01.blue', 'jb2a.soundwave.02.blue']);
    const circleFile = pickFirstValidFile(['jb2a.magic_signs.circle.02.enchantment.complete.pink', 'jb2a.magic_signs.circle.02.illusion.complete.purple']);
    if (musicFile) {
      seq.effect().file(musicFile).atLocation(caster).scaleToObject(1.7).tint('#ffd97d').origin(EFFECT_ORIGIN);
    }
    if (waveFile) {
      seq.effect().file(waveFile).atLocation(caster).size(12, { gridUnits: true }).tint('#f472b6').opacity(0.6).origin(EFFECT_ORIGIN);
    }
    if (circleFile) {
      seq.effect().file(circleFile).atLocation(caster).size(12, { gridUnits: true }).tint('#f472b6').opacity(0.55).delay(180).origin(EFFECT_ORIGIN);
    }
    await seq.play();
  }
  ui.notifications?.info('Melodia del Violino di Beda il Bardo eseguita (9 m · TS SAG CD 13).');
  return true;
}

async function partyLongRest() {
  const now = Date.now();
  for (const p of PARTY_ROSTER) {
    const actor = findActorForPlayer(p.id);
    const curHp = (actor && readActorHp(actor)) || state.tokens.get(p.id)?.hp || { cur: p.hpMax, max: p.hpMax, temp: 0 };
    const maxHp = Math.max(1, Number(curHp.max) || p.hpMax);

    if (actor) {
      state.applyingRemote.add(p.id);
      state.lastRemoteApplyAt.set(p.id, now);
      try {
        await actor.update({
          'system.attributes.hp.value': maxHp,
          'system.attributes.hp.temp': 0,
        });
        state.actorPrevHp.set(actor.id, maxHp);
        const existingConds = readActorConditions(actor);
        for (const c of existingConds) {
          await setActorCondition(actor, c, false);
        }
        if (p.id === 'p2') {
          await actor.setFlag(MODULE_ID, 'cesuraActive', false);
          await applyCesuraVisual('p2', false);
        }
      } finally {
        state.lastRemoteApplyAt.set(p.id, Date.now());
        setTimeout(() => state.applyingRemote.delete(p.id), 600);
      }
    }

    const payload = {
      playerId: p.id,
      name: p.name,
      hp: { cur: maxHp, max: maxHp, temp: 0 },
      conditions: [],
      inspiration: !!(actor?.system?.attributes?.inspiration ?? state.tokens.get(p.id)?.inspiration),
      cesuraActive: false,
      longRestAt: now,
      updatedAt: now,
      source: 'foundry',
    };
    await pushTokenStateToFirebase(p.id, payload, { force: true });
  }
  ui.notifications?.info('Riposo Lungo completato per tutto il Party (PF, condizioni, slot e Cesura ripristinati!).');
  renderConsoleBody();
}

function openPartyLongRestDialog() {
  if (typeof globalThis.Dialog !== 'function') {
    partyLongRest();
    return;
  }
  new globalThis.Dialog({
    title: 'Riposo Lungo · Tutto il Party',
    content: '<p style="font-size:12px">Ripristinare <b>PF al massimo</b>, azzerare <b>PF temp</b>, rimuovere tutte le <b>condizioni</b>, ricongiungere eventuale <b>Cesura</b> e ricaricare <b>slot incantesimo / Punti Stregoneria / metà Dadi Vita</b> su tutti i 6 telefoni?</p>',
    buttons: {
      yes: {
        icon: '<i class="fas fa-moon"></i>',
        label: 'Esegui Riposo Lungo',
        callback: () => partyLongRest(),
      },
      no: {
        icon: '<i class="fas fa-times"></i>',
        label: 'Annulla',
      },
    },
    default: 'yes',
  }).render(true);
}

// =========================================================
// Feature 6: Cornice Quadrata Dorata Automatica per Token (Canvas 512x512)
// =========================================================
const FRAMED_TOKENS_DIR = 'ww-tokens';
const MONSTER_EMPTY_FRAME_SRC = `modules/${MODULE_ID}/assets/tokens/monster_frame_gold.svg`;

function slugifyToken(str) {
  return norm(str || 'token')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'token';
}

function isAlreadyFramedSrc(src) {
  const s = String(src || '');
  return !s || s.includes('_framed.png') || s.startsWith(`${FRAMED_TOKENS_DIR}/`) || s.includes(`/${FRAMED_TOKENS_DIR}/`) || s.includes('monster_frame_gold.svg') || s.startsWith('data:');
}

function isDefaultPlaceholderSrc(src) {
  const s = String(src || '').toLowerCase();
  return !s || s.includes('mystery-man') || s.endsWith('.svg');
}

function loadImgEl(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(url) && !url.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e || new Error('Errore caricamento immagine'));
    img.src = url;
  });
}

function strokeRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}

function drawOrnateSquareFrame(ctx, size, style = 'gold') {
  const palettes = {
    gold: {
      stops: ['#fff4c4', '#d4af37', '#8a6012', '#f7df87', '#704c0c', '#e8c45a'],
      innerAccent: '#fce9a6',
      outerStroke: '#1b1104',
      cornerFill: '#f4d57b',
      cornerStroke: '#2a1b06',
    },
    ghost: {
      stops: ['#f0f9ff', '#7dd3fc', '#1e3a5f', '#bae6fd', '#0f2942', '#93c5fd'],
      innerAccent: '#e0f2fe',
      outerStroke: '#0b192c',
      cornerFill: '#bae6fd',
      cornerStroke: '#1e3a5f',
    },
  };
  const pal = palettes[style] || palettes.gold;

  // Bordo scuro esterno per contrasto su qualsiasi mappa
  ctx.save();
  strokeRoundRect(ctx, 8, 8, size - 16, size - 16, 18);
  ctx.lineWidth = 14;
  ctx.strokeStyle = pal.outerStroke;
  ctx.stroke();

  // Fascia metallica dorata principale (identica a monster_frame_gold.svg)
  const grad = ctx.createLinearGradient(0, 0, size, size);
  pal.stops.forEach((col, i) => grad.addColorStop(i / (pal.stops.length - 1), col));
  strokeRoundRect(ctx, 24, 24, size - 48, size - 48, 12);
  ctx.lineWidth = 30;
  ctx.strokeStyle = grad;
  ctx.stroke();

  // Bordo scuro interno
  strokeRoundRect(ctx, 40, 40, size - 80, size - 80, 6);
  ctx.lineWidth = 6;
  ctx.strokeStyle = pal.cornerStroke;
  ctx.stroke();

  // Filetto luminoso interno
  strokeRoundRect(ctx, 45, 45, size - 90, size - 90, 4);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = pal.innerAccent;
  ctx.stroke();

  // 4 borchie dorate ai vertici
  const corners = [
    [10, 10],
    [size - 48, 10],
    [10, size - 48],
    [size - 48, size - 48],
  ];
  for (const [cx, cy] of corners) {
    strokeRoundRect(ctx, cx, cy, 38, 38, 6);
    ctx.fillStyle = pal.cornerFill;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.cornerStroke;
    ctx.stroke();
  }
  ctx.restore();
}

async function uploadCanvasToken(canvasEl, fileName) {
  const blob = await new Promise((resolve) => canvasEl.toBlob(resolve, 'image/webp', 0.92));
  if (!blob) throw new Error('Impossibile generare blob WebP');
  const file = new File([blob], fileName, { type: 'image/webp' });
  const FP = globalThis.foundry?.applications?.apps?.FilePicker?.implementation || globalThis.FilePicker;
  if (!FP?.upload) throw new Error('FilePicker.upload non disponibile');
  try {
    await FP.createDirectory('data', FRAMED_TOKENS_DIR);
  } catch {}
  const res = await FP.upload('data', FRAMED_TOKENS_DIR, file, {}, { notify: false });
  if (!res?.path) throw new Error(`Upload fallito per ${fileName}`);
  return res.path;
}

async function frameImageToCircularToken(srcUrl, { style = 'gold', slug = '' } = {}) {
  if (!srcUrl) return null;
  if (isAlreadyFramedSrc(srcUrl)) return srcUrl;
  const cacheKey = `${srcUrl}|sq|${style}`;
  if (state.framedCache.has(cacheKey)) return state.framedCache.get(cacheKey);

  try {
    const img = await loadImgEl(srcUrl);
    const size = 512;
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext('2d');
    const pad = 42;
    const inner = size - pad * 2;

    // Ritaglio quadrato arrotondato interno alla cornice dorata
    ctx.save();
    strokeRoundRect(ctx, pad, pad, inner, inner, 6);
    ctx.clip();

    // Sfondo scuro caldo dietro eventuali trasparenze
    const bg = ctx.createRadialGradient(size / 2, size * 0.42, 20, size / 2, size / 2, inner * 0.72);
    bg.addColorStop(0, '#2a2117');
    bg.addColorStop(1, '#0e0b08');
    ctx.fillStyle = bg;
    ctx.fillRect(pad, pad, inner, inner);

    // Ritaglio "cover" centrato sul volto (bias alto sui ritratti verticali)
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max(inner / iw, inner / ih) * 1.03;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = size / 2 - dw / 2;
    const dy = (ih > iw * 1.08)
      ? pad - (dh - inner) * 0.20
      : pad - (dh - inner) * 0.42;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();

    drawOrnateSquareFrame(ctx, size, style);

    const safeSlug = slugifyToken(slug || srcUrl.split('/').pop().replace(/\.[^.]+$/, ''));
    const uploadedPath = await uploadCanvasToken(cv, `${safeSlug}_sq_${style}.webp`);
    state.framedCache.set(cacheKey, uploadedPath);
    return uploadedPath;
  } catch (e) {
    console.warn(`[${MODULE_ID}] Impossibile incorniciare immagine ${srcUrl}:`, e);
    return null;
  }
}

async function createMonsterMedallionToken(name, cr = '', style = 'hostile') {
  const safeSlug = slugifyToken(name);
  const cacheKey = `medallion:${safeSlug}|${cr}|${style}`;
  if (state.framedCache.has(cacheKey)) return state.framedCache.get(cacheKey);

  try {
    const size = 512;
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const clipR = size * 0.43;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, clipR, 0, Math.PI * 2);
    ctx.clip();

    const bg = ctx.createRadialGradient(cx, cy * 0.78, size * 0.04, cx, cy, clipR);
    bg.addColorStop(0, '#3a1818');
    bg.addColorStop(0.65, '#1d0d0e');
    bg.addColorStop(1, '#0b0607');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Cerchio decorativo interno sottile
    ctx.beginPath();
    ctx.arc(cx, cy, clipR * 0.86, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Monogramma (iniziali)
    const words = String(name || 'M').trim().split(/\s+/).filter(Boolean);
    const initials = words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : String(name || 'M').slice(0, 2).toUpperCase();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f4d57b';
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 10;
    ctx.font = 'bold 126px Georgia, "Times New Roman", serif';
    ctx.fillText(initials, cx, cy - 36);

    // Nome creatura (max 2 righe)
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#f3e7ce';
    ctx.font = 'bold 28px Georgia, "Times New Roman", serif';
    const maxW = clipR * 1.48;
    const lines = [];
    let curLine = '';
    for (const w of words) {
      const test = curLine ? `${curLine} ${w}` : w;
      if (ctx.measureText(test).width > maxW && curLine) {
        lines.push(curLine);
        curLine = w;
      } else {
        curLine = test;
      }
    }
    if (curLine) lines.push(curLine);
    const shown = lines.slice(0, 2);
    shown.forEach((ln, idx) => {
      ctx.fillText(ln, cx, cy + 58 + idx * 32);
    });

    // Badge GS (Grado di Sfida)
    if (cr !== '' && cr !== undefined && cr !== null) {
      const label = `GS ${cr}`;
      ctx.font = 'bold 22px system-ui, sans-serif';
      const tw = ctx.measureText(label).width;
      const bw = tw + 26;
      const bh = 32;
      const bx = cx - bw / 2;
      const by = cy + 122;
      ctx.fillStyle = 'rgba(127, 29, 29, 0.9)';
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect?.(bx, by, bw, bh, 14) || ctx.rect(bx, by, bw, bh);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.fillText(label, cx, by + bh / 2 + 1);
    }

    ctx.restore();
    drawOrnateCircularRing(ctx, size, style);

    const uploadedPath = await uploadCanvasToken(cv, `mon_${safeSlug}.webp`);
    state.framedCache.set(cacheKey, uploadedPath);
    return uploadedPath;
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore creazione medaglione mostro ${name}:`, e);
    return null;
  }
}

async function frameActorAndToken(actor, tokenDoc = null, { force = false, style = null } = {}) {
  const key = actor?.id || tokenDoc?.id;
  if (!key || state.framingInProgress.has(key)) return null;

  const isSoul = !!(tokenDoc?.getFlag?.(MODULE_ID, 'isRobertSoul'));
  const origFlag = actor?.getFlag?.(MODULE_ID, 'origImg') || tokenDoc?.getFlag?.(MODULE_ID, 'origImg');
  const currentTokSrc = tokenDoc?.texture?.src || actor?.prototypeToken?.texture?.src || '';
  const sourceSrc = force
    ? (origFlag || (!isAlreadyFramedSrc(actor?.img) ? actor?.img : '') || (!isAlreadyFramedSrc(currentTokSrc) ? currentTokSrc : ''))
    : (!isAlreadyFramedSrc(currentTokSrc) ? currentTokSrc : (!isAlreadyFramedSrc(actor?.img) ? actor?.img : ''));

  if (!sourceSrc || isDefaultPlaceholderSrc(sourceSrc)) return null;
  if (!force && isAlreadyFramedSrc(currentTokSrc) && (!tokenDoc || isAlreadyFramedSrc(tokenDoc.texture?.src))) {
    return currentTokSrc;
  }

  const resolvedStyle = style || (isSoul ? 'ghost' : 'gold');

  state.framingInProgress.add(key);
  try {
    const slug = actor?.getFlag?.(MODULE_ID, 'playerId')
      ? `${actor.getFlag(MODULE_ID, 'playerId')}_${actor.name}`
      : (actor?.name || tokenDoc?.name || 'token');
    const framed = await frameImageToCircularToken(sourceSrc, { style: resolvedStyle, slug });
    if (!framed) return null;

    if (actor && !isSoul) {
      const upd = {
        'prototypeToken.texture.src': framed,
        [`flags.${MODULE_ID}.framedSrc`]: framed,
      };
      if (!origFlag && !isAlreadyFramedSrc(sourceSrc)) {
        upd[`flags.${MODULE_ID}.origImg`] = sourceSrc;
      }
      await actor.update(upd);
    }

    if (tokenDoc) {
      await tokenDoc.update({
        'texture.src': framed,
        [`flags.${MODULE_ID}.framedSrc`]: framed,
      });
    } else if (actor && canvas?.scene) {
      const matching = (canvas.scene.tokens || []).filter(td => td.actorId === actor.id && !td.getFlag?.(MODULE_ID, 'isRobertSoul'));
      for (const td of matching) {
        if (td.texture?.src !== framed) {
          await td.update({ 'texture.src': framed });
        }
      }
    }
    return framed;
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore incorniciatura token:`, e);
    return null;
  } finally {
    setTimeout(() => state.framingInProgress.delete(key), 500);
  }
}

async function framePartyTokens({ force = true, silent = false } = {}) {
  let count = 0;
  for (const p of PARTY_ROSTER) {
    const actor = findActorForPlayer(p.id);
    const framed = p.img;
    if (actor) {
      state.framingInProgress.add(actor.id);
      try {
        await actor.update({
          img: framed,
          'prototypeToken.texture.src': framed,
          'prototypeToken.texture.scaleX': 1,
          'prototypeToken.texture.scaleY': 1,
          'prototypeToken.width': 1,
          'prototypeToken.height': 1,
          [`flags.${MODULE_ID}.framedSrc`]: framed,
        });
      } finally {
        setTimeout(() => state.framingInProgress.delete(actor.id), 400);
      }
    }
    if (canvas?.scene) {
      const toks = (canvas.scene.tokens || []).filter(td => {
        if (td.getFlag?.(MODULE_ID, 'isRobertSoul')) return false;
        const tpid = td.actor?.getFlag?.(MODULE_ID, 'playerId') || getPlayerIdForName(td.name) || getPlayerIdForName(td.actor?.name);
        return tpid === p.id;
      });
      for (const td of toks) {
        await td.update({
          'texture.src': framed,
          'texture.scaleX': 1,
          'texture.scaleY': 1,
          width: 1,
          height: 1,
        });
      }
    }
    count++;
  }
  const robert = PARTY_ROSTER.find(p => p.id === 'p2');
  if (robert?.ghostImg) {
    state.robertGhostFramed = robert.ghostImg;
    const soulTok = findRobertSoulToken();
    if (soulTok?.document) await soulTok.document.update({ 'texture.src': robert.ghostImg });
  }
  if (!silent) {
    ui.notifications?.info(`Cornice quadrata dorata applicata a ${count}/6 token del Party!`);
  }
}

async function frameSelectedTokens() {
  const controlled = canvas?.tokens?.controlled || [];
  if (!controlled.length) {
    ui.notifications?.warn('Seleziona uno o più token sulla mappa prima di premere Incornicia.');
    return;
  }
  let done = 0;
  for (const tok of controlled) {
    const res = await frameActorAndToken(tok.actor || null, tok.document, { force: true });
    if (res) done++;
  }
  ui.notifications?.info(done ? `Incorniciati ${done} token con cornice quadrata dorata!` : 'Nessun token compatibile incorniciato (verifica che abbia un\'immagine valida).');
}

// =========================================================
// Feature 7: Evoca Mostro dal Bestiario (1-Click con Stats + Token)
// =========================================================
function parseSizeIT(sizeStr) {
  const s = norm(sizeStr || 'Media');
  if (s.includes('minuscol') || s.includes('tiny')) return { key: 'tiny', squares: 1, scale: 0.72 };
  if (s.includes('piccol') || s.includes('small')) return { key: 'sm', squares: 1, scale: 0.86 };
  if (s.includes('grand') || s.includes('large')) return { key: 'lg', squares: 2, scale: 1 };
  if (s.includes('enorm') || s.includes('huge')) return { key: 'huge', squares: 3, scale: 1 };
  if (s.includes('mastodont') || s.includes('gargant')) return { key: 'grg', squares: 4, scale: 1 };
  return { key: 'med', squares: 1, scale: 1 };
}

function parseIntLeading(val, fallback = 10) {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.round(val);
  const m = String(val ?? '').match(/-?\d+/);
  return m ? parseInt(m[0], 10) : fallback;
}

function parseCrNumber(cr) {
  if (typeof cr === 'number' && Number.isFinite(cr)) return cr;
  const s = String(cr ?? '0').trim();
  if (s.includes('/')) {
    const [a, b] = s.split('/').map(Number);
    if (b) return a / b;
  }
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

function parseSpeedFtFromIT(speedStr) {
  const s = String(speedStr || '');
  const m = s.match(/(\d+(?:[.,]\d+)?)\s*m\b/i);
  if (m) {
    const meters = parseFloat(m[1].replace(',', '.'));
    if (Number.isFinite(meters)) return Math.max(5, Math.round(meters / 0.3));
  }
  const ft = s.match(/(\d+)\s*ft/i);
  if (ft) return parseInt(ft[1], 10);
  return 30;
}

function buildMonsterBioHtml(m) {
  const rows = [];
  const meta = [m.Size, m.Type, m.Challenge !== undefined ? `GS ${m.Challenge}` : ''].filter(Boolean).join(' · ');
  if (meta) rows.push(`<p><em>${esc(meta)}</em></p>`);
  if (m.Speed) rows.push(`<p><strong>Velocità:</strong> ${esc(m.Speed)}</p>`);
  if (m.Skills) rows.push(`<p><strong>Abilità:</strong> ${esc(m.Skills)}</p>`);
  if (m.Senses) rows.push(`<p><strong>Sensi:</strong> ${esc(m.Senses)}</p>`);
  if (m.Resistances) rows.push(`<p><strong>Resistenze:</strong> ${esc(m.Resistances)}</p>`);
  if (m.Immunities) rows.push(`<p><strong>Immunità:</strong> ${esc(m.Immunities)}</p>`);
  if (m.Vulnerabilities) rows.push(`<p><strong>Vulnerabilità:</strong> ${esc(m.Vulnerabilities)}</p>`);
  if (m.Languages) rows.push(`<p><strong>Linguaggi:</strong> ${esc(m.Languages)}</p>`);

  // Tratti (formato W&W Trait 1..6 oppure formato GG Traits[])
  const traits = [];
  if (Array.isArray(m.Traits)) {
    m.Traits.forEach(t => { if (t?.name || t?.desc) traits.push({ name: t.name, desc: t.desc }); });
  } else {
    for (let i = 1; i <= 6; i++) {
      if (m[`Trait ${i}`]) traits.push({ name: m[`Trait ${i}`], desc: m[`T${i} Desc`] || '' });
    }
  }
  if (traits.length) {
    rows.push('<h3>Tratti</h3>');
    traits.forEach(t => rows.push(`<p><strong>${esc(t.name)}.</strong> ${esc(t.desc)}</p>`));
  }

  // Azioni
  const actions = [];
  if (Array.isArray(m.Actions)) {
    m.Actions.forEach(a => { if (a?.name || a?.desc) actions.push({ name: a.name, desc: a.desc }); });
  } else {
    for (let i = 1; i <= 4; i++) {
      if (m[`Action ${i}`]) {
        const parts = [m[`A${i} Attack`], i === 1 ? m.Damage : '', i === 1 ? m['Attack Effects'] : ''].filter(Boolean).join(' — ');
        actions.push({ name: m[`Action ${i}`], desc: parts });
      }
    }
  }
  if (actions.length) {
    rows.push('<h3>Azioni</h3>');
    actions.forEach(a => rows.push(`<p><strong>${esc(a.name)}.</strong> ${esc(a.desc)}</p>`));
  }
  if (Array.isArray(m.BonusActions) && m.BonusActions.length) {
    rows.push('<h3>Azioni Bonus</h3>');
    m.BonusActions.forEach(a => rows.push(`<p><strong>${esc(a.name)}.</strong> ${esc(a.desc)}</p>`));
  }
  if (Array.isArray(m.Reactions) && m.Reactions.length) {
    rows.push('<h3>Reazioni</h3>');
    m.Reactions.forEach(a => rows.push(`<p><strong>${esc(a.name)}.</strong> ${esc(a.desc)}</p>`));
  }
  if (Array.isArray(m.LegendaryActions) && m.LegendaryActions.length) {
    rows.push('<h3>Azioni Leggendarie</h3>');
    m.LegendaryActions.forEach(a => rows.push(`<p><strong>${esc(a.name)}.</strong> ${esc(a.desc)}</p>`));
  }
  return rows.join('');
}

async function resolveMonsterArtPath(m) {
  const n = norm(`${m?.Name || ''} ${m?.OriginalName || ''}`);
  if (n.includes('garmun') || n.includes('dante ulimpi')) {
    const p = n.includes('dante')
      ? `modules/${MODULE_ID}/assets/tokens/dante_ulimpi_framed.png`
      : `modules/${MODULE_ID}/assets/tokens/garmun_framed.png`;
    return { origImg: p, tokenImg: p, disposition: n.includes('dante') ? 0 : -1 };
  }
  if (n.includes('wulver')) {
    const p = `modules/${MODULE_ID}/assets/tokens/wulver_framed.png`;
    return { origImg: p, tokenImg: p, disposition: 1 };
  }
  if (n.includes('lupo patronus') || n.includes('patronus wolf')) {
    const p = `modules/${MODULE_ID}/assets/tokens/lupo_patronus_framed.png`;
    return { origImg: p, tokenImg: p, disposition: -1 };
  }
  // Base quadrata dorata vuota (trasparente al centro) per poggiare sopra la miniatura fisica
  return { origImg: MONSTER_EMPTY_FRAME_SRC, tokenImg: MONSTER_EMPTY_FRAME_SRC, disposition: -1 };
}

async function spawnBestiaryMonster(monster, count = 1) {
  if (!monster || !monster.Name) return;
  if (!canvas?.scene) {
    ui.notifications?.warn('Apri prima una scena in Foundry per evocare un mostro.');
    return;
  }

  const qty = Math.max(1, Math.min(12, parseInt(count, 10) || 1));
  const name = String(monster.Name).trim();
  const sz = parseSizeIT(monster.Size);
  const hpMax = Math.max(1, parseIntLeading(monster.HP, 10));
  const acVal = Math.max(5, parseIntLeading(monster.AC, 10));
  const crVal = parseCrNumber(monster.Challenge);
  const walkFt = parseSpeedFtFromIT(monster.Speed);

  ui.notifications?.info(`Preparazione token per ${name}...`);
  const { origImg, tokenImg, disposition = -1 } = await resolveMonsterArtPath(monster);

  // Trova o crea la cartella "Bestiario W&W"
  let folder = Array.from(game.folders || []).find(f => f.type === 'Actor' && f.name === 'Bestiario W&W');
  if (!folder) {
    folder = await Folder.create({ name: 'Bestiario W&W', type: 'Actor', color: '#7f1d1d' });
  }

  // Riutilizza l'attore se esiste già nel Bestiario W&W, altrimenti crealo
  let actor = Array.from(game.actors || []).find(a => a.type === 'npc' && norm(a.name) === norm(name));
  const displayHover = globalThis.CONST?.TOKEN_DISPLAY_MODES?.HOVER ?? 30;
  const displayOwnerHover = globalThis.CONST?.TOKEN_DISPLAY_MODES?.OWNER_HOVER ?? 20;

  if (!actor) {
    const actorData = {
      name,
      type: 'npc',
      img: origImg,
      folder: folder?.id || null,
      flags: {
        [MODULE_ID]: {
          bestiarySpawn: true,
          origImg,
          framedSrc: tokenImg,
        },
      },
      system: {
        attributes: {
          hp: { value: hpMax, max: hpMax, temp: 0 },
          ac: { flat: acVal, calc: 'flat' },
          movement: { walk: walkFt, units: 'ft' },
        },
        abilities: {
          str: { value: parseIntLeading(monster.STR, 10) },
          dex: { value: parseIntLeading(monster.DEX, 10) },
          con: { value: parseIntLeading(monster.CON, 10) },
          int: { value: parseIntLeading(monster.INT, 10) },
          wis: { value: parseIntLeading(monster.WIS, 10) },
          cha: { value: parseIntLeading(monster.CHA, 10) },
        },
        traits: {
          size: sz.key,
        },
        details: {
          cr: crVal,
          biography: { value: buildMonsterBioHtml(monster) },
        },
      },
      prototypeToken: {
        name,
        actorLink: false,
        disposition,
        displayName: displayHover,
        displayBars: displayOwnerHover,
        bar1: { attribute: 'attributes.hp' },
        width: sz.squares,
        height: sz.squares,
        texture: { src: tokenImg, scaleX: sz.scale, scaleY: sz.scale },
      },
    };
    actor = await Actor.create(actorData);
  } else if (actor.img !== origImg || actor.prototypeToken?.texture?.src !== tokenImg) {
    state.framingInProgress.add(actor.id);
    try {
      await actor.update({
        img: origImg,
        'prototypeToken.texture.src': tokenImg,
        'prototypeToken.width': sz.squares,
        'prototypeToken.height': sz.squares,
        [`flags.${MODULE_ID}.framedSrc`]: tokenImg,
      });
    } finally {
      setTimeout(() => state.framingInProgress.delete(actor.id), 400);
    }
  }

  if (!actor) return;

  // Posiziona i token al centro della vista attuale
  const grid = canvas.grid?.size || canvas.scene.grid?.size || 100;
  const pivot = canvas.stage?.pivot;
  const rect = canvas.dimensions?.sceneRect;
  const cx = (pivot && Number.isFinite(pivot.x)) ? pivot.x : (rect ? rect.x + rect.width / 2 : grid * 5);
  const cy = (pivot && Number.isFinite(pivot.y)) ? pivot.y : (rect ? rect.y + rect.height / 2 : grid * 5);
  const step = sz.squares * grid;
  const cols = Math.ceil(Math.sqrt(qty));
  const startX = Math.max(0, Math.round((cx - (cols * step) / 2) / grid) * grid);
  const startY = Math.max(0, Math.round((cy - (Math.ceil(qty / cols) * step) / 2) / grid) * grid);

  const payloads = [];
  for (let i = 0; i < qty; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const td = await actor.getTokenDocument({
      x: startX + col * step,
      y: startY + row * step,
      name: qty > 1 ? `${name} ${i + 1}` : name,
    });
    const obj = td.toObject();
    obj.texture = { ...(obj.texture || {}), src: tokenImg, scaleX: sz.scale, scaleY: sz.scale };
    payloads.push(obj);
  }

  const created = await canvas.scene.createEmbeddedDocuments('Token', payloads);
  if (created?.length) {
    canvas.tokens?.releaseAll?.();
    created.forEach(td => td.object?.control?.({ releaseOthers: false }));
    pingToken(created[0].object);
  }
  ui.notifications?.info(`Evocato su mappa: ${name} (x${qty}, PF ${hpMax}, CA ${acVal}, GS ${monster.Challenge ?? '?'})`);
}

// =========================================================
// Feature 8: Crannog di Loch Ness — 3 Scene Complete + Regia Interattiva
// =========================================================
const CRANNOG_MAPS_DIR = `modules/${MODULE_ID}/assets/maps`;

function buildPolylineWalls(pts, opts = {}) {
  const walls = [];
  for (let i = 0; i < pts.length - 1; i++) {
    walls.push({
      c: [pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]],
      move: opts.move ?? 20,
      sight: opts.sight ?? 20,
      light: opts.light ?? 20,
      sound: opts.sound ?? 20,
      door: opts.door ?? 0,
      ds: 0,
      flags: opts.flags || {},
    });
  }
  return walls;
}

function buildCircleWalls(cx, cy, r, segments = 16, doorIndices = [], flags = {}) {
  const walls = [];
  const doorSet = new Set(doorIndices);
  for (let i = 0; i < segments; i++) {
    const a1 = (i / segments) * Math.PI * 2;
    const a2 = ((i + 1) / segments) * Math.PI * 2;
    walls.push({
      c: [
        Math.round(cx + Math.cos(a1) * r),
        Math.round(cy + Math.sin(a1) * r),
        Math.round(cx + Math.cos(a2) * r),
        Math.round(cy + Math.sin(a2) * r),
      ],
      move: 20,
      sight: 20,
      light: 20,
      sound: 20,
      door: doorSet.has(i) ? 1 : 0,
      ds: 0,
      flags,
    });
  }
  return walls;
}

function makeTorchLight(x, y, group, { bright = 1.8, dim = 4.2, color = '#ff9436', alpha = 0.32, hidden = true, animType = 'torch', speed = 5, intensity = 6, extraFlags = {} } = {}) {
  return {
    x: Math.round(x),
    y: Math.round(y),
    hidden,
    config: {
      bright,
      dim,
      color,
      alpha,
      angle: 360,
      attenuation: 0.65,
      coloration: 1,
      animation: { type: animType, speed, intensity },
    },
    flags: {
      [MODULE_ID]: { wwLightGroup: group, ...extraFlags },
    },
  };
}

const CRANNOG_MENHIRS = [
  { idx: 1, label: 'Nord', x: 1148, y: 240, poly: [[1148, 190], [1178, 210], [1184, 256], [1166, 276], [1124, 276], [1110, 246], [1118, 206]] },
  { idx: 2, label: 'Nord-Est', x: 1372, y: 336, poly: [[1382, 286], [1408, 306], [1404, 356], [1376, 384], [1348, 368], [1342, 322], [1356, 294]] },
  { idx: 3, label: 'Est', x: 1470, y: 560, poly: [[1474, 514], [1504, 526], [1512, 566], [1496, 602], [1454, 604], [1438, 568], [1446, 528]] },
  { idx: 4, label: 'Sud-Est', x: 1372, y: 782, poly: [[1380, 742], [1410, 756], [1414, 792], [1390, 824], [1354, 818], [1338, 786], [1348, 752]] },
  { idx: 5, label: 'Sud', x: 1148, y: 882, poly: [[1148, 840], [1184, 850], [1192, 888], [1172, 922], [1132, 922], [1108, 892], [1114, 854]] },
  { idx: 6, label: 'Sud-Ovest', x: 918, y: 782, poly: [[916, 738], [952, 754], [962, 790], [938, 822], [898, 816], [884, 780], [894, 748]] },
  { idx: 7, label: 'Ovest', x: 824, y: 560, poly: [[822, 516], [856, 528], [864, 568], [848, 604], [806, 602], [792, 566], [800, 528]] },
  { idx: 8, label: 'Nord-Ovest', x: 918, y: 336, poly: [[916, 286], [948, 304], [956, 348], [938, 382], [904, 378], [884, 344], [890, 304]] },
];

function buildPolygonWalls(poly, opts = {}) {
  const walls = [];
  for (let i = 0; i < poly.length; i++) {
    const p1 = poly[i];
    const p2 = poly[(i + 1) % poly.length];
    walls.push({
      c: [p1[0], p1[1], p2[0], p2[1]],
      move: opts.move ?? 20,
      sight: opts.sight ?? 10,
      light: opts.light ?? 10,
      sound: opts.sound ?? 20,
      door: 0,
      ds: 0,
      flags: opts.flags || {},
    });
  }
  return walls;
}

const CRANNOG_MOLO_BRAZIERS = [
  { key: 'molo', label: 'Molo', x: 970, y: 868 },
  { key: 'soglia_s', label: 'Soglia S', x: 1168, y: 654 },
  { key: 'soglia_n', label: 'Soglia N', x: 1168, y: 476 },
  { key: 'torretta', label: 'Torretta', x: 1290, y: 362 },
  { key: 'mura_ne', label: 'Mura NE', x: 1505, y: 368 },
  { key: 'mura_e', label: 'Mura E', x: 1514, y: 578 },
  { key: 'mura_s', label: 'Mura S', x: 1306, y: 780 },
];

function makeBridgeGateTile(open = false) {
  return {
    x: 1568,
    y: 358,
    width: 137,
    height: 286,
    overhead: false,
    z: 30,
    texture: { src: `${CRANNOG_MAPS_DIR}/${open ? 'gate_open.png' : 'gate_closed.png'}` },
    flags: { [MODULE_ID]: { crannogBridgeGate: true, gateOpen: !!open } },
  };
}

function makeBridgeGateWall() {
  return {
    c: [1594, 392, 1594, 610],
    move: 20,
    sight: 10,
    light: 10,
    sound: 20,
    door: 0,
    ds: 0,
    flags: { [MODULE_ID]: { crannogPart: 'bridge_gate_wall' } },
  };
}

function getCrannogSceneSpecs() {
  // SCENA 1: Molo e Passerelle
  const s1Walls = [
    // Palizzata Nord-Est
    ...buildPolylineWalls([[1260, 224], [1410, 232], [1494, 290], [1544, 368], [1548, 420]], { flags: { [MODULE_ID]: { crannogPart: 'palisade_ne' } } }),
    // Palizzata Sud-Est
    ...buildPolylineWalls([[1548, 592], [1530, 686], [1458, 774], [1350, 834], [1166, 846]], { flags: { [MODULE_ID]: { crannogPart: 'palisade_se' } } }),
    // Palizzata Cancello Nord & Sud (sfondabili!)
    ...buildPolylineWalls([[1110, 344], [1110, 492]], { flags: { [MODULE_ID]: { crannogPart: 'palisade_gate' } } }),
    ...buildPolylineWalls([[1110, 632], [1110, 766]], { flags: { [MODULE_ID]: { crannogPart: 'palisade_gate' } } }),
    // Muretti bassi del ponte destro (solo movimento, vista libera)
    ...buildPolylineWalls([[1590, 392], [2000, 392]], { sight: 0, light: 0, sound: 0 }),
    ...buildPolylineWalls([[1590, 610], [2000, 610]], { sight: 0, light: 0, sound: 0 }),
    // Cancello bloccante del ponte destro
    makeBridgeGateWall(),
    // Parapetto torretta (solo movimento, lascia aperta la scala a ovest)
    ...buildPolylineWalls([[1055, 108], [1258, 108], [1258, 286], [1055, 286]], { sight: 0, light: 0, sound: 0, flags: { [MODULE_ID]: { crannogPart: 'watchtower' } } }),
  ];
  const s1Lights = CRANNOG_MOLO_BRAZIERS.map(b =>
    makeTorchLight(b.x, b.y, 'crannog_molo', { hidden: false, extraFlags: { brazierKey: b.key } })
  );

  // SCENA 2: Villaggio del Wulver (con 3 Capanne + Better Roofs + Grande Focolare)
  const s2Walls = [
    // Capanna 1 (Alto-Sinistra, Abitazione con camino): porta a Sud-Est (segmento 2)
    ...buildCircleWalls(642, 316, 188, 16, [2], { [MODULE_ID]: { crannogHut: 1 } }),
    // Capanna 2 (Alto-Destra, Magazzino/Officina): porta a Sud-Ovest (segmento 6)
    ...buildCircleWalls(1314, 276, 186, 16, [6], { [MODULE_ID]: { crannogHut: 2 } }),
    // Capanna 3 (Basso-Destra, Palafitta da Pesca): porta a Nord-Ovest (segmento 10) e uscita pontile Est (segmento 0)
    ...buildCircleWalls(1328, 832, 184, 16, [10, 0], { [MODULE_ID]: { crannogHut: 3 } }),
    // Muretti bassi ponti Sinistra & Destra
    ...buildPolylineWalls([[0, 526], [392, 526]], { sight: 0, light: 0, sound: 0 }),
    ...buildPolylineWalls([[0, 742], [392, 742]], { sight: 0, light: 0, sound: 0 }),
    ...buildPolylineWalls([[1592, 392], [2000, 392]], { sight: 0, light: 0, sound: 0 }),
    ...buildPolylineWalls([[1592, 608], [2000, 608]], { sight: 0, light: 0, sound: 0 }),
    // Cancello bloccante del ponte destro (verso i Menhir)
    makeBridgeGateWall(),
  ];
  const s2Lights = [
    // Grande Focolare Centrale (spento all'inizio, accendibile con 1 click!)
    makeTorchLight(992, 560, 'crannog_hearth', { bright: 3.5, dim: 7.5, color: '#ff8a24', alpha: 0.42, hidden: true, speed: 5, intensity: 7 }),
    // Camino interno Capanna 1
    makeTorchLight(750, 222, 'crannog_villaggio', { bright: 2.0, dim: 4.5, color: '#ff9436', alpha: 0.34, hidden: false }),
    // 11 Bracieri e torce del villaggio (posizionati al pixel esatto)
    makeTorchLight(472, 502, 'crannog_villaggio', { hidden: false }),
    makeTorchLight(475, 735, 'crannog_villaggio', { hidden: false }),
    makeTorchLight(662, 865, 'crannog_villaggio', { hidden: false }),
    makeTorchLight(726, 535, 'crannog_villaggio', { hidden: false }),
    makeTorchLight(884, 295, 'crannog_villaggio', { hidden: false }),
    makeTorchLight(863, 395, 'crannog_villaggio', { hidden: false }),
    makeTorchLight(1114, 376, 'crannog_villaggio', { hidden: false }),
    makeTorchLight(1253, 496, 'crannog_villaggio', { hidden: false }),
    makeTorchLight(1252, 622, 'crannog_villaggio', { hidden: false }),
    makeTorchLight(1120, 764, 'crannog_villaggio', { hidden: false }),
    makeTorchLight(973, 896, 'crannog_villaggio', { hidden: false }),
  ];
  const makeRoofTile = (cx, cy, diam, imgName) => ({
    x: Math.round(cx - diam / 2),
    y: Math.round(cy - diam / 2),
    width: diam,
    height: diam,
    overhead: true,
    z: 100,
    texture: { src: `${CRANNOG_MAPS_DIR}/${imgName}` },
    occlusion: { mode: 1, alpha: 0 },
    flags: {
      betterroofs: { brMode: 2 },
      [MODULE_ID]: { isCrannogRoof: true },
    },
  });
  const s2Tiles = [
    makeRoofTile(642, 316, 430, 'roof_2_chimney.png'),
    makeRoofTile(1314, 276, 426, 'roof_1_thatch.png'),
    makeRoofTile(1328, 832, 422, 'roof_3_fisher.png'),
    makeBridgeGateTile(false),
  ];

  // SCENA 3: Cerchio di Menhir
  const s3Walls = [
    // Muretti bassi del ponte di pietra a sinistra
    ...buildPolylineWalls([[0, 444], [610, 444]], { sight: 0, light: 0, sound: 0 }),
    ...buildPolylineWalls([[0, 682], [610, 682]], { sight: 0, light: 0, sound: 0 }),
  ];
  const s3Lights = [
    // 10 Bracieri sacri di pietra (posizionati al pixel esatto)
    makeTorchLight(636, 434, 'crannog_menhir', { hidden: false }),
    makeTorchLight(636, 692, 'crannog_menhir', { hidden: false }),
    makeTorchLight(1032, 290, 'crannog_menhir', { hidden: false }),
    makeTorchLight(1262, 290, 'crannog_menhir', { hidden: false }),
    makeTorchLight(1424, 452, 'crannog_menhir', { hidden: false }),
    makeTorchLight(1424, 676, 'crannog_menhir', { hidden: false }),
    makeTorchLight(1262, 834, 'crannog_menhir', { hidden: false }),
    makeTorchLight(1032, 834, 'crannog_menhir', { hidden: false }),
    makeTorchLight(870, 676, 'crannog_menhir', { hidden: false }),
    makeTorchLight(870, 452, 'crannog_menhir', { hidden: false }),
  ];
  for (const mh of CRANNOG_MENHIRS) {
    // Terrain walls (sight: 10, light: 10) sagomati sul profilo reale del menhir:
    // lasciano visibile e illuminata la cima/rune ma proiettano ombre naturali dietro!
    s3Walls.push(...buildPolygonWalls(mh.poly, {
      move: 20, sight: 10, light: 10, sound: 20,
      flags: { [MODULE_ID]: { menhirIndex: mh.idx } },
    }));
    s3Lights.push(makeTorchLight(mh.x, mh.y, 'crannog_runes', {
      bright: 1.8, dim: 4.2, color: '#c084fc', alpha: 0.42, hidden: true, animType: 'pulse', speed: 3, intensity: 5,
      extraFlags: { menhirIndex: mh.idx },
    }));
  }
  // Luce violetta dell'Altare Centrale (collegata alle rune)
  s3Lights.push(makeTorchLight(1148, 562, 'crannog_runes', {
    bright: 2.4, dim: 5.2, color: '#a855f7', alpha: 0.44, hidden: true, animType: 'pulse', speed: 3, intensity: 5,
    extraFlags: { isAltarRune: true },
  }));

  return [
    {
      key: 'crannog_1',
      name: 'Crannog · 1. Molo e Passerelle',
      img: `${CRANNOG_MAPS_DIR}/crannog_1_molo.jpg`,
      walls: s1Walls,
      lights: s1Lights,
      tiles: [makeBridgeGateTile(false)],
    },
    {
      key: 'crannog_2',
      name: 'Crannog · 2. Villaggio del Wulver',
      img: `${CRANNOG_MAPS_DIR}/crannog_2_villaggio.jpg`,
      walls: s2Walls,
      lights: s2Lights,
      tiles: s2Tiles,
    },
    {
      key: 'crannog_3',
      name: 'Crannog · 3. Cerchio di Menhir',
      img: `${CRANNOG_MAPS_DIR}/crannog_3_menhir.jpg`,
      walls: s3Walls,
      lights: s3Lights,
      tiles: [],
    },
  ];
}

async function triggerNessieAction(kind) {
  const sc = canvas?.scene;
  if (!sc) return;
  if (kind === 'fog') {
    state.nessieFogActive = !state.nessieFogActive;
    if (hasSequencer()) {
      await globalThis.Sequencer.EffectManager.endEffects({ name: 'ww_nessie_fog' });
      if (state.nessieFogActive) {
        const fogFile = pickFirstValidFile(['jb2a.ambient_fog.001.loop.small.white', 'jb2a.fog_cloud.01.white']);
        if (fogFile) {
          const pts = [
            { x: 650, y: 380 }, { x: 1150, y: 380 }, { x: 1500, y: 560 },
            { x: 950, y: 720 }, { x: 1350, y: 760 },
          ];
          const seq = new globalThis.Sequence();
          pts.forEach(pt => {
            seq.effect().file(fogFile).atLocation(pt).scale(2.8).opacity(0.72).persist(true).fadeIn(900).fadeOut(900).name('ww_nessie_fog').origin(EFFECT_ORIGIN);
          });
          seq.play();
        }
      }
    }
    await sc.update({ darkness: state.nessieFogActive ? 0.85 : 0.6 }, { animateDarkness: 1200 });
    ui.notifications?.info(state.nessieFogActive
      ? 'Mostro di Loch Ness — Sbuffo della Nebbia! Visibilità ridotta a 3 m.'
      : 'La nebbia fitta del Loch Ness si dirada.');
    renderConsoleBody();
    return;
  }

  const targetTok = canvas?.tokens?.controlled?.[0] || Array.from(game.user?.targets || [])[0];
  const pt = targetTok?.center || (await pickCanvasPoint(`Mostro di Loch Ness (${kind === 'tail' ? 'Codata' : 'Morso'}): clicca il punto sulla mappa`));
  if (!pt) return;

  if (kind === 'tail') {
    triggerSceneFx('quake');
    if (hasSequencer()) {
      const f = pickFirstValidFile(['jb2a.water_splash.cone.01.blue', 'jb2a.impact.ground_crack.blue.01', 'jb2a.impact.010.blue']);
      if (f) {
        new globalThis.Sequence().effect().file(f).atLocation(pt).scale(1.8).tint('#38bdf8').origin(EFFECT_ORIGIN).play();
      }
    }
    ui.notifications?.info('Mostro di Loch Ness — Codata Distruttiva! (TS DES CD 14, 2d8+3 contundenti + Prono / danneggia mappa)');
  } else if (kind === 'bite') {
    if (hasSequencer()) {
      const f = pickFirstValidFile(['jb2a.bite.400px.red', 'jb2a.water_splash.cone.01.blue', 'jb2a.impact.010.blue']);
      if (f) {
        new globalThis.Sequence().effect().file(f).atLocation(pt).scale(1.3).origin(EFFECT_ORIGIN).play();
      }
    }
    ui.notifications?.info('Mostro di Loch Ness — Morso e Presa! (+7, 2d6+4 perforanti + Afferrato CD 14, trascinato 3 m verso l\'acqua)');
  }
}

async function repairCurrentCrannogScene() {
  const sc = canvas?.scene;
  if (!sc) return;
  const ck = sc.getFlag?.(MODULE_ID, 'crannogKey') || '';
  if (!ck) {
    ui.notifications?.warn('Apri una delle 3 scene del Crannog per ripararla.');
    return;
  }

  // 1. Elimina SOLO i tile di distruzione e i tile runici (NON tocca i tetti né le luci!)
  const delTiles = Array.from(sc.tiles || [])
    .filter(t => t.getFlag?.(MODULE_ID, 'crannogDmg') || t.getFlag?.(MODULE_ID, 'crannogRuneTile'))
    .map(t => t.id);
  if (delTiles.length) await sc.deleteEmbeddedDocuments('Tile', delTiles);

  // 2. Ripristina eventuali muri distrutti (palizzata, torretta, 8 menhir)
  const spec = getCrannogSceneSpecs().find(s => s.key === ck);
  if (spec) {
    const toAddWalls = [];
    if (ck === 'crannog_1') {
      for (const part of ['palisade_gate', 'watchtower', 'bridge_gate_wall']) {
        const has = Array.from(sc.walls || []).some(w => w.getFlag?.(MODULE_ID, 'crannogPart') === part);
        if (!has) {
          toAddWalls.push(...spec.walls.filter(w => w.flags?.[MODULE_ID]?.crannogPart === part));
        }
      }
      // Assicura il Cancello di Palizzata sul ponte destro (chiuso)
      const oldGateTiles = Array.from(sc.tiles || []).filter(t => t.getFlag?.(MODULE_ID, 'crannogBridgeGate')).map(t => t.id);
      if (oldGateTiles.length) await sc.deleteEmbeddedDocuments('Tile', oldGateTiles);
      await sc.createEmbeddedDocuments('Tile', [makeBridgeGateTile(false)]);
    } else if (ck === 'crannog_2') {
      const hasGateWall = Array.from(sc.walls || []).some(w => w.getFlag?.(MODULE_ID, 'crannogPart') === 'bridge_gate_wall');
      if (!hasGateWall) toAddWalls.push(makeBridgeGateWall());
      const oldGateTiles = Array.from(sc.tiles || []).filter(t => t.getFlag?.(MODULE_ID, 'crannogBridgeGate')).map(t => t.id);
      if (oldGateTiles.length) await sc.deleteEmbeddedDocuments('Tile', oldGateTiles);
      await sc.createEmbeddedDocuments('Tile', [makeBridgeGateTile(false)]);
    } else if (ck === 'crannog_3') {
      // Sostituisce tutti i muri dei menhir con i nuovi Terrain Walls sagomati (senza toccare le luci personalizzate!)
      const oldMenhirWalls = Array.from(sc.walls || [])
        .filter(w => !!w.getFlag?.(MODULE_ID, 'menhirIndex'))
        .map(w => w.id);
      if (oldMenhirWalls.length) await sc.deleteEmbeddedDocuments('Wall', oldMenhirWalls);
      toAddWalls.push(...spec.walls.filter(w => !!w.flags?.[MODULE_ID]?.menhirIndex));
      // Spegni le luci runiche violette (lascia intatti i tuoi 10 bracieri personalizzati!)
      const runeLights = Array.from(sc.lights || []).filter(l => l.getFlag?.(MODULE_ID, 'wwLightGroup') === 'crannog_runes');
      if (runeLights.length) {
        await sc.updateEmbeddedDocuments('AmbientLight', runeLights.map(l => ({ _id: l.id, hidden: true })));
      }
    }
    if (toAddWalls.length) await sc.createEmbeddedDocuments('Wall', toAddWalls);
  }

  // 3. Ferma FX persistenti del rituale/focolare
  if (hasSequencer()) {
    await globalThis.Sequencer.EffectManager.endEffects({ name: 'ww_crannog_runes_fx' });
    await globalThis.Sequencer.EffectManager.endEffects({ name: 'ww_crannog_hearth_fx' });
  }
  ui.notifications?.info('Scena riparata! Tutti i danni rimossi e muri ripristinati (luci e token preservati).');
  renderConsoleBody();
}

async function prepareWulverHiddenOnAltar() {
  const sc = canvas?.scene;
  if (!sc) {
    ui.notifications?.warn('Apri prima la Scena 3 (Cerchio di Menhir).');
    return;
  }
  const wulverSpec = {
    Name: 'Il Wulver (Guardiano del Crannog)',
    OriginalName: 'Wulver',
    Size: 'Media',
    Type: 'Mostruosità (licantropo antico cosciente), Neutrale Buono',
    AC: 15,
    HP: '82 (11d8 + 33)',
    Speed: '12 m',
    STR: 18, DEX: 16, CON: 16, INT: 13, WIS: 16, CHA: 14,
    Challenge: '5',
    Traits: [{ name: 'Guardiano del Crannog', desc: 'Alleato del party rivelato sull\'Altare dei Menhir.' }],
    Actions: [
      { name: 'Multiattacco', desc: '2 attacchi Artigli/Morso (+7, 1d8+4) oppure sostituisce 1 attacco con Fiamma degli Hinkypunk.' },
      { name: 'Linfa dei Menhir (Ricarica 5-6)', desc: 'Recupera 2 PF per ogni Menhir ancora integro (fino a +16 PF).' },
    ],
    BonusActions: [
      { name: 'Fiamma degli Hinkypunk', desc: 'Scaglia la fiamma viola di un braciere acceso entro 18 m (2d6+2 fuoco/forza, spegne il braciere).' },
      { name: 'Ululato Protettivo (2/Combattimento)', desc: 'Fino a 3 alleati entro 9 m ottengono +6 PF temp e vantaggio al prossimo tiro.' },
    ],
  };
  const { origImg, tokenImg } = await resolveMonsterArtPath(wulverSpec);
  let folder = Array.from(game.folders || []).find(f => f.type === 'Actor' && f.name === 'Bestiario W&W');
  if (!folder) folder = await Folder.create({ name: 'Bestiario W&W', type: 'Actor', color: '#7f1d1d' });
  let actor = Array.from(game.actors || []).find(a => a.type === 'npc' && norm(a.name).includes('wulver'));
  const displayAlways = globalThis.CONST?.TOKEN_DISPLAY_MODES?.ALWAYS ?? 50;
  if (!actor) {
    actor = await Actor.create({
      name: wulverSpec.Name,
      type: 'npc',
      img: origImg,
      folder: folder?.id || null,
      system: {
        attributes: { hp: { value: 82, max: 82, temp: 0 }, ac: { flat: 15, calc: 'flat' }, movement: { walk: 40, units: 'ft' } },
        abilities: { str: { value: 18 }, dex: { value: 16 }, con: { value: 16 }, int: { value: 13 }, wis: { value: 16 }, cha: { value: 14 } },
        details: { cr: 5, biography: { value: buildMonsterBioHtml(wulverSpec) } },
      },
      prototypeToken: {
        name: 'Il Wulver',
        actorLink: true,
        disposition: 1,
        displayName: displayAlways,
        displayBars: displayAlways,
        bar1: { attribute: 'attributes.hp' },
        width: 1,
        height: 1,
        texture: { src: tokenImg },
      },
    });
  }
  const existing = Array.from(sc.tokens || []).find(t => norm(t.name).includes('wulver'));
  if (existing) {
    await existing.update({ x: 1110, y: 525, hidden: true, 'texture.src': tokenImg });
  } else if (actor) {
    const td = await actor.getTokenDocument({ x: 1110, y: 525, hidden: true, name: 'Il Wulver' });
    const obj = td.toObject();
    obj.texture = { ...(obj.texture || {}), src: tokenImg };
    await sc.createEmbeddedDocuments('Token', [obj]);
  }
  ui.notifications?.info('Il Wulver è ora NASCOSTO sull\'Altare! Premi "Rituale Evocazione (Altare)" per rivelarlo!');
}

async function runCrannogAltarSummonRitual() {
  const sc = canvas?.scene;
  if (!sc) return;
  const altar = { x: 1148, y: 562 };
  const braziers = Array.from(sc.lights || [])
    .filter(l => l.getFlag?.(MODULE_ID, 'wwLightGroup') === 'crannog_menhir')
    .map(l => ({ x: l.x, y: l.y }));
  const sources = braziers.length ? braziers : [
    { x: 636, y: 434 }, { x: 636, y: 692 }, { x: 1032, y: 290 }, { x: 1262, y: 290 },
    { x: 1424, y: 452 }, { x: 1424, y: 676 }, { x: 1262, y: 834 }, { x: 1032, y: 834 },
    { x: 870, y: 676 }, { x: 870, y: 452 },
  ];

  ui.notifications?.info('Rituale dell\'Altare avviato: le fiammelle violette convergono dai bracieri...');

  if (hasSequencer()) {
    const missileFile = pickFirstValidFile([
      'jb2a.magic_missile.purple',
      'jb2a.energy_strands.range.standard.purple.01',
      'jb2a.eldritch_blast.purple',
    ]);
    const burstFile = pickFirstValidFile([
      'jb2a.explosion.02.purple',
      'jb2a.explosion.02.blue',
      'jb2a.impact.010.purple',
    ]);
    const vortexFile = pickFirstValidFile([
      'jb2a.magic_signs.circle.02.divination.complete.purple',
      'jb2a.magic_signs.circle.02.divination.complete.blue',
    ]);

    const seq = new globalThis.Sequence();
    // 1. 10 fiammelle violette partono dai bracieri sacri verso l'Altare
    sources.forEach((src, i) => {
      if (missileFile) {
        seq.effect()
          .file(missileFile)
          .atLocation(src)
          .stretchTo(altar)
          .tint('#c084fc')
          .scale(0.85)
          .delay(i * 110)
          .origin(EFFECT_ORIGIN);
      }
    });
    // 2. Convergenza + esplosione arcana violetta sull'Altare
    if (burstFile) {
      seq.effect()
        .file(burstFile)
        .atLocation(altar)
        .scale(2.1)
        .tint('#c084fc')
        .delay(sources.length * 110 + 450)
        .origin(EFFECT_ORIGIN);
    }
    if (vortexFile) {
      seq.effect()
        .file(vortexFile)
        .atLocation(altar)
        .scale(1.5)
        .tint('#a855f7')
        .opacity(0.65)
        .duration(4500)
        .fadeIn(300)
        .fadeOut(800)
        .delay(sources.length * 110 + 350)
        .origin(EFFECT_ORIGIN);
    }
    seq.play();
  }

  // 3. Al picco dell'esplosione (~1.6s): terremoto + accendi rune violette + rivela token nascosto sull'Altare!
  setTimeout(async () => {
    triggerSceneFx('quake');
    // Accendi le rune violette se ancora spente
    const existingRuneTiles = Array.from(sc.tiles || []).filter(t => t.getFlag?.(MODULE_ID, 'crannogRuneTile'));
    if (!existingRuneTiles.length) {
      await toggleCrannogVioletRunes();
    }
    // Rivela qualsiasi token nascosto posizionato sopra o vicino all'Altare (entro 220 px)
    const hiddenNearAltar = Array.from(sc.tokens || []).filter(td => {
      if (!td.hidden) return false;
      const cx = td.x + ((td.width || 1) * (canvas.grid?.size || 75)) / 2;
      const cy = td.y + ((td.height || 1) * (canvas.grid?.size || 75)) / 2;
      return Math.hypot(cx - altar.x, cy - altar.y) <= 240;
    });
    if (hiddenNearAltar.length) {
      await sc.updateEmbeddedDocuments('Token', hiddenNearAltar.map(td => ({ _id: td.id, hidden: false })));
      ui.notifications?.info(`Evocato sull'Altare: ${hiddenNearAltar.map(t => t.name).join(', ')}!`);
    } else {
      ui.notifications?.info('Rituale completato! (Suggerimento: posiziona il token del Boss sull\'Altare come "Nascosto" prima del rituale per farlo apparire al lampo viola.)');
    }
  }, sources.length * 110 + 550);
}

function openRebuildCrannogDialog() {
  if (typeof globalThis.Dialog !== 'function') {
    createOrUpdateCrannogScenes();
    return;
  }
  new globalThis.Dialog({
    title: 'Ricreare le 3 Scene del Crannog?',
    content: '<p style="font-size:12px"><b>Attenzione:</b> questa azione elimina e ricrea da zero tutte e 3 le scene (perdendo luci personalizzate o token posizionati).<br><br>Se vuoi solo togliere i tile di distruzione e ripristinare i muri mantenendo le tue luci, usa invece <b>Ripara Scena</b>!</p>',
    buttons: {
      yes: { icon: '<i class="fas fa-sync"></i>', label: 'Ricrea da zero', callback: () => createOrUpdateCrannogScenes() },
      no: { icon: '<i class="fas fa-times"></i>', label: 'Annulla' },
    },
    default: 'no',
  }).render(true);
}

async function createOrUpdateCrannogScenes() {
  ui.notifications?.info('Generazione delle 3 Scene del Crannog di Loch Ness...');
  try {
    let folder = Array.from(game.folders || []).find(f => f.type === 'Scene' && f.name === 'Crannog di Loch Ness');
    if (!folder) {
      folder = await Folder.create({ name: 'Crannog di Loch Ness', type: 'Scene', color: '#1e3a4c' });
    }
    const specs = getCrannogSceneSpecs();
    let createdCount = 0;
    for (const sp of specs) {
      const existing = Array.from(game.scenes || []).find(s => s.getFlag?.(MODULE_ID, 'crannogKey') === sp.key || s.name === sp.name);
      if (existing) {
        await existing.delete();
      }
      await Scene.create({
        name: sp.name,
        folder: folder?.id || null,
        navigation: true,
        width: 2000,
        height: 1125,
        padding: 0,
        backgroundColor: '#0e1d24',
        background: { src: sp.img },
        grid: { type: 1, size: 75, distance: 1.5, units: 'm', color: '#000000', alpha: 0.16 },
        tokenVision: true,
        fogExploration: true,
        globalLight: false,
        darkness: 0.65,
        walls: sp.walls,
        lights: sp.lights,
        tiles: sp.tiles,
        flags: {
          [MODULE_ID]: { crannogKey: sp.key },
        },
      });
      createdCount++;
    }
    ui.notifications?.info(`Pronte ${createdCount}/3 Scene nella cartella "Crannog di Loch Ness" (26×15, muri, luci e Better Roofs)!`);
    renderConsoleBody();
  } catch (e) {
    console.error(`[${MODULE_ID}] Errore creazione scene Crannog:`, e);
    ui.notifications?.error('Errore creazione scene Crannog (controlla F12).');
  }
}

async function toggleCrannogLightGroup(groupName, { fxName = null, fxPoint = null, fxFile = null, fxTint = null, fxScale = 2.2 } = {}) {
  const sc = canvas?.scene;
  if (!sc) return;
  const lights = Array.from(sc.lights || []).filter(l => l.getFlag?.(MODULE_ID, 'wwLightGroup') === groupName);
  if (!lights.length) {
    ui.notifications?.warn('Nessuna luce di questo gruppo trovata nella scena attuale.');
    return;
  }
  const anyVisible = lights.some(l => !l.hidden);
  const nextHidden = anyVisible; // se almeno una è accesa, spegni tutte; altrimenti accendi tutte!

  // Accensione sequenziale in senso orario per i 10 Bracieri Sacri del Cerchio di Menhir
  if (groupName === 'crannog_menhir' && !nextHidden) {
    const cx = 1148;
    const cy = 562;
    const cwAngle = (l) => ((Math.atan2(l.y - cy, l.x - cx) + Math.PI / 2) + Math.PI * 2) % (Math.PI * 2);
    const ordered = [...lights].sort((a, b) => cwAngle(a) - cwAngle(b));
    const flareFile = hasSequencer()
      ? pickFirstValidFile(['jb2a.explosion.01.orange', 'jb2a.impact.010.orange', 'jb2a.fireball.explosion.orange'])
      : null;

    if (hasSequencer()) {
      new globalThis.Sequence()
        .sound().file(`modules/${MODULE_ID}/sounds/incendio.ogg`).volume(0.38)
        .play();
    }

    for (let i = 0; i < ordered.length; i++) {
      const l = ordered[i];
      if (flareFile && hasSequencer()) {
        new globalThis.Sequence()
          .effect()
          .file(flareFile)
          .atLocation({ x: l.x, y: l.y })
          .scale(0.26)
          .opacity(0.62)
          .tint('#c084fc')
          .origin(EFFECT_ORIGIN)
          .play();
      }
      await l.update({ hidden: false });
      if (i < ordered.length - 1) {
        await new Promise(r => setTimeout(r, 175));
      }
    }
    ui.notifications?.info(`I ${ordered.length} Bracieri Sacri divampano in senso orario!`);
    renderConsoleBody();
    return;
  }

  await sc.updateEmbeddedDocuments('AmbientLight', lights.map(l => ({ _id: l.id, hidden: nextHidden })));

  if (fxName && hasSequencer()) {
    await globalThis.Sequencer.EffectManager.endEffects({ name: fxName });
    if (!nextHidden && fxPoint) {
      const f = pickFirstValidFile(fxFile);
      if (f) {
        const ef = new globalThis.Sequence().effect().file(f).atLocation(fxPoint).scale(fxScale).persist(true).name(fxName).origin(EFFECT_ORIGIN);
        if (fxTint) ef.tint(fxTint);
        ef.play();
      }
    }
  }
  ui.notifications?.info(nextHidden ? `Luci spente (${lights.length}).` : `Luci accese (${lights.length})!`);
  renderConsoleBody();
}

// =========================================================
// Feature 9: Fiamme Violette Animate sui Bracieri + Luci Smart Fisiche (Hue / Webhook)
// =========================================================
const BRAZIER_GROUPS = new Set(['crannog_molo', 'crannog_villaggio', 'crannog_menhir']);

function isBrazierLightDoc(lightDoc) {
  if (!lightDoc) return false;
  return BRAZIER_GROUPS.has(lightDoc.getFlag?.(MODULE_ID, 'wwLightGroup'));
}

function hasActiveBrazierFlames() {
  if (!hasSequencer()) return false;
  try {
    const effs = globalThis.Sequencer.EffectManager.getEffects({ origin: EFFECT_ORIGIN }) || [];
    return effs.some(e => String(e?.data?.name || e?.name || '').startsWith('ww_brazier_flame_'));
  } catch {
    return !!state.brazierFlamesOn;
  }
}

async function syncSingleBrazierFlame(lightDoc, { forceOn = false } = {}) {
  if (!hasSequencer() || !lightDoc) return;
  const fxName = `ww_brazier_flame_${lightDoc.id}`;
  await globalThis.Sequencer.EffectManager.endEffects({ name: fxName });
  if (lightDoc.hidden) return;
  if (!forceOn && !state.brazierFlamesOn && !hasActiveBrazierFlames()) return;
  const flameFile = pickFirstValidFile([
    'jb2a.flaming_sphere.200px.purple',
    'jb2a.flaming_sphere.purple',
  ]);
  if (!flameFile) return;
  new globalThis.Sequence()
    .effect()
    .file(flameFile)
    .atLocation({ x: lightDoc.x, y: lightDoc.y })
    .size(38)
    .opacity(0.95)
    .persist(true)
    .name(fxName)
    .origin(EFFECT_ORIGIN)
    .play();
}

async function syncAllBrazierFlames(sc = canvas?.scene, { wantOn = false } = {}) {
  if (!hasSequencer() || !sc) return;
  // Rimuovi prima eventuali fiamme orfane di questa scena
  const effs = globalThis.Sequencer.EffectManager.getEffects({ origin: EFFECT_ORIGIN }) || [];
  for (const e of effs) {
    const nm = String(e?.data?.name || e?.name || '');
    if (nm.startsWith('ww_brazier_flame_')) {
      await globalThis.Sequencer.EffectManager.endEffects({ name: nm });
    }
  }
  if (!wantOn) return;
  const braziers = Array.from(sc.lights || []).filter(isBrazierLightDoc);
  for (const l of braziers) {
    if (!l.hidden) await syncSingleBrazierFlame(l, { forceOn: true });
  }
}

const CRANNOG_PROPS_DIR = `modules/${MODULE_ID}/assets/props`;

const CRANNOG_PROPS = {
  chest_fisher: { label: 'Baule Pescatore', file: 'baule_pescatore_chiuso.webp', w: 96, h: 76, chestKind: 'pescatore' },
  chest_celtic: { label: 'Baule Celtico', file: 'baule_celtico_chiuso.webp', w: 96, h: 79, chestKind: 'celtico' },
  boat_full: { label: 'Barca Intera', file: 'barca_intera.webp', w: 230, h: 106 },
  boat_wreck: { label: 'Carcassa Barca', file: 'barca_carcassa.webp', w: 230, h: 102 },
  barrel_fish: { label: 'Barile Pesce', file: 'barile_pesce.webp', w: 66, h: 68 },
  barrel_empty: { label: 'Barile Vuoto', file: 'barile_vuoto.webp', w: 66, h: 68 },
  crate_lantern: { label: 'Cassa Lanterna', file: 'cassa_lanterna.webp', w: 78, h: 64 },
};

function buildPropWallsForTile(td) {
  if (!td?.id) return [];
  const padX = Math.max(4, Math.round((td.width || 60) * 0.1));
  const padY = Math.max(4, Math.round((td.height || 60) * 0.1));
  const x1 = Math.round(td.x + padX);
  const y1 = Math.round(td.y + padY);
  const x2 = Math.round(td.x + (td.width || 60) - padX);
  const y2 = Math.round(td.y + (td.height || 60) - padY);
  const poly = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
  // Terrain walls (sight: 10, light: 10) così l'oggetto resta visibile ma blocca luce e proietta ombre!
  return buildPolygonWalls(poly, {
    move: 20,
    sight: 10,
    light: 10,
    sound: 20,
    flags: { [MODULE_ID]: { propTileId: td.id } },
  });
}

async function syncPropWalls(td, sc = td?.parent || canvas?.scene) {
  if (!sc || !td?.id || !td.getFlag?.(MODULE_ID, 'isCrannogProp')) return;
  const oldIds = Array.from(sc.walls || [])
    .filter(w => w.getFlag?.(MODULE_ID, 'propTileId') === td.id)
    .map(w => w.id);
  if (oldIds.length) await sc.deleteEmbeddedDocuments('Wall', oldIds);
  const walls = buildPropWallsForTile(td);
  if (walls.length) await sc.createEmbeddedDocuments('Wall', walls);
}

async function setSceneFogLevel(level) {
  const lvl = Math.max(0, Math.min(10, parseInt(level, 10) || 0));
  state.fogLevel = lvl;
  state.fogActive = lvl > 0;
  if (!hasSequencer()) {
    ui.notifications?.warn('Sequencer + JB2A necessari per la nebbia.');
    return;
  }
  await globalThis.Sequencer.EffectManager.endEffects({ name: 'ww_scene_fog' });
  if (lvl === 0) {
    renderConsoleBody();
    return;
  }
  const fogFile = pickFirstValidFile(['jb2a.ambient_fog.001.loop.small.white', 'jb2a.fog_cloud.01.white']);
  if (!fogFile || !canvas?.dimensions) return;
  const r = canvas.dimensions.sceneRect;
  const cx = r.x + r.width / 2;
  const cy = r.y + r.height / 2;
  const bankPoints = [
    { x: cx, y: cy },
    { x: r.x + r.width * 0.25, y: r.y + r.height * 0.35 },
    { x: r.x + r.width * 0.75, y: r.y + r.height * 0.65 },
    { x: r.x + r.width * 0.75, y: r.y + r.height * 0.32 },
    { x: r.x + r.width * 0.25, y: r.y + r.height * 0.68 },
    { x: r.x + r.width * 0.5, y: r.y + r.height * 0.22 },
    { x: r.x + r.width * 0.5, y: r.y + r.height * 0.78 },
    { x: r.x + r.width * 0.15, y: cy },
    { x: r.x + r.width * 0.85, y: cy },
  ];
  const count = Math.min(bankPoints.length, Math.max(1, Math.ceil((lvl / 10) * bankPoints.length)));
  const opacity = +(0.08 + (lvl / 10) * 0.78).toFixed(2);
  const scale = +(2.0 + (lvl / 10) * 1.6).toFixed(2);

  const seq = new globalThis.Sequence();
  for (let i = 0; i < count; i++) {
    seq.effect()
      .file(fogFile)
      .atLocation(bankPoints[i])
      .scale(scale)
      .opacity(opacity)
      .persist(true)
      .fadeIn(700)
      .fadeOut(700)
      .name('ww_scene_fog')
      .origin(EFFECT_ORIGIN);
  }
  seq.play();
  renderConsoleBody();
}

function getCurrentMoloBrazierPattern(sc = canvas?.scene) {
  if (!sc) return {};
  const moloLights = Array.from(sc.lights || []).filter(l => l.getFlag?.(MODULE_ID, 'wwLightGroup') === 'crannog_molo');
  const pattern = {};
  for (const b of CRANNOG_MOLO_BRAZIERS) {
    const l = moloLights.find(x => x.getFlag?.(MODULE_ID, 'brazierKey') === b.key || Math.hypot(x.x - b.x, x.y - b.y) < 80);
    pattern[b.key] = l ? !l.hidden : false;
  }
  return pattern;
}

async function saveMoloPuzzleSolution() {
  const sc = canvas?.scene;
  if (!sc || sc.getFlag?.(MODULE_ID, 'crannogKey') !== 'crannog_1') return;
  const pattern = getCurrentMoloBrazierPattern(sc);
  await game.settings.set(MODULE_ID, 'moloPuzzleSolution', JSON.stringify(pattern));
  const onNames = CRANNOG_MOLO_BRAZIERS.filter(b => pattern[b.key]).map(b => b.label);
  ui.notifications?.info(`Combinazione segreta salvata! Accesi: ${onNames.length ? onNames.join(', ') : 'nessuno (tutti spenti)'}.`);
  renderConsoleBody();
}

async function checkMoloPuzzleSolved(sc = canvas?.scene) {
  if (!sc || sc.getFlag?.(MODULE_ID, 'crannogKey') !== 'crannog_1') return;
  const raw = String(getSetting('moloPuzzleSolution') || '').trim();
  if (!raw) return;
  let solution;
  try { solution = JSON.parse(raw); } catch { return; }
  const gateTile = Array.from(sc.tiles || []).find(t => t.getFlag?.(MODULE_ID, 'crannogBridgeGate'));
  if (!gateTile || gateTile.getFlag?.(MODULE_ID, 'gateOpen')) return; // già aperto!

  const current = getCurrentMoloBrazierPattern(sc);
  const allMatch = CRANNOG_MOLO_BRAZIERS.every(b => !!current[b.key] === !!solution[b.key]);
  if (allMatch) {
    ui.notifications?.info('Combinazione segreta completata! Il Cancello del Ponte si spalanca!');
    await toggleCrannogBridgeGate();
  }
}

async function triggerRevelioMoloBraziers(originPos, revelioFile, tint = '#fde047') {
  const sc = canvas?.scene;
  if (!sc || sc.getFlag?.(MODULE_ID, 'crannogKey') !== 'crannog_1' || !hasSequencer()) return;
  const raw = String(getSetting('moloPuzzleSolution') || '').trim();
  if (!raw) {
    ui.notifications?.warn('Revelio lanciato sul Molo, ma nessuna combinazione segreta è salvata (premi "Salva Sol." in Regia).');
    return;
  }
  let solution;
  try { solution = JSON.parse(raw); } catch { return; }

  const moloLights = Array.from(sc.lights || []).filter(l => l.getFlag?.(MODULE_ID, 'wwLightGroup') === 'crannog_molo');
  const correctPoints = [];
  for (const b of CRANNOG_MOLO_BRAZIERS) {
    if (!solution[b.key]) continue;
    const l = moloLights.find(x => x.getFlag?.(MODULE_ID, 'brazierKey') === b.key || Math.hypot(x.x - b.x, x.y - b.y) < 80);
    correctPoints.push({
      label: b.label,
      x: l ? l.x : b.x,
      y: l ? l.y : b.y,
    });
  }
  if (!correctPoints.length) return;

  const waveFile = revelioFile || pickFirstValidFile(['jb2a.detect_magic.circle.blue', 'jb2a.swirling_sparkles.01.blue']);
  if (!waveFile) return;

  const ox = originPos?.center?.x ?? originPos?.x ?? 1000;
  const oy = originPos?.center?.y ?? originPos?.y ?? 560;
  const seq = new globalThis.Sequence();

  for (const pt of correctPoints) {
    const dist = Math.hypot(pt.x - ox, pt.y - oy);
    const delayMs = Math.round(240 + Math.min(900, (dist / 700) * 480));
    seq.effect()
      .file(waveFile)
      .atLocation({ x: pt.x, y: pt.y })
      .delay(delayMs)
      .scale(0.24)
      .opacity(0.42)
      .tint(tint)
      .duration(1100)
      .fadeIn(140)
      .fadeOut(380)
      .origin(EFFECT_ORIGIN);
  }
  seq.play();
}

async function placeCrannogProp(propKey) {
  const sc = canvas?.scene;
  const spec = CRANNOG_PROPS[propKey];
  if (!sc || !spec) return;
  const pt = await pickCanvasPoint(`Piazza ${spec.label}: clicca il punto sulla mappa (ESC annulla)`);
  if (!pt) return;
  const flags = { [MODULE_ID]: { isCrannogProp: true, propKey } };
  if (spec.chestKind) {
    flags[MODULE_ID].chestKind = spec.chestKind;
    flags[MODULE_ID].chestOpen = false;
  }
  const [created] = await sc.createEmbeddedDocuments('Tile', [{
    x: Math.round(pt.x - spec.w / 2),
    y: Math.round(pt.y - spec.h / 2),
    width: spec.w,
    height: spec.h,
    overhead: false,
    z: 35,
    texture: { src: `${CRANNOG_PROPS_DIR}/${spec.file}` },
    flags,
  }]);
  if (created) {
    await syncPropWalls(created, sc);
    if (propKey === 'crate_lantern') {
      await ensureLanternCrateLight(created, sc);
    }
  }
  ui.notifications?.info(propKey === 'crate_lantern'
    ? 'Piazzata Cassa con Lanterna! Accendi la sua luce (o premi Apri/Chiudi Baule) per generare la luce dorata e spalancarla automaticamente.'
    : `Piazzato ${spec.label} con muri blocca-luce! (Spostando il Tile si spostano anche i suoi muri.)`);
}

function getLanternLightPos(td) {
  return {
    x: Math.round(td.x + td.width * 0.80),
    y: Math.round(td.y + td.height * 0.35),
  };
}

async function ensureLanternCrateLight(td, sc = td?.parent || canvas?.scene) {
  if (!td || !sc) return null;
  const existing = Array.from(sc.lights || []).find(l => l.getFlag?.(MODULE_ID, 'lanternCrateTileId') === td.id);
  const pos = getLanternLightPos(td);
  if (existing) {
    if (existing.x !== pos.x || existing.y !== pos.y) {
      await existing.update({ x: pos.x, y: pos.y });
    }
    return existing;
  }
  const [created] = await sc.createEmbeddedDocuments('AmbientLight', [{
    x: pos.x,
    y: pos.y,
    hidden: true,
    config: {
      dim: 16,
      bright: 8,
      color: '#ffbe3d',
      alpha: 0.52,
      angle: 360,
      attenuation: 0.5,
      luminosity: 0.55,
      animation: { type: 'torch', speed: 4, intensity: 4 },
    },
    flags: {
      [MODULE_ID]: {
        isLanternCrateLight: true,
        lanternCrateTileId: td.id,
      },
    },
  }]);
  return created || null;
}

async function syncLanternCrateFromLight(lightDoc) {
  const sc = lightDoc?.parent || canvas?.scene;
  const tileId = lightDoc?.getFlag?.(MODULE_ID, 'lanternCrateTileId');
  if (!sc || !tileId) return;
  const td = sc.tiles?.get?.(tileId);
  if (!td) return;
  const isLit = !lightDoc.hidden;
  const center = { x: td.x + td.width / 2, y: td.y + td.height / 2 };

  if (isLit) {
    // 1) Accende la lanterna sulla cassa chiusa
    await td.update({
      'texture.src': `${CRANNOG_PROPS_DIR}/cassa_lanterna_accesa.png`,
      [`flags.${MODULE_ID}.lanternLit`]: true,
    });
    if (hasSequencer()) {
      const f = pickFirstValidFile(['jb2a.glint.yellow.many', 'jb2a.twinkling_stars.points04.orange']);
      const seq = new globalThis.Sequence();
      seq.sound().file(`modules/${MODULE_ID}/sounds/default_charm.ogg`).volume(0.7);
      if (f) {
        seq.effect()
          .file(f)
          .atLocation(getLanternLightPos(td))
          .scale(0.6)
          .tint('#fde047')
          .origin(EFFECT_ORIGIN);
      }
      seq.play();
    }
    // 2) Dopo 550 ms la serratura magica scatta e la cassa si spalanca
    await new Promise(r => setTimeout(r, 550));
    const latestLight = sc.lights?.get?.(lightDoc.id);
    if (!latestLight || latestLight.hidden) return;
    await td.update({
      'texture.src': `${CRANNOG_PROPS_DIR}/cassa_lanterna_aperta.png`,
      [`flags.${MODULE_ID}.chestOpen`]: true,
      [`flags.${MODULE_ID}.lanternLit`]: true,
    });
    if (hasSequencer()) {
      const f2 = pickFirstValidFile(['jb2a.twinkling_stars.points04.orange', 'jb2a.glint.yellow.many']);
      if (f2) {
        new globalThis.Sequence()
          .effect()
          .file(f2)
          .atLocation(center)
          .scale(0.85)
          .tint('#ffbe3d')
          .origin(EFFECT_ORIGIN)
          .play();
      }
    }
    await ChatMessage.create({
      speaker: { alias: 'Crannog di Loch Ness' },
      content: '<div class="ww-chat-card"><div class="ww-cc-title">Cassa con Lanterna Aperta</div><div class="ww-cc-meta">La lanterna risplende di una calda luce dorata: la serratura incantata scatta e il coperchio della cassa si spalanca!</div></div>',
    });
    ui.notifications?.info('Luce dorata accesa: la Cassa con Lanterna si e spalancata!');
  } else {
    // Spenta: richiude e spegne la lanterna
    await td.update({
      'texture.src': `${CRANNOG_PROPS_DIR}/cassa_lanterna.webp`,
      [`flags.${MODULE_ID}.chestOpen`]: false,
      [`flags.${MODULE_ID}.lanternLit`]: false,
    });
    ui.notifications?.info('Lanterna spenta: la Cassa con Lanterna si richiude.');
  }
}

async function toggleSelectedChest() {
  const sc = canvas?.scene;
  if (!sc) return;
  const isInteractiveChest = (d) => !!(d?.getFlag?.(MODULE_ID, 'chestKind') || d?.getFlag?.(MODULE_ID, 'propKey') === 'crate_lantern');
  const ctrl = (canvas?.tiles?.controlled || []).map(t => t.document).filter(isInteractiveChest);
  let targets = ctrl;
  if (!targets.length) {
    const allChests = Array.from(sc.tiles || []).filter(isInteractiveChest);
    if (allChests.length === 1) {
      targets = allChests;
    } else if (allChests.length > 1) {
      const selTok = canvas?.tokens?.controlled?.[0];
      if (selTok) {
        allChests.sort((a, b) => Math.hypot(a.x - selTok.center.x, a.y - selTok.center.y) - Math.hypot(b.x - selTok.center.x, b.y - selTok.center.y));
        targets = [allChests[0]];
      } else {
        ui.notifications?.warn('Seleziona il baule/cassa (strumento Tile) oppure un token vicino, poi premi Apri/Chiudi.');
        return;
      }
    } else {
      ui.notifications?.warn('Nessun baule o cassa piazzato in questa scena.');
      return;
    }
  }
  for (const td of targets) {
    if (td.getFlag?.(MODULE_ID, 'propKey') === 'crate_lantern') {
      const light = await ensureLanternCrateLight(td, sc);
      if (light) {
        await light.update({ hidden: !light.hidden });
      }
      continue;
    }
    const kind = td.getFlag(MODULE_ID, 'chestKind');
    const nextOpen = !td.getFlag(MODULE_ID, 'chestOpen');
    await td.update({
      'texture.src': `${CRANNOG_PROPS_DIR}/baule_${kind}_${nextOpen ? 'aperto' : 'chiuso'}.webp`,
      [`flags.${MODULE_ID}.chestOpen`]: nextOpen,
    });
    if (nextOpen && hasSequencer()) {
      const f = pickFirstValidFile(['jb2a.glint.yellow.many', 'jb2a.twinkling_stars.points04.orange']);
      if (f) {
        new globalThis.Sequence()
          .effect()
          .file(f)
          .atLocation({ x: td.x + td.width / 2, y: td.y + td.height / 2 })
          .scale(0.65)
          .tint('#fde047')
          .origin(EFFECT_ORIGIN)
          .play();
      }
    }
    ui.notifications?.info(nextOpen ? `Baule (${kind}) APERTO!` : `Baule (${kind}) chiuso.`);
  }
}

async function placeCustomLoopFx(kind) {
  if (!hasSequencer()) {
    ui.notifications?.warn('Sequencer + JB2A necessari.');
    return;
  }
  const labels = {
    fireflies: 'Lucciole / Hinkypunk',
    chimney: 'Fumo Comignolo',
    flame_orange: 'Fiamma Arancione',
    flame_purple: 'Fiamma Viola',
  };
  const pt = await pickCanvasPoint(`Piazza ${labels[kind] || 'FX'}: clicca il punto sulla mappa (ESC annulla)`);
  if (!pt) return;

  const fxName = `ww_placed_fx_${Date.now()}`;
  const seq = new globalThis.Sequence();

  if (kind === 'fireflies') {
    const f = pickFirstValidFile(['jb2a.fireflies.many.01.green', 'jb2a.fireflies.few.01.green']);
    if (!f) return;
    seq.effect().file(f).atLocation(pt).scale(0.85).tint('#93c5fd').opacity(0.9).persist(true).fadeIn(500).fadeOut(500).name(fxName).origin(EFFECT_ORIGIN);
  } else if (kind === 'chimney') {
    const f = pickFirstValidFile(['jb2a.smoke.plumes_loop.01.grey', 'jb2a.ambient_fog.001.loop.small.white']);
    if (!f) return;
    seq.effect().file(f).atLocation(pt).scale(0.45).opacity(0.68).persist(true).fadeIn(600).fadeOut(600).name(fxName).origin(EFFECT_ORIGIN);
  } else if (kind === 'flame_orange') {
    const f = pickFirstValidFile(['jb2a.flaming_sphere.200px.orange.02', 'jb2a.flaming_sphere.200px.orange.01']);
    if (!f) return;
    seq.effect().file(f).atLocation(pt).size(42).opacity(0.95).persist(true).name(fxName).origin(EFFECT_ORIGIN);
  } else if (kind === 'flame_purple') {
    const f = pickFirstValidFile(['jb2a.flaming_sphere.200px.purple', 'jb2a.flaming_sphere.purple']);
    if (!f) return;
    seq.effect().file(f).atLocation(pt).size(38).opacity(0.95).persist(true).name(fxName).origin(EFFECT_ORIGIN);
  }

  seq.play();
  state.placedFxStack.push(fxName);
  ui.notifications?.info(`Piazzato ${labels[kind]} sulla mappa!`);
}

async function undoLastPlacedFx() {
  if (!hasSequencer()) return;
  const last = state.placedFxStack.pop();
  if (!last) {
    ui.notifications?.info('Nessun FX piazzato da rimuovere.');
    return;
  }
  await globalThis.Sequencer.EffectManager.endEffects({ name: last });
  ui.notifications?.info('Ultimo FX piazzato rimosso.');
}

async function toggleCrannogBrazierFlames() {
  if (!hasSequencer()) {
    ui.notifications?.warn('Sequencer + JB2A necessari per le fiamme animate.');
    return;
  }
  const currentlyOn = state.brazierFlamesOn || hasActiveBrazierFlames();
  state.brazierFlamesOn = !currentlyOn;
  await syncAllBrazierFlames(canvas?.scene, { wantOn: state.brazierFlamesOn });
  ui.notifications?.info(state.brazierFlamesOn
    ? 'Fiamme violette animate ACCESE su tutti i bracieri (collegate alle sorgenti di luce!).'
    : 'Fiamme violette animate rimosse dai bracieri.');
  renderConsoleBody();
}

async function triggerSmartRoomLights(turnOn) {
  const on = !!turnOn;
  // 1. Philips Hue Bridge locale (API REST sulla tua Wi-Fi)
  const hueIp = String(getSetting('hueBridgeIp') || '').trim().replace(/\/+$/, '');
  const hueKey = String(getSetting('hueApiKey') || '').trim();
  const hueGroup = String(getSetting('hueGroupId') || '0').trim() || '0';
  if (hueIp && hueKey) {
    const base = /^https?:\/\//i.test(hueIp) ? hueIp : `http://${hueIp}`;
    fetch(`${base}/api/${encodeURIComponent(hueKey)}/groups/${encodeURIComponent(hueGroup)}/action`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ on }),
    }).catch(e => console.warn(`[${MODULE_ID}] Errore Philips Hue:`, e));
  }
  // 2. Webhook generico (Presa Smart / Shelly / Home Assistant / IFTTT / Alexa Voice Monkey)
  const whUrl = String(getSetting(on ? 'smartLightsOnUrl' : 'smartLightsOffUrl') || '').trim();
  if (whUrl && /^https?:\/\//i.test(whUrl)) {
    const method = whUrl.includes('?') ? 'GET' : 'POST';
    fetch(whUrl, { method, mode: 'no-cors' })
      .catch(e => console.warn(`[${MODULE_ID}] Errore Webhook Luci Smart:`, e));
  }
}

async function toggleCrannogBridgeGate() {
  const sc = canvas?.scene;
  if (!sc) return;
  const gateTile = Array.from(sc.tiles || []).find(t => t.getFlag?.(MODULE_ID, 'crannogBridgeGate'));
  const currentlyOpen = !!(gateTile?.getFlag?.(MODULE_ID, 'gateOpen'));
  const nextOpen = !currentlyOpen;

  if (gateTile) {
    await gateTile.update({
      'texture.src': `${CRANNOG_MAPS_DIR}/${nextOpen ? 'gate_open.png' : 'gate_closed.png'}`,
      [`flags.${MODULE_ID}.gateOpen`]: nextOpen,
    });
  } else {
    await sc.createEmbeddedDocuments('Tile', [makeBridgeGateTile(nextOpen)]);
  }

  const gateWallIds = Array.from(sc.walls || [])
    .filter(w => w.getFlag?.(MODULE_ID, 'crannogPart') === 'bridge_gate_wall')
    .map(w => w.id);

  if (nextOpen) {
    if (gateWallIds.length) await sc.deleteEmbeddedDocuments('Wall', gateWallIds);
    if (hasSequencer()) {
      const f = pickFirstValidFile(['jb2a.particles.outward.greenyellow.01', 'jb2a.glint.yellow.many']);
      if (f) {
        new globalThis.Sequence().effect().file(f).atLocation({ x: 1594, y: 500 }).scale(1.2).tint('#c084fc').origin(EFFECT_ORIGIN).play();
      }
    }
    ui.notifications?.info('Cancello del ponte APERTO! Il party può attraversare.');
  } else {
    if (!gateWallIds.length) await sc.createEmbeddedDocuments('Wall', [makeBridgeGateWall()]);
    ui.notifications?.info('Cancello del ponte CHIUSO e bloccato.');
  }
  renderConsoleBody();
}

async function toggleSingleMoloBrazier(brazierKey) {
  const sc = canvas?.scene;
  if (!sc) return;
  const spec = CRANNOG_MOLO_BRAZIERS.find(b => b.key === brazierKey);
  if (!spec) return;
  const lights = Array.from(sc.lights || []);
  let target = lights.find(l => l.getFlag?.(MODULE_ID, 'brazierKey') === brazierKey);
  if (!target) {
    // Fallback per scene già create prima della v1.11.0: trova il braciere più vicino alle coordinate
    const candidates = lights.filter(l => l.getFlag?.(MODULE_ID, 'wwLightGroup') === 'crannog_molo');
    candidates.sort((a, b) => Math.hypot(a.x - spec.x, a.y - spec.y) - Math.hypot(b.x - spec.x, b.y - spec.y));
    if (candidates[0] && Math.hypot(candidates[0].x - spec.x, candidates[0].y - spec.y) < 90) {
      target = candidates[0];
    }
  }
  if (!target) {
    ui.notifications?.warn(`Braciere "${spec.label}" non trovato nella scena.`);
    return;
  }
  await target.update({ hidden: !target.hidden });
  renderConsoleBody();
}

async function toggleCrannogRoofs() {
  const sc = canvas?.scene;
  if (!sc) return;
  const roofs = Array.from(sc.tiles || []).filter(t => t.getFlag?.(MODULE_ID, 'isCrannogRoof'));
  if (!roofs.length) return;
  const anyFullVisible = roofs.some(t => !t.hidden && (t.alpha ?? 1) >= 0.95);
  if (anyFullVisible) {
    // Nascondi i tetti
    await sc.updateEmbeddedDocuments('Tile', roofs.map(t => ({ _id: t.id, hidden: true })));
    ui.notifications?.info('Tetti delle 3 capanne nascosti.');
  } else {
    // Ripristina i tetti a opacita completa 100% (resetta alpha + occlusione + refresh canvas)
    await sc.updateEmbeddedDocuments('Tile', roofs.map(t => ({
      _id: t.id,
      hidden: false,
      alpha: 1,
      'occlusion.mode': 1,
      'occlusion.alpha': 0,
    })));
    // Forza aggiornamento visivo immediato dei mesh e dell'occlusione (evita tetti rimasti semitrasparenti)
    for (const td of roofs) {
      const obj = canvas?.tiles?.get?.(td.id);
      if (obj) {
        obj.occluded = false;
        if (obj.mesh) obj.mesh.alpha = 1;
        obj.renderFlags?.set?.({ refreshState: true, refreshMesh: true });
      }
    }
    canvas?.perception?.update?.({ refreshVision: true, refreshOcclusion: true }, true);
    ui.notifications?.info('Tetti delle 3 capanne ripristinati a opacità completa (100%).');
  }
  renderConsoleBody();
}

async function cloneSelectedLightToCrannogBraziers() {
  const sc = canvas?.scene;
  if (!sc) return;
  const controlled = canvas?.lighting?.controlled || [];
  let refDoc = controlled[0]?.document || null;
  if (!refDoc && state.lastEditedLightId) {
    refDoc = sc.lights?.get?.(state.lastEditedLightId) || null;
  }
  if (!refDoc && canvas?.lighting?.hover?.document) {
    refDoc = canvas.lighting.hover.document;
  }
  if (!refDoc) {
    ui.notifications?.warn('Modifica prima una luce (doppio click su un braciere → Aggiorna), poi clicca Clona Luce!');
    return;
  }
  const refCfg = foundry.utils.deepClone(refDoc.config?.toObject ? refDoc.config.toObject() : refDoc.config);
  const brazierGroups = new Set(['crannog_molo', 'crannog_villaggio', 'crannog_menhir']);
  let totalUpdated = 0;
  let scenesUpdated = 0;

  for (const scene of Array.from(game.scenes || [])) {
    const ck = scene.getFlag?.(MODULE_ID, 'crannogKey') || '';
    if (!['crannog_1', 'crannog_2', 'crannog_3'].includes(ck)) continue;
    const targets = Array.from(scene.lights || []).filter(l =>
      l.id !== refDoc.id && brazierGroups.has(l.getFlag?.(MODULE_ID, 'wwLightGroup'))
    );
    if (!targets.length) continue;
    await scene.updateEmbeddedDocuments('AmbientLight', targets.map(l => ({
      _id: l.id,
      config: foundry.utils.deepClone(refCfg),
      hidden: refDoc.hidden,
    })));
    totalUpdated += targets.length;
    scenesUpdated++;
  }
  if (!totalUpdated) {
    ui.notifications?.warn('Nessun braciere trovato nelle 3 scene del Crannog.');
    return;
  }
  ui.notifications?.info(`Luce clonata su ${totalUpdated} bracieri in tutte e ${scenesUpdated} le scene del Crannog!`);
}

async function toggleCrannogVioletRunes() {
  const sc = canvas?.scene;
  if (!sc) return;
  const runeLights = Array.from(sc.lights || []).filter(l => l.getFlag?.(MODULE_ID, 'wwLightGroup') === 'crannog_runes');
  const existingRuneTiles = Array.from(sc.tiles || []).filter(t => t.getFlag?.(MODULE_ID, 'crannogRuneTile'));
  const currentlyOn = existingRuneTiles.length > 0 || runeLights.some(l => !l.hidden);

  if (currentlyOn) {
    if (runeLights.length) {
      await sc.updateEmbeddedDocuments('AmbientLight', runeLights.map(l => ({ _id: l.id, hidden: true })));
    }
    if (existingRuneTiles.length) {
      await sc.deleteEmbeddedDocuments('Tile', existingRuneTiles.map(t => t.id));
    }
    if (hasSequencer()) {
      await globalThis.Sequencer.EffectManager.endEffects({ name: 'ww_crannog_runes_fx' });
    }
    ui.notifications?.info('Rune violette dei Menhir spente.');
  } else {
    const newTiles = [];
    const lightUpdates = [];
    for (const mh of CRANNOG_MENHIRS) {
      const stillStanding = Array.from(sc.walls || []).some(w => w.getFlag?.(MODULE_ID, 'menhirIndex') === mh.idx);
      if (!stillStanding) continue;
      newTiles.push({
        x: mh.x - 80,
        y: mh.y - 80,
        width: 160,
        height: 160,
        overhead: false,
        z: 18,
        texture: { src: `${CRANNOG_MAPS_DIR}/rune_3_menhir_${mh.idx}.png` },
        flags: { [MODULE_ID]: { crannogRuneTile: true, menhirIndex: mh.idx } },
      });
      const l = runeLights.find(x => x.getFlag?.(MODULE_ID, 'menhirIndex') === mh.idx);
      if (l) lightUpdates.push({ _id: l.id, hidden: false });
    }
    const altarCracked = Array.from(sc.tiles || []).some(t => t.getFlag?.(MODULE_ID, 'crannogDmg') === 'altar_crack');
    if (!altarCracked) {
      newTiles.push({
        x: 1020,
        y: 470,
        width: 260,
        height: 190,
        overhead: false,
        z: 18,
        texture: { src: `${CRANNOG_MAPS_DIR}/rune_3_altar.png` },
        flags: { [MODULE_ID]: { crannogRuneTile: true, isAltarRune: true } },
      });
      const al = runeLights.find(x => x.getFlag?.(MODULE_ID, 'isAltarRune'));
      if (al) lightUpdates.push({ _id: al.id, hidden: false });
    }
    if (newTiles.length) await sc.createEmbeddedDocuments('Tile', newTiles);
    if (lightUpdates.length) await sc.updateEmbeddedDocuments('AmbientLight', lightUpdates);
    if (hasSequencer()) {
      const f = pickFirstValidFile(['jb2a.magic_signs.circle.02.divination.complete.purple', 'jb2a.magic_signs.circle.02.divination.complete.blue']);
      if (f) {
        new globalThis.Sequence()
          .effect()
          .file(f)
          .atLocation({ x: 1148, y: 562 })
          .scale(1.45)
          .tint('#c084fc')
          .opacity(0.55)
          .persist(true)
          .name('ww_crannog_runes_fx')
          .origin(EFFECT_ORIGIN)
          .play();
      }
    }
    ui.notifications?.info('Rune violette dei Menhir RISVEGLIATE!');
  }
  renderConsoleBody();
}

async function triggerCrannogDestruction(action) {
  const sc = canvas?.scene;
  if (!sc) return;

  const dropExactTile = async (x, y, w, h, fileName, tag) => {
    const existing = Array.from(sc.tiles || []).find(t => t.getFlag?.(MODULE_ID, 'crannogDmg') === tag);
    if (existing) return existing;
    const [created] = await sc.createEmbeddedDocuments('Tile', [{
      x: Math.round(x),
      y: Math.round(y),
      width: Math.round(w),
      height: Math.round(h),
      overhead: false,
      z: 22,
      texture: { src: `${CRANNOG_MAPS_DIR}/${fileName}` },
      flags: { [MODULE_ID]: { crannogDmg: tag } },
    }]);
    return created;
  };

  const boomFx = async (x, y, candidates, tint = null, scale = 1.6) => {
    triggerSceneFx('quake');
    if (!hasSequencer()) return;
    const f = pickFirstValidFile(candidates);
    if (!f) return;
    const ef = new globalThis.Sequence().effect().file(f).atLocation({ x, y }).scale(scale).origin(EFFECT_ORIGIN);
    if (tint) ef.tint(tint);
    await ef.play();
  };

  if (action === 'bridge_collapse') {
    await dropExactTile(780, 400, 300, 350, 'dmg_1_bridge.png', 'bridge_collapse');
    await boomFx(930, 575, ['jb2a.explosion.01.orange', 'jb2a.impact.ground_crack.orange.01'], '#7dd3fc', 1.4);
    ui.notifications?.info('Crollo della passerella centrale! Si apre l\'acqua del Loch Ness.');
  } else if (action === 'palisade_breach') {
    const wIds = Array.from(sc.walls || []).filter(w => w.getFlag?.(MODULE_ID, 'crannogPart') === 'palisade_gate').map(w => w.id);
    if (wIds.length) await sc.deleteEmbeddedDocuments('Wall', wIds);
    await dropExactTile(1020, 360, 220, 420, 'dmg_1_palisade.png', 'palisade_breach');
    await boomFx(1110, 560, ['jb2a.explosion.01.orange', 'jb2a.impact.010.orange'], null, 1.5);
    ui.notifications?.info('Palizzata sfondata! Linea di vista e passaggio aperti.');
  } else if (action === 'tower_collapse') {
    const wIds = Array.from(sc.walls || []).filter(w => w.getFlag?.(MODULE_ID, 'crannogPart') === 'watchtower').map(w => w.id);
    if (wIds.length) await sc.deleteEmbeddedDocuments('Wall', wIds);
    await dropExactTile(1010, 80, 310, 320, 'dmg_1_tower.png', 'tower_collapse');
    await boomFx(1156, 200, ['jb2a.explosion.01.orange', 'jb2a.impact.ground_crack.orange.01'], null, 1.7);
    ui.notifications?.info('Torretta di avvistamento crollata!');
  } else if (action === 'bridge_right') {
    await dropExactTile(1560, 310, 440, 410, 'dmg_bridge_right.png', 'bridge_right');
    await boomFx(1780, 515, ['jb2a.explosion.01.orange', 'jb2a.impact.ground_crack.orange.01'], '#7dd3fc', 1.5);
    ui.notifications?.info('Ponte di collegamento destro crollato nel lago!');
  } else if (action === 'bridge_left') {
    await dropExactTile(0, 440, 430, 430, 'dmg_bridge_left.png', 'bridge_left');
    await boomFx(215, 650, ['jb2a.explosion.01.orange', 'jb2a.impact.ground_crack.orange.01'], '#7dd3fc', 1.5);
    ui.notifications?.info('Ponte di collegamento sinistro crollato nel lago!');
  } else if (action === 'stilt_collapse') {
    await dropExactTile(1470, 680, 330, 440, 'dmg_2_stilt.png', 'stilt_collapse');
    await boomFx(1620, 880, ['jb2a.explosion.01.orange', 'jb2a.impact.010.blue'], '#7dd3fc', 1.5);
    ui.notifications?.info('Palafitta da pesca crollata nel lago!');
  } else if (action === 'hearth_blast') {
    await dropExactTile(790, 380, 400, 370, 'dmg_2_hearth.png', 'hearth_blast');
    await boomFx(992, 560, ['jb2a.explosion.01.orange', 'jb2a.fireball.explosion.orange'], null, 1.8);
    ui.notifications?.info('Esplosione del Grande Focolare!');
  } else if (action === 'bridge_stone') {
    await dropExactTile(170, 370, 290, 440, 'dmg_3_bridge.png', 'bridge_stone');
    await boomFx(315, 565, ['jb2a.explosion.01.orange', 'jb2a.impact.ground_crack.orange.01'], '#94a3b8', 1.5);
    ui.notifications?.info('Ponte di pietra crollato nel Loch Ness!');
  } else if (action === 'menhir_next' || /^menhir_(\d+)$/.test(action)) {
    const mMatch = /^menhir_(\d+)$/.exec(action);
    let target = null;
    if (mMatch) {
      const idx = Number(mMatch[1]);
      target = CRANNOG_MENHIRS.find(mh => mh.idx === idx) || null;
      const alreadyDown = target && !Array.from(sc.walls || []).some(w => w.getFlag?.(MODULE_ID, 'menhirIndex') === target.idx);
      if (alreadyDown) {
        ui.notifications?.info(`Menhir #${target.idx} (${target.label}) è già crollato!`);
        return;
      }
    } else {
      for (const mh of CRANNOG_MENHIRS) {
        const hasWalls = Array.from(sc.walls || []).some(w => w.getFlag?.(MODULE_ID, 'menhirIndex') === mh.idx);
        if (hasWalls) { target = mh; break; }
      }
    }
    if (!target) {
      ui.notifications?.info('Tutti gli 8 Menhir sono già stati abbattuti!');
      return;
    }
    const wIds = Array.from(sc.walls || []).filter(w => w.getFlag?.(MODULE_ID, 'menhirIndex') === target.idx).map(w => w.id);
    if (wIds.length) await sc.deleteEmbeddedDocuments('Wall', wIds);
    const lIds = Array.from(sc.lights || []).filter(l => l.getFlag?.(MODULE_ID, 'menhirIndex') === target.idx).map(l => l.id);
    if (lIds.length) await sc.updateEmbeddedDocuments('AmbientLight', lIds.map(id => ({ _id: id, hidden: true })));
    const rTileIds = Array.from(sc.tiles || []).filter(t => t.getFlag?.(MODULE_ID, 'crannogRuneTile') && t.getFlag?.(MODULE_ID, 'menhirIndex') === target.idx).map(t => t.id);
    if (rTileIds.length) await sc.deleteEmbeddedDocuments('Tile', rTileIds);
    await dropExactTile(target.x - 95, target.y - 95, 190, 190, `dmg_3_menhir_${target.idx}.png`, `menhir_${target.idx}`);
    await boomFx(target.x, target.y, ['jb2a.impact.ground_crack.orange.01', 'jb2a.explosion.01.orange'], '#94a3b8', 1.4);
    const leftCount = countIntactMenhirs(sc);
    // Braccatore dei Menhir: +10 PF temporanei a Garmun per ogni Menhir abbattuto
    const garmunTok = (canvas.tokens?.placeables || []).find(t => {
      const tn = norm(`${t.name || ''} ${t.actor?.name || ''}`);
      return tn.includes('garmun') || tn.includes('dante') || t.actor?.getFlag?.(MODULE_ID, 'wwBoss') === 'garmun';
    });
    let garmunNote = '';
    if (garmunTok?.actor) {
      const curTemp = Number(garmunTok.actor.system?.attributes?.hp?.temp) || 0;
      await garmunTok.actor.update({ 'system.attributes.hp.temp': curTemp + 10 });
      garmunNote = ` Garmun ottiene +10 PF temporanei (tot. ${curTemp + 10}t).`;
    }
    ui.notifications?.info(`Menhir #${target.idx} (${target.label}) abbattuto! Restano ${leftCount}/8 Menhir.${garmunNote}`);
    if (leftCount === 0) {
      await ChatMessage.create({
        speaker: { alias: 'Crannog di Loch Ness' },
        content: '<div class="ww-chat-card"><div class="ww-cc-title">Tutti gli 8 Menhir sono crollati!</div><div class="ww-cc-meta">Il cerchio sacro e infranto: l\'Incanto di Luna e ormai alla portata di Garmun!</div></div>',
      });
    }
  } else if (action === 'altar_crack') {
    const alIds = Array.from(sc.lights || []).filter(l => l.getFlag?.(MODULE_ID, 'isAltarRune')).map(l => l.id);
    if (alIds.length) await sc.updateEmbeddedDocuments('AmbientLight', alIds.map(id => ({ _id: id, hidden: true })));
    const arTileIds = Array.from(sc.tiles || []).filter(t => t.getFlag?.(MODULE_ID, 'isAltarRune')).map(t => t.id);
    if (arTileIds.length) await sc.deleteEmbeddedDocuments('Tile', arTileIds);
    await dropExactTile(1010, 460, 280, 220, 'dmg_3_altar.png', 'altar_crack');
    await boomFx(1148, 562, ['jb2a.explosion.02.purple', 'jb2a.explosion.02.blue'], '#c084fc', 1.8);
    ui.notifications?.info('L\'Altare Centrale si spacca in due!');
  }
  renderConsoleBody();
}

// =========================================================
// Feature 2: Combat / Turn Tracker Sync + Anello di Turno TV
// =========================================================
async function updateTurnRing(combat) {
  if (!hasSequencer()) return;
  try {
    await globalThis.Sequencer.EffectManager.endEffects({ name: 'ww_turn_ring' });
    if (!combat?.started) return;
    const tok = combat.combatant?.token?.object || (combat.combatant?.actor && findTokenByCharacter(combat.combatant.name));
    const file = pickFirstValidFile(['jb2a.token_border.circle.spinning.blue.001']);
    if (tok && file) {
      new globalThis.Sequence()
        .effect()
        .file(file)
        .attachTo(tok)
        .scaleToObject(1.45)
        .tint('#ffd97d')
        .opacity(0.75)
        .persist(true)
        .fadeIn(200)
        .fadeOut(250)
        .name('ww_turn_ring')
        .origin(EFFECT_ORIGIN)
        .play();
    }
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore anello turno:`, e);
  }
}

async function pushCombatState(combat = game.combat) {
  if (!game.user?.isGM || getSetting('syncCombat') === false) return;
  const { dbUrl, room } = getDbConfig();
  if (!dbUrl || !room) return;

  await updateTurnRing(combat);

  const active = !!(combat && combat.started);
  const currentComb = active ? combat.combatant : null;
  const currentPid = currentComb ? (getPlayerIdForActor(currentComb.actor) || getPlayerIdForName(currentComb.name)) : null;

  const order = active
    ? Array.from(combat.turns || []).map(c => ({
        name: c.name || c.actor?.name || 'Combattente',
        playerId: getPlayerIdForActor(c.actor) || getPlayerIdForName(c.name) || '',
        init: typeof c.initiative === 'number' ? c.initiative : null,
        active: c.id === currentComb?.id,
        defeated: !!c.isDefeated,
      }))
    : [];

  const payload = {
    active,
    round: active ? (combat.round || 1) : 0,
    turn: active ? (combat.turn ?? 0) : 0,
    current: currentComb ? {
      name: currentComb.name || currentComb.actor?.name || '',
      playerId: currentPid || '',
      isNpc: !currentPid,
    } : null,
    order,
    updatedAt: Date.now(),
  };

  try {
    await fetch(`${dbUrl}/ww_table/${encodeURIComponent(room)}/combat.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore sync combat:`, e);
  }
}

// =========================================================
// Feature 4: Cerchio / Cono di Gittata Istantaneo sulla TV
// =========================================================
async function showRangePreview(ping) {
  if (!ping || !canvas?.ready) return;
  const tok = findTokenByCharacter(ping.character) || (ping.playerId && findTokenForPlayer(ping.playerId));
  if (!tok) {
    ui.notifications?.info(`Gittata ${ping.name}: ${ping.meters} m (token di ${ping.character} non in scena).`);
    return;
  }
  const meters = Math.max(1.5, Math.min(60, Number(ping.meters) || 9));
  const radiusSquares = meters / 1.5;
  const diameterSquares = radiusSquares * 2;
  const isCone = ping.shape === 'cone';

  pingToken(tok);

  if (hasSequencer()) {
    const seq = new globalThis.Sequence();
    if (isCone) {
      const coneFile = pickFirstValidFile(['jb2a.detect_magic.cone.blue.30ft', 'jb2a.template_cone_5e.001.001.purplered']);
      if (coneFile) {
        seq.effect()
          .file(coneFile)
          .atLocation(tok)
          .size(radiusSquares, { gridUnits: true })
          .tint('#ffd97d')
          .opacity(0.48)
          .duration(4000)
          .fadeIn(200)
          .fadeOut(600)
          .origin(EFFECT_ORIGIN);
      }
    } else {
      const ringFile = pickFirstValidFile(['jb2a.token_border.circle.static.blue.001', 'jb2a.magic_signs.circle.02.divination.complete.blue']);
      if (ringFile) {
        seq.effect()
          .file(ringFile)
          .atLocation(tok)
          .size(diameterSquares, { gridUnits: true })
          .tint('#ffd97d')
          .opacity(0.55)
          .duration(4000)
          .fadeIn(200)
          .fadeOut(600)
          .origin(EFFECT_ORIGIN);
      }
    }
    await seq.play();
  }
  ui.notifications?.info(`Gittata ${ping.name} (${ping.character}): ${meters} m (${Math.round(radiusSquares)} quadretti).`);
}

// =========================================================
// Feature 5: Regia Finale (Luci Scena, Handout TV, Atmosfera)
// =========================================================
async function setSceneDarkness(level) {
  if (!canvas?.scene) {
    ui.notifications?.warn('Nessuna scena attiva.');
    return;
  }
  await canvas.scene.update({ darkness: Math.max(0, Math.min(1, Number(level))) }, { animateDarkness: 1200 });
}

function showHandoutOnTV(imgPath, title = 'Handout') {
  broadcastOverlay({
    url: imgPath,
    isVideo: /\.(mp4|webm|ogg|mov)$/i.test(String(imgPath || '')),
    title,
    durationSec: Number(state.overlayDuration ?? 10),
    withAudio: !!state.overlayAudio,
  });
}

// =========================================================
// Fullscreen TV Media Overlay (Immagini & Video · Socket Sync)
// =========================================================
let wwSocket = null;
let overlayHideTimer = null;

function hideOverlayLocally() {
  clearTimeout(overlayHideTimer);
  overlayHideTimer = null;
  const el = document.getElementById('ww-tv-overlay');
  if (!el) return;
  el.classList.remove('visible');
  setTimeout(() => {
    const cur = document.getElementById('ww-tv-overlay');
    if (cur && !cur.classList.contains('visible')) {
      const vid = cur.querySelector('video');
      if (vid) { try { vid.pause(); } catch {} }
      cur.remove();
    }
  }, 420);
}

function showOverlayLocally({ url, isVideo = false, title = '', durationSec = 10, withAudio = true } = {}) {
  if (!url) return;
  clearTimeout(overlayHideTimer);
  overlayHideTimer = null;
  const old = document.getElementById('ww-tv-overlay');
  if (old) old.remove();

  const el = document.createElement('div');
  el.id = 'ww-tv-overlay';
  const muteAttr = (!withAudio || game.user?.isGM) ? 'muted' : '';
  const mediaHtml = isVideo
    ? `<video src="${esc(url)}" autoplay playsinline ${durationSec > 0 ? 'loop' : ''} ${muteAttr}></video>`
    : `<img src="${esc(url)}" alt="${esc(title || 'Overlay')}">`;
  el.innerHTML = `${mediaHtml}${title ? `<div class="ww-ov-cap">${esc(title)}</div>` : ''}`;
  document.body.appendChild(el);

  requestAnimationFrame(() => el.classList.add('visible'));

  if (isVideo) {
    const vid = el.querySelector('video');
    if (vid) {
      vid.play().catch(() => {
        vid.muted = true;
        vid.play().catch(() => {});
      });
      if (!durationSec || durationSec <= 0) {
        vid.onended = () => hideOverlayLocally();
      }
    }
  }

  if (durationSec > 0) {
    overlayHideTimer = setTimeout(() => hideOverlayLocally(), durationSec * 1000);
  }
}

function broadcastOverlay(payload) {
  if (wwSocket) {
    wwSocket.executeForEveryone('showOverlay', payload);
    return;
  }
  showOverlayLocally(payload);
  try {
    game.socket?.emit(`module.${MODULE_ID}`, { type: 'overlay', payload });
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore socket overlay:`, e);
  }
}

function broadcastHideOverlay() {
  if (wwSocket) {
    wwSocket.executeForEveryone('hideOverlay');
    return;
  }
  hideOverlayLocally();
  try {
    game.socket?.emit(`module.${MODULE_ID}`, { type: 'overlay_close' });
  } catch {}
}

async function uploadAndProjectMediaFile(file) {
  if (!file) return;
  const isVideo = file.type?.startsWith('video/') || /\.(mp4|webm|ogg|mov)$/i.test(file.name || '');
  const isImage = file.type?.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name || '');
  if (!isVideo && !isImage) {
    ui.notifications?.warn('Formato non supportato. Usa un\'immagine (.png, .jpg, .webp, .gif) o un video (.mp4, .webm).');
    return;
  }
  try {
    const safeName = `${Date.now()}_${String(file.name || 'media').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const renamed = new File([file], safeName, { type: file.type });
    const FP = globalThis.foundry?.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
    const res = await FP.upload('data', `modules/${MODULE_ID}/assets/handouts`, renamed, {}, { notify: false });
    const path = res?.path;
    if (!path) {
      ui.notifications?.error('Upload fallito su Foundry.');
      return;
    }
    const dur = Number(state.overlayDuration ?? 10);
    broadcastOverlay({
      url: path,
      isVideo,
      title: (state.overlayTitle || '').trim(),
      durationSec: dur,
      withAudio: !!state.overlayAudio,
    });
    ui.notifications?.info(`Proiettato su TV${dur > 0 ? ` per ${dur}s` : ' (manuale)'}: ${file.name}`);
  } catch (e) {
    console.error(`[${MODULE_ID}] Errore upload media overlay:`, e);
    ui.notifications?.error('Errore durante il caricamento del file (controlla F12).');
  }
}

async function triggerSceneFx(kind) {
  if (!hasSequencer() || !canvas?.ready) {
    ui.notifications?.warn('Sequencer o scena non disponibili.');
    return;
  }
  const rect = canvas.dimensions?.sceneRect;
  const pivot = canvas.stage?.pivot;
  const center = (pivot && Number.isFinite(pivot.x))
    ? { x: pivot.x, y: pivot.y }
    : (rect ? { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 } : { x: 1000, y: 1000 });

  if (kind === 'quake') {
    await new globalThis.Sequence()
      .canvasPan()
      .shake({ duration: 900, strength: 22, frequency: 24, fadeOutDuration: 350 })
      .play();
  } else if (kind === 'lightning') {
    const file = pickFirstValidFile(['jb2a.lightning_strike.blue', 'jb2a.call_lightning.high_res.blue']);
    const seq = new globalThis.Sequence();
    if (file) {
      seq.effect().file(file).atLocation(center).scale(1.6).origin(EFFECT_ORIGIN);
    }
    seq.canvasPan().shake({ duration: 450, strength: 16, frequency: 22 });
    await seq.play();
  } else if (kind === 'fog') {
    if (state.fogActive) {
      await globalThis.Sequencer.EffectManager.endEffects({ name: 'ww_scene_fog' });
      state.fogActive = false;
      ui.notifications?.info('Nebbia scenica rimossa.');
    } else {
      const file = pickFirstValidFile(['jb2a.ambient_fog.001.loop.large.white', 'jb2a.fog_cloud.01.white']);
      if (file) {
        new globalThis.Sequence()
          .effect()
          .file(file)
          .atLocation(center)
          .scale(3.0)
          .opacity(0.55)
          .persist(true)
          .fadeIn(800)
          .fadeOut(800)
          .name('ww_scene_fog')
          .origin(EFFECT_ORIGIN)
          .play();
        state.fogActive = true;
        ui.notifications?.info('Nebbia fitta attivata sulla TV.');
      }
    }
    if (state.tab === 'regia') renderConsoleBody();
  }
}

// =========================================================
// Token helpers & Mirino sulla mappa
// =========================================================
function findTokenByCharacter(characterName) {
  const tokens = (canvas?.tokens?.placeables || []).filter(t => !isSoulToken(t));
  if (!characterName || !tokens.length) return null;
  const q = norm(characterName);
  const first = q.split(/\s+/)[0];

  const pid = getPlayerIdForName(characterName);
  if (pid) {
    const byFlag = tokens.find(t => t.actor?.getFlag?.(MODULE_ID, 'playerId') === pid);
    if (byFlag) return byFlag;
  }
  // Garmun / Dante Ulimpi sono lo stesso Metamorfomagus
  if (q.includes('garmun') || q.includes('dante')) {
    const morphTok = tokens.find(t => {
      const tn = norm(`${t.name || ''} ${t.actor?.name || ''}`);
      return tn.includes('garmun') || tn.includes('dante') || t.actor?.getFlag?.(MODULE_ID, 'wwBoss') === 'garmun';
    });
    if (morphTok) return morphTok;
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

function findTokenAtPoint(pos) {
  if (!pos) return null;
  const tokens = canvas?.tokens?.placeables || [];
  // Preferisci token visibili e con sort più alto (es. Anima sopra il Corpo)
  const hits = tokens.filter(t => {
    if (!t.visible) return false;
    const x0 = t.x, y0 = t.y, x1 = t.x + t.w, y1 = t.y + t.h;
    return pos.x >= x0 && pos.x <= x1 && pos.y >= y0 && pos.y <= y1;
  });
  if (!hits.length) return null;
  hits.sort((a, b) => (b.document?.sort || 0) - (a.document?.sort || 0));
  return hits[0];
}

function pickCanvasPoint(label = 'Clicca su un token o sulla mappa per scegliere il bersaglio (ESC annulla)') {
  return new Promise((resolve) => {
    const board = document.getElementById('board');
    if (!canvas?.ready || !canvas.stage || !board) {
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
      window.removeEventListener('pointerdown', onDomDown, true);
      window.removeEventListener('keydown', onKey, true);
    };

    const onDomDown = (event) => {
      if (event.button !== 0) return;
      // Ignora click sulla Console GM
      if (event.target?.closest?.('#ww-gm-console, #ww-reopen-pill')) return;
      if (event.target !== board) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = board.getBoundingClientRect();
      const sx = event.clientX - rect.left;
      const sy = event.clientY - rect.top;
      const local = canvas.stage.toLocal(new globalThis.PIXI.Point(sx, sy));
      cleanup();
      if (!local) { resolve(null); return; }
      const hitTok = findTokenAtPoint(local);
      resolve(hitTok || { x: local.x, y: local.y });
    };

    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        cleanup();
        resolve(null);
      }
    };

    setTimeout(() => {
      window.addEventListener('pointerdown', onDomDown, true);
      window.addEventListener('keydown', onKey, true);
    }, 60);
  });
}

// =========================================================
// Esecuzione FX & Chat Card
// =========================================================
async function playActionFX(action, { missed = false, forceMode = 'auto' } = {}) {
  await loadFxMap();

  // Azioni speciali integrate: Deluminatore, Liuto di Beda, Lumos/Nox dinamico
  if (action.type === 'deluminator') {
    return runDeluminatorAction(action);
  }
  if (action.type === 'lute') {
    return runLuteAction(action);
  }
  if (action.type === 'violin') {
    return runViolinAction(action);
  }
  if (action.type === 'spell' && norm(action.name) === 'lumos/nox') {
    const casterTok = getCasterToken(action.character);
    if (casterTok) {
      await toggleLumosOnToken(casterTok);
      return true;
    }
  }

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
    if (action.type === 'spell' && norm(action.name) === 'revelio') {
      const originPos = caster?.center || point || null;
      triggerRevelioMoloBraziers(originPos, animFile, fx.tint || '#fde047');
    } else if (action.type === 'spell' && /^(ventus|wingardium leviosa|politio)$/.test(norm(action.name))) {
      if (canvas?.scene?.getFlag?.(MODULE_ID, 'crannogKey') === 'crannog_1') {
        const hasVane = Array.from(canvas.scene.tiles || []).some(t => t.getFlag?.(MODULE_ID, 'isWeathervane'));
        if (hasVane) triggerWeathervaneSpin(canvas.scene);
      }
    }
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
  clearTimeout(state.rollsReconnectTimer);
  state.rollsReconnectTimer = null;
  if (state.rollsSource) {
    try { state.rollsSource.close(); } catch {}
    state.rollsSource = null;
  }
  clearTimeout(state.pingsReconnectTimer);
  state.pingsReconnectTimer = null;
  if (state.pingsSource) {
    try { state.pingsSource.close(); } catch {}
    state.pingsSource = null;
  }
}

async function toggleGarmunMetamorph(targetForm = 'toggle') {
  if (!canvas?.scene) {
    ui.notifications?.warn('Apri prima una scena in Foundry.');
    return;
  }
  const DANTE_IMG = `modules/${MODULE_ID}/assets/tokens/dante_ulimpi_framed.png`;
  const GARMUN_IMG = `modules/${MODULE_ID}/assets/tokens/garmun_framed.png`;

  const findMorphToken = () => (canvas.tokens?.placeables || []).find(t => {
    const tn = norm(`${t.name || ''} ${t.actor?.name || ''}`);
    return tn.includes('garmun') || tn.includes('dante') || t.actor?.getFlag?.(MODULE_ID, 'wwBoss') === 'garmun';
  });

  let tok = findMorphToken();
  if (!tok) {
    // Evoca Dante Ulimpi pronto per la rivelazione
    let folder = Array.from(game.folders || []).find(f => f.type === 'Actor' && f.name === 'Bestiario W&W');
    if (!folder) {
      folder = await Folder.create({ name: 'Bestiario W&W', type: 'Actor', color: '#7f1d1d' });
    }
    let actor = Array.from(game.actors || []).find(a =>
      a.getFlag?.(MODULE_ID, 'wwBoss') === 'garmun' || norm(a.name).includes('garmun') || norm(a.name).includes('dante ulimpi')
    );
    const displayHover = globalThis.CONST?.TOKEN_DISPLAY_MODES?.HOVER ?? 30;
    const startAsGarmun = targetForm === 'garmun';
    const initName = startAsGarmun ? 'Garmun' : 'Dante Ulimpi';
    const initImg = startAsGarmun ? GARMUN_IMG : DANTE_IMG;
    if (!actor) {
      actor = await Actor.create({
        name: initName,
        type: 'npc',
        img: initImg,
        folder: folder?.id || null,
        flags: { [MODULE_ID]: { wwBoss: 'garmun', metamorphForm: startAsGarmun ? 'garmun' : 'dante' } },
        system: {
          attributes: {
            hp: { value: 148, max: 148, temp: 0 },
            ac: { flat: 15, calc: 'flat' },
            movement: { walk: 30, units: 'ft' },
          },
          details: { cr: 7 },
        },
        prototypeToken: {
          name: initName,
          texture: { src: initImg },
          width: 1,
          height: 1,
          disposition: startAsGarmun ? -1 : 0,
          displayName: displayHover,
          displayBars: displayHover,
          bar1: { attribute: 'attributes.hp' },
          actorLink: true,
        },
      });
    }
    const viewCenter = canvas.stage?.pivot || { x: (canvas.dimensions?.width || 1600) / 2, y: (canvas.dimensions?.height || 900) / 2 };
    const snapped = canvas.grid?.getSnappedPosition ? canvas.grid.getSnappedPosition(viewCenter.x, viewCenter.y) : { x: Math.round(viewCenter.x), y: Math.round(viewCenter.y) };
    const td = await actor.getTokenDocument({
      x: snapped.x,
      y: snapped.y,
      name: initName,
      texture: { src: initImg },
      disposition: startAsGarmun ? -1 : 0,
    });
    await canvas.scene.createEmbeddedDocuments('Token', [td.toObject()]);
    ui.notifications?.info(`${initName} evocato sulla mappa! Premi di nuovo Metamorfomagus per trasformarlo.`);
    return;
  }

  const curTex = String(tok.document.texture?.src || '');
  const currentlyDante = curTex.includes('dante_ulimpi') || norm(tok.name).includes('dante');
  let nextForm = targetForm === 'dante' || targetForm === 'garmun'
    ? targetForm
    : (currentlyDante ? 'garmun' : 'dante');

  const nextName = nextForm === 'garmun' ? 'Garmun' : 'Dante Ulimpi';
  const nextImg = nextForm === 'garmun' ? GARMUN_IMG : DANTE_IMG;
  const nextDisp = nextForm === 'garmun' ? -1 : 0;
  const pos = tok.center;

  if (hasSequencer()) {
    try {
      const seq = new globalThis.Sequence();
      const swirl = resolveFirstJB2A([
        'jb2a.swirling_sparkles.01.blue',
        'jb2a.detect_magic.circle.blue',
      ]);
      const burst = resolveFirstJB2A([
        'jb2a.explosion.01.orange',
        'jb2a.impact.010.orange',
        'jb2a.fireball.explosion.orange',
      ]);
      const mist = resolveFirstJB2A([
        'jb2a.fog_cloud.01.white',
        'jb2a.smoke.puff.centered.dark_black',
      ]);
      seq.sound()
        .file(`modules/${MODULE_ID}/sounds/default_transfiguration.ogg`)
        .volume(0.8);
      if (mist) {
        seq.effect()
          .file(mist)
          .atLocation(pos)
          .scale(0.55)
          .tint(nextForm === 'garmun' ? '#1e1b2e' : '#7f1d1d')
          .opacity(0.85)
          .duration(1400)
          .fadeIn(150)
          .fadeOut(450);
      }
      if (swirl) {
        seq.effect()
          .file(swirl)
          .atLocation(pos)
          .scaleToObject(2.2)
          .tint(nextForm === 'garmun' ? '#fb923c' : '#dc2626')
          .fadeIn(100)
          .fadeOut(350);
      }
      if (burst) {
        seq.effect()
          .file(burst)
          .atLocation(pos)
          .delay(380)
          .scale(0.65)
          .tint(nextForm === 'garmun' ? '#fb923c' : '#ef4444');
      }
      seq.play();
    } catch (e) {
      console.warn(`[${MODULE_ID}] Errore FX Metamorfomagus:`, e);
    }
  }

  // Scambia aspetto al picco del bagliore (420 ms)
  await new Promise(r => setTimeout(r, 420));
  try {
    await tok.document.update({
      name: nextName,
      'texture.src': nextImg,
      disposition: nextDisp,
    });
    if (tok.actor) {
      await tok.actor.update({
        name: nextName,
        img: nextImg,
        'prototypeToken.name': nextName,
        'prototypeToken.texture.src': nextImg,
        'prototypeToken.disposition': nextDisp,
        [`flags.${MODULE_ID}.wwBoss`]: 'garmun',
        [`flags.${MODULE_ID}.metamorphForm`]: nextForm,
      });
    }
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore aggiornamento token Metamorfomagus:`, e);
  }

  const msg = nextForm === 'garmun'
    ? 'Dante Ulimpi si avvolge in un turbine oscuro e arancione: le sue fattezze mutano, rivelando il volto incappucciato di Garmun!'
    : 'Un fremito magico attraversa Garmun: il suo aspetto torna quello di Dante Ulimpi.';
  await ChatMessage.create({
    speaker: { alias: nextName, token: tok.id },
    content: `<div class="ww-chat-card"><div class="ww-cc-title">Metamorfomagus · ${esc(nextName)}</div><div class="ww-cc-meta">${esc(msg)}</div></div>`,
  });
  ui.notifications?.info(`Metamorfomagus: token trasformato in ${nextName}.`);
}

function handleNewIncoming(id, item) {
  if (!item || typeof item !== 'object') return;
  const isFresh = state.initialLoaded && !state.queue.has(id);
  const isAutoBoss = !!(item.autoApprove || item.playerId === 'garmun' || /garmun|dante ulimpi/i.test(item.character || ''));
  if (isFresh && isAutoBoss) {
    // Esecuzione immediata senza conferma GM per la scheda di Garmun
    const action = { id, ...item };
    (async () => {
      try {
        await playActionFX(action, { missed: false });
        await postChatCard(action, { missed: false });
      } catch (e) {
        console.warn(`[${MODULE_ID}] Errore auto-esecuzione Garmun:`, e);
      } finally {
        await deleteQueueItem(id);
      }
    })();
    return;
  }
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
    connectRollsBridge(dbUrl, room);
    connectPingsBridge(dbUrl, room);
    pushCombatState(game.combat);
  } catch (e) {
    console.error(`[${MODULE_ID}] Errore EventSource:`, e);
    setStatus('err', 'Errore connessione');
  }
}

async function postPhoneRollToChat(id, roll) {
  if (!roll || typeof roll !== 'object') return;
  if (getSetting('syncPhoneRolls') !== false) {
    const alias = roll.character || roll.who || 'Giocatore';
    const badge = roll.crit
      ? ' <span style="color:#15803d;font-weight:700">· CRITICO!</span>'
      : roll.fail
        ? ' <span style="color:#b91c1c;font-weight:700">· FALLIMENTO!</span>'
        : '';
    const content = `
      <div class="ww-chat-card">
        <div class="ww-cc-title">${esc(roll.label || 'Tiro')}${badge}</div>
        <div class="ww-cc-meta" style="font-size:16px;font-weight:700;color:#5c3d0e;margin:2px 0">${esc(roll.total)}</div>
        <div class="ww-cc-meta">${esc(roll.detail || '')} <i>(dal Grimorio)</i></div>
      </div>
    `;
    try {
      await ChatMessage.create({ speaker: { alias }, content });
    } catch (e) {
      console.warn(`[${MODULE_ID}] Errore chat tiro telefono:`, e);
    }
  }
  const { dbUrl, room } = getDbConfig();
  if (dbUrl && room && id) {
    fetch(`${dbUrl}/ww_table/${encodeURIComponent(room)}/rolls/${encodeURIComponent(id)}.json`, { method: 'DELETE' }).catch(() => {});
  }
}

function connectRollsBridge(dbUrl, room) {
  clearTimeout(state.rollsReconnectTimer);
  state.rollsReconnectTimer = null;
  if (state.rollsSource) {
    try { state.rollsSource.close(); } catch {}
    state.rollsSource = null;
  }
  const url = `${dbUrl}/ww_table/${encodeURIComponent(room)}/rolls.json`;
  let loaded = false;
  try {
    const es = new EventSource(url);
    state.rollsSource = es;
    es.addEventListener('put', async (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        const path = msg.path || '/';
        const data = msg.data;
        if (path === '/') {
          loaded = true;
          return;
        }
        if (loaded && data && typeof data === 'object') {
          const id = path.replace(/^\/+/, '').split('/')[0];
          await postPhoneRollToChat(id, data);
        }
      } catch {}
    });
    es.addEventListener('error', () => {
      try { es.close(); } catch {}
      state.rollsSource = null;
      state.rollsReconnectTimer = setTimeout(() => {
        const cfg = getDbConfig();
        if (cfg.dbUrl && cfg.room) connectRollsBridge(cfg.dbUrl, cfg.room);
      }, 6000);
    });
  } catch {}
}

function connectPingsBridge(dbUrl, room) {
  clearTimeout(state.pingsReconnectTimer);
  state.pingsReconnectTimer = null;
  if (state.pingsSource) {
    try { state.pingsSource.close(); } catch {}
    state.pingsSource = null;
  }
  const url = `${dbUrl}/ww_table/${encodeURIComponent(room)}/pings.json`;
  let loaded = false;
  try {
    const es = new EventSource(url);
    state.pingsSource = es;
    es.addEventListener('put', async (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        const path = msg.path || '/';
        const data = msg.data;
        if (path === '/') {
          loaded = true;
          return;
        }
        if (loaded && data && typeof data === 'object') {
          const id = path.replace(/^\/+/, '').split('/')[0];
          if (data.type === 'range') {
            await showRangePreview(data);
          } else if (data.type === 'lumos' && data.knowsLumos) {
            const tok = (data.playerId && findTokenForPlayer(data.playerId)) || findTokenByCharacter(data.character);
            if (tok) {
              const isOn = await toggleLumosOnToken(tok);
              await postChatCard({
                type: 'spell',
                name: isOn ? 'Lumos' : 'Nox',
                sub: isOn ? 'Luce intensa 4,5 m · Luce fioca 9 m' : 'Luce della bacchetta spenta',
                character: data.character || tok.name,
                level: 0,
                school: 'Charm',
              });
            }
          } else if (data.type === 'deluminator') {
            await runDeluminatorAction(data);
            await postChatCard({
              type: 'action',
              category: 'Oggetto',
              name: data.name || 'Deluminatore',
              sub: data.sub || (data.mode === 'release' ? 'Rilascia luce' : 'Assorbi luce'),
              character: data.character || 'Robert Flint',
            });
          } else if (data.type === 'metamorph_garmun') {
            await toggleGarmunMetamorph(data.form || 'toggle');
          } else if (data.type === 'spawn_monster' && data.monster) {
            await spawnBestiaryMonster(data.monster, data.count || 1);
          }
          fetch(`${dbUrl}/ww_table/${encodeURIComponent(room)}/pings/${encodeURIComponent(id)}.json`, { method: 'DELETE' }).catch(() => {});
        }
      } catch {}
    });
    es.addEventListener('error', () => {
      try { es.close(); } catch {}
      state.pingsSource = null;
      state.pingsReconnectTimer = setTimeout(() => {
        const cfg = getDbConfig();
        if (cfg.dbUrl && cfg.room) connectPingsBridge(cfg.dbUrl, cfg.room);
      }, 6000);
    });
  } catch {}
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
    <div class="ww-btn-row" style="margin-top:0">
      <button class="ww-btn" style="flex:1" id="ww-p-longrest" title="Ripristina PF, condizioni e slot su tutto il party">Riposo Lungo Party</button>
      <button class="ww-btn" style="flex:1" id="ww-p-rebuild" title="Elimina i vecchi attori/token del party e crea i 6 nuovi Token Smart puliti">Rigenera 6 PG</button>
    </div>
    <button class="ww-btn block" id="ww-p-frame-all" style="margin-top:0" title="Applica subito la cornice tonda dorata con ritaglio volto a tutti i 6 token del Party">Incornicia 6 PG (Cornice Dorata)</button>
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
            <button class="ww-btn" data-p-act="link" title="Collega il token attualmente selezionato sulla mappa a ${esc(p.short)}">Collega</button>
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
  body.querySelector('#ww-p-longrest').onclick = () => openPartyLongRestDialog();
  body.querySelector('#ww-p-rebuild').onclick = () => openRebuildPartyDialog();
  body.querySelector('#ww-p-frame-all').onclick = () => framePartyTokens({ force: true });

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

function renderRegiaTab(body) {
  const darkPct = Math.round(((canvas?.scene?.darkness ?? 0) * 100));
  body.innerHTML = `
    <div class="ww-regia-sec">
      <div class="ww-regia-lbl">Illuminazione Scena (attuale: ${darkPct}% buio)</div>
      <div class="ww-btn-row">
        <button class="ww-btn" style="flex:1" data-dark="0">Giorno</button>
        <button class="ww-btn" style="flex:1" data-dark="0.5">Crepuscolo</button>
        <button class="ww-btn" style="flex:1" data-dark="0.85">Notte</button>
        <button class="ww-btn danger" style="flex:1" data-dark="1">Buio 100%</button>
      </div>
      <div class="ww-btn-row" style="margin-top:5px">
        <button class="ww-btn ${Array.from(canvas?.scene?.lights || []).some(l => l.getFlag?.(MODULE_ID, 'isMoonLight') && !l.hidden) ? 'primary' : ''}" style="flex:1" id="ww-r-moon" title="Accende o spegne una luce lunare lontana color argento-azzurro che illumina dolcemente la scena">Luna: ${Array.from(canvas?.scene?.lights || []).some(l => l.getFlag?.(MODULE_ID, 'isMoonLight') && !l.hidden) ? 'ACCESA' : 'Spenta'}</button>
        <button class="ww-btn" style="flex:1" id="ww-r-nox-all">Nox Globale</button>
      </div>
    </div>

    <div class="ww-regia-sec">
      <div class="ww-regia-lbl">Sovraimpressione Immagine / Video su TV</div>
      <div class="ww-dropzone" id="ww-dropzone">
        <b>Trascina qui immagine o video</b>
        <span>oppure clicca per scegliere (.png, .jpg, .webp, .gif, .mp4, .webm)</span>
        <input type="file" id="ww-drop-file" accept="image/*,video/*" style="display:none">
      </div>
      <div class="ww-btn-row" style="margin-top:4px">
        ${[
          [5, '5s'],
          [10, '10s'],
          [15, '15s'],
          [30, '30s'],
          [0, 'Manuale'],
        ].map(([sec, lbl]) => `<button class="ww-btn ${Number(state.overlayDuration) === sec ? 'primary' : ''}" style="flex:1" data-ov-dur="${sec}">${lbl}</button>`).join('')}
      </div>
      <div class="ww-grid2" style="margin-top:4px;align-items:end">
        <label class="ww-field">Didascalia (opzionale)
          <input id="ww-r-ovtitle" value="${esc(state.overlayTitle)}" placeholder="Lascia vuoto per nessuna">
        </label>
        <label style="display:flex;align-items:center;gap:5px;font-size:11px;color:#cfc4ad;padding-bottom:6px;cursor:pointer">
          <input type="checkbox" id="ww-r-ovaudio" ${state.overlayAudio ? 'checked' : ''}> Audio video su TV
        </label>
      </div>
      <button class="ww-btn danger block" id="ww-r-ovclose" style="margin-top:4px">Chiudi Sovraimpressione su TV</button>
    </div>

    <div class="ww-regia-sec">
      <div class="ww-regia-lbl">Crannog di Loch Ness · Scene &amp; Eventi</div>
      <div class="ww-btn-row" style="margin-bottom:5px">
        <button class="ww-btn primary" style="flex:1" id="ww-r-build-crannog" title="Crea o ricrea da zero le 3 scene del Crannog">Crea 3 Scene</button>
        <button class="ww-btn" style="flex:1" id="ww-r-repair-crannog" title="Rimuove i tile di distruzione e ripristina i muri senza toccare luci personalizzate né token">Ripara Scena</button>
      </div>
      <button class="ww-btn ${(state.brazierFlamesOn || hasActiveBrazierFlames()) ? 'primary' : ''} block" id="ww-r-brazier-flames" style="margin-bottom:5px" title="Aggiunge o rimuove le fiamme violette animate sopra tutti i bracieri accesi (si spengono automaticamente col Deluminatore!)">Fiamme Bracieri: ${(state.brazierFlamesOn || hasActiveBrazierFlames()) ? 'ON (Violette)' : 'Off'}</button>
      ${['crannog_1', 'crannog_2', 'crannog_3'].includes(canvas?.scene?.getFlag?.(MODULE_ID, 'crannogKey') || '') ? `
        <div class="ww-meta" style="margin:2px 0">Mostro di Loch Ness (Iniziativa 20):</div>
        <div class="ww-btn-row" style="margin-bottom:5px">
          <button class="ww-btn danger" style="flex:1" id="ww-n-tail" title="Codata distruttiva (TS DES CD 14, 2d8+3 + danneggia mappa)">Codata</button>
          <button class="ww-btn danger" style="flex:1" id="ww-n-bite" title="Morso + Afferrare (+7, 2d6+4, Afferrato CD 14)">Morso</button>
          <button class="ww-btn ${state.nessieFogActive ? 'primary' : ''}" style="flex:1" id="ww-n-fog" title="Sbuffo di nebbia fittissima (visibilità 3 m)">Nebbia: ${state.nessieFogActive ? 'ON' : 'Off'}</button>
        </div>` : ''}
      ${(() => {
        const cloneLightBtn = body.querySelector('#ww-c-clone-light');
  if (cloneLightBtn) cloneLightBtn.onclick = () => cloneSelectedLightToCrannogBraziers();

  const ck = canvas?.scene?.getFlag?.(MODULE_ID, 'crannogKey') || '';
        if (ck === 'crannog_1') {
          const gateTile = Array.from(canvas?.scene?.tiles || []).find(t => t.getFlag?.(MODULE_ID, 'crannogBridgeGate'));
          const gateOpen = !!(gateTile?.getFlag?.(MODULE_ID, 'gateOpen'));
          const moloLights = Array.from(canvas?.scene?.lights || []).filter(l => l.getFlag?.(MODULE_ID, 'wwLightGroup') === 'crannog_molo');
          return `
            <button class="ww-btn ${gateOpen ? 'primary' : ''} block" id="ww-c-gate" style="margin-bottom:4px">Cancello Ponte: ${gateOpen ? 'APERTO' : 'CHIUSO'}</button>
            <div class="ww-btn-row">
              <button class="ww-btn" style="flex:1" id="ww-c-lights">Torce Molo ON/Off</button>
              <button class="ww-btn" style="flex:1" id="ww-c-clone-light" title="Clona l'ultima luce modificata su tutti i bracieri di tutte e 3 le scene del Crannog">Clona Luce (3 Scene)</button>
            </div>
            <div class="ww-meta" style="margin-top:4px;margin-bottom:2px">Puzzle Luci (singoli bracieri):</div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-bottom:4px">
              ${CRANNOG_MOLO_BRAZIERS.map(b => {
                const l = moloLights.find(x => x.getFlag?.(MODULE_ID, 'brazierKey') === b.key || Math.hypot(x.x - b.x, x.y - b.y) < 70);
                const isOn = l ? !l.hidden : false;
                return `<button class="ww-btn ${isOn ? 'primary' : ''}" data-molo-br="${b.key}" style="font-size:10px;padding:3px 2px">${b.label}</button>`;
              }).join('')}
              <button class="ww-btn" id="ww-c-save-puzzle" style="font-size:10px;padding:3px 2px" title="Salva lo stato attuale dei 7 bracieri come combinazione segreta che apre automaticamente il cancello">Salva Sol.</button>
            </div>
            ${(() => {
              const raw = String(getSetting('moloPuzzleSolution') || '').trim();
              if (!raw) return `<div class="ww-meta" style="opacity:.75;margin-bottom:4px">Imposta i bracieri desiderati e premi <b>Salva Sol.</b> per attivare l'apertura automatica del cancello.</div>`;
              try {
                const sol = JSON.parse(raw);
                const onL = CRANNOG_MOLO_BRAZIERS.filter(b => sol[b.key]).map(b => b.label);
                return `<div class="ww-meta" style="opacity:.85;margin-bottom:4px">Soluzione attiva (accesi): <b>${esc(onL.length ? onL.join(', ') : 'tutti spenti')}</b></div>`;
              } catch { return ''; }
            })()}
            <div class="ww-btn-row" style="margin-top:4px;margin-bottom:4px">
              <button class="ww-btn" style="flex:1" id="ww-c-place-vane" title="Piazza il Galletto Segnavento su uno dei 4 piloni della torretta">Piazza Galletto</button>
              <button class="ww-btn primary" style="flex:1" id="ww-c-spin-vane" title="Fa vorticare il Galletto Segnavento facendogli indicare i bracieri corretti (si attiva anche con Ventus!)">Vortice Galletto</button>
            </div>
            <div class="ww-btn-row">
              <button class="ww-btn danger" style="flex:1" id="ww-c-bridge">Passerella</button>
              <button class="ww-btn danger" style="flex:1" id="ww-c-palisade">Palizzata</button>
            </div>
            <div class="ww-btn-row" style="margin-top:4px">
              <button class="ww-btn danger" style="flex:1" id="ww-c-tower">Torretta</button>
              <button class="ww-btn danger" style="flex:1" id="ww-c-bridge-r">Ponte Destro</button>
            </div>`;
        }
        if (ck === 'crannog_2') {
          const gateTile = Array.from(canvas?.scene?.tiles || []).find(t => t.getFlag?.(MODULE_ID, 'crannogBridgeGate'));
          const gateOpen = !!(gateTile?.getFlag?.(MODULE_ID, 'gateOpen'));
          return `
            <button class="ww-btn ${gateOpen ? 'primary' : ''} block" id="ww-c-gate" style="margin-bottom:4px">Cancello Ponte (verso Menhir): ${gateOpen ? 'APERTO' : 'CHIUSO'}</button>
            <div class="ww-btn-row">
              <button class="ww-btn primary" style="flex:1" id="ww-c-hearth">Grande Focolare</button>
              <button class="ww-btn" style="flex:1" id="ww-c-lights">Bracieri Villaggio</button>
            </div>
            <div class="ww-btn-row" style="margin-top:4px">
              <button class="ww-btn" style="flex:1" id="ww-c-clone-light" title="Clona l'ultima luce modificata su tutti i bracieri di tutte e 3 le scene del Crannog">Clona Luce (3 Scene)</button>
              <button class="ww-btn" style="flex:1" id="ww-c-roofs">Tetti Capanne</button>
            </div>
            <div class="ww-btn-row" style="margin-top:4px">
              <button class="ww-btn danger" style="flex:1" id="ww-c-stilt">Palafitta</button>
              <button class="ww-btn danger" style="flex:1" id="ww-c-hearth-dmg">Cratere Fuoco</button>
            </div>
            <div class="ww-btn-row" style="margin-top:4px">
              <button class="ww-btn danger" style="flex:1" id="ww-c-bridge-l">Ponte Sinistro</button>
              <button class="ww-btn danger" style="flex:1" id="ww-c-bridge-r">Ponte Destro</button>
            </div>`;
        }
        if (ck === 'crannog_3') {
          const shortLbls = { 1: '1 N', 2: '2 NE', 3: '3 E', 4: '4 SE', 5: '5 S', 6: '6 SO', 7: '7 O', 8: '8 NO' };
          const intactM = countIntactMenhirs(canvas?.scene);
          return `
            <div class="ww-meta" style="margin-bottom:5px;padding:4px 6px;border:1px solid rgba(212,175,55,.35);border-radius:4px;background:rgba(212,175,55,.08);display:flex;justify-content:space-between;align-items:center">
              <span>Menhir intatti: <b>${intactM}/8</b></span>
              <span>Linfa Wulver: <b>+${intactM * 2} PF</b></span>
            </div>
            <div class="ww-btn-row">
              <button class="ww-btn" style="flex:1" id="ww-c-lights">10 Bracieri Sacri</button>
              <button class="ww-btn primary" style="flex:1" id="ww-c-runes">Rune Violette ON/Off</button>
            </div>
            <div class="ww-btn-row" style="margin-top:4px">
              <button class="ww-btn" style="flex:1" id="ww-c-prep-wulver" title="Posiziona il Wulver NASCOSTO sopra l'Altare pronto per il rituale">Wulver su Altare</button>
              <button class="ww-btn primary" style="flex:1" id="ww-c-summon" title="10 fiammelle violette convergono dai bracieri sull'Altare e rivelano il Wulver nascosto">Rituale Evocazione</button>
            </div>
            <div class="ww-btn-row" style="margin-top:4px">
              <button class="ww-btn" style="flex:1" id="ww-c-wulver-heal" title="Cura automaticamente il Wulver di 2 PF per ogni Menhir intatto">Linfa Menhir (+${intactM * 2})</button>
              <button class="ww-btn" style="flex:1" id="ww-c-hinkypunk" title="Spegne il braciere acceso piu vicino e scaglia una fiammata viola verso il bersaglio">Fiamma Hinkypunk</button>
            </div>
            <div class="ww-btn-row" style="margin-top:4px">
              <button class="ww-btn" style="flex:1" id="ww-c-clone-light" title="Clona l'ultima luce modificata su tutti i bracieri di tutte e 3 le scene del Crannog">Clona Luce (3 Scene)</button>
              <button class="ww-btn danger" style="flex:1" id="ww-c-bridge-s">Ponte Pietra</button>
              <button class="ww-btn danger" style="flex:1" id="ww-c-altar">Spacca Altare</button>
            </div>
            <div class="ww-meta" style="margin-top:5px;margin-bottom:2px">Abbatti singolo Menhir (+10 PF temp a Garmun):</div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">
              ${CRANNOG_MENHIRS.map(mh => {
                const up = Array.from(canvas?.scene?.walls || []).some(w => w.getFlag?.(MODULE_ID, 'menhirIndex') === mh.idx);
                return `<button class="ww-btn ${up ? 'danger' : ''}" data-c-menhir="${mh.idx}" ${up ? '' : 'disabled style="opacity:.4;text-decoration:line-through"'} title="Abbatti Menhir #${mh.idx} (${mh.label})">${shortLbls[mh.idx]}</button>`;
              }).join('')}
            </div>`;
        }
        return `<div class="ww-meta" style="opacity:.8">Apri una delle 3 scene del Crannog per vedere i suoi pulsanti di luce e distruzione.</div>`;
      })()}
    </div>

    <div class="ww-regia-sec">
      <div class="ww-regia-lbl">Atmosfera &amp; Effetti Scenici</div>
      <div class="ww-btn-row" style="margin-bottom:5px">
        <button class="ww-btn primary" style="flex:1" id="ww-r-metamorph" title="Trasforma con animazione il token tra Dante Ulimpi (veste rossa) e Garmun (incappucciato), o evoca Dante se assente">Dante ↔ Garmun</button>
        <button class="ww-btn" style="flex:1" id="ww-r-patronus-wolf" title="Evoca un Lupo Patronus Arancione (Oppugno Patronum) nel punto cliccato">Evoca Lupo Patronus</button>
      </div>
      <div class="ww-btn-row">
        <button class="ww-btn" style="flex:1" id="ww-r-quake">Terremoto</button>
        <button class="ww-btn" style="flex:1" id="ww-r-bolt">Lampo</button>
        <button class="ww-btn ${canvas?.scene?.getFlag?.(MODULE_ID, 'waterFxOn') ? 'primary' : ''}" style="flex:1" id="ww-r-water" title="Anima solo l'acqua del Loch Ness con shader WebGL (sincronizzato anche sulla TV)">Acqua: ${canvas?.scene?.getFlag?.(MODULE_ID, 'waterFxOn') ? 'ON' : 'Off'}</button>
      </div>
      <div style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:11px;color:#e7dfc8">
        <span style="white-space:nowrap">Nebbia: <b id="ww-r-fog-val">${state.fogLevel || 0}</b>/10</span>
        <input type="range" id="ww-r-fog-slider" min="0" max="10" step="1" value="${state.fogLevel || 0}" style="flex:1;accent-color:#d4af37;cursor:pointer">
      </div>
      <div class="ww-meta" style="margin-top:6px;margin-bottom:2px">Piazza FX animati su mappa (clicca dove vuoi):</div>
      <div class="ww-btn-row">
        <button class="ww-btn" style="flex:1" data-place-fx="fireflies">Lucciole / Hinkypunk</button>
        <button class="ww-btn" style="flex:1" data-place-fx="chimney">Fumo Comignolo</button>
      </div>
      <div class="ww-btn-row" style="margin-top:4px">
        <button class="ww-btn" style="flex:1" data-place-fx="flame_orange">Fiamma Arancio</button>
        <button class="ww-btn" style="flex:1" data-place-fx="flame_purple">Fiamma Viola</button>
        <button class="ww-btn" id="ww-r-undo-fx" title="Rimuovi l'ultimo FX piazzato">Annulla</button>
      </div>
      <div class="ww-meta" style="margin-top:6px;margin-bottom:2px">Piazza Props &amp; Bauli spostabili (clicca dove vuoi):</div>
      <div class="ww-btn-row">
        <button class="ww-btn" style="flex:1" data-place-prop="chest_fisher">+ Baule Pescat.</button>
        <button class="ww-btn" style="flex:1" data-place-prop="chest_celtic">+ Baule Celtico</button>
      </div>
      <button class="ww-btn primary block" id="ww-r-toggle-chest" style="margin-top:4px" title="Apre o chiude il baule selezionato (strumento Tile) o quello più vicino al token selezionato">Apri / Chiudi Baule</button>
      <div class="ww-btn-row" style="margin-top:4px">
        <button class="ww-btn" style="flex:1" data-place-prop="boat_full">+ Barca</button>
        <button class="ww-btn" style="flex:1" data-place-prop="boat_wreck">+ Carcassa</button>
        <button class="ww-btn" style="flex:1" data-place-prop="crate_lantern">+ Cassa</button>
      </div>
      <div class="ww-btn-row" style="margin-top:4px">
        <button class="ww-btn" style="flex:1" data-place-prop="barrel_fish">+ Barile Pesce</button>
        <button class="ww-btn" style="flex:1" data-place-prop="barrel_empty">+ Barile Vuoto</button>
      </div>
      <button class="ww-btn danger block" id="ww-r-stopfx" style="margin-top:5px">Ferma Tutti gli FX Persistenti</button>
      <button class="ww-btn block" id="ww-r-frame-sel" style="margin-top:5px" title="Applica la cornice tonda dorata ai token attualmente selezionati sulla mappa">Incornicia Token Selezionato</button>
    </div>
  `;

  body.querySelectorAll('[data-dark]').forEach(b => {
    b.onclick = async () => {
      await setSceneDarkness(Number(b.dataset.dark));
      renderConsoleBody();
    };
  });
  body.querySelector('#ww-r-moon').onclick = () => toggleMoonlight();
  body.querySelector('#ww-r-nox-all').onclick = () => extinguishAllLumos();
  body.querySelector('#ww-r-metamorph').onclick = () => toggleGarmunMetamorph('toggle');
  body.querySelector('#ww-r-patronus-wolf').onclick = () => summonOrangePatronusWolf();
  const waterBtn = body.querySelector('#ww-r-water');
  if (waterBtn) waterBtn.onclick = () => toggleCrannogWaterFx();

  const dz = body.querySelector('#ww-dropzone');
  const df = body.querySelector('#ww-drop-file');
  if (dz && df) {
    dz.onclick = () => df.click();
    df.onchange = () => {
      const f = df.files?.[0];
      if (f) uploadAndProjectMediaFile(f);
      df.value = '';
    };
    dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('dragover'); };
    dz.ondragleave = () => dz.classList.remove('dragover');
    dz.ondrop = (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
      const f = e.dataTransfer?.files?.[0];
      if (f) uploadAndProjectMediaFile(f);
    };
  }
  body.querySelectorAll('[data-ov-dur]').forEach(b => {
    b.onclick = () => {
      state.overlayDuration = Number(b.dataset.ovDur);
      renderConsoleBody();
    };
  });
  const ovTitle = body.querySelector('#ww-r-ovtitle');
  if (ovTitle) ovTitle.oninput = () => { state.overlayTitle = ovTitle.value; };
  const ovAudio = body.querySelector('#ww-r-ovaudio');
  if (ovAudio) ovAudio.onchange = () => { state.overlayAudio = ovAudio.checked; };
  const ovClose = body.querySelector('#ww-r-ovclose');
  if (ovClose) ovClose.onclick = () => broadcastHideOverlay();

  body.querySelector('#ww-r-quake').onclick = () => triggerSceneFx('quake');
  body.querySelector('#ww-r-bolt').onclick = () => triggerSceneFx('lightning');
  const fogSlider = body.querySelector('#ww-r-fog-slider');
  const fogVal = body.querySelector('#ww-r-fog-val');
  if (fogSlider) {
    fogSlider.oninput = () => { if (fogVal) fogVal.textContent = fogSlider.value; };
    fogSlider.onchange = () => setSceneFogLevel(Number(fogSlider.value));
  }
  body.querySelectorAll('[data-place-fx]').forEach(b => {
    b.onclick = () => placeCustomLoopFx(b.dataset.placeFx);
  });
  const undoFxBtn = body.querySelector('#ww-r-undo-fx');
  if (undoFxBtn) undoFxBtn.onclick = () => undoLastPlacedFx();
  body.querySelectorAll('[data-place-prop]').forEach(b => {
    b.onclick = () => placeCrannogProp(b.dataset.placeProp);
  });
  const togChestBtn = body.querySelector('#ww-r-toggle-chest');
  if (togChestBtn) togChestBtn.onclick = () => toggleSelectedChest();
  body.querySelector('#ww-r-stopfx').onclick = async () => {
    if (hasSequencer()) {
      await globalThis.Sequencer.EffectManager.endEffects({ origin: EFFECT_ORIGIN });
      state.fogActive = false;
      ui.notifications?.info('Tutti gli effetti persistenti W&W rimossi.');
      renderConsoleBody();
    }
  };
  body.querySelector('#ww-r-frame-sel').onclick = () => frameSelectedTokens();

  const bCrannog = body.querySelector('#ww-r-build-crannog');
  if (bCrannog) bCrannog.onclick = () => openRebuildCrannogDialog();
  const rCrannog = body.querySelector('#ww-r-repair-crannog');
  if (rCrannog) rCrannog.onclick = () => repairCurrentCrannogScene();
  const fCrannog = body.querySelector('#ww-r-brazier-flames');
  if (fCrannog) fCrannog.onclick = () => toggleCrannogBrazierFlames();
  const nTail = body.querySelector('#ww-n-tail');
  if (nTail) nTail.onclick = () => triggerNessieAction('tail');
  const nBite = body.querySelector('#ww-n-bite');
  if (nBite) nBite.onclick = () => triggerNessieAction('bite');
  const nFog = body.querySelector('#ww-n-fog');
  if (nFog) nFog.onclick = () => triggerNessieAction('fog');

  const cloneLightBtn = body.querySelector('#ww-c-clone-light');
  if (cloneLightBtn) cloneLightBtn.onclick = () => cloneSelectedLightToCrannogBraziers();

  const gateBtn = body.querySelector('#ww-c-gate');
  if (gateBtn) gateBtn.onclick = () => toggleCrannogBridgeGate();

  const ck = canvas?.scene?.getFlag?.(MODULE_ID, 'crannogKey') || '';
  if (ck === 'crannog_1') {
    body.querySelector('#ww-c-lights').onclick = () => toggleCrannogLightGroup('crannog_molo');
    body.querySelectorAll('[data-molo-br]').forEach(b => {
      b.onclick = () => toggleSingleMoloBrazier(b.dataset.moloBr);
    });
    const savePuz = body.querySelector('#ww-c-save-puzzle');
    if (savePuz) savePuz.onclick = () => saveMoloPuzzleSolution();
    const placeVane = body.querySelector('#ww-c-place-vane');
    if (placeVane) placeVane.onclick = () => placeWeathervaneOnMolo();
    const spinVane = body.querySelector('#ww-c-spin-vane');
    if (spinVane) spinVane.onclick = () => triggerWeathervaneSpin(canvas?.scene);
    body.querySelector('#ww-c-bridge').onclick = () => triggerCrannogDestruction('bridge_collapse');
    body.querySelector('#ww-c-palisade').onclick = () => triggerCrannogDestruction('palisade_breach');
    body.querySelector('#ww-c-tower').onclick = () => triggerCrannogDestruction('tower_collapse');
    body.querySelector('#ww-c-bridge-r').onclick = () => triggerCrannogDestruction('bridge_right');
  } else if (ck === 'crannog_2') {
    body.querySelector('#ww-c-hearth').onclick = () => toggleCrannogLightGroup('crannog_hearth', {
      fxName: 'ww_crannog_hearth_fx',
      fxPoint: { x: 992, y: 560 },
      fxFile: ['jb2a.flaming_sphere.400px.orange.02', 'jb2a.flaming_sphere.200px.orange.02'],
      fxScale: 0.42,
    });
    body.querySelector('#ww-c-lights').onclick = () => toggleCrannogLightGroup('crannog_villaggio');
    body.querySelector('#ww-c-roofs').onclick = () => toggleCrannogRoofs();
    body.querySelector('#ww-c-stilt').onclick = () => triggerCrannogDestruction('stilt_collapse');
    body.querySelector('#ww-c-hearth-dmg').onclick = () => triggerCrannogDestruction('hearth_blast');
    body.querySelector('#ww-c-bridge-l').onclick = () => triggerCrannogDestruction('bridge_left');
    body.querySelector('#ww-c-bridge-r').onclick = () => triggerCrannogDestruction('bridge_right');
  } else if (ck === 'crannog_3') {
    body.querySelector('#ww-c-lights').onclick = () => toggleCrannogLightGroup('crannog_menhir');
    body.querySelector('#ww-c-runes').onclick = () => toggleCrannogVioletRunes();
    body.querySelector('#ww-c-prep-wulver').onclick = () => prepareWulverHiddenOnAltar();
    body.querySelector('#ww-c-summon').onclick = () => runCrannogAltarSummonRitual();
    body.querySelector('#ww-c-wulver-heal').onclick = () => runWulverMenhirHeal();
    body.querySelector('#ww-c-hinkypunk').onclick = () => runWulverHinkypunkFlame();
    body.querySelector('#ww-c-bridge-s').onclick = () => triggerCrannogDestruction('bridge_stone');
    body.querySelector('#ww-c-altar').onclick = () => triggerCrannogDestruction('altar_crack');
    body.querySelectorAll('[data-c-menhir]').forEach(btn => {
      btn.onclick = () => triggerCrannogDestruction(`menhir_${btn.dataset.cMenhir}`);
    });
  }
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

  if (state.tab === 'regia') {
    renderRegiaTab(body);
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
      <button class="ww-tab" data-tab="regia">Regia</button>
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

  game.settings.register(MODULE_ID, 'syncCombat', {
    name: 'Sincronizza Turno & Iniziativa sui telefoni',
    hint: 'Mostra il banner del turno sui telefoni dei giocatori e l\'anello dorato sul token attivo sulla TV.',
    scope: 'world',
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, 'syncPhoneRolls', {
    name: 'Invia tiri di dado dal telefono alla Chat Foundry',
    hint: 'Pubblica automaticamente in chat i tiri fatti sul Grimorio mobile (opzionale se usi dadi fisici).',
    scope: 'world',
    config: true,
    type: Boolean,
    default: true,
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

  game.settings.register(MODULE_ID, 'autoFrameTokens', {
    name: 'Cornice quadrata dorata automatica sui nuovi token',
    hint: 'Formatta automaticamente con cornice quadrata dorata qualsiasi nuovo personaggio, PNG o token inserito.',
    scope: 'world',
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, 'hueBridgeIp', {
    name: 'Luci Smart · IP Bridge Philips Hue (opzionale)',
    hint: 'Es. http://192.168.1.50 — usato quando il Deluminatore spegne/riaccende tutte le luci.',
    scope: 'world',
    config: true,
    type: String,
    default: '',
  });

  game.settings.register(MODULE_ID, 'hueApiKey', {
    name: 'Luci Smart · API Key Philips Hue (opzionale)',
    hint: 'Chiave locale del Bridge Philips Hue.',
    scope: 'world',
    config: true,
    type: String,
    default: '',
  });

  game.settings.register(MODULE_ID, 'hueGroupId', {
    name: 'Luci Smart · ID Stanza/Gruppo Hue',
    hint: '0 = tutte le luci Hue, oppure il numero della stanza (es. 1).',
    scope: 'world',
    config: true,
    type: String,
    default: '0',
  });

  game.settings.register(MODULE_ID, 'smartLightsOffUrl', {
    name: 'Luci Smart · Webhook SPEGNI (Presa Smart / IFTTT / Home Assistant)',
    hint: 'URL chiamato automaticamente quando il Deluminatore assorbe tutte le luci (es. Shelly, IFTTT, Voice Monkey, Home Assistant).',
    scope: 'world',
    config: true,
    type: String,
    default: '',
  });

  game.settings.register(MODULE_ID, 'smartLightsOnUrl', {
    name: 'Luci Smart · Webhook ACCENDI (Presa Smart / IFTTT / Home Assistant)',
    hint: 'URL chiamato automaticamente quando il Deluminatore rilascia le luci.',
    scope: 'world',
    config: true,
    type: String,
    default: '',
  });

  game.settings.register(MODULE_ID, 'moloPuzzleSolution', {
    name: 'Crannog Parte 1 · Soluzione Puzzle Bracieri',
    scope: 'world',
    config: false,
    type: String,
    default: '',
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
  if (!game.user?.isGM) return;

  // Auto-incornicia se l'utente cambia l'immagine di un Attore con una nuova non ancora incorniciata
  if (getSetting('autoFrameTokens') !== false) {
    const newImg = changes?.img || changes?.prototypeToken?.texture?.src;
    if (newImg && !isAlreadyFramedSrc(newImg) && !isDefaultPlaceholderSrc(newImg)) {
      setTimeout(() => frameActorAndToken(actor, null, { force: false }), 150);
    }
  }

  if (getSetting('smartTokensSync') === false) return;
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

// Hooks Combattimento / Iniziativa -> Banner sui telefoni + Anello TV
const onCombatChanged = (combat) => {
  if (!game.user?.isGM) return;
  pushCombatState(combat || game.combat);
};
Hooks.on('createCombat', onCombatChanged);
Hooks.on('updateCombat', onCombatChanged);
Hooks.on('deleteCombat', () => { if (game.user?.isGM) pushCombatState(null); });
Hooks.on('createCombatant', (c) => onCombatChanged(c?.combat));
Hooks.on('updateCombatant', (c) => onCombatChanged(c?.combat));
Hooks.on('deleteCombatant', (c) => onCombatChanged(c?.combat));

// Auto-incornicia qualsiasi nuovo Attore o Token aggiunto in futuro
Hooks.on('createActor', (actor) => {
  if (!game.user?.isGM || getSetting('autoFrameTokens') === false) return;
  const src = actor?.prototypeToken?.texture?.src || actor?.img;
  if (!src || isAlreadyFramedSrc(src) || isDefaultPlaceholderSrc(src)) return;
  setTimeout(() => frameActorAndToken(actor, null, { force: false }), 250);
});

Hooks.on('createToken', (tokenDoc) => {
  if (!game.user?.isGM || getSetting('autoFrameTokens') === false) return;
  if (tokenDoc?.getFlag?.(MODULE_ID, 'isRobertSoul')) return;
  const src = tokenDoc?.texture?.src;
  if (!src || isAlreadyFramedSrc(src) || isDefaultPlaceholderSrc(src)) return;
  setTimeout(() => frameActorAndToken(tokenDoc.actor || null, tokenDoc, { force: false }), 250);
});

// Memorizza l'ultima sorgente luminosa creata/modificata dal GM + sincronizza fiamme animate sui bracieri + controllo puzzle Parte 1
Hooks.on('updateAmbientLight', (doc, changes) => {
  if (!game.user?.isGM) return;
  if (doc?.id) state.lastEditedLightId = doc.id;
  if (isBrazierLightDoc(doc) && ('hidden' in changes || 'x' in changes || 'y' in changes)) {
    syncSingleBrazierFlame(doc);
  }
  if ('hidden' in changes && doc?.getFlag?.(MODULE_ID, 'isLanternCrateLight')) {
    syncLanternCrateFromLight(doc);
  }
  if ('hidden' in changes && doc?.parent?.getFlag?.(MODULE_ID, 'crannogKey') === 'crannog_1') {
    setTimeout(() => checkMoloPuzzleSolved(doc.parent), 120);
  }
});
Hooks.on('createAmbientLight', (doc) => {
  if (game.user?.isGM && doc?.id) state.lastEditedLightId = doc.id;
});

// Sincronizza automaticamente i muri blocca-luce quando il GM sposta/ridimensiona/cancella un prop piazzato
Hooks.on('updateTile', (td, changes) => {
  if (!game.user?.isGM || !td?.getFlag?.(MODULE_ID, 'isCrannogProp')) return;
  if ('x' in changes || 'y' in changes || 'width' in changes || 'height' in changes) {
    syncPropWalls(td, td.parent);
    if (td.getFlag?.(MODULE_ID, 'propKey') === 'crate_lantern') {
      ensureLanternCrateLight(td, td.parent);
    }
  }
});
Hooks.on('deleteTile', async (td) => {
  if (!game.user?.isGM || !td?.id) return;
  const sc = td.parent || canvas?.scene;
  if (!sc) return;
  const wallIds = Array.from(sc.walls || [])
    .filter(w => w.getFlag?.(MODULE_ID, 'propTileId') === td.id)
    .map(w => w.id);
  if (wallIds.length) await sc.deleteEmbeddedDocuments('Wall', wallIds);
  const lightIds = Array.from(sc.lights || [])
    .filter(l => l.getFlag?.(MODULE_ID, 'lanternCrateTileId') === td.id)
    .map(l => l.id);
  if (lightIds.length) await sc.deleteEmbeddedDocuments('AmbientLight', lightIds);
});

// Rinfresca stato collegamento token quando si cambia scena + attiva Acqua Viva su TUTTI i client (GM e TV)
Hooks.on('canvasReady', () => {
  applyCrannogWaterFxForScene(canvas?.scene);
  startWeathervaneTicker(canvas?.scene);
  if (!game.user?.isGM) return;
  for (const p of PARTY_ROSTER) {
    const a = findActorForPlayer(p.id);
    const hp = a && readActorHp(a);
    if (a && hp) state.actorPrevHp.set(a.id, hp.cur);
  }
  if (state.tab === 'party' || state.tab === 'diag' || state.tab === 'regia') renderConsoleBody();
});

Hooks.on('updateScene', (sc, changes) => {
  if (sc?.id === canvas?.scene?.id && changes?.flags?.[MODULE_ID]) {
    if ('waterFxOn' in changes.flags[MODULE_ID]) {
      applyCrannogWaterFxForScene(sc);
    }
    if ('vaneSpin' in changes.flags[MODULE_ID]) {
      consumeWeathervaneSpinFlag(sc);
    }
  }
});

Hooks.on('createTile', (td) => {
  if (td?.getFlag?.(MODULE_ID, 'isWeathervane') && td?.parent?.id === canvas?.scene?.id) {
    setTimeout(() => startWeathervaneTicker(td.parent), 150);
  }
});

Hooks.once('socketlib.ready', () => {
  try {
    wwSocket = globalThis.socketlib.registerModule(MODULE_ID);
    wwSocket.register('showOverlay', showOverlayLocally);
    wwSocket.register('hideOverlay', hideOverlayLocally);
  } catch (e) {
    console.warn(`[${MODULE_ID}] Errore registrazione socketlib:`, e);
  }
});

Hooks.once('ready', async () => {
  // Listener overlay attivo per TUTTI i client (incluso l'utente TV non-GM!)
  try {
    game.socket?.on(`module.${MODULE_ID}`, (msg) => {
      if (!msg) return;
      if (msg.type === 'overlay') showOverlayLocally(msg.payload);
      else if (msg.type === 'overlay_close') hideOverlayLocally();
    });
  } catch {}

  if (!game.user?.isGM) return;
  await loadFxMap();
  for (const p of PARTY_ROSTER) {
    const a = findActorForPlayer(p.id);
    const hp = a && readActorHp(a);
    if (a && hp) state.actorPrevHp.set(a.id, hp.cur);
  }
  mountConsole();
  connectBridge();
  // Applica automaticamente i 6 nuovi token quadrati dorati ai PG se non ancora aggiornati
  setTimeout(() => {
    const needsFrame = PARTY_ROSTER.some(p => {
      const a = findActorForPlayer(p.id);
      const t = findTokenForPlayer(p.id);
      const aSrc = a?.prototypeToken?.texture?.src || '';
      const tSrc = t?.document?.texture?.src || '';
      return (a && !aSrc.includes('_framed.png')) || (t && !tSrc.includes('_framed.png'));
    });
    if (needsFrame) framePartyTokens({ force: true, silent: false });
  }, 1000);
});
