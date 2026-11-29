// Accès au fichier de la base partagée (File System Access API).
// Le navigateur ne laisse pas écrire dans un chemin tapé à la main : on choisit le
// fichier une fois (dossier réseau, OneDrive, etc.), Chrome mémorise l'accès.
// Le « handle » est gardé dans l'IndexedDB de l'extension, commun aux options et à la base.
'use strict';

const BaseFichier = (() => {
  const DB = 'animex-toolkit', ST = 'kv', CLE = 'fichierBase';
  const TYPES = [{ description: 'Base des licences Animex', accept: { 'application/json': ['.json'] } }];

  function idb() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(ST);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function kv(mode, fn) {
    const db = await idb();
    return new Promise((res, rej) => {
      const tx = db.transaction(ST, mode);
      const req = fn(tx.objectStore(ST));
      tx.oncomplete = () => res(req && req.result);
      tx.onerror = () => rej(tx.error);
    });
  }

  const disponible = typeof window.showOpenFilePicker === 'function';
  const lireHandle = () => kv('readonly', s => s.get(CLE)).catch(() => null);
  const memoriser = h => kv('readwrite', s => s.put(h, CLE));
  const oublier = () => kv('readwrite', s => s.delete(CLE));

  async function choisirExistant() {
    const [h] = await window.showOpenFilePicker({ types: TYPES, id: 'animex-base', multiple: false });
    await memoriser(h);
    return h;
  }
  async function creerNouveau() {
    const h = await window.showSaveFilePicker({ types: TYPES, id: 'animex-base', suggestedName: 'base-licences-animex.json' });
    const f = await h.getFile();
    if (f.size === 0) await ecrire(h, JSON.stringify(baseVide(), null, 1));
    await memoriser(h);
    return h;
  }
  /** true si lecture/écriture accordée. demander=true seulement après un clic. */
  async function autorise(h, demander) {
    const o = { mode: 'readwrite' };
    try {
      if (await h.queryPermission(o) === 'granted') return true;
      if (!demander) return false;
      return (await h.requestPermission(o)) === 'granted';
    } catch { return false; }
  }
  async function lire(h) {
    const f = await h.getFile();
    return { texte: await f.text(), modif: f.lastModified, nom: f.name };
  }
  async function dateModif(h) { return (await h.getFile()).lastModified; }
  async function ecrire(h, texte) {
    const w = await h.createWritable();
    await w.write(texte);
    await w.close();
  }
  function baseVide() {
    return { format: 'animex-licences', version: 2, creeLe: new Date().toISOString(), lignes: [] };
  }
  /** Lit le contenu d'un fichier : base v2, ancienne sauvegarde v1, ou fichier vide. */
  function analyser(texte) {
    if (!texte || !texte.trim()) return baseVide();
    const j = JSON.parse(texte);
    const b = j.base && Array.isArray(j.base.lignes) ? j.base : j;
    if (!Array.isArray(b.lignes)) throw new Error('ce fichier n\'est pas une base de licences');
    return Object.assign(baseVide(), b, { format: 'animex-licences', version: 2 });
  }

  return { disponible, lireHandle, memoriser, oublier, choisirExistant, creerNouveau, autorise, lire, dateModif, ecrire, baseVide, analyser };
})();
