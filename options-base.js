// Options : désigner le fichier partagé de la base des licences.
(async () => {
  const etat = document.getElementById('baseFichierEtat');
  async function afficherEtat() {
    if (!BaseFichier.disponible) { etat.textContent = 'Navigateur trop ancien : ouverture de fichier impossible.'; return; }
    const h = await BaseFichier.lireHandle();
    etat.textContent = h ? `📁 Fichier actuel : ${h.name}` : 'Aucun fichier choisi sur ce poste.';
  }
  async function essayer(action) {
    try { const h = await action(); await BaseFichier.autorise(h, true); await afficherEtat(); }
    catch (e) { if (e.name !== 'AbortError') etat.textContent = '⚠️ ' + (e.message || e); }
  }
  document.getElementById('baseChoisir').addEventListener('click', () => essayer(BaseFichier.choisirExistant));
  document.getElementById('baseCreer').addEventListener('click', () => essayer(BaseFichier.creerNouveau));
  document.getElementById('baseOuvrir').addEventListener('click', () => chrome.tabs.create({ url: chrome.runtime.getURL('licences.html') }));
  afficherEtat();
})();
