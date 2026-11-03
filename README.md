# Nuqta — Apprendre à lire l’arabe

Nuqta est une application web mobile (PWA) pour apprendre à lire et écrire l’alphabet arabe, pas à pas et hors ligne. Chaque lettre suit la même boucle d’apprentissage : découvrir, écouter, tracer, reconnaître, choisir la forme contextuelle, lire un mot vocalisé, puis relever un défi final noté.

La progression est **locale** : elle est enregistrée dans IndexedDB sur l’appareil, sans compte ni serveur. Si IndexedDB est indisponible, l’application bascule en mode temporaire (en mémoire).

## Fonctionnalités

- Parcours par niveaux, débloqués par un test de passage (seuil 80 %) ; dans un niveau, les leçons s’ouvrent une par une sur un chemin, et chaque test réussi rapporte une couronne.
- Sessions de lettres randomisées : découverte, écoute, tracé, reconnaissance, formes, lecture, puis un défi final avec dictée (tracer une lettre entendue) et assemblage de mots.
- Niveau « Les chiffres arabes ٠ à ٩ » avec la même boucle, et la lecture des nombres de gauche à droite.
- Tracé au doigt ou à la souris, évalué contre un guide éditorial ou la silhouette de la lettre.
- Série de jours avec gels, objectif quotidien d’XP, bonus de rapidité, 13 badges.
- Écriture : recopier puis écrire sous la dictée les mots déjà étudiés, avec le clavier arabe de Nuqta (lettres, hamza et voyelles) ou celui du téléphone, et une correction lettre par lettre (voyelles exigées ou non).
- Coran : les 114 sourates dans l’ordre, verset par verset, avec cinq récitateurs au choix (Alafasy, Al-Husary, Abdul Basit, Al-Minshawi, Al-Sudais), la répétition de chaque verset 1, 3, 5, 10 fois ou sans fin et une vitesse de 0,5× à 1,25×, la navigation par sourate, juz, hizb, page ou référence (2:255), deux polices (Naskh, Amiri Quran) en quatre tailles, le mot récité surligné en direct, un mode « Écouter → répéter » et l’enregistrement de sa propre récitation pour la comparer à celle du récitateur, l’audio mot par mot en touchant un mot, la traduction de Hamidullah, les couleurs du tajwid avec leur légende, la navigation par sourate et la reprise de la lecture. Le parcours « Apprendre à écrire le Coran » fait écouter, recopier puis écrire de mémoire chaque verset, d’Al-Fatiha aux sourates courtes de la fin puis jusqu’à Al-Baqarah. La récitation d’une sourate peut être téléchargée pour l’écouter sans connexion, et elle continue en arrière-plan (écran verrouillé, autre application) avec ses commandes dans la notification. Chaque verset peut être réécrit (copié ou de mémoire, corrigé mot par mot), mémorisé par masquage progressif, mis en favori ou ajouté aux révisions espacées.
- Entraînement ciblé sur les lettres les plus fragiles et révisions espacées (FSRS) des erreurs.
- Rappel quotidien : ajout au calendrier (.ics) partout, notification en arrière-plan là où le navigateur le permet.
- Interface repensée : logo, illustrations 3D générées, cartes en verre, boutons en relief, animations (désactivables dans le profil), et une aide « ? » ou une introduction « Comment ça marche ? » sur chaque écran.
- Mode sombre : il suit le réglage de l’appareil, ou se choisit dans le profil (Système, Clair, Sombre).
- Fonctionnement hors ligne grâce au service worker et au curriculum pré-caché.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Zustand · Zod · ts-fsrs · idb-keyval · Vitest · Playwright.

> Cette version de Next.js a des changements incompatibles avec les versions précédentes : voir `AGENTS.md` et `node_modules/next/dist/docs/`.

## Démarrer

Prérequis : Node.js 22.

```bash
npm ci
npm run dev        # http://localhost:3000
```

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm run lint` | ESLint |
| `npx next typegen && npx tsc --noEmit` | Vérification des types (génère d’abord les types des routes) |
| `npm run test:run` | Tests unitaires et de composants (Vitest) |
| `npm run test:e2e` | Tests de bout en bout (Playwright, lance un build de production) |

## Organisation du code

```
src/
  app/            Routes (parcours, leçon, test de niveau, écriture, révisions, profil, hors ligne)
  components/     Composants d’interface (exercices, session, tracé, navigation, profil)
  features/       Logique métier pure et testée
    curriculum/   Schéma et indexation du curriculum
    session/      Construction des sessions de lettres et suivi de progression
    progress/     Notation, tests de niveau, déblocage et maîtrise
    srs/          Cartes de révision espacée (FSRS)
    storage/      Persistance locale et migrations de l’état
    trace/        Géométrie et évaluation du tracé
    quran/        Données et récitation du Coran
    writing/      Clavier arabe, mots à écrire et comparaison tolérante du texte arabe
    audio/        Lecture des sons et synthèse vocale
  stores/         Store Zustand de la progression
public/data/      Curriculum (`curriculum_arabe.json`) et Coran (`quran/`, importé par `scripts/import-quran.mjs`)
scripts/          Import du Coran depuis les sources de référence
tests/e2e/        Scénarios Playwright
docs/             Spécifications, plans de conception et rétrospectives
```

## Texte du Coran

Le texte n’est jamais saisi ni modifié à la main. `node scripts/import-quran.mjs` le télécharge tel quel depuis [Tanzil](https://tanzil.net) (Uthmani 1.1, avec son avis de licence), ainsi que la traduction de Muhammad Hamidullah, les métadonnées de [Quran.com](https://quran.com) et les règles de tajwid d’[alquran.cloud](https://alquran.cloud), projetées lettre par lettre sur le texte Tanzil sans le modifier. `node scripts/import-timings.mjs` importe de Quran.com les minutages mot à mot des récitations (mêmes enregistrements que ceux d’everyayah.com, ou ceux de Quran.com pour Al-Sudais). Le script vérifie les 114 sourates, les 6236 versets et l’alignement mot par mot avec l’audio. Les tests recalculent l’empreinte SHA-256 du texte pour détecter toute modification. Récitation : Mishary Rashid Alafasy (everyayah.com), Al-Sudais (Quran.com), mot à mot : Quran.com, en streaming ou téléchargée par sourate. Usage non commercial.

## Intégration continue

Chaque pull request et chaque push sur `master` lancent `.github/workflows/ci.yml` : installation (`npm ci`), lint, vérification des types, tests unitaires, build, puis tests Playwright.
