# Nuqta — conception du MVP local-first

Date : 23 septembre 2026  
Statut : validé par le demandeur

## 1. Objectif

Nuqta est une PWA mobile-first destinée aux adultes francophones qui débutent totalement en arabe. Elle enseigne d'abord la lecture et l'écriture : reconnaître les lettres, les tracer, déchiffrer les formes contextuelles et les voyelles, puis lire des mots et des textes vocalisés.

La première livraison est entièrement locale, utilisable sans compte et hors ligne. Elle doit être fonctionnelle à 360 px, agréable pour des sessions de 5 à 10 minutes et dépourvue de mécaniques culpabilisantes.

## 2. Décisions validées

- Stack : Next.js App Router, TypeScript et Tailwind CSS.
- Persistance : IndexedDB avec repli contrôlé vers le stockage navigateur.
- Contenu : intégralité de `curriculum_arabe.json`.
- Déblocage : score minimal de 80 %.
- Répétition espacée : modèle local inspiré de FSRS, rétention cible 0,90.
- Translittération : convention du PDF, conservée telle quelle.
- Niveau 13 : textes religieux inclus à partir du contenu fourni.
- Audio : adaptateur prêt pour les fichiers pré-enregistrés ; synthèse vocale arabe comme solution temporaire explicite.
- Cloud, compte utilisateur et synchronisation : hors périmètre de cette livraison.
- Dépôt : Git local avec commits structurés.

## 3. Source pédagogique

Le curriculum fourni contient exactement 14 niveaux, 45 unités, 47 leçons, 348 exercices et 62 occurrences de lettres. Les huit types d'exercices sont : `appariement`, `composition`, `ecoute_audio`, `formes_contextuelles`, `lecture`, `qcm`, `reconnaissance` et `tracage`.

Le JSON est la source de vérité. Il est validé avec Zod au chargement et transformé en index immuables par niveau, unité, leçon, lettre et exercice. Les chaînes arabes sont conservées en Unicode sémantique, sans formes de présentation.

## 4. Architecture

### 4.1 Modules

- `curriculum` : schémas Zod, chargement, validation et indexation du JSON.
- `progression` : maîtrise, complétion des leçons, déblocage et tests de niveau.
- `exercises` : contrat commun et rendus spécialisés pour les huit types.
- `trace` : capture Pointer Events, normalisation, comparaison et feedback.
- `srs` : création des cartes, planification et journal des révisions.
- `storage` : dépôt local versionné, migrations, export et réinitialisation.
- `audio` : lecture de ressources, puis synthèse vocale avec détection des voix.
- `pwa` : manifeste, installation, cache applicatif et état réseau.

### 4.2 Frontières

Les données pédagogiques sont immuables. Les données utilisateur sont enregistrées séparément et référencent les identifiants du curriculum. Les écrans passent par des interfaces de dépôt ; un futur adaptateur Supabase pourra ainsi remplacer le stockage local sans modifier les composants métier.

Les calculs de score, de maîtrise et de planification sont des fonctions pures et testables. Les composants d'interface ne calculent pas directement les règles pédagogiques.

## 5. Navigation et écrans

La navigation inférieure contient quatre onglets persistants : Accueil, Parcours, Révisions et Profil. Les actions principales restent accessibles au pouce et les cibles tactiles mesurent au moins 48 × 48 px.

### Accueil

Affiche une salutation, la prochaine leçon, la maîtrise globale, un objectif hebdomadaire souple, la prochaine révision et l'état hors ligne. L'absence d'activité n'entraîne aucune pénalité.

### Parcours

Présente les 14 niveaux sur un chemin vertical. Les états sont : verrouillé, disponible, en cours et maîtrisé. Chaque niveau affiche son objectif et sa progression réelle.

### Leçon et exercices

Une leçon présente la notion, les formes arabes et l'audio disponible, puis séquence les exercices du JSON. Chaque réponse reçoit un feedback visuel immédiat et une explication française. Une erreur revient dans une courte boucle de rattrapage avant validation.

### Tracé

Le canvas fonctionne au doigt, au stylet et à la souris. Il propose trois degrés de guidage : pointillé, estompé et libre. L'utilisateur peut revoir, annuler et effacer. L'évaluation tient compte de la trajectoire, de la direction et du nombre de traits avec une tolérance adaptée aux débutants.

Lorsque le JSON ne contient qu'une description textuelle du tracé, le guidage est présenté comme éditorial. Il ne doit pas être affiché comme une référence calligraphique universelle.

### Test de passage

Le test utilise les types déclarés dans `test_de_passage`. Le score pondéré donne un poids double au tracé. Un score supérieur ou égal à 80 % débloque le niveau suivant. Un échec indique les notions faibles et alimente les révisions, sans vie perdue ni délai punitif.

### Révisions

La file du jour ordonne les cartes dues. L'utilisateur évalue honnêtement sa difficulté ; l'interface reste neutre et sans pression. Les erreurs de leçon et de test créent ou renforcent les cartes concernées.

### Profil

Affiche la maîtrise globale et les lettres à renforcer. Permet d'exporter toutes les données locales et de les réinitialiser après confirmation explicite.

## 6. Direction visuelle

La référence se trouve dans `docs/design/nuqta-mobile-concept.png`.

Le système associe une ambiance éditoriale d'encre et de papier à une interface contemporaine. Le fond est un papier chaud très clair, le texte un bleu encre profond, l'accent principal un safran retenu et la couleur de maîtrise un turquoise. Les gradients, le glassmorphism, le violet générique et les grilles de cartes répétitives sont exclus.

Le français utilise une fonte sans sérif humaniste. L'arabe utilise une fonte Naskh lisible avec des harakât nettes, une taille généreuse et un interligne adapté. Les conteneurs arabes portent `dir="rtl"` et `lang="ar"` ; le reste de l'application demeure en français LTR.

Les arrondis sont sélectifs. Chaque écran conserve un seul point focal. Les animations sont brèves, informatives et désactivées avec `prefers-reduced-motion`.

## 7. Flux de données

1. Le curriculum est chargé et validé.
2. Le dépôt local charge ou initialise le profil anonyme.
3. La progression détermine le niveau et la leçon disponibles.
4. Une tentative produit un résultat normalisé, des points et des tags d'erreur.
5. Le moteur de maîtrise met à jour la progression.
6. Le moteur SRS crée ou reprogramme les cartes concernées.
7. Les écrans se mettent à jour depuis l'état persistant.

Les écritures locales sont transactionnelles lorsqu'IndexedDB le permet. La version du schéma de stockage est conservée avec les données pour permettre les migrations.

## 8. Audio et fonctionnement hors ligne

Les slugs audio du JSON sont résolus par un adaptateur. Si le fichier n'existe pas, la synthèse vocale choisit une voix arabe après l'événement `voiceschanged`. L'interface indique clairement qu'il s'agit d'une voix de l'appareil et affiche un état récupérable lorsqu'aucune voix arabe n'est disponible.

Le shell, les polices, les icônes et le curriculum sont précachés. Les contenus ouverts sont utilisables hors ligne. L'état réseau est informatif et ne bloque jamais une leçon déjà disponible.

## 9. États d'erreur et confidentialité

- Curriculum invalide : écran d'erreur diagnostique sans corruption de progression.
- Stockage indisponible : session temporaire annoncée, avec tentative de récupération.
- Audio indisponible : feedback visuel conservé et poursuite de la leçon.
- Cache obsolète : proposition de rechargement contrôlé.
- Révision vide : état positif indiquant qu'aucune carte n'est due.

Aucune donnée ne quitte l'appareil. L'export produit un JSON lisible. La réinitialisation supprime progression, tentatives, préférences et cartes SRS après une confirmation explicite.

## 10. Tests et critères d'acceptation

Les tests unitaires couvrent la validation du curriculum, le calcul de score, le seuil de 80 %, le déblocage, les migrations locales et la planification SRS. Les composants critiques couvrent les réponses, le feedback, le canvas et les états audio.

Les parcours navigateur vérifient au minimum :

1. première leçon sans compte ;
2. réponse erronée puis corrigée ;
3. tracé puis validation ;
4. test de passage et déblocage ;
5. création puis révision d'une carte ;
6. persistance après rechargement ;
7. usage hors ligne et export/réinitialisation.

Les viewports prioritaires sont 360, 390 et 430 px. Les contrôles incluent le clavier, le focus visible, le contraste, les zones tactiles, le mélange RTL/LTR et la réduction des mouvements.

## 11. Hors périmètre

Supabase, authentification, synchronisation multi-appareils, reconnaissance vocale, reconnaissance d'écriture libre avancée, dictée audio, mode sombre, statistiques détaillées, import de textes et lecture sans voyelles restent prévus pour des versions ultérieures.

## 12. Définition de fini

La livraison est finie lorsque le projet s'installe et démarre localement, que les 14 niveaux sont consultables, que le parcours principal fonctionne avec persistance, que la PWA reste utilisable hors ligne, que les tests essentiels passent et que l'interface rend correctement à 360 px conformément à la référence visuelle validée.

