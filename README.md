# Journal de rêves

Application mobile (Expo / React Native) pour consigner ses rêves, les retrouver et mieux les comprendre. Les données sont stockées **sur le téléphone**, dans une base SQLite : aucun serveur n'est nécessaire.

Projet évalué du module *Développement Environnement Mobile*, construit à partir du socle réalisé pendant le TD.

> **Auteur :** EDELY Lola

## Sommaire

1. [Lancement](#1-lancement)
2. [Structure et architecture](#2-structure-et-architecture)
3. [Choix de conception et fonctionnalités](#3-choix-de-conception-et-fonctionnalités)
4. [Captures d'écran](#4-captures-décran)

---

## 1. Lancement

### Prérequis

- **Node.js** LTS : 22.13 ou plus, 24.3 ou plus, ou 26 et plus (les versions impaires ne sont pas prises en charge par Expo).
- Un smartphone avec l'application **Expo Go** à jour (App Store ou Google Play).
- Un compte Expo gratuit. Sur iPhone, Expo Go et Expo CLI doivent être connectés au **même compte** (`npx expo login`).
- Facultatif : Android Studio et un émulateur Android.

### Installation et démarrage

```bash
git clone <URL-DU-DEPOT>
cd journal-reves
npm install
npx expo start
```

Scanner ensuite le QR code avec Expo Go (appareil photo sur iPhone, application Expo Go sur Android). Touche `a` pour l'émulateur Android, `w` pour la version web (simple aperçu : le comportement de référence est celui d'un appareil réel).

> Ne jamais lancer `npm` ou `npx` avec `sudo`.

### Vérifications de qualité

```bash
npx tsc --noEmit   # typage TypeScript (mode strict)
npx expo lint      # analyse statique (ESLint)
npx expo-doctor    # cohérence des dépendances
```

`tsc` et `lint` ne signalent aucune erreur.

### Technologies

| Besoin | Technologie |
| --- | --- |
| Framework | Expo SDK 58 (React Native 0.88, React 19.3) |
| Langage | TypeScript (mode strict) |
| Navigation | Expo Router : `Stack` et `NativeTabs` |
| Interface | Expo UI (`@expo/ui`) : Jetpack Compose sur Android, SwiftUI sur iOS |
| Base de données | SQLite via `expo-sqlite` |
| Identifiants uniques | `expo-crypto` (`randomUUID`) |

---

## 2. Structure et architecture

### Arborescence

```txt
src/
├── app/                          écrans (une route par fichier)
│   ├── _layout.tsx               layout racine : SQLiteProvider + pile de navigation
│   ├── (tabs)/
│   │   ├── _layout.tsx           onglets natifs
│   │   ├── index.tsx             onglet « Nouveau rêve »
│   │   ├── journal.tsx           onglet « Journal » : recherche, filtres, liste
│   │   └── stats.tsx             onglet « Statistiques » (bonus)
│   └── dream/[id].tsx            modification / suppression d'un rêve (route dynamique)
├── components/
│   ├── DateField.tsx             sélecteur de date (Android, iOS)
│   ├── DateField.web.tsx         sélecteur de date (web)
│   ├── DreamFilters.tsx          recherche + filtres (type, tonalité, tag, lieu)
│   ├── DreamForm.tsx             formulaire réutilisable (création et modification)
│   ├── DreamList.tsx             liste virtualisée (FlatList)
│   └── Screen.tsx                conteneur commun (zone sûre, fond du thème)
├── constants/theme.ts            palette clair / sombre
├── data/
│   ├── database.ts               schéma SQLite et migrations
│   ├── dream-repository.ts       toutes les requêtes SQL sur les rêves
│   └── stats-repository.ts       requêtes d'agrégation (bonus Statistiques)
├── hooks/                        useTheme, useColorScheme
├── lib/text.ts                   normalisation et mise en forme de textes
└── types/dream.ts                modèle de données TypeScript
```

### Architecture en couches

```txt
  Écrans (src/app)  ──►  Composants (src/components)
        │
        ▼
  Repository (src/data/*-repository.ts)   ← seul endroit où l'on écrit du SQL
        │
        ▼
  SQLite (journal.db, fichier privé de l'application)
```

- **Interface** : les écrans et les composants affichent les données et transmettent les actions de l'utilisateur. Ils ne contiennent **aucune requête SQL**.
- **Données** : le *repository* expose des fonctions (`createDream`, `updateDream`, `deleteDream`, `searchDreams`, `listTags`, `listPlaces`, `getDream`, `dreamToInput`, `getDreamStats`). L'interface ne sait pas comment les données sont stockées : le moteur de stockage pourrait changer sans modifier les écrans.
- **Flux de données unidirectionnel** : les données descendent des écrans vers les composants par les *props* ; les actions remontent par des fonctions (`onSubmit`, `onChange`, `onPressDream`).
- **Base ouverte une seule fois** : `SQLiteProvider` (dans `_layout.tsx`) ouvre la base et exécute les migrations avant d'afficher l'application. Chaque écran récupère la base avec `useSQLiteContext()`.

### Schéma de la base

```txt
┌────────────────────┐        ┌───────────────────┐        ┌────────────────────┐
│ dreams             │        │ dream_tags        │        │ tags               │
├────────────────────┤        ├───────────────────┤        ├────────────────────┤
│ id          PK     │◄──────┤ dream_id  PK, FK  │        │ id          PK     │
│ text               │ 1    n │ tag_id    PK, FK  ├──────►│ label              │
│ dream_date         │        └───────────────────┘ n    1 │ normalized  UNIQUE │
│ type               │        ON DELETE CASCADE sur         └────────────────────┘
│ tone               │        dream_id
│ clarity            │
│ characters  (JSON) │
│ place   (version 2)│
│ search_text        │
│ created_at         │
│ updated_at         │
└────────────────────┘
```

- `dreams` : un rêve par ligne. Les personnages sont stockés sous forme de tableau JSON. `search_text` contient le récit, les personnages, le lieu et les tags en texte normalisé (minuscules, sans accents) pour la recherche.
- `tags` : un tag par ligne. La colonne `normalized` est `UNIQUE` : « Vol », « #vol » et « VOL » désignent le même tag, et c'est la base elle-même qui le garantit.
- `dream_tags` : table de liaison de la relation **plusieurs à plusieurs** entre rêves et tags. `ON DELETE CASCADE` supprime les liens d'un rêve quand il est supprimé.
- Index `idx_dreams_date` sur `dream_date`, pour le tri du Journal.

### Migrations

`PRAGMA user_version` mémorise la version du schéma installée sur l'appareil. Au démarrage, `migrateDatabase` n'exécute que les étapes manquantes, dans l'ordre :

| Version | Contenu |
| --- | --- |
| 1 | Création des tables `dreams`, `tags`, `dream_tags` et de l'index |
| 2 | Ajout de la colonne `place` à `dreams` (bonus « Évolution du modèle ») |

---

## 3. Choix de conception et fonctionnalités

### Fonctionnalités obligatoires

**Stockage dans une base SQLite**
- Les écrans « Nouveau rêve » et « Journal » sont branchés sur `createDream` et `searchDreams` ; l'ancien stockage clé-valeur du TD (`dream-storage.ts`) a été supprimé.
- `createDream` et `updateDream` utilisent `withTransactionAsync` : un rêve n'est jamais enregistré sans ses tags, et une modification échouée n'altère rien.
- Toutes les requêtes sont **paramétrées** (`?`) : aucune valeur saisie n'est concaténée dans le texte SQL, ce qui protège contre les injections SQL.

**Modification et suppression**
- Route dynamique `src/app/dream/[id].tsx` : l'identifiant est lu avec `useLocalSearchParams()`, et le rêve est chargé avec `getDream`.
- Le **même `DreamForm`** sert à la création et à la modification, grâce à ses props `initialValue` et `submitLabel`. `dreamToInput` convertit un `Dream` stocké en valeurs de formulaire.
- `updateDream` met à jour le rêve **et** ses tags : les anciens liens sont supprimés puis recréés dans la même transaction.
- La suppression passe par une **confirmation affichée dans l'écran** (un second bouton « Confirmer la suppression »). `Alert.alert` n'a pas d'effet sur le web ; cette approche fonctionne sur toutes les plateformes.
- Au retour sur le Journal, `useFocusEffect` recharge la liste : les modifications et suppressions sont visibles immédiatement.

**Recherche et filtres**
- Recherche par mots-clés dans le récit, les personnages, le lieu et les tags, **sans tenir compte des accents ni de la casse** (« lycee » trouve « lycée », « soeur » trouve « sœur »). Chaque mot saisi doit apparaître (ET logique).
- Filtres par **type**, par **tonalité**, par **tag** et par **lieu**, chacun avec une option « Tous » qui le désactive.
- `searchDreams` construit la requête **dynamiquement** : chaque filtre actif ajoute une condition dans `where` et sa valeur dans `params`. Les conditions sont reliées par `AND` : recherche et filtres se combinent.
- Le filtre par tag utilise une **sous-requête** sur `dream_tags` (`d.id IN (SELECT dream_id FROM dream_tags WHERE tag_id = ?)`). Un simple `WHERE` sur la jointure aurait réduit les tags affichés de chaque rêve au seul tag filtré.
- `listTags` ne propose que les tags utilisés par au moins un rêve ; `listPlaces` ne propose que les lieux déjà saisis, sans doublon de casse. Si le tag ou le lieu filtré disparaît (rêve supprimé ou modifié), le filtre est retiré automatiquement.
- **Remise à zéro des filtres** : quand on quitte l'onglet Journal, la recherche et les filtres sont remis à « Tous ». Ils sont conservés quand on ouvre un rêve (l'écran de modification passe par-dessus le Journal), pour retrouver les mêmes résultats au retour.

### Bonus réalisés

**Bonus 1 — Statistiques** (onglet « Statistiques », `stats.tsx`, `stats-repository.ts`)
- Nombre total de rêves et clarté moyenne (`COUNT`, `AVG`).
- Répartition par type et par tonalité (`GROUP BY`).
- Cinq tags les plus fréquents (jointure `dream_tags` / `tags`, `GROUP BY`, `ORDER BY count DESC`).
- Fréquence des rêves lucides par mois, sur les six derniers mois renseignés (`substr(dream_date, 1, 7)` pour extraire « AAAA-MM »).
- Les graphiques sont de simples `View` dont la largeur est proportionnelle à la valeur, sans bibliothèque externe. Chaque ligne a un libellé d'accessibilité (« Lucide : 3 »), et l'écran se recalcule à chaque affichage de l'onglet.

**Bonus 2 — Évolution du modèle** (champ « Lieu », migration version 2)
- Nouvelle étape `if (version < 2)` dans `database.ts` : `ALTER TABLE dreams ADD COLUMN place TEXT NOT NULL DEFAULT ''`. Les rêves déjà enregistrés sont conservés, avec un lieu vide.
- Le champ est propagé dans toute l'application : type `Dream` / `DreamInput`, formulaire, repository (insertion, modification, lecture), recherche par mots-clés, filtre par lieu et affichage dans la liste.

### Autres choix techniques

- **Normalisation des textes** (`normalizeLabel`) : minuscules, sans accents, sans `#` ni espaces superflus, avec un traitement explicite des ligatures « œ » et « æ ». Elle sert à la fois à la contrainte `UNIQUE` des tags et à la recherche.
- **Thème clair / sombre** : toutes les couleurs sont centralisées dans `constants/theme.ts` et lues par le hook `useTheme()`. Les composants Expo UI reçoivent `colorScheme={theme.scheme}` pour rester lisibles dans les deux modes.
- **Liste performante** : `FlatList` (virtualisation) avec une clé stable par rêve.
- **Typage strict** : `as const` pour les listes de valeurs (types, tonalités), dont les types TypeScript sont déduits ; `Omit` pour dériver `DreamInput` de `Dream`.
- **Fichiers spécifiques à une plateforme** : `DateField.web.tsx` remplace le sélecteur natif sur le web.

### Difficultés rencontrées

- **Tags partagés** : garantir qu'un même tag écrit différemment (« Vol », « VOL ») n'existe qu'une fois. Solution : colonne `normalized UNIQUE` et `INSERT … ON CONFLICT DO NOTHING`.
- **Filtre par tag** : un `WHERE` sur la jointure aurait fait disparaître les autres tags d'un rêve. Solution : une sous-requête.
- **Recherche de « sœur »** : la lettre « œ » n'est pas décomposée par `normalize('NFD')`, donc « soeur » ne trouvait pas « sœur ». Solution : remplacer explicitement « œ » et « æ » avant de retirer les accents. Les rêves enregistrés avant la correction doivent être réenregistrés pour recalculer leur `search_text`.
- **Confirmation de suppression sur le web** : `Alert.alert` est sans effet. Solution : confirmation dans l'écran.
- **Rechargement du Journal** : la liste devait se mettre à jour après un ajout, une modification, une suppression ou un changement de filtre. Solution : `useFocusEffect` avec un `useCallback` dépendant des filtres.
- **Position du formulaire** : après un enregistrement, le formulaire restait défilé en bas. Solution : une référence sur le `ScrollView` et un `scrollTo` après la réinitialisation. Avec React Native 0.88, le type de la référence est `ScrollViewInstance`.
- **Évolution du schéma** : ajouter une colonne sans perdre les données existantes. Solution : migration versionnée avec `PRAGMA user_version`. Les migrations ne s'exécutent qu'au démarrage du `SQLiteProvider` : après un changement de schéma, un rechargement complet de l'application est nécessaire.
- **Remise à zéro des filtres** : remettre l'état des filtres à zéro ne vidait pas le champ de recherche, car il utilise un état natif initialisé une seule fois. Solution : un `useEffect` dans `DreamFilters` qui resynchronise ce champ. Il a aussi fallu distinguer le changement d'onglet de l'ouverture d'un rêve, avec un indicateur (`useRef`), pour ne pas perdre les filtres au retour d'une modification.

---

## 4. Captures d'écran

Les captures sont enregistrées dans `docs/captures/`.

| Fonctionnalité | Capture |
| --- | --- |
| Formulaire de création | ![Formulaire](docs/captures/formulaire.png) |
| Journal | ![Journal](docs/captures/journal.png) |
| Recherche et filtres | ![Filtres](docs/captures/filtres.png) |
| Modification d'un rêve | ![Modification](docs/captures/modification.png) |
| Suppression (confirmation) | ![Suppression](docs/captures/suppression.png) |
| Bonus Statistiques | ![Statistiques](docs/captures/statistiques.png) |
| Bonus Évolution du modèle (champ Lieu) | ![Lieu](docs/captures/lieu.png) |
| Mode clair | ![Mode clair](docs/captures/mode-clair.png) |
| Mode sombre | ![Mode sombre](docs/captures/mode-sombre.png) |