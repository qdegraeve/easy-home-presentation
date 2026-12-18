# Easy Home, la vitrine

Site statique de présentation d'Easy Home, en Astro, hébergé par Cloudflare Workers. L'app vit dans un autre dépôt
(`easy-home`) : sa conception de la vitrine (`docs/conception/vitrine.md`), l'ADR 0034 et l'ADR 0027 (charte des
affiches) font foi. Les lire avant de changer la structure ou le ton du site.

> **Dépôt public.** Aucun secret, aucune IP, aucun domaine réel, aucune donnée du foyer ou de la prod. Les numéros de
> téléphone d'exemple viennent des plages réservées à la fiction (ARCEP), les e-mails de `example.com`.

## Règles

- **Langues** : textes du site et documentation en français, au tutoiement ; code et commentaires en anglais.
- **Chaque phrase est vraie dans l'app le jour de la mise en ligne.** Ce qui n'existe pas encore porte « Bientôt ».
  Relire tout texte nouveau contre le code de l'app.
- **Charte copiée de l'app** : encres (`src/styles/vitrine.css`, en tête), police et dessins. Une couleur ou un dessin
  qui change dans l'app se reporte ici à la main.
- **Le moins de JavaScript possible** : le mouvement est en CSS, et la page reste complète et fixe sans lui ou avec
  `prefers-reduced-motion`. Tout ce qui boucle a un bouton Pause.
- **Une page n'est liée que si elle existe** : la CI vérifie les liens et les ancres.
- **Ajouter une page de section** : `src/pages/<nom>.astro` sur le modèle de `agenda.astro` (`SheetHero`, trois
  `Journey`, les questions, `MoreSections`), puis son adresse dans `page` de `src/data/sections.ts` : son affiche du
  mur devient un lien, le menu la liste, et la transition entre les deux marche d'elle-même.
- **Écrans des parcours** : ils se composent avec les classes `in-N`, `out-N`, `press-N` et `tick-N` (N de 1 à 10,
  le moment de la boucle de 12 s, `vitrine.css`) ; `stack` superpose deux états. Sans mouvement, l'écran montre sa
  fin : il doit se suffire à lui-même. Une même balise ne porte qu'une de ces classes : une seule animation, vérifié
  par `npm test`.
- **Conseils** (`src/content/conseils/`) : un article d'entretien utile en soi, qui finit par ce que l'app en retient.
  Format et typographie dans le README.
- **Référencement** : chaque page passe son image de partage à `Base` (`image`) ; une page qui change d'allure se
  redessine avec `scripts/share-images.mjs`. Le `noindex` reste jusqu'à l'ouverture (README, « Mise en ligne »).
- Style : 2 espaces, 120 caractères au plus par ligne, pas de ligne vide en fin de fichier.
- Dépendances : la version la plus récente datant d'au moins deux semaines, figée dans `package.json`.

## Vérifier un changement

1. `npm test` et `npm run build` sans erreur.
2. Regarder les pages servies par le Worker (`npm run preview`) à 1440, 1280 et 390 px de large, avec et sans
   `prefers-reduced-motion`. Faire défiler la boîte de bout en bout.
3. Le minifieur CSS est esbuild : Lightning CSS fusionne `animation-timeline` dans le raccourci `animation`, ce que
   les navigateurs refusent (`astro.config.mjs`).