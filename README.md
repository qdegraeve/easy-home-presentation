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
npm run preview   # construit, puis sert le site avec son Worker comme en ligne (http://localhost:8787)
npm test          # les tests du Worker
```

## Organisation

| Chemin | Contenu |
|---|---|
| `src/pages/` | Une page par fichier : l'accueil (`index.astro`), puis une page par section |
| `src/layouts/Base.astro` | L'en-tête, la liste d'attente et le pied de page communs |
| `src/data/sections.ts` | Les sections du mur : encre, dessin, et l'adresse de leur page quand elle existe |
| `src/components/` | Le mur, la boîte, les dessins, et les pièces des pages de section |
| `src/styles/vitrine.css` | Toute la charte : encres, affiches, mouvement |
| `src/scripts/` | Le peu de JavaScript : jouer ce qui est visible, la Pause, la souris, la liste d'attente |
| `worker/` | Le Worker : il sert les pages et reçoit la liste d'attente ; ses tests |
| `src/drawings/`, `public/fonts/` | Copiés depuis l'app (`app/assets/images/drawings`, `app/assets/fonts`) |

## La liste d'attente

Le formulaire envoie l'adresse au Worker (`worker/index.js`), qui l'ajoute à une liste de contacts Brevo. Rien ne
lui est envoyé avant l'ouverture : pas d'e-mail de confirmation, pour que personne ne puisse se servir du formulaire
pour écrire à quelqu'un d'autre, ni épuiser le quota Brevo que l'app partage (300 e-mails par jour). Le Worker limite
les essais par connexion et par adresse. À régler une fois :

1. Dans Brevo, une liste de contacts « Liste d'attente » : son numéro va dans `BREVO_LIST_ID` (`wrangler.jsonc`).
2. Une clé d'API Brevo propre au site, distincte de celle du relais SMTP de l'app, en secret du Worker dans
   Cloudflare : `BREVO_API_KEY`. En local, dans `.dev.vars` (ignoré par git).
3. Dans Cloudflare, ne rien activer qui dépose un cookie (Bot Fight Mode, par exemple) : la page de confidentialité
   promet qu'il n'y en a pas.

Sans ces réglages, le formulaire répond que l'inscription n'a pas marché, et le journal du Worker le dit.

Le jour de l'ouverture : un seul e-mail à la liste, puis la liste est supprimée, comme le promet la page de
confidentialité.

## Mise en ligne

Cloudflare Workers Builds construit le site (`npm run build`) et le met en ligne (`npx wrangler deploy`, réglé par
`wrangler.jsonc`) à chaque push sur `main`, avec un aperçu par branche. La CI GitHub construit le site et vérifie
les liens sur chaque PR.