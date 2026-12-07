# Articule : document de conception

Lié depuis [[Articule]] et [[Accueil]]. Version du 05/12/2026, **validée par Moha le 05/12/2026**.

## Pourquoi
Moha fait de la mobilité le matin d'abord pour **se sentir bien dans son corps et avoir plus de contrôle**, pas pour la boxe. Avoir tout dans App boxe, c'était trop pour une seule app. Articule est donc une **app à part**, sur son téléphone, qui reprend la routine de mobilité construite à partir de la formation (rotations contrôlées, voir [[Formation-mobilite-CARs]] et [[Programme-mobilite]]).

## Objectifs
- Ouvrir l'app le matin et commencer en un geste : la routine conseillée est déjà prête.
- **Un exercice par écran** : l'exercice remplit l'écran, on n'a jamais à le chercher.
- **Bonhomme 3D animé** qui fait le mouvement, qu'on peut **tourner à 360°** du doigt pour voir tous les angles.
- **Minuteur** dès qu'un exercice a une durée ; compteur de tours (tour, sens, côté) pour les rotations.
- Garder ce qui existe déjà : 3 versions (express 6 min, quotidienne 14 min, approfondie 24 min), 3 niveaux avec critères pour monter, bilan de 9 tests toutes les 4 semaines, zones prioritaires, suivi.

## Ce qu'Articule ne fait pas
- Rien sur la boxe (séances, sparring, poids, charge).
- Pas de compte, pas de cloud : les données restent sur le téléphone (sauvegarde par fichier).
- Pas de réseau social, pas de classement.

## Ce qui serait un échec même si tout marche
- Une app qui culpabilise (rouge, alertes) au lieu d'être calme.
- Devoir chercher l'exercice, ou ne pas comprendre le mouvement avec le bonhomme.
- Un bonhomme qui saccade ou vide la batterie.

## Approches envisagées
1. **App séparée, nouveau dépôt** (choisie par Moha, « option 1 ») : propre, son adresse, son icône, son design. On déplace le contenu mobilité d'App boxe.
2. Rester un onglet dans App boxe avec un nouveau design : rejetée, c'est justement « trop dans une app ».
3. Deux apps qui partagent une même base de code : rejetée, plus compliqué pour rien.

## Ce que Moha a décidé
- Nom : **Articule**. Logo : **le A** (deux membres blancs reliés par une articulation corail, fond dégradé indigo).
- Style « un exercice par écran » (comme des Reels), couleurs **Crépuscule** : dégradé #353A80 → #1C1F4A, corail #FF8C69, bonhomme blanc lilas #F2EFF9, police Figtree.
- Bonhomme 3D qu'on tourne à 360°, minuteur pour les exercices à durée.
- 4 écrans validés : accueil, fin de séance, suivi, bilan (`Maquettes/Articule/ecrans/ecrans-4.png`) + la séance (`Maquettes/Articule/prototype.html`).

## Écrans
Barre du bas : **Aujourd'hui · Suivi · Bilan · Réglages**.
1. **Aujourd'hui** : bonhomme en grand, routine conseillée (titre, durée, nombre de mouvements), choix Express / Quotidienne / Approfondie, raison du conseil, bouton « Commencer », semaine (7 jours), niveau et critères.
2. **Séance** (plein écran, sans barre du bas) : barres de progression en haut, « 3 / 16 », bonhomme 3D qui fait le mouvement, nom de l'exercice, dose, compteur (tour 2/3 · sens 1 · côté gauche) ou minuteur (30 s qui défilent), boutons à droite : Fait, Fiche, Tourner (remet la vue de face puis de profil), Minuteur. En bas : « Ensuite : … ». Glisser vers le haut = exercice suivant, vers le bas = précédent. Quitter = croix (on garde ce qui est fait).
3. **Fiche** (feuille qui monte du bas) : but, comment faire, erreurs à éviter, version facile, zone.
4. **Fin de séance** : « Routine faite », matins d'affilée et record, raideur 1-5, contrôle 1-5, exercices difficiles, douleur Non/Oui (si oui : où et note sur 10), note libre, « Enregistrer ».
5. **Suivi** : matins d'affilée, grille des 28 jours, critères du niveau (✓ / ○ avec les chiffres), dernières routines.
6. **Bilan** : même style que la séance, un test par écran (9 tests), bonhomme dans la position du test, comment faire, saisie gauche/droite (ou valeur unique), chrono pour l'équilibre, objectif et écart, puis résumé : zones prioritaires.
7. **Réglages** : son du minuteur, jour de la version approfondie, exporter / importer la sauvegarde (fichier JSON), changer de niveau à la main, à propos.

## Bonhomme 3D
- Le même bonhomme que la maquette (formes simples, articulations visibles, ombre au sol, trace corail de la main ou du pied qui bouge).
- **Chaque exercice = une animation décrite par des données** : pour chaque articulation, des positions clés et une durée de cycle. 16 exercices + 9 positions de test.
- Le bonhomme a les articulations qu'il faut pour toute la routine : cou, omoplates, épaules, coudes, poignets, colonne (en plusieurs morceaux), hanches, genoux, chevilles, orteils. Pour les petits mouvements (cou, poignet, orteils), la caméra s'approche toute seule de la zone.
- Le doigt fait tourner la caméra autour (360°), sans zoom extrême ; un bouton remet la vue d'origine.
- Une seule scène 3D pour toute l'app : on change juste l'animation quand on change d'exercice (économie de batterie). Elle s'arrête quand l'app est en arrière-plan.
- Si le téléphone demande moins d'animations : le bonhomme reste dans la position clé, la trace montre le chemin.

## Données
- Une base sur le téléphone, propre à Articule : profil (niveau, depuis quand, début), routines faites, bilans.
- **Reprise de l'historique** : sur iPhone, chaque app de l'écran d'accueil a ses propres données, Articule ne peut donc pas lire celles d'App boxe directement. Au premier lancement, Articule propose : « Reprendre ton historique » → dans App boxe, Réglages → Exporter, puis dans Articule, Importer ce fichier. Articule n'en garde que la mobilité (routines MOB et bilans). L'import peut être refait sans créer de doublons (même identifiant = même routine).
- Format des données : on garde la même forme qu'App boxe (une routine = `SessionLog` avec son champ `mob`, un bilan = `MobilityTest`), pour que l'import soit simple et que le topo hebdo marche sans changement. Chaque semaine, Moha enverra deux fichiers : App boxe et Articule.

## Quand une routine compte (choix de Claude)
- Un exercice est fait quand on touche « Fait » ou que son minuteur va au bout. Glisser pour passer ne le coche pas.
- En quittant avant la fin, la routine est enregistrée telle quelle (ex. 7 sur 12). Elle compte pour la série et la grille dès la moitié des exercices faits.
- Le minuteur démarre tout seul après 3 secondes, change de côté tout seul, sonne à la fin. Il ne passe pas à l'exercice suivant : c'est Moha qui glisse. Sur iPhone, pas de vibration (le site n'y a pas accès) : le son seul.

## Version conseillée le matin (choix de Claude)
Articule ne pose pas de question le matin. Par défaut : **Quotidienne**. **Approfondie** le jour choisi dans Réglages (au départ : dimanche). **Express** proposée si la dernière routine notait une douleur ou une forte raideur (la règle « lever le pied » déjà existante). Les deux autres versions restent à un geste.

## Côté technique (choix de Claude)
- Même base qu'App boxe : Preact, Vite, TypeScript, IndexedDB (idb), application installable hors ligne (PWA), tests vitest. 3D : three.js.
- Nouveau dossier `C:\Users\mohaa\articule-code`, nouveau dépôt GitHub `articule`, en ligne sur `https://maich321-prog.github.io/articule/` (mise en ligne seulement quand Moha le dit).
- Le contenu (textes des exercices, routines, tests, règles des niveaux) est repris d'App boxe avec ses tests.
- Icônes de l'app tirées du logo.

## Dans App boxe ensuite
- Retirer l'onglet Mobilité et la ligne mobilité de l'accueil, remplacer par un petit lien « Mobilité du matin → Articule ».
- Garder le filtre qui ignore les anciennes routines de mobilité dans la charge et la série de boxe.
- Ordre : Articule en ligne → Moha reprend son historique (export / import) → le même jour, on retire la mobilité d'App boxe. Plus rien ne se note en double.

## Laissé au constructeur
Les détails d'animation de chaque mouvement (à vérifier en regardant le rendu), les textes exacts des messages vides, l'ordre précis des fichiers.
