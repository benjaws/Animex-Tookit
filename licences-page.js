// Base des licences : page autonome.
// - Ouverte depuis l'extension : données dans chrome.storage.local, collecte Animex fusionnée à l'ouverture.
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
  { k: 'recuLe', t: 'Reçu le', g: 'Suivi DAVI', date: 1 },
  { k: 'collaboratrice', t: 'collaboratrice DAVI', g: 'Suivi DAVI', vue: 1 },
  { k: 'renvoyeeRevision', t: 'Renvoyée pour revision le', g: 'Suivi DAVI', date: 1 },
  { k: 'recuLe2', t: 'Reçu le', court: 'Reçu le (après révision)', g: 'Suivi DAVI', date: 1 },
  { k: 'q1', t: 'Q1 le', g: 'Suivi DAVI', date: 1 },
  { k: 'r1', t: 'R1 le', g: 'Suivi DAVI', date: 1 },
  { k: 'q2', t: 'Q2 le', g: 'Suivi DAVI', date: 1 },
  { k: 'r2', t: 'R2 le', g: 'Suivi DAVI', date: 1 },
  { k: 'q3', t: 'Q3', g: 'Suivi DAVI', date: 1 },
  { k: 'cea', t: 'CEA O/N/S (oui, non, simplifié)', court: 'CEA O/N/S', g: 'Commission (CEA)' },
  { k: 'ceaNote', t: '', court: '(colonne sans titre)', g: 'Commission (CEA)' },
  { k: 'ceaLe', t: 'CEA le', g: 'Commission (CEA)', date: 1 },
  { k: 'comm1', t: '1er comm.', g: 'Commission (CEA)' },
  { k: 'comm2', t: '2ème comm.', g: 'Commission (CEA)' },
  { k: 'qCea', t: 'Q CEA O/N', g: 'Commission (CEA)' },
  { k: 'ceaQ1', t: 'CEA Q1', g: 'Commission (CEA)', date: 1 },
  { k: 'ceaR1', t: 'CEA R1', g: 'Commission (CEA)', date: 1 },
  { k: 'ceaQ2', t: 'CEA Q2', g: 'Commission (CEA)', date: 1 },
  { k: 'ceaR2', t: 'CEA R2', g: 'Commission (CEA)', date: 1 },
  { k: 'preavisLe', t: 'Préavis le', g: 'Commission (CEA)', date: 1 },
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
// Stockage
// ------------------------------------------------------------
const EXTENSION = typeof chrome !== 'undefined' && !!chrome.storage?.local;
const CLE_BASE = 'baseLicences';
const CLE_COLLECTE = 'licencesAnimex';

let base = { lignes: [], derniereFusion: null, derniereSauvegarde: null };

function charger() {
  if (EXTENSION) return new Promise(r => chrome.storage.local.get({ [CLE_BASE]: null }, it => r(it[CLE_BASE])));
  try { return Promise.resolve(JSON.parse(localStorage.getItem(CLE_BASE) || 'null')); } catch { return Promise.resolve(null); }
}
let _minuteurEcriture = null;
function enregistrer() {
  clearTimeout(_minuteurEcriture);
  _minuteurEcriture = setTimeout(() => {
    if (EXTENSION) chrome.storage.local.set({ [CLE_BASE]: base });
    else localStorage.setItem(CLE_BASE, JSON.stringify(base));
  }, 250);
}
function lireCollecte() {
  if (!EXTENSION) return Promise.resolve(null);
  return new Promise(r => chrome.storage.local.get({ [CLE_COLLECTE]: null }, it => r(it[CLE_COLLECTE])));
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
  DRAFT: 'Brouillon', SUBMITTED: 'Soumise', RECEIVED: 'Reçue', IN_REVISION: 'En révision',
  AWAITING_CM_STATEMENT: 'Attente préavis CEA', CM_STATEMENT_SUBMITTED: 'Préavis CEA rendu',
  APPROVED: 'Autorisée', REJECTED: 'Refusée', WITHDRAWN: 'Retirée', EXPIRED: 'Échue', TERMINATED: 'Terminée',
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
  if (d.autorisation && !d.autorisation.erreur) {
    const ch = d.autorisation.charges || [];
    v.chargesDavi = ch.length ? 'O' : 'N';
    v.detailsChargesDavi = ch.join('\n— ');
  }
  return v;
}

function trouverLigne(v) {
  return base.lignes.find(l => v.noNational && String(l.noNational || '').trim() === v.noNational)
      || base.lignes.find(l => v.numCantonal && String(l.numCantonal || '').trim().toUpperCase() === v.numCantonal.toUpperCase());
}

async function fusionnerAnimex({ silencieux } = {}) {
  const collecte = await lireCollecte();
  if (!collecte || !collecte.demandes) {
    if (!silencieux) bandeau(EXTENSION ? 'Aucune collecte Animex. Sur Animex, page « Applications for animal experiments », cliquez sur 📥 Collecter les licences.' : 'Fusion Animex possible seulement en ouvrant la base depuis l\'extension (bouton 📂 Base sur Animex).', true);
    return;
  }
  if (silencieux && collecte.maj && base.derniereFusion && collecte.maj <= base.derniereFusion) return;
  let ajouts = 0, majs = 0;
  Object.values(collecte.demandes).forEach(d => {
    const v = versColonnes(d);
    let ligne = trouverLigne(v);
    if (!ligne) { ligne = { _cle: nouvelleCle() }; base.lignes.push(ligne); ajouts++; }
    let change = false;
    for (const [k, val] of Object.entries(v)) {
      const col = PAR_CLE[k];
      if (!col || val === '' || val == null) continue;
      if (col.src === 'animexSiVide' && String(ligne[k] || '').trim()) continue;
      if (ligne[k] !== val) { ligne[k] = val; change = true; }
    }
    ligne._animexId = d.id;
    if (change) { ligne._maj = new Date().toISOString(); majs++; }
  });
  base.derniereFusion = collecte.maj || new Date().toISOString();
  enregistrer();
  afficher();
  bandeau(`Animex : <b>${ajouts}</b> licence(s) ajoutée(s), <b>${Math.max(0, majs - ajouts)}</b> mise(s) à jour.`);
  if (ajouts || majs) sauvegardeAuto();
}

// ------------------------------------------------------------
// Affichage du tableau
// ------------------------------------------------------------
const $ = s => document.querySelector(s);
let tri = { k: 'noNational', sens: -1 };
let ligneOuverte = null;

function nouvelleCle() { return 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function echappe(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function versDate(s) {
  const m = String(s || '').match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if (!m) return null;
  const an = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  return new Date(an, Number(m[2]) - 1, Number(m[1]));
}
function comparer(a, b, k) {
  const col = PAR_CLE[k], va = a[k] ?? '', vb = b[k] ?? '';
  if (col?.date) return (versDate(va)?.getTime() ?? -Infinity) - (versDate(vb)?.getTime() ?? -Infinity);
  const na = Number(va), nb = Number(vb);
  if (va !== '' && vb !== '' && !isNaN(na) && !isNaN(nb)) return na - nb;
  return String(va).localeCompare(String(vb), 'fr', { numeric: true, sensitivity: 'base' });
}

function colonnesVisibles() {
  return $('#toutesColonnes').checked ? COLONNES : COLONNES.filter(c => c.vue);
}

function lignesFiltrees() {
  const q = $('#recherche').value.trim().toLowerCase();
  const f = $('#filtre').value;
  const dans3mois = new Date(); dans3mois.setMonth(dans3mois.getMonth() + 3);
  const aujourdhui = new Date();
  return base.lignes.filter(l => {
    if (q && !COLONNES.some(c => String(l[c.k] ?? '').toLowerCase().includes(q))) return false;
    if (f === 'encours') return !String(l.decision || '').trim();
    if (f === 'autorisees') return /autoris|accord|oui|^o$/i.test(l.decision || '');
    if (f === 'echeance') { const d = versDate(l.finValidite); return d && d >= aujourdhui && d <= dans3mois; }
    if (f === 'action') return !!String(l.action || '').trim();
    return true;
  }).sort((a, b) => comparer(a, b, tri.k) * tri.sens);
}

function classeStatut(s) {
  if (/autoris/i.test(s)) return 'ok';
  if (/refus|retir|échu/i.test(s)) return 'non';
  if (s) return 'attente';
  return '';
}

function afficher() {
  const cols = colonnesVisibles();
  $('#tableau thead').innerHTML = '<tr>' + cols.map(c =>
    `<th data-k="${c.k}" title="${echappe(c.t || libelle(c))}" class="${tri.k === c.k ? (tri.sens > 0 ? 'tri-asc' : 'tri-desc') : ''}">${echappe(libelle(c))}</th>`).join('') + '</tr>';
  const lignes = lignesFiltrees();
  const dans3mois = new Date(); dans3mois.setMonth(dans3mois.getMonth() + 3);
  const auj = new Date();
  $('#tableau tbody').innerHTML = lignes.map(l => '<tr data-cle="' + l._cle + '"' + (l._cle === ligneOuverte ? ' class="active"' : '') + '>' + cols.map(c => {
    let v = l[c.k] ?? '';
    let html = echappe(v);
    if (c.k === 'statutAnimex' && v) html = `<span class="etat ${classeStatut(v)}">${html}</span>`;
    if (c.k === 'finValidite') { const d = versDate(v); if (d && d >= auj && d <= dans3mois) html = `<span class="echeance">${html}</span>`; }
    return `<td class="${c.k === 'titre' ? 'col-titre' : ''}" title="${echappe(v)}">${html}</td>`;
  }).join('') + '</tr>').join('');
  $('#vide').hidden = base.lignes.length > 0;
  majCompteur(lignes.length);
}

function majCompteur(n) {
  const sauv = base.derniereSauvegarde ? new Date(base.derniereSauvegarde).toLocaleString('fr-CH') : 'jamais';
  const fus = base.derniereFusion ? new Date(base.derniereFusion).toLocaleString('fr-CH') : 'jamais';
  const vieille = !base.derniereSauvegarde || (Date.now() - new Date(base.derniereSauvegarde)) > 7 * 864e5;
  $('#bandeau').dataset.fixe = `<b>${n}</b> / ${base.lignes.length} licences · Animex : ${fus} · Sauvegarde : <span class="${vieille && base.lignes.length ? 'alerte' : ''}">${sauv}</span>`;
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
  $('#panneau').hidden = false;
  desarmerSuppression();
  afficher();
}
function fermer() { ligneOuverte = null; $('#panneau').hidden = true; afficher(); }

$('#formulaire').addEventListener('input', e => {
  const l = base.lignes.find(x => x._cle === ligneOuverte);
  if (!l || !e.target.name) return;
  l[e.target.name] = e.target.value;
  l._maj = new Date().toISOString();
  enregistrer();
  clearTimeout(_minuteurAffichage);
  _minuteurAffichage = setTimeout(afficher, 400);
});
let _minuteurAffichage = null;

let _suppressionArmee = null;
function desarmerSuppression() { clearTimeout(_suppressionArmee); _suppressionArmee = null; const b = $('#btnSupprimer'); b.classList.remove('arme'); b.textContent = 'Supprimer cette ligne'; }
$('#btnSupprimer').addEventListener('click', () => {
  const b = $('#btnSupprimer');
  if (!_suppressionArmee) {
    b.classList.add('arme'); b.textContent = 'Cliquer encore pour confirmer';
    _suppressionArmee = setTimeout(desarmerSuppression, 4000);
    return;
  }
  base.lignes = base.lignes.filter(x => x._cle !== ligneOuverte);
  enregistrer(); fermer(); bandeau('Ligne supprimée.');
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
  if (!importPrepare) return;
  let ajouts = 0;
  importPrepare.forEach(v => {
    let l = trouverLigne({ noNational: v.noNational || '', numCantonal: v.numCantonal || '' });
    if (!l) { l = { _cle: nouvelleCle() }; base.lignes.push(l); ajouts++; }
    for (const [k, val] of Object.entries(v)) if (!String(l[k] ?? '').trim()) l[k] = val;
    l._maj = new Date().toISOString();
  });
  enregistrer(); afficher(); sauvegardeAuto();
  $('#dlgImport').close();
  bandeau(`Import Excel : <b>${importPrepare.length}</b> lignes (${ajouts} nouvelles).`);
});

// ------------------------------------------------------------
// Exports et sauvegardes
// ------------------------------------------------------------
function telecharger(nom, contenu, type, { ecraser } = {}) {
  const blob = new Blob([contenu], { type });
  const url = URL.createObjectURL(blob);
  if (EXTENSION && chrome.downloads?.download) {
    chrome.downloads.download({ url, filename: nom, conflictAction: ecraser ? 'overwrite' : 'uniquify', saveAs: false }, () => setTimeout(() => URL.revokeObjectURL(url), 5000));
  } else {
    const a = document.createElement('a'); a.href = url; a.download = nom.split('/').pop(); a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}
const horodatage = () => new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');

function exporterCsv() {
  const cols = COLONNES;
  const cel = v => { const s = String(v ?? ''); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lignes = [cols.map(c => cel(c.t || '')).join(';')]
    .concat(lignesFiltrees().map(l => cols.map(c => cel(l[c.k])).join(';')));
  telecharger(`animex-licences/licences-${horodatage()}.csv`, '﻿' + lignes.join('\r\n'), 'text/csv;charset=utf-8');
}
function json() { return JSON.stringify({ format: 'animex-licences', version: 1, exporteLe: new Date().toISOString(), base }, null, 1); }
function sauvegarder() {
  base.derniereSauvegarde = new Date().toISOString();
  telecharger(`animex-licences/sauvegarde-${horodatage()}.json`, json(), 'application/json');
  enregistrer(); afficher(); bandeau('Sauvegarde téléchargée dans <b>Téléchargements/animex-licences</b>.');
}
// Copie de secours toujours à jour, écrasée à chaque gros changement (extension seulement)
function sauvegardeAuto() {
  if (!EXTENSION || !chrome.downloads?.download) return;
  base.derniereSauvegarde = new Date().toISOString();
  telecharger('animex-licences/base-licences-derniere.json', json(), 'application/json', { ecraser: true });
  enregistrer();
}
function restaurer(fichier) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result);
      const b = j.base || j;
      if (!Array.isArray(b.lignes)) throw new Error('fichier non reconnu');
      base = Object.assign({ lignes: [], derniereFusion: null, derniereSauvegarde: null }, b);
      base.lignes.forEach(l => { if (!l._cle) l._cle = nouvelleCle(); });
      enregistrer(); fermer(); bandeau(`Restauré : <b>${base.lignes.length}</b> licences.`);
    } catch (e) { bandeau('Restauration impossible : ' + echappe(e.message), true); }
  };
  r.readAsText(fichier);
}

// ------------------------------------------------------------
// Événements
// ------------------------------------------------------------
$('#tableau thead').addEventListener('click', e => {
  const k = e.target.closest('th')?.dataset.k; if (!k) return;
  tri = tri.k === k ? { k, sens: -tri.sens } : { k, sens: 1 };
  afficher();
});
$('#tableau tbody').addEventListener('click', e => { const tr = e.target.closest('tr'); if (tr) ouvrir(tr.dataset.cle); });
$('#recherche').addEventListener('input', afficher);
$('#filtre').addEventListener('change', afficher);
$('#toutesColonnes').addEventListener('change', afficher);
$('#btnFermer').addEventListener('click', fermer);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#panneau').hidden && !$('#dlgImport').open) fermer(); });
$('#btnAjouter').addEventListener('click', () => { const l = { _cle: nouvelleCle() }; base.lignes.unshift(l); enregistrer(); ouvrir(l._cle); $('#f_numCantonal')?.focus(); });
$('#btnFusion').addEventListener('click', () => fusionnerAnimex());
$('#btnExportCsv').addEventListener('click', exporterCsv);
$('#btnSauver').addEventListener('click', sauvegarder);
$('#fichierRestaurer').addEventListener('change', e => { if (e.target.files[0]) restaurer(e.target.files[0]); e.target.value = ''; });

// Collecte terminée pendant que la page est ouverte → fusion directe
if (EXTENSION) chrome.storage.onChanged.addListener((ch, zone) => {
  if (zone === 'local' && ch[CLE_COLLECTE]) { clearTimeout(_minuteurFusion); _minuteurFusion = setTimeout(() => fusionnerAnimex({ silencieux: true }), 1500); }
});
let _minuteurFusion = null;

(async () => {
  const b = await charger();
  if (b && Array.isArray(b.lignes)) base = Object.assign(base, b);
  afficher();
  await fusionnerAnimex({ silencieux: true });
})();
