/* =========================================================
   foundry-bridge.js — Ponte realtime (Firebase RTDB REST)
                       tra Grimorio mobile e Console GM Foundry
   ========================================================= */
(function () {
  'use strict';

  const STORAGE_KEY = 'ww_foundry_bridge_v1';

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

  window.FoundryBridge = {
    getConfig,
    setConfig,
    isConnected,
    sendAction,
    testConnection,
    buildInviteUrl,
  };
})();
