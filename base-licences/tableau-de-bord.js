// Tableau de bord : statistiques calculées depuis l'historique Animex de chaque licence.
// Chaque intervalle entre deux changements de statut est attribué à qui a la main :
//  DAVI       : soumise, reçue, resoumise (hors phase CEA), préavis rendu
//  Chercheur  : renvoyée pour réponse / pour révision
//  Commission : attente de l'avis CEA, réponse du chercheur pendant la phase CEA
// Durées mesurées de la 1re soumission à la décision (autorisée, refusée, retirée).
'use strict';

const JOUR = 86400000;
const DECISIONS_HISTO = { APPROVED_ON_HOLD: 'autorisee', APPROVED: 'autorisee', REJECTED: 'refusee', WITHDRAWN: 'retiree' };
const ACTEURS = [
  { k: 'davi', nom: 'DAVI' },
  { k: 'chercheur', nom: 'Chercheur' },
  { k: 'commission', nom: 'Commission' },
];

/** Analyse de l'historique d'une licence (null si inexploitable). */
function analyserHistorique(h) {
  if (!Array.isArray(h) || !h.length) return null;
  // Tri stable : deux événements du même jour gardent leur ordre (dates du tableau sans heure)
  h = [...h].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  const iDebut = h.findIndex(e => e.s === 'SUBMITTED');
  if (iDebut < 0) return null;
  const iFin = h.findIndex((e, i) => i > iDebut && DECISIONS_HISTO[e.s]);
  const fin = iFin >= 0 ? iFin : h.length - 1;
  const res = { davi: 0, chercheur: 0, commission: 0, roundsDavi: 0, roundsCea: 0, attentesCea: [] };
  let enCea = false, reponsesCea = 0, attente = null;
  const fermerAttente = () => { if (attente) { res.attentesCea.push(attente); attente = null; } };
  for (let i = iDebut; i < fin; i++) {
    const e = h[i], duree = (new Date(h[i + 1].d) - new Date(e.d)) / JOUR;
    if (e.s === 'AWAITING_CM_STATEMENT') enCea = true;
    else if (enCea && (e.s === 'RECEIVED' || e.s === 'CM_STATEMENT_SUBMITTED')) enCea = false;
    let acteur;
    if (/^RETURNED_FOR/.test(e.s)) {
      acteur = 'chercheur';
      if (e.s === 'RETURNED_FOR_ANSWER') enCea ? res.roundsCea++ : res.roundsDavi++;
    } else if (enCea && (e.s === 'AWAITING_CM_STATEMENT' || e.s === 'RESUBMITTED_WITH_ANSWER')) acteur = 'commission';
    else if (/^(SUBMITTED|RECEIVED|RESUBMITTED_WITH_|CM_STATEMENT_SUBMITTED)/.test(e.s)) acteur = 'davi';
    if (!acteur) continue;
    res[acteur] += duree;
    // Attentes de la commission (intervalles consécutifs fusionnés) : 30 j la 1re fois, 15 j ensuite
    if (acteur === 'commission') {
      if (!attente) attente = { jours: 0, delai: reponsesCea ? DELAI_CEA_SUIVANT : DELAI_CEA_PREMIER };
      attente.jours += duree;
    } else fermerAttente();
    if (enCea && e.s === 'RETURNED_FOR_ANSWER') reponsesCea++;
  }
  fermerAttente();
  if (iFin >= 0) {
    res.decision = DECISIONS_HISTO[h[iFin].s];
    res.decideLe = new Date(h[iFin].d);
    res.total = (res.decideLe - new Date(h[iDebut].d)) / JOUR;
  }
  return res;
}

/** Décision d'une ligne (historique, sinon colonnes). */
function decisionLigne(l, a) {
  if (a && a.decision) return { decision: a.decision, le: a.decideLe };
  const d = String(l.decision || '');
  const k = /autoris|accord/i.test(d) ? 'autorisee' : /refus/i.test(d) ? 'refusee' : /retir/i.test(d) ? 'retiree' : null;
  return k ? { decision: k, le: versDate(l.dateDecision) } : null;
}

// Sans historique Animex (licences importées de l'Excel, ou jamais collectées),
// le déroulé est reconstitué depuis les dates du tableau, dans l'ordre des colonnes.
const COLONNES_HISTORIQUE = [
  ['soumisLe', 'SUBMITTED'], ['recuLe', 'RECEIVED'],
  ['renvoyeeRevision', 'RETURNED_FOR_REVISION'], ['recuLe2', 'RESUBMITTED_WITH_REVISION'],
  ['q1', 'RETURNED_FOR_ANSWER'], ['r1', 'RESUBMITTED_WITH_ANSWER'],
  ['q2', 'RETURNED_FOR_ANSWER'], ['r2', 'RESUBMITTED_WITH_ANSWER'],
  ['q3', 'RETURNED_FOR_ANSWER'],
  ['ceaLe', 'AWAITING_CM_STATEMENT'],
  ['ceaQ1', 'RETURNED_FOR_ANSWER'], ['ceaR1', 'RESUBMITTED_WITH_ANSWER'],
  ['ceaQ2', 'RETURNED_FOR_ANSWER'], ['ceaR2', 'RESUBMITTED_WITH_ANSWER'],
  ['preavisLe', 'CM_STATEMENT_SUBMITTED'],
];
const STATUT_DECISION = { autorisee: 'APPROVED', refusee: 'REJECTED', retiree: 'WITHDRAWN' };
function historiqueDepuisColonnes(l, dec) {
  if (!dec || !dec.le) return null;
  const h = [];
  for (const [k, s] of COLONNES_HISTORIQUE) {
    const d = versDate(l[k]);
    if (d) h.push({ s, d: d.toISOString() });
  }
  if (!h.some(e => e.s === 'SUBMITTED')) return null;
  h.push({ s: STATUT_DECISION[dec.decision], d: dec.le.toISOString() });
  return h;
}

const _cacheAnalyse = new WeakMap();
function analyseLigne(l) {
  if (!_cacheAnalyse.has(l)) {
    let a = analyserHistorique(l._historique), dec = decisionLigne(l, a);
    if (a) a.source = 'animex';
    else {
      a = analyserHistorique(historiqueDepuisColonnes(l, dec));
      // Une date de décision antérieure à la soumission = saisie à vérifier : on l'écarte
      if (a && a.total != null && a.total >= 0) a.source = 'colonnes'; else a = null;
    }
    _cacheAnalyse.set(l, { a, dec });
  }
  return _cacheAnalyse.get(l);
}

const moyenne = v => v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
const mediane = v => { if (!v.length) return null; const t = [...v].sort((a, b) => a - b), m = t.length >> 1; return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };
const jours = x => x == null ? '–' : Math.round(x) + ' j';
const ordreTypes = ['N', 'R', 'SC', 'SP', 'SV', 'SR'];
const trierTypes = (a, b) => ((ordreTypes.indexOf(a) + 1 || 99) - (ordreTypes.indexOf(b) + 1 || 99)) || a.localeCompare(b);

// ------------------------------------------------------------
// Rendu
// ------------------------------------------------------------
const tdb = { annee: '', type: '' };

function majTableauDeBord() {
  const zone = document.getElementById('tableauDeBord');
  if (!zone || zone.hidden) return;
  const vivantes = base.lignes.filter(l => !l._supprime);
  const avecType = vivantes.map(l => ({ l, type: String(l.type || '').trim() || '?', ...analyseLigne(l) }));

  // Choix disponibles
  const annees = [...new Set(avecType.filter(x => x.dec?.le).map(x => x.dec.le.getFullYear()))].sort((a, b) => b - a);
  const types = [...new Set(avecType.map(x => x.type))].sort(trierTypes);
  if (tdb.annee && !annees.includes(+tdb.annee)) tdb.annee = '';
  if (tdb.type && !types.includes(tdb.type)) tdb.type = '';

  const duType = avecType.filter(x => !tdb.type || x.type === tdb.type);
  const decidees = duType.filter(x => x.dec && (!tdb.annee || x.dec.le?.getFullYear() === +tdb.annee));
  const enCoursN = duType.filter(x => enCours(x.l)).length;
  const retards = duType.filter(x => retardCea(x.l) > 0).length;
  const parDecision = k => decidees.filter(x => x.dec.decision === k).length;
  const mesurees = decidees.filter(x => x.a && x.a.total != null);
  const attentes = mesurees.flatMap(x => x.a.attentesCea);
  const tenues = attentes.filter(t => t.jours <= t.delai).length;

  // Par type (+ ligne « Toutes »)
  const groupes = [...new Set(decidees.map(x => x.type))].sort(trierTypes).map(t => ({ nom: t, lignes: mesurees.filter(x => x.type === t), n: decidees.filter(x => x.type === t).length }));
  if (groupes.length > 1) groupes.push({ nom: 'Toutes', lignes: mesurees, n: decidees.length, total: true });
  groupes.forEach(g => {
    ACTEURS.forEach(a => { const v = g.lignes.map(x => x.a[a.k]); g[a.k] = { moy: moyenne(v), med: mediane(v) }; });
    const t = g.lignes.map(x => x.a.total);
    g.totalMoy = moyenne(t); g.totalMed = mediane(t);
    g.rounds = moyenne(g.lignes.map(x => x.a.roundsDavi + x.a.roundsCea));
  });

  // Licences décidées dans le temps : par mois si une année est choisie, sinon par année
  const parPeriode = new Map();
  if (tdb.annee) for (let m = 0; m < 12; m++) parPeriode.set(m, 0);
  else annees.slice().reverse().forEach(a => parPeriode.set(a, 0));
  decidees.forEach(x => {
    if (!x.dec.le) return;
    const k = tdb.annee ? x.dec.le.getMonth() : x.dec.le.getFullYear();
    if (parPeriode.has(k)) parPeriode.set(k, parPeriode.get(k) + 1);
  });
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const periodes = [...parPeriode].map(([k, n]) => ({ nom: tdb.annee ? MOIS[k] : String(k), n }));

  const option = (v, t, sel) => `<option value="${echappe(v)}"${String(v) === String(sel) ? ' selected' : ''}>${echappe(t)}</option>`;
  const libPeriode = tdb.annee ? `en ${tdb.annee}` : 'toutes années';
  const tuile = (valeur, nom, detail, ton = '') => `<div class="tuile ${ton}"><span class="valeur">${valeur}</span><span class="nom">${nom}</span>${detail ? `<span class="detail">${detail}</span>` : ''}</div>`;

  zone.innerHTML = `
  <div class="tdb-filtres">
    <label>Décidées <select data-tdb="annee">${option('', 'toutes les années', tdb.annee)}${annees.map(a => option(a, 'en ' + a, tdb.annee)).join('')}</select></label>
    <label>Type <select data-tdb="type">${option('', 'tous les types', tdb.type)}${types.map(t => option(t, t, tdb.type)).join('')}</select></label>
    <span class="tdb-note">Délais calculés sur ${mesurees.length} des ${decidees.length} licence(s) décidée(s) : ${mesurees.filter(x => x.a.source === 'animex').length} d'après l'historique Animex, ${mesurees.filter(x => x.a.source === 'colonnes').length} d'après les dates du tableau.${decidees.length - mesurees.length ? ` ${decidees.length - mesurees.length} sans date de soumission ou de décision ${decidees.length - mesurees.length > 1 ? 'ne sont pas mesurables' : 'n\'est pas mesurable'}.` : ''}</span>
  </div>
  <div class="tuiles">
    ${tuile(decidees.length, `Licences décidées <small>${libPeriode}</small>`, `${parDecision('autorisee')} autorisées · ${parDecision('refusee')} refusées · ${parDecision('retiree')} retirées`)}
    ${tuile(enCoursN, 'En cours aujourd\'hui', retards ? `dont <b>${retards}</b> en retard commission` : 'aucun retard commission', 'orange')}
    ${tuile(jours(mediane(mesurees.map(x => x.a.total))), 'Durée médiane', 'de la soumission à la décision')}
    ${tuile(attentes.length ? Math.round(100 * tenues / attentes.length) + ' %' : '–', 'Commission dans les délais', attentes.length ? `${tenues} attente(s) sur ${attentes.length} (30 j, puis 15 j)` : 'pas encore de données', attentes.length && tenues / attentes.length < .8 ? 'rouge' : 'vert')}
  </div>
  <div class="tdb-grille">
    <section class="carte-graphe">
      <h3>Où passe le temps <small>durée moyenne par type, en jours</small></h3>
      <div class="legende-graphe">${ACTEURS.map((a, i) => `<span><i class="serie-${i + 1}"></i>${a.nom}</span>`).join('')}</div>
      ${grapheEmpile(groupes)}
    </section>
    <section class="carte-graphe">
      <h3>Licences décidées <small>${tdb.annee ? 'par mois, ' + tdb.annee : 'par année'}</small></h3>
      ${grapheBarres(periodes)}
    </section>
  </div>
  <section class="carte-graphe">
    <h3>Détail par type <small>moyenne · médiane, en jours</small></h3>
    ${tableauTypes(groupes)}
  </section>`;
}

function grapheEmpile(groupes) {
  if (!groupes.some(g => g.lignes.length)) return '<p class="tdb-vide">Pas encore de licence décidée avec historique Animex.</p>';
  const max = Math.max(...groupes.map(g => ACTEURS.reduce((s, a) => s + (g[a.k].moy || 0), 0)), 1);
  return '<div class="empile">' + groupes.map(g => {
    const somme = ACTEURS.reduce((s, a) => s + (g[a.k].moy || 0), 0);
    const segs = ACTEURS.map((a, i) => {
      const v = g[a.k].moy || 0;
      if (v <= 0) return '';
      const info = `${g.nom} · ${a.nom} : ${jours(v)} en moyenne (médiane ${jours(g[a.k].med)}), sur ${g.lignes.length} licence(s) mesurée(s) / ${g.n} décidée(s)`;
      return `<span class="seg serie-${i + 1}" style="flex-grow:${v}" data-info="${echappe(info)}"></span>`;
    }).join('');
    return `<div class="empile-ligne${g.total ? ' total' : ''}">
      <span class="empile-nom">${echappe(g.nom)} <small>${g.lignes.length}</small></span>
      <span class="empile-piste"><span class="empile-barre" style="width:${(100 * somme / max).toFixed(1)}%">${segs}</span><span class="empile-val">${jours(somme)}</span></span>
    </div>`;
  }).join('') + '</div>';
}

function grapheBarres(periodes) {
  if (!periodes.length || !periodes.some(p => p.n)) return '<p class="tdb-vide">Aucune décision sur la période.</p>';
  const max = Math.max(...periodes.map(p => p.n), 1);
  return '<div class="barres">' + periodes.map(p =>
    `<div class="barre-col" data-info="${echappe(p.nom + ' : ' + p.n + ' licence(s) décidée(s)')}">
      <span class="barre-zone"><span class="barre-v" style="height:${(100 * p.n / max).toFixed(1)}%"><span class="barre-val">${p.n || ''}</span></span></span>
      <span class="barre-nom">${echappe(p.nom)}</span>
    </div>`).join('') + '</div>';
}

function tableauTypes(groupes) {
  if (!groupes.length) return '<p class="tdb-vide">Aucune licence décidée sur la période.</p>';
  const cel = o => `<td>${jours(o.moy)} <small>· ${jours(o.med)}</small></td>`;
  return `<table class="tdb-table"><thead><tr><th>Type</th><th>Décidées</th>${ACTEURS.map(a => `<th>${a.nom}</th>`).join('')}<th>Total</th><th>Rounds de questions</th></tr></thead><tbody>` +
    groupes.map(g => `<tr class="${g.total ? 'total' : ''}"><td>${echappe(g.nom)}</td><td>${g.n}</td>${ACTEURS.map(a => cel(g[a.k])).join('')}${cel({ moy: g.totalMoy, med: g.totalMed })}<td>${g.rounds == null ? '–' : g.rounds.toLocaleString('fr-CH', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td></tr>`).join('') +
    '</tbody></table>';
}

// --- Infobulle au survol des graphiques ---
const bulle = document.createElement('div');
bulle.className = 'bulle'; bulle.hidden = true;
document.body.appendChild(bulle);
document.addEventListener('mousemove', e => {
  const cible = e.target.closest?.('#tableauDeBord [data-info]');
  if (!cible) { bulle.hidden = true; return; }
  bulle.textContent = cible.dataset.info;
  bulle.hidden = false;
  const x = Math.min(e.clientX + 14, window.innerWidth - bulle.offsetWidth - 8);
  bulle.style.left = x + 'px'; bulle.style.top = (e.clientY + 16) + 'px';
});

// --- Onglets ---
function choisirOnglet(nom) {
  const tdbVisible = nom === 'tdb';
  document.querySelectorAll('.onglets [data-onglet]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.onglet === nom)));
  document.body.classList.toggle('mode-tdb', tdbVisible);
  document.getElementById('tableauDeBord').hidden = !tdbVisible;
  localStorage.setItem('animexLicencesOnglet', nom);
  if (tdbVisible) majTableauDeBord(); else afficher();
}
document.querySelector('.onglets').addEventListener('click', e => { const b = e.target.closest('[data-onglet]'); if (b) choisirOnglet(b.dataset.onglet); });
document.getElementById('tableauDeBord').addEventListener('change', e => {
  const k = e.target.dataset?.tdb; if (!k) return;
  tdb[k] = e.target.value; majTableauDeBord();
});
if (localStorage.getItem('animexLicencesOnglet') === 'tdb') choisirOnglet('tdb');
