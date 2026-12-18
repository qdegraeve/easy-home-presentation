# Easy Home, la vitrine

Le site de présentation d'Easy Home, l'app qui retient tout ce que sait ta maison. Un site statique construit par
[Astro](https://astro.build), hébergé par Cloudflare Workers.

La conception et la décision vivent dans le dépôt de l'app : `docs/conception/vitrine.md` et l'ADR 0034. Les
maquettes d'origine : `docs/maquettes/vitrine/`.

## Commandes

```bash
npm install       # Node 26 (.node-version)
npm run dev       # http://localhost:4321, rechargé à chaque modification
npm run build     # le site dans dist/
npm run preview   # sert dist/ comme en ligne
```

## Organisation

| Chemin | Contenu |
|---|---|
| `src/pages/` | Une page par fichier : l'accueil (`index.astro`), puis une page par section |
| `src/layouts/Base.astro` | L'en-tête, la liste d'attente et le pied de page communs |
| `src/data/sections.ts` | Les sections du mur : encre, dessin, et l'adresse de leur page quand elle existe |
| `src/components/` | Le mur, la boîte, les dessins, et les pièces des pages de section |
| `src/styles/vitrine.css` | Toute la charte : encres, affiches, mouvement |
| `src/scripts/motion.js` | Le seul JavaScript : jouer ce qui est visible, la Pause, la souris sur le mur |
| `src/drawings/`, `public/fonts/` | Copiés depuis l'app (`app/assets/images/drawings`, `app/assets/fonts`) |

## Mise en ligne

Cloudflare Workers Builds construit le site (`npm run build`) et le met en ligne (`npx wrangler deploy`, réglé par
`wrangler.jsonc`) à chaque push sur `main`, avec un aperçu par branche. La CI GitHub construit le site et vérifie
les liens sur chaque PR.