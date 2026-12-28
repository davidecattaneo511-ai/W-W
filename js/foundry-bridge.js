/* =========================================================
   foundry-bridge.js — Ponte realtime (Firebase RTDB REST + SSE)
                       tra Grimorio mobile e Console GM Foundry
                       (Azioni/Incantesimi + Token Smart PF/Stati)
   ========================================================= */
(function () {
  'use strict';

  const STORAGE_KEY = 'ww_foundry_bridge_v1';
  const CLIENT_ID = 'g_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);

  let tokensSource = null;
  let tokensReconnectTimer = null;
  let tokensInitialLoaded = false;
  let combatSource = null;
  let combatReconnectTimer = null;
  let combatState = null;
  let lastTurnKey = '';
  const knownRemoteTokens = new Map();
  const lastAppliedTs = new Map();
  const lastPushedHash = new Map();
  const pushTimers = new Map();

  function normalizeDbUrl(url) {
    return String(url || '').trim().replace(/\/+$/, '');
  }

  function normalizeRoom(room) {
    return String(room || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  }

  function getConfig() {
    let raw = null;
    try {
      raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch (_) {
      raw = null;
    }
    const cloudF = window.App?.state?.cloud?.foundry;
    const merged = (raw && (raw.dbUrl || raw.room)) ? raw : (cloudF || {});
    return {
      dbUrl: normalizeDbUrl(merged.dbUrl),
      room: normalizeRoom(merged.room),
    };
  }

  function setConfig({ dbUrl, room } = {}) {
    const cfg = {
      dbUrl: normalizeDbUrl(dbUrl),
      room: normalizeRoom(room),
    };
    try {
      if (cfg.dbUrl || cfg.room) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      console.warn('[FoundryBridge] Impossibile salvare in localStorage', e);
    }
    if (window.App?.state) {
      window.App.state.cloud = window.App.state.cloud || {};
      if (cfg.dbUrl && cfg.room) {
        window.App.state.cloud.foundry = { ...cfg };
      } else {
        delete window.App.state.cloud.foundry;
      }
      window.WW?.Store?.save?.(window.App.state);
    }
    if (cfg.dbUrl && cfg.room && /^https:\/\//i.test(cfg.dbUrl)) {
      startTokensSync();
    } else {
      stopTokensSync();
    }
    return cfg;
  }

  function isConnected() {
    const cfg = getConfig();
    return !!(cfg.dbUrl && cfg.room && /^https:\/\//i.test(cfg.dbUrl));
  }

  function makeId() {
    return 'a_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function buildQueueUrl(cfg, id) {
    return `${cfg.dbUrl}/ww_table/${encodeURIComponent(cfg.room)}/queue/${encodeURIComponent(id)}.json`;
  }

  function buildTokenUrl(cfg, pid) {
    return `${cfg.dbUrl}/ww_table/${encodeURIComponent(cfg.room)}/tokens/${encodeURIComponent(pid)}.json`;
  }

  // =========================================================
  // 1. Invio Azioni & Incantesimi -> Console GM Foundry
  // =========================================================
  async function sendAction(action, { silent = false } = {}) {
    const cfg = getConfig();
    const toast = window.UI?.toast || (() => {});
    if (!cfg.dbUrl || !cfg.room) {
      if (!silent) toast('Tavolo Foundry non collegato (vai in Impostazioni).');
      return false;
    }
    if (!/^https:\/\//i.test(cfg.dbUrl)) {
      if (!silent) toast('URL Firebase non valido (deve iniziare con https://).');
      return false;
    }

    const app = window.App;
    const isGM = app?.state?.current === 'gm';
    const pl = app?.currentPlayer?.();
    const ch = pl?.char;

    const id = makeId();
    const payload = {
      id,
      type: action.type || 'action',
      category: action.category || '',
      name: String(action.name || 'Azione'),
      sub: action.sub || '',
      level: typeof action.level === 'number' ? action.level : null,
      school: action.school || '',
      time: action.time || '',
      range: action.range || '',
      damage: action.damage || '',
      dmgType: action.dmgType || '',
      save: action.save || '',
      note: action.note || '',
      spentSlot: !!action.spentSlot,
      autoApprove: !!(action.autoApprove || ch?.autoApproveFoundry || pl?.id === 'garmun'),
      playerId: isGM ? 'gm' : (pl?.id || ''),
      character: isGM ? 'Preside' : (ch?.name || pl?.label || 'Giocatore'),
      house: isGM ? 'GM' : (ch?.house || ''),
      timestamp: Date.now(),
    };

    try {
      const res = await fetch(buildQueueUrl(cfg, id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        if (!silent) toast(`Errore invio a Foundry (${res.status}). Controlla regole Firebase.`);
        return false;
      }
      if (!silent) {
        toast(`Inviato al tavolo: ${payload.name}`, 2400);
      }
      return true;
    } catch (e) {
      console.error('[FoundryBridge] Errore rete:', e);
      if (!silent) toast('Impossibile contattare il tavolo Foundry (rete?).');
      return false;
    }
  }

  // =========================================================
  // 2. Token Smart Bidirezionali (PF, Stati, Ispirazione, Cesura)
  // =========================================================
  function buildPayloadFromPlayer(player) {
    if (!player || !player.char) return null;
    const c = player.char;
    const hp = c.hp || { cur: 0, max: 1, temp: 0 };
    const isRobert = player.id === 'p2' || !!c.hasCesura || /robert flint/i.test(c.name || '');
    return {
      playerId: player.id,
      name: c.name || player.label || player.id,
      hp: {
        cur: Math.max(0, Number(hp.cur) || 0),
        max: Math.max(1, Number(hp.max) || 1),
        temp: Math.max(0, Number(hp.temp) || 0),
      },
      conditions: Array.from(new Set(c.conditions || [])).sort((a, b) => a.localeCompare(b, 'it')),
      inspiration: !!c.inspiration,
      cesuraActive: isRobert ? !!c.cesuraActive : false,
      updatedAt: Date.now(),
      source: 'grimorio',
      clientId: CLIENT_ID,
    };
  }

  function tokenFingerprint(payload) {
    if (!payload) return '';
    const hp = payload.hp || {};
    const conds = Array.isArray(payload.conditions) ? [...payload.conditions].sort().join(',') : '';
    return `${hp.cur}|${hp.max}|${hp.temp}|${conds}|${payload.cesuraActive ? 1 : 0}|${payload.inspiration ? 1 : 0}`;
  }

  async function pushTokenState(player, { force = false } = {}) {
    if (!isConnected() || !player?.char) return false;
    const cfg = getConfig();
    const payload = buildPayloadFromPlayer(player);
    if (!payload) return false;
    const fp = tokenFingerprint(payload);
    if (!force && lastPushedHash.get(player.id) === fp) return false;

    lastPushedHash.set(player.id, fp);
    knownRemoteTokens.set(player.id, payload);
    try {
      const res = await fetch(buildTokenUrl(cfg, player.id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch (e) {
      console.warn('[FoundryBridge] Errore push token:', e);
      return false;
    }
  }

  function scheduleTokenPush(player, delayMs = 320) {
    if (!isConnected() || !player?.char || Bridge._applyingRemote) return;
    const pid = player.id;
    clearTimeout(pushTimers.get(pid));
    pushTimers.set(pid, setTimeout(() => {
      pushTokenState(player);
    }, delayMs));
  }

  function ensurePlayerPublished(player) {
    if (!isConnected() || !player?.char || !tokensInitialLoaded) return;
    if (!knownRemoteTokens.has(player.id)) {
      pushTokenState(player, { force: true });
    }
  }

  function canSafelyRerender() {
    const modal = document.getElementById('modal');
    if (modal && !modal.classList.contains('hidden')) return false;
    const active = document.activeElement;
    if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return false;
    return true;
  }

  function applyRemoteToken(pid, data, { isInitial = false } = {}) {
    if (!pid || !data || typeof data !== 'object') return;
    knownRemoteTokens.set(pid, data);

    if (data.source === 'grimorio' && data.clientId === CLIENT_ID) return;

    const ts = Number(data.updatedAt) || 0;
    const prevTs = lastAppliedTs.get(pid) || 0;
    if (ts && prevTs && ts < prevTs) return;

    const app = window.App;
    const pl = app?.state?.players?.find(p => p.id === pid);
    if (!pl || !pl.char) return;

    const c = pl.char;
    const prevHp = { cur: Number(c.hp?.cur) || 0, max: Number(c.hp?.max) || 1, temp: Number(c.hp?.temp) || 0 };
    const prevConds = new Set(c.conditions || []);
    const prevCesura = !!c.cesuraActive;
    const prevInsp = !!c.inspiration;
    const isRobert = pid === 'p2' || !!c.hasCesura || /robert flint/i.test(c.name || '');

    const notes = [];
    let changed = false;

    if (data.hp && typeof data.hp === 'object') {
      const nCur = Number(data.hp.cur);
      const nMax = Number(data.hp.max);
      const nTemp = Number(data.hp.temp) || 0;
      c.hp = c.hp || { cur: 0, max: 1, temp: 0 };
      if (!Number.isNaN(nCur) && nCur !== prevHp.cur) {
        const diff = nCur - prevHp.cur;
        c.hp.cur = Math.max(0, nCur);
        if (c.hp.cur > 0 && prevHp.cur <= 0) c.death = { s: 0, f: 0 };
        notes.push(`PF ${c.hp.cur}/${!Number.isNaN(nMax) ? Math.max(1, nMax) : c.hp.max} (${diff > 0 ? '+' : ''}${diff})`);
        changed = true;
      }
      if (!Number.isNaN(nMax) && nMax >= 1 && nMax !== prevHp.max) {
        c.hp.max = nMax;
        if (!notes.length) notes.push(`PF Max ${nMax}`);
        changed = true;
      }
      if (!Number.isNaN(nTemp) && nTemp >= 0 && nTemp !== prevHp.temp) {
        c.hp.temp = nTemp;
        notes.push(nTemp > 0 ? `+${nTemp} PF temp` : 'PF temp esauriti');
        changed = true;
      }
    }

    // Firebase RTDB elimina gli array vuoti []: se manca data.conditions su un record token, vale []
    const incomingConditions = Array.isArray(data.conditions)
      ? data.conditions
      : (data.conditions == null ? [] : null);
    if (incomingConditions !== null) {
      const nextConds = Array.from(new Set(incomingConditions)).sort((a, b) => a.localeCompare(b, 'it'));
      const nextSet = new Set(nextConds);
      const added = nextConds.filter(x => !prevConds.has(x));
      const removed = Array.from(prevConds).filter(x => !nextSet.has(x));
      if (added.length || removed.length) {
        c.conditions = nextConds;
        added.forEach(x => notes.push(`+${x}`));
        removed.forEach(x => notes.push(`-${x}`));
        changed = true;
      }
    }

    if (isRobert && typeof data.cesuraActive === 'boolean' && data.cesuraActive !== prevCesura) {
      c.cesuraActive = data.cesuraActive;
      notes.push(data.cesuraActive ? 'Cesura ATTIVA!' : 'Cesura ricongiunta');
      changed = true;
    }

    if (typeof data.inspiration === 'boolean' && data.inspiration !== prevInsp) {
      c.inspiration = data.inspiration;
      notes.push(data.inspiration ? 'Ispirazione attiva' : 'Ispirazione usata');
      changed = true;
    }

    if (data.longRestAt && Number(data.longRestAt) > (c._lastLongRestAt || 0)) {
      c._lastLongRestAt = Number(data.longRestAt);
      c.slotsUsed = {};
      c.spUsed = 0;
      c.sigUsed = {};
      c.death = { s: 0, f: 0 };
      c.hdUsed = Math.max(0, (c.hdUsed || 0) - Math.max(1, Math.floor((c.level || 1) / 2)));
      notes.push('Riposo Lungo (slot ricaricati)');
      changed = true;
    }

    if (ts) lastAppliedTs.set(pid, ts);
    const syncedPayload = buildPayloadFromPlayer(pl);
    if (syncedPayload) lastPushedHash.set(pid, tokenFingerprint(syncedPayload));

    if (!changed) return;

    Bridge._applyingRemote = true;
    try {
      c.updated = Math.max(Date.now(), ts || 0);
      window.WW?.Store?.save?.(app.state);

      const viewingThisPlayer = app.state.current === pid;
      const viewingGM = app.state.current === 'gm';

      if (viewingThisPlayer && isRobert) {
        document.body.classList.toggle('cesura-mode', !!c.cesuraActive);
      }

      if (!isInitial && notes.length && (viewingThisPlayer || viewingGM)) {
        const who = viewingGM ? `${(c.name || pl.label || pid).split(/\s+/)[0]}: ` : '';
        window.UI?.toast?.(`Tavolo · ${who}${notes.join(' · ')}`, 3400);
      }

      if ((viewingThisPlayer || viewingGM || !app.state.current) && canSafelyRerender()) {
        app.render();
      }

      if (app.hasCloudConfig?.() && app.state.cloud?.autoSync !== false) {
        app.scheduleCloudSync?.();
      }
    } finally {
      Bridge._applyingRemote = false;
    }
  }

  function refreshTurnBanner() {
    let banner = document.getElementById('turnBanner');
    if (!banner) {
      const top = document.getElementById('topbar');
      if (!top) return;
      banner = document.createElement('div');
      banner.id = 'turnBanner';
      banner.className = 'turn-banner hidden';
      top.insertAdjacentElement('afterend', banner);
    }
    if (!combatState || !combatState.active || !combatState.current) {
      banner.classList.add('hidden');
      banner.classList.remove('my-turn');
      return;
    }
    const curId = window.App?.state?.current || '';
    const isMine = !!(curId && curId !== 'gm' && combatState.current.playerId === curId);
    const round = combatState.round || 1;
    const who = combatState.current.name || 'Combattente';
    banner.classList.remove('hidden');
    banner.classList.toggle('my-turn', isMine);
    banner.textContent = isMine
      ? `È IL TUO TURNO · Round ${round}`
      : `Round ${round} · Turno di ${who}`;

    const turnKey = `${round}:${combatState.turn}:${combatState.current.playerId || who}`;
    if (isMine && turnKey !== lastTurnKey) {
      lastTurnKey = turnKey;
      try { navigator.vibrate?.([120, 60, 120]); } catch {}
    } else if (!isMine) {
      lastTurnKey = turnKey;
    }
  }

  function stopCombatSync() {
    clearTimeout(combatReconnectTimer);
    combatReconnectTimer = null;
    if (combatSource) {
      try { combatSource.close(); } catch {}
      combatSource = null;
    }
    combatState = null;
    refreshTurnBanner();
  }

  function startCombatSync() {
    stopCombatSync();
    if (!isConnected() || typeof EventSource !== 'function') return;
    const cfg = getConfig();
    const url = `${cfg.dbUrl}/ww_table/${encodeURIComponent(cfg.room)}/combat.json`;
    try {
      const es = new EventSource(url);
      combatSource = es;
      es.addEventListener('put', (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if ((msg.path || '/') === '/') {
            combatState = msg.data || null;
            refreshTurnBanner();
          }
        } catch {}
      });
      es.addEventListener('error', () => {
        if (combatSource) {
          try { combatSource.close(); } catch {}
          combatSource = null;
        }
        if (isConnected()) {
          combatReconnectTimer = setTimeout(startCombatSync, 6000);
        }
      });
    } catch {}
  }

  async function sendRoll(entry) {
    if (!isConnected() || !entry) return false;
    const cfg = getConfig();
    const app = window.App;
    const isGM = app?.state?.current === 'gm';
    const pl = app?.currentPlayer?.();
    const id = 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const payload = {
      id,
      character: isGM ? 'Preside' : (pl?.char?.name || pl?.label || entry.who || 'Giocatore'),
      who: entry.who || '',
      label: String(entry.label || 'Tiro'),
      total: entry.total,
      detail: String(entry.detail || ''),
      crit: !!entry.crit,
      fail: !!entry.fail,
      timestamp: Date.now(),
    };
    try {
      const res = await fetch(`${cfg.dbUrl}/ww_table/${encodeURIComponent(cfg.room)}/rolls/${encodeURIComponent(id)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function sendRangePing({ name, meters, shape = 'circle' } = {}) {
    if (!isConnected()) return false;
    const cfg = getConfig();
    const app = window.App;
    const pl = app?.currentPlayer?.();
    const id = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const payload = {
      id,
      type: 'range',
      name: String(name || 'Gittata'),
      meters: Number(meters) || 9,
      shape: shape === 'cone' ? 'cone' : 'circle',
      playerId: pl?.id || '',
      character: pl?.char?.name || pl?.label || 'Giocatore',
      timestamp: Date.now(),
    };
    try {
      const res = await fetch(`${cfg.dbUrl}/ww_table/${encodeURIComponent(cfg.room)}/pings/${encodeURIComponent(id)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        window.UI?.toast?.(`Gittata mostrata sulla TV: ${payload.name} (${payload.meters} m)`, 2400);
      }
      return res.ok;
    } catch {
      return false;
    }
  }

  async function sendInstantLumos({ knowsLumos = false } = {}) {
    if (!isConnected()) return false;
    if (!knowsLumos) {
      window.UI?.toast?.('Non conosci Lumos/Nox: non puoi usarlo sulla mappa!');
      return false;
    }
    const cfg = getConfig();
    const app = window.App;
    const pl = app?.currentPlayer?.();
    const id = 'l_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const payload = {
      id,
      type: 'lumos',
      knowsLumos: true,
      playerId: pl?.id || '',
      character: pl?.char?.name || pl?.label || 'Giocatore',
      timestamp: Date.now(),
    };
    try {
      const res = await fetch(`${cfg.dbUrl}/ww_table/${encodeURIComponent(cfg.room)}/pings/${encodeURIComponent(id)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        window.UI?.toast?.('Lumos / Nox attivato direttamente sulla mappa!', 2200);
      }
      return res.ok;
    } catch {
      return false;
    }
  }

  async function sendInstantDeluminator({ mode = 'absorb', flameName = '' } = {}) {
    if (!isConnected()) return false;
    const cfg = getConfig();
    const app = window.App;
    const pl = app?.currentPlayer?.();
    const id = 'd_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const isRelease = mode === 'release';
    const isAll = mode === 'absorb_all';
    const payload = {
      id,
      type: 'deluminator',
      mode: isRelease ? 'release' : (isAll ? 'absorb_all' : 'absorb'),
      name: 'Deluminatore',
      sub: flameName
        ? `${isRelease ? 'Rilascia' : 'Assorbi'}: ${flameName}`
        : (isRelease ? 'Rilascia luce' : isAll ? 'Assorbi tutte le luci (stanza / 18 m)' : 'Assorbi luce'),
      playerId: pl?.id || '',
      character: pl?.char?.name || pl?.label || 'Robert Flint',
      timestamp: Date.now(),
    };
    try {
      const res = await fetch(`${cfg.dbUrl}/ww_table/${encodeURIComponent(cfg.room)}/pings/${encodeURIComponent(id)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        window.UI?.toast?.(
          isRelease ? 'Deluminatore: luce rilasciata sulla mappa!'
            : isAll ? 'Deluminatore: assorbite tutte le luci della zona!'
            : 'Deluminatore: luce assorbita dalla mappa!',
          2400
        );
      }
      return res.ok;
    } catch {
      return false;
    }
  }

  function stopTokensSync() {
    clearTimeout(tokensReconnectTimer);
    tokensReconnectTimer = null;
    if (tokensSource) {
      try { tokensSource.close(); } catch {}
      tokensSource = null;
    }
    stopCombatSync();
  }

  function startTokensSync() {
    stopTokensSync();
    if (!isConnected() || typeof EventSource !== 'function') return;
    const cfg = getConfig();
    const url = `${cfg.dbUrl}/ww_table/${encodeURIComponent(cfg.room)}/tokens.json`;

    try {
      const es = new EventSource(url);
      tokensSource = es;

      es.addEventListener('put', (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          const path = msg.path || '/';
          const data = msg.data;
          const parts = path.replace(/^\/+/, '').split('/').filter(Boolean);
          if (parts.length === 0) {
            tokensInitialLoaded = true;
            if (data && typeof data === 'object') {
              for (const [pid, val] of Object.entries(data)) {
                applyRemoteToken(pid, val, { isInitial: true });
              }
            }
            const curPl = window.App?.currentPlayer?.();
            if (curPl) ensurePlayerPublished(curPl);
          } else if (parts.length === 1) {
            const pid = parts[0];
            if (data && typeof data === 'object') {
              applyRemoteToken(pid, data, { isInitial: false });
            }
          } else {
            // Sub-path SSE da Firebase (es. /p1/conditions = null, /p1/hp/temp = 5)
            const pid = parts[0];
            const base = { ...(knownRemoteTokens.get(pid) || {}) };
            let cur = base;
            for (let i = 1; i < parts.length - 1; i++) {
              const k = parts[i];
              cur[k] = (cur[k] && typeof cur[k] === 'object') ? { ...cur[k] } : {};
              cur = cur[k];
            }
            const leaf = parts[parts.length - 1];
            if (data === null) delete cur[leaf];
            else cur[leaf] = data;
            applyRemoteToken(pid, base, { isInitial: false });
          }
        } catch (e) {
          console.warn('[FoundryBridge] Errore SSE tokens put:', e);
        }
      });

      es.addEventListener('patch', (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          const path = msg.path || '/';
          const data = msg.data;
          const parts = path.replace(/^\/+/, '').split('/').filter(Boolean);
          if (parts.length === 0 && data && typeof data === 'object') {
            for (const [pid, val] of Object.entries(data)) {
              if (val && typeof val === 'object') {
                applyRemoteToken(pid, val, { isInitial: false });
              }
            }
          } else if (parts.length >= 1 && data && typeof data === 'object') {
            const pid = parts[0];
            const base = { ...(knownRemoteTokens.get(pid) || {}) };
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
            applyRemoteToken(pid, base, { isInitial: false });
          }
        } catch (e) {
          console.warn('[FoundryBridge] Errore SSE tokens patch:', e);
        }
      });

      es.addEventListener('error', () => {
        stopTokensSync();
        if (isConnected()) {
          tokensReconnectTimer = setTimeout(startTokensSync, 5000);
        }
      });
      startCombatSync();
    } catch (e) {
      console.warn('[FoundryBridge] Impossibile aprire SSE tokens:', e);
    }
  }

  function sanitizeFirebaseObj(val) {
    if (Array.isArray(val)) return val.map(sanitizeFirebaseObj);
    if (val && typeof val === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(val)) {
        if (v === undefined) continue;
        const safeKey = String(k).replace(/[.$#\[\]\/]/g, '_');
        out[safeKey] = sanitizeFirebaseObj(v);
      }
      return out;
    }
    return val;
  }

  async function spawnMonster(monster, count = 1) {
    if (!isConnected() || !monster?.Name) return { ok: false };
    const cfg = getConfig();
    const qty = Math.max(1, Math.min(12, parseInt(count, 10) || 1));
    const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const payload = {
      type: 'spawn_monster',
      monster: sanitizeFirebaseObj(monster),
      count: qty,
      timestamp: Date.now(),
    };
    try {
      const res = await fetch(`${cfg.dbUrl}/ww_table/${encodeURIComponent(cfg.room)}/pings/${id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      window.UI?.toast?.(`Evocato su Foundry: ${monster.Name} (x${qty})`, 2600);
      return { ok: true };
    } catch (e) {
      window.UI?.toast?.(`Errore evocazione Foundry: ${e.message || 'rete'}`, 3000);
      return { ok: false, error: e.message };
    }
  }

  async function sendMetamorphGarmun(targetForm = 'toggle') {
    const cfg = getConfig();
    if (!cfg.dbUrl || !cfg.room) return false;
    const id = 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    try {
      const res = await fetch(`${cfg.dbUrl}/ww_table/${encodeURIComponent(cfg.room)}/pings/${encodeURIComponent(id)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'metamorph_garmun', form: targetForm, at: Date.now() }),
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  // =========================================================
  // 3. Test & Link Invito
  // =========================================================
  async function testConnection() {
    const cfg = getConfig();
    if (!cfg.dbUrl || !cfg.room) return { ok: false, error: 'Inserisci URL Firebase e Codice Stanza.' };
    if (!/^https:\/\//i.test(cfg.dbUrl)) return { ok: false, error: 'L\'URL deve iniziare con https://' };
    try {
      const url = `${cfg.dbUrl}/ww_table/${encodeURIComponent(cfg.room)}/ping.json`;
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ at: Date.now(), ok: true }),
      });
      if (!res.ok) return { ok: false, error: `HTTP ${res.status} — verifica l'URL e le regole Firebase.` };
      startTokensSync();
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message || 'Errore di rete' };
    }
  }

  function buildInviteUrl() {
    const cfg = getConfig();
    if (!cfg.dbUrl || !cfg.room) return '';
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(cfg))));
    return `${window.location.origin}${window.location.pathname}#foundry=${encodeURIComponent(b64)}`;
  }

  const Bridge = {
    _applyingRemote: false,
    getConfig,
    setConfig,
    isConnected,
    sendAction,
    sendRoll,
    sendRangePing,
    sendInstantLumos,
    sendInstantDeluminator,
    sendMetamorphGarmun,
    spawnMonster,
    refreshTurnBanner,
    pushTokenState,
    scheduleTokenPush,
    ensurePlayerPublished,
    startTokensSync,
    stopTokensSync,
    testConnection,
    buildInviteUrl,
  };

  window.FoundryBridge = Bridge;
})();
