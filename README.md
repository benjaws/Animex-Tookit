🐭 Animex Toolkit
Animex Toolkit est une extension Chrome conçue pour améliorer l'expérience utilisateur, la sécurité et la productivité sur le portail fédéral Animex-ch (blv.admin.ch).

Elle ajoute des alertes visuelles critiques, automatise la rédaction d'avis de commission et nettoie l'interface pour une meilleure lisibilité.

🔒 Sécurisé & Privé : Cette extension fonctionne localement. Aucune donnée n'est envoyée vers des serveurs externes. Elle est compatible avec le système d'authentification AGOV/SAML.

✨ Fonctionnalités Principales
1. ⚠️ Alertes de Sécurité (Sécurité Expérimentale)
Pour éviter les erreurs lors de la consultation des demandes (Form A) :

Détection OGM : Affiche un badge rouge ⚠️ Genetically modified bien visible à côté des mentions "Mice gm" (titres ou texte).

Détection Sexe : Affiche un badge rouge ⚠️ Not Mixed si le sexe des animaux est uniquement "Male" ou "Female", attirant l'attention sur les protocoles non mixtes.

2. 📝 Historique & Charges (Accès Rapide)
Plus besoin de fouiller dans les menus :

Bouton REMARKS : Un bouton orange apparaît en haut de la page. Il indique le nombre de remarques et permet, en un clic, d'afficher tout l'historique des échanges dans un popup lisible.

Bouton CHARGES : Analyse automatique des autorisations liées. Si des "Special Provisions" ou "Requirements" existent, un bouton rouge apparaît pour les consulter immédiatement.

N° Cantonal : Affiche le numéro de licence cantonale (Badge Vert) directement dans le titre du rapport AC, avec un lien cliquable vers le Form A.

3. 📧 Outils pour la Commission
Dans le popup de la Commission (Canton Remarks) :

Auto-Remplissage (Template) : Insère automatiquement un modèle de texte (configurable) avec votre signature dès l'ouverture du popup.

Bouton "SEND EMAIL" : Un nouveau bouton permet d'ouvrir votre logiciel de messagerie (Outlook, etc.) avec :

Les destinataires pré-remplis (récupérés depuis la liste des membres de la commission).

Le sujet correct.

Le corps du message contenant votre avis actuel.

4. 🧹 Nettoyage d'Interface
Listes de tâches épurées : Masque automatiquement les colonnes souvent inutiles ("Target Date", "Type") pour gagner de la place (Configurable).

Pagination étendue : Ajoute une option pour afficher 100 résultats par page dans les listes.


5. 📥 Base des licences partagée (remplace le fichier Excel de suivi)
La base vit sur le disque réseau, hors de l'extension : copier le dossier `base-licences/` (licences.html + licences-page.js + licences.css + base-fichier.js) dans le dossier partagé, à côté du fichier .json de la base.

Mise en place, une fois par poste :
1. Ouvrir licences.html depuis le disque réseau, « Créer une nouvelle base… » (la 1re fois) ou « Choisir le fichier existant… » → le .json partagé.
2. Options de l'extension → Base des licences → coller le chemin de licences.html (\\serveur\partage\…\licences.html ou Z:\…\licences.html). Le bouton 📂 Base sur Animex l'ouvre.
3. chrome://extensions → Animex Toolkit → Détails → activer « Autoriser l'accès aux URL de fichier » : c'est ce qui permet à la page de joindre Animex (pont-base.js). Sans ça, la base reste utilisable, sans liaison Animex.

Fonctions :
- Sur Animex, page « Applications for animal experiments » : 📥 Collecter les licences, puis 📂 Base pour les écrire dans le fichier. 1 appel toutes les 1 à 2,5 s (aléatoire), 100 appels max par clic, pause de 5 min après 3 erreurs d’affilée ; seules les demandes modifiées sont relues.
- Colonnes Animex : numéros, type, intercantonale, titre, institut, animaleries, directeur, DG, espèces, nombres d'animaux, statut, décision, validité, charges DAVI (si vide).
- Historique des statuts (Versions) → Soumis le, Reçu le, collaboratrice (si vide), révision, Q1-Q3/R1-R2 (avant la CEA), CEA le, CEA Q/R (après ; plusieurs renvois dans un même round → le dernier), 1er/2ème comm. (onglet Commission, rôle CM, hors président), Président (réglé dans les options : le président s'il est membre, sinon son remplaçant), Préavis le, Date décision (Approved on hold).
- Filtres sous chaque en-tête comme dans Excel (texte, menus, « >01.01.2026 », « >10 »).
- Tri par défaut : Reçu le, les plus récentes d'abord. ⚙ Colonnes (ou glisser un en-tête) : ordre des colonnes et colonnes du mode réduit, propres à chaque utilisateur Animex et gardées sur le poste (stockage de l'extension), jamais dans le fichier partagé.
- Nouvelle ligne : taper le n° cantonal ou national puis Tab → la page demande la licence à un onglet Animex connecté.
- Plusieurs personnes en même temps : chaque champ est horodaté, fusion champ par champ à l'enregistrement, relecture du fichier toutes les 15 s.
- 📋 Importer Excel (copier-coller avec les en-têtes), ⬇ CSV, 💾 Copie JSON.

🎨 Interface modernisée (option, désactivée par défaut) : theme-moderne.css, appliqué seulement quand la case « Interface modernisée » est cochée (classe html.animex-moderne posée par theme.js). Habillage uniquement : police, cartes, tableaux, boutons, menu, en-tête des demandes.

🏎️ Défilement allégé (option, désactivée par défaut) : defilement.js, exécuté dans la page avant Angular, limite l'écouteur « scroll » d'Animex à un appel toutes les 150 ms (dernier appel à l'arrêt). Animex recalculait l'affichage à chaque mouvement, d'où des blocages de 50-60 ms pendant le défilement des longues demandes.

⚙️ Configuration (Page d'Options)
L'extension est entièrement personnalisable : bouton « ⚙ Toolkit » dans l'en-tête d'Animex (à côté des langues), ou clic droit sur l'icône de l'extension > Options. Les réglages s'enregistrent automatiquement. On peut notamment :

Modifier le modèle d'email : Changez le texte par défaut inséré dans les avis de commission.

Astuce : Utilisez la balise {FULLNAME} pour insérer automatiquement votre nom complet (tel que connecté sur Animex).

Gestion des colonnes : Cochez ou décochez les colonnes que vous souhaitez masquer dans les tableaux (Target Date, Type).

🚀 Installation
Via le Chrome Web Store (Recommandé)
Accédez à la page de l'extension [Lien vers ton extension sur le store].

Cliquez sur "Ajouter à Chrome".

L'extension se mettra à jour automatiquement.

Installation Manuelle (Mode Développeur)
Téléchargez ce dépôt (Code > Download ZIP) et décompressez-le.

Ouvrez Chrome et allez sur chrome://extensions.

Activez le Mode développeur (en haut à droite).

Cliquez sur Charger l'extension non empaquetée.

Sélectionnez le dossier décompressé.

🛠️ Technique & Sécurité
Compatibilité AGOV/SAML : L'extension utilise un système de "Lazy Loading" et de détection de hash (#/) pour ne jamais interférer avec le processus de login fédéral. Elle reste inactive tant que l'application Angular n'est pas totalement chargée.

Permissions :

storage : Pour sauvegarder vos préférences (Template, colonnes cachées) localement sur votre ordinateur.

host_permissions : Uniquement restreint au domaine animex-ch.blv.admin.ch.



Note : Ceci est un outil tiers développé pour faciliter l'usage de la plateforme et n'est pas officiellement affilié à l'OSAV (BLV).

📦 Télécharger et publier
- Chaque push sur `main` construit le paquet (workflow « Paquet Chrome »). Quand la version de `manifest.json` change, une Release `vX.Y` est créée avec deux fichiers :
  - `animex-toolkit-X.Y.zip` : l'extension, à envoyer tel quel au Chrome Web Store (manifest à la racine) ;
  - `base-licences-X.Y.zip` : la page de la base, à décompresser sur le disque réseau.
- Pour publier une mise à jour : augmenter `"version"` dans `manifest.json`, pousser sur `main`, puis téléverser le zip de la Release dans le tableau de bord développeur du Chrome Web Store (Package → Upload new package).
- En local : `python3 outils/empaqueter.py` (résultat dans `dist/`).
- À chaque nouvelle version, ajouter une entrée en tête de `NOUVEAUTES` dans `nouveautes.js` : elle s'affiche sur la page d'accueil d'Animex, avec la pastille « Nouveau » jusqu'à « Marquer comme lu ».
