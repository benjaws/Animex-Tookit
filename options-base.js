// Options : chemin de la page de la base des licences (sur le disque réseau).
(() => {
  const champ = document.getElementById('cheminBase');
  const etat = document.getElementById('baseEtat');
  const montrer = (t) => { etat.textContent = t; };

  chrome.storage.sync.get({ cheminBase: '' }, it => { champ.value = it.cheminBase; });
  chrome.extension.isAllowedFileSchemeAccess(ok => {
    if (!ok) montrer("⚠️ Accès aux URL de fichier pas encore autorisé : la base ne pourra pas joindre Animex.");
  });

  document.getElementById('baseEnregistrer').addEventListener('click', () => {
    const v = champ.value.trim().replace(/^"|"$/g, '');
    champ.value = v;
    chrome.storage.sync.set({ cheminBase: v }, () => montrer(v ? '✅ Chemin enregistré.' : 'Chemin effacé.'));
  });
  document.getElementById('baseOuvrir').addEventListener('click', () => {
    chrome.storage.sync.set({ cheminBase: champ.value.trim() }, () => chrome.runtime.sendMessage({ type: 'ouvrir-base-licences' }));
  });
})();
