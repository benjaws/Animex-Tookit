// Valeurs par défaut
const DEFAULT_TEMPLATE = `Bonjour,

Voici une demande pour la commission : 

Commissaire 1 : 
Commissaire 2 : 

Sincères salutations,

{FULLNAME}`;

// Sauvegarder
function saveOptions() {
  const templateValue = document.getElementById('template').value;
  const hideTargetDate = document.getElementById('hideTargetDate').checked;
  const hideType = document.getElementById('hideType').checked;
  const enableAutoCopy = document.getElementById('enableAutoCopy') ? document.getElementById('enableAutoCopy').checked : true;
  
  chrome.storage.sync.set({
    commissionTemplate: templateValue,
    hideTargetDate: hideTargetDate,
    hideType: hideType
    ,enableAutoCopy: enableAutoCopy
    ,interfaceModerne: document.getElementById('interfaceModerne').checked
    ,defilementAllege: document.getElementById('defilementAllege').checked
    ,nouveautesAccueil: document.getElementById('nouveautesAccueil').checked
    ,tachesDG: document.getElementById('tachesDG').checked
    ,tachesRecuPar: document.getElementById('tachesRecuPar').checked
    ,commissairesListe: document.getElementById('commissairesListe').value
    ,president: document.getElementById('president').value.trim()
    ,presidentSuppleant: document.getElementById('presidentSuppleant').value.trim()
    ,ntfyTopic: document.getElementById('ntfyTopic').value.trim()
    ,ntfyServeur: document.getElementById('ntfyServeur').value.trim()
  }, () => {
    const status = document.getElementById('status');
    status.classList.add('visible');
    clearTimeout(saveOptions._minuteur);
    saveOptions._minuteur = setTimeout(() => status.classList.remove('visible'), 1500);
  });
}

// Charger
function restoreOptions() {
  chrome.storage.sync.get({
    commissionTemplate: DEFAULT_TEMPLATE,
    hideTargetDate: true, // Par défaut : Masqué
    hideType: true        // Par défaut : Masqué
    ,enableAutoCopy: true
    ,tachesDG: false
    ,tachesRecuPar: false
    ,interfaceModerne: false
    ,defilementAllege: false
    ,nouveautesAccueil: true
    ,ntfyTopic: ''
    ,ntfyServeur: ''
    ,commissairesListe: ''
    ,president: 'Daniele Roppolo'
    ,presidentSuppleant: 'Annick Clerc Bérod'
  }, (items) => {
    document.getElementById('president').value = items.president;
    document.getElementById('presidentSuppleant').value = items.presidentSuppleant;
    document.getElementById('commissairesListe').value = items.commissairesListe;
    document.getElementById('ntfyTopic').value = items.ntfyTopic;
    document.getElementById('ntfyServeur').value = items.ntfyServeur;
    document.getElementById('template').value = items.commissionTemplate;
    document.getElementById('hideTargetDate').checked = items.hideTargetDate;
    document.getElementById('hideType').checked = items.hideType;
    document.getElementById('tachesDG').checked = items.tachesDG === true;
    document.getElementById('interfaceModerne').checked = items.interfaceModerne === true;
    document.getElementById('defilementAllege').checked = items.defilementAllege === true;
    document.getElementById('nouveautesAccueil').checked = items.nouveautesAccueil !== false;
    document.getElementById('tachesRecuPar').checked = items.tachesRecuPar === true;
    if (document.getElementById('enableAutoCopy')) document.getElementById('enableAutoCopy').checked = items.enableAutoCopy;
  });
}

document.addEventListener('DOMContentLoaded', restoreOptions);

// Enregistrement automatique : tout de suite pour les interrupteurs, après une
// courte pause de frappe pour les champs texte. (Le chemin de la base a ses
// propres boutons, voir options-base.js.)
let _minuteurSaisie = null;
document.addEventListener('change', (e) => {
  if (!e.target.id || e.target.id === 'cheminBase') return;
  clearTimeout(_minuteurSaisie);
  saveOptions();
});
document.addEventListener('input', (e) => {
  if (!e.target.id || e.target.id === 'cheminBase' || e.target.type === 'checkbox') return;
  clearTimeout(_minuteurSaisie);
  _minuteurSaisie = setTimeout(saveOptions, 700);
});

// Affichée dans Animex (panneau latéral) : présentation compacte, Échap ferme.
const enPanneau = new URLSearchParams(location.search).has('panneau');
if (enPanneau) {
  document.body.classList.add('panneau');
  const etat = document.querySelector('.etat-panneau');
  if (etat) etat.appendChild(document.getElementById('status'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') parent.postMessage({ source: 'animex-toolkit-reglages', type: 'fermer' }, '*');
  });
}
document.getElementById('version').textContent = 'Version ' + chrome.runtime.getManifest().version + '.';

// ntfy : canal aléatoire, test, et rappels en attente
document.getElementById('ntfyGenerer').addEventListener('click', () => {
  const octets = crypto.getRandomValues(new Uint8Array(12));
  document.getElementById('ntfyTopic').value = 'animex-' + Array.from(octets, o => o.toString(16).padStart(2, '0')).join('');
  document.getElementById('ntfyStatut').textContent = 'Canal créé et enregistré : abonnez-vous-y dans l’app ntfy.';
  saveOptions();
});

document.getElementById('ntfyTest').addEventListener('click', () => {
  const statut = document.getElementById('ntfyStatut');
  statut.textContent = ' Envoi…';
  chrome.runtime.sendMessage({
    type: 'tester-ntfy',
    topic: document.getElementById('ntfyTopic').value.trim(),
    serveur: document.getElementById('ntfyServeur').value.trim(),
  }, (r) => {
    statut.textContent = r && r.ok ? ' Envoyé, regarde ton téléphone.' : ' Échec : ' + ((r && r.error) || 'pas de réponse');
  });
});

// Rappels gardés dans chrome.storage.local : liste et suppression.
function afficherRappels() {
  chrome.storage.local.get({ rappelsCommission: {} }, ({ rappelsCommission }) => {
    const zone = document.getElementById('ntfyEnAttente');
    zone.textContent = '';
    const liste = Object.entries(rappelsCommission).sort((a, b) => a[1].echeance - b[1].echeance);
    if (!liste.length) { zone.innerHTML = '<p class="note">Aucun rappel enregistré.</p>'; return; }

    const table = document.createElement('table');
    table.innerHTML = '<tr><th>Dossier</th><th>Mail envoyé</th><th>Rappel</th><th>État</th><th></th></tr>';
    for (const [cle, r] of liste) {
      const tr = document.createElement('tr');
      const cellules = [r.ref, new Date(r.envoyeLe).toLocaleDateString('fr-CH'), new Date(r.echeance).toLocaleDateString('fr-CH'),
        r.envoye ? 'confié à ntfy' : 'en attente'];
      for (const texte of cellules) {
        const td = document.createElement('td');
        td.textContent = texte;
        tr.appendChild(td);
      }
      const td = document.createElement('td');
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.textContent = 'Supprimer';
      bouton.className = 'danger';
      bouton.addEventListener('click', () => {
        // Déjà confié à ntfy : il partira quand même, ntfy.sh ne permet pas de
        // l'annuler. On le dit plutôt que de laisser croire le contraire.
        if (r.envoye && !confirm('Ce rappel est déjà programmé chez ntfy : il arrivera quand même. Le retirer de la liste ?')) return;
        delete rappelsCommission[cle];
        chrome.storage.local.set({ rappelsCommission }, afficherRappels);
      });
      td.appendChild(bouton);
      tr.appendChild(td);
      table.appendChild(tr);
    }
    zone.appendChild(table);
  });
}
afficherRappels();
