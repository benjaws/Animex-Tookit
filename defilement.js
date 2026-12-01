// Défilement allégé (option, désactivée par défaut).
//
// Animex pose un écouteur « scroll » sur la fenêtre (menu latéral qui suit la
// section, en-tête collant). Dans une application Angular, chaque appel relance
// le recalcul de l'affichage : sur une longue demande, la page se fige 50-60 ms
// plusieurs fois par seconde pendant le défilement.
//
// Ce script, exécuté dans la page elle-même (world: MAIN) avant Angular, limite
// les écouteurs « scroll » de la fenêtre à un appel toutes les INTERVALLE ms,
// avec un dernier appel à l'arrêt : le menu et l'en-tête finissent toujours à
// jour, avec au plus 150 ms de retard. Rien d'autre n'est touché.
//
// Le stockage de l'extension n'est pas accessible ici : l'option est lue dans le
// localStorage du site, tenu à jour par theme.js. Elle prend effet au chargement
// suivant de la page.
(() => {
    let actif = false;
    try { actif = localStorage.getItem('animexDefilementAllege') === '1'; } catch { /* stockage bloqué */ }
    if (!actif) return;

    const INTERVALLE = 150;
    const proto = EventTarget.prototype;
    const enveloppes = new WeakMap();   // écouteur d'origine → écouteur limité

    function limiter(ecouteur) {
        let dernier = -Infinity, minuteur = null, dernierEvenement = null;
        const appeler = (cible, e) => {
            dernier = performance.now();
            if (typeof ecouteur === 'function') ecouteur.call(cible, e);
            else ecouteur.handleEvent(e);
        };
        return function (e) {
            const maintenant = performance.now();
            dernierEvenement = e;
            if (maintenant - dernier >= INTERVALLE) {
                clearTimeout(minuteur); minuteur = null;
                appeler(this, e);
            } else if (!minuteur) {
                const cible = this;
                // Dernier appel à l'arrêt du défilement
                minuteur = setTimeout(() => { minuteur = null; appeler(cible, dernierEvenement); }, INTERVALLE - (maintenant - dernier));
            }
        };
    }
    const estLimitable = (type, ecouteur) => type === 'scroll' && ecouteur
        && (typeof ecouteur === 'function' || typeof ecouteur.handleEvent === 'function');

    // Propriétés propres à window : les appels passent ensuite par la méthode
    // du prototype, telle qu'Angular (zone.js) l'aura éventuellement enrichie.
    window.addEventListener = function (type, ecouteur, options) {
        if (this === window && estLimitable(type, ecouteur)) {
            let env = enveloppes.get(ecouteur);
            if (!env) { env = limiter(ecouteur); enveloppes.set(ecouteur, env); }
            return proto.addEventListener.call(this, type, env, options);
        }
        return proto.addEventListener.call(this, type, ecouteur, options);
    };
    window.removeEventListener = function (type, ecouteur, options) {
        const env = type === 'scroll' && ecouteur ? enveloppes.get(ecouteur) : null;
        return proto.removeEventListener.call(this, type, env || ecouteur, options);
    };
    console.info('Animex Toolkit : défilement allégé actif (écouteurs « scroll » limités à 1 appel / ' + INTERVALLE + ' ms).');
})();
