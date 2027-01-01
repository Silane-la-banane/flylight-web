# FlyLights — espace employés

## Objectif

FlyLights est l'application web réservée aux employés des compagnies aériennes et des aéroports. Elle centralise le contrôle des vols et des billets afin que les compagnies puissent préparer leurs offres et que les aéroports puissent les valider avant mise en vente.

Les employés de compagnie peuvent consulter leurs vols, créer des lots de billets, choisir un prix, une classe, un avion et des sièges, suivre les ventes et annuler un vol avec gestion des remboursements. Les employés d'aéroport peuvent examiner uniquement les vols liés à leur aéroport, valider ou refuser les billets au départ et à l'arrivée, puis suivre les vols annulés, refusés ou déjà en vente. Un billet n'est mis en vente qu'après validation des deux aéroports concernés.

L'application comprend également l'inscription sur demande, la connexion, la réinitialisation du mot de passe et la gestion du profil employé. Il s'agit d'une interface React statique qui communique avec l'API REST FlyLights; elle ne lit ni n'écrit directement dans la base de données.

## Développement

```sh
npm install
npm run dev
```

Le serveur Vite écoute par défaut sur `http://localhost:5173`. L'API doit autoriser temporairement cette origine dans sa configuration CORS; ne pas contourner le contrôle CORS. Le propriétaire doit retirer cette origine avant la mise en production.

La variable `VITE_API_BASE_URL` permet de choisir l'URL de l'API. Sa valeur par défaut est `https://api.flylights.space`; voir `.env.example`.

## Construction et hébergement

```sh
npm run build
npm run preview
```

Déployer le contenu de `dist/` sur `https://flylights.space`. Le fichier `public/.htaccess` est copié dans `dist/` : il configure la réécriture SPA, la redirection HTTPS et les en-têtes de sécurité pour un hébergement Apache compatible. Vérifier que l'hébergeur applique bien ces règles et que les chemins `/connexion` et `/reinitialiser-mot-de-passe` fonctionnent directement, paramètres de requête compris.

Avant la mise en production, remplacer les pages provisoires d'informations légales et d'assistance avec les contenus fournis par le propriétaire. Aucun accès d'administration ni secret API ne doit être ajouté au site.

## Tests et qualité

```sh
npm run lint
npm test
npm run test:coverage
npm run build
```

La documentation complète est dans `docs/`. Pour les maquettes Playwright : démarrer Vite puis `node scripts/capture-pages.mjs`.

## Docker

```sh
docker compose up --build
```

L’application est disponible sur `http://localhost:8080`. Pour connecter cette origine à l’API, le propriétaire doit ajouter temporairement `http://localhost:8080` à `CORS_ORIGINS`, puis retirer cette origine avant la production.

Pour le profil de développement avec Vite :

```sh
docker compose --profile dev up dev
```
