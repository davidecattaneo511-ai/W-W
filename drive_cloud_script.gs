/**
 * Wands & Wizards · Sincronizzazione Automatica su Google Drive (con Storico Versioni)
 *
 * COME ATTIVARLO (2 minuti, una sola volta):
 * 1. Vai su https://script.google.com/ -> "Nuovo progetto".
 * 2. Incolla questo codice e cambia SECRET_TOKEN con una parola segreta a tua scelta.
 * 3. Clicca "Esegui il deployment" -> "Nuovo deployment" -> Tipo: "Applicazione web".
 *    - Esegui come: "Me"
 *    - Chi può accedere: "Chiunque"
 * 4. Autorizza l'accesso a Google Drive e copia l'URL della Web App (/exec).
 * 5. Incolla URL e Token nell'app (icona ingranaggio -> Sincronizzazione Cloud -> Google Drive)
 *    e clicca "Copia Link Invito Cloud" per mandarlo ai tuoi giocatori!
 */

const SECRET_TOKEN = 'CAMBIA_QUESTO_TOKEN_SEGRETO';
const FOLDER_NAME = 'Wands & Wizards 5e - Cloud';
const BACKUP_FOLDER_NAME = 'Storico_Versioni';
const STATE_FILE_NAME = 'ww_party_state.json';
const MAX_BACKUPS = 30; // Mantiene le ultime 30 versioni su Google Drive

function getOrCreateFolder_(parent, name) {
  const it = parent ? parent.getFoldersByName(name) : DriveApp.getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return parent ? parent.createFolder(name) : DriveApp.createFolder(name);
}

function getStateFile_(folder) {
  const it = folder.getFilesByName(STATE_FILE_NAME);
  return it.hasNext() ? it.next() : null;
}

function readState_(folder) {
  const file = getStateFile_(folder);
  if (!file) return null;
  try {
    return JSON.parse(file.getBlob().getDataAsString('UTF-8'));
  } catch (e) {
    return null;
  }
}

function saveBackup_(folder, rawJson) {
  const bFolder = getOrCreateFolder_(folder, BACKUP_FOLDER_NAME);
  const stamp = Utilities.formatDate(new Date(), 'Europe/Rome', 'yyyy-MM-dd_HH-mm-ss');
  bFolder.createFile('ww_backup_' + stamp + '.json', rawJson, MimeType.PLAIN_TEXT);

  // Elimina i backup più vecchi oltre MAX_BACKUPS
  const files = [];
  const it = bFolder.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    files.push({ file: f, name: f.getName() });
  }
  if (files.length > MAX_BACKUPS) {
    files.sort((a, b) => a.name.localeCompare(b.name));
    const toRemove = files.length - MAX_BACKUPS;
    for (let i = 0; i < toRemove; i++) {
      files[i].file.setTrashed(true);
    }
  }
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.token !== SECRET_TOKEN) return jsonOut_({ ok: false, error: 'Token non valido' });
  const folder = getOrCreateFolder_(null, FOLDER_NAME);
  const state = readState_(folder);
  return jsonOut_({ ok: true, state: state, serverTime: Date.now() });
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonOut_({ ok: false, error: 'JSON non valido' });
  }
  if (!body || body.token !== SECRET_TOKEN) {
    return jsonOut_({ ok: false, error: 'Token non valido' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const folder = getOrCreateFolder_(null, FOLDER_NAME);
    const existing = readState_(folder);
    let nextState = existing;

    if (body.mode === 'player' && body.pid && body.char) {
      // Aggiornamento mirato di un singolo giocatore (nessun conflitto con altri!)
      if (!nextState || !Array.isArray(nextState.players)) {
        return jsonOut_({ ok: false, error: 'Inizializza prima la campagna dal Preside' });
      }
      nextState.players = nextState.players.map(pl => {
        if (pl.id !== body.pid) return pl;
        return {
          ...pl,
          label: body.char.name || pl.label,
          char: body.char,
        };
      });
      nextState.cloudUpdated = Date.now();
    } else if (body.mode === 'full' && body.state) {
      // Aggiornamento completo (dal Preside): preserva eventuali schede giocatori più recenti
      const incoming = body.state;
      if (existing && Array.isArray(existing.players) && Array.isArray(incoming.players) && !body.force) {
        incoming.players = incoming.players.map(pl => {
          const ex = existing.players.find(x => x.id === pl.id);
          if (ex && ex.char && pl.char && (ex.char.updated || 0) > (pl.char.updated || 0)) {
            return ex;
          }
          return pl;
        });
      }
      nextState = incoming;
      nextState.cloudUpdated = Date.now();
    } else {
      return jsonOut_({ ok: false, error: 'Payload non valido' });
    }

    const rawNext = JSON.stringify(nextState);
    if (existing) {
      saveBackup_(folder, JSON.stringify(existing));
    }
    const file = getStateFile_(folder);
    if (file) {
      file.setContent(rawNext);
    } else {
      folder.createFile(STATE_FILE_NAME, rawNext, MimeType.PLAIN_TEXT);
    }
    return jsonOut_({ ok: true, state: nextState, serverTime: Date.now() });
  } finally {
    lock.releaseLock();
  }
}
