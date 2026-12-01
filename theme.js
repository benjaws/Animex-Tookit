// Interface modernisée (option, désactivée par défaut).
// Lancé au tout début du chargement : la classe est posée avant l'affichage
// pour éviter un éclair de l'ancienne interface. theme-moderne.css est toujours
// chargé, mais toutes ses règles dépendent de html.animex-moderne.
(() => {
    const appliquer = (oui) => document.documentElement.classList.toggle('animex-moderne', oui === true);
    try {
        // Dernier état connu, lu sans attendre (le stockage de l'extension est asynchrone)
        appliquer(localStorage.getItem('animexInterfaceModerne') === '1');
    } catch { /* stockage du site bloqué */ }
    chrome.storage.sync.get({ interfaceModerne: false }, ({ interfaceModerne }) => {
        appliquer(interfaceModerne);
        try { localStorage.setItem('animexInterfaceModerne', interfaceModerne ? '1' : '0'); } catch { /* idem */ }
    });
    // Défilement allégé : defilement.js tourne dans la page et ne voit pas le
    // stockage de l'extension ; il lit ce relais au chargement suivant.
    const relayerDefilement = (oui) => { try { localStorage.setItem('animexDefilementAllege', oui ? '1' : '0'); } catch { /* idem */ } };
    chrome.storage.sync.get({ defilementAllege: false }, ({ defilementAllege }) => relayerDefilement(defilementAllege === true));
    chrome.storage.onChanged.addListener((ch, zone) => {
        if (zone === 'sync' && ch.defilementAllege) relayerDefilement(ch.defilementAllege.newValue === true);
    });
    chrome.storage.onChanged.addListener((ch, zone) => {
        if (zone !== 'sync' || !ch.interfaceModerne) return;
        appliquer(ch.interfaceModerne.newValue);
        try { localStorage.setItem('animexInterfaceModerne', ch.interfaceModerne.newValue ? '1' : '0'); } catch { /* idem */ }
    });
})();
