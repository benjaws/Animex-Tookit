// Passerelle entre la page de la base (fichier HTML sur le disque réseau, file://)
// et l'extension. Injecté dans toutes les pages file:// mais ne fait rien
// ailleurs que dans la page de la base (balise <meta name="animex-licences-base">).
// Nécessite « Autoriser l'accès aux URL de fichier » dans les détails de l'extension.
(() => {
    if (!document.querySelector('meta[name="animex-licences-base"]')) return;

    const CLE_COLLECTE = 'licencesAnimex';
    const CLE_FUSION_LOCALE = 'licencesDerniereFusion';
    const CLE_ENVOIS = 'licencesEnvoisCommission';
    // Préférences d'affichage de la base, une entrée par utilisateur Animex
    // (nom mémorisé par content.js à la connexion). Restent sur ce poste,
    // jamais dans le fichier partagé.
    const CLE_PREFS = 'prefsBaseLicences';
    const CLE_UTILISATEUR = 'animexUtilisateur';
    const repondre = (id, reponse) => window.postMessage({ source: 'animex-pont', id, reponse }, '*');

    window.addEventListener('message', (e) => {
        const m = e.data;
        if (e.source !== window || !m || m.source !== 'animex-base') return;

        if (m.type === 'ping') return repondre(m.id, { ok: true, version: chrome.runtime.getManifest().version });

        if (m.type === 'lire-collecte') {
            chrome.storage.local.get({ [CLE_COLLECTE]: null, [CLE_FUSION_LOCALE]: null, [CLE_ENVOIS]: {} }, it => repondre(m.id, it));
            return;
        }
        if (m.type === 'lire-prefs') {
            chrome.storage.local.get({ [CLE_PREFS]: {}, [CLE_UTILISATEUR]: '' }, it => {
                const qui = it[CLE_UTILISATEUR] || '';
                repondre(m.id, { utilisateur: qui, prefs: it[CLE_PREFS][qui || '_'] || null });
            });
            return;
        }
        if (m.type === 'ecrire-prefs') {
            chrome.storage.local.get({ [CLE_PREFS]: {}, [CLE_UTILISATEUR]: '' }, it => {
                const tout = it[CLE_PREFS];
                tout[it[CLE_UTILISATEUR] || '_'] = m.prefs || null;
                chrome.storage.local.set({ [CLE_PREFS]: tout }, () => repondre(m.id, { ok: true }));
            });
            return;
        }
        if (m.type === 'ecrire-actions') {
            // « Date Action » de la base, pour l'onglet « Mes tâches » sur Animex
            chrome.storage.local.set({ actionsBase: { maj: new Date().toISOString(), lignes: Array.isArray(m.lignes) ? m.lignes.slice(0, 2000) : [] } }, () => repondre(m.id, { ok: true }));
            return;
        }
        if (m.type === 'lire-config') {
            chrome.storage.sync.get({ president: 'Daniele Roppolo', presidentSuppleant: 'Annick Clerc Bérod' }, it => repondre(m.id, it));
            return;
        }
        if (m.type === 'fusion-faite') {
            chrome.storage.local.set({ [CLE_FUSION_LOCALE]: String(m.maj || new Date().toISOString()) }, () => repondre(m.id, { ok: true }));
            return;
        }
        if (m.type === 'envois-appliques') {
            chrome.storage.local.get({ [CLE_ENVOIS]: {} }, it => {
                const envois = it[CLE_ENVOIS];
                (m.ids || []).forEach(id => { if (envois[id] && envois[id].envoyeLe === (m.dates || {})[id]) delete envois[id]; });
                chrome.storage.local.set({ [CLE_ENVOIS]: envois }, () => repondre(m.id, { ok: true }));
            });
            return;
        }
        if (m.type === 'chercher-licence') {
            chrome.runtime.sendMessage({ type: 'chercher-licence-animex', numero: String(m.numero || '') })
                .then(r => repondre(m.id, r || { erreur: 'pas de réponse' }))
                .catch(err => repondre(m.id, { erreur: String(err.message || err) }));
        }
    });

    chrome.storage.onChanged.addListener((ch, zone) => {
        if (zone === 'sync' && (ch.president || ch.presidentSuppleant)) window.postMessage({ source: 'animex-pont', type: 'config-maj' }, '*');
        // Autre utilisateur Animex connecté sur ce poste : ses préférences à lui.
        if (zone === 'local' && ch[CLE_UTILISATEUR]) window.postMessage({ source: 'animex-pont', type: 'prefs-maj' }, '*');
        if (zone === 'local' && (ch[CLE_COLLECTE] || (ch[CLE_ENVOIS] && Object.keys(ch[CLE_ENVOIS].newValue || {}).length))) window.postMessage({ source: 'animex-pont', type: 'collecte-maj' }, '*');
    });

    window.postMessage({ source: 'animex-pont', type: 'pret' }, '*');
})();
