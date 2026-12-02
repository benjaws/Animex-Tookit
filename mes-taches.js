// ============================================================
// ✅ ONGLET « MES TÂCHES » (page Tasks, notifications and open forms)
// ============================================================
// Chargé après content.js et licences.js ; afficherMesTaches() est appelé par
// la boucle principale. Aucun appel au portail :
//  - rappels calculés depuis la dernière collecte des licences (licencesAnimex) :
//    délais de la commission, dossiers à traiter, chercheurs à relancer, fins de validité ;
//  - « Date Action » de la base des licences, transmises par la page de la base
//    quand elle est ouverte (actionsBase, via pont-base.js) ;
//  - tâches personnelles ajoutées à la main (tachesPerso), gardées sur ce poste.

const MT_CLE_TACHES = 'tachesPerso';
const MT_CLE_MASQUES = 'tachesMasquees';
const MT_RELANCE_CHERCHEUR = 30;       // jours sans réponse du chercheur avant de le signaler
const MT_ALERTE_COMMISSION = 5;        // jours avant l'échéance de la commission
const MT_ALERTE_ACTION = 7;            // jours avant une Date Action de la base
const MT_VALIDITE_JOURS = 90;          // fin de validité signalée 3 mois avant
const MT_JOUR = 86400000;

const _mt = { donnees: null, actif: false, chargement: false, voirFaites: false, version: 0 };

function mtLire() {
    if (_mt.chargement) return;
    _mt.chargement = true;
    chrome.storage.local.get({ licencesAnimex: null, actionsBase: null, [MT_CLE_TACHES]: [], [MT_CLE_MASQUES]: {} }, it => {
        _mt.donnees = it;
        _mt.chargement = false;
        _mt.version++;
    });
}
chrome.storage.onChanged.addListener((ch, zone) => {
    if (zone === 'local' && (ch.licencesAnimex || ch.actionsBase || ch[MT_CLE_TACHES] || ch[MT_CLE_MASQUES])) { _mt.donnees = null; mtLire(); }
});

// ---------- Outils ----------
const mtJours = (d, maintenant = Date.now()) => Math.floor((maintenant - new Date(d).getTime()) / MT_JOUR);
const mtDate = d => d ? new Date(d).toLocaleDateString('fr-CH', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
const mtRef = d => [d.cantonalNumber, d.nationalNumber && `N° ${d.nationalNumber}`].filter(Boolean).join(' · ') || 'Licence';
const mtLien = id => id ? `${location.origin}/#/application/experiments/search/${id}` : '';
function mtEl(tag, props = {}, ...enfants) {
    const e = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
        if (k === 'class') e.className = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
        else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
    });
    enfants.flat().forEach(c => { if (c !== null && c !== undefined && c !== false) e.append(c); });
    return e;
}
/** Date « AAAA-MM-JJ » ou « jj.mm.aaaa » → Date (midi), sinon null. */
function mtLireDate(s) {
    s = String(s || '').trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(+m[1], m[2] - 1, +m[3], 12);
    m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
    if (m) return new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], m[2] - 1, +m[1], 12);
    return null;
}

// ---------- Rappels automatiques ----------
/** État de la phase commission d'après l'historique : { depuis, delai } si la commission doit répondre. */
function mtAttenteCommission(d) {
    const h = Array.isArray(d.historique) ? [...d.historique].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)) : null;
    if (!h || !h.length) {
        // Sans historique : estimation depuis le dernier changement de statut
        return d.applicationStatus === 'AWAITING_CM_STATEMENT' && d.lastStatusChange
            ? { depuis: d.lastStatusChange, delai: 30, estime: true } : null;
    }
    let enCea = false, chez = false, debut = null, reponses = 0;
    for (const e of h) {
        if (e.s === 'AWAITING_CM_STATEMENT') { if (!enCea) reponses = 0; enCea = true; chez = true; if (!debut) debut = e; }
        else if (enCea && chez && (e.s === 'RECEIVED' || e.s === 'CM_STATEMENT_SUBMITTED')) { enCea = false; chez = false; debut = null; }
        else if (/^RETURNED_FOR/.test(e.s)) { if (enCea) { chez = false; debut = null; reponses++; } }
        else if (/^RESUBMITTED_WITH_/.test(e.s)) { if (enCea) { debut = e; chez = false; } }
    }
    return enCea && debut ? { depuis: debut.d, delai: reponses ? 15 : 30 } : null;
}
/** Début de l'attente du chercheur : premier « RETURNED_FOR… » du round en cours. */
function mtDebutAttenteChercheur(d) {
    const h = Array.isArray(d.historique) ? [...d.historique].sort((a, b) => (a.d < b.d ? -1 : 1)) : [];
    let debut = null;
    for (let i = h.length - 1; i >= 0 && /^RETURNED_FOR/.test(h[i].s); i--) debut = h[i].d;
    return debut || d.lastStatusChange;
}
/** Le dernier « Reçue » suit-il un passage en commission ? (préavis rendu) */
function mtPreavisRecu(d) {
    const h = Array.isArray(d.historique) ? [...d.historique].sort((a, b) => (a.d < b.d ? -1 : 1)) : [];
    const der = h[h.length - 1], avant = h[h.length - 2];
    return der && der.s === 'RECEIVED' && avant && avant.s === 'AWAITING_CM_STATEMENT';
}

function mtRappels(donnees) {
    const maintenant = Date.now();
    const sections = { commission: [], davi: [], chercheur: [], actions: [], validite: [] };
    const demandes = Object.values((donnees.licencesAnimex && donnees.licencesAnimex.demandes) || {});
    for (const d of demandes) {
        const st = d.applicationStatus || '';
        const base = { ref: mtRef(d), titre: d.title || '', lien: mtLien(d.id), qui: d.studyDirector || '' };
        const att = mtAttenteCommission(d);
        if (att) {
            const ech = new Date(att.depuis).getTime() + att.delai * MT_JOUR;
            const reste = Math.ceil((ech - maintenant) / MT_JOUR);
            sections.commission.push({
                ...base, cle: `cea:${d.id}:${att.depuis}`, tri: reste,
                info: `Commission : ${att.delai} j depuis le ${mtDate(att.depuis)}${att.estime ? ' (≈, historique non collecté)' : ''}`,
                etat: reste < 0 ? `en retard de ${-reste} j` : reste === 0 ? 'échéance aujourd\'hui' : `échéance dans ${reste} j`,
                ton: reste < 0 ? 'rouge' : reste <= MT_ALERTE_COMMISSION ? 'orange' : '',
                urgent: reste <= 0,
            });
            continue;
        }
        if (/^RETURNED_FOR/.test(st)) {
            const debut = mtDebutAttenteChercheur(d);
            const j = debut ? mtJours(debut, maintenant) : null;
            if (j !== null && j >= MT_RELANCE_CHERCHEUR) sections.chercheur.push({
                ...base, cle: `cher:${d.id}:${debut}`, tri: -j,
                info: `${/REWRITE/.test(st) ? 'Révision demandée' : 'Questions posées'} le ${mtDate(debut)}`,
                etat: `sans réponse depuis ${j} j`, ton: 'orange',
            });
        } else if (st === 'SUBMITTED' || /^RESUBMITTED_WITH_/.test(st) || (st === 'RECEIVED' && mtPreavisRecu(d))) {
            const depuis = d.lastStatusChange || d.submissionDate;
            const j = depuis ? mtJours(depuis, maintenant) : 0;
            const quoi = st === 'SUBMITTED' ? 'Soumise, à réceptionner'
                : st === 'RESUBMITTED_WITH_ANSWER' ? 'Réponse du chercheur à relire'
                : /^RESUBMITTED_WITH_REWRITE/.test(st) ? 'Version révisée à relire'
                : /^RESUBMITTED_WITH_/.test(st) ? 'Resoumise, à relire'
                : 'Préavis de la commission reçu : décision à préparer';
            sections.davi.push({ ...base, cle: `davi:${d.id}:${depuis}`, tri: -j, info: quoi, etat: j ? `depuis ${j} j` : 'aujourd\'hui', ton: j > 14 ? 'orange' : '' });
        }
        const fin = d.validityTo || (d.autorisation && d.autorisation.validTo);
        if (fin && /^(APPROVED|PARTIALLY_APPROVED|APPROVED_WITH_CONDITIONS)$/.test(st)) {
            const reste = Math.ceil((new Date(fin).getTime() - maintenant) / MT_JOUR);
            if (reste >= 0 && reste <= MT_VALIDITE_JOURS) sections.validite.push({
                ...base, cle: `val:${d.id}:${fin}`, tri: reste,
                info: `Valable jusqu'au ${mtDate(fin)}`, etat: `dans ${reste} j`, ton: reste <= 30 ? 'orange' : '',
            });
        }
    }
    // Date Action de la base des licences
    const actions = (donnees.actionsBase && donnees.actionsBase.lignes) || [];
    for (const a of actions) {
        const dt = mtLireDate(a.dateAction);
        if (!dt) continue;
        const reste = Math.ceil((dt.getTime() - maintenant) / MT_JOUR);
        if (reste > MT_ALERTE_ACTION) continue;
        sections.actions.push({
            ref: a.ref || 'Licence', titre: a.titre || '', lien: mtLien(a.animexId), cle: `act:${a.ref}:${a.dateAction}:${a.action}`, tri: reste,
            info: a.action || 'Action', etat: reste < 0 ? `en retard de ${-reste} j` : reste === 0 ? 'aujourd\'hui' : `dans ${reste} j`,
            ton: reste < 0 ? 'rouge' : 'orange', urgent: reste <= 0,
        });
    }
    const masques = donnees[MT_CLE_MASQUES] || {};
    Object.keys(sections).forEach(k => { sections[k] = sections[k].filter(x => !masques[x.cle]).sort((a, b) => a.tri - b.tri); });
    return sections;
}

// ---------- Tâches personnelles ----------
function mtEnregistrerTaches(taches) { chrome.storage.local.set({ [MT_CLE_TACHES]: taches }); }
function mtMasquer(cle) {
    const m = Object.assign({}, _mt.donnees[MT_CLE_MASQUES]);
    m[cle] = new Date().toISOString();
    // On ne garde que les 500 derniers masquages
    const cles = Object.keys(m).sort((a, b) => (m[a] < m[b] ? 1 : -1)).slice(0, 500);
    chrome.storage.local.set({ [MT_CLE_MASQUES]: Object.fromEntries(cles.map(c => [c, m[c]])) });
}

// ---------- Affichage ----------
function mtStyle() {
    if (document.getElementById('animex-mes-taches-style')) return;
    const st = document.createElement('style');
    st.id = 'animex-mes-taches-style';
    st.textContent = `
tabset.atk-mt-actif > .tab-content { display: none !important; }
tabset.atk-mt-actif .nav-tabs .nav-link.active:not(#atk-mt-lien) { color: inherit !important; }
tabset.atk-mt-actif .nav-tabs .nav-link.active:not(#atk-mt-lien)::before { display: none !important; }
#atk-mt-lien.active { color: #c8102e !important; box-shadow: inset 0 -3px 0 #c8102e; }
html.animex-moderne #atk-mt-lien.active { color: #4f46e5 !important; box-shadow: inset 0 -2px 0 #4f46e5; }
#atk-mt-lien .atk-mt-compte { display: inline-block; min-width: 18px; margin-left: 6px; padding: 0 6px; border-radius: 999px; background: #c62828; color: #fff; font-size: 11px; font-weight: 700; line-height: 18px; text-align: center; }
#atk-mt-panneau { display: none; padding: 18px 0; font-size: 14px; color: #3b3a3a; }
tabset.atk-mt-actif #atk-mt-panneau { display: block; }
#atk-mt-panneau .mt-note { color: #6b7280; font-size: 12.5px; margin: 0 0 14px; }
#atk-mt-panneau .mt-section { background: #fff; border: 1px solid #dfe3e8; border-radius: 10px; margin-bottom: 14px; overflow: hidden; }
#atk-mt-panneau .mt-section h3 { margin: 0; padding: 10px 14px; font-size: 14px; font-weight: 700; background: #f7f8fa; border-bottom: 1px solid #eef0f3; color: #1a1d23; }
#atk-mt-panneau .mt-section h3 small { font-weight: 400; color: #6b7280; margin-left: 6px; }
#atk-mt-panneau .mt-ligne { display: flex; align-items: center; gap: 12px; padding: 9px 14px; border-top: 1px solid #f0f1f4; }
#atk-mt-panneau .mt-ligne:first-of-type { border-top: none; }
#atk-mt-panneau .mt-corps { flex: 1; min-width: 0; }
#atk-mt-panneau .mt-ref { font-weight: 650; color: #1a1d23; }
#atk-mt-panneau .mt-titre { color: #6b7280; font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#atk-mt-panneau .mt-etat { white-space: nowrap; font-weight: 600; font-size: 12.5px; padding: 2px 9px; border-radius: 999px; background: #eef0f3; color: #374151; }
#atk-mt-panneau .mt-etat.rouge { background: #fdebe3; color: #b42318; }
#atk-mt-panneau .mt-etat.orange { background: #fdf1df; color: #b45309; }
#atk-mt-panneau .mt-vide { padding: 10px 14px; color: #9ca3af; }
#atk-mt-panneau button.mt-lien, #atk-mt-panneau a.mt-lien { background: none; border: none; padding: 0; color: #4f46e5; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; text-decoration: none; white-space: nowrap; }
#atk-mt-panneau button.mt-masquer { background: none; border: none; color: #9ca3af; cursor: pointer; font-size: 15px; padding: 0 2px; }
#atk-mt-panneau button.mt-masquer:hover { color: #b42318; }
#atk-mt-panneau .mt-ajout { display: flex; gap: 8px; flex-wrap: wrap; padding: 12px 14px; background: #fafbfc; border-top: 1px solid #eef0f3; }
#atk-mt-panneau .mt-ajout input { height: 34px; border: 1px solid #d6dae1; border-radius: 8px; padding: 0 10px; font: inherit; }
#atk-mt-panneau .mt-ajout input[name="texte"] { flex: 1; min-width: 240px; }
#atk-mt-panneau .mt-ajout input[name="ref"] { width: 130px; }
#atk-mt-panneau .mt-ajout button { height: 34px; border: none; border-radius: 8px; padding: 0 14px; background: #4f46e5; color: #fff; font-weight: 600; cursor: pointer; }
#atk-mt-panneau .mt-fait .mt-ref, #atk-mt-panneau .mt-fait .mt-titre { text-decoration: line-through; color: #9ca3af; }
#atk-mt-panneau input[type="checkbox"] { width: 17px; height: 17px; cursor: pointer; }`;
    document.head.appendChild(st);
}

function mtLigneRappel(r) {
    return mtEl('div', { class: 'mt-ligne' },
        mtEl('div', { class: 'mt-corps' },
            mtEl('div', { class: 'mt-ref' }, r.ref, r.qui ? mtEl('span', { class: 'mt-titre', style: 'font-weight:400;margin-left:8px' }, r.qui) : null),
            mtEl('div', { class: 'mt-titre', title: r.titre }, r.info + (r.titre ? ' — ' + r.titre : ''))),
        mtEl('span', { class: 'mt-etat ' + (r.ton || '') }, r.etat),
        r.lien ? mtEl('a', { class: 'mt-lien', href: r.lien }, 'Ouvrir') : null,
        mtEl('button', { class: 'mt-masquer', type: 'button', title: 'Masquer ce rappel (il reviendra si la situation change)', onclick: () => mtMasquer(r.cle) }, '✕'));
}

function mtSection(titre, detail, lignes, vide) {
    return mtEl('section', { class: 'mt-section' },
        mtEl('h3', {}, titre, detail ? mtEl('small', {}, detail) : null),
        lignes.length ? lignes : mtEl('div', { class: 'mt-vide' }, vide));
}

function mtSectionPerso(taches) {
    const ouvertes = taches.filter(t => !t.fait).sort((a, b) => (a.echeance || '9999').localeCompare(b.echeance || '9999'));
    const faites = taches.filter(t => t.fait);
    const aujourd = new Date(); aujourd.setHours(12, 0, 0, 0);
    const ligne = t => {
        const ech = mtLireDate(t.echeance);
        const reste = ech ? Math.round((ech - aujourd) / MT_JOUR) : null;
        const maj = modif => mtEnregistrerTaches(taches.map(x => x.id === t.id ? Object.assign({}, x, modif) : x));
        return mtEl('div', { class: 'mt-ligne' + (t.fait ? ' mt-fait' : '') },
            mtEl('input', { type: 'checkbox', checked: t.fait, title: t.fait ? 'Rouvrir' : 'Marquer comme fait', onchange: e => maj({ fait: e.target.checked, faitLe: e.target.checked ? new Date().toISOString() : '' }) }),
            mtEl('div', { class: 'mt-corps' },
                mtEl('div', { class: 'mt-ref' }, t.texte),
                t.ref ? mtEl('div', { class: 'mt-titre' }, 'Licence ' + t.ref) : null),
            ech && !t.fait ? mtEl('span', { class: 'mt-etat ' + (reste < 0 ? 'rouge' : reste <= 2 ? 'orange' : '') },
                reste < 0 ? `en retard de ${-reste} j` : reste === 0 ? 'aujourd\'hui' : `le ${mtDate(ech)}`) : null,
            mtEl('button', { class: 'mt-masquer', type: 'button', title: 'Supprimer', onclick: () => mtEnregistrerTaches(taches.filter(x => x.id !== t.id)) }, '✕'));
    };
    const form = mtEl('form', { class: 'mt-ajout', onsubmit: e => {
        e.preventDefault();
        const f = e.target;
        const texte = f.texte.value.trim();
        if (!texte) return;
        mtEnregistrerTaches([...taches, { id: 't' + Date.now().toString(36), texte, echeance: f.echeance.value, ref: f.ref.value.trim(), fait: false, creeLe: new Date().toISOString() }]);
    } },
        mtEl('input', { name: 'texte', placeholder: 'Nouvelle tâche… (ex. rappeler le Dr X pour les charges)', maxlength: 300 }),
        mtEl('input', { name: 'ref', placeholder: 'Licence (option)', maxlength: 30 }),
        mtEl('input', { name: 'echeance', type: 'date', title: 'Échéance (option)' }),
        mtEl('button', { type: 'submit' }, 'Ajouter'));
    const lignes = [...ouvertes.map(ligne), ...(_mt.voirFaites ? faites.map(ligne) : [])];
    const sec = mtSection('Mes tâches', ouvertes.length ? `${ouvertes.length} à faire` : '', lignes, 'Aucune tâche. Ajoutez-en une ci-dessous.');
    if (faites.length) sec.querySelector('h3').append(mtEl('button', { class: 'mt-lien', type: 'button', style: 'float:right', onclick: () => { _mt.voirFaites = !_mt.voirFaites; _mt.version++; } },
        _mt.voirFaites ? 'Masquer les tâches faites' : `Voir les tâches faites (${faites.length})`));
    sec.append(form);
    return sec;
}

function mtConstruirePanneau(donnees) {
    const r = mtRappels(donnees);
    const taches = donnees[MT_CLE_TACHES] || [];
    const collecte = donnees.licencesAnimex && donnees.licencesAnimex.maj;
    const actionsMaj = donnees.actionsBase && donnees.actionsBase.maj;
    const p = mtEl('div', { id: 'atk-mt-panneau', role: 'tabpanel', 'aria-labelledby': 'atk-mt-lien' },
        mtEl('p', { class: 'mt-note' },
            collecte ? `Rappels d'après la collecte des licences du ${mtDate(collecte)} (bouton 📥 Collecter les licences pour l'actualiser)` : 'Aucune collecte des licences sur ce poste : faites-en une (page Applications for animal experiments) pour voir les rappels automatiques',
            actionsMaj ? ` · Date Action de la base au ${mtDate(actionsMaj)}.` : ' · Ouvrez la base des licences une fois pour voir ses « Date Action ».'),
        mtSectionPerso(taches),
        mtSection('Commission', `délais de réponse (30 j, puis 15 j après chaque réponse)`, r.commission.map(mtLigneRappel), 'Aucune demande en attente de la commission.'),
        mtSection('À traiter', 'soumissions, réponses et préavis reçus', r.davi.map(mtLigneRappel), 'Rien en attente.'),
        mtSection('Actions de la base', `Date Action passée ou dans les ${MT_ALERTE_ACTION} jours`, r.actions.map(mtLigneRappel), 'Aucune action proche.'),
        mtSection('Chercheurs à relancer', `sans réponse depuis ${MT_RELANCE_CHERCHEUR} j ou plus`, r.chercheur.map(mtLigneRappel), 'Personne à relancer.'),
        mtSection('Fins de validité', 'dans les 3 mois', r.validite.map(mtLigneRappel), 'Aucune licence n\'arrive à échéance.'));
    const aujourd = new Date().toISOString().slice(0, 10);
    const urgents = r.commission.filter(x => x.urgent).length + r.actions.filter(x => x.urgent).length
        + taches.filter(t => !t.fait && t.echeance && t.echeance <= aujourd).length;
    return { panneau: p, urgents };
}

function afficherMesTaches() {
    if (!window.location.hash.includes('/task/list')) { _mt.actif = false; return; }
    const tabset = document.querySelector('app-task-tabs tabset, tabset.tab-container');
    const onglets = tabset && tabset.querySelector(':scope > ul.nav-tabs');
    if (!onglets) return;
    if (!_mt.donnees) { mtLire(); return; }
    mtStyle();

    // Onglet
    let lien = document.getElementById('atk-mt-lien');
    if (!lien) {
        const li = mtEl('li', { class: 'nav-item', role: 'presentation' });
        lien = mtEl('a', { id: 'atk-mt-lien', class: 'nav-link', href: '#', role: 'tab', 'aria-selected': 'false' }, mtEl('span', {}, 'Mes tâches'));
        lien.addEventListener('click', e => { e.preventDefault(); _mt.actif = true; _mt.version++; });
        li.appendChild(lien);
        onglets.appendChild(li);
        // Retour à un onglet d'Animex : on rend la main
        onglets.addEventListener('click', e => { if (!e.target.closest('#atk-mt-lien')) { _mt.actif = false; _mt.version++; } }, true);
        _mt.dessine = -1;
    }
    tabset.classList.toggle('atk-mt-actif', _mt.actif);
    lien.classList.toggle('active', _mt.actif);
    lien.setAttribute('aria-selected', String(_mt.actif));

    // Contenu (redessiné seulement quand quelque chose a changé)
    const cle = _mt.version + ':' + _mt.actif + ':' + new Date().toISOString().slice(0, 10);
    if (_mt.dessine === cle && document.getElementById('atk-mt-panneau')) return;
    _mt.dessine = cle;
    const { panneau, urgents } = mtConstruirePanneau(_mt.donnees);
    const ancien = document.getElementById('atk-mt-panneau');
    // Garder la saisie en cours dans le formulaire d'ajout
    const saisie = ancien && ancien.contains(document.activeElement) && document.activeElement.name;
    if (ancien) ancien.replaceWith(panneau); else tabset.appendChild(panneau);
    if (saisie) panneau.querySelector(`[name="${saisie}"]`)?.focus();
    lien.querySelector('.atk-mt-compte')?.remove();
    if (urgents) lien.append(mtEl('span', { class: 'atk-mt-compte', title: `${urgents} échéance(s) dépassée(s) ou du jour` }, String(urgents)));
}
