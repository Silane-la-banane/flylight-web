# FlyLights — espace employés

Application statique React destinée aux employés de compagnie aérienne et d'aéroport. Elle communique directement avec l'API REST; aucune donnée n'est lue ou écrite directement dans la base.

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
