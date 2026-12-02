// ============================================================
// 📰 NOUVEAUTÉS DE L'EXTENSION SUR LA PAGE D'ACCUEIL D'ANIMEX
// ============================================================
// Chargé après content.js : afficherNouveautes() est appelé par sa boucle
// principale. Encart posé dans la colonne « Welcome » de la page d'accueil,
// sous le message d'Animex. Les versions plus récentes que la dernière vue
// portent la pastille « Nouveau » jusqu'au clic sur « Marquer comme lu ».
// Aucun appel réseau : tout est dans ce fichier.
//
// ➜ À chaque version : ajouter une entrée EN TÊTE de la liste.

const NOUVEAUTES = [
    {
        version: '3.22', date: '2026-12-02', points: [
            'Les réglages de l\'extension s\'ouvrent depuis Animex : bouton « ⚙ Toolkit » en haut à droite, à côté des langues.',
            'Réglages rangés par thème et enregistrés automatiquement.',
        ]
    },
    {
        version: '3.21', date: '2026-12-02', points: [
            'Nouvel onglet « Mes tâches » sur la page des tâches : délais de la commission, dossiers à traiter, chercheurs à relancer, Date Action de la base, fins de validité, et vos propres tâches.',
        ]
    },
    {
        version: '3.20', date: '2026-12-02', points: [
            'Les nouveautés de l\'extension s\'affichent ici, sur la page d\'accueil d\'Animex.',
        ]
    },
    {
        version: '3.19', date: '2026-12-01', points: [
            'Option « Défilement allégé » : les longues demandes (Form A) défilent sans saccades.',
        ]
    },
    {
        version: '3.18', date: '2026-12-01', points: [
            'Tableau de bord : délais de la commission pour les SC, min-max au survol, valeurs extrêmes écartées des moyennes.',
        ]
    },
    {
        version: '3.17', date: '2026-12-01', points: [
            'Tableau de bord : trois délais mesurés séparément (1re réponse DAVI, réponse du chercheur, réponse de la commission).',
        ]
    },
    {
        version: '3.16', date: '2026-12-01', points: [
            'Option « Interface modernisée » : police, cartes, tableaux et boutons repensés.',
            'Paquet téléchargeable sur GitHub (Releases) à chaque nouvelle version.',
        ]
    },
    {
        version: '3.15', date: '2026-12-01', points: [
            'Base des licences : tri par « Reçu le », colonnes réorganisables, réglages par utilisateur.',
            'Colonnes DG et « Reçue par » de la liste des tâches activables dans les options.',
        ]
    },
    {
        version: '3.14', date: '2026-12-01', points: [
            'Réseau plus souple et plus sûr : pause automatique après des erreurs du portail.',
        ]
    },
    {
        version: '3.13', date: '2026-12-01', points: [
            '« Remplir depuis Animex » fonctionne de nouveau depuis la base des licences.',
        ]
    },
];

const NOUVEAUTES_VISIBLES = 3;
const CLE_NOUVEAUTES_VUES = 'nouveautesVues';

let _nouveautes = { afficher: null, vue: null, ouvert: false };

function nvComparer(a, b) {
    const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const d = (pa[i] || 0) - (pb[i] || 0);
        if (d) return d;
    }
    return 0;
}

function nvChargerReglages() {
    chrome.storage.sync.get({ nouveautesAccueil: true }, it => { _nouveautes.afficher = it.nouveautesAccueil !== false; });
    chrome.storage.local.get({ [CLE_NOUVEAUTES_VUES]: '' }, it => { _nouveautes.vue = it[CLE_NOUVEAUTES_VUES] || ''; });
}
nvChargerReglages();
chrome.storage.onChanged.addListener((ch, zone) => {
    if ((zone === 'sync' && ch.nouveautesAccueil) || (zone === 'local' && ch[CLE_NOUVEAUTES_VUES])) {
        document.getElementById('animex-nouveautes')?.remove();
        nvChargerReglages();
    }
});

function nvStyle() {
    if (document.getElementById('animex-nouveautes-style')) return;
    const st = document.createElement('style');
    st.id = 'animex-nouveautes-style';
    st.textContent = `
#animex-nouveautes { margin: 8px 20px 24px; padding: 16px 18px; background: #fff; border: 1px solid #dfe3e8; border-left: 4px solid #4f46e5; border-radius: 10px; box-shadow: 0 1px 3px rgba(16,24,40,.06); font-size: 14px; color: #3b3a3a; }
#animex-nouveautes .nv-tete { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
#animex-nouveautes .nv-titre { font-size: 16px; font-weight: 700; color: #1a1d23; margin: 0; flex: 1; }
#animex-nouveautes .nv-version { margin: 0 0 10px; }
#animex-nouveautes .nv-version:last-of-type { margin-bottom: 0; }
#animex-nouveautes .nv-entete { display: flex; align-items: baseline; gap: 8px; font-weight: 650; color: #1a1d23; }
#animex-nouveautes .nv-date { font-weight: 400; color: #6b7280; font-size: 12px; }
#animex-nouveautes .nv-pastille { font-size: 11px; font-weight: 700; color: #fff; background: #4f46e5; border-radius: 999px; padding: 1px 8px; }
#animex-nouveautes ul { margin: 4px 0 0; padding-left: 18px; }
#animex-nouveautes li { margin: 2px 0; }
#animex-nouveautes .nv-pied { display: flex; gap: 14px; margin-top: 12px; padding-top: 10px; border-top: 1px solid #eef0f3; }
#animex-nouveautes button { background: none; border: none; padding: 0; color: #4f46e5; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
#animex-nouveautes button:hover { text-decoration: underline; }`;
    document.head.appendChild(st);
}

function afficherNouveautes() {
    const existant = document.getElementById('animex-nouveautes');
    if (!/#\/start-page/.test(window.location.hash)) { existant?.remove(); return; }
    if (_nouveautes.afficher !== true || _nouveautes.vue === null) { if (_nouveautes.afficher === false) existant?.remove(); return; }
    const titre = document.getElementById('lblWelcomeMessage');
    const colonne = titre && titre.parentElement;
    if (!colonne) return;
    if (existant && existant.parentElement === colonne) return;
    existant?.remove();

    nvStyle();
    const derniere = NOUVEAUTES[0].version;
    // Première visite : seule la dernière version est signalée, pas tout l'historique
    const nouvelles = _nouveautes.vue
        ? NOUVEAUTES.filter(n => nvComparer(n.version, _nouveautes.vue) > 0)
        : NOUVEAUTES.slice(0, 1);
    const liste = _nouveautes.ouvert ? NOUVEAUTES : NOUVEAUTES.slice(0, Math.max(NOUVEAUTES_VISIBLES, nouvelles.length));

    const bloc = document.createElement('section');
    bloc.id = 'animex-nouveautes';
    bloc.setAttribute('aria-labelledby', 'animex-nouveautes-titre');

    const tete = document.createElement('div');
    tete.className = 'nv-tete';
    const h = document.createElement('h3');
    h.className = 'nv-titre';
    h.id = 'animex-nouveautes-titre';
    h.textContent = '🧰 Nouveautés d\'Animex Toolkit';
    tete.appendChild(h);
    if (nouvelles.length) {
        const p = document.createElement('span');
        p.className = 'nv-pastille';
        p.textContent = nouvelles.length === 1 ? '1 nouvelle version' : `${nouvelles.length} nouvelles versions`;
        tete.appendChild(p);
    }
    bloc.appendChild(tete);

    liste.forEach(n => {
        const v = document.createElement('div');
        v.className = 'nv-version';
        const e = document.createElement('div');
        e.className = 'nv-entete';
        e.append(`Version ${n.version}`);
        const d = document.createElement('span');
        d.className = 'nv-date';
        d.textContent = new Date(n.date + 'T12:00:00').toLocaleDateString('fr-CH', { day: 'numeric', month: 'long', year: 'numeric' });
        e.appendChild(d);
        if (nouvelles.includes(n)) {
            const p = document.createElement('span');
            p.className = 'nv-pastille';
            p.textContent = 'Nouveau';
            e.appendChild(p);
        }
        const ul = document.createElement('ul');
        n.points.forEach(t => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
        v.append(e, ul);
        bloc.appendChild(v);
    });

    const pied = document.createElement('div');
    pied.className = 'nv-pied';
    if (nouvelles.length) {
        const lu = document.createElement('button');
        lu.type = 'button';
        lu.textContent = 'Marquer comme lu';
        lu.addEventListener('click', () => chrome.storage.local.set({ [CLE_NOUVEAUTES_VUES]: derniere }));
        pied.appendChild(lu);
    }
    if (NOUVEAUTES.length > liste.length || _nouveautes.ouvert) {
        const plus = document.createElement('button');
        plus.type = 'button';
        plus.textContent = _nouveautes.ouvert ? 'Masquer les versions précédentes' : `Versions précédentes (${NOUVEAUTES.length - liste.length})`;
        plus.addEventListener('click', () => { _nouveautes.ouvert = !_nouveautes.ouvert; bloc.remove(); afficherNouveautes(); });
        pied.appendChild(plus);
    }
    if (pied.children.length) bloc.appendChild(pied);

    colonne.appendChild(bloc);
}
