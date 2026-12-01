// Tableau de bord : statistiques calculées depuis l'historique de chaque licence
// (historique Animex, sinon reconstitué depuis les dates du tableau).
// Trois délais de réponse, mesurés chacun pour ce qu'il est :
//  DAVI       : de la soumission à la 1re question ou demande de révision
//               (à défaut : transmission à la CEA ; ni l'un ni l'autre → non mesuré)
//  Chercheur  : temps de réponse à chaque round de questions / révision
//               (renvoi → resoumission), moyenne des rounds de la licence
//  Commission : de la transmission à la CEA, ou d'une réponse du chercheur pendant
//               la phase CEA, jusqu'au round de questions suivant ou au préavis ;
//               moyenne des rounds de la licence
// Plus la durée totale, de la 1re soumission à la décision (autorisée, refusée, retirée).
'use strict';

const JOUR = 86400000;
const DECISIONS_HISTO = { APPROVED_ON_HOLD: 'autorisee', APPROVED: 'autorisee', REJECTED: 'refusee', WITHDRAWN: 'retiree' };
const ACTEURS = [
  { k: 'davi', nom: 'DAVI', detail: '1re réponse après soumission' },
  { k: 'chercheur', nom: 'Chercheur', detail: 'réponse, par round' },
  { k: 'commission', nom: 'Commission', detail: 'réponse, par round' },
];

/** Analyse de l'historique d'une licence (null si inexploitable). */
function analyserHistorique(h) {
  if (!Array.isArray(h) || !h.length) return null;
  // Tri stable : deux événements du même jour gardent leur ordre (dates du tableau sans heure)
  h = [...h].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  const iDebut = h.findIndex(e => e.s === 'SUBMITTED');
  if (iDebut < 0) return null;
  const iFin = h.findIndex((e, i) => i > iDebut && DECISIONS_HISTO[e.s]);
  const ev = h.slice(iDebut, iFin >= 0 ? iFin + 1 : h.length);
  const ecart = (a, b) => (new Date(b.d) - new Date(a.d)) / JOUR;
  const res = { davi: null, chercheur: null, commission: null, reponsesChercheur: [], reponsesCommission: [], roundsDavi: 0, roundsCea: 0, attentesCea: [] };

  // DAVI : soumission → 1re prise de position (question, révision ou transmission à la CEA).
  // Une licence décidée sans rien de tout cela n'a pas de « 1re réponse » mesurable : la
  // compter jusqu'à la décision recopiait la durée totale (lignes de l'Excel sans dates
  // de questions ni de CEA) et alignait les deux médianes.
  const iPremiere = ev.findIndex((e, i) => i > 0 && (/^RETURNED_FOR/.test(e.s) || e.s === 'AWAITING_CM_STATEMENT'));
  if (iPremiere > 0) res.davi = ecart(ev[0], ev[iPremiere]);

  // enCea : phase commission ouverte. chezCommission : le dossier est entre ses mains
  // (après AWAITING_CM_STATEMENT) ; une réponse du chercheur repasse d'abord par la DAVI.
  let enCea = false, chezCommission = false, debutRound = null, debutCommission = null;
  const fermerCommission = e => {
    if (!debutCommission) return;
    const jours = ecart(debutCommission, e);
    res.reponsesCommission.push(jours);
    // Délai réglementaire : 30 j pour la 1re prise de position, 15 j après chaque réponse
    res.attentesCea.push({ jours, delai: res.attentesCea.length ? DELAI_CEA_SUIVANT : DELAI_CEA_PREMIER });
    debutCommission = null;
  };
  for (const e of ev) {
    if (e.s === 'AWAITING_CM_STATEMENT') {
      enCea = true; chezCommission = true;
      // Après une réponse du chercheur, le délai court depuis cette réponse (déjà notée)
      if (!debutCommission) debutCommission = e;
    } else if (enCea && chezCommission && (e.s === 'RECEIVED' || e.s === 'CM_STATEMENT_SUBMITTED' || DECISIONS_HISTO[e.s])) {
      // Préavis : dans Animex, la DAVI « reçoit » le dossier en retour de la commission
      fermerCommission(e);
      enCea = false; chezCommission = false;
    } else if (/^RETURNED_FOR/.test(e.s)) {
      // Plusieurs statuts « RETURNED_FOR_… » d'affilée (révision SDI, AWOI…) = un seul round
      if (!debutRound) {
        debutRound = e;
        if (enCea) { res.roundsCea++; fermerCommission(e); chezCommission = false; } else res.roundsDavi++;
      }
    } else if (/^RESUBMITTED_WITH_/.test(e.s)) {
      if (debutRound) { res.reponsesChercheur.push(ecart(debutRound, e)); debutRound = null; }
      // Pendant la phase CEA, la réponse du chercheur relance le délai de la commission
      if (enCea) { debutCommission = e; chezCommission = false; }
    } else if (e.s === 'CM_STATEMENT_SUBMITTED') {
      fermerCommission(e);
      enCea = false; chezCommission = false;
    }
  }
  res.chercheur = moyenne(res.reponsesChercheur);
  res.commission = moyenne(res.reponsesCommission);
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
  ['renvoyeeRevision', 'RETURNED_FOR_REWRITE'], ['recuLe2', 'RESUBMITTED_WITH_REWRITE'],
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
const refLicence = l => l.numCantonal || (l.noNational ? 'N° ' + l.noNational : '?');
/**
 * Valeurs extrêmes hautes : une licence bloquée des mois tire la moyenne vers le haut.
 * Exclues au-delà de moyenne + k écarts-types (calculés sur toute la série), seulement
 * s'il y a assez de licences pour que l'écart-type veuille dire quelque chose.
 */
const SEUILS_EXTREMES = { '2': 2, '3': 3, '': null };
const EXTREMES_MIN_N = 5;
function seuilExtremes(v, k) {
  if (k == null || v.length < EXTREMES_MIN_N) return Infinity;
  const m = moyenne(v);
  const et = Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1));
  return et > 0 ? m + k * et : Infinity;
}
/** Statistiques d'une série { v, l } : moyenne, médiane, min et max avec la licence concernée. */
function stats(items) {
  items = items.filter(x => x.v != null);
  const seuil = seuilExtremes(items.map(x => x.v), SEUILS_EXTREMES[tdb.extremes]);
  const exclues = items.filter(x => x.v > seuil);
  items = items.filter(x => x.v <= seuil);
  const v = items.map(x => x.v);
  if (!items.length) return { moy: null, med: null, n: 0, exclues: exclues.length };
  const min = items.reduce((a, b) => (b.v < a.v ? b : a)), max = items.reduce((a, b) => (b.v > a.v ? b : a));
  return {
    moy: moyenne(v), med: mediane(v), n: items.length, min: min.v, minRef: refLicence(min.l), max: max.v, maxRef: refLicence(max.l),
    exclues: exclues.length, seuil, exclRefs: exclues.sort((a, b) => b.v - a.v).map(x => `${refLicence(x.l)} ${jours(x.v)}`),
  };
}
const etendue = o => !o || !o.n ? '' : `min ${jours(o.min)} (${o.minRef}) – max ${jours(o.max)} (${o.maxRef})`
  + (o.exclues ? ` · ${o.exclues} extrême(s) écartée(s) au-delà de ${jours(o.seuil)} : ${o.exclRefs.slice(0, 5).join(', ')}${o.exclues > 5 ? '…' : ''}` : '');
const ordreTypes = ['N', 'R', 'SC', 'SP', 'SV', 'SR'];
const trierTypes = (a, b) => ((ordreTypes.indexOf(a) + 1 || 99) - (ordreTypes.indexOf(b) + 1 || 99)) || a.localeCompare(b);

// ------------------------------------------------------------
// Rendu
// ------------------------------------------------------------
const tdb = { annee: '', type: '', extremes: '2' };
try { const e = localStorage.getItem('animexLicencesExtremes'); if (e !== null && e in SEUILS_EXTREMES) tdb.extremes = e; } catch { /* défaut */ }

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
  const dureeTotale = stats(mesurees.map(x => ({ v: x.a.total, l: x.l })));
  const attentes = mesurees.flatMap(x => x.a.attentesCea);
  const tenues = attentes.filter(t => t.jours <= t.delai).length;

  // Par type (+ ligne « Toutes »)
  const groupes = [...new Set(decidees.map(x => x.type))].sort(trierTypes).map(t => ({ nom: t, lignes: mesurees.filter(x => x.type === t), n: decidees.filter(x => x.type === t).length }));
  if (groupes.length > 1) groupes.push({ nom: 'Toutes', lignes: mesurees, n: decidees.length, total: true });
  groupes.forEach(g => {
    // Chaque délai sur les licences où il existe (sans round de questions, pas de temps de réponse du chercheur)
    ACTEURS.forEach(a => { g[a.k] = stats(g.lignes.map(x => ({ v: x.a[a.k], l: x.l }))); });
    g.totalStats = stats(g.lignes.map(x => ({ v: x.a.total, l: x.l })));
    g.totalMoy = g.totalStats.moy; g.totalMed = g.totalStats.med;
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
    <label title="Durées anormalement longues (licence bloquée…) écartées des moyennes, médianes et min-max. Le respect des délais de la commission les garde toutes.">Valeurs extrêmes <select data-tdb="extremes">${option('2', 'écartées au-delà de 2 écarts-types', tdb.extremes)}${option('3', 'écartées au-delà de 3 écarts-types', tdb.extremes)}${option('', 'conservées', tdb.extremes)}</select></label>
    <span class="tdb-note">Délais calculés sur ${mesurees.length} des ${decidees.length} licence(s) décidée(s) : ${mesurees.filter(x => x.a.source === 'animex').length} d'après l'historique Animex, ${mesurees.filter(x => x.a.source === 'colonnes').length} d'après les dates du tableau.${decidees.length - mesurees.length ? ` ${decidees.length - mesurees.length} sans date de soumission ou de décision ${decidees.length - mesurees.length > 1 ? 'ne sont pas mesurables' : 'n\'est pas mesurable'}.` : ''}</span>
  </div>
  <div class="tuiles">
    ${tuile(decidees.length, `Licences décidées <small>${libPeriode}</small>`, `${parDecision('autorisee')} autorisées · ${parDecision('refusee')} refusées · ${parDecision('retiree')} retirées`)}
    ${tuile(enCoursN, 'En cours aujourd\'hui', retards ? `dont <b>${retards}</b> en retard commission` : 'aucun retard commission', 'orange')}
    ${tuile(jours(dureeTotale.med), 'Durée médiane', `de la soumission à la décision${dureeTotale.n ? `<br>${echappe(etendue(dureeTotale))}` : ''}`)}
    ${tuile(attentes.length ? Math.round(100 * tenues / attentes.length) + ' %' : '–', 'Commission dans les délais', attentes.length ? `${tenues} attente(s) sur ${attentes.length} (30 j, puis 15 j)` : 'pas encore de données', attentes.length && tenues / attentes.length < .8 ? 'rouge' : 'vert')}
  </div>
  <div class="tdb-grille">
    <section class="carte-graphe">
      <h3>Délais de réponse <small>moyenne par type, en jours</small></h3>
      <div class="legende-graphe">${ACTEURS.map((a, i) => `<span><i class="serie-${i + 1}"></i>${a.nom} <small>${a.detail}</small></span>`).join('')}</div>
      ${grapheDelais(groupes)}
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

function grapheDelais(groupes) {
  if (!groupes.some(g => g.lignes.length)) return '<p class="tdb-vide">Pas encore de licence décidée mesurable.</p>';
  const max = Math.max(...groupes.flatMap(g => ACTEURS.map(a => g[a.k].moy || 0)), 1);
  return '<div class="empile">' + groupes.map(g => {
    const barres = ACTEURS.map((a, i) => {
      const o = g[a.k];
      const info = o.n
        ? `${g.nom} · ${a.nom} (${a.detail}) : ${jours(o.moy)} en moyenne, médiane ${jours(o.med)}, ${etendue(o)}, sur ${o.n} licence(s)`
        : `${g.nom} · ${a.nom} : aucune donnée`;
      return `<span class="delai-ligne" data-info="${echappe(info)}">
        <span class="delai-barre serie-${i + 1}" style="width:${(100 * (o.moy || 0) / max).toFixed(1)}%"></span>
        <span class="empile-val">${jours(o.moy)}</span></span>`;
    }).join('');
    return `<div class="empile-ligne${g.total ? ' total' : ''}">
      <span class="empile-nom">${echappe(g.nom)} <small>${g.lignes.length}</small></span>
      <span class="delais">${barres}</span>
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
  const cel = o => `<td${o.n ? ` data-info="${echappe(etendue(o) + ', sur ' + o.n + ' licence(s)')}"` : ''}>${jours(o.moy)} <small>· ${jours(o.med)}</small></td>`;
  return `<table class="tdb-table"><thead><tr><th>Type</th><th>Décidées</th>${ACTEURS.map(a => `<th>${a.nom}<br><small>${a.detail}</small></th>`).join('')}<th>Soumission → décision</th><th>Rounds de questions</th></tr></thead><tbody>` +
    groupes.map(g => `<tr class="${g.total ? 'total' : ''}"><td>${echappe(g.nom)}</td><td>${g.n}</td>${ACTEURS.map(a => cel(g[a.k])).join('')}${cel(g.totalStats)}<td>${g.rounds == null ? '–' : g.rounds.toLocaleString('fr-CH', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td></tr>`).join('') +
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
  tdb[k] = e.target.value;
  if (k === 'extremes') { try { localStorage.setItem('animexLicencesExtremes', tdb.extremes); } catch { /* sans mémoire */ } }
  majTableauDeBord();
});
if (localStorage.getItem('animexLicencesOnglet') === 'tdb') choisirOnglet('tdb');
