// ============================================================
// 📥 COLLECTE DES LICENCES → BASE LOCALE (licences.html)
// ============================================================
// Chargé après content.js : réutilise fetchAnimex (disjoncteur réseau),
// BASE_URL et API_FORM_A_PREFIX / API_AUTH_PREFIX.
//
// Principe anti-bannissement :
//  - 1 appel « liste » (100 demandes par page) donne déjà la plupart des colonnes ;
//  - le détail (animaux, animaleries) et le résumé d'autorisation (charges) ne sont
//    redemandés QUE si la demande a changé depuis la dernière collecte (appVersion) ;
//  - un appel toutes les 1 à 2,5 s (aléatoire), sous le débit de fetchAnimex ;
//  - au plus LIC_MAX_APPELS appels par clic : le reste se fait au clic suivant.
// Les données vont dans chrome.storage.local (clé « licencesAnimex ») ;
// la page licences.html les fusionne dans la base à son ouverture.

const LIC_CLE_STOCKAGE = 'licencesAnimex';
const LIC_MAX_APPELS = 100;
const LIC_TAILLE_PAGE = 100;

let _licCollecteEnCours = false;

// Espacement aléatoire entre deux appels en série (voir attendreAleatoire, content.js).
const licAttendre = () => attendreAleatoire(1000, 2500);

function licLireStockage() {
    return new Promise(res => chrome.storage.local.get({ [LIC_CLE_STOCKAGE]: { maj: null, demandes: {} } }, it => res(it[LIC_CLE_STOCKAGE])));
}
function licEcrireStockage(valeur) {
    return new Promise(res => chrome.storage.local.set({ [LIC_CLE_STOCKAGE]: valeur }, res));
}

async function licJson(url, options, motif) {
    await attendreCreneauReseau();
    const rep = await fetchAnimex(url, options, motif);
    const ct = rep.headers.get('content-type') || '';
    if (!rep.ok || !ct.includes('application/json')) throw new Error(`${motif} : HTTP ${rep.status}`);
    return rep.json();
}

/** Liste des demandes du canton (brouillon, en cours, valides). */
async function licChargerListe(compteur) {
    const tout = [];
    for (let page = 0; page < 20; page++) {
        const url = `${BASE_URL}${API_FORM_A_PREFIX}dto?page=${page}&size=${LIC_TAILLE_PAGE}&direction=DESC&property=nationalNumber`
            + '&activestatus=DRAFT&activestatus=PENDING&activestatus=VALID&checkCanton=true';
        if (compteur.n > 0) await licAttendre();
        compteur.n++;
        const json = await licJson(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/plain, */*', 'Accept-Language': 'EN' },
            body: '{}'
        }, 'liste licences');
        const contenu = Array.isArray(json.content) ? json.content : [];
        tout.push(...contenu);
        if (json.last !== false || contenu.length === 0) break;
    }
    return tout;
}

function licTexteHtml(html) {
    if (!html) return '';
    const d = document.createElement('div');
    d.innerHTML = String(html);
    return (d.innerText || d.textContent || '').replace(/\s+\n/g, '\n').trim();
}

/** Ne garde de la liste que ce qui sert à la base. */
function licResumerListe(x) {
    return {
        id: x.id,
        appVersion: x.appVersion,
        nationalNumber: x.nationalNumber,
        cantonalNumber: x.cantonalNumber,
        applicationType: x.applicationType,
        applicationStatus: x.applicationStatus,
        previousStatus: x.previousStatus,
        cantonalAuthority: x.cantonalAuthority,
        intercantonal: x.intercantonal,
        secondaryCantons: x.secondaryCantons || [],
        title: x.title,
        instituteName: x.instituteName,
        studyDirector: x.studyDirector,
        rmName: x.rmName,
        severityDegree: x.severityDegree,
        especes: (x.animalSpecies || []).map(s => s.nameFR || s.nameEN).filter(Boolean),
        submissionDate: x.submissionDate,
        lastStatusChange: x.lastStatusChange,
        authorizedAt: x.authorizedAt,
        validFrom: x.validFrom,
        validityTo: x.validityTo
    };
}

/** Animaux et animaleries, depuis le Form A complet. */
function licResumerDetail(app) {
    const lots = (app.animalExperimentsSet || []).map(e => ({
        espece: e.category?.nameFR || e.category?.nameEN || '',
        sexe: e.sex || '',
        gm: !!e.gma,
        lignee: !!e.constrainedLine,
        demande: e.requestAnimals ?? null,
        total: e.totalAnimals ?? e.requestAnimals ?? 0
    }));
    const animaleries = [];
    (app.animalExperimentsSet || []).forEach(e => (e.placeKeptList || []).forEach(p => {
        const nom = p.facilityPlaceName
            || [p.facilityPlaceAddress, p.facilityPlaceTown].filter(Boolean).join(', ')
            || (p.placeId && p.placeId !== 'Other' ? p.placeId : 'Autre (hors animalerie autorisée)');
        if (nom && !animaleries.includes(nom)) animaleries.push(nom);
    }));
    return {
        lots,
        animaleries,
        primaryCanton: app.primaryCanton?.code || '',
        dateOfExpiry: app.dateOfExpiry || ''
    };
}

/** Historique des statuts (bouton « Versions » d'Animex), du plus ancien au plus récent. */
function licResumerHistorique(versions) {
    return (Array.isArray(versions) ? versions : [])
        .map(v => ({ s: v.status, d: v.createdOn, p: v.fullName || '' }))
        .filter(v => v.s && v.d)
        .sort((a, b) => String(a.d).localeCompare(String(b.d)));
}

/** Commissaires désignés (onglet Commission), via le lecteur de content.js. */
function licResumerCommission(json) {
    const membres = (typeof trouverMembresCommission === 'function' ? trouverMembresCommission(json) : null) || [];
    return membres
        .filter(m => !m?.roleAbbreviation || /^CM$/i.test(m.roleAbbreviation))
        .map(m => {
            const p = m?.person || m || {};
            return (p.fullName || `${p.firstName || ''} ${p.lastName || ''}`).trim();
        })
        .filter((n, i, t) => n && t.indexOf(n) === i);
}
const licPasseeEnCea = d => Array.isArray(d.historique) && d.historique.some(e => e.s === 'AWAITING_CM_STATEMENT');

/** Charges de l'autorisation (restrictions générales + spécifiques). */
function licResumerAutorisation(a) {
    // Charges = « Requirements » + « Special provisions » (comme le bouton CHARGES).
    // generalRestriction est laissé de côté : souvent un texte type, présent partout.
    const morceaux = [];
    const req = licTexteHtml(a.requirements);
    if (req) morceaux.push(req);
    const prov = licTexteHtml(a.specialProvisions);
    if (prov) morceaux.push('Dispositions particulières : ' + prov);
    (a.restrictions || []).forEach(r => {
        const t = licTexteHtml(r.text || r.description || r.restrictionText || r.nameFR || r.nameEN || r.name || '');
        if (t) morceaux.push(t);
    });
    return {
        decisionDate: a.decisionDate || '',
        validFrom: a.applicationValidFrom || '',
        validTo: a.applicationValidTo || '',
        commissionDecision: a.commissionDecision || '',
        charges: morceaux
    };
}

const LIC_STATUTS_AUTORISES = ['APPROVED', 'PARTIALLY_APPROVED', 'APPROVED_WITH_CONDITIONS'];

async function collecterLicences(majBouton) {
    if (_licCollecteEnCours) return;
    _licCollecteEnCours = true;
    const compteur = { n: 0 };
    try {
        const stock = await licLireStockage();
        const anciennes = stock.demandes || {};

        majBouton('Liste…');
        const liste = await licChargerListe(compteur);
        const demandes = {};
        liste.forEach(x => {
            const ancien = anciennes[x.id];
            demandes[x.id] = Object.assign({}, ancien || {}, licResumerListe(x));
            // Détail à refaire si la demande a bougé
            if (ancien && ancien.appVersion !== x.appVersion) {
                delete demandes[x.id].detail;
                delete demandes[x.id].autorisation;
                delete demandes[x.id].historique;
                delete demandes[x.id].commission;
            }
        });
        // Les demandes qui ne sont plus dans la liste (expirées…) restent en mémoire
        Object.keys(anciennes).forEach(id => { if (!demandes[id]) demandes[id] = anciennes[id]; });

        const aFaire = liste.map(x => demandes[x.id]).filter(d =>
            !d.detail || !d.historique || (licPasseeEnCea(d) && !d.commission) || (LIC_STATUTS_AUTORISES.includes(d.applicationStatus) && !d.autorisation));
        let faits = 0;

        for (const d of aFaire) {
            if (compteur.n >= LIC_MAX_APPELS) break;
            majBouton(`${faits}/${aFaire.length}…`);
            if (!d.detail) {
                await licAttendre();
                compteur.n++;
                d.detail = licResumerDetail(await licJson(`${BASE_URL}${API_FORM_A_PREFIX}${d.id}`, undefined, 'détail licence'));
            }
            if (!d.historique && compteur.n < LIC_MAX_APPELS) {
                await licAttendre();
                compteur.n++;
                d.historique = licResumerHistorique(await licJson(`${BASE_URL}${API_FORM_A_PREFIX}${d.id}/versions`, undefined, 'historique licence'));
            }
            if (licPasseeEnCea(d) && !d.commission && compteur.n < LIC_MAX_APPELS) {
                await licAttendre();
                compteur.n++;
                try { d.commission = licResumerCommission(await licJson(`${BASE_URL}${API_COMMISSION}?applicationId=${d.id}`, undefined, 'commission licence')); }
                catch (e) { if (e.reseau) throw e; d.commission = []; }
            }
            if (LIC_STATUTS_AUTORISES.includes(d.applicationStatus) && !d.autorisation && compteur.n < LIC_MAX_APPELS) {
                await licAttendre();
                compteur.n++;
                try {
                    d.autorisation = licResumerAutorisation(await licJson(`${BASE_URL}${API_AUTH_PREFIX}${d.id}/summary`, undefined, 'autorisation licence'));
                } catch (e) {
                    if (e.reseau) throw e;
                    d.autorisation = { erreur: String(e.message || e) };
                }
            }
            faits++;
            // Sauvegarde au fil de l'eau : un arrêt en cours de route ne perd rien
            await licEcrireStockage({ maj: new Date().toISOString(), demandes });
        }

        await licEcrireStockage({ maj: new Date().toISOString(), demandes });
        const reste = aFaire.length - faits;
        return { total: liste.length, details: faits, reste, appels: compteur.n };
    } finally {
        _licCollecteEnCours = false;
    }
}

function afficherBoutonLicences() {
    const surListe = /#\/application\/experiments\/search(\?|$)/.test(window.location.hash);
    const existant = document.getElementById('animex-licences-boite');
    if (!surListe) { if (existant && !_licCollecteEnCours) existant.remove(); return; }
    if (existant) return;

    const boite = document.createElement('div');
    boite.id = 'animex-licences-boite';
    boite.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:99999;display:flex;gap:6px;align-items:center;font:13px "Segoe UI",sans-serif;';
    const style = 'border:none;border-radius:4px;padding:8px 12px;cursor:pointer;color:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25);';

    const btn = document.createElement('button');
    btn.textContent = '📥 Collecter les licences';
    btn.title = 'Met à jour la base locale des licences (licences.html). Lent volontairement : 1 appel toutes les 1 à 2,5 s.';
    btn.style.cssText = style + 'background:#2c3e50;';

    const ouvrir = document.createElement('button');
    ouvrir.textContent = '📂 Base';
    ouvrir.title = 'Ouvrir la base des licences';
    ouvrir.style.cssText = style + 'background:#0078D4;';
    ouvrir.onclick = () => chrome.runtime.sendMessage({ type: 'ouvrir-base-licences' });

    const etat = document.createElement('span');
    etat.style.cssText = 'background:#fff;border-radius:4px;padding:6px 8px;box-shadow:0 2px 6px rgba(0,0,0,.2);display:none;';

    btn.onclick = async () => {
        btn.disabled = true;
        etat.style.display = 'inline';
        const maj = (t) => { etat.textContent = '⏳ ' + t; };
        try {
            const r = await collecterLicences(maj);
            if (r) {
                etat.textContent = r.reste > 0
                    ? `⚠️ ${r.total} licences, ${r.reste} détails restants : recliquez dans 2 min`
                    : `✅ ${r.total} licences collectées (${r.details} détails relus). Cliquez sur 📂 Base pour les enregistrer dans la base partagée.`;
            }
        } catch (e) {
            etat.textContent = '❌ ' + (e.message || e) + ' (progression gardée)';
        } finally {
            btn.disabled = false;
        }
    };

    boite.append(btn, ouvrir, etat);
    document.body.appendChild(boite);
}

setInterval(() => { if (typeof extensionActivee !== 'undefined' && extensionActivee) afficherBoutonLicences(); }, 1000);

// ============================================================
// 🔎 RECHERCHE D'UNE LICENCE À LA DEMANDE (depuis la page de la base)
// ============================================================
// La base envoie { type: 'animex-chercher-licence', numero } via le background
// à un onglet Animex ouvert et connecté. On cherche d'abord dans la dernière
// collecte (0 appel), sinon on parcourt la liste du canton page par page.
// Ensuite : détail + autorisation de CETTE licence seulement (2 appels).

function licNormaliserNumero(n) {
    return String(n || '').trim().toUpperCase().replace(/\s+/g, '').replace(/^N[-\s]?/, '');
}
function licCorrespond(x, cible) {
    return licNormaliserNumero(x.nationalNumber) === cible || licNormaliserNumero(x.cantonalNumber) === cible;
}

async function chercherLicence(numero) {
    const cible = licNormaliserNumero(numero);
    if (!cible) throw new Error('numéro vide');
    const compteur = { n: 0 };
    const stock = await licLireStockage();
    let resume = Object.values(stock.demandes || {}).find(d => licCorrespond(d, cible)) || null;

    if (!resume) {
        // Toutes les demandes du canton, y compris échues (INVALID)
        for (let page = 0; page < 15 && !resume; page++) {
            if (compteur.n > 0) await licAttendre();
            compteur.n++;
            const url = `${BASE_URL}${API_FORM_A_PREFIX}dto?page=${page}&size=${LIC_TAILLE_PAGE}&direction=DESC&property=nationalNumber`
                + '&activestatus=DRAFT&activestatus=PENDING&activestatus=VALID&activestatus=INVALID&checkCanton=true';
            const json = await licJson(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/plain, */*', 'Accept-Language': 'EN' },
                body: '{}'
            }, 'recherche licence');
            const contenu = Array.isArray(json.content) ? json.content : [];
            const trouve = contenu.find(x => licCorrespond(x, cible));
            if (trouve) resume = licResumerListe(trouve);
            if (json.last !== false || contenu.length === 0) break;
        }
    }
    if (!resume) return { trouve: false };

    const d = Object.assign({}, resume);
    if (compteur.n > 0) await licAttendre();
    d.detail = licResumerDetail(await licJson(`${BASE_URL}${API_FORM_A_PREFIX}${d.id}`, undefined, 'détail licence'));
    await licAttendre();
    d.historique = licResumerHistorique(await licJson(`${BASE_URL}${API_FORM_A_PREFIX}${d.id}/versions`, undefined, 'historique licence'));
    if (licPasseeEnCea(d)) {
        await licAttendre();
        try { d.commission = licResumerCommission(await licJson(`${BASE_URL}${API_COMMISSION}?applicationId=${d.id}`, undefined, 'commission licence')); }
        catch (e) { if (e.reseau) throw e; d.commission = []; }
    }
    if (LIC_STATUTS_AUTORISES.includes(d.applicationStatus)) {
        await licAttendre();
        try { d.autorisation = licResumerAutorisation(await licJson(`${BASE_URL}${API_AUTH_PREFIX}${d.id}/summary`, undefined, 'autorisation licence')); }
        catch (e) { if (e.reseau) throw e; d.autorisation = { erreur: String(e.message || e) }; }
    }
    // Garder la collecte cohérente
    const s2 = await licLireStockage();
    s2.demandes = s2.demandes || {};
    s2.demandes[d.id] = d;
    await licEcrireStockage({ maj: s2.maj || new Date().toISOString(), demandes: s2.demandes });
    return { trouve: true, demande: d, portail: location.host };
}

chrome.runtime.onMessage.addListener((message, _exp, repondre) => {
    if (message?.type !== 'animex-chercher-licence') return;
    if (typeof extensionActivee === 'undefined' || !extensionActivee) { repondre({ erreur: 'session' }); return; }
    // Disjoncteur déjà levé sur cet onglet : inutile d'essayer, le dire clairement.
    if (_reseauCoupe) { repondre({ erreur: 'reseau-coupe' }); return; }
    if (pauseReseauRestante()) { repondre({ erreur: 'reseau-pause', minutes: Math.ceil(pauseReseauRestante() / 60000) }); return; }
    chercherLicence(message.numero)
        .then(r => repondre(r))
        .catch(e => repondre(
            _reseauCoupe ? { erreur: 'reseau-coupe' }
            : pauseReseauRestante() ? { erreur: 'reseau-pause', minutes: Math.ceil(pauseReseauRestante() / 60000) }
            : { erreur: String(e.message || e) }));
    return true; // réponse asynchrone
});
