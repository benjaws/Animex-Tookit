// Base des licences : page autonome.
// - Page posée sur le disque réseau à côté du fichier .json de la base.
// - Liaison avec Animex par l'extension « Animex Toolkit » (pont-base.js), si elle est installée
//   et autorisée à accéder aux URL de fichier. Sans elle, la base reste consultable et modifiable.
// - Ouverte en fichier local (file://) : données dans localStorage, échanges par Sauvegarde/Restaurer.
'use strict';

// ------------------------------------------------------------
// Colonnes (ordre et intitulés = fichier Excel d'origine)
// src : 'animex' = réécrit à chaque fusion, 'animexSiVide' = rempli si vide, absent = saisie manuelle
// ------------------------------------------------------------
const COLONNES = [
  { k: 'numCantonal', t: 'Numéro cantonal', g: 'Licence', src: 'animex', vue: 1 },
  { k: 'noNational', t: 'No national', g: 'Licence', src: 'animex', vue: 1 },
  { k: 'type', t: 'Type (N, SC, R, SP, SV, SR)', court: 'Type', g: 'Licence', src: 'animex', vue: 1 },
  { k: 'intercantonale', t: 'Intercantonale O/N', court: 'Interc.', g: 'Licence', src: 'animex' },
  { k: 'vdPrincipal', t: 'VD principal O/N/NA', court: 'VD princ.', g: 'Licence', src: 'animex' },
  { k: 'titre', t: 'Titre', g: 'Licence', src: 'animex', vue: 1, long: 1 },
  { k: 'institut', t: 'Institut', g: 'Licence', src: 'animex', vue: 1 },
  { k: 'animalerie1', t: 'Animalerie 1', g: 'Licence', src: 'animex' },
  { k: 'animalerie2', t: 'Animalerie 2', g: 'Licence', src: 'animex' },
  { k: 'dirExp', t: 'Dir. Expérience', g: 'Licence', src: 'animex', vue: 1 },
  { k: 'dg', t: 'DG', g: 'Licence', src: 'animex', vue: 1 },
  { k: 'espece', t: 'Espèce', g: 'Animaux', src: 'animex', vue: 1 },
  { k: 'nbWT', t: 'nb WT', g: 'Animaux', src: 'animex' },
  { k: 'nbGM', t: 'nb GM', g: 'Animaux', src: 'animex' },
  { k: 'nbMutants', t: 'nb mutants', g: 'Animaux', src: 'animex' },
  { k: 'nbLarvesWT', t: 'nb larves/embryons WT', g: 'Animaux', src: 'animex' },
  { k: 'nbLarvesGM', t: 'nb larves/enbryons GM', court: 'nb larves/embryons GM', g: 'Animaux', src: 'animex' },
  { k: 'commonAM', t: 'Common A/M', g: 'Animaux' },
  { k: 'soumisLe', t: 'Soumis le', g: 'Suivi DAVI', src: 'animex', vue: 1, date: 1 },
  { k: 'recuLe', t: 'Reçu le', g: 'Suivi DAVI', date: 1, src: 'animex' },
  { k: 'collaboratrice', t: 'collaboratrice DAVI', g: 'Suivi DAVI', vue: 1, src: 'animexSiVide' },
  { k: 'renvoyeeRevision', t: 'Renvoyée pour revision le', g: 'Suivi DAVI', date: 1, src: 'animex' },
  { k: 'recuLe2', t: 'Reçu le', court: 'Reçu le (après révision)', g: 'Suivi DAVI', date: 1, src: 'animex' },
  { k: 'q1', t: 'Q1 le', g: 'Suivi DAVI', date: 1, src: 'animex' },
  { k: 'r1', t: 'R1 le', g: 'Suivi DAVI', date: 1, src: 'animex' },
  { k: 'q2', t: 'Q2 le', g: 'Suivi DAVI', date: 1, src: 'animex' },
  { k: 'r2', t: 'R2 le', g: 'Suivi DAVI', date: 1, src: 'animex' },
  { k: 'q3', t: 'Q3', g: 'Suivi DAVI', date: 1, src: 'animex' },
  { k: 'cea', t: 'CEA O/N/S (oui, non, simplifié)', court: 'CEA O/N/S', g: 'Commission (CEA)' },
  { k: 'ceaNote', t: '', court: '(colonne sans titre)', g: 'Commission (CEA)' },
  { k: 'ceaLe', t: 'CEA le', g: 'Commission (CEA)', date: 1, src: 'animex' },
  { k: 'comm1', t: '1er comm.', g: 'Commission (CEA)', src: 'animex' },
  { k: 'comm2', t: '2ème comm.', g: 'Commission (CEA)', src: 'animex' },
  { k: 'president', t: 'Président', g: 'Commission (CEA)', src: 'animex' },
  { k: 'qCea', t: 'Q CEA O/N', g: 'Commission (CEA)', src: 'animex' },
  { k: 'ceaQ1', t: 'CEA Q1', g: 'Commission (CEA)', date: 1, src: 'animex' },
  { k: 'ceaR1', t: 'CEA R1', g: 'Commission (CEA)', date: 1, src: 'animex' },
  { k: 'ceaQ2', t: 'CEA Q2', g: 'Commission (CEA)', date: 1, src: 'animex' },
  { k: 'ceaR2', t: 'CEA R2', g: 'Commission (CEA)', date: 1, src: 'animex' },
  { k: 'preavisLe', t: 'Préavis le', g: 'Commission (CEA)', date: 1, src: 'animex' },
  { k: 'recoCea', t: 'Recommandation CEA', g: 'Commission (CEA)' },
  { k: 'decision', t: 'Décision', g: 'Décision', src: 'animex', vue: 1 },
  { k: 'decisionFormM', t: 'Décision Form M', g: 'Décision' },
  { k: 'dateDecision', t: 'Date Décision', g: 'Décision', src: 'animex', date: 1 },
  { k: 'debutValidite', t: 'début Validité', g: 'Décision', src: 'animex', date: 1 },
  { k: 'finValidite', t: 'Fin Validité', g: 'Décision', src: 'animex', vue: 1, date: 1 },
  { k: 'chargesCea', t: 'Charges CEA O/N/I', g: 'Charges' },
  { k: 'detailsChargesCea', t: 'Détails charges CEA', g: 'Charges', long: 1 },
  { k: 'commissaire', t: 'Commissaire concerné', g: 'Charges' },
  { k: 'chargesDavi', t: 'Charges DAVI O/N', g: 'Charges', src: 'animexSiVide' },
  { k: 'detailsChargesDavi', t: 'Détails charges DAVI', g: 'Charges', src: 'animexSiVide', long: 1 },
  { k: 'delaiCharge', t: 'délai charge', g: 'Charges', date: 1 },
  { k: 'dateAction', t: 'Date Action', g: 'Suivi', vue: 1, date: 1 },
  { k: 'action', t: 'Action', g: 'Suivi', vue: 1, long: 1 },
  { k: 'finalisation', t: 'Finalisation', g: 'Suivi' },
  { k: 'osav', t: 'OSAV', g: 'Suivi' },
  { k: 'remarques', t: 'Remarques', g: 'Suivi', long: 1 },
  // Colonne ajoutée (pas dans l'Excel d'origine)
  { k: 'statutAnimex', t: 'Statut Animex', g: 'Licence', src: 'animex', vue: 1, ajout: 1 },
];
const PAR_CLE = Object.fromEntries(COLONNES.map(c => [c.k, c]));
const libelle = c => c.court || c.t;

// ------------------------------------------------------------
// Stockage : fichier partagé (voir base-fichier.js)
// Chaque champ porte son horodatage (_m[champ]) : à l'enregistrement, on relit
// le fichier, on n'y reporte que les champs modifiés ici, le plus récent gagne.
// Deux personnes peuvent ainsi travailler en même temps sans s'écraser.
// ------------------------------------------------------------
// --- Pont vers l'extension (window.postMessage <-> pont-base.js) ---
const Pont = (() => {
  let dispo = false, n = 0;
  const attentes = new Map();
  const ecouteurs = [];
  window.addEventListener('message', e => {
    const m = e.data;
    if (e.source !== window || !m || m.source !== 'animex-pont') return;
    if (m.type === 'pret') { dispo = true; return; }
    if (m.type) { ecouteurs.forEach(f => f(m)); return; }
    const a = attentes.get(m.id);
    if (a) { attentes.delete(m.id); clearTimeout(a.t); dispo = true; a.ok(m.reponse); }
  });
  function demander(type, donnees = {}, delai = 10000) {
    return new Promise((ok, ko) => {
      const id = 'q' + (++n);
      const t = setTimeout(() => { attentes.delete(id); ko(new Error('extension muette')); }, delai);
      attentes.set(id, { ok, t });
      window.postMessage(Object.assign({ source: 'animex-base', type, id }, donnees), '*');
    });
  }
  async function verifier() {
    if (dispo) return true;
    try { await demander('ping', {}, 1500); return true; } catch { return false; }
  }
  return { demander, verifier, ecouter: f => ecouteurs.push(f), get dispo() { return dispo; } };
})();
let configExtension = { president: 'Daniele Roppolo', presidentSuppleant: 'Annick Clerc Bérod' };
async function lireConfigExtension() {
  try { if (await Pont.verifier()) configExtension = Object.assign(configExtension, await Pont.demander('lire-config')); } catch { /* valeurs par défaut */ }
}
// ------------------------------------------------------------
// Préférences d'affichage : ordre des colonnes et colonnes du mode réduit.
// Rangées par utilisateur Animex dans le stockage local de l'extension (sur ce
// poste, jamais dans le fichier partagé), avec une copie dans ce navigateur
// qui sert aussi quand l'extension n'est pas là.
// ------------------------------------------------------------
const TRI_DEFAUT = { k: 'recuLe', sens: -1 };   // les plus récemment reçues d'abord
const CLE_PREFS_LOCALE = 'animexLicencesPrefs';
let prefs = { ordre: null, reduit: null };
let prefsUtilisateur = '';

function normaliserPrefs(p) {
  const existe = k => typeof k === 'string' && k in PAR_CLE;
  return {
    ordre: Array.isArray(p?.ordre) ? [...new Set(p.ordre.filter(existe))] : null,
    reduit: Array.isArray(p?.reduit) ? [...new Set(p.reduit.filter(existe))] : null,
  };
}
async function chargerPrefs() {
  let p = null, qui = '';
  try {
    if (await Pont.verifier()) {
      const r = await Pont.demander('lire-prefs');
      p = r && r.prefs; qui = (r && r.utilisateur) || '';
    }
  } catch { /* extension muette : préférences du navigateur */ }
  // Sans extension, ou première fois pour cet utilisateur : celles du navigateur
  if (!p) { try { p = JSON.parse(localStorage.getItem(CLE_PREFS_LOCALE) || 'null'); } catch { p = null; } }
  prefs = normaliserPrefs(p);
  prefsUtilisateur = qui;
}
let _minuteurPrefs = null;
function enregistrerPrefs() {
  try { localStorage.setItem(CLE_PREFS_LOCALE, JSON.stringify(prefs)); } catch { /* stockage bloqué */ }
  clearTimeout(_minuteurPrefs);
  _minuteurPrefs = setTimeout(() => { if (Pont.dispo) Pont.demander('ecrire-prefs', { prefs }).catch(() => {}); }, 300);
}
/** Toutes les colonnes dans l'ordre choisi ; une colonne ajoutée depuis se place après sa voisine d'origine. */
function colonnesOrdonnees() {
  if (!prefs.ordre || !prefs.ordre.length) return COLONNES;
  const res = prefs.ordre.map(k => PAR_CLE[k]);
  const connues = new Set(prefs.ordre);
  COLONNES.forEach((c, i) => {
    if (connues.has(c.k)) return;
    res.splice(i ? res.indexOf(COLONNES[i - 1]) + 1 : 0, 0, c);
  });
  return res;
}
const dansReduit = c => prefs.reduit ? prefs.reduit.includes(c.k) : !!c.vue;
/** Place la colonne k juste avant (ou après) la colonne cible. */
function deplacerColonne(k, cible, apres) {
  if (k === cible) return;
  const ordre = colonnesOrdonnees().map(c => c.k).filter(x => x !== k);
  const i = ordre.indexOf(cible);
  if (i < 0) return;
  ordre.splice(apres ? i + 1 : i, 0, k);
  prefs.ordre = ordre;
  enregistrerPrefs();
  afficher();
  if ($('#dlgColonnes').open) remplirDialogueColonnes();
}
function basculerReduit(k, oui) {
  const s = new Set(colonnesOrdonnees().filter(dansReduit).map(c => c.k));
  if (oui) s.add(k); else s.delete(k);
  prefs.reduit = [...s];
  enregistrerPrefs();
  afficher();
}

const MSG_SANS_PONT = "Extension Animex Toolkit non détectée : installez-la et, dans chrome://extensions → Détails, activez « Autoriser l'accès aux URL de fichier », puis rechargez cette page.";
const CLE_COLLECTE = 'licencesAnimex';
const CLE_FUSION_LOCALE = 'licencesDerniereFusion';
const CLE_ENVOIS = 'licencesEnvoisCommission';

let base = BaseFichier.baseVide();
let fichier = null;            // FileSystemFileHandle
let modifConnue = 0;           // lastModified du fichier à la dernière lecture/écriture
const sale = new Map();        // _cle -> Set(champs modifiés ici, pas encore écrits)
let _syncEnCours = false, _syncRelancer = false, _minuteurSync = null;

const maintenant = () => new Date().toISOString();
const quiSuisJe = () => localStorage.getItem('animexLicencesUtilisateur') || '';

/** Modifie un champ et le marque à écrire dans le fichier. */
function poser(ligne, k, val) {
  if ((ligne[k] ?? '') === (val ?? '')) return false;
  ligne[k] = val;
  _texteRecherche.delete(ligne); _cacheAttente.delete(ligne);
  if (typeof _cacheAnalyse !== 'undefined') _cacheAnalyse.delete(ligne);
  ligne._m = ligne._m || {};
  ligne._m[k] = maintenant();
  ligne._par = quiSuisJe();
  if (!sale.has(ligne._cle)) sale.set(ligne._cle, new Set());
  sale.get(ligne._cle).add(k);
  return true;
}
function nouvelleLigne() {
  const l = { _cle: nouvelleCle(), _m: {} };
  base.lignes.push(l);
  poser(l, '_creeLe', maintenant());
  return l;
}
function planifierSync(delai = 1200) {
  clearTimeout(_minuteurSync);
  _minuteurSync = setTimeout(synchroniser, delai);
  etatFichier('modifications en attente…');
}

/** Relit le fichier, y reporte les modifications locales, réécrit si besoin. */
async function synchroniser() {
  if (!fichier) return;
  if (_syncEnCours) { _syncRelancer = true; return; }
  _syncEnCours = true;
  clearTimeout(_minuteurSync);
  try {
    const { texte, modif } = await BaseFichier.lire(fichier);
    const disque = BaseFichier.analyser(texte);
    let conflits = 0;
    const aEcrire = sale.size > 0;
    for (const [cle, champs] of sale) {
      const loc = base.lignes.find(l => l._cle === cle);
      if (!loc) continue;
      let d = disque.lignes.find(l => l._cle === cle) || chercherMeme(disque.lignes, loc);
      if (!d) { disque.lignes.push(JSON.parse(JSON.stringify(loc))); continue; }
      if (d._cle !== cle && ligneOuverte === cle) ligneOuverte = d._cle;
      d._m = d._m || {};
      for (const k of champs) {
        const tl = loc._m?.[k] || '', td = d._m[k] || '';
        if (tl >= td) { d[k] = loc[k]; d._m[k] = tl; d._par = loc._par; }
        else conflits++;
      }
    }
    sale.clear();
    if (aEcrire) {
      disque.majLe = maintenant();
      await BaseFichier.ecrire(fichier, JSON.stringify(disque, null, 1));
      modifConnue = await BaseFichier.dateModif(fichier);
    } else modifConnue = modif;
    base = disque;
    afficher();
    rafraichirPanneau();
    etatFichier(aEcrire ? 'enregistré ' + new Date().toLocaleTimeString('fr-CH') : 'à jour ' + new Date().toLocaleTimeString('fr-CH'));
    if (conflits) bandeau(`${conflits} champ(s) modifié(s) entre-temps par quelqu'un d'autre : leur version, plus récente, est gardée.`, true);
  } catch (e) {
    etatFichier('⚠️ ' + (e.message || e), true);
    if (/permission|NotAllowed/i.test(String(e.name) + e.message)) afficherConnexion('prompt');
  } finally {
    _syncEnCours = false;
    if (_syncRelancer) { _syncRelancer = false; synchroniser(); }
  }
}
/** Même licence déjà créée par quelqu'un d'autre (même n° national ou cantonal) ? */
function chercherMeme(lignes, loc, avecSupprimees = false) {
  const nat = String(loc.noNational || '').trim(), can = String(loc.numCantonal || '').trim().toUpperCase();
  const vivantes = avecSupprimees ? lignes : lignes.filter(l => !l._supprime);
  return vivantes.find(l => nat && String(l.noNational || '').trim() === nat)
      || vivantes.find(l => can && String(l.numCantonal || '').trim().toUpperCase() === can);
}
/** Le fichier a-t-il changé (autre poste) ? */
async function surveiller() {
  if (!fichier || _syncEnCours || document.visibilityState !== 'visible') return;
  try { if (await BaseFichier.dateModif(fichier) !== modifConnue) synchroniser(); } catch { /* réseau coupé : on réessaiera */ }
}
setInterval(surveiller, 15000);
document.addEventListener('visibilitychange', surveiller);
window.addEventListener('focus', surveiller);
window.addEventListener('beforeunload', e => { if (sale.size) { synchroniser(); e.preventDefault(); e.returnValue = ''; } });

function lireCollecte() {
  return Pont.verifier().then(ok => ok ? Pont.demander('lire-collecte') : null).catch(() => null);
}

// --- Connexion au fichier ---
function etatFichier(texte, alerte) {
  const nom = fichier ? fichier.name : 'aucun fichier';
  $('#etatFichier').innerHTML = `📁 <b>${echappe(nom)}</b> · <span class="${alerte ? 'alerte' : ''}">${echappe(texte || '')}</span>`;
}
function afficherConnexion(etat) {
  const z = $('#connexion');
  z.hidden = false;
  $('#tableau').closest('.tableau-cadre').hidden = true;
  $('#vide').hidden = true;
  $('#btnAutoriser').hidden = etat !== 'prompt';
  $('#connexionTexte').innerHTML = etat === 'prompt'
    ? `La base partagée <b>${echappe(fichier?.name || '')}</b> est configurée. Chrome demande de confirmer l'accès à chaque redémarrage.`
    : !BaseFichier.disponible
      ? 'Ce navigateur ne permet pas d\'ouvrir un fichier partagé (il faut Chrome ou Edge récent).'
      : 'Aucune base configurée sur ce poste. Choisissez le fichier partagé (par ex. sur le lecteur réseau), ou créez-en un.';
}
async function connecter(h, demander) {
  if (!await BaseFichier.autorise(h, demander)) { fichier = h; afficherConnexion('prompt'); return false; }
  fichier = h;
  $('#connexion').hidden = true;
  $('#tableau').closest('.tableau-cadre').hidden = false;
  await synchroniser();
  await fusionnerAnimex({ silencieux: true });
  return true;
}

// ------------------------------------------------------------
// Conversion Animex → colonnes
// ------------------------------------------------------------
const TYPES = {
  NEW_APPLICATION: 'N',
  RENEWAL_APPLICATION: 'R', RENEWAL: 'R',
  SUPPLEMENTARY_APPLICATION: 'SC',
  PERSONNEL_SUPPLEMENTARY: 'SP',
};
const STATUTS = {
  DRAFT: 'Brouillon', DRAFT_PENDING_RM: 'Brouillon (RM)', DRAFT_PENDING_SDI: 'Brouillon (SDI)', DRAFT_PENDING_AWOI: 'Brouillon (AWOI)',
  SUBMITTED: 'Soumise', RECEIVED: 'Reçue',
  RETURNED_FOR_ANSWER: 'Renvoyée pour réponse', RESUBMITTED_WITH_ANSWER: 'Resoumise avec réponse',
  RETURNED_FOR_REWRITE: 'Renvoyée pour révision', RETURNED_FOR_REWRITE_PENDING_SDI: 'Révision (SDI)',
  RETURNED_FOR_REWRITE_PENDING_AWO: 'Révision (AWOI)', RETURNED_FOR_REWRITE_PENDING_AWOI: 'Révision (AWOI)',
  RESUBMITTED_WITH_REWRITE: 'Resoumise après révision',
  AWAITING_CM_STATEMENT: 'Attente préavis CEA', CM_STATEMENT_SUBMITTED: 'Préavis CEA rendu',
  APPROVED_ON_HOLD: 'Autorisée (délai de recours)', DECIDING_DEADLINE: 'Délai de recours', APPEALED: 'Recours',
  APPROVED: 'Autorisée', REJECTED: 'Refusée', WITHDRAWN: 'Retirée', REPLACED: 'Remplacée', EXPIRED: 'Échue', TERMINATED: 'Terminée',
};
const DECISIONS_FINALES = { APPROVED: 'Autorisée', REJECTED: 'Refusée', WITHDRAWN: 'Retirée' };

function dateCH(iso) {
  if (!iso) return '';
  const s = String(iso);
  // Bornes de validité (00:00:00 / 23:59:59, « Z » fictif) ou sans fuseau : on garde le jour écrit.
  // Vrais horodatages (soumission…) : convertis à l'heure suisse.
  const jourSeul = !/Z$|[+-]\d\d:?\d\d$/.test(s) || /T(00:00:00|23:59:59)/.test(s);
  let d = jourSeul ? new Date(s.slice(0, 10) + 'T12:00:00') : new Date(s);
  if (isNaN(d)) return s;
  return d.toLocaleDateString('fr-CH', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
// --- Délais de la commission (CEA) ---
// 30 jours pour la 1re prise de position (préavis ou questions), 15 jours après chaque réponse.
// Questions en attente du chercheur : le délai de la commission ne court pas.
const DELAI_CEA_PREMIER = 30, DELAI_CEA_SUIVANT = 15;
const plusJours = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); x.setHours(23, 59, 59, 999); return x; };

/** { depuis, delai, echeance } si la commission doit se prononcer, sinon null. */
function attenteCea(l) {
  const h = Array.isArray(l._historique) && l._historique.length ? [...l._historique].sort((a, b) => (a.d < b.d ? -1 : 1)) : null;
  if (h) {
    const iCea = h.findIndex(e => e.s === 'AWAITING_CM_STATEMENT');
    if (iCea < 0) return null;
    const dernier = h[h.length - 1];
    const phase = h.slice(iCea);
    let delai;
    if (dernier.s === 'RESUBMITTED_WITH_ANSWER' && phase.includes(dernier)) delai = DELAI_CEA_SUIVANT;
    else if (dernier.s === 'AWAITING_CM_STATEMENT') delai = phase.some(e => e.s === 'RESUBMITTED_WITH_ANSWER') ? DELAI_CEA_SUIVANT : DELAI_CEA_PREMIER;
    else return null;
    const depuis = new Date(dernier.d);
    return { depuis, delai, echeance: plusJours(depuis, delai) };
  }
  // Sans historique (ligne saisie à la main / Excel) : d'après les colonnes
  if (!versDate(l.ceaLe) || versDate(l.preavisLe) || String(l.decision || '').trim()) return null;
  for (const [q, r] of [['ceaQ2', 'ceaR2'], ['ceaQ1', 'ceaR1']]) {
    if (versDate(l[r])) return { depuis: versDate(l[r]), delai: DELAI_CEA_SUIVANT, echeance: plusJours(versDate(l[r]), DELAI_CEA_SUIVANT) };
    if (versDate(l[q])) return null;   // questions posées, réponse attendue du chercheur
  }
  return { depuis: versDate(l.ceaLe), delai: DELAI_CEA_PREMIER, echeance: plusJours(versDate(l.ceaLe), DELAI_CEA_PREMIER) };
}
const _cacheAttente = new WeakMap();
function attenteCeaMemo(l) {
  if (!_cacheAttente.has(l)) _cacheAttente.set(l, attenteCea(l));
  return _cacheAttente.get(l);
}
/** Jours de retard de la commission (> 0), sinon 0. */
function retardCea(l, auj = new Date()) {
  const a = attenteCeaMemo(l);
  return a && auj > a.echeance ? Math.ceil((auj - a.echeance) / 86400000) : 0;
}
/** Terminée = approuvée (même échue/remplacée depuis), refusée ou retirée. En cours = le reste. */
const STATUTS_FINAUX = ['APPROVED', 'APPROVED_ON_HOLD', 'REJECTED', 'WITHDRAWN'];
function estTerminee(l) {
  if (/autoris|accord|refus|retir|^o(ui)?$/i.test(String(l.decision || '').trim())) return true;
  if (/autoris|refus|retir|échue|terminée|remplacée/i.test(l.statutAnimex || '')) return true;
  return Array.isArray(l._historique) && l._historique.some(e => STATUTS_FINAUX.includes(e.s));
}
const enCours = l => !estTerminee(l);

const estLarve = espece => /larv|embry|œuf|oeuf/i.test(espece || '');

function versColonnes(d) {
  const v = {};
  v.numCantonal = d.cantonalNumber || '';
  v.noNational = d.nationalNumber != null ? String(d.nationalNumber) : '';
  v.type = TYPES[d.applicationType] || d.applicationType || '';
  v.intercantonale = d.intercantonal ? 'O' : 'N';
  v.vdPrincipal = !d.intercantonal ? 'NA' : (d.cantonalAuthority === 'VD' ? 'O' : 'N');
  v.titre = d.title || '';
  v.institut = d.instituteName || '';
  v.dirExp = d.studyDirector || '';
  v.dg = d.severityDegree != null ? String(d.severityDegree) : '';
  v.espece = (d.especes || []).join(', ');
  v.soumisLe = dateCH(d.submissionDate);
  v.statutAnimex = STATUTS[d.applicationStatus] || d.applicationStatus || '';
  v.decision = DECISIONS_FINALES[d.applicationStatus] || '';
  v.dateDecision = v.decision ? dateCH(d.autorisation?.decisionDate || d.authorizedAt) : '';
  v.debutValidite = dateCH(d.autorisation?.validFrom || d.validFrom);
  v.finValidite = dateCH(d.autorisation?.validTo || d.validityTo);

  if (d.detail) {
    const a = d.detail.animaleries || [];
    v.animalerie1 = a[0] || '';
    v.animalerie2 = a.slice(1).join(', ');
    let wt = 0, gm = 0, mut = 0, lwt = 0, lgm = 0;
    (d.detail.lots || []).forEach(l => {
      const n = Number(l.total) || 0;
      if (estLarve(l.espece)) { if (l.gm) lgm += n; else lwt += n; }
      else if (l.gm) gm += n;
      else if (l.lignee) mut += n;   // lignée contraignante non GM
      else wt += n;
    });
    Object.assign(v, { nbWT: wt || '', nbGM: gm || '', nbMutants: mut || '', nbLarvesWT: lwt || '', nbLarvesGM: lgm || '' });
    for (const k of ['nbWT', 'nbGM', 'nbMutants', 'nbLarvesWT', 'nbLarvesGM']) v[k] = v[k] === '' ? '' : String(v[k]);
    const especes = [...new Set((d.detail.lots || []).map(l => l.espece).filter(Boolean))];
    if (especes.length) v.espece = especes.join(', ');
  }
  if (Array.isArray(d.historique) && d.historique.length) Object.assign(v, colonnesHistorique(d.historique));
  if (Array.isArray(d.commission) && d.commission.length) {
    // Président (réglé dans l'extension) : lui s'il est membre, sinon son remplaçant ;
    // il n'est pas compté parmi les commissaires désignés.
    const pres = trouverPresident(d.commission);
    if (pres) v.president = pres;
    const comms = d.commission.filter(n => n !== pres);
    v.comm1 = comms[0] || '';
    v.comm2 = comms.slice(1).join(', ');
  }
  if (d.autorisation && !d.autorisation.erreur) {
    const ch = d.autorisation.charges || [];
    v.chargesDavi = ch.length ? 'O' : 'N';
    v.detailsChargesDavi = ch.join('\n— ');
  }
  return v;
}

/**
 * Historique des statuts → colonnes de suivi.
 * Phase DAVI = avant le 1er « Awaiting CM Statement », phase CEA = après.
 *  Soumis le = 1er Submitted · Reçu le = 1er Received (collaboratrice = qui l'a reçue)
 *  Renvoyée pour révision = 1er Returned for rewrite · Reçu le (2) = 1er Received après Resubmitted with rewrite
 *  Q1-Q3 / R1-R2 = Returned for answer / Resubmitted with answer en phase DAVI
 *  CEA le = 1er Awaiting CM Statement · CEA Q/R = Returned/Resubmitted for answer en phase CEA
 *  Préavis le = 1er Received après le dernier Awaiting CM Statement
 *  Date décision = Approved on hold (sinon Approved / Refusée / Retirée)
 */
function colonnesHistorique(h) {
  const v = {};
  const jour = e => e ? dateCH(e.d) : '';
  const premier = (st, apres = '') => h.find(e => e.s === st && e.d > apres);
  const sub = premier('SUBMITTED'); v.soumisLe = jour(sub);
  const rec = premier('RECEIVED');
  v.recuLe = jour(rec);
  if (rec && rec.p && !/^system$/i.test(rec.p)) v.collaboratrice = rec.p;
  const rev = premier('RETURNED_FOR_REWRITE'); v.renvoyeeRevision = jour(rev);
  const resub = rev && premier('RESUBMITTED_WITH_REWRITE', rev.d);
  if (resub) v.recuLe2 = jour(premier('RECEIVED', resub.d));
  const cea = premier('AWAITING_CM_STATEMENT');
  v.ceaLe = jour(cea);
  const finDavi = cea ? cea.d : '\uffff';
  // Paires question/réponse dans l'ordre
  const paires = (debut, fin) => {
    const out = [];
    h.forEach(e => {
      if (e.d <= debut || e.d >= fin) return;
      if (e.s === 'RETURNED_FOR_ANSWER') {
        // Plusieurs renvois dans le même round (questions à des moments différents) : on garde le dernier
        const cour = out[out.length - 1];
        if (cour && !cour.r) cour.q = e; else out.push({ q: e });
      }
      else if (e.s === 'RESUBMITTED_WITH_ANSWER' && out.length && !out[out.length - 1].r) out[out.length - 1].r = e;
    });
    return out;
  };
  const davi = paires('', finDavi);
  ['1', '2', '3'].forEach((n, i) => { if (davi[i]) { v['q' + n] = jour(davi[i].q); if (n !== '3') v['r' + n] = jour(davi[i].r); } });
  if (cea) {
    const pc = paires(cea.d, '\uffff');
    v.qCea = pc.length ? 'O' : 'N';
    ['1', '2'].forEach((n, i) => { if (pc[i]) { v['ceaQ' + n] = jour(pc[i].q); v['ceaR' + n] = jour(pc[i].r); } });
    const dernierCea = [...h].reverse().find(e => e.s === 'AWAITING_CM_STATEMENT');
    v.preavisLe = jour(premier('RECEIVED', dernierCea.d));
  }
  const decision = premier('APPROVED_ON_HOLD') || premier('APPROVED') || premier('REJECTED') || premier('WITHDRAWN');
  if (decision) v.dateDecision = jour(decision);
  return v;
}

function poserHistorique(ligne, h) {
  if (Array.isArray(h) && h.length && JSON.stringify(ligne._historique || []) !== JSON.stringify(h)) poser(ligne, '_historique', h);
}
function trouverLigne(v) {
  // Inclut les lignes supprimées : une licence supprimée ne revient pas à la collecte suivante
  return chercherMeme(base.lignes, v, true);
}

/** Président parmi des noms : lui s'il en fait partie, sinon son remplaçant. */
function trouverPresident(noms) {
  const memeNom = (a, b) => a && b && normal(a) === normal(b);
  const { president, presidentSuppleant } = configExtension;
  return noms.find(n => memeNom(n, president)) || noms.find(n => memeNom(n, presidentSuppleant)) || '';
}
/** Mêmes commissaires qu'Animex, dans un autre ordre (choisi dans l'avis) : on garde l'ordre de la base. */
function garderOrdreCommissaires(ligne, v) {
  if (!('comm1' in v)) return;
  const ens = (a, b) => [a, b].flatMap(x => String(x || '').split(',')).map(normal).filter(Boolean).sort().join('|');
  if (ens(ligne.comm1, ligne.comm2) === ens(v.comm1, v.comm2)) { delete v.comm1; delete v.comm2; }
}

/** Mails « SEND EMAIL » envoyés à la commission depuis Animex : date CEA + commissaires. */
async function appliquerEnvoisCommission(envois) {
  const liste = Object.values(envois || {});
  if (!liste.length || !fichier) return;
  const faits = [], noms = [];
  for (const e of liste) {
    const can = String(e.numCantonal || '').trim().toUpperCase();
    let l = base.lignes.find(x => !x._supprime && x._animexId === e.applicationId)
         || (can && base.lignes.find(x => !x._supprime && String(x.numCantonal || '').trim().toUpperCase() === can));
    if (!l && can) { l = nouvelleLigne(); poser(l, 'numCantonal', e.numCantonal); poser(l, '_animexId', e.applicationId); }
    if (l) {
      if (!l._animexId) poser(l, '_animexId', e.applicationId);
      poser(l, 'ceaLe', dateCH(e.envoyeLe));
      if (e.commissaire1) poser(l, 'comm1', e.commissaire1);
      if (e.commissaire2) poser(l, 'comm2', e.commissaire2);
      const pres = trouverPresident(e.membres || []);
      if (pres) poser(l, 'president', pres);
      noms.push(l.numCantonal || e.ref);
    }
    faits.push(e);   // introuvable et sans n° cantonal : on n'insiste pas
  }
  Pont.demander('envois-appliques', { ids: faits.map(e => e.applicationId), dates: Object.fromEntries(faits.map(e => [e.applicationId, e.envoyeLe])) }).catch(() => {});
  if (noms.length) {
    await synchroniser();
    bandeau(`📧 Envoi à la commission repris dans la base : <b>${noms.map(echappe).join(', ')}</b> (date CEA et commissaires).`);
  }
}

async function fusionnerAnimex({ silencieux } = {}) {
  if (!fichier) return;
  const it = await lireCollecte();
  if (it && it[CLE_ENVOIS]) await appliquerEnvoisCommission(it[CLE_ENVOIS]);
  const collecte = it && it[CLE_COLLECTE];
  if (!collecte || !collecte.demandes) {
    if (!silencieux) bandeau(Pont.dispo ? 'Aucune collecte Animex sur ce poste. Sur Animex, page « Applications for animal experiments », cliquez sur 📥 Collecter les licences.' : MSG_SANS_PONT, true);
    return;
  }
  if (silencieux && collecte.maj && it[CLE_FUSION_LOCALE] && collecte.maj <= it[CLE_FUSION_LOCALE]) return;
  let ajouts = 0, majs = 0;
  Object.values(collecte.demandes).forEach(d => {
    const v = versColonnes(d);
    let ligne = trouverLigne(v);
    if (!ligne) { ligne = nouvelleLigne(); ajouts++; }
    garderOrdreCommissaires(ligne, v);
    let change = false;
    for (const [k, val] of Object.entries(v)) {
      const col = PAR_CLE[k];
      if (!col || val === '' || val == null) continue;
      if (col.src === 'animexSiVide' && String(ligne[k] || '').trim()) continue;
      if (poser(ligne, k, val)) change = true;
    }
    if (ligne._animexId !== d.id) poser(ligne, '_animexId', d.id);
    poserHistorique(ligne, d.historique);
    if (change) majs++;
  });
  Pont.demander('fusion-faite', { maj: collecte.maj || maintenant() }).catch(() => {});
  await synchroniser();
  bandeau(`Animex : <b>${ajouts}</b> licence(s) ajoutée(s), <b>${Math.max(0, majs - ajouts)}</b> mise(s) à jour.`);
}

// ------------------------------------------------------------
// Affichage du tableau
// ------------------------------------------------------------
const $ = s => document.querySelector(s);
let tri = { ...TRI_DEFAUT };
let ligneOuverte = null;

function nouvelleCle() { return 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function echappe(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

const _cacheDates = new Map();
function versDate(s) {
  s = String(s || '');
  if (_cacheDates.has(s)) return _cacheDates.get(s);
  const d = lireDate(s);
  _cacheDates.set(s, d);
  return d;
}
function lireDate(s) {
  const m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if (!m) return null;
  const an = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  return new Date(an, Number(m[2]) - 1, Number(m[1]));
}
const COLLATEUR = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
/** Texte normalisé de toutes les colonnes d'une ligne (recherche globale), calculé une seule fois. */
const _texteRecherche = new WeakMap();
function texteLigne(l) {
  let t = _texteRecherche.get(l);
  if (t === undefined) { t = normal(COLONNES.map(c => l[c.k] ?? '').join('\u0001')); _texteRecherche.set(l, t); }
  return t;
}
function comparer(a, b, k) {
  const col = PAR_CLE[k], va = a[k] ?? '', vb = b[k] ?? '';
  if (col?.date) return (versDate(va)?.getTime() ?? -Infinity) - (versDate(vb)?.getTime() ?? -Infinity);
  const na = Number(va), nb = Number(vb);
  if (va !== '' && vb !== '' && !isNaN(na) && !isNaN(nb)) return na - nb;
  return COLLATEUR.compare(String(va), String(vb));
}

function colonnesVisibles() {
  const cols = colonnesOrdonnees();
  return $('#toutesColonnes').checked ? cols : cols.filter(dansReduit);
}

// --- Filtres par colonne (ligne sous les en-têtes, comme les filtres Excel) ---
// Texte : « contient » (sans tenir compte des accents/majuscules).
// Dates et nombres : aussi « >01.01.2026 », « <=31.12.2026 », « 2026 », « >10 ».
// « (vide) » / « (rempli) » dans les menus déroulants.
const filtresCol = {};
const MAX_CHOIX_MENU = 15;

function testerFiltre(col, valeur, filtre) {
  const v = String(valeur ?? '').trim();
  if (filtre === '∅') return v === '';
  if (filtre === '✓') return v !== '';
  if (filtre.startsWith('=')) return normal(v) === normal(filtre.slice(1));
  const m = filtre.match(/^(<=|>=|<|>)\s*(.+)$/);
  if (m) {
    let a, b;
    if (col.date) { a = versDate(v)?.getTime(); b = versDate(m[2])?.getTime() ?? (/^\d{4}$/.test(m[2]) ? new Date(+m[2], 0, 1).getTime() : undefined); }
    else { a = parseFloat(v.replace(',', '.')); b = parseFloat(m[2].replace(',', '.')); }
    if (a == null || b == null || isNaN(a) || isNaN(b)) return false;
    return m[1] === '<' ? a < b : m[1] === '>' ? a > b : m[1] === '<=' ? a <= b : a >= b;
  }
  return normal(v).includes(normal(filtre));
}

function lignesFiltrees() {
  const q = normal($('#recherche').value);
  const f = $('#filtre').value;
  const dans3mois = new Date(); dans3mois.setMonth(dans3mois.getMonth() + 3);
  const aujourdhui = new Date();
  const actifs = Object.entries(filtresCol).filter(([, v]) => v !== '');
  return base.lignes.filter(l => {
    if (l._supprime) return false;
    if (q && !texteLigne(l).includes(q)) return false;
    for (const [k, v] of actifs) if (!testerFiltre(PAR_CLE[k], l[k], v)) return false;
    if (f === 'encours') return enCours(l);
    if (f === 'retard') return retardCea(l, aujourdhui) > 0;
    if (f === 'autorisees') return /autoris|accord|oui|^o$/i.test(l.decision || '');
    if (f === 'echeance') { const d = versDate(l.finValidite); return d && d >= aujourdhui && d <= dans3mois; }
    if (f === 'action') return !!String(l.action || '').trim();
    return true;
  }).sort((a, b) => comparer(a, b, tri.k) * tri.sens);
}

/** Valeurs distinctes d'une colonne, si elles sont peu nombreuses (→ menu déroulant). */
function choixColonne(c) {
  if (c.long || c.date) return null;
  const vals = new Set();
  for (const l of base.lignes) {
    if (l._supprime) continue;
    const v = String(l[c.k] ?? '').trim();
    if (v) vals.add(v);
    if (vals.size > MAX_CHOIX_MENU) return null;
  }
  return vals.size >= 1 ? [...vals].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })) : null;
}

let _signatureEntetes = '';
function afficherEntetes(cols) {
  // On ne reconstruit les filtres que si les colonnes ou leurs menus changent :
  // sinon la saisie dans un filtre perdrait le focus.
  const menus = cols.map(c => choixColonne(c));
  const sig = cols.map((c, i) => c.k + ':' + (menus[i] || []).join('|')).join(';');
  const thead = $('#tableau thead');
  if (sig !== _signatureEntetes) {
    _signatureEntetes = sig;
    thead.innerHTML = '<tr class="titres">' + cols.map(c =>
      `<th data-k="${c.k}" draggable="true" title="${echappe(c.t || libelle(c))} · cliquer pour trier, glisser pour déplacer">${echappe(libelle(c))}</th>`).join('') + '</tr>'
      + '<tr class="filtres">' + cols.map((c, i) => {
        const val = filtresCol[c.k] || '';
        if (menus[i]) {
          const opts = [['', 'tous'], ['∅', '(vide)'], ['✓', '(rempli)']].concat(menus[i].map(v => ['=' + v, v]));
          return `<th><select data-filtre="${c.k}" class="${val ? 'actif' : ''}">` + opts.map(([v, t]) =>
            `<option value="${echappe(v)}"${v === val ? ' selected' : ''}>${echappe(t)}</option>`).join('') + '</select></th>';
        }
        const aide = c.date ? 'ex. 2026, >01.01.2026' : (['nbWT', 'nbGM', 'nbMutants', 'nbLarvesWT', 'nbLarvesGM', 'dg'].includes(c.k) ? 'ex. >10' : 'filtrer…');
        return `<th><input data-filtre="${c.k}" value="${echappe(val)}" placeholder="${aide}" class="${val ? 'actif' : ''}"></th>`;
      }).join('') + '</tr>';
  }
  thead.querySelectorAll('tr.titres th').forEach(th => {
    th.classList.toggle('tri-asc', th.dataset.k === tri.k && tri.sens > 0);
    th.classList.toggle('tri-desc', th.dataset.k === tri.k && tri.sens < 0);
  });
  const n = Object.values(filtresCol).filter(Boolean).length + ($('#recherche').value.trim() ? 1 : 0) + ($('#filtre').value !== 'toutes' ? 1 : 0);
  $('#btnEffacerFiltres').hidden = n === 0;
  $('#btnEffacerFiltres').textContent = `✕ Effacer les filtres (${n})`;
}

function classeStatut(s) {
  if (/autoris/i.test(s)) return 'ok';
  if (/refus|retir|échu/i.test(s)) return 'non';
  if (s) return 'attente';
  return '';
}

// Rendu « fenêtré » : seules les lignes visibles (+ une marge) sont dans le DOM,
// des lignes vides en haut et en bas gardent la hauteur totale pour la barre de défilement.
let _affichage = { lignes: [], cols: [], debut: -1, fin: -1 };
let _hLigne = 38;                 // mesurée au premier rendu
const MARGE_LIGNES = 25, PAS_FENETRE = 10;

function htmlLigne(l, cols, auj, dans3mois) {
  return '<tr data-cle="' + l._cle + '"' + (l._cle === ligneOuverte ? ' class="active"' : '') + '>' + cols.map(c => {
    const v = l[c.k] ?? '';
    let html = echappe(v);
    if (c.k === 'statutAnimex' && v) html = `<span class="etat ${classeStatut(v)}">${html}</span>`;
    if (c.k === 'statutAnimex') {
      const a = attenteCeaMemo(l), j = retardCea(l, auj);
      if (j) html += ` <span class="retard" title="Commission : ${a.delai} jours depuis le ${a.depuis.toLocaleDateString('fr-CH')}, échéance ${a.echeance.toLocaleDateString('fr-CH')}">⏰ CEA +${j} j</span>`;
    }
    if (c.k === 'finValidite') { const d = versDate(v); if (d && d >= auj && d <= dans3mois) html = `<span class="echeance">${html}</span>`; }
    return `<td class="${c.k === 'titre' ? 'col-titre' : ''}" title="${html === '' ? '' : echappe(v)}">${html}</td>`;
  }).join('') + '</tr>';
}
function rendreFenetre(force) {
  const { lignes, cols } = _affichage;
  const cadre = $('.tableau-cadre');
  const haut = Math.max(0, cadre.scrollTop - $('#tableau thead').offsetHeight);
  let debut = Math.floor(haut / _hLigne) - MARGE_LIGNES;
  let fin = Math.ceil((haut + cadre.clientHeight) / _hLigne) + MARGE_LIGNES;
  debut = Math.max(0, Math.floor(debut / PAS_FENETRE) * PAS_FENETRE);
  fin = Math.min(lignes.length, Math.ceil(fin / PAS_FENETRE) * PAS_FENETRE);
  // Liste raccourcie (filtre) alors qu'on avait défilé loin : on cale la fenêtre sur la fin
  const nbFenetre = Math.ceil(cadre.clientHeight / _hLigne) + 2 * MARGE_LIGNES;
  debut = Math.min(debut, Math.max(0, Math.floor((lignes.length - nbFenetre) / PAS_FENETRE) * PAS_FENETRE));
  fin = Math.max(fin, Math.min(lignes.length, debut + nbFenetre));
  if (!force && debut === _affichage.debut && fin === _affichage.fin) return;
  _affichage.debut = debut; _affichage.fin = fin;
  const auj = new Date(), dans3mois = new Date(); dans3mois.setMonth(dans3mois.getMonth() + 3);
  const espace = h => h > 0 ? `<tr class="espaceur" aria-hidden="true"><td colspan="${cols.length}" style="height:${h}px"></td></tr>` : '';
  const tbody = $('#tableau tbody');
  tbody.innerHTML = espace(debut * _hLigne)
    + lignes.slice(debut, fin).map(l => htmlLigne(l, cols, auj, dans3mois)).join('')
    + espace((lignes.length - fin) * _hLigne);
  // Hauteur réelle d'une ligne (police, zoom) : on corrige une fois si besoin
  const tr = tbody.querySelector('tr[data-cle]');
  const h = tr && tr.getBoundingClientRect().height;
  if (h && Math.abs(h - _hLigne) > 0.5) { _hLigne = h; rendreFenetre(true); }
}
let _rafDefilement = 0;
$('.tableau-cadre').addEventListener('scroll', () => {
  if (_rafDefilement) return;
  _rafDefilement = requestAnimationFrame(() => { _rafDefilement = 0; rendreFenetre(false); });
}, { passive: true });
window.addEventListener('resize', () => rendreFenetre(false));

// « Date Action » transmises à l'extension pour l'onglet « Mes tâches » d'Animex
let _signatureActions = '', _minuteurActions = null;
function transmettreActions() {
  clearTimeout(_minuteurActions);
  _minuteurActions = setTimeout(() => {
    if (!Pont.dispo || !fichier) return;
    const lignes = base.lignes.filter(l => !l._supprime && String(l.dateAction || '').trim())
      .map(l => ({ ref: l.numCantonal || (l.noNational ? 'N° ' + l.noNational : ''), titre: l.titre || '', action: l.action || '', dateAction: l.dateAction, animexId: l._animexId || '' }));
    const sig = JSON.stringify(lignes);
    if (sig === _signatureActions) return;
    _signatureActions = sig;
    Pont.demander('ecrire-actions', { lignes }).catch(() => { _signatureActions = ''; });
  }, 2000);
}

function afficher() {
  transmettreActions();
  const cols = colonnesVisibles();
  afficherEntetes(cols);
  const lignes = lignesFiltrees();
  _affichage = { lignes, cols, debut: -1, fin: -1 };
  rendreFenetre(true);
  $('#vide').hidden = !fichier || base.lignes.some(l => !l._supprime);
  majCompteur(lignes.length);
  afficherStats();
  if (document.body.classList.contains('mode-tdb') && typeof majTableauDeBord === 'function') majTableauDeBord();
}

/** Compteurs en tête de page ; un clic applique le filtre rapide correspondant. */
function afficherStats() {
  const vivantes = base.lignes.filter(l => !l._supprime);
  const auj = new Date(), dans3mois = new Date(); dans3mois.setMonth(dans3mois.getMonth() + 3);
  const n = {
    toutes: vivantes.length,
    encours: vivantes.filter(enCours).length,
    retard: vivantes.filter(l => retardCea(l, auj) > 0).length,
    echeance: vivantes.filter(l => { const d = versDate(l.finValidite); return d && d >= auj && d <= dans3mois; }).length,
    action: vivantes.filter(l => String(l.action || '').trim()).length,
  };
  const cartes = [
    ['toutes', 'Licences', ''], ['encours', 'En cours', 'orange'], ['retard', 'Retard commission', 'rouge'],
    ['echeance', 'Échéance < 3 mois', 'rouge'], ['action', 'Avec une action', 'vert'],
  ];
  const f = $('#filtre').value;
  $('#stats').hidden = !fichier;
  $('#stats').innerHTML = cartes.map(([k, nom, ton]) =>
    `<button class="stat ${ton}${f === k ? ' active' : ''}" data-filtre-rapide="${k}"><span class="valeur">${n[k]}</span><span class="nom">${nom}</span></button>`).join('');
}

function majCompteur(n) {
  const total = base.lignes.filter(l => !l._supprime).length;
  $('#bandeau').dataset.fixe = `<b>${n}</b> / ${total} licences`;
  if (!$('#bandeau').dataset.message) $('#bandeau').innerHTML = $('#bandeau').dataset.fixe;
}
let _minuteurBandeau = null;
function bandeau(html, alerte) {
  const b = $('#bandeau');
  b.dataset.message = '1';
  b.innerHTML = alerte ? `<span class="alerte">${html}</span>` : html;
  clearTimeout(_minuteurBandeau);
  _minuteurBandeau = setTimeout(() => { delete b.dataset.message; b.innerHTML = b.dataset.fixe || ''; }, 8000);
}

// ------------------------------------------------------------
// Panneau d'édition
// ------------------------------------------------------------
function ouvrir(cle) {
  const l = base.lignes.find(x => x._cle === cle);
  if (!l) return;
  ligneOuverte = cle;
  $('#panneauTitre').textContent = [l.numCantonal, l.noNational && `(N° ${l.noNational})`].filter(Boolean).join(' ') || 'Nouvelle ligne';
  const groupes = [];
  COLONNES.forEach(c => { let g = groupes.find(x => x.nom === c.g); if (!g) groupes.push(g = { nom: c.g, cols: [] }); g.cols.push(c); });
  $('#formulaire').innerHTML = groupes.map(g => `<fieldset><legend>${echappe(g.nom)}</legend>` + g.cols.map(c => {
    const v = echappe(l[c.k] ?? '');
    const pastille = c.src === 'animex' ? ' <span class="pastille">Animex</span>' : c.src === 'animexSiVide' ? ' <span class="pastille vide">Animex si vide</span>' : '';
    const champ = c.long ? `<textarea name="${c.k}" id="f_${c.k}">${v}</textarea>`
      : `<input name="${c.k}" id="f_${c.k}" value="${v}"${c.date ? ' placeholder="jj.mm.aaaa"' : ''}>`;
    return `<div class="champ ${c.src ? 'animex' : ''}"><label for="f_${c.k}">${echappe(libelle(c))}${pastille}</label>${champ}</div>`;
  }).join('') + '</fieldset>').join('');
  $('#formulaire').insertAdjacentHTML('afterbegin', blocDelaiCea(l));
  $('#formulaire').insertAdjacentHTML('beforeend', blocHistorique(l));
  $('#panneau').hidden = false;
  $('#voile').hidden = false;
  desarmerSuppression();
  afficher();
}
function blocDelaiCea(l) {
  const a = attenteCeaMemo(l);
  if (!a) return '';
  const j = retardCea(l);
  const txt = `Commission : ${a.delai} jours depuis le ${a.depuis.toLocaleDateString('fr-CH')} → échéance le <b>${a.echeance.toLocaleDateString('fr-CH')}</b>`;
  return `<p class="delai-cea ${j ? 'en-retard' : ''}">${j ? `⏰ <b>En retard de ${j} jour(s)</b> · ` : '⏳ '}${txt}</p>`;
}
function blocHistorique(l) {
  const h = l._historique;
  if (!Array.isArray(h) || !h.length) return '';
  return `<fieldset class="historique"><legend>Historique Animex</legend><table>` +
    [...h].reverse().map(e => `<tr><td>${echappe(STATUTS[e.s] || e.s)}</td><td>${echappe(new Date(e.d).toLocaleString('fr-CH', { dateStyle: 'short', timeStyle: 'short' }))}</td><td>${echappe(e.p)}</td></tr>`).join('') +
    '</table></fieldset>';
}
function fermer() { ligneOuverte = null; $('#panneau').hidden = true; $('#voile').hidden = true; afficher(); }
/** Après une relecture du fichier : met à jour les champs, sauf celui en cours de saisie. */
function rafraichirPanneau() {
  if (!ligneOuverte || $('#panneau').hidden) return;
  const l = base.lignes.find(x => x._cle === ligneOuverte);
  if (!l || l._supprime) { fermer(); return; }
  $('#formulaire').querySelectorAll('[name]').forEach(el => {
    if (el !== document.activeElement && el.value !== (l[el.name] ?? '')) el.value = l[el.name] ?? '';
  });
  const par = l._par ? ` · modifié par ${l._par}` : '';
  $('#panneauTitre').textContent = ([l.numCantonal, l.noNational && `(N° ${l.noNational})`].filter(Boolean).join(' ') || 'Nouvelle ligne') + par;
}

// --- Remplir une ligne depuis Animex (via l'extension et un onglet Animex connecté) ---
const MESSAGES_ANIMEX = {
  'aucun-onglet': 'Ouvrez Animex dans un onglet et connectez-vous, puis réessayez.',
  'session': 'L\'onglet Animex n\'est pas connecté (session expirée ?). Reconnectez-vous, puis réessayez.',
  'reseau-coupe': 'L\'onglet Animex a bloqué les requêtes de l\'extension (protection anti-boucle). Rechargez l\'onglet Animex (F5), puis réessayez.',
};
let _rechercheEnCours = false;
async function remplirDepuisAnimex(cle, numero) {
  if (!await Pont.verifier()) { bandeau(MSG_SANS_PONT, true); return; }
  numero = String(numero || '').trim();
  if (!numero) { bandeau('Saisissez d\'abord le numéro cantonal ou national.', true); return; }
  if (_rechercheEnCours) return;
  _rechercheEnCours = true;
  const btn = $('#btnRemplirAnimex');
  btn.disabled = true; btn.textContent = '⏳ Recherche sur Animex…';
  try {
    const r = await Pont.demander('chercher-licence', { numero }, 120000);
    if (!r) throw new Error('pas de réponse de l\'extension');
    if (r.erreur === 'reseau-pause') { bandeau(`Animex a renvoyé plusieurs erreurs : l'extension se met en pause ${r.minutes || 5} min par précaution. Réessayez ensuite.`, true); return; }
    if (r.erreur) { bandeau(MESSAGES_ANIMEX[r.erreur] || ('Animex : ' + echappe(r.erreur)), true); return; }
    if (!r.trouve) { bandeau(`Aucune licence « ${echappe(numero)} » trouvée sur Animex (canton).`, true); return; }
    const v = versColonnes(r.demande);
    // La ligne a pu être fusionnée entre-temps avec une ligne du fichier (même numéro)
    const ligne = base.lignes.find(x => x._cle === cle && !x._supprime) || chercherMeme(base.lignes, v) || nouvelleLigne();
    // Déjà dans la base sous une autre ligne ? On complète celle-là.
    const autre = chercherMeme(base.lignes.filter(x => x._cle !== cle && !x._supprime), v);
    let cible = ligne;
    if (autre) {
      cible = autre;
      if (!COLONNES.some(c => c.k !== 'numCantonal' && c.k !== 'noNational' && String(ligne[c.k] ?? '').trim())) poser(ligne, '_supprime', maintenant());
    }
    garderOrdreCommissaires(cible, v);
    let n = 0;
    for (const [k, val] of Object.entries(v)) {
      const col = PAR_CLE[k];
      if (!col || val === '' || val == null) continue;
      if (col.src === 'animexSiVide' && String(cible[k] || '').trim()) continue;
      if (poser(cible, k, val)) n++;
    }
    if (cible._animexId !== r.demande.id) poser(cible, '_animexId', r.demande.id);
    poserHistorique(cible, r.demande.historique);
    await synchroniser();
    ouvrir(cible._cle);
    bandeau(`✅ ${echappe(v.numCantonal)} (N° ${echappe(v.noNational)}) : ${n} champ(s) rempli(s) depuis Animex` + (autre ? ' — elle existait déjà dans la base, ouverte à la place.' : '.') + (r.portail && r.portail.includes('-t.') ? ' <span class="alerte">(portail de TEST)</span>' : ''));
  } catch (e) {
    bandeau('Recherche Animex impossible : ' + echappe(e.message || e), true);
  } finally {
    _rechercheEnCours = false;
    btn.disabled = false; btn.textContent = '🔎 Remplir depuis Animex';
  }
}
$('#btnRemplirAnimex').addEventListener('click', () => {
  const l = base.lignes.find(x => x._cle === ligneOuverte);
  if (l) remplirDepuisAnimex(l._cle, l.noNational || l.numCantonal);
});
// Numéro saisi sur une ligne encore vide → recherche automatique en quittant le champ
$('#formulaire').addEventListener('change', e => {
  if (e.target.name !== 'numCantonal' && e.target.name !== 'noNational') return;
  const l = base.lignes.find(x => x._cle === ligneOuverte);
  if (!l || String(l.titre || '').trim() || !e.target.value.trim()) return;
  remplirDepuisAnimex(l._cle, e.target.value);
});

$('#formulaire').addEventListener('input', e => {
  const l = base.lignes.find(x => x._cle === ligneOuverte);
  if (!l || !e.target.name) return;
  poser(l, e.target.name, e.target.value);
  planifierSync();
  clearTimeout(_minuteurAffichage);
  _minuteurAffichage = setTimeout(afficher, 400);
});
let _minuteurAffichage = null;

let _suppressionArmee = null;
function desarmerSuppression() { clearTimeout(_suppressionArmee); _suppressionArmee = null; const b = $('#btnSupprimer'); b.classList.remove('arme'); b.textContent = 'Supprimer cette licence'; }
$('#btnSupprimer').addEventListener('click', () => {
  const b = $('#btnSupprimer');
  if (!_suppressionArmee) {
    b.classList.add('arme'); b.textContent = 'Cliquer encore pour confirmer';
    _suppressionArmee = setTimeout(desarmerSuppression, 4000);
    return;
  }
  const l = base.lignes.find(x => x._cle === ligneOuverte);
  if (l) poser(l, '_supprime', maintenant());
  synchroniser(); fermer(); bandeau('Ligne supprimée (pour tout le monde).');
});

// ------------------------------------------------------------
// Import depuis Excel (copier-coller)
// ------------------------------------------------------------
function parserTSV(texte) {
  const lignes = []; let ligne = [], cell = '', i = 0, guill = false;
  texte = texte.replace(/\r\n?/g, '\n');
  while (i < texte.length) {
    const ch = texte[i];
    if (guill) {
      if (ch === '"') { if (texte[i + 1] === '"') { cell += '"'; i++; } else guill = false; }
      else cell += ch;
    } else if (ch === '"' && cell === '') guill = true;
    else if (ch === '\t') { ligne.push(cell); cell = ''; }
    else if (ch === '\n') { ligne.push(cell); lignes.push(ligne); ligne = []; cell = ''; }
    else cell += ch;
    i++;
  }
  if (cell !== '' || ligne.length) { ligne.push(cell); lignes.push(ligne); }
  return lignes.filter(l => l.some(c => c.trim() !== ''));
}
const normal = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Associe chaque colonne collée à une clé, dans l'ordre des doublons (« Reçu le » ×2, colonne vide…). */
function associerEntetes(entetes) {
  const pris = new Set(), inconnues = [];
  const cles = entetes.map((h, i) => {
    const n = normal(h);
    const col = COLONNES.find(c => !c.ajout && !pris.has(c.k) && (normal(c.t) === n || normal(c.court) === n || (n && normal(c.t).startsWith(n + ' '))));
    if (col) { pris.add(col.k); return col.k; }
    if (n) inconnues.push(h.trim());
    return null;
  });
  // Si presque rien ne correspond, on tente la position (même ordre que l'Excel)
  if (cles.filter(Boolean).length < 5) {
    const ordre = COLONNES.filter(c => !c.ajout);
    return { cles: entetes.map((_, i) => ordre[i]?.k || null), inconnues: [], parPosition: true };
  }
  return { cles, inconnues, parPosition: false };
}

let importPrepare = null;
function preparerImport() {
  const lignes = parserTSV($('#zoneImport').value);
  importPrepare = null;
  $('#btnValiderImport').disabled = true;
  if (lignes.length < 2) { $('#apercuImport').textContent = lignes.length ? 'Il faut la ligne d\'en-têtes + au moins une ligne.' : ''; return; }
  const { cles, inconnues, parPosition } = associerEntetes(lignes[0]);
  const donnees = lignes.slice(1).map(cells => {
    const v = {};
    cles.forEach((k, i) => { if (k && cells[i] != null && cells[i].trim() !== '') v[k] = cells[i].trim(); });
    return v;
  }).filter(v => v.numCantonal || v.noNational || v.titre);
  let nouvelles = 0, existantes = 0;
  donnees.forEach(v => (trouverLigne({ noNational: v.noNational || '', numCantonal: v.numCantonal || '' }) ? existantes++ : nouvelles++));
  importPrepare = donnees;
  $('#apercuImport').textContent =
    `${donnees.length} lignes reconnues : ${nouvelles} nouvelles, ${existantes} déjà dans la base (complétées, les cases déjà remplies sont gardées).\n` +
    `${cles.filter(Boolean).length} colonnes reconnues` + (parPosition ? ' (par position)' : '') + '.' +
    (inconnues.length ? `\nIgnorées : ${inconnues.join(', ')}` : '');
  $('#btnValiderImport').disabled = donnees.length === 0;
}
$('#zoneImport').addEventListener('input', preparerImport);
$('#btnImporter').addEventListener('click', () => { $('#zoneImport').value = ''; preparerImport(); $('#dlgImport').showModal(); $('#zoneImport').focus(); });
$('#btnAnnulerImport').addEventListener('click', () => $('#dlgImport').close());
$('#btnValiderImport').addEventListener('click', () => {
  if (!importPrepare || !fichier) return;
  let ajouts = 0;
  importPrepare.forEach(v => {
    let l = trouverLigne({ noNational: v.noNational || '', numCantonal: v.numCantonal || '' });
    if (!l) { l = nouvelleLigne(); ajouts++; }
    for (const [k, val] of Object.entries(v)) if (!String(l[k] ?? '').trim()) poser(l, k, val);
  });
  synchroniser();
  $('#dlgImport').close();
  bandeau(`Import Excel : <b>${importPrepare.length}</b> lignes (${ajouts} nouvelles).`);
});

// ------------------------------------------------------------
// Exports
// ------------------------------------------------------------
function telecharger(nom, contenu, type) {
  const blob = new Blob([contenu], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = nom; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const horodatage = () => new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');

function exporterCsv() {
  const cols = COLONNES;
  const cel = v => { const s = String(v ?? ''); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lignes = [cols.map(c => cel(c.t || '')).join(';')]
    .concat(lignesFiltrees().map(l => cols.map(c => cel(l[c.k])).join(';')));
  telecharger(`licences-${horodatage()}.csv`, '﻿' + lignes.join('\r\n'), 'text/csv;charset=utf-8');
}
function copieDeSecours() {
  telecharger(`base-licences-copie-${horodatage()}.json`, JSON.stringify(base, null, 1), 'application/json');
  bandeau('Copie de la base téléchargée.');
}

// ------------------------------------------------------------
// Événements
// ------------------------------------------------------------
$('#tableau thead').addEventListener('input', e => {
  const k = e.target.dataset?.filtre; if (!k) return;
  filtresCol[k] = e.target.value;
  e.target.classList.toggle('actif', !!e.target.value);
  afficherBientot();
});
$('#btnEffacerFiltres').addEventListener('click', () => {
  for (const k in filtresCol) delete filtresCol[k];
  $('#recherche').value = ''; $('#filtre').value = 'toutes';
  _signatureEntetes = '';
  afficher();
});
$('#tableau thead').addEventListener('click', e => {
  if (e.target.closest('tr.filtres')) return;
  const k = e.target.closest('th')?.dataset.k; if (!k) return;
  tri = tri.k === k ? { k, sens: -tri.sens } : { k, sens: 1 };
  afficherDepuisLeHaut();
});
$('#tableau tbody').addEventListener('click', e => { const tr = e.target.closest('tr'); if (tr) ouvrir(tr.dataset.cle); });

// --- Réorganiser les colonnes : glisser un en-tête, ou le dialogue « Colonnes » ---
let _colGlissee = null;
function ciblerDepot(e, selecteur) {
  const el = e.target.closest(selecteur);
  if (!el || !_colGlissee || el.dataset.k === _colGlissee) return null;
  const r = el.getBoundingClientRect();
  const horizontal = el.tagName === 'TH';
  const apres = horizontal ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2;
  return { el, apres };
}
function effacerMarques() { document.querySelectorAll('.depot-avant, .depot-apres').forEach(x => x.classList.remove('depot-avant', 'depot-apres')); }
function brancherGlisser(conteneur, selecteur) {
  conteneur.addEventListener('dragstart', e => {
    const el = e.target.closest(selecteur); if (!el) return;
    _colGlissee = el.dataset.k;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', _colGlissee);
    el.classList.add('glisse');
  });
  conteneur.addEventListener('dragover', e => {
    const c = ciblerDepot(e, selecteur); if (!c) return;
    e.preventDefault();
    effacerMarques();
    c.el.classList.add(c.apres ? 'depot-apres' : 'depot-avant');
  });
  conteneur.addEventListener('drop', e => {
    const c = ciblerDepot(e, selecteur); if (!c) return;
    e.preventDefault();
    effacerMarques();
    deplacerColonne(_colGlissee, c.el.dataset.k, c.apres);
  });
  conteneur.addEventListener('dragend', () => {
    effacerMarques();
    conteneur.querySelectorAll('.glisse').forEach(x => x.classList.remove('glisse'));
    _colGlissee = null;
  });
}
brancherGlisser($('#tableau thead'), 'tr.titres th[data-k]');
brancherGlisser($('#listeColonnes'), 'li[data-k]');

function remplirDialogueColonnes() {
  $('#prefsQui').textContent = prefsUtilisateur
    ? `Préférences de ${prefsUtilisateur} (utilisateur Animex), gardées sur ce poste.`
    : (Pont.dispo ? 'Préférences gardées sur ce poste. Connectez-vous à Animex pour les avoir à votre nom.' : 'Préférences gardées dans ce navigateur.');
  const cols = colonnesOrdonnees();
  $('#listeColonnes').innerHTML = cols.map((c, i) => `<li data-k="${c.k}" draggable="true">
      <span class="poignee" aria-hidden="true">⋮⋮</span>
      <label><input type="checkbox" data-reduit="${c.k}"${dansReduit(c) ? ' checked' : ''}> ${echappe(libelle(c))}</label>
      <span class="groupe">${echappe(c.g)}</span>
      <button type="button" class="icone" data-monter="${c.k}" title="Monter"${i === 0 ? ' disabled' : ''}>↑</button>
      <button type="button" class="icone" data-descendre="${c.k}" title="Descendre"${i === cols.length - 1 ? ' disabled' : ''}>↓</button>
    </li>`).join('');
}
$('#btnColonnes').addEventListener('click', () => { remplirDialogueColonnes(); $('#dlgColonnes').showModal(); });
$('#btnFermerColonnes').addEventListener('click', () => $('#dlgColonnes').close());
$('#btnReinitColonnes').addEventListener('click', () => {
  prefs = { ordre: null, reduit: null };
  enregistrerPrefs();
  afficher();
  remplirDialogueColonnes();
});
$('#listeColonnes').addEventListener('change', e => {
  const k = e.target.dataset.reduit; if (k) basculerReduit(k, e.target.checked);
});
$('#listeColonnes').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const ordre = colonnesOrdonnees().map(c => c.k);
  const k = b.dataset.monter || b.dataset.descendre;
  const i = ordre.indexOf(k);
  if (b.dataset.monter && i > 0) deplacerColonne(k, ordre[i - 1], false);
  if (b.dataset.descendre && i < ordre.length - 1) deplacerColonne(k, ordre[i + 1], true);
  $('#listeColonnes').querySelector(`[data-${b.dataset.monter ? 'monter' : 'descendre'}="${k}"]`)?.focus();
});
let _minuteurSaisie = null;
function afficherBientot() { clearTimeout(_minuteurSaisie); _minuteurSaisie = setTimeout(afficherDepuisLeHaut, 120); }
/** Nouveau filtre ou tri : résultats affichés depuis le haut. */
function afficherDepuisLeHaut() { $('.tableau-cadre').scrollTop = 0; afficher(); }
$('#recherche').addEventListener('input', afficherBientot);
$('#filtre').addEventListener('change', afficherDepuisLeHaut);
$('#stats').addEventListener('click', e => {
  const b = e.target.closest('[data-filtre-rapide]'); if (!b) return;
  const k = b.dataset.filtreRapide;
  $('#filtre').value = ($('#filtre').value === k && k !== 'toutes') ? 'toutes' : k;
  afficherDepuisLeHaut();
});
$('#toutesColonnes').addEventListener('change', afficher);
$('#btnFermer').addEventListener('click', fermer);
$('#voile').addEventListener('click', fermer);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#panneau').hidden && !$('#dlgImport').open) fermer(); });
$('#btnAjouter').addEventListener('click', () => { if (!fichier) return; const l = nouvelleLigne(); planifierSync(); ouvrir(l._cle); $('#f_numCantonal')?.focus(); });
$('#btnFusion').addEventListener('click', () => fusionnerAnimex());
$('#btnExportCsv').addEventListener('click', exporterCsv);
$('#btnSauver').addEventListener('click', copieDeSecours);
$('#initiales').value = quiSuisJe();
$('#initiales').addEventListener('input', e => localStorage.setItem('animexLicencesUtilisateur', e.target.value.trim()));

$('#btnAutoriser').addEventListener('click', () => fichier && connecter(fichier, true));
$('#btnChoisir').addEventListener('click', async () => { try { await connecter(await BaseFichier.choisirExistant(), true); } catch (e) { if (e.name !== 'AbortError') bandeau(echappe(e.message), true); } });
$('#btnCreer').addEventListener('click', async () => { try { await connecter(await BaseFichier.creerNouveau(), true); } catch (e) { if (e.name !== 'AbortError') bandeau(echappe(e.message), true); } });
$('#btnChanger').addEventListener('click', async () => {
  if (sale.size) await synchroniser();
  try { const h = await BaseFichier.choisirExistant(); sale.clear(); base = BaseFichier.baseVide(); await connecter(h, true); } catch (e) { if (e.name !== 'AbortError') bandeau(echappe(e.message), true); }
});

// Collecte terminée pendant que la page est ouverte → fusion directe
Pont.ecouter(m => {
  if (m.type === 'config-maj') lireConfigExtension().then(() => fusionnerAnimex());
  if (m.type === 'prefs-maj') chargerPrefs().then(() => { afficher(); if ($('#dlgColonnes').open) remplirDialogueColonnes(); });
  if (m.type === 'collecte-maj') { clearTimeout(_minuteurFusion); _minuteurFusion = setTimeout(() => fusionnerAnimex({ silencieux: true }), 1500); }
});
let _minuteurFusion = null;

(async () => {
  afficher();
  await chargerPrefs();
  afficher();
  const h = BaseFichier.disponible ? await BaseFichier.lireHandle() : null;
  if (!h) { afficherConnexion('aucun'); etatFichier('non configuré', true); return; }
  fichier = h;
  etatFichier('connexion…');
  await lireConfigExtension();
  await connecter(h, false);
})();
