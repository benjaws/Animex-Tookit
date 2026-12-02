// ============================================================
// ⚙ RÉGLAGES DE L'EXTENSION, DEPUIS ANIMEX
// ============================================================
// Bouton « ⚙ Toolkit » dans l'en-tête d'Animex (entre les langues et le nom de
// l'utilisateur). Il ouvre un panneau latéral qui affiche la page d'options de
// l'extension elle-même (options.html?panneau, déclarée dans
// web_accessible_resources pour les seuls portails Animex) : une seule page à
// tenir à jour, et Animex ne peut pas lire ce qu'elle contient.
// afficherBoutonReglages() est appelé par la boucle principale de content.js.

function rgStyle() {
    if (document.getElementById('atk-reglages-style')) return;
    const st = document.createElement('style');
    st.id = 'atk-reglages-style';
    st.textContent = `
#atk-reglages-zone { float: right; margin: 0 14px 0 4px; }
#atk-reglages-bouton { display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 10px; margin-top: 3px; border: 1px solid #d6dae1; border-radius: 999px; background: #fff; color: #1a1d23; font: 600 12.5px "Segoe UI", system-ui, sans-serif; cursor: pointer; }
#atk-reglages-bouton:hover { border-color: #4f46e5; color: #4f46e5; }
#atk-reglages-voile { position: fixed; inset: 0; z-index: 2147483000; background: rgba(15, 17, 21, .35); }
#atk-reglages-panneau { position: fixed; top: 0; right: 0; bottom: 0; z-index: 2147483001; width: min(560px, 100vw); display: flex; flex-direction: column; background: #f5f6f8; box-shadow: -12px 0 40px rgba(16, 24, 40, .2); animation: atk-glisse .18s ease-out; }
@keyframes atk-glisse { from { transform: translateX(40px); opacity: 0; } }
#atk-reglages-panneau .atk-rg-tete { display: flex; align-items: center; gap: 10px; padding: 12px 16px; background: #fff; border-bottom: 1px solid #e7e9ee; font: 700 15px "Segoe UI", system-ui, sans-serif; color: #1a1d23; }
#atk-reglages-panneau .atk-rg-tete span { flex: 1; }
#atk-reglages-panneau .atk-rg-tete button { width: 32px; height: 32px; border: none; border-radius: 8px; background: transparent; font-size: 18px; color: #6b7280; cursor: pointer; }
#atk-reglages-panneau .atk-rg-tete button:hover { background: #f5f6f8; color: #1a1d23; }
#atk-reglages-panneau iframe { flex: 1; width: 100%; border: none; }`;
    document.head.appendChild(st);
}

function fermerReglages() {
    document.getElementById('atk-reglages-panneau')?.remove();
    document.getElementById('atk-reglages-voile')?.remove();
    document.getElementById('atk-reglages-bouton')?.focus();
}

function ouvrirReglages() {
    if (document.getElementById('atk-reglages-panneau')) return;
    const voile = document.createElement('div');
    voile.id = 'atk-reglages-voile';
    voile.addEventListener('click', fermerReglages);
    const panneau = document.createElement('aside');
    panneau.id = 'atk-reglages-panneau';
    panneau.setAttribute('role', 'dialog');
    panneau.setAttribute('aria-label', 'Réglages d\'Animex Toolkit');
    const tete = document.createElement('div');
    tete.className = 'atk-rg-tete';
    const titre = document.createElement('span');
    titre.textContent = '⚙ Réglages d\'Animex Toolkit';
    const fermer = document.createElement('button');
    fermer.type = 'button';
    fermer.title = 'Fermer (Échap)';
    fermer.setAttribute('aria-label', 'Fermer');
    fermer.textContent = '✕';
    fermer.addEventListener('click', fermerReglages);
    tete.append(titre, fermer);
    const cadre = document.createElement('iframe');
    cadre.src = chrome.runtime.getURL('options.html?panneau=1');
    cadre.title = 'Réglages d\'Animex Toolkit';
    panneau.append(tete, cadre);
    document.body.append(voile, panneau);
    cadre.addEventListener('load', () => cadre.focus());
}

// Échap : dans la page d'Animex, ou transmis par la page d'options (iframe)
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('atk-reglages-panneau')) fermerReglages(); });
window.addEventListener('message', e => {
    const cadre = document.querySelector('#atk-reglages-panneau iframe');
    if (cadre && e.source === cadre.contentWindow && e.data && e.data.source === 'animex-toolkit-reglages' && e.data.type === 'fermer') fermerReglages();
});

function afficherBoutonReglages() {
    if (document.getElementById('atk-reglages-zone')) return;
    const langues = document.querySelector('header .nav-services .nav-lang');
    if (!langues) return;
    rgStyle();
    const zone = document.createElement('div');
    zone.id = 'atk-reglages-zone';
    const bouton = document.createElement('button');
    bouton.id = 'atk-reglages-bouton';
    bouton.type = 'button';
    bouton.title = 'Réglages de l\'extension Animex Toolkit';
    bouton.textContent = '⚙ Toolkit';
    bouton.addEventListener('click', ouvrirReglages);
    zone.appendChild(bouton);
    langues.after(zone);
}
